import { getSx2aDicts } from '@sx2a/api/system/dict';

export interface Sx2aDictOption {
  label: string;
  value: string;
  elTagType?: string;
  elTagClass?: string;
}

const dictCache = new Map<string, Sx2aDictOption[]>();

/**
 * A 类专用字典读取：与一期 proxy.useDict 隔离，走二期后端、独立缓存。
 * 用法：const { ts_xxx } = toRefs<any>(sx2aUseDict('ts_xxx'));
 */
export const useDict = (...args: string[]): { [key: string]: Sx2aDictOption[] } => {
  const res = ref<{ [key: string]: Sx2aDictOption[] }>({});
  args.forEach(async (dictType) => {
    const cached = dictCache.get(dictType);
    if (cached) {
      res.value[dictType] = cached;
      return;
    }
    res.value[dictType] = [];
    try {
      const resp = await getSx2aDicts(dictType);
      const list = (resp.data || []).map((p: any): Sx2aDictOption => ({
        label: p.dictLabel,
        value: p.dictValue,
        elTagType: p.listClass,
        elTagClass: p.cssClass
      }));
      dictCache.set(dictType, list);
      res.value[dictType] = list;
    } catch {
      /* 字典接口失败时保持空数组，页面降级显示原始值 */
    }
  });
  return res.value;
};
