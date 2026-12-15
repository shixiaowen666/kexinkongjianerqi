package org.dromara.trustspace.common.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.dromara.common.mybatis.core.domain.BaseEntity;

import java.io.Serial;

/**
 * 通用附件关联 ts_attachment
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("ts_attachment")
public class TsAttachment extends BaseEntity {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long attachmentId;
    private String bizType;
    private Long bizId;
    private String bizField;
    private Long ossId;
    private String fileName;
    private Long fileSize;
    private String fileSuffix;
    private Integer sortNo;
}
