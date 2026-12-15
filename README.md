# 山西可信数据空间二期

本仓库包含山西可信数据空间二期相关前端、后端源码。代码按交付形态分为：

- `TyTdsMono/`：一期前端工程，其中：
  - `apps/DataTradePlatform/src/sx2a/`：合入一期后台管理的二期 A 类模块（行业空间、生态管理）
  - `apps/DataTradePortal/src/sx2b/`：二期 B 类门户代码
- `11_二期源码/`：二期独立源码：
  - `backend/`：Spring Boot 后端（RuoYi-Vue-Plus / Kingbase 兼容）
  - `apps/SXDataTradeWebsite/`：官网、管理端及子空间门户前端
  - `backend/script/sql/`、`docs/`：数据库脚本与项目文档
- `10_官网源码/`：官网前端源码

## 本地开发说明

- 前端：Node.js + pnpm，按各子工程 `package.json` 安装依赖并启动
- 后端：JDK 17 + Maven，数据库/Redis 等连接信息通过环境变量或本地配置文件提供
- 为避免泄露，仓库中的数据库密码、Redis 密码、客户端密钥及 RSA 私钥均已替换为占位符（`CHANGE_ME_*`），运行前请按本地环境配置
