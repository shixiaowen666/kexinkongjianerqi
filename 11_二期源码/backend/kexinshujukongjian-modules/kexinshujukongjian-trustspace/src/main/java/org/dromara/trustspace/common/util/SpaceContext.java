package org.dromara.trustspace.common.util;

import jakarta.servlet.http.HttpServletRequest;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.ServletUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.trustspace.common.constant.TsConstants;

/**
 * 当前空间上下文：优先请求头 X-Space-Id，其次参数 spaceId（前端 request.ts 对 /trustspace/** 自动附加请求头）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public final class SpaceContext {

    private SpaceContext() {
    }

    /** 当前空间 ID，取不到返回 null */
    public static Long current() {
        try {
            HttpServletRequest req = ServletUtils.getRequest();
            if (req == null) {
                return null;
            }
            String v = req.getHeader(TsConstants.SPACE_HEADER);
            if (StringUtils.isBlank(v)) {
                v = req.getParameter(TsConstants.SPACE_PARAM);
            }
            return StringUtils.isBlank(v) ? null : Long.valueOf(v.trim());
        } catch (Exception e) {
            return null;
        }
    }

    /** 当前空间 ID，取不到抛业务异常 */
    public static Long require() {
        Long id = current();
        if (id == null) {
            throw new ServiceException("请先选择空间");
        }
        return id;
    }

    /** 显式传参优先，否则取上下文 */
    public static Long of(Long explicit) {
        return explicit != null ? explicit : current();
    }
}
