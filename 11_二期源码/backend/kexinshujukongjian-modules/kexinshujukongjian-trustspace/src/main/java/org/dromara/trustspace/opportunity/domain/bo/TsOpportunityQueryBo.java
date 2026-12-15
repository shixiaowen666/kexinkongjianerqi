package org.dromara.trustspace.opportunity.domain.bo;

import lombok.Data;

import java.io.Serial;
import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 商机列表 / 看板查询条件
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 * 修订：R7 F-17 新增 includeWon（列表 / 看板默认排除 WON；LOST 维持现状）  日期：2026-12-13
 *
 * @author 蚂蚁
 */
@Data
public class TsOpportunityQueryBo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** 商机名称 / 客户名称 / 编号 */
    private String keyword;
    private List<String> industryCodes;
    private List<String> stageList;
    private Long ownerUserId;
    /** 区域（W7 P13 下钻口径：商机客户名 = 伙伴档案 partner_name → ts_partner.region_city；无法关联的商机不命中） */
    private String region;
    private Date expectedSignFrom;
    private Date expectedSignTo;
    /** 快捷筛选：MINE 我的 / DEPT 本部门 / ASSIST 我协同的 */
    private String quick;
    /**
     * F-17：是否包含已赢单（WON）商机。默认 false → 列表 / 看板 / 导出一律排除 WON（赢单后只在项目管理查看）；
     * 为 true 或 stageList 显式含 WON 时才返回。业绩 / 统计（W7）不走本 Bo，口径不变。
     */
    private Boolean includeWon;
}
