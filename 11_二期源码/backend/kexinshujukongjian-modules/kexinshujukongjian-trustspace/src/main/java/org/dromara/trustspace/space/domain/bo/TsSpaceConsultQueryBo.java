package org.dromara.trustspace.space.domain.bo;

import lombok.Data;

/**
 * 运营中心「咨询 / 订购意向」查询（P05 页签；台账 W2-R4-6）
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Data
public class TsSpaceConsultQueryBo {
    /** 空间（缺省取 X-Space-Id） */
    private Long spaceId;
    /** CONSULT 咨询 / ORDER 订购·申请使用（字典 ts_consult_type） */
    private String consultType;
    /** PENDING / REPLIED / CLOSED（字典 ts_consult_status） */
    private String status;
    /** PRODUCT / DEMAND / RESOURCE / PARTNER */
    private String objType;
    /** 对象名称 / 内容 模糊 */
    private String keyword;
}
