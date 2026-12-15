package org.dromara.trustspace.reslib.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.dto.OssDTO;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.OssService;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.domain.TsAttachment;
import org.dromara.trustspace.common.enums.ApproveActionEnum;
import org.dromara.trustspace.common.enums.IndustryEnum;
import org.dromara.trustspace.common.enums.ShelfObjTypeEnum;
import org.dromara.trustspace.common.enums.SolutionStatusEnum;
import org.dromara.trustspace.common.mapper.TsAttachmentMapper;
import org.dromara.trustspace.common.service.ApproveLogService;
import org.dromara.trustspace.common.service.AttachmentService;
import org.dromara.trustspace.common.service.BizNoService;
import org.dromara.trustspace.common.service.SensitiveLogService;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.phase1.dto.P1ProductDTO;
import org.dromara.trustspace.phase1.dto.P1ResourceDTO;
import org.dromara.trustspace.phase1.gateway.Phase1ProductGateway;
import org.dromara.trustspace.phase1.gateway.Phase1ResourceGateway;
import org.dromara.trustspace.reslib.domain.TsSolution;
import org.dromara.trustspace.reslib.domain.TsSolutionRef;
import org.dromara.trustspace.reslib.domain.TsSolutionRel;
import org.dromara.trustspace.reslib.domain.bo.TsSolutionBo;
import org.dromara.trustspace.reslib.domain.bo.TsSolutionQueryBo;
import org.dromara.trustspace.reslib.domain.vo.TsSolutionRelVo;
import org.dromara.trustspace.reslib.domain.vo.TsSolutionVo;
import org.dromara.trustspace.reslib.mapper.TsSolutionMapper;
import org.dromara.trustspace.reslib.mapper.TsSolutionRefMapper;
import org.dromara.trustspace.reslib.mapper.TsSolutionRelMapper;
import org.dromara.trustspace.reslib.service.ITsSolutionService;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 场景解决方案实现
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsSolutionServiceImpl implements ITsSolutionService {

    private static final String BIZ = TsConstants.ApproveBiz.SOLUTION;
    private static final String ATTACH_FIELD = "files";
    private static final Set<String> ADMIN_ROLES = Set.of("superadmin", "ts_admin");
    private static final Map<String, String> ORDER_WHITELIST = Map.of(
        "solutionName", "solution_name", "createTime", "create_time", "updateTime", "update_time");

    private final TsSolutionMapper solutionMapper;
    private final TsSolutionRelMapper relMapper;
    private final TsSolutionRefMapper refMapper;
    private final TsAttachmentMapper attachmentMapper;
    private final AttachmentService attachmentService;
    private final ApproveLogService approveLogService;
    private final BizNoService bizNoService;
    private final SensitiveLogService sensitiveLogService;
    private final Phase1ProductGateway productGateway;
    private final Phase1ResourceGateway resourceGateway;
    private final ITsSpaceService spaceService;
    private final OssService ossService;

    @Override
    public TableDataInfo<TsSolutionVo> page(TsSolutionQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsSolution> lqw = Wrappers.lambdaQuery();
        if (bo != null) {
            if (StringUtils.isNotBlank(bo.getKeyword())) {
                String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
                List<Long> byAttach = attachmentMapper.selectList(Wrappers.<TsAttachment>lambdaQuery().select(TsAttachment::getBizId)
                        .eq(TsAttachment::getBizType, TsConstants.AttachBiz.SOLUTION).like(TsAttachment::getFileName, kw))
                    .stream().map(TsAttachment::getBizId).distinct().collect(Collectors.toList());
                lqw.and(w -> {
                    w.like(TsSolution::getSolutionName, kw);
                    if (!byAttach.isEmpty()) {
                        w.or().in(TsSolution::getSolutionId, byAttach);
                    }
                });
            }
            lqw.in(bo.getIndustryCodes() != null && !bo.getIndustryCodes().isEmpty(), TsSolution::getIndustryCode, bo.getIndustryCodes());
            lqw.in(bo.getStatusList() != null && !bo.getStatusList().isEmpty(), TsSolution::getPublishStatus, bo.getStatusList());
            lqw.ge(bo.getUpdateFrom() != null, TsSolution::getUpdateTime, bo.getUpdateFrom());
            lqw.le(bo.getUpdateTo() != null, TsSolution::getUpdateTime, bo.getUpdateTo());
            if (StringUtils.isNotBlank(bo.getRelObjName())) {
                List<Long> ids = relMapper.selectList(Wrappers.<TsSolutionRel>lambdaQuery().select(TsSolutionRel::getSolutionId)
                        .like(TsSolutionRel::getObjName, bo.getRelObjName().trim()))
                    .stream().map(TsSolutionRel::getSolutionId).distinct().collect(Collectors.toList());
                if (ids.isEmpty()) {
                    return TableDataInfo.build(Collections.emptyList());
                }
                lqw.in(TsSolution::getSolutionId, ids);
            }
            lqw.eq(Boolean.TRUE.equals(bo.getMineOnly()), TsSolution::getOwnerUserId, LoginHelper.getUserId());
        }
        // 非管理员：草稿只见本人；已发布 / 已下架全域可见
        if (!isAdmin()) {
            Long uid = LoginHelper.getUserId();
            lqw.and(w -> w.ne(TsSolution::getPublishStatus, SolutionStatusEnum.DRAFT.getCode()).or().eq(TsSolution::getOwnerUserId, uid));
        }
        applyOrder(lqw, pageQuery);
        Page<TsSolutionVo> page = solutionMapper.selectVoPage(pageQuery.build(), lqw);
        enrichList(page.getRecords());
        return TableDataInfo.build(page);
    }

    @Override
    public List<TsSolutionVo> listPublished(String industryCode, Integer limit) {
        LambdaQueryWrapper<TsSolution> lqw = Wrappers.<TsSolution>lambdaQuery()
            .eq(TsSolution::getPublishStatus, SolutionStatusEnum.PUBLISHED.getCode())
            .eq(StringUtils.isNotBlank(industryCode), TsSolution::getIndustryCode, industryCode)
            .orderByDesc(TsSolution::getPublishTime);
        if (limit != null && limit > 0) {
            lqw.last("limit " + Math.min(limit, TsConstants.MAX_PAGE_SIZE));
        }
        List<TsSolutionVo> list = solutionMapper.selectVoList(lqw);
        enrichList(list);
        return list;
    }

    @Override
    public TsSolutionVo detail(Long solutionId) {
        TsSolutionVo vo = solutionMapper.selectVoById(solutionId);
        if (vo == null) {
            throw new ServiceException("方案不存在");
        }
        if (SolutionStatusEnum.DRAFT.getCode().equals(vo.getPublishStatus()) && !canEdit(vo.getOwnerUserId(), vo.getOwnerDeptId())) {
            throw new ServiceException("草稿仅录入人可见");
        }
        enrichList(List.of(vo));
        List<TsSolutionRel> rels = relMapper.selectList(Wrappers.<TsSolutionRel>lambdaQuery()
            .eq(TsSolutionRel::getSolutionId, solutionId).orderByAsc(TsSolutionRel::getSortNo));
        List<Long> pids = rels.stream().filter(r -> "PRODUCT".equals(r.getRelType())).map(TsSolutionRel::getObjId).collect(Collectors.toList());
        List<Long> rids = rels.stream().filter(r -> "RESOURCE".equals(r.getRelType())).map(TsSolutionRel::getObjId).collect(Collectors.toList());
        Map<Long, P1ProductDTO> pm = productGateway.mapByIds(pids);
        Map<Long, P1ResourceDTO> rm = resourceGateway.mapByIds(rids);
        vo.setProducts(rels.stream().filter(r -> "PRODUCT".equals(r.getRelType())).map(r -> {
            TsSolutionRelVo x = baseRel(r);
            P1ProductDTO p = pm.get(r.getObjId());
            x.setObjCode(p == null ? null : p.getProductCode());
            x.setAvailable(p != null && "ON".equals(p.getShelfStatus()));
            return x;
        }).collect(Collectors.toList()));
        vo.setResources(rels.stream().filter(r -> "RESOURCE".equals(r.getRelType())).map(r -> {
            TsSolutionRelVo x = baseRel(r);
            P1ResourceDTO p = rm.get(r.getObjId());
            x.setObjCode(p == null ? null : p.getResourceCode());
            x.setAvailable(p != null && "ON".equals(p.getShelfStatus()));
            return x;
        }).collect(Collectors.toList()));
        vo.setAttachments(attachmentService.list(TsConstants.AttachBiz.SOLUTION, solutionId, ATTACH_FIELD));
        if (vo.getArchOssId() != null) {
            List<OssDTO> oss = ossService.selectByIds(String.valueOf(vo.getArchOssId()));
            vo.setArchUrl(oss == null || oss.isEmpty() ? null : oss.get(0).getUrl());
        }
        sensitiveLogService.visit(ShelfObjTypeEnum.SOLUTION.getCode(), solutionId, SpaceContext.current());
        return vo;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long add(TsSolutionBo bo) {
        validate(bo);
        TsSolution e = MapstructUtils.convert(bo, TsSolution.class);
        e.setSolutionId(null);
        e.setSolutionNo(bizNoService.nextDaily(TsConstants.SeqKey.SOLUTION));
        e.setSpaceId(SpaceContext.of(bo.getSpaceId()));
        e.setPublishStatus(SolutionStatusEnum.DRAFT.getCode());
        e.setOwnerUserId(LoginHelper.getUserId());
        e.setOwnerName(LoginHelper.getLoginUser().getNickname());
        e.setOwnerDeptId(LoginHelper.getDeptId());
        solutionMapper.insert(e);
        saveRels(e.getSolutionId(), bo);
        attachmentService.replace(TsConstants.AttachBiz.SOLUTION, e.getSolutionId(), ATTACH_FIELD, bo.getAttachmentIds());
        approveLogService.record(BIZ, e.getSolutionId(), "新建方案", ApproveActionEnum.SAVE_DRAFT, null, e.getPublishStatus(), null);
        return e.getSolutionId();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void edit(TsSolutionBo bo) {
        if (bo.getSolutionId() == null) {
            throw new ServiceException("方案 ID 不能为空");
        }
        TsSolution old = mustGet(bo.getSolutionId());
        if (!canEdit(old.getOwnerUserId(), old.getOwnerDeptId())) {
            throw new ServiceException("仅录入人与本部门管理员可编辑");
        }
        if (SolutionStatusEnum.PUBLISHED.getCode().equals(old.getPublishStatus())) {
            throw new ServiceException("已发布方案为只读，请先下架后再编辑");
        }
        validate(bo);
        TsSolution e = MapstructUtils.convert(bo, TsSolution.class);
        e.setSolutionNo(null);
        e.setSpaceId(null);
        e.setPublishStatus(null);
        solutionMapper.updateById(e);
        relMapper.delete(Wrappers.<TsSolutionRel>lambdaQuery().eq(TsSolutionRel::getSolutionId, e.getSolutionId()));
        saveRels(e.getSolutionId(), bo);
        attachmentService.replace(TsConstants.AttachBiz.SOLUTION, e.getSolutionId(), ATTACH_FIELD, bo.getAttachmentIds());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void publish(Long solutionId) {
        TsSolution s = mustGet(solutionId);
        if (SolutionStatusEnum.PUBLISHED.getCode().equals(s.getPublishStatus())) {
            throw new ServiceException("方案已是发布状态");
        }
        String from = s.getPublishStatus();
        TsSolution upd = new TsSolution();
        upd.setSolutionId(solutionId);
        upd.setPublishStatus(SolutionStatusEnum.PUBLISHED.getCode());
        upd.setPublishTime(new Date());
        solutionMapper.updateById(upd);
        approveLogService.record(BIZ, solutionId, "发布方案", ApproveActionEnum.APPROVE, from, SolutionStatusEnum.PUBLISHED.getCode(), null);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void offline(Long solutionId) {
        TsSolution s = mustGet(solutionId);
        if (!SolutionStatusEnum.PUBLISHED.getCode().equals(s.getPublishStatus())) {
            throw new ServiceException("仅已发布方案可下架");
        }
        TsSolution upd = new TsSolution();
        upd.setSolutionId(solutionId);
        upd.setPublishStatus(SolutionStatusEnum.OFFLINE.getCode());
        solutionMapper.updateById(upd);
        approveLogService.record(BIZ, solutionId, "下架方案", ApproveActionEnum.OFFLINE, SolutionStatusEnum.PUBLISHED.getCode(),
            SolutionStatusEnum.OFFLINE.getCode(), null);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void remove(Long solutionId) {
        TsSolution s = mustGet(solutionId);
        if (!SolutionStatusEnum.DRAFT.getCode().equals(s.getPublishStatus())) {
            throw new ServiceException("仅草稿可删除");
        }
        if (!canEdit(s.getOwnerUserId(), s.getOwnerDeptId())) {
            throw new ServiceException("仅录入人可删除草稿");
        }
        solutionMapper.deleteById(solutionId);
        relMapper.delete(Wrappers.<TsSolutionRel>lambdaQuery().eq(TsSolutionRel::getSolutionId, solutionId));
        attachmentService.removeByBiz(TsConstants.AttachBiz.SOLUTION, solutionId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long reference(Long solutionId, Long demandId) {
        TsSolution s = mustGet(solutionId);
        if (!SolutionStatusEnum.PUBLISHED.getCode().equals(s.getPublishStatus())) {
            throw new ServiceException("仅已发布方案可引用");
        }
        if (demandId == null) {
            throw new ServiceException("需求 ID 不能为空");
        }
        TsSolutionRef ref = new TsSolutionRef();
        ref.setSolutionId(solutionId);
        ref.setDemandId(demandId);
        ref.setRefUserId(LoginHelper.getUserId());
        ref.setRefTime(new Date());
        refMapper.insert(ref);
        return ref.getRefId();
    }

    // ------------------------------------------------------------------ private

    private void validate(TsSolutionBo bo) {
        if (!IndustryEnum.isValid(bo.getIndustryCode())) {
            throw new ServiceException("所属行业取值非法");
        }
        if (bo.getProductIds() != null && !bo.getProductIds().isEmpty()
            && productGateway.mapByIds(bo.getProductIds()).size() != new HashSet<>(bo.getProductIds()).size()) {
            throw new ServiceException("部分数据产品不存在");
        }
        if (bo.getResourceIds() != null && !bo.getResourceIds().isEmpty()
            && resourceGateway.mapByIds(bo.getResourceIds()).size() != new HashSet<>(bo.getResourceIds()).size()) {
            throw new ServiceException("部分数据资源不存在");
        }
    }

    private void saveRels(Long solutionId, TsSolutionBo bo) {
        List<TsSolutionRel> rels = new ArrayList<>();
        if (bo.getProductIds() != null) {
            Map<Long, P1ProductDTO> pm = productGateway.mapByIds(bo.getProductIds());
            int i = 0;
            for (Long id : new LinkedHashSet<>(bo.getProductIds())) {
                rels.add(rel(solutionId, "PRODUCT", id, pm.get(id) == null ? null : pm.get(id).getProductName(), i++));
            }
        }
        if (bo.getResourceIds() != null) {
            Map<Long, P1ResourceDTO> rm = resourceGateway.mapByIds(bo.getResourceIds());
            int i = 0;
            for (Long id : new LinkedHashSet<>(bo.getResourceIds())) {
                rels.add(rel(solutionId, "RESOURCE", id, rm.get(id) == null ? null : rm.get(id).getResourceName(), i++));
            }
        }
        if (!rels.isEmpty()) {
            relMapper.insertBatch(rels);
        }
    }

    private TsSolutionRel rel(Long sid, String type, Long objId, String name, int sort) {
        TsSolutionRel r = new TsSolutionRel();
        r.setSolutionId(sid);
        r.setRelType(type);
        r.setObjId(objId);
        r.setObjName(name);
        r.setSortNo(sort);
        return r;
    }

    private TsSolutionRelVo baseRel(TsSolutionRel r) {
        TsSolutionRelVo x = new TsSolutionRelVo();
        x.setObjId(r.getObjId());
        x.setObjName(r.getObjName());
        x.setSortNo(r.getSortNo());
        return x;
    }

    private void enrichList(List<TsSolutionVo> list) {
        if (list == null || list.isEmpty()) {
            return;
        }
        List<Long> ids = list.stream().map(TsSolutionVo::getSolutionId).collect(Collectors.toList());
        Map<Long, int[]> relCnt = new HashMap<>();
        relMapper.selectList(Wrappers.<TsSolutionRel>lambdaQuery().select(TsSolutionRel::getSolutionId, TsSolutionRel::getRelType)
            .in(TsSolutionRel::getSolutionId, ids)).forEach(r -> {
            int[] c = relCnt.computeIfAbsent(r.getSolutionId(), k -> new int[2]);
            if ("PRODUCT".equals(r.getRelType())) {
                c[0]++;
            } else {
                c[1]++;
            }
        });
        Map<Long, Long> refCnt = refMapper.selectList(Wrappers.<TsSolutionRef>lambdaQuery().select(TsSolutionRef::getSolutionId)
                .in(TsSolutionRef::getSolutionId, ids))
            .stream().collect(Collectors.groupingBy(TsSolutionRef::getSolutionId, Collectors.counting()));
        Map<Long, Long> attCnt = attachmentService.countByBizIds(TsConstants.AttachBiz.SOLUTION, ids);
        Map<Long, String> spaceNames = new HashMap<>();
        for (TsSolutionVo v : list) {
            int[] c = relCnt.getOrDefault(v.getSolutionId(), new int[2]);
            v.setProductCount(c[0]);
            v.setResourceCount(c[1]);
            v.setRefCount(refCnt.getOrDefault(v.getSolutionId(), 0L).intValue());
            v.setAttachmentCount(attCnt.getOrDefault(v.getSolutionId(), 0L).intValue());
            v.setIndustryName(IndustryEnum.labelOf(v.getIndustryCode()));
            // 门户匿名态（@SaIgnore 的 listPublished）无登录用户，editable 固定 false
            v.setEditable(LoginHelper.isLogin() && canEdit(v.getOwnerUserId(), v.getOwnerDeptId()));
            if (v.getSpaceId() != null) {
                v.setSpaceName(spaceNames.computeIfAbsent(v.getSpaceId(), id -> {
                    TsSpace s = spaceService.getEntity(id);
                    return s == null ? null : s.getSpaceName();
                }));
            }
            // 列表不下发富文本正文，减小体积
            v.setApproach(null);
        }
    }

    private TsSolution mustGet(Long id) {
        TsSolution s = solutionMapper.selectById(id);
        if (s == null) {
            throw new ServiceException("方案不存在");
        }
        return s;
    }

    private boolean isAdmin() {
        return LoginHelper.getLoginUser().getRoles().stream().anyMatch(r -> ADMIN_ROLES.contains(r.getRoleKey()));
    }

    /** 录入人 / 本部门管理员 / 平台管理员 */
    private boolean canEdit(Long ownerUserId, Long ownerDeptId) {
        if (isAdmin()) {
            return true;
        }
        Long uid = LoginHelper.getUserId();
        if (Objects.equals(uid, ownerUserId)) {
            return true;
        }
        boolean deptLeader = LoginHelper.getLoginUser().getRoles().stream().anyMatch(r -> "ts_dept_leader".equals(r.getRoleKey()));
        return deptLeader && ownerDeptId != null && Objects.equals(ownerDeptId, LoginHelper.getDeptId());
    }

    private void applyOrder(LambdaQueryWrapper<TsSolution> lqw, PageQuery pq) {
        String col = pq.getOrderByColumn() == null ? null : ORDER_WHITELIST.get(pq.getOrderByColumn());
        boolean asc = !"desc".equalsIgnoreCase(pq.getIsAsc()) && !"descending".equalsIgnoreCase(pq.getIsAsc());
        if (col == null) {
            lqw.orderByDesc(TsSolution::getUpdateTime);
            return;
        }
        switch (col) {
            case "solution_name" -> lqw.orderBy(true, asc, TsSolution::getSolutionName);
            case "create_time" -> lqw.orderBy(true, asc, TsSolution::getCreateTime);
            default -> lqw.orderBy(true, asc, TsSolution::getUpdateTime);
        }
        pq.setOrderByColumn(null);
    }
}
