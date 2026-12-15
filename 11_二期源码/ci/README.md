# CI 工作流

结构：
- `github-workflow-ci.yml` — GitHub Actions 入口（薄壳）：只声明触发条件，步骤（含 docker 启动 PG/Redis）全部委托给下面两个 action。**需要 owner 复制到 `.github/workflows/ci.yml`**（自动化推送凭据没有 `workflows` 权限）。
- `actions/backend/action.yml` — 后端：全量 SQL 执行 → 生成物一致性（菜单/字典 SQL、04/05/06 文档）→ `mvn package` → 启动 + 接口冒烟 32 项。
- `actions/frontend/action.yml` — 前端：`pnpm install --frozen-lockfile` → 生产构建 → `vue-tsc`（强制 0 错误）。

后续调整 CI 逻辑只改 `actions/*`，入口文件保持稳定，owner 无需再次操作。

## 启用 / 更新入口（owner 执行）
网页方式：打开仓库 `.github/workflows/ci.yml` → 铅笔编辑 → 全选替换为 `ci/github-workflow-ci.yml` 的内容 → Commit changes。

命令行方式：
```bash
mkdir -p .github/workflows && cp ci/github-workflow-ci.yml .github/workflows/ci.yml
git add .github && git commit -m "ci: 更新 GitHub Actions 入口" && git push
```

## 本地等价检查
```bash
# 后端（需本地 PG/Redis，见 docs/00）
cd backend && mvn -B -q -DskipTests package -pl kexinshujukongjian-admin -am && python3 script/smoke/smoke_space_flow.py
# 前端
pnpm --filter sx-data-trade-website build && cd apps/SXDataTradeWebsite && npx vue-tsc --noEmit
```
