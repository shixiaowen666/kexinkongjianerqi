package org.dromara.trustspace.partner.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.UserService;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.service.SensitiveLogService;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.partner.domain.TsPartner;
import org.dromara.trustspace.partner.domain.TsPartnerCoopLog;
import org.dromara.trustspace.partner.domain.TsPartnerLevelLog;
import org.dromara.trustspace.partner.domain.TsPartnerQualification;
import org.dromara.trustspace.partner.domain.bo.*;
import org.dromara.trustspace.partner.domain.vo.TsPartnerContactVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerContributionVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerCoopLogVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerLevelLogVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerVo;
import org.dromara.trustspace.partner.enums.CoopStatusEnum;
import org.dromara.trustspace.partner.enums.PartnerLevelEnum;
import org.dromara.trustspace.partner.enums.QualStatusEnum;
import org.dromara.trustspace.partner.mapper.TsPartnerCoopLogMapper;
import org.dromara.trustspace.partner.mapper.TsPartnerLevelLogMapper;
import org.dromara.trustspace.partner.mapper.TsPartnerMapper;
import org.dromara.trustspace.partner.mapper.TsPartnerQualificationMapper;
import org.dromara.trustspace.partner.service.ITsPartnerService;
import org.dromara.trustspace.partner.service.support.PartnerSupport;
import org.dromara.trustspace.phase1.dto.P1OrderDTO;
import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.gateway.Phase1OrderGateway;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

/**
 * 伙伴档案 / 伙伴管理实现
 * <p>
 * 数据权限：审核员（11/12）全量；客户经理 / 部门负责人（13/14）本人为客户经理或本人创建的伙伴；卖方 / 服务商（15/16）仅自己绑定的伙伴。
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsPartnerServiceImpl implements ITsPartnerService {

    private static final String OBJ_TYPE = "PARTNER";
    /** 导出行数上限（统一规则 W5-R4-6） */
    private static final int EXPORT_LIMIT = 5000;
    private static final Set<String> COOP_LOG_TYPES = Set.of("RATING", "CONTRIBUTION");
    private static final Map<String, String> ORDER_WHITELIST = Map.of(
        "partnerName", "partnerName", "partnerLevel", "partnerLevel", "coopStatus", "coopStatus",
        "ratingScore", "ratingScore", "qualExpireDate", "qualExpireDate", "lastCoopTime", "lastCoopTime", "createTime", "createTime");

    private final TsPartnerMapper partnerMapper;
    private final TsPartnerQualificationMapper qualMapper;
    private final TsPartnerLevelLogMapper levelLogMapper;
    private final TsPartnerCoopLogMapper coopLogMapper;
    private final PartnerSupport support;
    private final SensitiveLogService sensitiveLogService;
    private final UserService userService;
    private final Phase1OrderGateway orderGateway;

    @Override
    public TableDataInfo<TsPartnerVo> page(TsPartnerQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsPartner> lqw = buildWrapper(bo);
        applyOrder(lqw, pageQuery);
        Page<TsPartnerVo> page = partnerMapper.selectVoPage(pageQuery.build(), lqw);
        enrichList(page.getRecords(), true);
        return TableDataInfo.build(page);
    }

    @Override
    public List<TsPartnerVo> listForExport(TsPartnerQueryBo bo) {
        // 导出守卫（统一规则 W5-R4-6）：最多 5000 行，超出不静默截断而是提示缩小范围（多查 1 行用于判断）
        LambdaQueryWrapper<TsPartner> lqw = buildWrapper(bo).orderByDesc(TsPartner::getCreateTime).last("limit " + (EXPORT_LIMIT + 1));
        List<TsPartnerVo> list = partnerMapper.selectVoList(lqw);
        if (list.size() > EXPORT_LIMIT) {
            throw new ServiceException("导出结果超过 " + EXPORT_LIMIT + " 行，请缩小筛选范围");
        }
        enrichList(list, true);
        sensitiveLogService.record("DOWNLOAD", OBJ_TYPE, 0L, "export", SpaceContext.of(bo.getSpaceId()), "导出伙伴名单 " + list.size() + " 条（已脱敏）");
        return list;
    }

    @Override
    public TsPartnerVo getById(Long partnerId) {
        TsPartner e = getEntity(partnerId);
        TsPartnerVo vo = MapstructUtils.convert(e, TsPartnerVo.class);
        enrichList(List.of(vo), true);
        vo.setQualifications(support.listQuals(null, partnerId));
        vo.setCoopLogs(coopLogs(partnerId, null));
        vo.setLevelLogs(levelLogMapper.selectVoList(Wrappers.<TsPartnerLevelLog>lambdaQuery()
            .eq(TsPartnerLevelLog::getPartnerId, partnerId).orderByDesc(TsPartnerLevelLog::getOperateTime)));
        return vo;
    }

    @Override
    public TsPartnerContactVo getFull(Long partnerId) {
        TsPartner e = getEntity(partnerId);
        sensitiveLogService.record("VIEW_PLAIN", OBJ_TYPE, partnerId, "contact", e.getSpaceId(), "查看伙伴联系方式明文");
        TsPartnerContactVo vo = new TsPartnerContactVo();
        vo.setPartnerId(partnerId);
        vo.setCreditCode(e.getCreditCode());
        vo.setLegalPerson(e.getLegalPerson());
        vo.setContactName(e.getContactName());
        vo.setContactPhone(e.getContactPhone());
        vo.setContactEmail(e.getContactEmail());
        return vo;
    }

    @Override
    public TsPartner getEntity(Long partnerId) {
        TsPartner e = partnerMapper.selectById(partnerId);
        if (e == null) {
            throw new ServiceException("伙伴不存在");
        }
        checkOwner(e);
        return e;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void edit(TsPartnerBo bo) {
        TsPartner e = getEntity(bo.getPartnerId());
        if (!support.isAuditor()) {
            throw new ServiceException("仅管理员 / 操作员可编辑伙伴档案");
        }
        if (StringUtils.isNotBlank(bo.getCapabilityTags()) && bo.getCapabilityTags().split(",").length > 10) {
            throw new ServiceException("能力标签最多 10 个");
        }
        if (bo.getManagerUserId() != null && StringUtils.isBlank(bo.getManagerName())) {
            bo.setManagerName(userService.selectNicknameById(bo.getManagerUserId()));
        }
        TsPartner upd = MapstructUtils.convert(bo, TsPartner.class);
        upd.setPartnerId(e.getPartnerId());
        partnerMapper.updateById(upd);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void changeLevel(TsPartnerLevelBo bo) {
        TsPartner e = getEntity(bo.getPartnerId());
        if (!PartnerLevelEnum.isValid(bo.getToLevel())) {
            throw new ServiceException("伙伴分级不合法");
        }
        if (bo.getToLevel().equals(e.getPartnerLevel())) {
            throw new ServiceException("目标分级与当前一致");
        }
        Date now = new Date();
        TsPartnerLevelLog log = new TsPartnerLevelLog();
        log.setPartnerId(e.getPartnerId());
        log.setFromLevel(e.getPartnerLevel());
        log.setToLevel(bo.getToLevel());
        log.setReason(bo.getReason());
        log.setOperatorId(LoginHelper.getUserId());
        log.setOperatorName(LoginHelper.getLoginUser().getNickname());
        log.setOperateTime(now);
        levelLogMapper.insert(log);
        TsPartner upd = new TsPartner();
        upd.setPartnerId(e.getPartnerId());
        upd.setPartnerLevel(bo.getToLevel());
        partnerMapper.updateById(upd);
        coop(e.getPartnerId(), "RATING", "LEVEL", log.getLogId(), "分级调整：" + label(e.getPartnerLevel()) + " → " + label(bo.getToLevel()),
            null, null, bo.getToLevel(), bo.getReason(), now);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void changeStatus(TsPartnerStatusBo bo) {
        TsPartner e = getEntity(bo.getPartnerId());
        if (!CoopStatusEnum.isValid(bo.getCoopStatus())) {
            throw new ServiceException("合作状态不合法");
        }
        if (bo.getCoopStatus().equals(e.getCoopStatus())) {
            throw new ServiceException("目标状态与当前一致");
        }
        if (CoopStatusEnum.TERMINATED.getCode().equals(e.getCoopStatus())) {
            throw new ServiceException("已终止合作的伙伴不可再变更状态");
        }
        Date now = new Date();
        TsPartner upd = new TsPartner();
        upd.setPartnerId(e.getPartnerId());
        upd.setCoopStatus(bo.getCoopStatus());
        partnerMapper.updateById(upd);
        coop(e.getPartnerId(), "STATUS", "PARTNER", e.getPartnerId(),
            "合作状态：" + CoopStatusEnum.valueOf(e.getCoopStatus()).getLabel() + " → " + CoopStatusEnum.valueOf(bo.getCoopStatus()).getLabel(),
            null, null, bo.getCoopStatus(), bo.getReason(), now);
    }

    @Override
    public List<TsPartnerCoopLogVo> coopLogs(Long partnerId, String logType) {
        getEntity(partnerId);
        return coopLogMapper.selectVoList(Wrappers.<TsPartnerCoopLog>lambdaQuery()
            .eq(TsPartnerCoopLog::getPartnerId, partnerId)
            .eq(StringUtils.isNotBlank(logType), TsPartnerCoopLog::getLogType, logType)
            .orderByDesc(TsPartnerCoopLog::getLogTime).last("limit 200"));
    }

    @Override
    public TsPartnerContributionVo contribution(Long partnerId) {
        TsPartner e = getEntity(partnerId);
        TsPartnerContributionVo vo = new TsPartnerContributionVo();
        vo.setPartnerId(partnerId);
        vo.setSubjectId(e.getSubjectId());
        vo.setOrderCount(0L);
        vo.setOrderAmount(BigDecimal.ZERO);
        vo.setRecentOrderCount(0L);
        vo.setRecentOrderAmount(BigDecimal.ZERO);
        vo.setRecentOrders(List.of());
        if (e.getSubjectId() != null) {
            // 一期订单只经 Gateway；按卖方主体取全部（上限 500）后在内存聚合，剔除 CLOSED
            P1PageQuery q = new P1PageQuery();
            q.setSubjectId(e.getSubjectId());
            q.setPageNum(1);
            q.setPageSize(500);
            P1Page<P1OrderDTO> page = orderGateway.page(q);
            List<P1OrderDTO> orders = page.getRows().stream().filter(o -> !"CLOSED".equals(o.getOrderStatus())).toList();
            Date since = new Date(System.currentTimeMillis() - 90L * 24 * 3600 * 1000);
            vo.setOrderCount((long) orders.size());
            vo.setOrderAmount(orders.stream().map(o -> o.getAmount() == null ? BigDecimal.ZERO : o.getAmount()).reduce(BigDecimal.ZERO, BigDecimal::add));
            List<P1OrderDTO> recent = orders.stream().filter(o -> o.getOrderTime() != null && o.getOrderTime().after(since)).toList();
            vo.setRecentOrderCount((long) recent.size());
            vo.setRecentOrderAmount(recent.stream().map(o -> o.getAmount() == null ? BigDecimal.ZERO : o.getAmount()).reduce(BigDecimal.ZERO, BigDecimal::add));
            vo.setRecentOrders(orders.stream().limit(10).toList());
        }
        List<TsPartnerCoopLog> logs = coopLogMapper.selectList(Wrappers.<TsPartnerCoopLog>lambdaQuery()
            .select(TsPartnerCoopLog::getLogType, TsPartnerCoopLog::getAmount, TsPartnerCoopLog::getScore).eq(TsPartnerCoopLog::getPartnerId, partnerId));
        vo.setManualContribution(logs.stream().filter(l -> "CONTRIBUTION".equals(l.getLogType()) && l.getAmount() != null)
            .map(TsPartnerCoopLog::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add));
        List<BigDecimal> scores = logs.stream().filter(l -> "RATING".equals(l.getLogType()) && l.getScore() != null).map(TsPartnerCoopLog::getScore).toList();
        vo.setRatingCount((long) scores.size());
        vo.setRatingScore(scores.isEmpty() ? e.getRatingScore()
            : scores.stream().reduce(BigDecimal.ZERO, BigDecimal::add).divide(BigDecimal.valueOf(scores.size()), 1, RoundingMode.HALF_UP));
        vo.setTaskTotal(logs.stream().filter(l -> "TASK".equals(l.getLogType())).count());
        vo.setTaskAccepted(logs.stream().filter(l -> "ACCEPT".equals(l.getLogType())).count());
        return vo;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long addCoopLog(TsPartnerCoopLogBo bo) {
        TsPartner e = getEntity(bo.getPartnerId());
        if (!COOP_LOG_TYPES.contains(bo.getLogType())) {
            throw new ServiceException("仅支持录入评级或贡献记录");
        }
        if ("RATING".equals(bo.getLogType()) && bo.getScore() == null) {
            throw new ServiceException("评级记录须填写评分");
        }
        Date now = new Date();
        Long id = coop(e.getPartnerId(), bo.getLogType(), "MANUAL", null, bo.getTitle(), bo.getScore(), bo.getAmount(), bo.getResult(), bo.getContent(), now);
        TsPartner upd = new TsPartner();
        upd.setPartnerId(e.getPartnerId());
        upd.setLastCoopTime(now);
        if ("RATING".equals(bo.getLogType())) {
            // 评分 = 全部 RATING 记录均值，一位小数
            List<TsPartnerCoopLog> ratings = coopLogMapper.selectList(Wrappers.<TsPartnerCoopLog>lambdaQuery()
                .select(TsPartnerCoopLog::getScore).eq(TsPartnerCoopLog::getPartnerId, e.getPartnerId())
                .eq(TsPartnerCoopLog::getLogType, "RATING").isNotNull(TsPartnerCoopLog::getScore));
            BigDecimal sum = ratings.stream().map(TsPartnerCoopLog::getScore).reduce(BigDecimal.ZERO, BigDecimal::add);
            if (!ratings.isEmpty()) {
                upd.setRatingScore(sum.divide(BigDecimal.valueOf(ratings.size()), 1, RoundingMode.HALF_UP));
            }
        }
        partnerMapper.updateById(upd);
        return id;
    }

    @Override
    public TsPartner currentPartner() {
        if (!LoginHelper.isLogin()) {
            return null;
        }
        return partnerMapper.selectOne(Wrappers.<TsPartner>lambdaQuery().eq(TsPartner::getAccountUserId, LoginHelper.getUserId()).last("limit 1"));
    }

    @Override
    public boolean canAcceptTask(Long partnerId) {
        TsPartner e = partnerMapper.selectById(partnerId);
        return e != null && CoopStatusEnum.ACTIVE.getCode().equals(e.getCoopStatus());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void refreshQualStatus(Long partnerId) {
        List<TsPartnerQualification> quals = qualMapper.selectList(Wrappers.<TsPartnerQualification>lambdaQuery().eq(TsPartnerQualification::getPartnerId, partnerId));
        List<String> statuses = new ArrayList<>();
        Date expire = null;
        for (TsPartnerQualification q : quals) {
            String s = PartnerSupport.qualStatusOf(q.getValidUntil());
            statuses.add(s);
            if (!s.equals(q.getStatus())) {
                TsPartnerQualification u = new TsPartnerQualification();
                u.setQualId(q.getQualId());
                u.setStatus(s);
                qualMapper.updateById(u);
            }
            if (q.getValidUntil() != null && (expire == null || q.getValidUntil().before(expire))) {
                expire = q.getValidUntil();
            }
        }
        TsPartner upd = new TsPartner();
        upd.setPartnerId(partnerId);
        upd.setQualStatus(quals.isEmpty() ? QualStatusEnum.VALID.getCode() : PartnerSupport.worst(statuses));
        upd.setQualExpireDate(expire);
        partnerMapper.updateById(upd);
    }

    // ------------------------------------------------------------------ private

    private LambdaQueryWrapper<TsPartner> buildWrapper(TsPartnerQueryBo bo) {
        LambdaQueryWrapper<TsPartner> lqw = Wrappers.lambdaQuery();
        Long spaceId = SpaceContext.of(bo.getSpaceId());
        lqw.eq(spaceId != null, TsPartner::getSpaceId, spaceId);
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.like(TsPartner::getPartnerName, kw).or().like(TsPartner::getDisplayName, kw)
                .or().likeRight(TsPartner::getPartnerNo, kw.toUpperCase()).or().likeRight(TsPartner::getCreditCode, kw.toUpperCase()));
        }
        lqw.in(notEmpty(bo.getPartnerLevels()), TsPartner::getPartnerLevel, bo.getPartnerLevels());
        lqw.in(notEmpty(bo.getCoopStatusList()), TsPartner::getCoopStatus, bo.getCoopStatusList());
        lqw.in(notEmpty(bo.getSubjectTypes()), TsPartner::getSubjectType, bo.getSubjectTypes());
        lqw.in(notEmpty(bo.getQualStatusList()), TsPartner::getQualStatus, bo.getQualStatusList());
        lqw.like(StringUtils.isNotBlank(bo.getRole()), TsPartner::getRoles, bo.getRole());
        lqw.like(StringUtils.isNotBlank(bo.getCapabilityTag()), TsPartner::getCapabilityTags, bo.getCapabilityTag());
        lqw.eq(bo.getManagerUserId() != null, TsPartner::getManagerUserId, bo.getManagerUserId());
        if (Boolean.TRUE.equals(bo.getExpiringOnly())) {
            lqw.in(TsPartner::getQualStatus, QualStatusEnum.EXPIRING.getCode(), QualStatusEnum.EXPIRED.getCode());
        }
        applyScope(lqw);
        return lqw;
    }

    private void applyScope(LambdaQueryWrapper<TsPartner> lqw) {
        if (support.isAuditor()) {
            return;
        }
        Long uid = LoginHelper.getUserId();
        if (support.isStaff()) {
            lqw.and(w -> w.eq(TsPartner::getManagerUserId, uid).or().eq(TsPartner::getCreateBy, uid));
        } else {
            lqw.eq(TsPartner::getAccountUserId, uid);
        }
    }

    private void checkOwner(TsPartner e) {
        if (support.isAuditor()) {
            return;
        }
        Long uid = LoginHelper.getUserId();
        boolean ok = support.isStaff() ? (Objects.equals(e.getManagerUserId(), uid) || Objects.equals(e.getCreateBy(), uid))
            : Objects.equals(e.getAccountUserId(), uid);
        if (!ok) {
            throw new ServiceException("无权访问该伙伴档案");
        }
    }

    private void applyOrder(LambdaQueryWrapper<TsPartner> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.containsKey(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "partnerName" -> lqw.orderBy(true, asc, TsPartner::getPartnerName);
                case "partnerLevel" -> lqw.orderBy(true, asc, TsPartner::getPartnerLevel);
                case "coopStatus" -> lqw.orderBy(true, asc, TsPartner::getCoopStatus);
                case "ratingScore" -> lqw.orderBy(true, asc, TsPartner::getRatingScore);
                case "qualExpireDate" -> lqw.orderBy(true, asc, TsPartner::getQualExpireDate);
                case "lastCoopTime" -> lqw.orderBy(true, asc, TsPartner::getLastCoopTime);
                default -> lqw.orderBy(true, asc, TsPartner::getCreateTime);
            }
            pageQuery.setOrderByColumn(null);
        } else {
            lqw.orderByDesc(TsPartner::getCreateTime);
        }
    }

    private void enrichList(List<TsPartnerVo> list, boolean mask) {
        if (list.isEmpty()) {
            return;
        }
        Map<Long, String> spaces = support.spaceNames(list.stream().map(TsPartnerVo::getSpaceId).toList());
        for (TsPartnerVo vo : list) {
            vo.setSpaceName(spaces.get(vo.getSpaceId()));
            vo.setIndustryNames(support.industryNames(vo.getIndustryCodes()));
            // 资质状态按当前日期实时计算（种子数据可能滞后）
            if (vo.getQualExpireDate() != null) {
                vo.setQualStatus(PartnerSupport.qualStatusOf(vo.getQualExpireDate()));
            }
            if (vo.getAccountUserId() != null) {
                vo.setAccountUserName(userService.selectNicknameById(vo.getAccountUserId()));
            }
            if (mask) {
                vo.setContactPhone(MaskUtils.phone(vo.getContactPhone()));
                vo.setContactEmail(MaskUtils.email(vo.getContactEmail()));
                vo.setCreditCode(MaskUtils.creditCode(vo.getCreditCode()));
                vo.setLegalPerson(MaskUtils.name(vo.getLegalPerson()));
            }
        }
    }

    private Long coop(Long partnerId, String type, String refType, Long refId, String title, BigDecimal score, BigDecimal amount,
                      String result, String content, Date time) {
        TsPartnerCoopLog log = new TsPartnerCoopLog();
        log.setPartnerId(partnerId);
        log.setLogType(type);
        log.setRefType(refType);
        log.setRefId(refId);
        log.setTitle(title);
        log.setScore(score);
        log.setAmount(amount);
        log.setResult(result);
        log.setContent(content);
        log.setOperatorId(LoginHelper.getUserId());
        log.setOperatorName(LoginHelper.getLoginUser().getNickname());
        log.setLogTime(time);
        coopLogMapper.insert(log);
        return log.getLogId();
    }

    private static String label(String level) {
        return Arrays.stream(PartnerLevelEnum.values()).filter(l -> l.getCode().equals(level)).map(PartnerLevelEnum::getLabel).findFirst().orElse(level);
    }

    private static boolean notEmpty(List<?> l) {
        return l != null && !l.isEmpty();
    }
}
