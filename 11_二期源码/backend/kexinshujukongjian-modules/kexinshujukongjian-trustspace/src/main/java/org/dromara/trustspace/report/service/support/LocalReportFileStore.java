package org.dromara.trustspace.report.service.support;

import lombok.extern.slf4j.Slf4j;
import org.dromara.common.core.exception.ServiceException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

/**
 * 本地文件存储（dev / CI：沙盒无 MinIO，/resource/oss/upload 会超时）：写入 ./logs/report/，ts_report.oss_id 置空
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Slf4j
@Component
@ConditionalOnProperty(prefix = "trustspace.report", name = "store", havingValue = "local", matchIfMissing = true)
public class LocalReportFileStore implements ReportFileStore {

    public static final Path DIR = Path.of("logs", "report").toAbsolutePath();

    @Override
    public Stored save(File file, String fileName) {
        try {
            Files.createDirectories(DIR);
            Path target = DIR.resolve(fileName);
            Files.copy(file.toPath(), target, StandardCopyOption.REPLACE_EXISTING);
            log.info("[W7] 报告文件已落盘 {}", target);
            return new Stored(null, target.toString(), Files.size(target), fileName);
        } catch (IOException e) {
            throw new ServiceException("报告文件写入失败：" + e.getMessage());
        }
    }

    @Override
    public File resolve(Long ossId, String localPath) {
        if (localPath == null) {
            return null;
        }
        Path p = Path.of(localPath).toAbsolutePath().normalize();
        if (!p.startsWith(DIR)) {
            return null;
        }
        File f = p.toFile();
        return f.isFile() ? f : null;
    }

    @Override
    public String ossUrl(Long ossId) {
        return null;
    }

    @Override
    public boolean isLocal() {
        return true;
    }
}
