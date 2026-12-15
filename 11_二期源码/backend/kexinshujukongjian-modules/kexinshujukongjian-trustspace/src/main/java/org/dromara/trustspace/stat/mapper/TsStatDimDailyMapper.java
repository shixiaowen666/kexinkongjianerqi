package org.dromara.trustspace.stat.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.dromara.common.mybatis.core.mapper.BaseMapperPlus;
import org.dromara.trustspace.stat.domain.TsStatDimDaily;
import org.dromara.trustspace.stat.domain.vo.TsStatDistributionVo;

import java.time.LocalDate;
import java.util.List;

/**
 * 经营维度日汇总 Mapper：按维度汇总 / 重算写入
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Mapper
public interface TsStatDimDailyMapper extends BaseMapperPlus<TsStatDimDaily, TsStatDimDaily> {

    /** 周期内按维度值汇总，按交易额降序（limit 由调用方截断） */
    List<TsStatDistributionVo> sumByDim(@Param("spaceId") Long spaceId, @Param("dimType") String dimType,
                                        @Param("from") LocalDate from, @Param("to") LocalDate to);

    int deleteByDate(@Param("statDate") LocalDate statDate);

    int insertRow(TsStatDimDaily row);
}
