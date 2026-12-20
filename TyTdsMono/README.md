# TrustSpace 太原项目前端 Monorepo

太原可信数据空间项目前端工程，基于 PNPM Workspace + Turborepo 的 Monorepo 架构。

## 项目结构

```
trustspace-monorepo/
├── apps/                           # 业务应用
│   ├── TrustSpaceWeb/              # 基础支撑平台
│   ├── DataTradePlatform/          # 数据交易平台
│   ├── DataRightsRegister/         # 数据产权登记系统
│   ├── DataTradePortal/            # 数据交易门户
│   ├── DataProdDelivery/           # 数据产品交付平台
│   ├── SXDataTradeWebsite/         # 山西数据交易官网（一期）
│   └── SXDataTradeWebsite-erqi/    # 二期独立站（子空间门户 + 行业空间/生态管理端）
│
├── packages/                       # 公共包
│   ├── api/                        # 通用工具（auth/cache/download/sse）
│   ├── hooks/                      # 公共 hooks（useSSE/useTypewriterMarkdown）
│   ├── components/                 # 公共 Vue 组件（AuditTimeline 等）
│   └── eslint-config/              # 统一 ESLint + Prettier 配置
│
├── scripts/                        # 工程脚本
│   ├── check-utf8.mjs             # UTF-8 编码校验
│   └── clone-app.mjs             # 克隆新应用
│
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── turbo.json
```

## 技术栈

- Vue 3.5 + TypeScript
- Vite 6 / 7
- Element Plus
- Pinia
- UnoCSS
- PNPM Workspace + Turborepo
- ESLint 9+ / Prettier

## 环境要求

- Node >= 20
- PNPM >= 10

## 快速开始

```bash
# 安装依赖
pnpm install

# 启动全部项目
pnpm dev

# 启动单个项目
pnpm dev:trustspace       # 基础支撑平台          :5173
pnpm dev:datatrade        # 数据交易平台          :5174
pnpm dev:datarights       # 数据产权登记系统      :5175
pnpm dev:tradeportal      # 数据交易门户          :5176
pnpm dev:delivery         # 数据产品交付平台      :5178
pnpm dev:website          # 山西数据交易官网      :5177
pnpm dev:website-erqi     # 二期独立站            :5179
```

## 构建

```bash
# 构建全部
pnpm build

# 构建单个
pnpm build:trustspace
pnpm build:datatrade
pnpm build:datarights
pnpm build:tradeportal
pnpm build:delivery
pnpm build:website
pnpm build:website-erqi
```

## 创建新应用

使用 clone 脚本从现有应用快速创建：

```bash
node scripts/clone-app.mjs TrustSpaceWeb new-app-name
```

然后在根 `package.json` 中添加对应的 dev/build 脚本即可。

## 公共包使用

```ts
// 通用工具
import { getToken, cache, downloadFile, requestSSE } from "@trustspace/api";

// 公共 hooks
import {
  useSSE,
  useTypewriterMarkdown,
  renderMarkdown,
} from "@trustspace/hooks";

// 公共组件
import { AuditTimeline } from "@trustspace/components";
import type { ApprovalProgressNode } from "@trustspace/components";

// ESLint 配置（在 eslint.config.ts 中）
import config from "@trustspace/eslint-config";
export default config;
```

## 工程脚本

```bash
# 校验文件编码（防止中文乱码）
node scripts/check-utf8.mjs src/views/xxx.vue
```

## Git 提交规范

```
feat(scope): 新功能
fix(scope): 修复问题
refactor(scope): 重构
style(scope): 样式调整
docs(scope): 文档修改
chore(scope): 工程配置
```

## 编辑器配置

项目已配置 `.vscode/settings.json` 和 `.vscode/extensions.json`，使用 VS Code 打开时会自动推荐安装必要插件并启用统一格式化。
