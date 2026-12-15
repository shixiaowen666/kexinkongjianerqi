# R2 公共段（已内嵌到各 W 提示词，这里仅存档）
- 主干已合入 W1/W2/W5 第 1 轮后端（main @ b948247）。先 git fetch origin && git merge origin/main，有冲突以 main 为准。
- 新增公共件：TsConstants.TodoBiz.{SPACE_APPLY,SHELF_APPLY,DEMAND_SHELF,PARTNER_APPLY,RES_APPLY,DEMAND,CLUE,OPPORTUNITY,PROJECT,TASK,REPORT}；TsSolutionService.listPublished 已匿名安全；06_seed 待办 route_path 已对齐 /space-admin/shelf/audit。
- 前端基座：permission.ts 登录后自动 loadMySpaces()，页面不要再自行加载空间列表；公共样式 @trustspace/styles/admin-page.scss（page-head/stat-card/table-toolbar/card-grid/obj-card/empty-tip）与 utils/trustspace/format.ts 直接复用；参考页面 views/spaceAdmin/reslib/**（列表 + 抽屉 + 表单）。
- 冒烟脚本必须可重复运行（不得假设种子未被消费；负向权限用例用 ts_manager2，不要用 ts_manager1/ts_manager3）；连跑多个脚本间隔 60s 或依赖 Client.captcha 退避。
- 字典标签以 05_dict.sql 为准，E2E 断言对齐字典。
