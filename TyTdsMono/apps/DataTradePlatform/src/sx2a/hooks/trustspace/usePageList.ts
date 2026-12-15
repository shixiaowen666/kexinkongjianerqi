/**
 * 标题：      usePageList.ts
 * 功能：      列表页通用逻辑：查询参数、分页、排序白名单、加载态、刷新、重置
 * 说明：      sort 字段仅允许 options.sortable 中声明的列（与后端排序白名单一致）；
 *             pageSize 上限 100（与后端 PageQuery 限制一致）。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import type { AxiosPromise } from 'axios';
import type { PageQuery } from '@sx2a/api/trustspace/types';

export interface UsePageListOptions<Q extends PageQuery, T> {
  /** 请求函数 */
  fetcher: (query: Q) => AxiosPromise<T[]>;
  /** 初始查询条件（不含分页） */
  initialQuery: () => Omit<Q, 'pageNum' | 'pageSize'>;
  /** 允许排序的字段白名单 */
  sortable?: string[];
  pageSize?: number;
  immediate?: boolean;
}

export const usePageList = <Q extends PageQuery, T>(options: UsePageListOptions<Q, T>) => {
  const loading = ref(false);
  const rows = ref<T[]>([]) as Ref<T[]>;
  const total = ref(0);
  const pageNum = ref(1);
  const pageSize = ref(Math.min(options.pageSize || 10, 100));
  const query = reactive(options.initialQuery()) as Omit<Q, 'pageNum' | 'pageSize'>;
  const sort = reactive<{ orderByColumn?: string; isAsc?: 'asc' | 'desc' }>({});

  const buildParams = (): Q => ({ ...(query as any), ...sort, pageNum: pageNum.value, pageSize: pageSize.value }) as Q;

  const load = async () => {
    loading.value = true;
    try {
      const res = await options.fetcher(buildParams());
      rows.value = res.rows ?? [];
      total.value = res.total ?? 0;
    } finally {
      loading.value = false;
    }
  };

  const search = () => {
    pageNum.value = 1;
    return load();
  };

  const reset = () => {
    Object.assign(query, options.initialQuery());
    sort.orderByColumn = undefined;
    sort.isAsc = undefined;
    return search();
  };

  /** el-table @sort-change 适配 */
  const onSortChange = ({ prop, order }: { prop?: string; order?: 'ascending' | 'descending' | null }) => {
    if (!prop || !order || (options.sortable && !options.sortable.includes(prop))) {
      sort.orderByColumn = undefined;
      sort.isAsc = undefined;
    } else {
      sort.orderByColumn = prop;
      sort.isAsc = order === 'ascending' ? 'asc' : 'desc';
    }
    return search();
  };

  if (options.immediate !== false) {
    onMounted(load);
  }

  return { loading, rows, total, pageNum, pageSize, query, sort, load, search, reset, onSortChange, buildParams };
};
