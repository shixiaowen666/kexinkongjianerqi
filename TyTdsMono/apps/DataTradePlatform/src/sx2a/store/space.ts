/**
 * 二期 A 类（行业空间/生态管理后台）独立空间上下文 store。
 * 仅管理端字段；不与 B 类门户 store、也不与一期原有 store 共用实例。
 */
import { defineStore } from 'pinia';
import { useStorage } from '@vueuse/core';
import { listMySpaces } from '@sx2a/api/trustspace/space';
import type { TsSpaceVo } from '@sx2a/api/trustspace/space/types';
import { industryOf, type IndustryMeta } from '@sx2a/enums/trustspace';

export const SX2A_SPACE_HEADER = 'X-Space-Id';

export const useSx2aSpaceStore = defineStore('sx2aSpace', () => {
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

  return { mySpaces, loaded, currentSpaceId, currentSpace, currentIndustry, loadMySpaces, setCurrentSpace, reset };
});
