package org.dromara.trustspace.report.service.support;

import lombok.RequiredArgsConstructor;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.system.domain.vo.SysOssVo;
import org.dromara.system.service.ISysOssService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.File;

/**
 * OSS 文件存储（prod：trustspace.report.store=oss）：经 ISysOssService 上传，落 ts_report.oss_id
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "trustspace.report", name = "store", havingValue = "oss")
public class OssReportFileStore implements ReportFileStore {

    private final ISysOssService ossService;

    @Override
    public Stored save(File file, String fileName) {
        SysOssVo vo = ossService.upload(file);
        if (vo == null || vo.getOssId() == null) {
            throw new ServiceException("报告文件上传 OSS 失败");
        }
        return new Stored(vo.getOssId(), null, file.length(), fileName);
    }

    @Override
    public File resolve(Long ossId, String localPath) {
        return null;
    }

    @Override
    public String ossUrl(Long ossId) {
        if (ossId == null) {
            return null;
        }
        SysOssVo vo = ossService.getById(ossId);
        return vo == null ? null : vo.getUrl();
    }

    @Override
    public boolean isLocal() {
        return false;
    }
}
