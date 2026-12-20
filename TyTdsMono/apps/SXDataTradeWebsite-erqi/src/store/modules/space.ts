/**
 * 标题：      store/modules/space.ts
 * 功能：      子空间上下文 store（管理端「当前空间」+ 门户端「当前门户空间」）
 * 说明：      管理端：mySpaces 为当前用户可操作的空间列表，currentSpaceId 持久化到 localStorage，
 *             请求拦截器据此附加 X-Space-Id 请求头（TsConstants.SPACE_HEADER）。
 *             门户端：按 slug（fin/cul/...）加载公开门户配置，提供主题变量。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import { defineStore } from 'pinia';
import { useStorage } from '@vueuse/core';
import { listMySpaces } from '@/api/trustspace/space';
import type { TsSpaceVo } from '@/api/trustspace/space/types';
import { getPortalConfig } from '@/api/trustspace/portal';
import type { PortalSpaceVo } from '@/api/trustspace/portal/types';
import { industryBySlug, industryOf, type IndustryMeta } from '@/enums/trustspace';

export const SPACE_HEADER = 'X-Space-Id';

export const useSpaceStore = defineStore('tsSpace', () => {
  // ------------------------------------------------------------ 管理端
  const mySpaces = ref<TsSpaceVo[]>([]);
  const loaded = ref(false);
  const currentSpaceId = useStorage<string>('ts-current-space-id', '');

  const currentSpace = computed(() => mySpaces.value.find((s) => String(s.spaceId) === String(currentSpaceId.value)));
  const currentIndustry = computed<IndustryMeta | undefined>(() => industryOf(currentSpace.value?.industryCode));

  const loadMySpaces = async (force = false) => {
    if (loaded.value && !force) return mySpaces.value;
    const res = await listMySpaces();
    mySpaces.value = res.data || [];
    loaded.value = true;
    if (!currentSpace.value && mySpaces.value.length) {
      currentSpaceId.value = String(mySpaces.value[0].spaceId);
    }
    return mySpaces.value;
  };

  const setCurrentSpace = (spaceId: number | string) => {
    currentSpaceId.value = String(spaceId);
  };

  const reset = () => {
    mySpaces.value = [];
    loaded.value = false;
    currentSpaceId.value = '';
  };

  // ------------------------------------------------------------ 门户端
  // 匿名访客：只调 W2 的公开接口 GET /trustspace/portal/{slug}/config（@SaIgnore + silent），
  // 不再调需登录的 /trustspace/space/effective（否则每页弹「登录状态已过期」）。按 slug 缓存。
  const portalConfigs = ref<Record<string, PortalSpaceVo>>({});
  const portalSlug = ref('');
  /** 当前门户空间（PortalSpaceVo 含 spaceName/spaceCode/industryCode/themeColor/columns/logoUrl 等） */
  const portalSpace = computed<PortalSpaceVo | undefined>(() => portalConfigs.value[portalSlug.value]);
  /** 兼容旧用法：门户空间列表（当前仅含已加载的空间） */
  const portalSpaces = computed(() => Object.values(portalConfigs.value));
  const portalIndustry = computed<IndustryMeta | undefined>(() => industryOf(portalSpace.value?.industryCode) || industryBySlug(portalSlug.value));
  const portalThemeColor = computed(() => portalSpace.value?.themeColor || portalIndustry.value?.color || '#177FFF');
  /** 门户 Header 栏目（来自门户配置 columns；为空时由 Header 用默认栏目兜底） */
  const portalColumns = computed(() => portalSpace.value?.columns || []);

  const enterPortal = async (slug: string, preview = false) => {
    const key = (slug || '').toLowerCase();
    portalSlug.value = key;
    if (!portalConfigs.value[key] || preview) {
      try {
        const res = await getPortalConfig(key, preview);
        if (res.data) portalConfigs.value = { ...portalConfigs.value, [key]: res.data };
      } catch {
        // 空间不存在 / 已停用：保持 undefined，由页面 PortalError 展示
      }
    }
    return portalSpace.value;
  };

  return {
    mySpaces,
    currentSpaceId,
    currentSpace,
    currentIndustry,
    loadMySpaces,
    setCurrentSpace,
    reset,
    portalSpaces,
    portalColumns,
    portalSlug,
    portalSpace,
    portalIndustry,
    portalThemeColor,
    enterPortal
  };
});
