# 官网前端 · 本地部署说明

原站点：`https://5177-sbx-a53421058260f2f65bd15774c007af37.sandbox.westus2-prod.sspark.ai`
（`sx-data-trade-website` v5.6.1-2.6.1，Vue 3.5 + Element Plus + Vite 7 + TS）

## 一、快速启动

```bash
cd ~/Desktop/山西可信数据空间/10_官网源码
./start.sh          # 启动假后端(8080) + 前端(5177)
./stop.sh           # 全部停止
```

| 页面 | 地址 |
|---|---|
| 官网首页 | http://127.0.0.1:5177/ |
| 金融子空间 | http://127.0.0.1:5177/space/fin/home |
| 交易大厅 | http://127.0.0.1:5177/space/fin/trade |
| 需求大厅 | http://127.0.0.1:5177/space/fin/demand |
| 数商大厅 | http://127.0.0.1:5177/space/fin/merchant |
| 空间介绍 | http://127.0.0.1:5177/space/fin/about |

把 `fin` 换成 `cul / med / ind / geo / wx` 就是另外 5 个行业空间（各自主题色不同）。

## 二、环境要点（踩过的坑，改环境时必看）

1. **Node**：必须用独立的 Node 22（`/tmp/node22`）。DSH 自带的 Node 24 是**未签名二进制**，
   加载 rollup / oxc 等原生 `.node` 模块会报 `ERR_DLOPEN_FAILED`（签名 Team ID 不匹配）。
   如果 `/tmp/node22` 被清理，重下：
   ```bash
   cd /tmp && curl -O https://nodejs.org/dist/v22.14.0/node-v22.14.0-darwin-arm64.tar.gz
   tar xzf node-v22.14.0-darwin-arm64.tar.gz && mv node-v22.14.0-darwin-arm64 node22
   ```
2. **rollup 走 WASM**：`pnpm-workspace.yaml` 里锁了
   ```yaml
   overrides:
     rollup: npm:@rollup/wasm-node@4.70.2
   onlyBuiltDependencies: [esbuild, '@parcel/watcher']
   ```
   pnpm 11 不再读 `package.json` 的 `pnpm` 字段，配置必须写在 `pnpm-workspace.yaml`。
3. **不要放在 `/tmp`**：macOS 对 `/private/tmp` 下的 `.node` 有映射限制，会额外报错。
4. `[ERR_PNPM_IGNORED_BUILDS]` 警告可忽略。

## 三、源码是怎么来的

站点是 Vite SPA，**生产构建保留了 sourcemap**，因此从沙箱直接还原了源代码：

- `src/` 下 **262 个文件**（.vue / .ts / .scss）从 `*.js.map` 的 `sourcesContent` 还原，失败 0；
- `packages/` 下 **17 个文件**（`@trustspace/components`、`@trustspace/styles`）同样还原；
- `index.html` 用的是运行时 DOM 快照，已清掉注入的 SVG sprite 和时间戳参数；
- 图片、字体、SVG 全部按**原始路径**从沙箱重新下载（注意必须带 `src/` 前缀，
  否则 Vite 会兜底返回 117KB 的 index.html 当成图片存下来）。

### 手写补齐的部分

| 文件 | 原因 |
|---|---|
| `src/assets/styles/index.css` | 原 `index.scss` 被 Vite 包成 JS 模块，已从中抽出 519KB 真实 CSS（22142 行），并改 `main.ts` 引用 |
| `src/assets/styles/mixin.scss` | 源码缺失，`layout/index.vue` 用到 `mixin.clearfix`，按用途重写 |
| `src/api/trustspace/portal/types.ts` | 类型文件未抓到，改为运行时无类型（`index.ts` 里的 type 引入会报错时按需补） |
| `mock_portal.py` | 沙箱站点本身**没有后端**，所有 `/trustspace/**` 返回 SPA 首页；这里按前端真实字段契约实现了假数据服务 |

## 四、假后端接口

`mock_portal.py`（纯标准库，8080 端口）：

```
GET  /trustspace/portal/{slug}/config     空间配置（主题色/栏目/统计）
GET  /trustspace/portal/{slug}/home       首页聚合（热门产品/最新需求/推荐数商/解决方案/优势）
GET  /trustspace/portal/{slug}/trade      交易大厅（分页）
GET  /trustspace/portal/{slug}/demand     需求大厅
GET  /trustspace/portal/{slug}/merchant   数商大厅
GET  /trustspace/portal/{slug}/about      空间介绍
GET  /trustspace/portal/{slug}/product/{id}
GET  /trustspace/portal/{slug}/resource/{id}
GET  /trustspace/portal/{slug}/demand/{id}
GET  /trustspace/portal/{slug}/merchant/{id}
GET  /trustspace/knowledge/public/list    公开知识
POST /trustspace/portal/{slug}/consult    发起咨询
POST /trustspace/portal/{slug}/visit      访问埋点
```

响应格式按 RuoYi：`{code,msg,data}` / 列表 `{code,msg,rows,total}`。
卡片字段严格对齐 `TradeCard.vue`（`objId/objName/objType/subjectName/price/...`）、
`DemandCard.vue`（`demandId/demandName/budgetMin/budgetMax/...`）、
`PartnerCard.vue`（`partnerId/partnerName/partnerLevel/ratingScore/...`）。

要接真实后端，只改 `vite/.env.development` 里的 `VITE_APP_BASE_API` 代理目标即可，前端代码不用动。

## 五、还要注意

- 登录、工作台、管理端（`/index`、`/system/**`）需要真实后端 + 权限体系，假后端只覆盖门户端的公开接口，
  这部分点进去会提示登录或报错，属正常。
- `pnpm build` 未验证（需要完整类型定义）。要出生产包时先把 `src/api/trustspace/**/types.ts` 补齐。
