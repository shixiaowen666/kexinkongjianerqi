package org.dromara.trustspace.phase1.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

/**
 * 一期分页结果（estimated=true 表示一期不支持分页、由二期内存切片，总量为估算值）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class P1Page<T> implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private List<T> rows;
    private long total;
    private boolean estimated;

    public static <T> P1Page<T> of(List<T> rows, long total) {
        return new P1Page<>(rows, total, false);
    }
}
