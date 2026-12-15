#!/usr/bin/env node
/**
 * 本地 4A 登录回跳代理（仅本地联调使用）
 *
 * 4A 只允许回跳到白名单地址，本代理让使用该代理的浏览器：
 *  - 访问 172.16.21.2:31010（4A 统一认证）等其余地址 → 原样转发
 *  - 访问 172.16.21.2:20086（门户 redirect_uri）→ 转发到本地门户 Vite（127.0.0.1:5177）
 *  - 访问 172.16.21.2:20084（一期后台 redirect_uri）→ 转发到本地一期后台 Vite（127.0.0.1:5174）
 *
 * 使用方法：
 *   1. 启动本地前端：npm run dev（5177）与二期后端（8080）
 *   2. 启动代理：npm run proxy:uam（默认监听 127.0.0.1:8899）
 *   3. 用独立代理启动 Chrome：
 *      open -na "Google Chrome" --args --user-data-dir=/tmp/chrome-uam-test --proxy-server="http://127.0.0.1:8899"
 *      然后访问 http://127.0.0.1:5177/space/fin/home 并点击登录
 */
import http from 'node:http';
import net from 'node:net';

const LISTEN_HOST = process.env.LOCAL_UAM_PROXY_HOST || '127.0.0.1';
const LISTEN_PORT = Number(process.env.LOCAL_UAM_PROXY_PORT || 8899);

const REMOTE_HOST = '172.16.21.2';
// 4A 白名单回跳端口 -> 本地 Vite 端口
const LOCAL_UI_MAP = {
  20086: { host: '127.0.0.1', port: 5177 },
  20084: { host: '127.0.0.1', port: 5174 }
};

const resolveLocalUi = (host, port) => {
  if (host === REMOTE_HOST) return LOCAL_UI_MAP[Number(port)];
  return undefined;
};

const resolveTarget = (host, port) => {
  const localUi = resolveLocalUi(host, port);
  if (localUi) return localUi;
  return { host, port: Number(port) };
};

const server = http.createServer((req, res) => {
  let targetUrl;
  try {
    targetUrl = new URL(req.url);
  } catch {
    targetUrl = new URL(`http://${req.headers.host || 'localhost'}${req.url}`);
  }
  // 浏览器访问 4A 白名单回跳地址（JS 页面跳转，不经过 302 Location）时，
  // 直接 302 回本地 Vite，保持 origin 为 127.0.0.1:5177，sessionStorage 中的回跳页面不会丢失。
  const localUi = resolveLocalUi(targetUrl.hostname, targetUrl.port || 80);
  if (localUi) {
    res.writeHead(302, {
      Location: `http://${localUi.host}:${localUi.port}${targetUrl.pathname}${targetUrl.search}`
    });
    res.end();
    return;
  }
  const target = resolveTarget(targetUrl.hostname, targetUrl.port || 80);
  const headers = { ...req.headers };
  delete headers['proxy-connection'];
  if (resolveLocalUi(targetUrl.hostname, targetUrl.port || 80)) {
    headers.host = `${target.host}:${target.port}`;
  } else {
    headers.host = targetUrl.host;
  }

  const proxyReq = http.request(
    {
      host: target.host,
      port: target.port,
      method: req.method,
      path: `${targetUrl.pathname}${targetUrl.search}`,
      headers
    },
    (proxyRes) => {
      // 4A 登录成功后 302 到白名单地址 172.16.21.2:20086，改写到本地 Vite，保持本地 origin 不变
      const location = proxyRes.headers.location;
      if (typeof location === 'string') {
        try {
          const loc = new URL(location, targetUrl);
          const locLocalUi = resolveLocalUi(loc.hostname, loc.port);
          if (locLocalUi) {
            loc.hostname = locLocalUi.host;
            loc.port = String(locLocalUi.port);
            proxyRes.headers.location = loc.toString();
          }
        } catch {
          /* ignore invalid Location */
        }
      }
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );
  proxyReq.on('error', (err) => {
    console.error(`[proxy] ${req.method} ${req.url} -> ${target.host}:${target.port} 失败: ${err.message}`);
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`proxy error: ${err.message}`);
  });
  req.pipe(proxyReq);
});

// HTTPS CONNECT：直接隧道转发（4A 回跳地址均为 http，不走这里）
server.on('connect', (req, clientSocket, head) => {
  const [host, port] = (req.url || '').split(':');
  const target = resolveTarget(host, port || 443);
  const upstream = net.connect(target.port, target.host, () => {
    clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head && head.length) upstream.write(head);
    upstream.pipe(clientSocket);
    clientSocket.pipe(upstream);
  });
  upstream.on('error', () => clientSocket.destroy());
  clientSocket.on('error', () => upstream.destroy());
});

server.listen(LISTEN_PORT, LISTEN_HOST, () => {
  console.log(`[uam-proxy] listening http://${LISTEN_HOST}:${LISTEN_PORT}`);
  for (const [port, ui] of Object.entries(LOCAL_UI_MAP)) {
    console.log(`[uam-proxy] http://${REMOTE_HOST}:${port} -> http://${ui.host}:${ui.port}`);
  }
});
