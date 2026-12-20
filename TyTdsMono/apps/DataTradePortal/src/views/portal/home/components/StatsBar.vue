<!--
  标题：      StatsBar.vue
  功能：      首屏底部统计数字条（4 项，滚动进入视口时数字递增）
  说明：      数据取效果图：30 个行业应用场景 / 2000+ 上架数据产品 / 1000+ 生态伙伴 / 12 个 AI 大模型；
              支持 prefers-reduced-motion 时直接显示终值
  当前版本：  1.1
  创建人：    沈鑫
  创建信息：  Created by 沈鑫 on 2026-12-03
  修改记录：
  修改人：    沈鑫
    -  2026-12-03：创建：首页深紫改版统计数字条；正文文字整体 +2px（板块标题与卡片 h3/h4 小标题除外）；板块根元素挂 v-reveal 滚动淡入（进入视口 12% 触发）
    -  2026-12-07：压缩统计条上下留白（配合首屏「进入交易大厅」换行后的整体高度），确保四个统计项完整展示在首屏视口内
-->
<template>
  <div ref="bar" v-reveal class="stats-bar">
    <div v-for="item in stats" :key="item.label" class="stat">
      <div class="stat-num">
        <span>{{ display[item.label] }}</span
        ><span class="unit">{{ item.unit }}</span>
      </div>
      <div class="stat-label">{{ item.label }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { vReveal } from '../reveal';

/** 统计项：target 为终值，unit 为效果图中数字后的单位 */
const stats = [
  { label: '行业应用场景', target: 30, unit: '个' },
  { label: '上架数据产品', target: 3226, unit: '个' },
  { label: '引入生态伙伴', target: 529, unit: '个' },
  { label: '资产登记', target: 134, unit: '个' }
];

const bar = ref<HTMLElement | null>(null);
const display = reactive<Record<string, string>>(Object.fromEntries(stats.map((s) => [s.label, '0'])));

let observer: IntersectionObserver | null = null;

/** 数字滚动：1.6s 三次缓出，动画结束后落到终值 */
function animateNum(label: string, target: number) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    display[label] = String(target);
    return;
  }
  const dur = 1600;
  const t0 = performance.now();
  const step = (t: number) => {
    const p = Math.min((t - t0) / dur, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    display[label] = String(Math.round(target * ease));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) {
        stats.forEach((s) => animateNum(s.label, s.target));
        observer?.disconnect();
      }
    },
    { threshold: 0.3 }
  );
  if (bar.value) observer.observe(bar.value);
});

onBeforeUnmount(() => observer?.disconnect());
</script>

<style lang="scss" scoped>
.stats-bar {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: center;
  gap: 0;
  width: min(100%, 1100px);
  margin: 0 auto;
  // 压缩上下留白：保证统计条完整落在首屏（100vh）视口内，不被挤出
  padding: 14px 0 26px;
}

.stat {
  flex: 1;
  text-align: center;
  border-right: 1px solid rgba(196, 168, 255, 0.22);

  &:last-child {
    border-right: none;
  }
}

.stat-num {
  font-size: 38px;
  font-weight: 700;
  color: var(--p-gold-soft);
  line-height: 1.2;
  letter-spacing: 1px;

  .unit {
    margin-left: 4px;
    font-size: 18px;
    font-weight: 400;
  }
}

.stat-label {
  margin-top: 6px;
  font-size: 15px;
  color: var(--p-text-3);
  letter-spacing: 1px;
}

@media (max-width: 679px) {
  .stats-bar {
    flex-wrap: wrap;
    padding-bottom: 24px;
  }

  .stat {
    flex: 0 0 50%;
    padding: 10px 0;

    &:nth-child(2) {
      border-right: none;
    }
  }

  .stat-num {
    font-size: 28px;
  }
}
</style>
