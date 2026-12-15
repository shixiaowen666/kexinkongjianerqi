package org.dromara.trustspace.stat.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.dromara.common.mybatis.core.mapper.BaseMapperPlus;
import org.dromara.trustspace.stat.domain.TsStatTarget;
import org.dromara.trustspace.stat.domain.vo.TsStatTargetVo;

/**
 * 经营目标 Mapper
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Mapper
public interface TsStatTargetMapper extends BaseMapperPlus<TsStatTarget, TsStatTargetVo> {
}
