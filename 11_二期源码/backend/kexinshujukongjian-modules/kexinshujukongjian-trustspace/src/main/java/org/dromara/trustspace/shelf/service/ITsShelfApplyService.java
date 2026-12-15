package org.dromara.trustspace.shelf.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.shelf.domain.bo.TsShelfApplyQueryBo;
import org.dromara.trustspace.shelf.domain.bo.TsShelfAuditBo;
import org.dromara.trustspace.shelf.domain.bo.TsShelfSubmitBo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfApplyDetailVo;
import org.dromara.trustspace.shelf.domain.vo.TsShelfApplyVo;

import java.util.List;

/**
 * 上下架申请服务（P06 审批 / P07 发起）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsShelfApplyService {

    /** 分页（排序白名单：applyTime / auditTime / objName；默认 applyTime 倒序） */
    TableDataInfo<TsShelfApplyVo> page(TsShelfApplyQueryBo bo, PageQuery pageQuery);

    /** 导出即当前视图（不分页，上限 5000） */
    List<TsShelfApplyVo> listForExport(TsShelfApplyQueryBo bo);

    TsShelfApplyDetailVo getById(Long applyId);

    /** 发起上架 / 下架（单个或批量），返回申请 ID 列表；编号 SH/CP 前缀 */
    List<Long> submit(TsShelfSubmitBo bo);

    /** 审批通过（单条）：ON → item 置 ON；OFF → item 置 OFF；办结待办；刷新空间进度 */
    void approve(TsShelfAuditBo bo);

    /** 批量通过：逐条执行，任一失败整体回滚 */
    int batchApprove(TsShelfAuditBo bo);

    /** 驳回（意见必填）：ON 申请 → item 恢复为 OFF（预置新建的记录删除）；OFF 申请 → item 保持 ON */
    void reject(TsShelfAuditBo bo);

    /** 撤回（仅本人、待审批） */
    void withdraw(Long applyId);
}
