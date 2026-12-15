# 工作包总览（W1–W7）

| 包 | 标题 | 分支 | 波次 | 端 |
| --- | --- | --- | --- | --- |
| [W1](W1.md) | 空间运营与上架 | `feat/w1-space-shelf` | 1 | 行业空间端 |
| [W2](W2.md) | 子空间门户（7×9 页） | `feat/w2-space-portal` | 1 | 门户端 |
| [W3](W3.md) | 生态管理：入驻/伙伴/能力/消息/任务 | `feat/w3-eco-partner` | 1 | 行业空间端 |
| [W4](W4.md) | 需求域与支撑 | `feat/w4-demand-support` | 1 | 生态管理端 |
| [W5](W5.md) | 商机与项目 | `feat/w5-crm-project` | 1 | 生态管理端 |
| [W6](W6.md) | 经营分析 | `feat/w6-analysis` | 2 | 行业空间端 |
| [W7](W7.md) | 报告与洞察 | `feat/w7-report-insight` | 2 | 两端 |

架构师保留：运营资源库 P08–P13（`reslib/`）、两端工作台（`workbench/`）、公共件演进、PR 合并与集成回归。

跨包契约（先约定后实现，避免等待）：
- W1 ⇄ W2：门户配置 Vo 字段（`TsSpacePortalConfigVo` 已在 `api/trustspace/space/types.ts`）、在架对象只读查询。
- W2 ⇄ W3：门户入驻申请提交 → `ts_partner_apply`（W3 提供 `/trustspace/partner/apply/submit`，W2 先按 Bo 写前端）。
- W1 ⇄ W4：需求超市上架 `ts_demand_shelf`（W4 发布、W1 审核）。
- W4 ⇄ W5：`toClue` 写 `ts_clue` 并回填 `demand.clue_id/opportunity_id`。
- W3 → 全部：`/trustspace/message/unreadCount`、`/trustspace/todo/list|count`（两端工作台与顶栏依赖）。
- W5/W6 → W7：统计只读；W7 不得写 W5/W6 表。

启动顺序：波次 1 五个包并行；W6/W7 在 W1/W3/W4/W5 的后端接口合入 `main` 后启动（可先按契约开发前端与 mock）。
