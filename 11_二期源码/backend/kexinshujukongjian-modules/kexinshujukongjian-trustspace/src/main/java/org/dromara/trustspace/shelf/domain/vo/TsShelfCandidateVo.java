package org.dromara.trustspace.shelf.domain.vo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;

/**
 * 可上架候选对象（一期检索结果 + 本空间状态）
 * <p>
 * 版本：v2.1.0  创建：AI研发（W1）  日期：2026-12-11
 * 修改记录：2026-12-13 v2.1.0 架构师 F-4：新增 industryCode / spaceId / spaceName（所属空间 = 目标空间）
 *
 * @author 蚂蚁
 */
@Data
public class TsShelfCandidateVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private Long objId;
    private String objCode;
    private String objName;
    private String objType;
    private String category;
    private String sourceDept;
    private Long subjectId;
    private String subjectName;
    private String version;
    private Date updateTime;
    /** 一期对象行业编码（与所属空间行业一致） */
    private String industryCode;
    /** 所属空间（F-4：候选按目标空间展示） */
    private Long spaceId;
    private String spaceName;
    /** null 未上架 / ON / OFF / AUDITING */
    private String spaceShelfStatus;
    private Boolean selectable;
}
