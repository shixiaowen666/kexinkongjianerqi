package org.dromara.trustspace.partner.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.UserService;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.core.utils.file.FileUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.oss.core.OssClient;
import org.dromara.common.oss.factory.OssFactory;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.system.domain.vo.SysOssVo;
import org.dromara.system.service.ISysOssService;
import org.dromara.system.service.ISysRoleService;
import org.dromara.system.service.ISysUserService;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.ApproveActionEnum;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.service.*;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.message.enums.MsgTypeEnum;
import org.dromara.trustspace.message.service.ITsMessageService;
import org.dromara.trustspace.partner.domain.*;
import org.dromara.trustspace.partner.domain.bo.TsPartnerApplyBo;
import org.dromara.trustspace.partner.domain.bo.TsPartnerApplyQueryBo;
import org.dromara.trustspace.partner.domain.bo.TsPartnerAuditBo;
import org.dromara.trustspace.partner.domain.bo.TsPartnerQualificationBo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerApplyVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerQualificationVo;
import org.dromara.trustspace.partner.enums.*;
import org.dromara.trustspace.partner.mapper.*;
import org.dromara.trustspace.partner.service.ITsPartnerApplyService;
import org.dromara.trustspace.partner.service.support.PartnerSupport;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.mapper.TsSpaceMapper;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.InputStream;
import java.util.*;
import java.util.stream.Collectors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * 入驻与资质审核实现（状态机：UNSUBMITTED → PENDING → APPROVED / REJECTED）
 * <p>
 * 审核通过同事务：建 ts_partner（HB-{IND}-xxxxx）→ 资质回填 partner_id → 绑定账号授角色 15/16 → 流转日志 → 待办办结 → 站内消息。
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsPartnerApplyServiceImpl implements ITsPartnerApplyService {

    private static final String BIZ = TsConstants.ApproveBiz.PARTNER_APPLY;
    private static final String TODO_TYPE = "PARTNER_APPLY";
    private static final String ATTACH_FIELD = "other";
    private static final String ROUTE_AUDIT = "/space-admin/eco/entry";
    private static final String ROUTE_PARTNER = "/space-admin/eco/partner";
    private static final String OBJ_TYPE = "PARTNER_APPLY";
    private static final Set<String> CHANNELS_BY_STAFF = Set.of("INVEST", "REFERRAL");
    private static final Set<String> SUBJECT_TYPES = Set.of("DATA_SERVICE", "DATA_TRADER", "THIRD_PARTY", "EXPERT");
    private static final Set<String> QUAL_TYPES = Set.of("LICENSE", "CERT", "OTHER");
    private static final Map<String, String> ORDER_WHITELIST = Map.of(
        "applyTime", "applyTime", "subjectName", "subjectName", "auditStatus", "auditStatus", "createTime", "createTime");

    private final TsPartnerApplyMapper applyMapper;
    private final TsPartnerMapper partnerMapper;
    private final TsPartnerQualificationMapper qualMapper;
    private final TsPartnerCoopLogMapper coopLogMapper;
    private final TsSpaceMapper spaceMapper;
    private final PartnerSupport support;
    private final BizNoService bizNoService;
    private final AttachmentService attachmentService;
    private final ApproveLogService approveLogService;
    private final TodoService todoService;
    private final SensitiveLogService sensitiveLogService;
    private final ITsMessageService messageService;
    private final UserService userService;
    private final ISysUserService sysUserService;
    private final ISysRoleService sysRoleService;
    private final ISysOssService ossService;

    // ------------------------------------------------------------------ 查询

    @Override
    public TableDataInfo<TsPartnerApplyVo> page(TsPartnerApplyQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsPartnerApply> lqw = Wrappers.lambdaQuery();
        Long spaceId = SpaceContext.of(bo.getSpaceId());
        lqw.eq(spaceId != null, TsPartnerApply::getSpaceId, spaceId);
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.like(TsPartnerApply::getSubjectName, kw).or().likeRight(TsPartnerApply::getApplyNo, kw)
                .or().likeRight(TsPartnerApply::getCreditCode, kw.toUpperCase()));
        }
        lqw.in(notEmpty(bo.getJoinChannels()), TsPartnerApply::getJoinChannel, bo.getJoinChannels());
        lqw.in(notEmpty(bo.getAuditStatusList()), TsPartnerApply::getAuditStatus, bo.getAuditStatusList());
        lqw.in(notEmpty(bo.getApplyRoles()), TsPartnerApply::getApplyRole, bo.getApplyRoles());
        lqw.in(notEmpty(bo.getSubjectTypes()), TsPartnerApply::getSubjectType, bo.getSubjectTypes());
        lqw.ge(bo.getApplyTimeFrom() != null, TsPartnerApply::getApplyTime, bo.getApplyTimeFrom());
        lqw.le(bo.getApplyTimeTo() != null, TsPartnerApply::getApplyTime, bo.getApplyTimeTo());
        // 数据权限：审核员全量；客户经理 / 部门负责人仅本人代填；伙伴侧不可见
        if (!support.isAuditor() || Boolean.TRUE.equals(bo.getMineOnly())) {
            lqw.eq(TsPartnerApply::getCreateBy, LoginHelper.getUserId());
        }
        applyOrder(lqw, pageQuery);
        Page<TsPartnerApplyVo> page = applyMapper.selectVoPage(pageQuery.build(), lqw);
        enrichList(page.getRecords());
        return TableDataInfo.build(page);
    }

    @Override
    public TsPartnerApplyVo getById(Long applyId) {
        TsPartnerApply e = requireApply(applyId);
        checkOwner(e);
        TsPartnerApplyVo vo = MapstructUtils.convert(e, TsPartnerApplyVo.class);
        enrichList(List.of(vo));
        vo.setQualifications(support.listQuals(applyId, null));
        vo.setAttachments(attachmentService.list(TsConstants.AttachBiz.PARTNER_APPLY, applyId, ATTACH_FIELD));
        vo.setLogs(approveLogService.list(BIZ, applyId));
        if (e.getPartnerId() != null) {
            TsPartner p = partnerMapper.selectById(e.getPartnerId());
            vo.setPartnerNo(p == null ? null : p.getPartnerNo());
        }
        return vo;
    }

    @Override
    public List<TsPartnerQualificationVo> qualifications(Long applyId) {
        TsPartnerApply e = requireApply(applyId);
        checkOwner(e);
        sensitiveLogService.record("ENTER_PREVIEW", OBJ_TYPE, applyId, "qualifications", e.getSpaceId(), "查看资质材料");
        return support.listQuals(applyId, null);
    }

    // ------------------------------------------------------------------ 代填

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long save(TsPartnerApplyBo bo) {
        TsPartnerApply e = loadOrNew(bo);
        if (e.getApplyId() != null && !editable(e.getAuditStatus())) {
            throw new ServiceException("当前状态不允许保存");
        }
        validateChannel(bo);
        e.setAuditStatus(PartnerAuditStatusEnum.UNSUBMITTED.getCode());
        persist(e, bo, false);
        approveLogService.record(BIZ, e.getApplyId(), "代填申请", ApproveActionEnum.SAVE_DRAFT, null, e.getAuditStatus(), null);
        return e.getApplyId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long submit(TsPartnerApplyBo bo) {
        TsPartnerApply e = loadOrNew(bo);
        String from = e.getAuditStatus();
        if (e.getApplyId() != null && !editable(from)) {
            throw new ServiceException("当前状态不允许提交");
        }
        validateChannel(bo);
        validateForSubmit(bo, e.getApplyId());
        e.setAuditStatus(PartnerAuditStatusEnum.PENDING.getCode());
        e.setApplyTime(new Date());
        e.setRejectReason(null);
        e.setAuditUserId(null);
        e.setAuditUserName(null);
        e.setAuditTime(null);
        persist(e, bo, true);
        approveLogService.record(BIZ, e.getApplyId(), "提交申请", ApproveActionEnum.SUBMIT, from, e.getAuditStatus(), null);
        todoService.createForRole(TsConstants.EndType.SPACE, e.getSpaceId(), TODO_TYPE,
            "「" + e.getSubjectName() + "」入驻申请待审核", BIZ, e.getApplyId(), e.getApplyNo(),
            ROUTE_AUDIT, "ts:partnerApply:approve", "ts_admin", LoginHelper.getUserId());
        return e.getApplyId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void remove(Long applyId) {
        TsPartnerApply e = requireApply(applyId);
        if (!Objects.equals(e.getCreateBy(), LoginHelper.getUserId()) && !support.isAuditor()) {
            throw new ServiceException("仅代填人本人可删除");
        }
        if (!editable(e.getAuditStatus())) {
            throw new ServiceException("仅待提交或已驳回的申请可删除");
        }
        applyMapper.deleteById(applyId);
        qualMapper.delete(Wrappers.<TsPartnerQualification>lambdaQuery().eq(TsPartnerQualification::getApplyId, applyId));
        attachmentService.removeByBiz(TsConstants.AttachBiz.PARTNER_APPLY, applyId);
        todoService.cancel(BIZ, applyId);
    }

    // ------------------------------------------------------------------ 审核

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long approve(TsPartnerAuditBo bo) {
        TsPartnerApply apply = requirePending(bo.getApplyId());
        if (Objects.equals(apply.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("提交人与审核人不得为同一账号");
        }
        if (partnerMapper.exists(Wrappers.<TsPartner>lambdaQuery()
            .eq(TsPartner::getSpaceId, apply.getSpaceId()).eq(TsPartner::getCreditCode, apply.getCreditCode()))) {
            throw new ServiceException("该主体已是本空间伙伴，不可重复入驻");
        }
        String level = StringUtils.isBlank(bo.getPartnerLevel()) ? PartnerLevelEnum.NORMAL.getCode() : bo.getPartnerLevel();
        if (!PartnerLevelEnum.isValid(level)) {
            throw new ServiceException("伙伴分级不合法");
        }
        PartnerRoleEnum role = PartnerRoleEnum.of(apply.getApplyRole());
        if (role == null) {
            throw new ServiceException("申请身份不合法");
        }
        if (bo.getAccountUserId() != null && partnerMapper.exists(Wrappers.<TsPartner>lambdaQuery().eq(TsPartner::getAccountUserId, bo.getAccountUserId()))) {
            throw new ServiceException("该账号已绑定其他伙伴");
        }
        Date now = new Date();
        String auditor = LoginHelper.getLoginUser().getNickname();

        // 1) 申请置通过
        apply.setAuditStatus(PartnerAuditStatusEnum.APPROVED.getCode());
        apply.setAuditUserId(LoginHelper.getUserId());
        apply.setAuditUserName(auditor);
        apply.setAuditTime(now);
        apply.setRejectReason(null);
        approveLogService.record(BIZ, apply.getApplyId(), "入驻审核", ApproveActionEnum.APPROVE,
            PartnerAuditStatusEnum.PENDING.getCode(), apply.getAuditStatus(), bo.getOpinion());

        // 2) 建伙伴档案（编号按首个行业码）
        String firstInd = firstIndustry(apply.getIndustryCodes(), apply.getSpaceId());
        TsPartner p = new TsPartner();
        p.setPartnerNo(bizNoService.nextPartnerNo(firstInd));
        p.setSpaceId(apply.getSpaceId());
        p.setSubjectId(apply.getSubjectId());
        p.setPartnerName(apply.getSubjectName());
        p.setDisplayName(StringUtils.substring(apply.getSubjectName(), 0, 100));
        p.setCreditCode(apply.getCreditCode());
        p.setSubjectType(apply.getSubjectType());
        p.setRoles(mergeRoles(apply.getOpenedRoles(), apply.getApplyRole()));
        p.setIndustryCodes(apply.getIndustryCodes());
        p.setPartnerLevel(level);
        p.setCoopStatus(CoopStatusEnum.ACTIVE.getCode());
        p.setCoopStartDate(now);
        Long managerId = bo.getManagerUserId() != null ? bo.getManagerUserId()
            : (apply.getApplyUserId() != null ? apply.getApplyUserId() : apply.getCreateBy());
        p.setManagerUserId(managerId);
        p.setManagerName(managerId == null ? null : userService.selectNicknameById(managerId));
        p.setLegalPerson(apply.getLegalPerson());
        p.setContactName(apply.getContactName());
        p.setContactPhone(apply.getContactPhone());
        p.setContactEmail(apply.getContactEmail());
        p.setRegisterAddress(apply.getRegisterAddress());
        p.setRegisterCapital(apply.getRegisterCapital());
        p.setEstablishDate(apply.getEstablishDate());
        p.setBusinessScope(apply.getBusinessScope());
        p.setCapabilityDesc(apply.getCapabilityDesc());
        p.setIntro(apply.getCapabilityDesc());
        p.setQualStatus(QualStatusEnum.VALID.getCode());
        p.setAccountUserId(bo.getAccountUserId());
        p.setRemark(apply.getJoinDesc());
        partnerMapper.insert(p);
        apply.setPartnerId(p.getPartnerId());

        // 3) 资质回填 + 伙伴资质状态
        List<TsPartnerQualification> quals = qualMapper.selectList(Wrappers.<TsPartnerQualification>lambdaQuery().eq(TsPartnerQualification::getApplyId, apply.getApplyId()));
        Date expire = null;
        List<String> statuses = new ArrayList<>();
        for (TsPartnerQualification q : quals) {
            q.setPartnerId(p.getPartnerId());
            q.setStatus(PartnerSupport.qualStatusOf(q.getValidUntil()));
            statuses.add(q.getStatus());
            if (q.getValidUntil() != null && (expire == null || q.getValidUntil().before(expire))) {
                expire = q.getValidUntil();
            }
            qualMapper.updateById(q);
        }
        if (!quals.isEmpty()) {
            TsPartner upd = new TsPartner();
            upd.setPartnerId(p.getPartnerId());
            upd.setQualStatus(PartnerSupport.worst(statuses));
            upd.setQualExpireDate(expire);
            partnerMapper.updateById(upd);
        }

        // 4) 绑定账号授角色
        if (bo.getAccountUserId() != null && role.getSysRoleId() != null) {
            grantRole(bo.getAccountUserId(), role.getSysRoleId());
            approveLogService.record(BIZ, apply.getApplyId(), "账号授权", ApproveActionEnum.OPEN_CENTER, null, null,
                "绑定账号 " + userService.selectNicknameById(bo.getAccountUserId()) + " 授予「" + role.getLabel() + "」角色");
        }

        // 5) 合作记录 + 收尾
        TsPartnerCoopLog log = new TsPartnerCoopLog();
        log.setPartnerId(p.getPartnerId());
        log.setLogType("STATUS");
        log.setRefType(BIZ);
        log.setRefId(apply.getApplyId());
        log.setTitle("入驻审核通过，建立合作");
        log.setResult(CoopStatusEnum.ACTIVE.getCode());
        log.setContent(bo.getOpinion());
        log.setOperatorId(LoginHelper.getUserId());
        log.setOperatorName(auditor);
        log.setLogTime(now);
        coopLogMapper.insert(log);

        applyMapper.updateById(apply);
        todoService.done(BIZ, apply.getApplyId());
        notifyResult(apply, true, bo.getOpinion(), p.getPartnerNo(), bo.getAccountUserId());
        return p.getPartnerId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void reject(TsPartnerAuditBo bo) {
        if (StringUtils.isBlank(bo.getOpinion())) {
            throw new ServiceException("驳回时审核意见必填");
        }
        TsPartnerApply apply = requirePending(bo.getApplyId());
        if (Objects.equals(apply.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("提交人与审核人不得为同一账号");
        }
        apply.setAuditStatus(PartnerAuditStatusEnum.REJECTED.getCode());
        apply.setAuditUserId(LoginHelper.getUserId());
        apply.setAuditUserName(LoginHelper.getLoginUser().getNickname());
        apply.setAuditTime(new Date());
        apply.setRejectReason(bo.getOpinion());
        applyMapper.updateById(apply);
        approveLogService.record(BIZ, apply.getApplyId(), "入驻审核", ApproveActionEnum.REJECT,
            PartnerAuditStatusEnum.PENDING.getCode(), apply.getAuditStatus(), bo.getOpinion());
        todoService.done(BIZ, apply.getApplyId());
        notifyResult(apply, false, bo.getOpinion(), null, null);
    }

    // ------------------------------------------------------------------ 下载

    @Override
    public void download(Long applyId, HttpServletResponse response) {
        TsPartnerApply e = requireApply(applyId);
        checkOwner(e);
        List<TsPartnerQualification> quals = qualMapper.selectList(Wrappers.<TsPartnerQualification>lambdaQuery()
            .eq(TsPartnerQualification::getApplyId, applyId).isNotNull(TsPartnerQualification::getOssId));
        List<Long> ossIds = quals.stream().map(TsPartnerQualification::getOssId).distinct().toList();
        if (ossIds.isEmpty()) {
            throw new ServiceException("该申请没有可下载的资质附件");
        }
        sensitiveLogService.record("DOWNLOAD", OBJ_TYPE, applyId, "qualifications", e.getSpaceId(), "打包下载 " + ossIds.size() + " 个资质附件");
        List<SysOssVo> files = ossService.listByIds(ossIds);
        String zipName = e.getApplyNo() + "-资质材料.zip";
        try {
            FileUtils.setAttachmentResponseHeader(response, zipName);
            response.setContentType(MediaType.APPLICATION_OCTET_STREAM_VALUE + "; charset=UTF-8");
            try (ZipOutputStream zos = new ZipOutputStream(response.getOutputStream())) {
                Set<String> used = new HashSet<>();
                for (SysOssVo f : files) {
                    String name = uniqueName(used, f.getOriginalName(), f.getOssId());
                    zos.putNextEntry(new ZipEntry(name));
                    OssClient client = OssFactory.instance(f.getService());
                    try (InputStream in = client.getObjectContent(f.getFileName())) {
                        in.transferTo(zos);
                    } catch (Exception ex) {
                        // 对象存储不可达（如 mock 文件）时写入占位说明，保证包可下载
                        zos.write(("[文件不可读] " + f.getUrl()).getBytes(java.nio.charset.StandardCharsets.UTF_8));
                    }
                    zos.closeEntry();
                }
            }
        } catch (IOException ex) {
            throw new ServiceException("打包下载失败：" + ex.getMessage());
        }
    }

    // ------------------------------------------------------------------ private

    private static boolean notEmpty(List<?> l) {
        return l != null && !l.isEmpty();
    }

    private static boolean editable(String status) {
        return PartnerAuditStatusEnum.UNSUBMITTED.getCode().equals(status) || PartnerAuditStatusEnum.REJECTED.getCode().equals(status);
    }

    private void applyOrder(LambdaQueryWrapper<TsPartnerApply> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.containsKey(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "subjectName" -> lqw.orderBy(true, asc, TsPartnerApply::getSubjectName);
                case "auditStatus" -> lqw.orderBy(true, asc, TsPartnerApply::getAuditStatus);
                case "createTime" -> lqw.orderBy(true, asc, TsPartnerApply::getCreateTime);
                default -> lqw.orderBy(true, asc, TsPartnerApply::getApplyTime);
            }
            pageQuery.setOrderByColumn(null);
        } else {
            // 待审核优先，其次按申请时间倒序
            lqw.last("order by case audit_status when 'PENDING' then 0 else 1 end, coalesce(apply_time, create_time) desc");
        }
    }

    private void enrichList(List<TsPartnerApplyVo> list) {
        if (list.isEmpty()) {
            return;
        }
        Map<Long, String> spaces = support.spaceNames(list.stream().map(TsPartnerApplyVo::getSpaceId).toList());
        List<Long> ids = list.stream().map(TsPartnerApplyVo::getApplyId).toList();
        Map<Long, Long> qualCount = qualMapper.selectList(Wrappers.<TsPartnerQualification>lambdaQuery()
                .select(TsPartnerQualification::getApplyId).in(TsPartnerQualification::getApplyId, ids))
            .stream().collect(Collectors.groupingBy(TsPartnerQualification::getApplyId, Collectors.counting()));
        Long uid = LoginHelper.getUserId();
        for (TsPartnerApplyVo vo : list) {
            vo.setSpaceName(spaces.get(vo.getSpaceId()));
            vo.setIndustryNames(support.industryNames(vo.getIndustryCodes()));
            vo.setContactPhone(MaskUtils.phone(vo.getContactPhone()));
            vo.setCreditCode(MaskUtils.creditCode(vo.getCreditCode()));
            vo.setQualCount(qualCount.getOrDefault(vo.getApplyId(), 0L).intValue());
            if (vo.getCreateBy() != null) {
                vo.setCreateByName(userService.selectNicknameById(vo.getCreateBy()));
            }
            vo.setCanEdit(Objects.equals(vo.getCreateBy(), uid) && editable(vo.getAuditStatus()));
        }
    }

    private TsPartnerApply requireApply(Long applyId) {
        TsPartnerApply e = applyMapper.selectById(applyId);
        if (e == null) {
            throw new ServiceException("入驻申请不存在");
        }
        return e;
    }

    private TsPartnerApply requirePending(Long applyId) {
        TsPartnerApply e = requireApply(applyId);
        if (!PartnerAuditStatusEnum.PENDING.getCode().equals(e.getAuditStatus())) {
            throw new ServiceException("仅审核中的申请可操作");
        }
        return e;
    }

    private void checkOwner(TsPartnerApply e) {
        if (!support.isAuditor() && !Objects.equals(e.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("仅可查看本人代填的申请");
        }
    }

    private TsPartnerApply loadOrNew(TsPartnerApplyBo bo) {
        if (bo.getApplyId() == null) {
            TsPartnerApply e = new TsPartnerApply();
            e.setApplyNo(bizNoService.nextDaily(TsConstants.SeqKey.PARTNER_APPLY));
            e.setSpaceId(SpaceContext.of(bo.getSpaceId()));
            if (e.getSpaceId() == null) {
                throw new ServiceException("请先选择空间");
            }
            if (spaceMapper.selectById(e.getSpaceId()) == null) {
                throw new ServiceException("空间不存在");
            }
            e.setApplyUserId(LoginHelper.getUserId());
            return e;
        }
        TsPartnerApply e = requireApply(bo.getApplyId());
        if (!Objects.equals(e.getCreateBy(), LoginHelper.getUserId()) && !support.isAuditor()) {
            throw new ServiceException("仅代填人本人可编辑");
        }
        return e;
    }

    private void validateChannel(TsPartnerApplyBo bo) {
        if (!CHANNELS_BY_STAFF.contains(bo.getJoinChannel())) {
            throw new ServiceException("代填仅支持「招商」或「伙伴推荐」渠道");
        }
        if ("REFERRAL".equals(bo.getJoinChannel())) {
            if (bo.getRecommenderId() == null) {
                throw new ServiceException("伙伴推荐渠道须选择推荐伙伴");
            }
            TsPartner r = partnerMapper.selectById(bo.getRecommenderId());
            if (r == null) {
                throw new ServiceException("推荐伙伴不存在");
            }
            bo.setRecommenderName(r.getPartnerName());
        } else {
            bo.setRecommenderId(null);
            bo.setRecommenderName(null);
        }
    }

    private void validateForSubmit(TsPartnerApplyBo bo, Long applyId) {
        if (!SUBJECT_TYPES.contains(bo.getSubjectType())) {
            throw new ServiceException("主体类型不合法");
        }
        if (!PartnerRoleEnum.isValid(bo.getApplyRole())) {
            throw new ServiceException("申请身份不合法");
        }
        String[] inds = bo.getIndustryCodes().split(",");
        if (inds.length > 3) {
            throw new ServiceException("所属行业最多 3 个");
        }
        for (String c : inds) {
            if (!IndustryEnum.isValid(c.trim())) {
                throw new ServiceException("所属行业不合法：" + c);
            }
        }
        if (bo.getQualifications() == null || bo.getQualifications().stream().noneMatch(q -> "LICENSE".equals(q.getQualType()))) {
            throw new ServiceException("提交前至少上传 1 份营业执照");
        }
        for (TsPartnerQualificationBo q : bo.getQualifications()) {
            if (!QUAL_TYPES.contains(q.getQualType())) {
                throw new ServiceException("资质类型不合法");
            }
            if (q.getValidFrom() != null && q.getValidUntil() != null && q.getValidUntil().before(q.getValidFrom())) {
                throw new ServiceException("资质「" + q.getQualName() + "」有效期止不得早于有效期起");
            }
        }
        Long spaceId = SpaceContext.of(bo.getSpaceId());
        if (partnerMapper.exists(Wrappers.<TsPartner>lambdaQuery().eq(TsPartner::getSpaceId, spaceId).eq(TsPartner::getCreditCode, bo.getCreditCode()))) {
            throw new ServiceException("该主体已是本空间伙伴");
        }
        boolean dup = applyMapper.exists(Wrappers.<TsPartnerApply>lambdaQuery()
            .eq(TsPartnerApply::getSpaceId, spaceId).eq(TsPartnerApply::getCreditCode, bo.getCreditCode())
            .eq(TsPartnerApply::getAuditStatus, PartnerAuditStatusEnum.PENDING.getCode())
            .ne(applyId != null, TsPartnerApply::getApplyId, applyId));
        if (dup) {
            throw new ServiceException("该主体在本空间已有审核中的入驻申请");
        }
    }

    private void persist(TsPartnerApply e, TsPartnerApplyBo bo, boolean withQualCheck) {
        boolean isNew = e.getApplyId() == null;
        String applyNo = e.getApplyNo();
        Long spaceId = e.getSpaceId();
        String status = e.getAuditStatus();
        Date applyTime = e.getApplyTime();
        Long applyUserId = e.getApplyUserId();
        MapstructUtils.convert(bo, e);
        e.setApplyNo(applyNo);
        e.setSpaceId(spaceId);
        e.setAuditStatus(status);
        e.setApplyTime(applyTime);
        e.setApplyUserId(applyUserId);
        if (StringUtils.isNotBlank(e.getCreditCode())) {
            e.setCreditCode(e.getCreditCode().toUpperCase());
        }
        if (StringUtils.isNotBlank(e.getIndustryCodes())) {
            e.setIndustryCodes(Arrays.stream(e.getIndustryCodes().split(",")).map(String::trim).map(String::toUpperCase)
                .filter(StringUtils::isNotBlank).distinct().collect(Collectors.joining(",")));
        }
        e.setOpenedRoles(e.getApplyRole());
        e.setRecommendDeptId(LoginHelper.getDeptId());
        if (isNew) {
            applyMapper.insert(e);
        } else {
            applyMapper.updateById(e);
        }
        // 资质：覆盖式
        if (bo.getQualifications() != null) {
            qualMapper.delete(Wrappers.<TsPartnerQualification>lambdaQuery().eq(TsPartnerQualification::getApplyId, e.getApplyId()));
            Date now = new Date();
            for (TsPartnerQualificationBo qb : bo.getQualifications()) {
                TsPartnerQualification q = MapstructUtils.convert(qb, TsPartnerQualification.class);
                q.setQualId(null);
                q.setApplyId(e.getApplyId());
                q.setPartnerId(null);
                q.setStatus(PartnerSupport.qualStatusOf(q.getValidUntil()));
                q.setCreateBy(LoginHelper.getUserId());
                q.setCreateTime(now);
                q.setUpdateBy(LoginHelper.getUserId());
                q.setUpdateTime(now);
                qualMapper.insert(q);
            }
        }
        if (bo.getAttachmentOssIds() != null) {
            attachmentService.replace(TsConstants.AttachBiz.PARTNER_APPLY, e.getApplyId(), ATTACH_FIELD, bo.getAttachmentOssIds());
        }
    }

    private String firstIndustry(String codes, Long spaceId) {
        if (StringUtils.isNotBlank(codes)) {
            String c = codes.split(",")[0].trim().toUpperCase();
            if (IndustryEnum.isValid(c)) {
                return c;
            }
        }
        TsSpace s = spaceMapper.selectById(spaceId);
        return s == null || StringUtils.isBlank(s.getIndustryCode()) ? "FIN" : s.getIndustryCode();
    }

    private static String mergeRoles(String opened, String applyRole) {
        LinkedHashSet<String> set = new LinkedHashSet<>();
        if (StringUtils.isNotBlank(opened)) {
            Arrays.stream(opened.split(",")).map(String::trim).filter(StringUtils::isNotBlank).forEach(set::add);
        }
        if (StringUtils.isNotBlank(applyRole)) {
            set.add(applyRole);
        }
        return String.join(",", set);
    }

    private void grantRole(Long userId, Long roleId) {
        if (sysUserService.selectUserById(userId) == null) {
            throw new ServiceException("绑定账号不存在");
        }
        List<Long> roleIds = new ArrayList<>(sysRoleService.selectRoleListByUserId(userId));
        if (!roleIds.contains(roleId)) {
            roleIds.add(roleId);
            sysUserService.insertUserAuth(userId, roleIds.toArray(new Long[0]));
        }
    }

    private void notifyResult(TsPartnerApply apply, boolean pass, String opinion, String partnerNo, Long accountUserId) {
        Set<Long> targets = new LinkedHashSet<>();
        if (apply.getCreateBy() != null) {
            targets.add(apply.getCreateBy());
        }
        if (apply.getApplyUserId() != null) {
            targets.add(apply.getApplyUserId());
        }
        if (accountUserId != null) {
            targets.add(accountUserId);
        }
        String title = pass ? "审核结果：「" + apply.getSubjectName() + "」入驻申请已通过" : "审核结果：「" + apply.getSubjectName() + "」入驻申请被驳回";
        String content = pass ? "伙伴编号 " + partnerNo + "，已建立伙伴档案并开始合作。" + (StringUtils.isBlank(opinion) ? "" : "审核意见：" + opinion)
            : "驳回原因：" + opinion + "。可修改后重新提交。";
        messageService.sendToUsers(MsgTypeEnum.AUDIT_RESULT.getCode(), apply.getSpaceId(), title, content, BIZ, apply.getApplyId(),
            pass ? ROUTE_PARTNER : ROUTE_AUDIT, targets);
    }

    private static String uniqueName(Set<String> used, String name, Long ossId) {
        String n = StringUtils.isBlank(name) ? ossId + ".bin" : name;
        if (used.add(n)) {
            return n;
        }
        int dot = n.lastIndexOf('.');
        String base = dot > 0 ? n.substring(0, dot) : n;
        String ext = dot > 0 ? n.substring(dot) : "";
        String u = base + "-" + ossId + ext;
        used.add(u);
        return u;
    }
}
