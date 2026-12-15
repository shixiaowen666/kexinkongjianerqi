package org.dromara.trustspace.phase1.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 一期数据资源本地镜像 ts_p1_resource（仅 Local Gateway 使用）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_p1_resource")
public class TsP1Resource implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long resourceId;
    private String resourceCode;
    private String resourceName;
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
    private String providerContact;
    private String sampleJson;
    private String shelfStatus;
    private Date phase1Updated;
    private Date createTime;
    private Date updateTime;
}
