package org.dromara.trustspace.phase1.dto;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 一期资源字段 DTO
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class P1ResourceFieldDTO implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long fieldId;
    private String fieldName;
    private String fieldType;
    private Boolean sensitive;
    private String fieldDesc;
    private Integer sortNo;
}
