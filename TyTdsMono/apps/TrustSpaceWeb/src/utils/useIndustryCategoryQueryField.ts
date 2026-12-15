/*
 * 标题：      useIndustryCategoryQueryField.ts
 * 功能：      行业分类级联查询字段与详情回显 composable
 * 说明：      供 PageQueryForm / 审批详情等复用，带模块级缓存
 * 开发信息：   Created by 郭旭东 2026-07-13
 */
import { computed, onMounted, ref, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryVO } from '@/api/industryCategory/types';
import type { IndustryCategoryCascaderOption } from '@/types/industryCategory';
import {
  extractIndustryCategoryRows,
  resolveIndustryCategoryDisplayLabel,
  resolveIndustryCategoryQueryValue,
  transformIndustryCategoryCascaderOptions
} from '@/utils/industryCategory';
import type { PageQueryFieldConfig } from '@trustspace/components';

/** 模块级缓存：列表页加载后，详情/审批页可复用，避免重复请求 */
let sharedCategoryRows: IndustryCategoryVO[] = [];
let sharedLoadPromise: Promise<IndustryCategoryVO[]> | null = null;

const setSharedCategoryRows = (rows: IndustryCategoryVO[]) => {
  sharedCategoryRows = rows;
};

const getSharedCategoryRows = () => sharedCategoryRows;

/** 确保有行业分类数据：优先用已有缓存，否则请求并写入缓存 */
export const ensureIndustryCategoryRows = async (preferRows?: IndustryCategoryVO[]): Promise<IndustryCategoryVO[]> => {
  if (preferRows?.length) {
    setSharedCategoryRows(preferRows);
    return preferRows;
  }
  if (sharedCategoryRows.length) {
    return sharedCategoryRows;
  }
  if (sharedLoadPromise) {
    return sharedLoadPromise;
  }

  sharedLoadPromise = listIndustryCategory()
    .then((res) => {
      const rows = extractIndustryCategoryRows(res);
      setSharedCategoryRows(rows);
      return rows;
    })
    .catch((error) => {
      console.error('行业分类加载失败：', error);
      setSharedCategoryRows([]);
      return [] as IndustryCategoryVO[];
    })
    .finally(() => {
      sharedLoadPromise = null;
    });

  return sharedLoadPromise;
};

export type IndustryCategoryQueryFieldOptions = Partial<
  Pick<PageQueryFieldConfig, 'label' | 'row' | 'span' | 'placeholder'>
> & {
  /**
   * 级联最多展示层数
   * - 不传 / <=0：展示全部层级
   * - 例如 2：仅展示两级
   */
  maxLevel?: number;
};

/** 行业分类查询字段：供 PageQueryForm type=cascader 使用 */
export function useIndustryCategoryQueryField(
  prop = 'industryPath',
  fieldOptions: IndustryCategoryQueryFieldOptions = {}
) {
  const { maxLevel, ...restFieldOptions } = fieldOptions;
  const loading = ref(false);
  const categoryRows = ref<IndustryCategoryVO[]>(getSharedCategoryRows());
  const cascaderOptions = ref<IndustryCategoryCascaderOption[]>(
    transformIndustryCategoryCascaderOptions(categoryRows.value, maxLevel)
  );

  const loadOptions = async () => {
    loading.value = true;
    try {
      const rows = await ensureIndustryCategoryRows(categoryRows.value.length ? categoryRows.value : undefined);
      categoryRows.value = rows;
      cascaderOptions.value = transformIndustryCategoryCascaderOptions(rows, maxLevel);
    } finally {
      loading.value = false;
    }
  };

  const queryField = computed<PageQueryFieldConfig>(() => ({
    prop,
    label: '行业分类',
    type: 'cascader',
    placeholder: '请选择行业分类',
    row: 1,
    cascaderOptions: cascaderOptions.value,
    componentProps: {
      props: { expandTrigger: 'hover' as const, emitPath: true },
      filterable: true
    },
    ...restFieldOptions
  }));

  const getQueryValue = (path?: string[] | null) => {
    const value = resolveIndustryCategoryQueryValue(categoryRows.value, path);
    return value || undefined;
  };

  const getDisplayValue = (value?: unknown) => {
    return resolveIndustryCategoryDisplayLabel(categoryRows.value, value);
  };

  onMounted(loadOptions);

  return {
    loading,
    categoryRows,
    cascaderOptions,
    queryField,
    loadOptions,
    getQueryValue,
    getDisplayValue
  };
}

/**
 * 仅用于详情/审批页行业分类回显：优先使用外部传入的 rows，其次用共享缓存，不再强制重复请求
 */
export function useIndustryCategoryDisplay(externalRows?: MaybeRefOrGetter<IndustryCategoryVO[] | undefined>) {
  const categoryRows = ref<IndustryCategoryVO[]>(
    toValue(externalRows)?.length ? [...(toValue(externalRows) as IndustryCategoryVO[])] : getSharedCategoryRows()
  );

  const syncRows = (rows?: IndustryCategoryVO[]) => {
    if (rows?.length) {
      setSharedCategoryRows(rows);
      categoryRows.value = rows;
    }
  };

  watch(
    () => toValue(externalRows),
    (rows) => {
      if (rows?.length) {
        syncRows(rows);
      }
    },
    { immediate: true, deep: true }
  );

  onMounted(async () => {
    if (categoryRows.value.length) {
      return;
    }
    categoryRows.value = await ensureIndustryCategoryRows();
  });

  const getDisplayValue = (value?: unknown) => {
    return resolveIndustryCategoryDisplayLabel(categoryRows.value, value);
  };

  return {
    categoryRows,
    getDisplayValue
  };
}
