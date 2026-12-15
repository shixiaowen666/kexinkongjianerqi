package org.dromara.trustspace.clue.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.core.validate.AddGroup;
import org.dromara.common.core.validate.EditGroup;
import org.dromara.common.excel.utils.ExcelUtil;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.clue.domain.bo.*;
import org.dromara.trustspace.clue.domain.vo.TsClueVo;
import org.dromara.trustspace.clue.service.ITsClueService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * P10 线索管理
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/clue")
public class TsClueController extends BaseController {

    private final ITsClueService clueService;

    /** 线索分页列表（quick=MINE/DEPT/OVERDUE；statusList/sourceList/levelList/industryCodes 逗号分隔） */
    @SaCheckPermission("ts:clue:query")
    @GetMapping("/list")
    public TableDataInfo<TsClueVo> list(TsClueQueryBo bo, PageQuery pageQuery) {
        return clueService.page(bo, pageQuery);
    }

    /** 线索导出 Excel（同列表条件，≤5000 行） */
    @SaCheckPermission("ts:clue:query")
    @Log(title = "线索导出", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(TsClueQueryBo bo, HttpServletResponse response) {
        ExcelUtil.exportExcel(clueService.listForExport(bo), "线索", TsClueVo.class, response);
    }

    /** 推荐伙伴选项（来源 PARTNER 时选择；只读 ts_partner） */
    @SaCheckPermission("ts:clue:query")
    @GetMapping("/partners/options")
    public R<List<Map<String, Object>>> partnerOptions(@RequestParam(required = false) String keyword) {
        return R.ok(clueService.partnerOptions(keyword));
    }

    /** 详情；plain=true 返回完整联系电话（留痕） */
    @SaCheckPermission("ts:clue:detail")
    @GetMapping("/{clueId}")
    public R<TsClueVo> getInfo(@PathVariable Long clueId, @RequestParam(required = false, defaultValue = "false") boolean plain) {
        return R.ok(clueService.getById(clueId, plain));
    }

    /** 登记线索（返回 clueId；负责人为空默认本人；来源 PARTNER 须选推荐伙伴） */
    @SaCheckPermission("ts:clue:add")
    @Log(title = "线索登记", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/add")
    public R<Long> add(@Validated(AddGroup.class) @RequestBody TsClueBo bo) {
        return R.ok(clueService.add(bo));
    }

    /** 编辑线索（仅 PENDING/FOLLOWING；改派负责人需 ts_dept_leader 以上） */
    @SaCheckPermission("ts:clue:edit")
    @Log(title = "线索编辑", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/edit")
    public R<Void> edit(@Validated(EditGroup.class) @RequestBody TsClueBo bo) {
        clueService.edit(bo);
        return R.ok();
    }

    /** 线索跟进（写跟进记录，PENDING→FOLLOWING，可调等级 / 下次跟进时间） */
    @SaCheckPermission("ts:clue:follow")
    @Log(title = "线索跟进", businessType = BusinessType.INSERT)
    @RepeatSubmit
    @PostMapping("/follow")
    public R<Long> follow(@Validated @RequestBody TsClueFollowBo bo) {
        return R.ok(clueService.follow(bo));
    }

    /** 转商机：返回商机 ID */
    @SaCheckPermission("ts:clue:toOpportunity")
    @Log(title = "线索转商机", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/toOpportunity")
    public R<Long> toOpportunity(@Validated @RequestBody TsClueConvertBo bo) {
        return R.ok(clueService.toOpportunity(bo));
    }

    /** 标记失效（原因必填） */
    @SaCheckPermission("ts:clue:invalid")
    @Log(title = "线索失效", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PostMapping("/invalid")
    public R<Void> invalid(@Validated @RequestBody TsClueInvalidBo bo) {
        clueService.invalid(bo);
        return R.ok();
    }

    /** 改派负责人（管理员 / 部门负责人；取消旧待办并通知新负责人） */
    @SaCheckPermission("ts:clue:reassign")
    @Log(title = "线索改派", businessType = BusinessType.UPDATE)
    @PutMapping("/{clueId}/reassign")
    public R<Void> reassign(@PathVariable Long clueId, @RequestParam Long ownerUserId) {
        clueService.reassign(clueId, ownerUserId);
        return R.ok();
    }
}
