package org.dromara.trustspace.space.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.excel.utils.ExcelUtil;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.space.domain.bo.TsSpaceQueryBo;
import org.dromara.trustspace.space.domain.vo.TsSpaceTemplateVo;
import org.dromara.trustspace.space.domain.vo.TsSpaceVo;
import org.dromara.trustspace.space.service.ITsSpaceService;
import org.dromara.trustspace.space.service.ITsSpaceTemplateService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 子空间总览 / 行业模板
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/space")
public class TsSpaceController extends BaseController {

    private final ITsSpaceService spaceService;
    private final ITsSpaceTemplateService templateService;

    /** 子空间列表（服务端分页，默认 20，上限 100） */
    @SaCheckPermission("ts:space:query")
    @GetMapping("/list")
    public TableDataInfo<TsSpaceVo> list(TsSpaceQueryBo bo, PageQuery pageQuery) {
        if (pageQuery.getPageSize() != null && pageQuery.getPageSize() > 100) {
            pageQuery.setPageSize(100);
        }
        return spaceService.page(bo, pageQuery);
    }

    /** 导出子空间名单（导出即当前视图） */
    @SaCheckPermission("ts:space:export")
    @Log(title = "子空间", businessType = BusinessType.EXPORT)
    @PostMapping("/export")
    public void export(TsSpaceQueryBo bo, HttpServletResponse response) {
        List<TsSpaceVo> list = spaceService.listForExport(bo);
        ExcelUtil.exportExcel(list, "子空间名单", TsSpaceVo.class, response);
    }

    /** 当前登录人有权限的子空间（切换空间下拉） */
    @GetMapping("/mine")
    public R<List<TsSpaceVo>> mine() {
        return R.ok(spaceService.listMine());
    }

    /** 已生效子空间（上架归属 / 门户） */
    @GetMapping("/effective")
    public R<List<TsSpaceVo>> effective() {
        return R.ok(spaceService.listEffective());
    }

    @SaCheckPermission("ts:space:query")
    @GetMapping("/{spaceId}")
    public R<TsSpaceVo> getInfo(@PathVariable Long spaceId) {
        return R.ok(spaceService.getById(spaceId));
    }

    /** 名称 / 编码 唯一性校验（表单实时校验） */
    @GetMapping("/checkUnique")
    public R<Boolean> checkUnique(@RequestParam(required = false) String spaceName,
                                  @RequestParam(required = false) String spaceCode,
                                  @RequestParam(required = false) Long excludeId) {
        boolean dup = (spaceName != null && spaceService.existsName(spaceName, excludeId))
            || (spaceCode != null && spaceService.existsCode(spaceCode.toUpperCase(), excludeId));
        return R.ok(!dup);
    }

    /** 停用 / 启用 */
    @SaCheckPermission("ts:space:toggle")
    @Log(title = "子空间", businessType = BusinessType.UPDATE)
    @PutMapping("/{spaceId}/toggle")
    public R<Void> toggle(@PathVariable Long spaceId, @RequestParam boolean enable) {
        spaceService.toggle(spaceId, enable);
        return R.ok();
    }

    /** 行业预置模板（固定 7 条） */
    @GetMapping("/templates")
    public R<List<TsSpaceTemplateVo>> templates() {
        return R.ok(templateService.listAll());
    }
}
