# 二期完整系统 · 本地部署记录

来源：`https://github.com/liyuexin-abc/kexinshujukongjian`（public）
落点：`~/Desktop/山西可信数据空间/11_二期源码`
依据：`docs/12-可行性验证/05-代码本地部署说明.md`

## 一、一键启动 / 停止

```bash
cd ~/Desktop/山西可信数据空间/11_二期源码
./start.sh
./stop.sh
```

启动顺序：PostgreSQL(5432) → Redis(6379) → 后端(8080) → 前端(5177)。

## 二、访问入口

| 入口 | 地址 |
|---|---|
| 官网首页 | http://127.0.0.1:5177/ |
| 登录 | http://127.0.0.1:5177/login |
| 行业空间工作台 | http://127.0.0.1:5177/space-admin/workbench |
| 生态管理端 | http://127.0.0.1:5177/eco-admin/workbench |
| 子空间门户 | http://127.0.0.1:5177/space/fin/home （fin/cul/med/ind/geo/met/log） |
| Swagger | http://127.0.0.1:8080/swagger-ui/index.html |

账号密码统一 `admin123`：`ts_admin` / `ts_operator` / `ts_leader` / `ts_manager1~4` / `ts_seller` / `ts_provider` / `ts_portal`；超管 `admin / admin123`。

## 三、本机缺什么、怎么补的

原说明假设有 Docker + JDK + Maven，这台机器三者都没有，全部用免安装方式补齐：

| 组件 | 处理 |
|---|---|
| **JDK 17** | 华为云镜像下 `openjdk-17.0.2_macos-aarch64` → `/tmp/jdk17/jdk-17.0.2.jdk/Contents/Home`（GitHub 官方源约 38 KB/s，190MB 要 1.5 小时，已放弃） |
| **Maven 3.9.9** | `archive.apache.org`（dlcdn 那个 404）→ `/tmp/maven` |
| **Redis 7.2.5** | 源码编译（`make MALLOC=libc`），`/tmp/redis-src/src/redis-server`，密码 `CHANGE_ME_PASSWORD` |
| **PostgreSQL 16.2** | 复用 `08_部署/local_env/pgdata`（`pgserver` 自带二进制），需手工开 TCP：见下 |
| **MinIO** | **未起**。演示数据的图片本身就是 `placehold.co` 占位图（62 条 `sys_oss` 里 41 条 example.com、18 条 placehold、2 条沙箱域名），不影响功能 |

### PostgreSQL 必须手工开 TCP

`pgserver` 启动时传的是 `postgres -D pgdata -h  -k pgdata`（`-h` 后是空串），会覆盖 `postgresql.conf` 的 `listen_addresses`，导致只监听 unix socket。必须这样重启：

```bash
PGBIN=~/Library/Python/3.9/lib/python/site-packages/pgserver/pginstall/bin
PGDATA=~/Desktop/山西可信数据空间/08_部署/local_env/pgdata
$PGBIN/pg_ctl -D "$PGDATA" -m fast stop
$PGBIN/pg_ctl -D "$PGDATA" -l /tmp/pg.log -o "-h 127.0.0.1 -k $PGDATA" start
```

另外 `postgresql.conf` 末尾补了 `listen_addresses='localhost'` 和 `port=5432`。

## 四、数据库

用官方**全量备份**恢复，不是造的数据：

```bash
pg_restore -h 127.0.0.1 -U postgres -d trustspace --no-owner --no-privileges -j 4 \
  docs/12-可行性验证/04-数据库全量备份/trustspace_full_2026-12-13.dump
```

校验（与 `04-数据库全量备份说明.md` §3.4 一致）：

- `information_schema.tables` where schema=public → **90**
- `ts_space` → `CHEM,CUL,E2E3208,FIN,GEO,IND,LOG,MED,MET,SMKBNHN,SMKDKBC`
  （7 个预置空间 + 4 个冒烟测试残留，后者是备份文件自带的，生产环境应清掉）

角色：`trustspace / CHANGE_ME_PASSWORD`，superuser，`trustspace` 库 owner。
`sys_oss_config` 里 `minio` 那条的 `domain` 仍指向沙箱域名，若以后要用对象存储需改成目标环境。

## 五、后端

```bash
export JAVA_HOME=/tmp/jdk17/jdk-17.0.2.jdk/Contents/Home
export TS_DB_HOST=127.0.0.1 TS_DB_NAME=trustspace TS_DB_USER=trustspace TS_DB_PASSWORD=CHANGE_ME_PASSWORD
export TS_REDIS_HOST=127.0.0.1 TS_REDIS_PASSWORD=CHANGE_ME_PASSWORD
java -Xms1g -Xmx2g -jar backend/ruoyi-admin/target/ruoyi-admin.jar \
  --spring.profiles.active=dev --captcha.enable=false
```

`ruoyi-admin.jar` 138 MB，`mvn -DskipTests -pl ruoyi-admin -am package` 约 3.5 分钟。

**`--captcha.enable=false` 是我加的**（`application.yml` 里 `captcha.enable: true` 默认开）。
关掉是为了脚本化验证；要恢复验证码就去掉这个参数重启。

### 接口加密（curl 直接调会 403）

`api-decrypt.enabled: true`，`/auth/login` 带 `@ApiEncrypt` 注解，`CryptoFilter` 会拦掉没有 `encrypt-key` 头的 POST/PUT，返回「没有访问权限，请联系管理员授权」。

规则（`src/utils/request.ts` + `src/utils/crypto.ts`）：

1. 随机生成 32 位字符串当 AES key；
2. `encrypt-key` 头 = RSA 公钥加密 `Base64(aesKey)`；
3. body = `AES/ECB/PKCS7` 加密的 JSON 字符串。

RSA 公钥用 `.env.development` 的 `VITE_APP_RSA_PUBLIC_KEY`。可跑的 Node 脚本骨架在 `/tmp/ts_login.mjs`。

## 六、前端

```bash
cd ~/Desktop/山西可信数据空间/11_二期源码
corepack prepare pnpm@10.28.1 --activate
pnpm install --frozen-lockfile     # 4.5 分钟
pnpm dev:website                   # Vite :5177，/dev-api 代理到 8080
```

**Node 必须是 22**（`/tmp/node22`）。DSH 自带的 Node 24 是未签名二进制，加载原生 `.node` 会 `ERR_DLOPEN_FAILED`。

## 七、已实测通过

| 项 | 结果 |
|---|---|
| `/auth/code` | 200，`captchaEnabled:false`（关验证码后） |
| `/auth/login`（ts_admin） | 200，返回 `access_token` |
| `/system/user/getInfo` | 200，`李明 / ts_admin / deptId 200` |
| `/trustspace/space/list` | 200，`total: 11` |
| `/system/dict/data/type/ts_space_status` | 200，字典完整（草稿/…） |
| 首页 `/` | 完整渲染（banner + 核心优势） |
| `/space/fin/home` | 完整渲染，**真实数据**：5 在架产品 / 4 在架资源 / 7 合作数商 / 2 发布需求 / 50 累计订单 / 258.50 万元 累计交易额 |
| 登录页 `/login` | 渲染正常 |

注意请求要同时带 `Authorization: Bearer <token>` 和 `clientid: e5cd7e4891bf95d1d19206ce24a7b32e`，少一个都 401。

## 八、还没做的

- **MinIO/对象存储**没起，附件、上传功能不可用；页面里的图片是种子数据的占位图。
- **管理端（`/space-admin/**`、`/eco-admin/**`）没截图验收**，只验证了它依赖的接口全部 200。浏览器登录后应该能进（路由守卫读 `localStorage['Admin-Token']`），headless 注入 token 时被守卫弹回登录页，没继续折腾。
- **`pnpm build` 没验**，`deploy/k8s`、`deploy/docker` 也没验。
- 备份里的 4 个冒烟测试空间（`E2E3208`/`SMKBNHN`/`SMKDKBC` 等）建议清掉，否则门户会多出几个空空间。

---

## 九、更新记录 · 2026-12-14 09:33

| 项 | 内容 |
|---|---|
| 目标版本 | `main` @ `03753a41`（2026-12-14 01:03，提交「docs(ui): UI 全页审计 v1.2」） |
| 原版本 | 2026-12-13 22:31 快照（无 git，取包落盘） |
| 取包方式 | `github.com:443` 不通，`api.github.com` / `codeload.github.com` 可用 → `curl -L https://codeload.github.com/liyuexin-abc/kexinshujukongjian/tar.gz/refs/heads/main`（144 MB） |
| 备份 | `../11_二期源码.bak-20261214_0932`（源码 227 MB，不含 node_modules / target） |
| 同步方式 | `rsync -a --delete`，排除 `node_modules/ target/ logs/ start.sh stop.sh README_本地部署记录.md vite.log` |

### 本次代码变化（178 处文件级差异）

**后端**（需重新编译，已做）
- 新增 `trustspace/news` 模块：`TsSpaceNewsController`（`/trustspace/space/news`）、`TsPortalNewsController`（`/trustspace/portal/{slug}/news`）
- 新增 `TsDemandMineVo`；`TsClueQueryBo/ServiceImpl`、`TsDemandQueryBo/ServiceImpl`、`TsOpportunityQueryBo/ServiceImpl`、`TsConstants` 调整
- 移除 `ResApplyStatusEnum`

**前端**（Vite 直接生效）
- 新增 `src/api/trustspace/space/news.ts`、`views/spaceAdmin/space/news/index.vue`
- 新增 `views/spacePortal/components/PublishDemandDialog.vue`、`views/spaceAdmin/eco/task/components/TaskDetailDialog.vue`
- 40+ 个 `.vue` 视图调整（ecoAdmin/crm、demand、support、spaceAdmin/reslib、shelf、spacePortal 等）
- 移除 `views/spaceAdmin/shelf/audit`

**文档**：`docs/09-缺陷与待办台账.md`、UI 审计报告、交付清单 Excel 等更新

### 执行步骤与结果

```bash
# 1 停后端 → 2 重新打 jar → 3 起后端 → 4 重启前端
export JAVA_HOME=/tmp/jdk17/jdk-17.0.2.jdk/Contents/Home
mvn -B -q -DskipTests -pl ruoyi-admin -am package       # 19s（增量），jar 138 MB
java -Xms1g -Xmx2g -jar ruoyi-admin/target/ruoyi-admin.jar --spring.profiles.active=dev --captcha.enable=false
pnpm install --frozen-lockfile                          # Already up to date（依赖无变化）
pnpm dev:website                                        # Vite 7.3.2 → :5177
```

| 验证项 | 结果 |
|---|---|
| 后端启动 | 8 秒就绪，`/auth/code` → `{"code":200,...captchaEnabled:false}` |
| 新接口 `/trustspace/space/news/list` | 200（无 token 时返回认证失败，说明接口已注册） |
| jar 内 news class | 34 个，已打包进 `ruoyi-trustspace-5.6.1.jar` |
| 前端页面 `/` `/login` `/space/fin/home` `/space-admin/workbench` | 全部 200 |
| 新页面模块 vite 编译 | `spaceAdmin/space/news/index.vue`、`PublishDemandDialog.vue` 均 200，无编译错误 |
| 依赖 | `pnpm install --frozen-lockfile` 无需更新 |

### 注意

- `/tmp/jdk17`、`/tmp/maven`、`/tmp/node22`、`/tmp/redis-src` 均为临时目录，**机器重启后需重新准备**；`start.sh` 硬编码这些路径。
- 本地前端 `build` 脚本被上游改回不带 `--max-old-space-size=4096` 的版本，若 `pnpm build` 报 JS heap OOM，手工加 `NODE_OPTIONS=--max-old-space-size=4096`。

---

## 2026-12-14 代码更新记录

**仓库**：https://github.com/liyuexin-abc/kexinshujukongjian
**更新前**：`f0c2e8d`（2026-12-11）
**更新后**：`03753a41`（2026-12-14T01:03Z）—— 5 个新提交，主体是 UI 全页审计 UA-01~80

### 网络说明
本机 `github.com:443` 不通（curl 返回 000），`api.github.com` 与 `codeload.github.com` 正常，
故 `git pull` 不可用，改走 codeload 下载 tarball 后 rsync 覆盖。

### 代码变更范围
| 目录 | 变更 |
|---|---|
| `apps/SXDataTradeWebsite` | 53 改 + 6 增（UI 审计后修的问题） |
| `backend/ruoyi-modules` | 28 改 + 9 增（新增 `news` 模块、`TsPortalDemandController`；移除 `TsResApply*` 三个类） |
| `backend/script/sql/trustspace` | 01/02/04/05/06 全部变更，06_seed 重生成（基准日期 2026-12-13） |
| `backend/script/smoke` | 新增 `smoke_c5_news_demand.py` / `ui_audit.py` / `ui_audit_deep.py` |
| `docs/` | 交付清单 v1.1、UI 审计报告、缺陷台账等 |

### 本次部署动作
1. 备份数据库 → `/tmp/ts_backup/before_update_0936.dump`
2. 停后端 + 前端；同步代码（保留 `README_本地部署记录.md` / `start.sh` / `stop.sh`）
3. **重建数据库**（因 schema 变更）：
   - 先执行 `backend/script/sql/postgres/postgres_ry_vue_5.X.sql` + `postgres_ry_job.sql` + `postgres_ry_workflow.sql`
   - 再执行 `backend/script/sql/trustspace/01~06`
   - ⚠️ 注意：`backend/script/sql/ry_vue_5.X.sql`（无 postgres_ 前缀）是 **MySQL 语法**，在 PG 上会 373 处报错，不要用
4. `mvn clean package -DskipTests` 重新打包
5. 重启后端（8080）、前端（5177）

### 重建后数据
- 123 张表 / sys_user 15 / sys_menu 408 / sys_role 10 / sys_dict_type 73 / sys_dict_data 294
- 新增 `ts_space_news` 35 条

### 验证结果
| 项 | 结果 |
|---|---|
| `e2e_golden_sample.py` | ✅ 4/4 全绿（登录→发起申请→审核通过→门户可见），0 异常 |
| `e2e_w3_eco.py` | ✅ 11 步全过（30 截图），仅 1 处「访问过于频繁」限流告警 |
| `e2e_w1_shelf.py` | ⚠️ 前 7 步全过，第 8 步「批量上架 2 条」失败 |
| 门户端 5 个路由 | ✅ 全 200 |
| 新闻接口 | ✅ `/trustspace/portal/fin/news` 返回 3 条 |

### w1 第 8 步失败原因（非部署问题）
脚本假设候选产品处于「未上架」状态，但新版 `06_seed.sql` 重新生成后，
`ts_p1_product` 里 63004 / 63005 已是 `shelf_status='ON'`，
后端按既定规则拒绝：`产品「xxx」已在本空间上架`。
→ 是 e2e 脚本对新 seed 数据的状态假设过期，需脚本侧改为动态挑选「未上架」候选。

### 与需求口径的冲突（仍未解决）
代码里上架**仍走审批**（`TsShelfApplyServiceImpl`：submit → PENDING → approve/reject/withdraw），
而 2026-12-12 会议纪要写的是「上架不需要审批，直接通过」。
两者不一致，需产品确认后二选一。

---

## 2026-12-15 部署记录（二次部署）

- **仓库**：https://github.com/liyuexin-abc/kexinshujukongjian（main @ `6de2202a63`，2026-12-15 02:29Z，提交「docs(workpackages): R12 一期融合拆分为 WA~WE 五个并行工作包」）
- **范围**：仅同步 `apps/SXDataTradeWebsite` 前端源码（保留本地 `.env.development` 的 `VITE_APP_ENCRYPT=false`，与当前后端 jar 的 `api-decrypt.enabled=false` 匹配）；`packages/`、`apps/SXDataTradeWebsite/package.json` 无变化，无需重新 `pnpm install`。
- **后端**：沿用现有 `kexinshujukongjian-admin.jar`（R12 双数据源/一期库 `trustspace_p1` 改造未落到本地，暂不重建；后端代码与前端 `views` 的增量不影响现有页面）。
- **未部署**：仓库本轮新增的 `apps/DataTradePlatform`、`apps/DataTradePortal` 目前只有一期壳子 + `src/trustspace/**` 脚手架（`src/views/trustspace` 下 0 个页面），是 R12 融合进行中的产物，未启动。
- **启动**：`./start.sh`（PostgreSQL/Redis 运行中，后端 8080、前端 5177 由 start.sh 拉起）。
- **验证**：`/auth/code` 200；`POST /auth/login`（body 带 `clientId` + `grantType:password`）200 返回 token；`/system/user/getInfo` 200（李明/ts_admin，deptId 200）；`/trustspace/space/list` 200、total 8；`/trustspace/space/news/list` 带 `X-Space-Id` 可查；5177 的 `/` `/login` `/space/fin/home` `/space-admin/workbench` `/eco-admin/workbench` 均 200；`/dev-api/auth/code` 代理 200。
- **访问**：http://127.0.0.1:5177/ （登录账号 `ts_admin / admin123`）
