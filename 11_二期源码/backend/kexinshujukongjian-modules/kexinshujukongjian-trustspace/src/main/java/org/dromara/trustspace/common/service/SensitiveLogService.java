package org.dromara.trustspace.common.service;

/**
 * 敏感信息查看 / 下载 留痕服务
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface SensitiveLogService {

    /** @param action VIEW_PLAIN / PREVIEW / DOWNLOAD / ENTER_PREVIEW */
    void record(String action, String objType, Long objId, String fieldName, Long spaceId, String remark);

    /** 访问埋点 */
    void visit(String objType, Long objId, Long spaceId);
}
