package org.dromara.trustspace.partner.domain.vo;

import lombok.Data;
import org.dromara.trustspace.phase1.dto.P1OrderDTO;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;

/**
 * 伙伴贡献明细（P18）：订单经 Phase1OrderGateway 按卖方主体聚合 + 合作记录中的贡献 / 评级汇总
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsPartnerContributionVo implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private Long partnerId;
    private Long subjectId;
    /** 一期订单（卖方 = 伙伴主体，剔除 CLOSED） */
    private Long orderCount;
    private BigDecimal orderAmount;
    /** 近 90 天订单 */
    private Long recentOrderCount;
    private BigDecimal recentOrderAmount;
    /** 最近 10 笔订单 */
    private List<P1OrderDTO> recentOrders;
    /** 手工录入贡献合计（ts_partner_coop_log CONTRIBUTION.amount） */
    private BigDecimal manualContribution;
    /** 评级次数 / 均分 */
    private Long ratingCount;
    private BigDecimal ratingScore;
    /** 任务：完成 / 总数（ts_partner_coop_log ACCEPT / TASK） */
    private Long taskAccepted;
    private Long taskTotal;
}
