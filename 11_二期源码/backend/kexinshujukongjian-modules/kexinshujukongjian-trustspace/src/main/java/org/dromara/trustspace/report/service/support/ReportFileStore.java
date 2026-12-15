package org.dromara.trustspace.report.service.support;

import java.io.File;

/**
 * 报告文件存储抽象：dev 本地落盘（logs/report/）/ prod OSS
 * <p>
 * 切换：配置 trustspace.report.store = local（缺省）| oss
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ReportFileStore {

    /** 存储结果 */
    record Stored(Long ossId, String localPath, long fileSize, String fileName) {
    }

    /** 保存文件；返回 ossId（OSS 模式）或本地路径（local 模式） */
    Stored save(File file, String fileName);

    /** 解析可读文件（local 模式返回本地文件；OSS 模式返回 null，由调用方走 OSS 直链） */
    File resolve(Long ossId, String localPath);

    /** OSS 模式返回预签名 / 直链，local 模式返回 null */
    String ossUrl(Long ossId);

    boolean isLocal();
}
