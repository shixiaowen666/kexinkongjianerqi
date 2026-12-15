<!--
  标题：      IndustryCategoryCascader/index.vue
  功能：      行业分类级联选择器
  说明：      默认自动请求 listIndustryCategory，支持 v-model 绑定级联路径
  开发信息：   Created by 郭旭东 2026-07-13
-->
<template>
  <el-cascader
    v-model="innerValue"
    :options="cascaderOptions"
    :props="cascaderProps"
    :clearable="clearable"
    :filterable="filterable"
    :disabled="disabled || loading"
    :placeholder="placeholder"
    class="industry-category-cascader"
    v-bind="$attrs"
  />
</template>

<script lang="ts" setup name="IndustryCategoryCascader">
import { computed, onMounted, ref } from 'vue';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryVO } from '@/api/industryCategory/types';
import type { IndustryCategoryCascaderOption } from '@/types/industryCategory';
import {
  extractIndustryCategoryRows,
  resolveIndustryCategoryQueryValue,
  transformIndustryCategoryCascaderOptions
} from '@/utils/industryCategory';
import type { IndustryCategoryCascaderExpose, IndustryCategoryCascaderProps } from '@/types/industryCategoryCascader';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<IndustryCategoryCascaderProps>(), {
  modelValue: null,
  autoFetch: true,
  placeholder: '请选择行业分类',
  clearable: true,
  filterable: true,
  disabled: false
});

const emit = defineEmits<{
  'update:modelValue': [value: string[] | null | undefined];
  change: [value: string[] | null | undefined];
  loaded: [rows: IndustryCategoryVO[]];
}>();

const loading = ref(false);
const categoryRows = ref<IndustryCategoryVO[]>([]);
const fetchedOptions = ref<IndustryCategoryCascaderOption[]>([]);

const cascaderOptions = computed(() => (props.options?.length ? props.options : fetchedOptions.value));

const cascaderProps = {
  expandTrigger: 'hover' as const,
  checkStrictly: false,
  emitPath: true
};

const innerValue = computed({
  get: () => props.modelValue ?? null,
  set: (value) => {
    emit('update:modelValue', value);
    emit('change', value);
  }
});

const loadOptions = async () => {
  if (!props.autoFetch) {
    return;
  }

  loading.value = true;
  try {
    const res = await listIndustryCategory();
    categoryRows.value = extractIndustryCategoryRows(res);
    fetchedOptions.value = transformIndustryCategoryCascaderOptions(categoryRows.value, props.maxLevel);
    emit('loaded', categoryRows.value);
  } catch (error) {
    console.error('行业分类加载失败：', error);
    categoryRows.value = [];
    fetchedOptions.value = [];
  } finally {
    loading.value = false;
  }
};

const getQueryValue = (path?: string[] | null) => {
  return resolveIndustryCategoryQueryValue(categoryRows.value, path ?? props.modelValue);
};

onMounted(() => {
  if (props.autoFetch && !props.options?.length) {
    loadOptions();
  }
});

defineExpose<IndustryCategoryCascaderExpose>({
  reload: loadOptions,
  getQueryValue,
  get categoryRows() {
    return categoryRows.value;
  }
});
</script>

<style lang="scss" scoped>
.industry-category-cascader {
  width: 220px;
}
</style>
