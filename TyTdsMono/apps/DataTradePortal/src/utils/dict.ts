/**
 * 标题：      dict.ts
 * 功能：      字典工具：按类型拉取并缓存字典项，按 value 取 label
 * 说明：      useDict 优先读字典 Store，未命中再请求 GET /system/dict/data/type/{dictType}；
 *            LISTING_PRICING_UNIT 为 listing_pricing_unit 的本地常量（8 项，value 对应 dictValue）
 * 当前版本：  1.1
 * 创建人：    黄斌斌
 * 创建信息：  Created by 黄斌斌 on 2026-07-31
 * 修改记录：
 * 修改人：    沈鑫
 *   -  2026-12-15：新增计量单位本地常量 LISTING_PRICING_UNIT（替代 listing_pricing_unit 字典请求），补齐文件头信息块
 */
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
 * 计量单位本地常量（原 listing_pricing_unit 字典，共 8 项）
 * value → label：1 元/MB；2 元/GB；3 按条数；4 元/天；5 元/月；6 元/年；7 元/条；8 元/次
 * 说明：替代 useDict('listing_pricing_unit')，避免远程字典请求失败时单位显示为空
 */
export const LISTING_PRICING_UNIT: DictDataOption[] = [
  { label: '元/MB', value: '1', elTagType: 'primary' },
  { label: '元/GB', value: '2', elTagType: 'primary' },
  { label: '按条数', value: '3', elTagType: 'primary' },
  { label: '元/天', value: '4', elTagType: 'primary' },
  { label: '元/月', value: '5', elTagType: 'primary' },
  { label: '元/年', value: '6', elTagType: 'primary' },
  { label: '元/条', value: '7', elTagType: 'primary' },
  { label: '元/次', value: '8', elTagType: 'primary' }
];
