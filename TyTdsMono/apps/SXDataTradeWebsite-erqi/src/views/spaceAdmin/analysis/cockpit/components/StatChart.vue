<!--
  标题：      analysis/cockpit/components/StatChart.vue
  功能：      经营分析通用 ECharts 容器：注入主题（palette / 12 号字 / 网格线均取自 CSS 变量）后渲染 option，自适应 resize，卸载 dispose，支持点击（下钻）
  说明：      P21 / P22 / P23 / P13 图表统一经本组件渲染；空数据显示 ts-empty。主题取色见 chartTheme.ts，页面与本组件均不写死色值。
  当前版本：   3.0
  创建信息：   AI研发（W6） 2026-12-12
  修改记录：
    - 2026-12-13：阶段 2 UI 改版：注入 baseOption（palette / textStyle / legend），空态改 ts-empty
-->
<template>
  <div class="stat-chart" :style="{ height }">
    <div v-if="empty" class="ts-empty empty-tip">{{ emptyText }}</div>
    <div v-show="!empty" ref="el" class="stat-chart__canvas" />
  </div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts';
import { baseOption } from './chartTheme';

const props = withDefaults(defineProps<{ option?: echarts.EChartsOption | null; height?: string; empty?: boolean; emptyText?: string }>(), {
  option: null,
  height: '320px',
  empty: false,
  emptyText: '暂无数据'
});
const emit = defineEmits<{ (e: 'click', params: echarts.ECElementEvent): void }>();

const el = ref<HTMLDivElement>();
let chart: echarts.ECharts | null = null;

const merged = (): echarts.EChartsOption => {
  const base = baseOption() as Record<string, any>;
  const o = (props.option || {}) as Record<string, any>;
  return {
    ...base,
    ...o,
    legend: o.legend ? { ...base.legend, ...o.legend } : undefined,
    tooltip: o.tooltip ? { ...base.tooltip, ...o.tooltip } : base.tooltip
  } as echarts.EChartsOption;
};

const render = () => {
  if (!el.value || props.empty || !props.option) return;
  if (!chart) {
    chart = echarts.init(el.value);
    chart.on('click', (p) => emit('click', p as echarts.ECElementEvent));
  }
  chart.setOption(merged(), true);
  nextTick(() => chart?.resize());
};
const onResize = () => chart?.resize();

watch(() => [props.option, props.empty], () => nextTick(render), { deep: true });
onMounted(() => {
  render();
  window.addEventListener('resize', onResize);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
  chart?.dispose();
  chart = null;
});
</script>

<style lang="scss" scoped>
.stat-chart {
  width: 100%;
  position: relative;
  &__canvas { width: 100%; height: 100%; }
  .ts-empty { height: 100%; display: flex; align-items: center; justify-content: center; padding: 0; }
}
</style>
