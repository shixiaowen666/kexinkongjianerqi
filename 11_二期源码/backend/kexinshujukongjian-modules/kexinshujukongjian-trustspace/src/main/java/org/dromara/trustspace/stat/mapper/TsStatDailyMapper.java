package org.dromara.trustspace.stat.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.dromara.common.mybatis.core.mapper.BaseMapperPlus;
import org.dromara.trustspace.stat.domain.TsStatDaily;
import org.dromara.trustspace.stat.domain.vo.TsStatTrendPointVo;

import java.time.LocalDate;
import java.util.List;

/**
 * 经营日汇总 Mapper：周期汇总 / 趋势 / 重算写入（SQL 见 resources/mapper/trustspace/stat/TsStatDailyMapper.xml，PG / 金仓兼容）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W6）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Mapper
public interface TsStatDailyMapper extends BaseMapperPlus<TsStatDaily, TsStatDaily> {

    /** 周期内汇总（spaceId 为 null 时全部空间） */
    TsStatTrendPointVo sumRange(@Param("spaceId") Long spaceId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    /** 周期内按日聚合（缺日由调用方补零） */
    List<TsStatTrendPointVo> dailyRange(@Param("spaceId") Long spaceId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    /** 按空间汇总（贡献度 / 行业分布） */
    List<TsStatDaily> sumBySpace(@Param("spaceId") Long spaceId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    /** 最近一次汇总日期 */
    LocalDate lastStatDate(@Param("spaceId") Long spaceId);

    /** 重算：删除指定日期 */
    int deleteByDate(@Param("statDate") LocalDate statDate);

    /** 重算：按空间插入一行（联合主键，不走 MP insert） */
    int insertRow(TsStatDaily row);
}
