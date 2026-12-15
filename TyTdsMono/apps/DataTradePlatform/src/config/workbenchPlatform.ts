/**
 * 标题：         workbenchPlatform.ts
 * 功能：         工作台弹窗各平台跳转地址（字典驱动）
 * 说明：
 *   1. 按当前环境拉取系统字典：dev / test / prod / prod-public
 *   2. 字典项约定：dictLabel=平台名称，dictValue=跳转 URL
 *   3. 内部 key 映射：portal→data-trade-portal，operation→jd-operation，
 *      rights-register→registration，payment→data-delivery，website→website
 *   4. 连接器跳转不在本文件处理
 *   5. 跳转地址仅依赖当前环境字典，不做内置 URL 兜底
 * 当前版本：     1.4
 * 创建信息：     Created by 郭旭东 2026-09-02
 * 修改记录：
 *   - 2026-09-11：改为按 dev/test 字典读取地址，对齐门户
 *   - 2026-09-11：补充字典名称 basic-support
 *   - 2026-09-15：支持 website（官网）字典项，供顶栏「官网」跳转
 *   - 2026-09-24：支持 prod / prod-public 字典与兜底地址（修改人：郭旭东）
 *   - 2026-09-24：移除内置 URL 兜底，仅依赖字典（修改人：郭旭东）
 */
import { getDicts } from '@/api/system/dict/data';
import { getPlatformDictType, type PlatformDictType } from './env';

/** 字典中的平台名称 */
export type PlatformDictKey =
  | 'data-trade'
  | 'data-trade-portal'
  | 'data-delivery'
  | 'registration'
  | 'website'
  | 'jd-operation'
  | 'basic-support';

/**
 * 工作台 / 顶栏跳转平台标识
 * - portal：数据交易门户
 * - operation：运营管理平台
 * - connector：连接器
 * - rights-register：产权登记平台
 * - payment：数据交付平台
 * - website：官网
 */
export type WorkbenchPlatformKey = 'portal' | 'operation' | 'connector' | 'rights-register' | 'payment' | 'website';

/** 内部 key → 字典名称 */
const PLATFORM_DICT_KEY_MAP: Partial<Record<WorkbenchPlatformKey, PlatformDictKey>> = {
  portal: 'data-trade-portal',
  operation: 'jd-operation',
  'rights-register': 'registration',
  payment: 'data-delivery',
  website: 'website'
};

interface PlatformUrlCache {
  dictType: PlatformDictType;
  map: Record<string, string>;
}

let platformUrlCache: PlatformUrlCache | null = null;

const isAbsoluteUrl = (value: string): boolean => {
  return /^https?:\/\//i.test(value);
};

/** 将字典列表转为「平台名称 → URL」映射 */
const buildUrlMapFromDict = (list: { dictLabel?: string; dictValue?: string; remark?: string }[]): Record<string, string> => {
  const map: Record<string, string> = {};

  list.forEach((item) => {
    const label = String(item.dictLabel || '').trim();
    const value = String(item.dictValue || '').trim();
    const remark = String(item.remark || '').trim();

    if (label && value && isAbsoluteUrl(value)) {
      map[label] = value;
      return;
    }
    if (label && value && isAbsoluteUrl(label)) {
      map[value] = label;
      return;
    }
    if (label && remark && isAbsoluteUrl(remark)) {
      map[label] = remark;
      return;
    }
    if (value && remark && isAbsoluteUrl(remark)) {
      map[value] = remark;
    }
  });

  return map;
};

/** 拉取当前环境平台地址字典（带内存缓存） */
export const loadPlatformUrlMap = async (): Promise<Record<string, string>> => {
  const dictType = getPlatformDictType();
  if (platformUrlCache?.dictType === dictType) {
    return platformUrlCache.map;
  }

  try {
    const res = await getDicts(dictType);
    const map = buildUrlMapFromDict(res?.data || []);
    platformUrlCache = { dictType, map };
    return map;
  } catch (error) {
    console.error(`加载平台地址字典「${dictType}」失败:`, error);
    platformUrlCache = { dictType, map: {} };
    return platformUrlCache.map;
  }
};

/** 清除平台地址缓存 */
export const clearPlatformUrlCache = () => {
  platformUrlCache = null;
};

/**
 * 根据平台标识解析可跳转 URL
 * @param key 平台标识
 */
export async function getWorkbenchPlatformUrl(key: WorkbenchPlatformKey): Promise<string | undefined> {
  if (key === 'connector') {
    return undefined;
  }

  const dictKey = PLATFORM_DICT_KEY_MAP[key];
  if (!dictKey) {
    return undefined;
  }

  const map = await loadPlatformUrlMap();
  return map[dictKey];
}
