package org.dromara.trustspace.report.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.report.domain.TsReportTask;
import org.dromara.trustspace.report.domain.bo.TsReportTaskBo;
import org.dromara.trustspace.report.domain.bo.TsReportTaskQueryBo;
import org.dromara.trustspace.report.domain.vo.TsReportTaskVo;
import org.dromara.trustspace.report.domain.vo.TsReportTemplateVo;

import java.util.List;

/**
 * 报告任务服务（P24）：模板 / 列表 / 创建（去重 + 入队）/ 详情（进度轮询）/ 重试 / 取消
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ITsReportTaskService {

    List<TsReportTemplateVo> templates();

    TableDataInfo<TsReportTaskVo> page(TsReportTaskQueryBo bo, PageQuery pageQuery);

    TsReportTaskVo getById(Long taskId);

    /** 创建任务：校验 → 去重 → 写 QUEUED → 事务提交后异步生成 */
    Long create(TsReportTaskBo bo);

    /** 失败重试（retry_count+1，上限 3） */
    void retry(Long taskId);

    /** 取消（QUEUED / RUNNING → FAILED「用户取消」） */
    void cancel(Long taskId);

    /** 当前登录人是否可查看该任务（管理员 / 创建人 / 收件人） */
    /** 删除任务（仅管理员；RUNNING 不可删；级联物理删除 ts_report / ts_report_section / 文件） */
    void remove(Long taskId);

    boolean canView(TsReportTask task);

    TsReportTask requireTask(Long taskId);
}
