package org.dromara.trustspace.portal.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.portal.domain.bo.*;
import org.dromara.trustspace.portal.domain.vo.*;

/**
 * 子空间门户公开只读服务（免登录；只返回 EFFECTIVE 空间、ON 状态对象、脱敏字段）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W2）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface ITsPortalPublicService {

    TsPortalSpaceVo config(String slug, boolean preview);

    TsPortalHomeVo home(String slug);

    TableDataInfo<TsPortalTradeItemVo> trade(String slug, TsPortalTradeQueryBo bo, PageQuery pageQuery);

    TsPortalProductDetailVo product(String slug, Long productId);

    TsPortalResourceDetailVo resource(String slug, Long resourceId);

    TableDataInfo<TsPortalDemandVo> demands(String slug, TsPortalDemandQueryBo bo, PageQuery pageQuery);

    TsPortalDemandVo demand(String slug, Long demandId);

    TableDataInfo<TsPortalPartnerVo> merchants(String slug, TsPortalPartnerQueryBo bo, PageQuery pageQuery);

    TsPortalPartnerVo merchant(String slug, Long partnerId);

    TsPortalAboutVo about(String slug);

    Long consult(String slug, TsPortalConsultBo bo);

    void visit(String slug, TsPortalVisitBo bo);
}
