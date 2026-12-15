<!--
  标题：      IndustryCategorySidebar/index.vue
  功能：      可折叠行业分类多选侧栏
  说明：      树形展示全部分类；支持父子联动多选、按层级展示配置
  当前版本：   2.2
  开发信息：   Created by 郭旭东 2026-06-25
  修改记录：   郭旭东 2026-09-17 收起图标移至侧栏与内容区间隙垂直居中
-->
<template>
  <div class="industry-category-sidebar left-tree-card" :class="[`variant-${variant}`, { 'is-collapsed': collapsed }]" :style="rootStyle">
    <div class="sidebar-wrap" :class="{ 'is-collapsed': collapsed }">
      <aside class="sidebar-panel">
        <div class="sidebar-header">
          <span class="sidebar-title">{{ title }}</span>
        </div>

        <el-scrollbar v-loading="resolvedLoading" class="industry-scroll">
          <div v-if="displayTree.length" class="industry-tree">
            <IndustryCategoryTreeItem
              v-for="node in displayTree"
              :key="node.value"
              :node="node"
              :max-level="maxLevel"
              :selected-values="selectedValueSet"
              :expanded-values="expandedValueSet"
              @toggle-expand="handleToggleExpand"
              @toggle-check="handleToggleCheck"
            />
          </div>
          <div v-if="!resolvedLoading && !displayTree.length" class="industry-empty">暂无分类数据</div>
        </el-scrollbar>

        <div v-if="selectedCount" class="sidebar-footer">
          <button type="button" class="sidebar-clear" @click="handleClearSelection">
            <svg-icon icon-class="deleteIcon" class="sidebar-clear-icon" />
            <span>清空选择</span>
          </button>
          <span class="sidebar-selected-count">已选择{{ selectedCount }}条</span>
        </div>
      </aside>
    </div>

    <!-- 收起触发：位于侧栏与右侧内容区间隙正中 -->
    <div v-show="!collapsed" class="sidebar-collapse-trigger" title="收起行业分类" @click="handleCollapse">
      <el-icon class="sidebar-collapse-icon"><ArrowLeftBold /></el-icon>
    </div>

    <div v-show="collapsed" class="sidebar-expand-trigger" title="展开行业分类" @click="handleExpand">
      <span class="sidebar-expand-bar"></span>
      <el-icon class="sidebar-expand-icon"><ArrowRightBold /></el-icon>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue';
import { ArrowLeftBold, ArrowRightBold } from '@element-plus/icons-vue';
import { listIndustryCategory } from '@/api/industryCategory';
import IndustryCategoryTreeItem from './components/IndustryCategoryTreeItem.vue';
import type { IndustryCategoryOption, IndustryCategorySidebarVariant, IndustryCategoryTreeNode } from './types';
import {
  collectIndustryCategoryOutputValues,
  collectIndustryCategoryExpandKeys,
  countIndustryCategoryDisplaySelection,
  extractIndustryCategoryRows,
  filterIndustryCategoryTreeByMaxLevel,
  findIndustryCategoryTreeNode,
  flattenIndustryCategoryTree,
  normalizeIndustryCategorySelection,
  transformIndustryCategoryTree
} from './utils';

const props = withDefaults(
  defineProps<{
    options?: IndustryCategoryOption[];
    modelValue: string[];
    loading?: boolean;
    autoFetch?: boolean;
    title?: string;
    variant?: IndustryCategorySidebarVariant;
    expandGutter?: number;
    width?: number;
    /** 最大展示层级（1=仅一级）；不传则展示全部层级 */
    maxLevel?: number;
    /** 默认展开深度（0=仅展示一级父类，子级收起） */
    defaultExpandDepth?: number;
  }>(),
  {
    options: () => [],
    loading: false,
    autoFetch: true,
    title: '行业分类',
    variant: 'page',
    expandGutter: 16,
    width: 220,
    maxLevel: undefined,
    defaultExpandDepth: 0
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: string[]];
  change: [value: string[]];
  loaded: [options: IndustryCategoryOption[]];
}>();

const collapsed = defineModel<boolean>('collapsed', { default: false });

const fetchedTree = ref<IndustryCategoryTreeNode[]>([]);
const fetchLoading = ref(false);
const expandedValueSet = ref<Set<string>>(new Set());

const fullTree = computed(() => {
  if (props.autoFetch) {
    return fetchedTree.value;
  }
  return transformIndustryCategoryTree(
    props.options.map((item) => ({
      id: Number(item.value) || 0,
      code: item.value,
      name: item.label,
      parentId: 0,
      level: 1
    }))
  );
});

const displayTree = computed(() => filterIndustryCategoryTreeByMaxLevel(fullTree.value, props.maxLevel));

const resolvedLoading = computed(() => props.loading || (props.autoFetch && fetchLoading.value));

const selectedValueSet = computed(() => new Set(props.modelValue));

const selectedCount = computed(() => countIndustryCategoryDisplaySelection(displayTree.value, props.modelValue, props.maxLevel));

const rootStyle = computed(() => ({
  '--sidebar-width': `${props.width}px`,
  '--expand-gutter': `${props.expandGutter}px`
}));

const initExpandedValues = () => {
  expandedValueSet.value = new Set(collectIndustryCategoryExpandKeys(displayTree.value, props.defaultExpandDepth));
};

const emitSelection = (values: string[]) => {
  console.log('emitSelection', values);
  emit('update:modelValue', values);
  emit('change', values);
};

const handleToggleExpand = (value: string) => {
  const next = new Set(expandedValueSet.value);
  if (next.has(value)) {
    next.delete(value);
  } else {
    next.add(value);
  }
  expandedValueSet.value = next;
};

const handleToggleCheck = (value: string, checked: boolean) => {
  const targetNode = findIndustryCategoryTreeNode(fullTree.value, value);
  if (!targetNode) {
    return;
  }

  const next = new Set(props.modelValue);
  const outputValues = collectIndustryCategoryOutputValues(targetNode, props.maxLevel);

  if (checked) {
    outputValues.forEach((item) => next.add(item));
  } else {
    outputValues.forEach((item) => next.delete(item));
  }

  emitSelection(normalizeIndustryCategorySelection(fullTree.value, next, props.maxLevel));
};

const handleClearSelection = () => {
  emitSelection([]);
};

const handleCollapse = () => {
  collapsed.value = true;
};

const handleExpand = () => {
  collapsed.value = false;
};

const reset = () => {
  emitSelection([]);
  collapsed.value = false;
  initExpandedValues();
};

const loadOptions = async () => {
  if (!props.autoFetch) {
    initExpandedValues();
    emit('loaded', flattenIndustryCategoryTree(fullTree.value));
    return;
  }

  fetchLoading.value = true;
  try {
    const res = await listIndustryCategory();
    fetchedTree.value = transformIndustryCategoryTree(extractIndustryCategoryRows(res));
    initExpandedValues();
    emit('loaded', flattenIndustryCategoryTree(fetchedTree.value));
  } finally {
    fetchLoading.value = false;
  }
};

watch(
  () => [props.maxLevel, props.defaultExpandDepth, fullTree.value.length] as const,
  () => {
    if (fullTree.value.length) {
      initExpandedValues();
    }
  }
);

onMounted(() => {
  loadOptions();
});

defineExpose({ reset });
</script>

<style lang="scss" scoped>
.industry-category-sidebar {
  position: relative;
  flex: 0 0 var(--sidebar-width, 220px);
  width: var(--sidebar-width, 220px);
  height: 100%;
  min-height: 0;
  transition:
    flex-basis 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    width 0.3s cubic-bezier(0.4, 0, 0.2, 1);

  &.is-collapsed {
    flex: 0 0 0;
    width: 0;
    min-width: 0;
  }
}

.sidebar-wrap {
  position: relative;
  flex-shrink: 0;
  width: var(--sidebar-width, 220px);
  height: 100%;
  overflow: hidden;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);

  &.is-collapsed {
    width: 0;
    min-width: 0;
  }
}

.sidebar-expand-trigger {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--expand-gutter, 16px);
  cursor: pointer;

  .variant-page & {
    left: calc(-1 * var(--expand-gutter, 16px));
  }

  .variant-dialog & {
    left: 0;
  }

  .sidebar-expand-bar {
    flex-shrink: 0;
    width: 2px;
    height: 16px;
    background: #a0a0a0;
    border-radius: 1px;
    transition: opacity 0.15s ease;
  }

  .sidebar-expand-icon {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    font-size: 14px;
    color: #a0a0a0;
    opacity: 0;
    transition: opacity 0.15s ease;

    :deep(svg path) {
      fill: #a0a0a0;
    }
  }

  &:hover {
    .sidebar-expand-bar {
      opacity: 0;
    }

    .sidebar-expand-icon {
      opacity: 1;
    }
  }
}

.sidebar-collapse-trigger {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--expand-gutter, 16px);
  cursor: pointer;

  .variant-page & {
    right: calc(-1 * var(--expand-gutter, 16px));
  }

  .variant-dialog & {
    right: 0;
  }

  .sidebar-collapse-icon {
    font-size: 14px;
    color: #a0a0a0;

    :deep(svg path) {
      fill: #a0a0a0;
    }
  }
}

.sidebar-panel {
  padding: 0;
  width: var(--sidebar-width, 220px);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  transform: translateX(0);
  opacity: 1;
  transition:
    transform 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.25s ease;

  .variant-page & {
    background: #fff;
    border-radius: 2px;
    box-shadow: 0 8px 22px rgba(20, 46, 92, 0.04);
  }

  .variant-dialog & {
    background: #fff;
    border: none;
    border-radius: 0;
  }

  .sidebar-wrap.is-collapsed & {
    transform: translateX(-100%);
    opacity: 0;
    pointer-events: none;
  }

  .sidebar-header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    padding: 16px 16px 10px;
  }

  .sidebar-title {
    font-size: 14px;
    font-weight: 600;
    color: #1f2937;
  }

  .industry-scroll {
    flex: 1;
    min-height: 0;

    :deep(.el-scrollbar) {
      height: 100%;
    }
  }

  .industry-tree {
    display: flex;
    flex-direction: column;
    /* 与 sidebar-header 左右 16px 对齐，保证复选框与「行业分类」左对齐 */
    padding: 4px 16px 8px;
  }

  .industry-empty {
    padding: 12px 24px;
    color: #909399;
    font-size: 14px;
    line-height: 20px;
  }

  .sidebar-footer {
    padding: 15px 21px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-radius: 0 0 7px 7px;
    border-top: 1px solid #dddbdb;
  }

  .sidebar-clear {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    border: none;
    background: transparent;
    font-weight: 600;
    font-size: 14px;
    color: #262626;
    line-height: 22px;
    cursor: pointer;
  }

  .sidebar-clear-icon {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    font-size: 16px;
  }

  .sidebar-selected-count {
    font-weight: 400;
    font-size: 14px;
    color: #999999;
    line-height: 22px;
    white-space: nowrap;
  }
}
</style>
