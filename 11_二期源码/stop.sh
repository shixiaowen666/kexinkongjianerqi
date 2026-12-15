#!/bin/bash
# 停止二期全部服务
PGBIN="/Users/shixiaowen/Library/Python/3.9/lib/python/site-packages/pgserver/pginstall/bin"
PGDATA="$(cd "$(dirname "$0")/../08_部署/local_env" && pwd)/pgdata"

pkill -f "ruoyi-admin.jar" 2>/dev/null && echo "· 后端已停" || echo "· 后端未运行"
pkill -f "vite serve" 2>/dev/null && echo "· 前端已停" || echo "· 前端未运行"
/tmp/redis-src/src/redis-cli -a CHANGE_ME_PASSWORD shutdown nosave 2>/dev/null && echo "· Redis 已停" || echo "· Redis 未运行"
"$PGBIN/pg_ctl" -D "$PGDATA" -m fast stop 2>/dev/null | tail -1 || echo "· PG 未运行"
sleep 1
for port in 8080 5177 6379 5432; do
  pid=$(lsof -ti:$port 2>/dev/null | head -1)
  [ -n "$pid" ] && kill -9 "$pid" 2>/dev/null && echo "· 释放 $port"
done
echo "完成"
