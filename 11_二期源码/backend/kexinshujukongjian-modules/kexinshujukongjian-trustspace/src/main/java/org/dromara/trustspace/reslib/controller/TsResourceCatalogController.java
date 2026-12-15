package org.dromara.trustspace.reslib.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.reslib.domain.bo.TsResourceQueryBo;
import org.dromara.trustspace.reslib.domain.vo.TsResourceCardVo;
import org.dromara.trustspace.reslib.domain.vo.TsResourceDetailVo;
import org.dromara.trustspace.reslib.service.ITsResourceCatalogService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 运营资源库 · 数据资源目录（P08 目录 / P09 详情）
 * <p>
 * 目录 = 当前空间（X-Space-Id）在架 ON 的一期数据资源；一期全量只在 P07 上架候选中出现。
 * 版本：v2.1.0  创建：AI研发  日期：2026-12-11
 * 修改记录：2026-12-13 v2.1.0 架构师 F-7：目录只展示在架 ON；移除便捷申请 / 申请记录 / 预置上架端点
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/reslib/resource")
public class TsResourceCatalogController extends BaseController {

    private final ITsResourceCatalogService service;

    /** 资源目录（卡片分页，默认 12 条，上限 100） */
    @SaCheckPermission("ts:resource:query")
    @GetMapping("/list")
    public TableDataInfo<TsResourceCardVo> list(TsResourceQueryBo bo, PageQuery pageQuery) {
        return service.page(bo, pageQuery);
    }

    /** 资源分类树（左侧） */
    @SaCheckPermission("ts:resource:query")
    @GetMapping("/categoryTree")
    public R<List<Map<String, Object>>> categoryTree() {
        return R.ok(service.categoryTree());
    }

    /** 资源详情：基本信息 / 字段清单 / 关联产品 / 申请记录（埋访问点） */
    @SaCheckPermission("ts:resource:detail")
    @GetMapping("/{resourceId}")
    public R<TsResourceDetailVo> detail(@PathVariable @NotNull Long resourceId) {
        return R.ok(service.detail(resourceId));
    }
}
