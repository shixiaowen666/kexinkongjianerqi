package org.dromara.trustspace.shelf.domain.bo;

import lombok.Data;

import java.util.List;

/**
 * 需求超市上架审核队列查询
 * <p>
 * 版本：v2.0.0-m1  创建：AI研发（W1）  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Data
public class TsDemandShelfQueryBo {
    private Long spaceId;
    /** PENDING / APPROVED / REJECTED */
    private List<String> auditStatusList;
    /** AUDITING / ON / OFF / EXPIRED */
    private List<String> shelfStatusList;
    /** 需求名称 / 编号 */
    private String keyword;
}
