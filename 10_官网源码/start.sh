#!/bin/bash
# 一键启动本地环境：假后端(8080) + 前端 dev(5177)
# 用法： ./start.sh          启动
#        ./stop.sh           停止（见 stop.sh）
set -e
cd "$(dirname "$0")"

NODE_BIN="${NODE_BIN:-/tmp/node22/bin}"
if [ -x "$NODE_BIN/node" ]; then
  export PATH="$NODE_BIN:/Users/shixiaowen/.dsh/workbench/bin/desktop:$PATH"
else
  export PATH="/Users/shixiaowen/.dsh/workbench/bin/desktop:$PATH"
fi

echo "node: $(node -v)"

# 1) 假后端
if curl -s -o /dev/null --max-time 1 http://127.0.0.1:8080/actuator/health; then
  echo "· 假后端已在运行 8080"
else
  echo "· 启动假后端 8080 …"
  nohup python3 mock_portal.py > /tmp/mock_portal.log 2>&1 &
  sleep 2
fi

# 2) 前端
if curl -s -o /dev/null --max-time 1 http://127.0.0.1:5177/; then
  echo "· 前端已在运行 5177"
else
  echo "· 启动前端 5177 …"
  nohup pnpm dev > /tmp/portal_dev.log 2>&1 &
  sleep 8
fi

echo
echo "=========================================="
echo " 官网首页     http://127.0.0.1:5177/"
echo " 金融子空间   http://127.0.0.1:5177/space/fin/home"
echo " 交易大厅     http://127.0.0.1:5177/space/fin/trade"
echo " 需求大厅     http://127.0.0.1:5177/space/fin/demand"
echo " 数商大厅     http://127.0.0.1:5177/space/fin/merchant"
echo " 空间介绍     http://127.0.0.1:5177/space/fin/about"
echo " 另一个空间   把 /space/fin/ 换成 /space/cul/ (文旅) 等"
echo "=========================================="
