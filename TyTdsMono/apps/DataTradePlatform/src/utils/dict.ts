/**
 * 标题：      dict.ts
 * 功能：      字典数据加载与展示转换
 * 说明：      useDict / getDictLabel / getDictLabelByValue
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-09-15
 * 修改内容：      空值默认展示由“-”改为“无”
 */
import { getDicts } from '@/api/system/dict/data';
import { useDictStore } from '@/store/modules/dict';

export interface DictDisplayOption {
  label: string;
  value: string | number;
  elTagType?: string;
  elTagClass?: string;
}
/**
 * 获取字典数据
 */
export const useDict = (...args: string[]): { [key: string]: DictDataOption[] } => {
  const res = ref<{
    [key: string]: DictDataOption[];
  }>({});

  args.forEach(async (dictType) => {
    res.value[dictType] = [];
    const dicts = useDictStore().getDict(dictType);
    if (dicts) {
      res.value[dictType] = dicts;
    } else {
      await getDicts(dictType).then((resp) => {
        res.value[dictType] = resp.data.map(
          (p): DictDataOption => ({ label: p.dictLabel, value: p.dictValue, elTagType: p.listClass, elTagClass: p.cssClass })
        );
        useDictStore().setDict(dictType, res.value[dictType]);
      });
    }
  });
  return res.value;
};

/** 根据字典 value 获取 label */
export const getDictLabel = (value: string | number | undefined | null, options: { value: string; label: string }[] = []) => {
  if (value == null || value === '') return '无';
  if (!options?.length) return String(value);
  return options.find((item) => String(item?.value) === String(value))?.label ?? String(value);
};

/**
 * 用返回值匹配字典 value，命中后显示对应 label
 */
export const getDictLabelByValue = (options: DictDisplayOption[] = [], value?: string | number | null, fallback = '无') => {
  if (value === undefined || value === null || value === '') return fallback;
  const matched = options.find((item) => String(item.value) === String(value));
  return matched?.label ?? String(value);
};
