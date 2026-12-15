package org.dromara.trustspace.reslib.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 数据资源目录卡片（一期资源 + 二期访问量 / 在架状态）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsResourceCardVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long resourceId;
    private String resourceCode;
    private String resourceName;
    /** DATASET / API / FILE（字典 ts_resource_type） */
    private String resourceType;
    private String categoryL1;
    private String categoryL2;
    private String industryCode;
    private String sourceDept;
    private Long subjectId;
    private String subjectName;
    private String businessDesc;
    /** 字典 ts_update_freq */
    private String updateFreq;
    /** 字典 ts_data_scale */
    private String dataScale;
    private String dataScaleDesc;
    /** 字典 ts_security_level */
    private String securityLevel;
    /** 近 30 天访问量（二期埋点） */
    private Long visitCount;
    /** 当前空间在架状态：ON / OFF / AUDITING / null 未上架 */
    private String spaceShelfStatus;
    private Date updateTime;
}
