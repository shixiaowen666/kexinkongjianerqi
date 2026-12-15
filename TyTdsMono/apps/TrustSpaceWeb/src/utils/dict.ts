import { getDicts } from '@/api/system/dict/data';
import { useDictStore } from '@/store/modules/dict';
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
 * 从请求体中剥离分页字段（分页走 URL query）
 */
export const omitPageParams = (data?: Record<string, any>) => {
  if (!data) return data;
  const rest = { ...data };
  delete rest.pageNum;
  delete rest.pageSize;
  return rest;
};
