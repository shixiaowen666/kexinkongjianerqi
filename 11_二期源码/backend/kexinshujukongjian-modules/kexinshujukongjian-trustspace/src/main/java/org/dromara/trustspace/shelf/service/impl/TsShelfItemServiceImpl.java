package org.dromara.trustspace.shelf.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.ShelfObjTypeEnum;
import org.dromara.trustspace.common.service.ApproveLogService;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.dto.P1ProductDTO;
import org.dromara.trustspace.phase1.dto.P1ResourceDTO;
import org.dromara.trustspace.phase1.gateway.Phase1ProductGateway;
import org.dromara.trustspace.phase1.gateway.Phase1ResourceGateway;
import org.dromara.trustspace.reslib.service.support.ReslibEnricher;
import org.dromara.trustspace.shelf.domain.TsShelfApply;
import org.dromara.trustspace.shelf.domain.TsShelfItem;
import org.dromara.trustspace.shelf.domain.bo.TsShelfCandidateQueryBo;
import org.dromara.trustspace.shelf.domain.bo.TsShelfItemQueryBo;
import org.dromara.trustspace.shelf.domain.bo.TsShelfSubmitBo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfCandidateVo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfItemDetailVo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfItemVo;
import org.dromara.trustspace.shelf.mapper.TsShelfApplyMapper;
import org.dromara.trustspace.shelf.mapper.TsShelfItemMapper;
import org.dromara.trustspace.shelf.service.ITsShelfApplyService;
import org.dromara.trustspace.shelf.service.ITsShelfItemService;
import org.dromara.trustspace.shelf.service.support.ShelfScopeSupport;
import org.dromara.trustspace.space.domain.TsSpace;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 在架对象实现：列表 / 详情 / 下架（走申请流）/ 候选检索（经 Gateway）
 * <p>
 * 版本：v2.1.0  创建：AI研发（W1）  日期：2026-12-11
 * 修改记录：2026-12-13 v2.1.0 架构师 F-4：候选按目标空间展示（空间行业过滤 + 访问权校验 + 回填 spaceId/spaceName）
 *          2026-12-13 v2.2.0 W1 F-5/F-6：P06 并入 P07 —— 列表默认排序「待审批（AUDITING / 待审下架）优先 → 更新时间倒序」；
 *                     Vo 回填最近一次申请（lastApplyNo / lastApplyType / lastAuditStatus / lastApplicantName）供行内「审核」与批量审批
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsShelfItemServiceImpl implements ITsShelfItemService {

    private static final Set<String> ORDER_WHITELIST = Set.of("shelfTime", "objName", "shelfStatus");
    private static final int EXPORT_LIMIT = 5000;

    private final TsShelfItemMapper itemMapper;
    private final TsShelfApplyMapper applyMapper;
    private final ITsShelfApplyService applyService;
    private final ITsSpaceService spaceService;
    private final ShelfScopeSupport scope;
    private final ApproveLogService approveLogService;
    private final ReslibEnricher enricher;
    private final Phase1ResourceGateway resourceGateway;
    private final Phase1ProductGateway productGateway;

    @Override
    public TableDataInfo<TsShelfItemVo> page(TsShelfItemQueryBo bo, PageQuery pageQuery) {
        if (pageQuery.getPageSize() != null && pageQuery.getPageSize() > TsConstants.MAX_PAGE_SIZE) {
            pageQuery.setPageSize(TsConstants.MAX_PAGE_SIZE);
        }
        LambdaQueryWrapper<TsShelfItem> lqw = buildWrapper(bo);
        applyOrder(lqw, pageQuery);
        Page<TsShelfItemVo> page = itemMapper.selectVoPage(pageQuery.build(), lqw);
        fillLastApply(page.getRecords());
        return TableDataInfo.build(page);
    }

    /** F-5：回填最近一次申请摘要（P07 行内「审核」/ 批量审批依赖 lastAuditStatus == PENDING） */
    private void fillLastApply(List<TsShelfItemVo> rows) {
        if (rows == null || rows.isEmpty()) {
            return;
        }
        List<Long> ids = rows.stream().map(TsShelfItemVo::getLastApplyId).filter(Objects::nonNull).distinct().toList();
        if (ids.isEmpty()) {
            return;
        }
        Map<Long, TsShelfApply> applies = applyMapper.selectList(Wrappers.<TsShelfApply>lambdaQuery().in(TsShelfApply::getApplyId, ids))
            .stream().collect(Collectors.toMap(TsShelfApply::getApplyId, a -> a, (a, b) -> a));
        for (TsShelfItemVo vo : rows) {
            TsShelfApply a = vo.getLastApplyId() == null ? null : applies.get(vo.getLastApplyId());
            if (a != null) {
                vo.setLastApplyNo(a.getApplyNo());
                vo.setLastApplyType(a.getApplyType());
                vo.setLastAuditStatus(a.getAuditStatus());
                vo.setLastApplicantName(a.getApplicantName());
            }
        }
    }

    @Override
    public List<TsShelfItemVo> listForExport(TsShelfItemQueryBo bo) {
        // R5 统一导出守卫（台账 W5-R4-6）：超过 5000 行不静默截断，提示缩小筛选范围
        if (itemMapper.selectCount(buildWrapper(bo)) > EXPORT_LIMIT) {
            throw new ServiceException("导出结果超过 5000 行，请缩小筛选范围");
        }
        LambdaQueryWrapper<TsShelfItem> lqw = buildWrapper(bo).orderByDesc(TsShelfItem::getShelfTime);
        lqw.last("limit " + EXPORT_LIMIT);
        return itemMapper.selectVoList(lqw);
    }

    @Override
    public TsShelfItemDetailVo getById(Long itemId) {
        TsShelfItemVo brief = itemMapper.selectVoById(itemId);
        if (brief == null) {
            throw new ServiceException("在架记录不存在");
        }
        checkOwner(brief.getSpaceId(), brief.getSubjectId());
        TsShelfItemDetailVo vo = new TsShelfItemDetailVo();
        BeanUtils.copyProperties(brief, vo);
        if (brief.getLastApplyId() != null) {
            vo.setLastApply(applyMapper.selectVoById(brief.getLastApplyId()));
            vo.setLogs(approveLogService.list(TsConstants.ApproveBiz.SHELF_APPLY, brief.getLastApplyId()));
        } else {
            vo.setLogs(Collections.emptyList());
        }
        try {
            vo.setObjSnapshot(ShelfObjTypeEnum.PRODUCT.getCode().equals(brief.getObjType())
                ? productGateway.getById(brief.getObjId()) : resourceGateway.getById(brief.getObjId()));
        } catch (Exception ignore) {
            vo.setObjSnapshot(null);
        }
        vo.setCanOff("ON".equals(brief.getShelfStatus()));
        return vo;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Long off(Long itemId, String reason) {
        TsShelfItem item = itemMapper.selectById(itemId);
        if (item == null) {
            throw new ServiceException("在架记录不存在");
        }
        if (!"ON".equals(item.getShelfStatus())) {
            throw new ServiceException("仅在架对象可发起下架");
        }
        checkOwner(item.getSpaceId(), item.getSubjectId());
        TsShelfSubmitBo bo = new TsShelfSubmitBo();
        bo.setSpaceId(item.getSpaceId());
        bo.setObjType(item.getObjType());
        bo.setObjIds(List.of(item.getObjId()));
        bo.setApplyType("OFF");
        bo.setShelfDesc(StringUtils.isBlank(reason) ? "发起下架" : reason);
        return applyService.submit(bo).get(0);
    }

    @Override
    public TableDataInfo<TsShelfCandidateVo> candidates(ShelfObjTypeEnum type, TsShelfCandidateQueryBo bo, PageQuery pageQuery) {
        Long spaceId = scope.resolveSpaceId(bo == null ? null : bo.getSpaceId());
        // F-4：候选按目标空间展示。管理员 / 运营可切换任意空间；其他角色须对该空间有访问权（卖方 / 服务商按伙伴空间不再校验成员）
        TsSpace targetSpace = null;
        if (spaceId != null) {
            targetSpace = spaceService.getEntity(spaceId);
            if (targetSpace == null) {
                throw new ServiceException("子空间不存在");
            }
            if (scope.subjectScope() == null) {
                spaceService.checkAccess(spaceId);
            }
        }
        P1PageQuery q = new P1PageQuery();
        q.setPageNum(pageQuery.getPageNum() == null ? 1 : pageQuery.getPageNum());
        q.setPageSize(Math.min(pageQuery.getPageSize() == null ? 10 : pageQuery.getPageSize(), TsConstants.MAX_PAGE_SIZE));
        if (bo != null) {
            q.setKeyword(StringUtils.substring(StringUtils.trimToNull(bo.getKeyword()), 0, 50));
            q.setIndustryCode(StringUtils.trimToNull(bo.getIndustryCode()));
            q.setSubjectId(bo.getSubjectId());
        }
        // 一期对象无空间属性：所属空间 = 行业编码与空间行业一致（ts_space.industry_code 与一期 industry_code 同字典）
        if (targetSpace != null) {
            q.setIndustryCode(targetSpace.getIndustryCode());
        }
        // 卖方 / 服务商只检索本主体对象
        Long subject = scope.subjectScope();
        if (subject != null) {
            q.setSubjectId(subject);
        }
        q.setOrderBy("update_time");
        q.setAsc(false);
        List<TsShelfCandidateVo> rows;
        long total;
        if (type == ShelfObjTypeEnum.PRODUCT) {
            P1Page<P1ProductDTO> p = productGateway.page(q);
            rows = p.getRows().stream().map(this::toCandidate).collect(Collectors.toList());
            total = p.getTotal();
        } else {
            P1Page<P1ResourceDTO> p = resourceGateway.page(q);
            rows = p.getRows().stream().map(this::toCandidate).collect(Collectors.toList());
            total = p.getTotal();
        }
        Map<Long, String> status = enricher.shelfStatusMap(spaceId, type,
            rows.stream().map(TsShelfCandidateVo::getObjId).collect(Collectors.toList()));
        for (TsShelfCandidateVo c : rows) {
            String st = status.get(c.getObjId());
            c.setSpaceShelfStatus(st);
            c.setSelectable(st == null || "OFF".equals(st));
            if (targetSpace != null) {
                c.setSpaceId(targetSpace.getSpaceId());
                c.setSpaceName(targetSpace.getSpaceName());
            }
        }
        if (bo != null && Boolean.TRUE.equals(bo.getSelectableOnly())) {
            rows = rows.stream().filter(c -> Boolean.TRUE.equals(c.getSelectable())).collect(Collectors.toList());
        }
        return new TableDataInfo<>(rows, total);
    }

    // ------------------------------------------------------------------ private

    private TsShelfCandidateVo toCandidate(P1ProductDTO p) {
        TsShelfCandidateVo c = new TsShelfCandidateVo();
        c.setObjId(p.getProductId());
        c.setObjCode(p.getProductCode());
        c.setObjName(p.getProductName());
        c.setObjType(ShelfObjTypeEnum.PRODUCT.getCode());
        c.setCategory(p.getProductType());
        c.setSourceDept(p.getSubjectName());
        c.setSubjectId(p.getSubjectId());
        c.setSubjectName(p.getSubjectName());
        c.setVersion(p.getVersion());
        c.setIndustryCode(p.getIndustryCode());
        c.setUpdateTime(p.getUpdateTime());
        return c;
    }

    private TsShelfCandidateVo toCandidate(P1ResourceDTO r) {
        TsShelfCandidateVo c = new TsShelfCandidateVo();
        c.setObjId(r.getResourceId());
        c.setObjCode(r.getResourceCode());
        c.setObjName(r.getResourceName());
        c.setObjType(ShelfObjTypeEnum.RESOURCE.getCode());
        c.setCategory(StringUtils.isNotBlank(r.getCategoryL2()) ? r.getCategoryL1() + "/" + r.getCategoryL2() : r.getCategoryL1());
        c.setSourceDept(r.getSourceDept());
        c.setSubjectId(r.getSubjectId());
        c.setSubjectName(r.getSubjectName());
        c.setIndustryCode(r.getIndustryCode());
        c.setUpdateTime(r.getUpdateTime());
        return c;
    }

    private void checkOwner(Long spaceId, Long subjectId) {
        if (scope.isAuditor()) {
            return;
        }
        Long subject = scope.subjectScope();
        if (subject != null) {
            if (!subject.equals(subjectId)) {
                throw new ServiceException("仅可查看本主体的对象");
            }
            return;
        }
        spaceService.checkAccess(spaceId);
    }

    private LambdaQueryWrapper<TsShelfItem> buildWrapper(TsShelfItemQueryBo bo) {
        LambdaQueryWrapper<TsShelfItem> lqw = Wrappers.lambdaQuery();
        Long spaceId = scope.resolveSpaceId(bo == null ? null : bo.getSpaceId());
        lqw.eq(spaceId != null, TsShelfItem::getSpaceId, spaceId);
        if (bo != null) {
            lqw.eq(StringUtils.isNotBlank(bo.getObjType()), TsShelfItem::getObjType, bo.getObjType());
            lqw.in(bo.getShelfStatusList() != null && !bo.getShelfStatusList().isEmpty(), TsShelfItem::getShelfStatus, bo.getShelfStatusList());
            lqw.eq(bo.getSubjectId() != null, TsShelfItem::getSubjectId, bo.getSubjectId());
            lqw.ge(bo.getShelfFrom() != null, TsShelfItem::getShelfTime, bo.getShelfFrom());
            if (bo.getShelfTo() != null) {
                Calendar c = Calendar.getInstance();
                c.setTime(bo.getShelfTo());
                c.add(Calendar.DAY_OF_MONTH, 1);
                lqw.lt(TsShelfItem::getShelfTime, c.getTime());
            }
            if (StringUtils.isNotBlank(bo.getKeyword())) {
                String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
                lqw.and(w -> w.likeRight(TsShelfItem::getObjName, kw).or().likeRight(TsShelfItem::getObjCode, kw));
            }
        }
        Long subject = scope.subjectScope();
        if (subject != null) {
            lqw.eq(TsShelfItem::getSubjectId, subject);
        } else if (!scope.isAuditor()) {
            List<Long> spaceIds = spaceService.listMine().stream().map(s -> s.getSpaceId()).toList();
            if (spaceIds.isEmpty()) {
                lqw.eq(TsShelfItem::getSpaceId, -1L);
            } else {
                lqw.in(TsShelfItem::getSpaceId, spaceIds);
            }
        }
        return lqw;
    }

    private void applyOrder(LambdaQueryWrapper<TsShelfItem> lqw, PageQuery pageQuery) {
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.contains(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "objName" -> lqw.orderBy(true, asc, TsShelfItem::getObjName);
                case "shelfStatus" -> lqw.orderBy(true, asc, TsShelfItem::getShelfStatus);
                default -> lqw.orderBy(true, asc, TsShelfItem::getShelfTime);
            }
        } else {
            // F-5/F-6 默认排序：待审批（在架 AUDITING，或最近申请仍 PENDING 的待审下架）优先，其后按更新时间倒序
            lqw.last("order by case when shelf_status = 'AUDITING' or exists (select 1 from ts_shelf_apply a "
                + "where a.apply_id = ts_shelf_item.last_apply_id and a.audit_status = 'PENDING' and a.del_flag = '0') then 0 else 1 end, "
                + "update_time desc nulls last, create_time desc");
        }
        pageQuery.setOrderByColumn(null);
    }
}
