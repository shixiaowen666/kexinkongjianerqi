#!/bin/bash
# 停止本地环境
pkill -f "mock_portal.py" 2>/dev/null && echo "· 已停假后端" || echo "· 假后端未运行"
pkill -f "vite serve" 2>/dev/null && echo "· 已停前端" || echo "· 前端未运行"
sleep 1
for port in 8080 5177; do
  pid=$(lsof -ti:$port 2>/dev/null | head -1)
  [ -n "$pid" ] && kill -9 "$pid" 2>/dev/null && echo "· 释放端口 $port"
done
echo "完成"
