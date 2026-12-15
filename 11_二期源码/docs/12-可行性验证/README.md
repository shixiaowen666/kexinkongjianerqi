# 12 代码可行性验证 · 交付物索引

> 山西（太原）可信数据空间 · 二期 ｜ 2026-12-13 ｜ 依据 main @ `eb7bfcd`（阶段 C 集成回归全绿）

| # | 交付物 | 文件 | 性质 |
| --- | --- | --- | --- |
| 1 | 项目技术栈说明 | [`01-项目技术栈说明.md`](01-项目技术栈说明.md) | 版本锁定值全部来自 `package.json` / `pom.xml` / yml |
| 2 | 代码拓扑说明文档 | [`02-代码拓扑说明文档.md`](02-代码拓扑说明文档.md) | 仓库 / 运行时 / 前端 / 后端 / 数据 / CI 六个拓扑 |
| 3 | 数据库结构文档 | [`03-数据库结构文档.md`](03-数据库结构文档.md) | **生成物**：`python3 scripts/gen_db_schema_doc.py`（只读实际库，90 表 / 191 索引） |
| 4 | 数据库全量备份文件 | [`04-数据库全量备份/`](04-数据库全量备份/)（`trustspace_full_2026-12-13.{sql,dump}`、`trustspace_schema_2026-12-13.sql`、`SHA256SUMS`）；说明 [`04-数据库全量备份说明.md`](04-数据库全量备份说明.md) | pg_dump plain + custom，恢复方法含金仓 |
| 5 | 代码本地部署说明 | [`05-代码本地部署说明.md`](05-代码本地部署说明.md) | 从零到自检通过，含常见问题 |
| 6 | 一二期项目合并说明 | [`06-一二期项目合并说明.md`](06-一二期项目合并说明.md) | 前端回填 Monorepo、6 个后端对接点、同域 / 分域部署、检查清单 |
| 7 | K8S 无状态 Service yaml | [`../../deploy/k8s/`](../../deploy/k8s/)（00 配置 / 10 后端 / 20 前端 / 30 Ingress+NetworkPolicy，13 个对象）+ [`../../deploy/docker/frontend/`](../../deploy/docker/frontend/)（前端镜像 Dockerfile + nginx.conf）；说明 [`07-K8S无状态Service.md`](07-K8S无状态Service.md) | YAML 已结构校验；`kubectl --dry-run=server` 需在目标集群执行 |
| 8 | 测试环境配置文件 | [`08-测试环境配置/`](08-测试环境配置/)（`application-test.yml`、`test.env.example`、`.env.test`）；说明 [`08-测试环境配置说明.md`](08-测试环境配置说明.md) | 事实源在代码仓（后端 `application-test.yml` + Maven profile `test`，前端 `.env.test` + `build:test`），此处为归档副本；口令类无缺省必须环境变量注入 |

相关：`docs/03`（架构规范）、`docs/05`（数据字典，按 DDL）、`docs/06`（接口契约）、`docs/07`（部署说明）、`docs/08`（金仓兼容）、`docs/09`（缺陷与回归记录）。

伴随代码变更：`backend/kexinshujukongjian-admin/src/main/resources/application.yml` 的 `security.excludes` 放行 `/actuator/health/**`（K8S 探针），对外仍由 Nginx / Ingress 屏蔽 `/actuator`。
