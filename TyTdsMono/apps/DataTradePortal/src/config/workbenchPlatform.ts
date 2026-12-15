/**
 * 标题：      workbenchPlatform.ts
 * 功能：      工作台 / SSO / 管理员入口等平台跳转地址解析
 * 说明：
 *   1. 按当前环境拉取系统字典：dev / test / prod / prod-public
 *   2. 字典项约定：dictLabel=平台名称（如 data-trade），dictValue=跳转 URL
 *   3. 跳转地址仅依赖当前环境字典，不做内置 URL 兜底
 * 开发信息：   2026-09-04 对齐客户环境；2026-09-11 改为字典驱动
 * 修改记录：
 *   - 2026-09-11：跳转地址改为按 dev/test 字典读取，去除硬编码多环境表
 *   - 2026-09-11：新增字典名称 basic-support（基础支撑平台）
 *   - 2026-09-24：支持 prod / prod-public 字典与兜底地址（修改人：郭旭东）
 *   - 2026-09-24：移除内置 URL 兜底，仅依赖字典（修改人：郭旭东）
 */
import { getDicts } from '@/api/system/dict/data';
import { getPlatformDictType, type PlatformDictType } from './env';

/**
 * 字典中的平台名称（dictLabel）
 * - data-trade：数据交易平台
 * - data-trade-portal：数据交易门户
 * - data-delivery：数据交付平台
 * - registration：产权登记
 * - website：官网
 * - jd-operation：运营管理平台
 * - basic-support：基础支撑平台
 */
export type PlatformDictKey =
  | 'data-trade'
  | 'data-trade-portal'
  | 'data-delivery'
  | 'registration'
  | 'website'
  | 'jd-operation'
  | 'basic-support';

/** 工作台卡片 / 业务跳转使用的内部 key */
export type WorkbenchPlatformKey = 'data-trade' | 'operation' | 'connector' | PlatformDictKey;

/** 内部 key → 字典名称 */
const PLATFORM_DICT_KEY_MAP: Partial<Record<WorkbenchPlatformKey, PlatformDictKey>> = {
  'data-trade': 'data-trade',
  operation: 'jd-operation',
  'data-trade-portal': 'data-trade-portal',
  'data-delivery': 'data-delivery',
  registration: 'registration',
  website: 'website',
  'jd-operation': 'jd-operation',
  'basic-support': 'basic-support'
};

interface PlatformUrlCache {
  dictType: PlatformDictType;
  map: Record<string, string>;
}

let platformUrlCache: PlatformUrlCache | null = null;

/** 判断字符串是否像绝对 URL */
const isAbsoluteUrl = (value: string): boolean => {
  return /^https?:\/\//i.test(value);
};

/**
 * 将字典列表转为「平台名称 → URL」映射
 * 约定：dictLabel=名称，dictValue=地址；若写反则自动识别
 */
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

/**
 * 拉取当前环境平台地址字典（带内存缓存）
 */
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

/** 清除平台地址缓存（字典变更后可调用） */
export const clearPlatformUrlCache = () => {
  platformUrlCache = null;
};

/**
 * 解析工作台 / 业务跳转地址
 * @param key 内部平台标识（operation 会映射为 jd-operation）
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
