package org.dromara.trustspace.task.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.task.domain.bo.TsTaskActionBo;
import org.dromara.trustspace.task.domain.bo.TsTaskBo;
import org.dromara.trustspace.task.domain.bo.TsTaskQueryBo;
import org.dromara.trustspace.task.domain.vo.TsTaskLogVo;
import org.dromara.trustspace.task.domain.vo.TsTaskOverdueScanVo;
import org.dromara.trustspace.task.domain.vo.TsTaskVo;

import java.util.List;

/**
 * 任务协同服务（P20）
 * <p>
 * 状态机：PENDING_ACCEPT →(accept) IN_PROGRESS →(deliver+submit) PENDING_ACCEPTANCE →(acceptance) DONE / (reject) REJECTED →(deliver) …；
 * 截止已过且未完成 → OVERDUE（查询时惰性刷新）。PAUSED / TERMINATED 伙伴不可被分派。
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ITsTaskService {

    /** 运营侧任务列表（空间内；客户经理仅本人分派） */
    TableDataInfo<TsTaskVo> page(TsTaskQueryBo bo, PageQuery pageQuery);

    /** 伙伴侧「我的任务」（当前账号为受理人） */
    TableDataInfo<TsTaskVo> pageMine(TsTaskQueryBo bo, PageQuery pageQuery);

    TsTaskVo getById(Long taskId);

    List<TsTaskLogVo> logs(Long taskId);

    /** 创建并分派 */
    Long create(TsTaskBo bo);

    /** 追加分派受理人 */
    void assign(TsTaskActionBo bo);

    /** 转交 */
    void transfer(TsTaskActionBo bo);

    /** 受理（受理人本人） */
    void accept(TsTaskActionBo bo);

    /** 上传交付物（版本累加）并提交验收 */
    void deliver(TsTaskActionBo bo);

    /** 验收通过 */
    void acceptance(TsTaskActionBo bo);

    /** 验收驳回（逐项 / 全部，原因必填） */
    void reject(TsTaskActionBo bo);

    /**
     * 逾期扫描（定时 09:00 / 手动 POST /overdueScan）：deadline 已过且未完成 → 置 OVERDUE，并向受理人 + 分派人发 TASK_REMIND；
     * 同一任务同一天只发一次（以 ts_message biz_type=TASK + biz_id + 当日 send_time 判重）。无登录态亦可运行。
     */
    TsTaskOverdueScanVo overdueScan();
}
