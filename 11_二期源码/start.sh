#!/bin/bash
# 二期完整环境一键启动：PostgreSQL + Redis + 后端8080 + 前端5177
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
PGBIN="/Users/shixiaowen/Library/Python/3.9/lib/python/site-packages/pgserver/pginstall/bin"
PGDATA="$ROOT/../08_部署/local_env/pgdata"
export JAVA_HOME="/tmp/jdk17/jdk-17.0.2.jdk/Contents/Home"
export PATH="/tmp/redis-src/src:/tmp/node22/bin:$JAVA_HOME/bin:/tmp/maven/bin:$PGBIN:$PATH"

echo "== 1/4 PostgreSQL =="
if "$PGBIN/pg_ctl" -D "$PGDATA" status >/dev/null 2>&1; then
  echo "  · 已在运行"
else
  "$PGBIN/pg_ctl" -D "$PGDATA" -l /tmp/pg.log -o "-h 127.0.0.1 -k $PGDATA" start >/dev/null
  sleep 3
  echo "  · 已启动"
fi

echo "== 2/4 Redis =="
if /tmp/redis-src/src/redis-cli -a CHANGE_ME_PASSWORD ping >/dev/null 2>&1; then
  echo "  · 已在运行"
else
  /tmp/redis-src/src/redis-server --port 6379 --requirepass CHANGE_ME_PASSWORD --daemonize yes --dir /tmp --save ""
  sleep 1
  echo "  · 已启动"
fi

echo "== 3/4 后端 :8080 =="
if curl -s -o /dev/null --max-time 2 http://127.0.0.1:8080/auth/code; then
  echo "  · 已在运行"
else
  cd "$ROOT/backend"
  export TS_DB_HOST=127.0.0.1 TS_DB_PORT=5432 TS_DB_NAME=trustspace TS_DB_USER=trustspace TS_DB_PASSWORD=CHANGE_ME_PASSWORD
  export TS_REDIS_HOST=127.0.0.1 TS_REDIS_PORT=6379 TS_REDIS_PASSWORD=CHANGE_ME_PASSWORD
  export TS_REPORT_STORE=local
  mkdir -p logs
  nohup "$JAVA_HOME/bin/java" -Xms1g -Xmx2g -jar kexinshujukongjian-admin/target/kexinshujukongjian-admin.jar \
    --spring.profiles.active=dev --captcha.enable=false > logs/boot.log 2>&1 &
  echo "  · 启动中（约 10 秒）…"
  for i in $(seq 1 30); do
    sleep 2
    curl -s -o /dev/null --max-time 2 http://127.0.0.1:8080/auth/code && break
  done
  echo "  · 就绪"
fi

echo "== 4/4 前端 :5177 =="
if curl -s -o /dev/null --max-time 2 http://127.0.0.1:5177/; then
  echo "  · 已在运行"
else
  cd "$ROOT"
  nohup pnpm dev:website > /tmp/ts_front.log 2>&1 &
  sleep 12
  echo "  · 就绪"
fi

cat <<'TIP'

============================================================
 首页            http://127.0.0.1:5177/
 登录            http://127.0.0.1:5177/login
 行业空间工作台  http://127.0.0.1:5177/space-admin/workbench
 生态管理端      http://127.0.0.1:5177/eco-admin/workbench
 子空间门户      http://127.0.0.1:5177/space/fin/home
                 fin / cul / med / ind / geo / met / log
 接口文档        http://127.0.0.1:8080/swagger-ui/index.html

 账号（密码 admin123）：
   ts_admin   平台管理员
   ts_operator 运营
   ts_leader  部门负责人
   ts_manager1~4 客户经理
   ts_seller / ts_provider / ts_portal
   admin / admin123  RuoYi 超管
============================================================
TIP
