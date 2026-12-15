# R4 公共段（已内嵌到各 W 提示词，这里仅存档）

【架构师评审结论（第 3 轮）】
- 第 1–3 轮全部合入 main（@ 7f0f7ca；当前 main 另含 CI 降噪 + W6/W7 开场提示词）。main 上 8 套冒烟 812 项 / 7 套 E2E 全绿，CI 连续 10 次绿。你的 PR 已全部 MERGED，第 4 轮请新建一个 PR（标题「WN: 第 4 轮收尾」）。
- 新规则（WORKER_PROMPT 已更新，必须遵守）：① **每次 git push 前重跑 gen_menu_dict.py + gen_docs.py 并提交生成物**（CI 在 feat 分支只警告、main/PR 直接失败）；② 重跑 04_menu_role.sql 后必须紧接着跑 06_seed.sql 并清 Redis 登录态；③ 跨包类名必须带包前缀（W3/W4 的 capability 重名已由架构师改名为 TsCapabilityView*，不要再出现）。
- Wave 2 已启动：W6（trustspace/stat/**，只读你们的表做统计）、W7（trustspace/{report,insight,profile}/**，只读 W4/W5 表）。**本轮起你们的表列语义冻结**：不得改列名/枚举值/状态流转；确需变更先在回报【需架构师】提出。

【第 4 轮性质：收尾轮】目标是把包做到「可验收」而不是加新功能：补齐遗漏、跨包集成走通、页面级 E2E、文档定稿。时间盒 1 轮；做不完的在回报里列出并标注优先级，架构师决定是否开 R5。

【所有包共同的收尾动作（最后做）】
A. git merge origin/main 后在本地全量跑：smoke_space_flow / reslib_workbench / w1_shelf / w2_portal / w3_eco / w4_demand / w5_crm / w5_project 8 套 + 自己的 e2e（脏库连跑两遍都要过）。
B. docs/workpackages/WN.md 第七节改为定稿：每行状态 ☑/☐ + 一句说明；新增「八、验收指引」小节：按页面写 3–5 步手工验收步骤（用哪个账号、点哪里、看到什么），给甲方验收用。
C. 回报里单列「已知缺陷/未做项」，每条标 P0/P1/P2。
