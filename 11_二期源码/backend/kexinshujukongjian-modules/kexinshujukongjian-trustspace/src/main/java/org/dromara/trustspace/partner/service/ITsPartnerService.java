package org.dromara.trustspace.partner.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.partner.domain.TsPartner;
import org.dromara.trustspace.partner.domain.bo.*;
import org.dromara.trustspace.partner.domain.vo.TsPartnerContactVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerContributionVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerCoopLogVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerVo;

import java.util.List;

/**
 * 伙伴档案 / 伙伴管理服务（P16 / P18）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsPartnerService {

    TableDataInfo<TsPartnerVo> page(TsPartnerQueryBo bo, PageQuery pageQuery);

    List<TsPartnerVo> listForExport(TsPartnerQueryBo bo);

    /** 详情（含 4 页签数据；敏感字段脱敏） */
    TsPartnerVo getById(Long partnerId);

    /** 联系方式明文（留痕 VIEW_PLAIN） */
    TsPartnerContactVo getFull(Long partnerId);

    TsPartner getEntity(Long partnerId);

    void edit(TsPartnerBo bo);

    /** 调整分级 → ts_partner_level_log */
    void changeLevel(TsPartnerLevelBo bo);

    /** 合作状态流转 → ts_partner_coop_log(STATUS) */
    void changeStatus(TsPartnerStatusBo bo);

    /** 合作记录 / 贡献明细 */
    List<TsPartnerCoopLogVo> coopLogs(Long partnerId, String logType);

    /** 贡献明细：订单经 Phase1OrderGateway 聚合 + 合作记录汇总 */
    TsPartnerContributionVo contribution(Long partnerId);

    /** 录入评级 / 贡献 */
    Long addCoopLog(TsPartnerCoopLogBo bo);

    /** 当前登录人（卖方 / 服务商）绑定的伙伴，无则 null */
    TsPartner currentPartner();

    /** 伙伴是否可受理任务（ACTIVE） */
    boolean canAcceptTask(Long partnerId);

    /** 刷新资质状态（VALID / EXPIRING / EXPIRED）并回写伙伴 qual_status */
    void refreshQualStatus(Long partnerId);
}
