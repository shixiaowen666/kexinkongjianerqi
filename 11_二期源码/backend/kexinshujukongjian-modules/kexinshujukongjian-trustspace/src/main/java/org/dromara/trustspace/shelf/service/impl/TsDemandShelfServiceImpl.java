package org.dromara.trustspace.shelf.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.enums.ApproveActionEnum;
import org.dromara.trustspace.common.service.ApproveLogService;
import org.dromara.trustspace.common.service.TodoService;
import org.dromara.trustspace.common.util.SpaceContext;
import org.dromara.trustspace.shelf.domain.TsDemandShelf;
import org.dromara.trustspace.shelf.domain.bo.TsDemandShelfAuditBo;
import org.dromara.trustspace.shelf.domain.bo.TsDemandShelfQueryBo;
import org.dromara.trustspace.shelf.domain.vo.TsDemandShelfVo;
import org.dromara.trustspace.shelf.mapper.TsDemandShelfMapper;
import org.dromara.trustspace.shelf.service.ITsDemandShelfService;
import org.dromara.trustspace.shelf.service.support.ShelfScopeSupport;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 需求超市上架审核实现
 * <p>
 * 需求摘要（编号 / 名称 / 提出方 / 紧急度）只读关联 ts_demand（W4/W5 实体未落地前经 JdbcTemplate 只读取摘要，不写）。
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsDemandShelfServiceImpl implements ITsDemandShelfService {

    private static final String BIZ = TsConstants.ApproveBiz.DEMAND_SHELF;
    private static final String PENDING = "PENDING";
    private static final String APPROVED = "APPROVED";
    private static final String REJECTED = "REJECTED";
    private static final String ON = "ON";
    private static final String OFF = "OFF";

    private final TsDemandShelfMapper shelfMapper;
    private final ITsSpaceService spaceService;
    private final ShelfScopeSupport scope;
    private final ApproveLogService approveLogService;
    private final TodoService todoService;
    private final JdbcTemplate jdbcTemplate;

    @Override
    public TableDataInfo<TsDemandShelfVo> page(TsDemandShelfQueryBo bo, PageQuery pageQuery) {
        if (pageQuery.getPageSize() != null && pageQuery.getPageSize() > TsConstants.MAX_PAGE_SIZE) {
            pageQuery.setPageSize(TsConstants.MAX_PAGE_SIZE);
        }
        LambdaQueryWrapper<TsDemandShelf> lqw = Wrappers.lambdaQuery();
        Long spaceId = SpaceContext.of(bo == null ? null : bo.getSpaceId());
        lqw.eq(spaceId != null, TsDemandShelf::getSpaceId, spaceId);
        if (bo != null) {
            lqw.in(bo.getAuditStatusList() != null && !bo.getAuditStatusList().isEmpty(), TsDemandShelf::getAuditStatus, bo.getAuditStatusList());
            lqw.in(bo.getShelfStatusList() != null && !bo.getShelfStatusList().isEmpty(), TsDemandShelf::getShelfStatus, bo.getShelfStatusList());
            if (StringUtils.isNotBlank(bo.getKeyword())) {
                String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
                List<Long> ids = jdbcTemplate.queryForList(
                    "select demand_id from ts_demand where del_flag = '0' and (demand_name like ? or demand_no like ?)", Long.class, kw + "%", kw + "%");
                if (ids.isEmpty()) {
                    return TableDataInfo.build(Collections.emptyList());
                }
                lqw.in(TsDemandShelf::getDemandId, ids);
            }
        }
        if (!scope.isAuditor()) {
            List<Long> spaceIds = spaceService.listMine().stream().map(s -> s.getSpaceId()).toList();
            if (spaceIds.isEmpty()) {
                return TableDataInfo.build(Collections.emptyList());
            }
            lqw.in(TsDemandShelf::getSpaceId, spaceIds);
        }
        lqw.last("order by case when audit_status = 'PENDING' then 0 else 1 end, create_time desc");
        pageQuery.setOrderByColumn(null);
        Page<TsDemandShelfVo> page = shelfMapper.selectVoPage(pageQuery.build(), lqw);
        enrich(page.getRecords());
        return TableDataInfo.build(page);
    }

    @Override
    public TsDemandShelfVo getById(Long shelfId) {
        TsDemandShelfVo vo = shelfMapper.selectVoById(shelfId);
        if (vo == null) {
            throw new ServiceException("需求上架记录不存在");
        }
        if (!scope.isAuditor()) {
            spaceService.checkAccess(vo.getSpaceId());
        }
        enrich(List.of(vo));
        return vo;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void approve(TsDemandShelfAuditBo bo) {
        TsDemandShelf s = requirePending(bo.getShelfId());
        Date now = new Date();
        s.setAuditStatus(APPROVED);
        s.setAuditUserId(LoginHelper.getUserId());
        s.setAuditTime(now);
        s.setAuditRemark(StringUtils.isBlank(bo.getRemark()) ? "同意发布" : StringUtils.substring(bo.getRemark(), 0, 500));
        s.setShelfStatus(ON);
        s.setPublishTime(now);
        s.setOffTime(null);
        shelfMapper.updateById(s);
        approveLogService.record(BIZ, s.getShelfId(), "需求上架审核", ApproveActionEnum.APPROVE, PENDING, APPROVED, s.getAuditRemark());
        todoService.done(BIZ, s.getShelfId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void reject(TsDemandShelfAuditBo bo) {
        if (StringUtils.isBlank(bo.getRemark())) {
            throw new ServiceException("驳回时审核意见必填");
        }
        TsDemandShelf s = requirePending(bo.getShelfId());
        s.setAuditStatus(REJECTED);
        s.setAuditUserId(LoginHelper.getUserId());
        s.setAuditTime(new Date());
        s.setAuditRemark(StringUtils.substring(bo.getRemark().trim(), 0, 500));
        s.setShelfStatus(OFF);
        shelfMapper.updateById(s);
        approveLogService.record(BIZ, s.getShelfId(), "需求上架审核", ApproveActionEnum.REJECT, PENDING, REJECTED, s.getAuditRemark());
        todoService.done(BIZ, s.getShelfId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void offline(Long shelfId, String reason) {
        TsDemandShelf s = shelfMapper.selectById(shelfId);
        if (s == null) {
            throw new ServiceException("需求上架记录不存在");
        }
        if (!ON.equals(s.getShelfStatus())) {
            throw new ServiceException("仅在架需求可下架");
        }
        s.setShelfStatus(OFF);
        s.setOffTime(new Date());
        shelfMapper.updateById(s);
        approveLogService.record(BIZ, shelfId, "需求下架", ApproveActionEnum.OFFLINE, ON, OFF, StringUtils.substring(reason, 0, 500));
    }

    // ------------------------------------------------------------------ private

    private TsDemandShelf requirePending(Long shelfId) {
        if (shelfId == null) {
            throw new ServiceException("请选择需求上架记录");
        }
        TsDemandShelf s = shelfMapper.selectById(shelfId);
        if (s == null) {
            throw new ServiceException("需求上架记录不存在");
        }
        if (!PENDING.equals(s.getAuditStatus())) {
            throw new ServiceException("仅待审核的需求上架记录可操作");
        }
        if (Objects.equals(s.getCreateBy(), LoginHelper.getUserId())) {
            throw new ServiceException("提交人与审核人不得为同一账号");
        }
        return s;
    }

    /** 关联需求摘要（只读） */
    private void enrich(List<TsDemandShelfVo> rows) {
        if (rows == null || rows.isEmpty()) {
            return;
        }
        List<Long> ids = rows.stream().map(TsDemandShelfVo::getDemandId).filter(Objects::nonNull).distinct().collect(Collectors.toList());
        if (ids.isEmpty()) {
            return;
        }
        String in = ids.stream().map(String::valueOf).collect(Collectors.joining(","));
        List<Map<String, Object>> list = jdbcTemplate.queryForList(
            "select demand_id, demand_no, demand_name, industry_code, proposer_name, urgency, demand_status from ts_demand where demand_id in (" + in + ")");
        Map<Long, Map<String, Object>> m = new HashMap<>();
        for (Map<String, Object> r : list) {
            m.put(((Number) r.get("demand_id")).longValue(), r);
        }
        for (TsDemandShelfVo vo : rows) {
            Map<String, Object> r = m.get(vo.getDemandId());
            if (r == null) {
                continue;
            }
            vo.setDemandNo((String) r.get("demand_no"));
            vo.setDemandName((String) r.get("demand_name"));
            vo.setIndustryCode((String) r.get("industry_code"));
            vo.setProposerName((String) r.get("proposer_name"));
            vo.setUrgency((String) r.get("urgency"));
            vo.setDemandStatus((String) r.get("demand_status"));
        }
    }
}
