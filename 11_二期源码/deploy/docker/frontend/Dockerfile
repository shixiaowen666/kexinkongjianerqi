# 标题：      deploy/docker/frontend/Dockerfile
# 功能：      二期前端镜像（多阶段）：pnpm 构建 SXDataTradeWebsite → nginx:alpine 非 root 托管
# 说明：      构建上下文 = 仓库根：docker build -f deploy/docker/frontend/Dockerfile -t trustspace-frontend:2.0 .
# 当前版本：   1.0   创建信息：AI研发（架构师） 2026-12-13
FROM node:20-alpine AS build
WORKDIR /src
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml turbo.json tsconfig.base.json ./
COPY apps/SXDataTradeWebsite/package.json apps/SXDataTradeWebsite/
COPY packages ./packages
RUN pnpm install --frozen-lockfile
COPY apps/SXDataTradeWebsite ./apps/SXDataTradeWebsite
ENV NODE_OPTIONS=--max-old-space-size=4096
RUN pnpm --filter sx-data-trade-website build

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY deploy/docker/frontend/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /src/apps/SXDataTradeWebsite/dist /usr/share/nginx/html
EXPOSE 8080
USER 101
