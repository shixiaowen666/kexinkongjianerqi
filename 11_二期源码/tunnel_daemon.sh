#!/usr/bin/env bash
# Serveo 隧道守护：断线自动重连，地址写入 /tmp/tunnel_url.txt
# 已注册 SSH key 后自动使用固定子域名 TRUSTSPACE_SUBDOMAIN
PORT="${PORT:-5177}"
SUB="${TRUSTSPACE_SUBDOMAIN:-}"
URLFILE=/tmp/tunnel_url.txt
LOG=/tmp/tunnel_daemon.log

: > "$LOG"
echo "[$(date '+%H:%M:%S')] 守护启动 port=$PORT sub=${SUB:-匿名}" >> "$LOG"

while true; do
  if [ -n "$SUB" ]; then FORWARD="$SUB:80:localhost:$PORT"; else FORWARD="80:localhost:$PORT"; fi
  ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
      -o ServerAliveInterval=20 -o ExitOnForwardFailure=yes \
      -R "$FORWARD" serveo.net >> "$LOG" 2>&1 &
  SSHPID=$!

  # 等地址出现
  for i in $(seq 1 30); do
    sleep 2
    U=$(grep -oE "https://[a-zA-Z0-9.-]+\.(serveousercontent\.com|serveo\.net)" "$LOG" | tail -1)
    # 过滤掉 console 域名
    U=$(echo "$U" | grep -v console.serveo.net)
    if [ -n "$U" ]; then echo "$U" > "$URLFILE"; break; fi
  done

  echo "[$(date '+%H:%M:%S')] 隧道就绪: $(cat "$URLFILE" 2>/dev/null)" >> "$LOG"
  wait $SSHPID
  echo "[$(date '+%H:%M:%S')] 隧道断开，3 秒后重连" >> "$LOG"
  sleep 3
done
