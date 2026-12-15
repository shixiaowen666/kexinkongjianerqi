/**
 * 标题：         env.ts
 * 功能：         按当前访问地址判断运行环境，映射平台跳转字典类型
 * 说明：
 *   公网生产 111.53.213.131 → prod-public
 *   内网生产 172.16.21.2 且端口 300xx → prod
 *   客户测试 172.16.21.2 且端口 200xx → test
 *   其余（本机等）→ dev
 * 当前版本：     1.0
 * 创建信息：     Created by 杨一良 on 2026-10-13
 * 修改记录：
 *   - 2026-10-13：对齐交易平台，按 hostname + 端口区分四套字典
 */

/** 客户内网主机（测试 200xx / 生产 300xx 共用） */
const CUSTOMER_INTRANET_HOST = '172.16.21.2';
/** 客户生产公网主机 */
const CUSTOMER_PUBLIC_HOST = '111.53.213.131';

/** 平台跳转地址字典类型（与后端字典 dictType 对齐） */
export type PlatformDictType = 'dev' | 'test' | 'prod' | 'prod-public';

/** 读取当前页面端口号（无显式端口时按协议默认） */
const getLocationPort = (): number => {
  const raw = window.location.port;
  if (raw) {
    const port = Number(raw);
    return Number.isFinite(port) ? port : 0;
  }
  return window.location.protocol === 'https:' ? 443 : 80;
};

/**
 * 当前环境对应的平台地址字典类型
 * - prod-public：客户生产公网
 * - prod：客户生产内网
 * - test：客户测试
 * - dev：开发环境
 */
export function getPlatformDictType(): PlatformDictType {
  const host = window.location.hostname;
  const port = getLocationPort();

  if (host === CUSTOMER_PUBLIC_HOST) {
    return 'prod-public';
  }

  if (host === CUSTOMER_INTRANET_HOST) {
    if (port >= 30080 && port <= 30089) {
      return 'prod';
    }
    if (port >= 20080 && port <= 20089) {
      return 'test';
    }
    return 'test';
  }

  return 'dev';
}
