package org.dromara.trustspace.news.mapper;

import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Update;
import org.dromara.common.mybatis.core.mapper.BaseMapperPlus;
import org.dromara.trustspace.news.domain.TsSpaceNews;
import org.dromara.trustspace.news.domain.vo.TsSpaceNewsVo;

/**
 * TsSpaceNews Mapper
 * <p>
 * 版本：v2.1.0  创建：AI研发（架构师）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
public interface TsSpaceNewsMapper extends BaseMapperPlus<TsSpaceNews, TsSpaceNewsVo> {
    @Update("update ts_space_news set read_count = read_count + 1 where news_id = #{id}")
    int incrRead(@Param("id") Long id);
}
