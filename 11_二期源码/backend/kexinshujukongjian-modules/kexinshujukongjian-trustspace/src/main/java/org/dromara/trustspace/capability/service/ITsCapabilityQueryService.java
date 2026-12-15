package org.dromara.trustspace.capability.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.capability.domain.bo.TsCapabilityViewQueryBo;
import org.dromara.trustspace.capability.domain.vo.TsCapabilityViewVo;

import java.util.List;
import java.util.Map;

/**
 * 能力资源库只读服务（P06 生态管理端视角：检索 / 详情 / 联系留痕）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ITsCapabilityQueryService {

    TableDataInfo<TsCapabilityViewVo> page(TsCapabilityViewQueryBo bo, PageQuery pageQuery);

    TsCapabilityViewVo getById(Long capabilityId);

    /** 场景标签云（启用能力聚合，按出现次数降序） */
    List<Map<String, Object>> sceneTagCloud();

    /** 联系方式明文（SensitiveLogService 留痕） */
    String contact(Long capabilityId);
}
