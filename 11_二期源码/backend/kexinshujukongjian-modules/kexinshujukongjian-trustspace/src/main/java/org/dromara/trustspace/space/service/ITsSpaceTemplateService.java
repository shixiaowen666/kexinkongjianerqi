package org.dromara.trustspace.space.service;

import org.dromara.trustspace.space.domain.vo.TsSpaceTemplateVo;

import java.util.List;

/**
 * 子空间行业预置模板服务（固定 7 条，不分页）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsSpaceTemplateService {

    List<TsSpaceTemplateVo> listAll();

    TsSpaceTemplateVo getByCode(String templateCode);
}
