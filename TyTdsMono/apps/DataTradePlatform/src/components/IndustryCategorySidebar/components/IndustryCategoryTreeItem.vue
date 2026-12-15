<!--
  标题：      IndustryCategoryTreeItem.vue
  功能：      行业分类树节点（递归）
  说明：      支持展开收起、父子联动多选
-->
<template>
  <div class="industry-tree-item">
    <div class="industry-tree-item__row" :style="{ paddingLeft: `${indentPx}px` }">
      <button
        v-if="hasChildren"
        type="button"
        class="industry-tree-item__expand"
        :aria-expanded="expanded"
        @click.stop="emit('toggle-expand', node.value)"
      >
        <el-icon :class="{ 'is-expanded': expanded }">
          <ArrowRight />
        </el-icon>
      </button>
      <span v-else class="industry-tree-item__expand-placeholder" />

      <el-checkbox
        :model-value="checkState === 'checked'"
        :indeterminate="checkState === 'indeterminate'"
        class="industry-tree-item__checkbox"
        @change="(checked) => emit('toggle-check', node.value, Boolean(checked))"
        @click.stop
      >
        <el-tooltip :content="node.label" placement="top" :disabled="!isLabelOverflow" :show-after="300">
          <span ref="labelRef" class="industry-tree-item__label" @mouseenter="updateLabelOverflow">
            {{ node.label }}
          </span>
        </el-tooltip>
      </el-checkbox>
    </div>

    <div v-if="hasChildren && expanded" class="industry-tree-item__children">
      <IndustryCategoryTreeItem
        v-for="child in node.children"
        :key="child.value"
        :node="child"
        :max-level="maxLevel"
        :selected-values="selectedValues"
        :expanded-values="expandedValues"
        :depth="depth + 1"
        @toggle-expand="(value) => emit('toggle-expand', value)"
        @toggle-check="(value, checked) => emit('toggle-check', value, checked)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowRight } from '@element-plus/icons-vue';
import type { IndustryCategoryCheckState, IndustryCategoryTreeNode } from '../types';
import { resolveIndustryCategoryCheckState } from '../utils';

defineOptions({ name: 'IndustryCategoryTreeItem' });

const props = withDefaults(
  defineProps<{
    node: IndustryCategoryTreeNode;
    selectedValues: Set<string>;
    expandedValues: Set<string>;
    maxLevel?: number;
    depth?: number;
  }>(),
  {
    depth: 0
  }
);

const emit = defineEmits<{
  'toggle-expand': [value: string];
  'toggle-check': [value: string, checked: boolean];
}>();

/** 一级与「行业分类」标题左对齐；子级按层级递进 */
const indentPx = computed(() => props.depth * 16);
const hasChildren = computed(() => Boolean(props.node.children?.length));
const expanded = computed(() => props.expandedValues.has(props.node.value));
const checkState = computed<IndustryCategoryCheckState>(() => resolveIndustryCategoryCheckState(props.node, props.selectedValues, props.maxLevel));

const labelRef = ref<HTMLElement>();
const isLabelOverflow = ref(false);

const updateLabelOverflow = () => {
  const el = labelRef.value;
  if (!el) {
    isLabelOverflow.value = false;
    return;
  }
  isLabelOverflow.value = el.scrollWidth > el.clientWidth;
};

watch(
  () => props.node.label,
  () => {
    isLabelOverflow.value = false;
  }
);
</script>

<style lang="scss" scoped>
.industry-tree-item__row {
  display: flex;
  align-items: center;
  min-height: 40px;
  padding-right: 16px;
}

.industry-tree-item__expand,
.industry-tree-item__expand-placeholder {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  margin-right: 4px;
  /* 展开箭头占位左移，使复选框与标题左对齐 */
  margin-left: -20px;
}

.industry-tree-item__expand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  background: transparent;
  color: #a0a0a0;
  cursor: pointer;

  .el-icon {
    font-size: 12px;
    transition: transform 0.2s ease;

    &.is-expanded {
      transform: rotate(90deg);
    }
  }
}

.industry-tree-item__checkbox {
  flex: 1;
  min-width: 0;
  height: 40px;
  margin-right: 0;

  :deep(.el-checkbox__label) {
    flex: 1;
    min-width: 0;
    padding-left: 8px;
    font-size: 14px;
    color: #4b5563;
    line-height: 24px;
  }
}

.industry-tree-item__label {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  max-width: 100%;
}

:deep(.el-checkbox__label .el-tooltip__trigger) {
  display: block;
  min-width: 0;
  max-width: 100%;
}
</style>
