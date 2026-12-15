package org.dromara.trustspace.common.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

/**
 * 业务编号序列 Mapper（PG / 金仓 兼容：insert … on conflict do update）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Mapper
public interface TsSeqMapper {

    /**
     * 原子自增并返回新值（同一事务内先 upsert 再 select，行锁保证并发安全）
     */
    @Update("insert into ts_seq (seq_key, seq_date, seq_value, update_time) values (#{seqKey}, #{seqDate}, 1, now()) "
        + "on conflict (seq_key, seq_date) do update set seq_value = ts_seq.seq_value + 1, update_time = now()")
    int upsertIncrement(@Param("seqKey") String seqKey, @Param("seqDate") String seqDate);

    @Select("select seq_value from ts_seq where seq_key = #{seqKey} and seq_date = #{seqDate}")
    Long selectValue(@Param("seqKey") String seqKey, @Param("seqDate") String seqDate);
}
