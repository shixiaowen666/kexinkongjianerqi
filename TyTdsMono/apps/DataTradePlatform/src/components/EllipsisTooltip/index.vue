<!--
  标题：         EllipsisTooltip/index.vue
  功能：         文本超出省略时，悬浮才展示完整内容
  说明：         未溢出时禁用 tooltip，避免短文本也弹出提示；跨应用公共组件
  当前版本：     1.1
  创建信息：     Created by  黄斌斌 on 2026-08-05
  修改记录：
  修改人：        黄斌斌
    -  2026-08-05：新增组件
    -  2026-08-05：挂载/尺寸变化时同步溢出状态，避免首次悬停失效
    -  2026-08-05：迁移至 packages/components 作为 monorepo 公共组件
 -->
<template>
  <el-tooltip :content="displayContent" placement="top" :disabled="!isOverflow" :show-after="200">
    <div ref="triggerRef" class="ellipsis-tooltip" @mouseenter="handleCheckOverflow">
      <slot />
    </div>
  </el-tooltip>
</template>

<script setup lang="ts" name="EllipsisTooltip">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    /** 悬浮展示的完整文案 */
    content?: string | number | null;
  }>(),
  {
    content: ''
  }
);

const triggerRef = ref<HTMLElement | null>(null);
const isOverflow = ref(false);
let resizeObserver: ResizeObserver | null = null;

const displayContent = computed(() => {
  const val = props.content;
  if (val === null || val === undefined || val === '') return '-';
  return String(val);
});

/** 检测内容是否被截断 */
const updateOverflow = () => {
  const root = triggerRef.value;
  if (!root) {
    isOverflow.value = false;
    return;
  }
  const target = (root.firstElementChild as HTMLElement | null) || root;
  isOverflow.value = target.scrollWidth > target.clientWidth + 1;
};

const handleCheckOverflow = () => {
  updateOverflow();
};

onMounted(() => {
  nextTick(updateOverflow);
  if (typeof ResizeObserver === 'undefined' || !triggerRef.value) return;
  resizeObserver = new ResizeObserver(() => updateOverflow());
  resizeObserver.observe(triggerRef.value);
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
});

watch(
  () => props.content,
  () => nextTick(updateOverflow)
);
</script>

<style scoped lang="scss">
.ellipsis-tooltip {
  flex: 1;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
}
</style>
