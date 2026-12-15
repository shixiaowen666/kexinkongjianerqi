package org.dromara.trustspace.knowledge.mapper;

import org.apache.ibatis.annotations.Select;
import org.dromara.common.mybatis.core.mapper.BaseMapperPlus;
import org.dromara.trustspace.knowledge.domain.TsKnowledge;
import org.dromara.trustspace.knowledge.domain.vo.TsKnowledgeVo;

import java.util.List;
import java.util.Map;

/**
 * TsKnowledge Mapper
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface TsKnowledgeMapper extends BaseMapperPlus<TsKnowledge, TsKnowledgeVo> {

    @Select("select column_code, publish_status, top_flag, count(*) as cnt from ts_knowledge where del_flag = '0' group by column_code, publish_status, top_flag")
    List<Map<String, Object>> countByColumn();
}
