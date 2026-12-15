# 07 K8S 无状态 Service 部署说明
> 注（2026-12-15 仓库清理）：当前仓库仅保留运行所需代码及本目录下 5 份可行性验证文档；文中提及的其它一期 app、`10_官网源码`、`11_二期源码/deploy`（含 `deploy/k8s`）、`docs`、`scripts` 等目录已按交付要求移除，正文保留原始验证记录，实际路径以当前仓库为准。

> 项目：山西（太原）可信数据空间 · 二期 ｜ 用途：代码可行性验证 ｜ 版本 v1.0 ｜ 2026-12-13 ｜ 编制：AI研发（架构师）
> 清单文件：`deploy/k8s/*.yaml`（4 个文件 / 13 个对象）；镜像构建：`backend/kexinshujukongjian-admin/Dockerfile`（后端，RuoYi 原生）、`deploy/docker/frontend/Dockerfile` + `nginx.conf`（前端，本次新增）。已做 YAML 结构校验；集群侧 `kubectl apply --dry-run=server` 需在目标集群执行。

## 一、无状态性论证（为什么可以用 Deployment 而不是 StatefulSet）

| 状态类型 | 二期处理 | 证据 |
| --- | --- | --- |
| 登录会话 | Sa-Token 会话存 Redis（`Authorization:login:*`） | `kexinshujukongjian-common-satoken` + `spring.data.redis`；任意副本可校验 token |
| 验证码 | Redis `global:captcha_codes:{uuid}` | 登录流程跨副本可用 |
| 附件 / Logo / Banner | S3 对象存储（`sys_oss_config`） | `AttachmentService` 只存 `oss_id`，下载走 `/resource/oss/download/{ossId}` |
| 报告文件（PDF/DOCX） | `TS_REPORT_STORE=oss` 时落对象存储 | ConfigMap 固定 `oss`；`local` 模式仅限单机 dev |
| 业务编号序列 | 数据库 `ts_seq` 行锁自增 | 多副本并发安全 |
| 分布式锁 / 幂等 | lock4j（Redisson）/ `kexinshujukongjian-common-idempotent`（Redis） | — |
| 定时任务（经营日汇总 T+1、逾期扫描） | SnailJob 客户端注册到调度中心，或 `@Scheduled` + lock4j 防重复 | 多副本不会重复执行（锁） |
| 站内消息 SSE | 连接落在某个副本；消息经 Redis 发布订阅广播（`kexinshujukongjian-common-sse`） | 无需会话粘滞；Ingress/Nginx 关闭缓冲即可 |
| 本地写盘 | 仅日志 `/kexinshujukongjian/server/logs`、临时 `/kexinshujukongjian/server/temp` | 挂 `emptyDir`，日志建议 stdout + 采集 |
| 前端 | 纯静态 dist + Nginx 反代 | 完全无状态 |

结论：**后端与前端均为无状态服务**，使用 `Deployment + ClusterIP Service + HPA + PDB`；PostgreSQL / 金仓、Redis、对象存储为外部有状态依赖（集群外或独立 StatefulSet / 云服务），不在本清单范围。

## 二、对象清单

| 文件 | 对象 | 关键参数 |
| --- | --- | --- |
| `00-namespace-config.yaml` | `Namespace/trustspace` | — |
|  | `ConfigMap/trustspace-backend-config` | `SPRING_PROFILES_ACTIVE=prod`、`TS_DB_HOST/PORT/NAME`、`SPRING_DATA_REDIS_HOST/PORT`、`TS_REPORT_STORE=oss`、`TRUSTSPACE_PHASE1_MODE=local`、`JAVA_OPTS` |
|  | `Secret/trustspace-backend-secret` | `TS_DB_USER / TS_DB_PASSWORD / TS_REDIS_PASSWORD`（占位 `CHANGE_ME`，建议 SealedSecret / External Secrets） |
| `10-backend.yaml` | `Deployment/trustspace-backend` | 2 副本、RollingUpdate `maxUnavailable=0`、反亲和、`envFrom` ConfigMap+Secret、资源 req 0.5C/1.5G lim 2C/2.5G、startup/liveness/readiness 探针（`/actuator/health/{liveness,readiness}`）、`preStop sleep 10`、`emptyDir` 日志/临时目录 |
|  | `Service/trustspace-backend` | ClusterIP `8080 → http`；注释提供 `sessionAffinity: ClientIP` 备选 |
|  | `HorizontalPodAutoscaler/trustspace-backend` | 2–6 副本，CPU 70%，缩容稳定窗 300s |
|  | `PodDisruptionBudget/trustspace-backend` | `minAvailable: 1` |
| `20-frontend.yaml` | `Deployment/trustspace-frontend` | 2 副本、非 root（uid 101）、只读根文件系统、drop ALL caps、`/healthz` 探针、资源 req 50m/64Mi lim 500m/256Mi |
|  | `Service/trustspace-frontend` | ClusterIP `80 → 8080` |
|  | `HPA` / `PDB` | 2–4 副本 CPU 70% / `minAvailable: 1` |
| `30-ingress.yaml` | `Ingress/trustspace` | Nginx Ingress，TLS，`/` → 前端 Service；`proxy-buffering off` + 3600s 超时（SSE）；`server-snippet` 屏蔽 `/actuator` |
|  | `NetworkPolicy/trustspace-backend-ingress` | 后端 8080 只允许前端 Pod 访问（可选，需 CNI 支持） |

流量路径：`Ingress → Service/trustspace-frontend:80 → Pod Nginx:8080 →（/prod-api/** 去前缀）→ Service/trustspace-backend:8080 → Pod Undertow:8080`。前端容器内 `nginx.conf` 负责 SPA 回落、静态长缓存、`/prod-api` 反代、`/prod-api/resource/sse` 关缓冲直通、`/actuator` 403。

## 三、构建镜像

```bash
# 后端（RuoYi 原生 Dockerfile，JDK 17 Liberica）
cd backend && mvn -B -q -DskipTests package -pl kexinshujukongjian-admin -am
docker build -t registry.example.com/trustspace/backend:2.0.0 -f kexinshujukongjian-admin/Dockerfile kexinshujukongjian-admin
# 前端（多阶段：node:20-alpine 构建 → nginx-unprivileged 托管；构建上下文为仓库根）
cd .. && docker build -t registry.example.com/trustspace/frontend:2.0.0 -f deploy/docker/frontend/Dockerfile .
docker push registry.example.com/trustspace/backend:2.0.0 && docker push registry.example.com/trustspace/frontend:2.0.0
```

## 四、部署步骤

```bash
# 0. 前置：数据库已按 docs/07 §三 初始化（01–05 + modules，生产不跑 06）；Redis、对象存储可达；sys_oss_config 已切到生产 OSS
# 1. 替换占位：镜像地址（10/20）、域名与 TLS secret（30）、ConfigMap 中 DB/Redis 地址、Secret 密码
# 2. 应用
kubectl apply -f deploy/k8s/00-namespace-config.yaml
kubectl apply -f deploy/k8s/10-backend.yaml
kubectl apply -f deploy/k8s/20-frontend.yaml
kubectl apply -f deploy/k8s/30-ingress.yaml
# 3. 观察
kubectl -n trustspace rollout status deploy/trustspace-backend
kubectl -n trustspace rollout status deploy/trustspace-frontend
kubectl -n trustspace get pod,svc,hpa,ingress
# 4. 验证
curl -sk https://trustspace.example.com/healthz                      # ok
curl -sk https://trustspace.example.com/prod-api/auth/code | head -c 60   # {"code":200,...}
# 浏览器：/login（ts_admin）、/space/fin/home（匿名门户）
```

## 五、运维要点

| 项 | 说明 |
| --- | --- |
| 滚动更新零中断 | `maxUnavailable: 0` + readiness 探针 + `preStop sleep 10`（等 Endpoint 摘除）+ `terminationGracePeriodSeconds: 40`（Undertow 优雅停机） |
| 扩缩容 | HPA 按 CPU；后端建议同时观察 JVM 内存（`JAVA_OPTS -Xmx2g` 对应 limit 2.5G，留 metaspace / 直接内存） |
| 日志 | 后端 `logs/` 为 emptyDir，建议把 `logback` 输出切到 stdout 并由集群日志系统采集；前端 access_log 已指向 stdout |
| 配置变更 | 修改 ConfigMap/Secret 后 `kubectl rollout restart deploy/trustspace-backend` |
| 金仓 | `TS_DB_PORT=54321`，并在镜像中加入 kingbase8 驱动、`application-prod.yml` 切 `com.kingbase8.Driver`（文件内已留注释） |
| 一期切换 | `TRUSTSPACE_PHASE1_MODE=remote` + 一期接口地址（实现 `Remote*GatewayImpl` 后生效），滚动重启即可 |
| 安全 | Secret 勿明文入库（SealedSecret / External Secrets / Vault）；上线前更换接口加密 RSA 密钥对（前端 `.env.production` 与后端 yml 同步）；Ingress 与容器 Nginx 双层屏蔽 `/actuator`；NetworkPolicy 限制后端只被前端访问 |
| 探针路径 | `management.endpoints.web.exposure` 已含 `health`；若生产关闭 actuator，把探针改为 `GET /auth/code`（无鉴权，返回 200） |
| 多副本注意 | `TS_REPORT_STORE` 必须 `oss`；若用 SnailJob 服务端需单独部署 `snail-job-server` 并配置 `snail-job.server-address`（否则定时任务退化为各副本 `@Scheduled` + 锁） |

## 六、与非 K8S 部署的对应

`docs/07-部署说明.md` 描述的是「Nginx + jar + systemd」单机/双机方式；本清单是其容器化等价物：`backend/script/docker/nginx/conf/nginx.conf` 的 `upstream server { 8080; 8081 }` 对应 `Service/trustspace-backend` 的多 Endpoint，`/prod-api/` location 等价迁移到前端容器 `nginx.conf`。两种方式共用同一份 jar 与 dist。

## 七、2026-12-15 接入配置补充

后端 ConfigMap 需补充 Phase1 鉴权与 4A 代理配置（未设置时默认值见 `Phase1AuthProperties`）：
- `TS_PHASE1_AUTH_ENABLED=true`：开启二期 token → 一期 getInfo 校验；
- `TS_PHASE1_BASE_URL=http://172.16.21.2:13003`：一期认证后端地址；
- `TS_PHASE1_CLIENT_ID=e5cd7e4891bf95d1d19206ce24a7b32e`；
- `TS_PHASE1_CONNECT_TIMEOUT_MS=3000`、`TS_PHASE1_READ_TIMEOUT_MS=5000`。

前端独立构建时需注入：`VITE_APP_UNIFIED_LOGIN_URL`（4A authorize 地址，回调 20086）、`VITE_APP_CLIENT_ID`、`VITE_APP_BASE_API=/prod-api`。若将 A 类并入一期后台，一期 `DataTradePlatform` 构建还需保留 `VITE_APP_SX2_BASE_API=/sx2-api` 与代理目标（测试环境指向二期后端）。`10-backend.yaml` 中探针与多副本无状态论证不变；当前二期会话由 Redis 保存本地 Sa-Token，且每个请求经一期 getInfo 校验，依赖一期认证服务的高可用。
