package org.dromara.trustspace.common.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 上架 / 访问对象类型
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Getter
@AllArgsConstructor
public enum ShelfObjTypeEnum {
    RESOURCE("RESOURCE", "数据资源"),
    PRODUCT("PRODUCT", "数据产品"),
    SOLUTION("SOLUTION", "场景方案"),
    KNOWLEDGE("KNOWLEDGE", "知识"),
    PARTNER("PARTNER", "伙伴"),
    DEMAND("DEMAND", "需求");

    private final String code;
    private final String label;
}
