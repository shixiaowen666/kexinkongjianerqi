/**
 * 标题：      spacePortal/components/usePortal.ts
 * 功能：      门户页面公共组合式函数：当前 slug / 空间 / 路径拼接 / 匿名接口加载态与 404 友好错误 / 预览模式 / 页面标题 / 访问埋点
 * 说明：      所有门户页只经由 /trustspace/portal/{slug}/** 取数（匿名，silent），不得触发管理端请求。
 *             ?preview=1 且已登录时按 store.enterPortal(slug, true) 读取未发布 / 停用空间配置（主题、栏目、标题随之刷新）。
 *             document.title 统一为「{栏目或对象名} · {空间名}」；visit() 每个详情页进入调用一次 POST /visit（已登录由后端自动带 userId）。
 * 当前版本：   2.1
 * 创建信息：   AI研发（W2） 2026-12-11
 * 修改记录：   2026-12-12 AI研发（W2）增加预览模式；2026-12-12 setTitle / visit（W6 visit_count 依赖）
 *             2026-12-12 AI研发（W2）第 5 轮：visitColumn（列表页 COLUMN 埋点）；已关闭栏目路由守卫（跳回 home 提示「该栏目未开放」）
 */
import { useSpaceTheme } from '@sx2b/hooks/trustspace';
import { useSx2bSpaceStore as useSpaceStore } from '@sx2b/store/space';
import { useSettingsStore } from '@/store/modules/settings';
import { getToken } from '@/utils/auth';
import { ElMessage } from 'element-plus';
import { recordPortalVisit } from '@sx2b/api/trustspace/portal';
import type { PortalVisitBo } from '@sx2b/api/trustspace/portal/types';

export interface PortalError {
  code: number;
  msg: string;
}

export const usePortal = () => {
  const route = useRoute();
  const router = useRouter();
  const { space, industry, primary } = useSpaceTheme();
  const slug = computed(() => String(route.params.spaceCode || '').toLowerCase());
  const to = (sub: string) => `/space/${slug.value}/${sub.replace(/^\//, '')}`;
  const go = (sub: string) => router.push(to(sub));
  const loading = ref(false);
  const error = ref<PortalError | null>(null);
  /** 预览模式：?preview=1 且已登录（匿名忽略该参数） */
  const preview = computed(() => String(route.query.preview || '') === '1' && !!getToken());
  const spaceStore = useSpaceStore();
  watch(
    [slug, preview],
    ([s, p]) => {
      if (s && p) spaceStore.enterPortal(s, true);
    },
    { immediate: true }
  );

  /** 统一包装匿名加载：request.ts 对非 200 直接 reject('error')，此处按空间状态兜底文案 */
  // R8-D（UA-47）：fallback 允许详情页传对象级文案（「该资源不存在或已下架」），不再把对象 404 说成「空间不存在」
  const load = async <T>(fn: () => Promise<T>, fallback = '该空间不存在或已停用'): Promise<T | undefined> => {
    loading.value = true;
    error.value = null;
    try {
      return await fn();
    } catch (e: unknown) {
      const msg = typeof e === 'string' ? e : (e as Error)?.message || '';
      error.value = { code: 404, msg: msg && msg !== 'error' ? msg : fallback };
      return undefined;
    } finally {
      loading.value = false;
    }
  };

  /** 页面标题：「{栏目} · {空间名}」；详情页可用 setTitle(对象名) 覆盖栏目名 */
  const titleOverride = ref('');
  const applyTitle = () => {
    const col = titleOverride.value || String(route.meta?.title || '');
    const name = space.value?.spaceName || (industry.value ? `${industry.value.name}可信数据空间` : '可信数据空间');
    document.title = col ? `${col} · ${name}` : name;
  };
  const settingsStore = useSettingsStore();
  watch([() => route.fullPath, () => space.value?.spaceName], () => { titleOverride.value = ''; applyTitle(); }, { immediate: true });
  // 门户布局 / 路由守卫会通过 settingsStore.setTitle 重置 document.title（dynamicTitle 关闭时回落为站点默认标题），此处在其后重新应用门户标题
  watch(() => settingsStore.title, () => nextTick(applyTitle));
  onMounted(() => nextTick(applyTitle));
  const setTitle = (name?: string) => {
    titleOverride.value = name || '';
    applyTitle();
  };

  /** 访问埋点：同一页面实例内按 objType:objId 去重，避免重复渲染多次上报 */
  const visited = new Set<string>();
  const visit = (objType: PortalVisitBo['objType'], objId?: number | string, objName?: string) => {
    if (!slug.value || objId === undefined || objId === null || objId === '') return;
    const key = `${slug.value}:${objType}:${objId}`;
    if (visited.has(key)) return;
    visited.add(key);
    recordPortalVisit(slug.value, { objType, objId, objName }).catch(() => undefined);
  };
  /** 列表页 / 栏目级埋点：objType=COLUMN，objId=栏目序号（trade=2 / demand=3 / merchant=4，与 columns.sort 一致） */
  const COLUMN_SEQ: Record<string, { id: number; name: string }> = { trade: { id: 2, name: '交易大厅' }, demand: { id: 3, name: '需求大厅' }, merchant: { id: 4, name: '数商大厅' } };
  const visitColumn = (code: 'trade' | 'demand' | 'merchant') => {
    const c = COLUMN_SEQ[code];
    const cfg = spaceStore.portalColumns.find((x) => x.code === code);
    visit('COLUMN', cfg?.sort ?? c.id, cfg?.name || c.name);
  };

  /** 栏目开关联动：config 已过滤 enabled=false 的栏目；访问已关闭栏目 URL → 跳回 home 并提示（home 恒开放；配置为空时不拦截） */
  const COLUMN_OF_ROUTE: Record<string, string> = { SpacePortalTrade: 'trade', SpacePortalProduct: 'trade', SpacePortalResource: 'trade', SpacePortalDemand: 'demand', SpacePortalDemandDetail: 'demand', SpacePortalMerchant: 'merchant', SpacePortalNews: 'news', SpacePortalNewsDetail: 'news', SpacePortalAbout: 'about', SpacePortalJoin: 'join' };
  watch(
    [() => route.name, () => spaceStore.portalColumns],
    ([name, cols]) => {
      const code = COLUMN_OF_ROUTE[String(name || '')];
      if (!code || !cols.length || !slug.value) return;
      if (!cols.some((c) => c.code === code)) {
        ElMessage.warning('该栏目未开放');
        router.replace(`/space/${slug.value}/home`);
      }
    },
    { immediate: true }
  );

  return { route, router, slug, space, industry, primary, preview, to, go, loading, error, load, setTitle, visit, visitColumn };
};
