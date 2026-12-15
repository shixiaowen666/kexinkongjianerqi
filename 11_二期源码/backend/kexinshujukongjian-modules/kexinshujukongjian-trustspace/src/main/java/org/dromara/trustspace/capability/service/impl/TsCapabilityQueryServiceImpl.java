package org.dromara.trustspace.capability.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.capability.domain.TsCapabilityView;
import org.dromara.trustspace.capability.domain.bo.TsCapabilityViewQueryBo;
import org.dromara.trustspace.capability.domain.vo.TsCapabilityViewVo;
import org.dromara.trustspace.capability.mapper.TsCapabilityViewMapper;
import org.dromara.trustspace.capability.service.ITsCapabilityQueryService;
import org.dromara.trustspace.common.constant.TsConstants;
import org.dromara.trustspace.common.service.SensitiveLogService;
import org.dromara.trustspace.common.util.MaskUtils;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 能力资源库只读实现（内部 + 伙伴能力共表 ts_capability；W4 只读 + 留痕，登记 / 编辑走 W3 接口）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsCapabilityQueryServiceImpl implements ITsCapabilityQueryService {

    private static final Set<String> ORDER_WHITELIST = Set.of("capabilityName", "capabilityType", "updateTime", "createTime");

    private final TsCapabilityViewMapper mapper;
    private final SensitiveLogService sensitiveLogService;

    @Override
    public TableDataInfo<TsCapabilityViewVo> page(TsCapabilityViewQueryBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<TsCapabilityView> lqw = Wrappers.lambdaQuery();
        if (StringUtils.isNotBlank(bo.getKeyword())) {
            String kw = StringUtils.substring(bo.getKeyword().trim(), 0, 50);
            lqw.and(w -> w.like(TsCapabilityView::getCapabilityName, kw).or().likeRight(TsCapabilityView::getCapabilityNo, kw.toUpperCase())
                .or().like(TsCapabilityView::getServiceContent, kw).or().like(TsCapabilityView::getProviderNames, kw).or().like(TsCapabilityView::getSceneTags, kw));
        }
        lqw.eq(StringUtils.isNotBlank(bo.getCapSource()), TsCapabilityView::getCapSource, bo.getCapSource());
        lqw.in(bo.getCapabilityTypes() != null && !bo.getCapabilityTypes().isEmpty(), TsCapabilityView::getCapabilityType, bo.getCapabilityTypes());
        lqw.eq(bo.getPartnerId() != null, TsCapabilityView::getPartnerId, bo.getPartnerId());
        if (bo.getSceneTags() != null && !bo.getSceneTags().isEmpty()) {
            List<String> tags = bo.getSceneTags().stream().map(String::trim).filter(StringUtils::isNotBlank).limit(10).collect(Collectors.toList());
            if (!tags.isEmpty()) {
                lqw.and(w -> tags.forEach(t -> w.or().like(TsCapabilityView::getSceneTags, t)));
            }
        }
        if (!Boolean.FALSE.equals(bo.getActiveOnly())) {
            lqw.eq(TsCapabilityView::getStatus, "0");
        }
        String col = pageQuery.getOrderByColumn();
        if (StringUtils.isNotBlank(col) && ORDER_WHITELIST.contains(col)) {
            boolean asc = !"desc".equalsIgnoreCase(pageQuery.getIsAsc()) && !"descending".equalsIgnoreCase(pageQuery.getIsAsc());
            switch (col) {
                case "capabilityName" -> lqw.orderBy(true, asc, TsCapabilityView::getCapabilityName);
                case "capabilityType" -> lqw.orderBy(true, asc, TsCapabilityView::getCapabilityType);
                case "createTime" -> lqw.orderBy(true, asc, TsCapabilityView::getCreateTime);
                default -> lqw.orderBy(true, asc, TsCapabilityView::getUpdateTime);
            }
            pageQuery.setOrderByColumn(null);
        } else {
            lqw.orderByAsc(TsCapabilityView::getCapSource).orderByDesc(TsCapabilityView::getUpdateTime);
        }
        if (pageQuery.getPageSize() != null && pageQuery.getPageSize() > TsConstants.MAX_PAGE_SIZE) {
            pageQuery.setPageSize(TsConstants.MAX_PAGE_SIZE);
        }
        Page<TsCapabilityViewVo> page = mapper.selectVoPage(pageQuery.build(), lqw);
        enrich(page.getRecords());
        return TableDataInfo.build(page);
    }

    @Override
    public TsCapabilityViewVo getById(Long capabilityId) {
        TsCapabilityViewVo vo = mapper.selectVoById(capabilityId);
        if (vo == null) {
            throw new ServiceException("能力不存在");
        }
        enrich(List.of(vo));
        vo.setProviders(mapper.selectProviders(capabilityId));
        sensitiveLogService.visit("CAPABILITY", capabilityId, vo.getSpaceId());
        return vo;
    }

    @Override
    public List<Map<String, Object>> sceneTagCloud() {
        Map<String, Integer> cnt = new HashMap<>();
        for (String s : mapper.selectAllSceneTags()) {
            for (String t : s.split("[,，;；\\s]+")) {
                if (StringUtils.isNotBlank(t)) {
                    cnt.merge(t.trim(), 1, Integer::sum);
                }
            }
        }
        return cnt.entrySet().stream().sorted(Map.Entry.<String, Integer>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()))
            .limit(30).map(e -> Map.<String, Object>of("tag", e.getKey(), "count", e.getValue())).collect(Collectors.toList());
    }

    @Override
    public String contact(Long capabilityId) {
        TsCapabilityView c = mapper.selectById(capabilityId);
        if (c == null) {
            throw new ServiceException("能力不存在");
        }
        if (StringUtils.isBlank(c.getContactPhone())) {
            throw new ServiceException("该能力未登记联系方式");
        }
        sensitiveLogService.record("VIEW_PLAIN", "CAPABILITY", capabilityId, "contactPhone", c.getSpaceId(), c.getCapabilityNo());
        return c.getContactPhone();
    }

    private void enrich(List<TsCapabilityViewVo> list) {
        if (list == null || list.isEmpty()) {
            return;
        }
        List<Long> pids = list.stream().map(TsCapabilityViewVo::getPartnerId).filter(Objects::nonNull).distinct().collect(Collectors.toList());
        Map<Long, String> names = new HashMap<>();
        if (!pids.isEmpty()) {
            for (Map<String, Object> m : mapper.selectPartnerNames(pids)) {
                names.put(((Number) m.get("partner_id")).longValue(), String.valueOf(m.get("partner_name")));
            }
        }
        for (TsCapabilityViewVo vo : list) {
            vo.setContactPhone(MaskUtils.phone(vo.getContactPhone()));
            if (vo.getPartnerId() != null) {
                vo.setPartnerName(names.get(vo.getPartnerId()));
            }
        }
    }
}
