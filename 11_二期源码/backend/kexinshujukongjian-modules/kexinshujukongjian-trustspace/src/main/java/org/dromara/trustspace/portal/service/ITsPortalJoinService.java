package org.dromara.trustspace.portal.service;

import org.dromara.trustspace.portal.domain.bo.TsPortalJoinBo;
import org.dromara.trustspace.portal.domain.vo.TsPortalJoinVo;

import java.util.List;

/**
 * 门户入驻申请（写 ts_partner_apply PENDING；W3 合入后由架构师统一收口到 /trustspace/partner/apply/submit）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsPortalJoinService {

    /** 提交入驻申请（登录态），返回申请 ID */
    Long submit(TsPortalJoinBo bo);

    /** 本人在该空间的申请记录（最新在前） */
    List<TsPortalJoinVo> mine(String slug);
}
