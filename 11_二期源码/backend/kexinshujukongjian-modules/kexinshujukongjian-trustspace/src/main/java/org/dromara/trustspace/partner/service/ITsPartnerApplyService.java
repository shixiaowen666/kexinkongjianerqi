package org.dromara.trustspace.partner.service;

import jakarta.servlet.http.HttpServletResponse;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.partner.domain.bo.TsPartnerApplyBo;
import org.dromara.trustspace.partner.domain.bo.TsPartnerApplyQueryBo;
import org.dromara.trustspace.partner.domain.bo.TsPartnerAuditBo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerApplyVo;
import org.dromara.trustspace.partner.domain.vo.TsPartnerQualificationVo;

import java.util.List;

/**
 * 入驻与资质审核服务（P14 审核 / P15 代填）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W3)  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsPartnerApplyService {

    TableDataInfo<TsPartnerApplyVo> page(TsPartnerApplyQueryBo bo, PageQuery pageQuery);

    TsPartnerApplyVo getById(Long applyId);

    /** 保存为待提交（UNSUBMITTED） */
    Long save(TsPartnerApplyBo bo);

    /** 代填并提交（PENDING）：写流转日志 + 管理员待办 */
    Long submit(TsPartnerApplyBo bo);

    /** 审核通过：同事务建 ts_partner（HB 编号）+ 资质回填 + 绑定账号授角色 + 日志 + 待办办结 + 消息 */
    Long approve(TsPartnerAuditBo bo);

    /** 驳回（意见必填） */
    void reject(TsPartnerAuditBo bo);

    /** 删除待提交 / 已驳回的申请（仅代填人本人或审核员） */
    void remove(Long applyId);

    /** 资质材料列表（预览留痕 ENTER_PREVIEW） */
    List<TsPartnerQualificationVo> qualifications(Long applyId);

    /** 打包下载全部资质附件（zip，留痕 DOWNLOAD） */
    void download(Long applyId, HttpServletResponse response);
}
