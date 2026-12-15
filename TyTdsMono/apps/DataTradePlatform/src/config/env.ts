/**
 * 标题：         env.ts
 * 功能：         运行环境判断与平台地址字典类型
 * 说明：
 *   按 hostname + 端口区分四套环境，供工作台跳转拉对应字典：
 *   - 公网生产：111.53.213.131（30083–30089）→ prod-public
 *   - 内网生产：172.16.21.2 且端口 300xx → prod
 *   - 客户测试：172.16.21.2 且端口 200xx → test
 *   - 其余（本机等）→ dev
 * 当前版本：     2.0
 * 创建信息：     Created by 郭旭东 2026-09-02
 * 修改记录：
 *   - 2026-09-11：对齐门户，增加客户测试环境与 getPlatformDictType
 *   - 2026-09-24：改为 hostname+端口四档（dev/test/prod/prod-public）（修改人：郭旭东）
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

/** 是否为客户侧已部署环境（测试 / 生产内网 / 生产公网） */
export function isCustomerEnv(): boolean {
  const dictType = getPlatformDictType();
  return dictType === 'test' || dictType === 'prod' || dictType === 'prod-public';
}

/**
 * 是否为客户生产类环境（内网生产或公网生产）
 * @deprecated 新逻辑请优先使用 getPlatformDictType
 */
export function isProductionEnv(): boolean {
  const dictType = getPlatformDictType();
  return dictType === 'prod' || dictType === 'prod-public';
}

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
    // 生产内网：30083–30089（含历史运营管理 30080 预留）
    if (port >= 30080 && port <= 30089) {
      return 'prod';
    }
    // 客户测试：20083–20089（含运营管理 20080）
    if (port >= 20080 && port <= 20089) {
      return 'test';
    }
    // 同 IP 未知端口：兼容旧逻辑按测试处理
    return 'test';
  }

  return 'dev';
}
