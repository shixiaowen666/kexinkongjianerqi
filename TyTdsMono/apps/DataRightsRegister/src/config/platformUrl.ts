/**
 * 标题：         platformUrl.ts
 * 功能：         产权登记顶栏跳转地址（按环境字典读取）
 * 说明：
 *   字典类型为 dev / test / prod / prod-public
 *   官网取 website。工作台与产权登记门户是同一项目，站内切换，不走字典
 * 当前版本：     1.0
 * 创建信息：     Created by 杨一良 on 2026-10-13
 * 修改记录：
 *   - 2026-10-13：官网改为字典跳转
 */
import { ElMessage } from 'element-plus';
import { getDicts } from '@/api/system/dict/data';
import { getPlatformDictType, type PlatformDictType } from './env';

/** 顶栏外链对应的字典项名称。官网为 website */
export type PlatformJumpKey = 'website';

interface PlatformUrlCache {
  dictType: PlatformDictType;
  map: Record<string, string>;
}

let platformUrlCache: PlatformUrlCache | null = null;

/** 判断字符串是否为绝对地址 */
const isAbsoluteUrl = (value: string): boolean => /^https?:\/\//i.test(value);

/**
 * 将字典列表转为「名称 → 地址」
 * 约定 dictLabel 为名称、dictValue 为地址；写反或放在 remark 时也能识别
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

/** 拉取当前环境的平台地址字典，同一环境只请求一次 */
const loadPlatformUrlMap = async (): Promise<Record<string, string>> => {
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

/**
 * 按字典项名称取跳转地址
 * @param key website 官网
 */
export const getPlatformJumpUrl = async (key: PlatformJumpKey): Promise<string | undefined> => {
  const map = await loadPlatformUrlMap();
  return map[key];
};

/** 打开字典中的平台地址；未配置时提示，不使用环境变量兜底 */
export const openPlatformJump = async (key: PlatformJumpKey): Promise<void> => {
  const url = await getPlatformJumpUrl(key);
  if (!url) {
    ElMessage.warning('该平台暂未配置跳转地址');
    return;
  }
  window.open(url, '_blank');
};
