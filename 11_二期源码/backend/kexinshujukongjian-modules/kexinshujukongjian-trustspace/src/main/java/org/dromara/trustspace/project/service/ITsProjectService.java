package org.dromara.trustspace.project.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.opportunity.domain.TsOpportunity;
import org.dromara.trustspace.project.domain.TsProject;
import org.dromara.trustspace.project.domain.bo.*;
import org.dromara.trustspace.project.domain.vo.TsProjectOverdueScanVo;
import org.dromara.trustspace.project.domain.vo.TsProjectVo;

import java.util.Date;
import java.util.List;

/**
 * 项目服务（P14 项目管理 + 交付与结项）
 * <p>
 * 四态 PENDING / IN_PROGRESS / DELIVERED / CLOSED + DELAYED / TERMINATED；CLOSED / TERMINATED 只读；
 * 验收 / 结项确认须 ts_dept_leader 或 ADMIN_LIKE；每日 01:00 超期置 DELAYED。
 * 版本：v2.0.0-m1  创建：AI研发  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ITsProjectService {

    /** 商机赢单后自动生成项目（PENDING）；同一商机已有项目时直接返回 */
    TsProject createFromOpportunity(TsOpportunity opp, Date planStartDate, Date planEndDate, String deliveryContent);

    TsProject getByOpportunityId(Long opportunityId);

    TableDataInfo<TsProjectVo> page(TsProjectQueryBo bo, PageQuery pageQuery);

    List<TsProjectVo> listForExport(TsProjectQueryBo bo);

    TsProjectVo getById(Long projectId);

    /** 手动新建（须关联一期订单） */
    Long add(TsProjectBo bo);

    void edit(TsProjectBo bo);

    /** 里程碑新增 / 编辑（含完成标记）；PENDING 项目首次建计划 → IN_PROGRESS */
    Long saveMilestone(TsProjectMilestoneBo bo);

    void removeMilestone(Long projectId, Long milestoneId);

    /** 里程碑排序（按传入顺序重排 sort_no） */
    void sortMilestones(Long projectId, List<Long> milestoneIds);

    /** 周报 upsert（同项目同周覆盖）；同步 ts_project.progress；PENDING → IN_PROGRESS */
    Long saveWeekly(TsProjectWeeklyBo bo);

    Long addMinutes(TsProjectMinutesBo bo);

    /** 交付物（同标题再次提交即新版本；ossId 经 AttachmentService 登记） */
    Long addDeliverable(TsProjectDeliverableBo bo);

    void removeDeliverable(Long projectId, Long deliverableId);

    void risk(TsProjectRiskBo bo);

    /** 发起验收：IN_PROGRESS/DELAYED → acceptance_status=PENDING，部门负责人待办 + 消息 */
    Long initiateAcceptance(TsProjectAcceptBo bo);

    /** 确认验收（ts_dept_leader / ADMIN_LIKE）：PASS → DELIVERED；REJECT → 回退，意见必填 */
    void confirmAcceptance(TsProjectAcceptBo bo);

    /** 发起结项：DELIVERED → acceptance_status=CLOSING，部门负责人待办 */
    Long initiateClose(TsProjectAcceptBo bo);

    /** 确认结项（ts_dept_leader / ADMIN_LIKE）：PASS → CLOSED 只读；REJECT → 回 DELIVERED */
    void confirmClose(TsProjectAcceptBo bo);

    /** 终止（原因必填；ADMIN_LIKE / 部门负责人） */
    void terminate(TsProjectTerminateBo bo);

    /** 超期任务：plan_end_date < today 且 PENDING/IN_PROGRESS → DELAYED；返回影响行数 */
    int markOverdue();

    /** 超期扫描（手动触发 / 定时任务共用）：先查后更新、同日幂等、仅对本次翻转的项目通知负责人一次 */
    TsProjectOverdueScanVo overdueScan();
}
