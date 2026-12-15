package org.dromara.trustspace.phase1.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;

/**
 * 一期资源字段本地镜像 ts_p1_resource_field
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_p1_resource_field")
public class TsP1ResourceField implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long fieldId;
    private Long resourceId;
    private String fieldName;
    private String fieldType;
    private String isSensitive;
    private String fieldDesc;
    private Integer sortNo;
}
