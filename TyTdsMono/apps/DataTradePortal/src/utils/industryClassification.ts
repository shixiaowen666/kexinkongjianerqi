import { getNationalStandardIndustryTree } from '@/api/portal/tradingfloor';
import type { IndustryCategoryItem } from '@/api/portal/tradingfloor/types';

export interface IndustryOption {
  label: string;
  value: string | number;
}

/**
 * 获取国标行业分类树
 */
export async function getIndustryClassification(): Promise<IndustryCategoryItem[]> {
  try {
    const res = await getNationalStandardIndustryTree();
    return res.rows ?? [];
  } catch {
    return [];
  }
}

/**
 * 将行业分类树拍平为选项列表
 */
export function flattenIndustryOptions(nodes: IndustryCategoryItem[] = []): IndustryOption[] {
  return nodes.map((item) => ({
    label: item.name,
    value: item.code
  }));
}

/**
 * 获取行业分类选项（label / value）
 */
export async function getIndustryClassificationOptions(): Promise<IndustryOption[]> {
  const tree = await getIndustryClassification();
  return flattenIndustryOptions(tree);
}
