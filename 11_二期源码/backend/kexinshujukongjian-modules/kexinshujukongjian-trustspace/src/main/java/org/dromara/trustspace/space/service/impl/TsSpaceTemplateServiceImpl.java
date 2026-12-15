package org.dromara.trustspace.space.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.fasterxml.jackson.core.type.TypeReference;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.json.utils.JsonUtils;
import org.dromara.trustspace.space.domain.TsSpaceTemplate;
import org.dromara.trustspace.space.domain.vo.TsSpaceTemplateVo;
import org.dromara.trustspace.space.mapper.TsSpaceTemplateMapper;
import org.dromara.trustspace.space.service.ITsSpaceTemplateService;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 子空间行业预置模板实现
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
public class TsSpaceTemplateServiceImpl implements ITsSpaceTemplateService {

    private final TsSpaceTemplateMapper templateMapper;

    @Override
    public List<TsSpaceTemplateVo> listAll() {
        return templateMapper.selectVoList(Wrappers.<TsSpaceTemplate>lambdaQuery()
                .eq(TsSpaceTemplate::getStatus, "0").orderByAsc(TsSpaceTemplate::getSortNo))
            .stream().map(this::enrich).collect(Collectors.toList());
    }

    @Override
    public TsSpaceTemplateVo getByCode(String templateCode) {
        TsSpaceTemplateVo vo = templateMapper.selectVoOne(Wrappers.<TsSpaceTemplate>lambdaQuery().eq(TsSpaceTemplate::getTemplateCode, templateCode));
        return vo == null ? null : enrich(vo);
    }

    private TsSpaceTemplateVo enrich(TsSpaceTemplateVo vo) {
        if (StringUtils.isNotBlank(vo.getDefaultColumns())) {
            vo.setColumns(JsonUtils.parseObject(vo.getDefaultColumns(), new TypeReference<List<Map<String, Object>>>() { }));
        }
        if (StringUtils.isNotBlank(vo.getIndustryTags())) {
            vo.setTags(Arrays.asList(vo.getIndustryTags().split(",")));
        }
        return vo;
    }
}
