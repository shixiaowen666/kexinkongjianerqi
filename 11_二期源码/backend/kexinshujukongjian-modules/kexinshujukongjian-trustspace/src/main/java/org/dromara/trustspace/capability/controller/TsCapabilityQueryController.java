package org.dromara.trustspace.capability.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.dromara.common.core.domain.R;
import org.dromara.common.log.annotation.Log;
import org.dromara.common.log.enums.BusinessType;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.web.core.BaseController;
import org.dromara.trustspace.capability.domain.bo.TsCapabilityViewQueryBo;
import org.dromara.trustspace.capability.domain.vo.TsCapabilityViewVo;
import org.dromara.trustspace.capability.service.ITsCapabilityQueryService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 能力资源库 · P06 只读检索（生态管理端）；登记 / 编辑 / 启停 由 W3 /trustspace/capability/** 写接口承担
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W4）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Validated
@RequiredArgsConstructor
@RestController
@RequestMapping("/trustspace/capability/query")
public class TsCapabilityQueryController extends BaseController {

    private final ITsCapabilityQueryService service;

    /** 内部 + 伙伴能力检索（capSource / capabilityTypes / sceneTags 任一命中 / 默认仅启用） */
    @SaCheckPermission("ts:capability:query")
    @GetMapping("/list")
    public TableDataInfo<TsCapabilityViewVo> list(TsCapabilityViewQueryBo bo, PageQuery pageQuery) {
        return service.page(bo, pageQuery);
    }

    /** 场景标签云（Top30） */
    @SaCheckPermission("ts:capability:query")
    @GetMapping("/sceneTags")
    public R<List<Map<String, Object>>> sceneTags() {
        return R.ok(service.sceneTagCloud());
    }

    /** 能力详情（含提供人；埋访问点） */
    @SaCheckPermission("ts:capability:detail")
    @GetMapping("/{capabilityId}")
    public R<TsCapabilityViewVo> detail(@PathVariable @NotNull Long capabilityId) {
        return R.ok(service.getById(capabilityId));
    }

    /** 联系方式明文（SensitiveLogService 留痕） */
    @SaCheckPermission("ts:capability:viewContact")
    @Log(title = "能力联系方式查看", businessType = BusinessType.OTHER)
    @GetMapping("/{capabilityId}/contact")
    public R<String> contact(@PathVariable @NotNull Long capabilityId) {
        return R.ok("ok", service.contact(capabilityId));
    }
}
