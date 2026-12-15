package org.dromara.trustspace.profile.service;

import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.trustspace.profile.domain.bo.TsCustomerProfileQueryBo;
import org.dromara.trustspace.profile.domain.vo.TsCustomerProfileRefreshVo;
import org.dromara.trustspace.profile.domain.vo.TsCustomerProfileVo;

/**
 * 客户需求画像服务（P05）：列表 / 详情 / 刷新（定时 + 手动）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public interface ITsCustomerProfileService {

    TableDataInfo<TsCustomerProfileVo> page(TsCustomerProfileQueryBo bo, PageQuery pageQuery);

    /** 详情；withContacts=true 返回完整手机号并写 SensitiveLog */
    TsCustomerProfileVo getById(Long profileId, boolean withContacts);

    /** 全量刷新：以 ts_demand（proposer_name）∪ ts_opportunity（customer_name）∪ 现有画像为客户集合重算 */
    TsCustomerProfileRefreshVo refresh();
}
