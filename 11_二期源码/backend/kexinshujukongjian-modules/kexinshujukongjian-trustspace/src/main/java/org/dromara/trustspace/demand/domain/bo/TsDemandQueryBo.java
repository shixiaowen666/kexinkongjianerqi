package org.dromara.trustspace.demand.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 需求查询条件（需求库 / 需求超市 共用）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsDemandQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 需求名称 / 编号 / 提出方 */
    private String keyword;
    private Long spaceId;
    private List<String> industryCodes;
    private List<String> demandStatusList;
    private List<String> demandTypes;
    private List<String> urgencyList;
    private List<String> demandSources;
    /** 0/1 */
    private String marketFlag;
    /** 仅本人（录入或认领） */
    private Boolean mineOnly;
    private Long ownerDeptId;
    private Long claimUserId;
    private Date createTimeFrom;
    private Date createTimeTo;
    /** 需求超市页签：UNCLAIMED 待认领（按部门）/ CLAIMED 已认领 / MINE 我认领的 */
    private String tab;
    /** F-17：true 只看已转为线索（clue_id 不为空）的需求；默认 / false 排除已转化（需求超市忽略本字段，恒排除） */
    private Boolean converted;
}
