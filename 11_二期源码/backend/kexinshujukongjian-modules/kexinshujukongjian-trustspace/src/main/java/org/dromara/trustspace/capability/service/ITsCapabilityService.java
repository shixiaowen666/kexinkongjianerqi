package org.dromara.trustspace.capability.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.capability.domain.bo.TsCapabilityBo;
import org.dromara.trustspace.capability.domain.bo.TsCapabilityQueryBo;
import org.dromara.trustspace.capability.domain.vo.TsCapabilityVo;

/**
 * 生态能力目录服务（P17）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ITsCapabilityService {

    TableDataInfo<TsCapabilityVo> page(TsCapabilityQueryBo bo, PageQuery pageQuery);

    TsCapabilityVo getById(Long capabilityId);

    /** 登记（NL 编号走 BizNoService） */
    Long add(TsCapabilityBo bo);

    void edit(TsCapabilityBo bo);

    /** 启用 / 停用 */
    void toggle(Long capabilityId, boolean enable);
}
