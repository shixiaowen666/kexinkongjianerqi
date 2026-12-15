/**
 * 二期 B 类（7 个子空间门户）独立门户上下文 store。
 * 仅门户字段；匿名调用 /trustspace/portal/{slug}/config；不与 A 类后台 store 共用实例。
 */
import { defineStore } from 'pinia';
import { getPortalConfig } from '@sx2b/api/trustspace/portal';
import type { PortalSpaceVo } from '@sx2b/api/trustspace/portal/types';
import { industryBySlug, industryOf, type IndustryMeta } from '@sx2b/enums/trustspace';

export const useSx2bSpaceStore = defineStore('sx2bSpace', () => {
  const portalConfigs = ref<Record<string, PortalSpaceVo>>({});
  const portalSlug = ref('');
  const portalSpace = computed<PortalSpaceVo | undefined>(() => portalConfigs.value[portalSlug.value]);
  const portalSpaces = computed(() => Object.values(portalConfigs.value));
  const portalIndustry = computed<IndustryMeta | undefined>(
    () => industryOf(portalSpace.value?.industryCode) || industryBySlug(portalSlug.value)
  );
  const portalThemeColor = computed(() => portalSpace.value?.themeColor || portalIndustry.value?.color || '#177FFF');
  const portalColumns = computed(() => portalSpace.value?.columns || []);

  const enterPortal = async (slug: string, preview = false) => {
    const key = (slug || '').toLowerCase();
    portalSlug.value = key;
    if (!portalConfigs.value[key] || preview) {
      try {
        const res = await getPortalConfig(key, preview);
        if (res.data) portalConfigs.value = { ...portalConfigs.value, [key]: res.data };
      } catch {
        /* 空间不存在 / 已停用：保持 undefined，由 PortalError 展示 */
      }
    }
    return portalSpace.value;
  };

  return { portalSpaces, portalColumns, portalSlug, portalSpace, portalIndustry, portalThemeColor, enterPortal };
});
