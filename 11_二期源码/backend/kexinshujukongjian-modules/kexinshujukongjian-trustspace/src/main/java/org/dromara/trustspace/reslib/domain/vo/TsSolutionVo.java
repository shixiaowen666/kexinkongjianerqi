package org.dromara.trustspace.reslib.domain.vo;

import io.github.linpeilie.annotations.AutoMapper;
import lombok.Data;
import org.dromara.trustspace.common.domain.AttachmentVo;
import org.dromara.trustspace.reslib.domain.TsSolution;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 场景解决方案 Vo（列表 + 详情共用；列表不带 approach / rels）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
@AutoMapper(target = TsSolution.class)
public class TsSolutionVo implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private Long solutionId;
    private String solutionNo;
    private Long spaceId;
    private String spaceName;
    private String solutionName;
    private String industryCode;
    private String industryName;
    private String sceneSummary;
    private String approach;
    private Long archOssId;
    private String archUrl;
    private String caseDesc;
    private String publishStatus;
    private Date publishTime;
    private Long ownerUserId;
    private String ownerName;
    private Long ownerDeptId;
    private Integer productCount;
    private Integer resourceCount;
    private Integer refCount;
    private Integer attachmentCount;
    /** 当前登录人是否可编辑（录入人 / 本部门管理员 / 平台管理员） */
    private Boolean editable;
    private Long createBy;
    private Date createTime;
    private Date updateTime;
    private List<TsSolutionRelVo> products;
    private List<TsSolutionRelVo> resources;
    private List<AttachmentVo> attachments;
}
