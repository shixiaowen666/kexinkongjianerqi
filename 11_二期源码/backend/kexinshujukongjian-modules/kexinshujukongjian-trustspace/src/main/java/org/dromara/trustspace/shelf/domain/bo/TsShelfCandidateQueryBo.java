package org.dromara.trustspace.shelf.domain.bo;

import lombok.Data;

/**
 * 可上架候选对象检索（经一期 Gateway）
 * <p>
 * F-4：候选按「所属空间」展示 —— spaceId 为目标空间（管理员 / 运营可切换任意生效空间，其他角色须对该空间有访问权），
 * 候选集 = 一期对象中 industry_code 与目标空间行业一致者，并叠加该空间在架状态。
 * 版本：v2.1.0  创建：AI研发（W1）  日期：2026-12-11
 * 修改记录：2026-12-13 v2.1.0 架构师 F-4：spaceId 语义升级为目标空间；industryCode 保留为兼容参数（有空间时忽略）
 *
 * @author 蚂蚁
 */
@Data
public class TsShelfCandidateQueryBo {
    /** 目标空间：显式参数优先，其次 X-Space-Id；卖方 / 服务商回退伙伴所属空间 */
    private Long spaceId;
    /** 名称 / 编码 右模糊 */
    private String keyword;
    /** 兼容参数：未解析到空间时才生效（有空间时按空间行业过滤） */
    private String industryCode;
    private Long subjectId;
    /** 仅返回可勾选（未上架 / 已下架）的对象 */
    private Boolean selectableOnly;
}
