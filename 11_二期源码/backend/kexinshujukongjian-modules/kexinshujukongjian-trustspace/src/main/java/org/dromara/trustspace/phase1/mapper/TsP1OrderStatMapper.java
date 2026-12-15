package org.dromara.trustspace.phase1.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.dromara.trustspace.phase1.dto.P1OrderStatDTO;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * 一期订单统计 Mapper（按天聚合 / 汇总，PG 标准 SQL）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Mapper
public interface TsP1OrderStatMapper {

    @Select("<script>"
        + "select cast(order_time as pg_catalog.date) as stat_date, count(1) as order_count, coalesce(sum(amount),0) as order_amount "
        + "from ts_p1_order where order_status &lt;&gt; 'CLOSED' "
        + "and cast(order_time as pg_catalog.date) between #{from} and #{to} "
        + "<if test='spaceId != null'> and space_id = #{spaceId}</if>"
        + "<if test='spaceId == null'> and space_id is not null</if>"
        + " group by cast(order_time as pg_catalog.date) order by stat_date asc"
        + "</script>")
    List<P1OrderStatDTO> dailyStat(@Param("spaceId") Long spaceId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    @Select("<script>"
        + "select count(1) as order_count, coalesce(sum(amount),0) as order_amount "
        + "from ts_p1_order where order_status &lt;&gt; 'CLOSED' "
        + "and cast(order_time as pg_catalog.date) between #{from} and #{to} "
        + "<if test='spaceId != null'> and space_id = #{spaceId}</if>"
        + "<if test='spaceId == null'> and space_id is not null</if>"
        + "</script>")
    P1OrderStatDTO sumStat(@Param("spaceId") Long spaceId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    @Select("select coalesce(sum(amount),0) from ts_p1_order where product_id = #{productId} and order_status <> 'CLOSED'")
    BigDecimal productTradeAmount(@Param("productId") Long productId);
}
