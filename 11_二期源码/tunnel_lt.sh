#!/usr/bin/env bash
# localtunnel 守护 —— 固定子域名 trustspace2026.loca.lt
export PATH="/tmp/node22/bin:$PATH"
PORT="${PORT:-8000}"
SUB="${LT_SUBDOMAIN:-trustspace2026}"
LOG=/tmp/lt_daemon.log
: > "$LOG"
while true; do
  echo "[$(date '+%H:%M:%S')] 启动子域名 $SUB" >> "$LOG"
  npx -y localtunnel --port "$PORT" --subdomain "$SUB" >> "$LOG" 2>&1 &
  PID=$!
  for i in $(seq 1 20); do
    sleep 2
    U=$(grep -oE "https://[a-z0-9-]+\.loca\.lt" "$LOG" | tail -1)
    [ -n "$U" ] && echo "$U" > /tmp/lt_url.txt && break
  done
  echo "[$(date '+%H:%M:%S')] 就绪 $(cat /tmp/lt_url.txt 2>/dev/null)" >> "$LOG"
  wait $PID
  echo "[$(date '+%H:%M:%S')] 断开，8 秒后重连" >> "$LOG"
  sleep 8
done
