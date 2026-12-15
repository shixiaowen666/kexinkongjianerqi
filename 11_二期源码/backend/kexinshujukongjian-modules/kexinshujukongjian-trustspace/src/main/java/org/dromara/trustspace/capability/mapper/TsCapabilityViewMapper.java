package org.dromara.trustspace.capability.mapper;

import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.dromara.common.mybatis.core.mapper.BaseMapperPlus;
import org.dromara.trustspace.capability.domain.TsCapabilityView;
import org.dromara.trustspace.capability.domain.vo.TsCapabilityViewVo;

import java.util.List;
import java.util.Map;

/**
 * 能力库只读 Mapper（含提供人 / 伙伴名称 / 场景标签聚合）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface TsCapabilityViewMapper extends BaseMapperPlus<TsCapabilityView, TsCapabilityViewVo> {

    @Select("select user_id, user_name, dept_id, dept_name from ts_capability_provider where capability_id = #{capabilityId} order by sort_no, id")
    List<TsCapabilityViewVo.ProviderVo> selectProviders(@Param("capabilityId") Long capabilityId);

    @Select("<script>select partner_id, partner_name from ts_partner where del_flag = '0' and partner_id in "
        + "<foreach collection='ids' item='id' open='(' separator=',' close=')'>#{id}</foreach></script>")
    List<Map<String, Object>> selectPartnerNames(@Param("ids") List<Long> ids);

    @Select("select scene_tags from ts_capability where del_flag = '0' and status = '0' and scene_tags is not null and scene_tags <> ''")
    List<String> selectAllSceneTags();
}
