package org.dromara.trustspace.phase1.dto;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.phase1.domain.TsP1Resource;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 一期数据资源 DTO（适配层对外统一结构，Remote / Local 实现均映射到此）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsP1Resource.class)
public class P1ResourceDTO implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long resourceId;
    private String resourceCode;
    private String resourceName;
    /** DATASET / API / FILE */
    private String resourceType;
    private String categoryL1;
    private String categoryL2;
    private String industryCode;
    private String sourceDept;
    private Long subjectId;
    private String subjectName;
    private String businessDesc;
    private String updateFreq;
    private String dataScale;
    private String dataScaleDesc;
    private String securityLevel;
    private String providerName;
    /** 已掩码 */
    private String providerContact;
    private String sampleJson;
    private String shelfStatus;
    private Date updateTime;
}
