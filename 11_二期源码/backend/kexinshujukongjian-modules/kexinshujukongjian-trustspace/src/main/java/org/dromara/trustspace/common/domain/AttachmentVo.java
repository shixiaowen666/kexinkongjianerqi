package org.dromara.trustspace.common.domain;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 附件 VO（含 OSS 访问地址）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class AttachmentVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long attachmentId;
    private String bizField;
    private Long ossId;
    private String fileName;
    private Long fileSize;
    private String fileSuffix;
    private String url;
    private Integer sortNo;
    private Date createTime;
}
