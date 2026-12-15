package org.dromara.trustspace.partner.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.excel.utils.ExcelUtil;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.partner.domain.TsPartner;
import org.dromara.trustspace.partner.domain.bo.*;
import org.dromara.trustspace.partner.domain.vo.TsPartnerContactVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerContributionVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerCoopLogVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerVo;
import org.dromara.trustspace.partner.service.ITsPartnerService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 伙伴档案（P16）/ 伙伴管理（P18）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/partner")
public class TsPartnerController extends BaseController {

    private final ITsPartnerService partnerService;

    /** 伙伴列表（脱敏）：partnerLevels / coopStatusList / subjectTypes / qualStatusList 逗号分隔；expiringOnly 资质预警 */
    @SaCheckPermission(value = {"ts:partner:query", "ts:partnerManage:query"}, mode = cn.dev33.satoken.annotation.SaMode.OR)
    @GetMapping("/list")
    public TableDataInfo<TsPartnerVo> list(TsPartnerQueryBo bo, PageQuery pageQuery) {
        return partnerService.page(bo, pageQuery);
    }

    /** 导出伙伴名单（脱敏，留痕） */
    @SaCheckPermission("ts:partner:export")
    @Log(title = "伙伴档案", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(TsPartnerQueryBo bo, HttpServletResponse response) {
        List<TsPartnerVo> list = partnerService.listForExport(bo);
        ExcelUtil.exportExcel(list, "伙伴名单", TsPartnerVo.class, response);
    }

    /** 当前登录人绑定的伙伴（卖方 / 服务商侧，无则 data=null） */
    @SaCheckLogin
    @GetMapping("/mine")
    public R<TsPartnerVo> mine() {
        TsPartner p = partnerService.currentPartner();
        return R.ok(p == null ? null : MapstructUtils.convert(p, TsPartnerVo.class));
    }

    /** 详情（4 页签：基本 / 资质 / 合作记录 / 评级流水；敏感字段脱敏） */
    @SaCheckPermission(value = {"ts:partner:detail", "ts:partnerManage:record"}, mode = cn.dev33.satoken.annotation.SaMode.OR)
    @GetMapping("/{partnerId}")
    public R<TsPartnerVo> getInfo(@PathVariable Long partnerId) {
        return R.ok(partnerService.getById(partnerId));
    }

    /** 联系方式明文（「查看完整」，写 ts_sensitive_view_log VIEW_PLAIN） */
    @SaCheckPermission("ts:partner:viewContact")
    @Log(title = "伙伴联系方式明文查看", businessType = BusinessType.OTHER)
    @GetMapping("/{partnerId}/full")
    public R<TsPartnerContactVo> full(@PathVariable Long partnerId) {
        return R.ok(partnerService.getFull(partnerId));
    }

    /** 编辑档案可维护字段 */
    @SaCheckPermission("ts:partner:edit")
    @Log(title = "伙伴档案", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/edit")
    public R<Void> edit(@Validated @RequestBody TsPartnerBo bo) {
        partnerService.edit(bo);
        return R.ok();
    }

    /** 调整分级（写 ts_partner_level_log） */
    @SaCheckPermission(value = {"ts:partner:level", "ts:partnerManage:rating"}, mode = cn.dev33.satoken.annotation.SaMode.OR)
    @Log(title = "伙伴分级调整", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/{partnerId}/level")
    public R<Void> level(@PathVariable Long partnerId, @Validated @RequestBody TsPartnerLevelBo bo) {
        bo.setPartnerId(partnerId);
        partnerService.changeLevel(bo);
        return R.ok();
    }

    /** 合作状态流转 ACTIVE / PAUSED / TERMINATED（P18） */
    @SaCheckPermission("ts:partnerManage:status")
    @Log(title = "伙伴合作状态", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/{partnerId}/status")
    public R<Void> status(@PathVariable Long partnerId, @Validated @RequestBody TsPartnerStatusBo bo) {
        bo.setPartnerId(partnerId);
        partnerService.changeStatus(bo);
        return R.ok();
    }

    /** 合作记录 / 贡献明细（logType 可选：STATUS / TASK / DELIVERY / ACCEPT / RATING / CONTRIBUTION） */
    @SaCheckPermission(value = {"ts:partner:detail", "ts:partnerManage:record"}, mode = cn.dev33.satoken.annotation.SaMode.OR)
    @GetMapping("/{partnerId}/coop")
    public R<List<TsPartnerCoopLogVo>> coop(@PathVariable Long partnerId, @RequestParam(required = false) String logType) {
        return R.ok(partnerService.coopLogs(partnerId, logType));
    }

    /** 贡献明细（P18）：订单经 Phase1OrderGateway 聚合 + 贡献 / 评级 / 任务汇总 */
    @SaCheckPermission(value = {"ts:partner:detail", "ts:partnerManage:record"}, mode = cn.dev33.satoken.annotation.SaMode.OR)
    @GetMapping("/{partnerId}/contribution")
    public R<TsPartnerContributionVo> contribution(@PathVariable Long partnerId) {
        return R.ok(partnerService.contribution(partnerId));
    }

    /** 录入评级 / 贡献（P18） */
    @SaCheckPermission("ts:partnerManage:rating")
    @Log(title = "伙伴评级/贡献录入", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/{partnerId}/coop")
    public R<Long> addCoop(@PathVariable Long partnerId, @Validated @RequestBody TsPartnerCoopLogBo bo) {
        bo.setPartnerId(partnerId);
        return R.ok(partnerService.addCoopLog(bo));
    }
}
