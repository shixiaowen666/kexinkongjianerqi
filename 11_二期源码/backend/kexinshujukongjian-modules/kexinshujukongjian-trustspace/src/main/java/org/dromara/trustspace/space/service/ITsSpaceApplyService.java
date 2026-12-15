package org.dromara.trustspace.space.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.space.domain.bo.TsSpaceApplyBo;
import org.dromara.trustspace.space.domain.bo.TsSpaceApplyQueryBo;
import org.dromara.trustspace.space.domain.bo.TsSpaceAuditBo;
import org.dromara.trustspace.space.domain.vo.TsSpaceApplyVo;

/**
 * 子空间创建申请服务
 * <p>
 * 流程：提交申请(1) → 平台审核(2) → 开通门户(3) → 开通运营中心(4)；审核通过时 3、4 与授予空间管理员角色同事务。
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsSpaceApplyService {

    TableDataInfo<TsSpaceApplyVo> page(TsSpaceApplyQueryBo bo, PageQuery pageQuery);

    TsSpaceApplyVo getById(Long applyId);

    /** 保存草稿（新建或更新，不占用空间标识、不校验全量必填） */
    Long saveDraft(TsSpaceApplyBo bo);

    /** 正式提交（新建直接提交 / 草稿提交 / 驳回后重新提交） */
    Long submit(TsSpaceApplyBo bo);

    /** 审核通过：生成 ts_space(已生效) + 门户配置 + 运营中心成员 + 授予空间管理员角色，同事务 */
    void approve(TsSpaceAuditBo bo);

    /** 驳回：意见必填，申请单回到可编辑状态 */
    void reject(TsSpaceAuditBo bo);

    /** 撤回：仅本人在待审批状态下 */
    void withdraw(Long applyId);

    /** 删除草稿 / 已撤回（仅本人） */
    void removeDraft(Long applyId);
}
