package org.dromara.trustspace.phase1.gateway;

import org.dromara.trustspace.phase1.dto.P1Page;
import org.dromara.trustspace.phase1.dto.P1PageQuery;
import org.dromara.trustspace.phase1.dto.P1ResourceDTO;
import org.dromara.trustspace.phase1.dto.P1ResourceFieldDTO;

import java.util.List;
import java.util.Map;

/**
 * 一期能力适配层 · 数据资源
 * <p>
 * 所有「一期返回」的资源数据必须经由本接口获取；业务代码禁止直接读 ts_p1_* 表。
 * 实现：{@code LocalResourceGatewayImpl}（本地镜像表 + 种子，默认）/ {@code RemoteResourceGatewayImpl}（一期 HTTP，待一期清单到位后启用，
 * 通过配置 {@code trustspace.phase1.mode=remote} 切换），对上层出参保持不变。
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public interface Phase1ResourceGateway {

    /** 分页检索一期已上架资源（名称 / 业务含义 右模糊） */
    P1Page<P1ResourceDTO> page(P1PageQuery query);

    /** 按 ID 获取资源详情 */
    P1ResourceDTO getById(Long resourceId);

    /** 批量获取（用于在架列表补全一期字段） */
    Map<Long, P1ResourceDTO> mapByIds(List<Long> resourceIds);

    /** 字段清单（按一期字段顺序） */
    List<P1ResourceFieldDTO> listFields(Long resourceId);

    /** 资源分类树（一级 / 二级） */
    List<Map<String, Object>> categoryTree();
}
