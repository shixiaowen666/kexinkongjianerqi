package org.dromara.trustspace.phase1.impl.local;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.trustspace.common.util.MaskUtils;
import org.dromara.trustspace.phase1.domain.TsP1Resource;
import org.dromara.trustspace.phase1.domain.TsP1ResourceField;
import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.dto.P1ResourceDTO;
import org.dromara.trustspace.phase1.dto.P1ResourceFieldDTO;
import org.dromara.trustspace.phase1.gateway.Phase1ResourceGateway;
import org.dromara.trustspace.phase1.mapper.TsP1ResourceFieldMapper;
import org.dromara.trustspace.phase1.mapper.TsP1ResourceMapper;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 一期资源适配 · 本地实现（读 ts_p1_resource 镜像 / 种子）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "trustspace.phase1", name = "mode", havingValue = "local", matchIfMissing = true)
public class LocalResourceGatewayImpl implements Phase1ResourceGateway {

    private static final Set<String> ORDER_WHITELIST = Set.of("visit_count", "update_time", "resource_name");

    private final TsP1ResourceMapper resourceMapper;
    private final TsP1ResourceFieldMapper fieldMapper;

    @Override
    public P1Page<P1ResourceDTO> page(P1PageQuery q) {
        LambdaQueryWrapper<TsP1Resource> lqw = Wrappers.lambdaQuery();
        lqw.eq(TsP1Resource::getShelfStatus, "ON");
        if (StringUtils.isNotBlank(q.getKeyword())) {
            String kw = StringUtils.substring(q.getKeyword(), 0, 50);
            lqw.and(w -> w.likeRight(TsP1Resource::getResourceName, kw)
                .or().likeRight(TsP1Resource::getResourceCode, kw)
                .or().like(TsP1Resource::getBusinessDesc, kw));
        }
        lqw.in(q.getTypes() != null && !q.getTypes().isEmpty(), TsP1Resource::getResourceType, q.getTypes());
        lqw.eq(StringUtils.isNotBlank(q.getCategoryL1()), TsP1Resource::getCategoryL1, q.getCategoryL1());
        lqw.eq(StringUtils.isNotBlank(q.getCategoryL2()), TsP1Resource::getCategoryL2, q.getCategoryL2());
        lqw.eq(StringUtils.isNotBlank(q.getIndustryCode()), TsP1Resource::getIndustryCode, q.getIndustryCode());
        lqw.eq(StringUtils.isNotBlank(q.getSourceDept()), TsP1Resource::getSourceDept, q.getSourceDept());
        lqw.in(q.getSecurityLevels() != null && !q.getSecurityLevels().isEmpty(), TsP1Resource::getSecurityLevel, q.getSecurityLevels());
        lqw.eq(StringUtils.isNotBlank(q.getDataScale()), TsP1Resource::getDataScale, q.getDataScale());
        lqw.eq(q.getSubjectId() != null, TsP1Resource::getSubjectId, q.getSubjectId());
        lqw.in(q.getIds() != null && !q.getIds().isEmpty(), TsP1Resource::getResourceId, q.getIds());
        lqw.ge(q.getUpdateFrom() != null, TsP1Resource::getUpdateTime, q.getUpdateFrom());
        lqw.le(q.getUpdateTo() != null, TsP1Resource::getUpdateTime, q.getUpdateTo());
        String orderBy = StringUtils.isNotBlank(q.getOrderBy()) && ORDER_WHITELIST.contains(q.getOrderBy()) ? q.getOrderBy() : "update_time";
        boolean asc = Boolean.TRUE.equals(q.getAsc());
        switch (orderBy) {
            case "resource_name" -> lqw.orderBy(true, asc, TsP1Resource::getResourceName);
            default -> lqw.orderBy(true, asc, TsP1Resource::getUpdateTime);
        }
        Page<TsP1Resource> page = resourceMapper.selectPage(new Page<>(q.getPageNum(), q.getPageSize()), lqw);
        List<P1ResourceDTO> rows = page.getRecords().stream().map(this::toDto).collect(Collectors.toList());
        return P1Page.of(rows, page.getTotal());
    }

    @Override
    public P1ResourceDTO getById(Long resourceId) {
        TsP1Resource r = resourceMapper.selectById(resourceId);
        return r == null ? null : toDto(r);
    }

    @Override
    public Map<Long, P1ResourceDTO> mapByIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return Collections.emptyMap();
        }
        return resourceMapper.selectByIds(ids).stream().map(this::toDto)
            .collect(Collectors.toMap(P1ResourceDTO::getResourceId, Function.identity(), (a, b) -> a));
    }

    @Override
    public List<P1ResourceFieldDTO> listFields(Long resourceId) {
        return fieldMapper.selectList(Wrappers.<TsP1ResourceField>lambdaQuery()
                .eq(TsP1ResourceField::getResourceId, resourceId).orderByAsc(TsP1ResourceField::getSortNo))
            .stream().map(f -> {
                P1ResourceFieldDTO d = new P1ResourceFieldDTO();
                d.setFieldId(f.getFieldId());
                d.setFieldName(f.getFieldName());
                d.setFieldType(f.getFieldType());
                d.setSensitive("1".equals(f.getIsSensitive()));
                d.setFieldDesc(f.getFieldDesc());
                d.setSortNo(f.getSortNo());
                return d;
            }).collect(Collectors.toList());
    }

    @Override
    public List<Map<String, Object>> categoryTree() {
        List<TsP1Resource> all = resourceMapper.selectList(Wrappers.<TsP1Resource>lambdaQuery()
            .select(TsP1Resource::getCategoryL1, TsP1Resource::getCategoryL2).eq(TsP1Resource::getShelfStatus, "ON"));
        Map<String, LinkedHashSet<String>> tree = new LinkedHashMap<>();
        for (TsP1Resource r : all) {
            if (StringUtils.isBlank(r.getCategoryL1())) {
                continue;
            }
            tree.computeIfAbsent(r.getCategoryL1(), k -> new LinkedHashSet<>());
            if (StringUtils.isNotBlank(r.getCategoryL2())) {
                tree.get(r.getCategoryL1()).add(r.getCategoryL2());
            }
        }
        List<Map<String, Object>> result = new ArrayList<>();
        tree.forEach((l1, l2s) -> {
            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", l1);
            node.put("label", l1);
            node.put("children", l2s.stream().map(l2 -> {
                Map<String, Object> c = new LinkedHashMap<>();
                c.put("id", l1 + "/" + l2);
                c.put("label", l2);
                return c;
            }).collect(Collectors.toList()));
            result.add(node);
        });
        return result;
    }

    private P1ResourceDTO toDto(TsP1Resource r) {
        P1ResourceDTO d = MapstructUtils.convert(r, P1ResourceDTO.class);
        if (d != null) {
            d.setProviderContact(MaskUtils.phone(r.getProviderContact()));
        }
        return d;
    }
}
