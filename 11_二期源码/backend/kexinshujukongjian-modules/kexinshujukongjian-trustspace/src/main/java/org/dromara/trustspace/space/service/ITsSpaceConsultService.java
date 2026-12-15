package org.dromara.trustspace.space.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.space.domain.bo.TsSpaceConsultQueryBo;
import org.dromara.trustspace.space.domain.vo.TsSpaceConsultVo;

/**
 * 运营中心「咨询 / 订购意向」（P05 页签；只读 W2 的 ts_portal_consult，仅更新 reply_content / reply_time / status）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ITsSpaceConsultService {

    /** 分页（排序白名单 createTime / replyTime / status；联系人脱敏） */
    TableDataInfo<TsSpaceConsultVo> page(TsSpaceConsultQueryBo bo, PageQuery pageQuery);

    /** 回复：写 reply_content / reply_time，status → REPLIED（仅 PENDING 可回复） */
    void reply(Long consultId, String replyContent);
}
