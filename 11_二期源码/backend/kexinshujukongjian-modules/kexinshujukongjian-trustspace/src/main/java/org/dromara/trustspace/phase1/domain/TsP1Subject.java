package org.dromara.trustspace.phase1.domain;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 一期主体本地镜像 ts_p1_subject
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@TableName("ts_p1_subject")
public class TsP1Subject implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @TableId
    private Long subjectId;
    private String subjectName;
    private String creditCode;
    private String subjectType;
    private String industryName;
    private String regionProvince;
    private String regionCity;
    private String legalPerson;
    private String contactName;
    private String contactPhone;
    private Date registerDate;
    private String intro;
    private Long logoOssId;
    private Date createTime;
    private Date updateTime;
}
