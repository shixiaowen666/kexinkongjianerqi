package org.dromara.trustspace.common.domain;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 业务编号序列 ts_seq（联合主键，Mapper 使用自定义 SQL）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_seq")
public class TsSeq implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private String seqKey;
    private String seqDate;
    private Long seqValue;
    private Date updateTime;
}
