package org.dromara.trustspace.shelf.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.excel.utils.ExcelUtil;
import org.dromara.common.idempotent.annotation.RepeatSubmit;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.common.enums.ShelfObjTypeEnum;
import org.dromara.trustspace.shelf.domain.bo.TsShelfCandidateQueryBo;
import org.dromara.trustspace.shelf.domain.bo.TsShelfItemQueryBo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfCandidateVo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfItemDetailVo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfItemVo;
import org.dromara.trustspace.shelf.service.ITsShelfItemService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 在架对象 / 候选检索（P07 上架管理）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/shelf")
public class TsShelfItemController extends BaseController {

    private final ITsShelfItemService itemService;

    /** 在架列表：objType=RESOURCE|PRODUCT；shelfStatusList=ON,OFF,AUDITING；卖方 / 服务商仅本主体 */
    @SaCheckPermission("ts:shelf:query")
    @GetMapping("/item/list")
    public TableDataInfo<TsShelfItemVo> list(TsShelfItemQueryBo bo, PageQuery pageQuery) {
        return itemService.page(bo, pageQuery);
    }

    /** 导出上架清单（导出即当前视图） */
    @SaCheckPermission("ts:shelf:export")
    @Log(title = "在架对象", businessType = BusinessType.EXPORT)
    @PostMapping("/item/export")
    public void export(TsShelfItemQueryBo bo, HttpServletResponse response) {
        List<TsShelfItemVo> list = itemService.listForExport(bo);
        ExcelUtil.exportExcel(list, "在架对象清单", TsShelfItemVo.class, response);
    }

    /** 在架详情（含一期对象快照、最近申请与流转日志） */
    @SaCheckPermission("ts:shelf:detail")
    @GetMapping("/item/{itemId}")
    public R<TsShelfItemDetailVo> getInfo(@PathVariable Long itemId) {
        return R.ok(itemService.getById(itemId));
    }

    /** 发起下架申请（生成 OFF 申请，审批通过后生效），返回申请 ID */
    @SaCheckPermission("ts:shelf:offline")
    @Log(title = "在架对象", businessType = BusinessType.UPDATE)
    @RepeatSubmit
    @PutMapping("/item/{itemId}/off")
    public R<Long> off(@PathVariable Long itemId, @RequestParam(required = false) String reason) {
        return R.ok(itemService.off(itemId, reason));
    }

    /** 候选资源（F-4：按目标空间 spaceId 展示 —— 行业与空间一致的一期对象 + 该空间在架状态；管理员 / 运营可切换空间；selectableOnly=true 仅未上架 / 已下架） */
    @SaCheckPermission("ts:shelf:search")
    @GetMapping("/candidate/resources")
    public TableDataInfo<TsShelfCandidateVo> candidateResources(TsShelfCandidateQueryBo bo, PageQuery pageQuery) {
        return itemService.candidates(ShelfObjTypeEnum.RESOURCE, bo, pageQuery);
    }

    /** 候选产品（同上） */
    @SaCheckPermission("ts:shelf:search")
    @GetMapping("/candidate/products")
    public TableDataInfo<TsShelfCandidateVo> candidateProducts(TsShelfCandidateQueryBo bo, PageQuery pageQuery) {
        return itemService.candidates(ShelfObjTypeEnum.PRODUCT, bo, pageQuery);
    }
}
