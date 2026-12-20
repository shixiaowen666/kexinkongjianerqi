<!--
  标题：      FeaturedScenes.vue
  功能：      首页「特色场景」板块：七大行业场景卡片轮播
  说明：      数据来自 data/scenes.ts，封面为 7 个行业场景的专属配图（images/home/scenes/*.jpg，16:9）；
              每卡按「谁在用 / 痛点 / 怎么用 / 产出」四行说明；按屏宽显示 3/2/1 张
  当前版本：  1.3
  创建人：    沈鑫
  创建信息：  Created by 沈鑫 on 2026-12-03
  修改记录：
  修改人：    沈鑫
    -  2026-12-03：创建：首页深紫改版特色场景板块；正文文字整体 +2px（板块标题与卡片 h3/h4 小标题除外）；板块根元素挂 v-reveal 滚动淡入（进入视口 12% 触发）
    -  2026-12-07：场景数据与原型页（index-v5）对齐为七大行业场景，板块描述同步改为原型文案（覆盖金融、工业能源、地理时空、交通物流、文化旅游、气象、医疗健康）；封面改用 7 张专属配图
    -  2026-12-09：将 v-reveal 从板块根元素下沉至内容容器 .section-inner，避免板块背景随内容一起淡出而在模块之间露出页面底色
-->
<template>
  <section id="scenes" class="featured-scenes">
    <!-- v-reveal 挂在内容容器而非板块根元素：保持板块背景常驻，避免淡入时模块之间露出页面底色 -->
    <div v-reveal class="section-inner">
      <PortalSectionTitle
        en="Featured Scenarios"
        cn="特色场景"
        desc="覆盖金融、工业能源、地理时空、交通物流、文化旅游、气象、医疗健康七大行业场景，清晰界定使用主体、痛点问题、流通方式与应用价值。"
      />

      <div class="scene-carousel">
        <button class="sc-nav prev" :class="{ off: idx <= 0 }" type="button" aria-label="上一组" @click="move(-1)">‹</button>
        <div class="scene-view">
          <div ref="trackRef" class="scene-grid" :style="{ transform: `translateX(-${offset}px)` }">
            <article v-for="s in scenes" :key="s.title" class="scene">
              <div class="scene-cover"><img :src="s.cover" :alt="s.title" loading="lazy" /></div>
              <div class="scene-body">
                <h3>
                  {{ s.title }}<span class="scene-kind">{{ s.kind }}</span>
                </h3>
                <div class="sline">
                  <b>谁在用</b><span>{{ s.who }}</span>
                </div>
                <div class="sline">
                  <b>痛点</b><span>{{ s.pain }}</span>
                </div>
                <div class="sline">
                  <b>怎么用</b><span>{{ s.how }}</span>
                </div>
                <div class="scene-out">
                  <div><b>产出：</b>{{ s.output }}</div>
                </div>
              </div>
            </article>
          </div>
        </div>
        <button class="sc-nav next" :class="{ off: idx >= maxIdx }" type="button" aria-label="下一组" @click="move(1)">›</button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import PortalSectionTitle from './PortalSectionTitle.vue';
import { SCENES } from '../data/scenes';
import { vReveal } from '../reveal';

const scenes = SCENES;
const trackRef = ref<HTMLElement | null>(null);
const idx = ref(0);
const cardStep = ref(0);
const maxIdx = computed(() => Math.max(0, scenes.length - perView.value));
const offset = computed(() => idx.value * cardStep.value);

/** 每屏显示卡片数：>1050 显示 3 张，>679 显示 2 张，否则 1 张 */
const perView = ref(3);
const measure = () => {
  const w = window.innerWidth;
  perView.value = w <= 679 ? 1 : w <= 1050 ? 2 : 3;
  const first = trackRef.value?.querySelector('.scene') as HTMLElement | null;
  const gap = parseFloat(getComputedStyle(trackRef.value!).columnGap || '22') || 22;
  cardStep.value = (first?.getBoundingClientRect().width || 0) + gap;
  idx.value = Math.min(idx.value, maxIdx.value);
};

/** 轮播翻页 */
const move = (dir: number) => {
  idx.value = Math.max(0, Math.min(maxIdx.value, idx.value + dir));
};

let resizeTimer = 0;
const onResize = () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(measure, 160);
};
onMounted(() => {
  measure();
  window.addEventListener('resize', onResize);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
  clearTimeout(resizeTimer);
});
</script>

<style lang="scss" scoped>
.featured-scenes {
  padding: 96px 6vw;
  // background: #f7f4fe;
  background: linear-gradient(180deg, #eae2f6 0%, #eae2f6 42%, #eae2f6 100%);
}
.section-inner {
  max-width: 1440px;
  margin: 0 auto;
}
.scene-carousel {
  position: relative;
  padding: 0 6px;
}
.scene-view {
  overflow: hidden;
  padding: 6px 2px 10px;
}
.scene-grid {
  display: flex;
  gap: 22px;
  transition: transform 0.5s cubic-bezier(0.3, 0.7, 0.2, 1);
}
.scene {
  display: flex;
  flex-direction: column;
  flex: 0 0 calc((100% - 44px) / 3);
  min-width: 0;
  border-radius: 18px;
  border: 1px solid rgba(109, 59, 212, 0.14);
  box-shadow: 0 2px 10px rgba(46, 24, 90, 0.05);
  background: #fff;
  overflow: hidden;
  transition:
    transform 0.34s ease,
    box-shadow 0.34s ease;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 16px 40px rgba(46, 24, 90, 0.1);
  }
}
.scene-cover {
  background: #e8e4f5;
}
.scene-cover img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}
.scene-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 18px 20px 20px;
}
.scene-body h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 14px;
  font-size: 16.5px;
  font-weight: 600;
  letter-spacing: 0.3px;
  color: #1a1230;
}
.scene-kind {
  padding: 3px 9px;
  border-radius: 999px;
  background: #f5f1fe;
  color: #6d3bd4;
  font-size: 16px;
  font-weight: 500;
  letter-spacing: 0.6px;
}
.sline {
  display: flex;
  gap: 10px;
  margin-bottom: 9px;
  font-size: 14.3px;
  line-height: 1.7;
  color: #6b6288;
}
.sline b {
  flex: none;
  min-width: 44px;
  font-weight: 600;
  color: #1a1230;
}
.scene-out {
  margin-top: auto;
  padding-top: 14px;
}
.scene-out div {
  padding: 11px 13px;
  border-radius: 10px;
  background: #f7f5fc;
  font-size: 14px;
  line-height: 1.65;
  color: #6b6288;
}
.scene-out b {
  color: #1a1230;
  font-weight: 600;
}
.sc-nav {
  position: absolute;
  top: 38%;
  z-index: 6;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 1px solid rgba(109, 59, 212, 0.14);
  background: #fff;
  box-shadow: 0 6px 20px rgba(46, 24, 90, 0.12);
  color: #6d3bd4;
  font-size: 27px;
  line-height: 1;
  cursor: pointer;
  transform: translateY(-50%);
  transition: all 0.25s;

  &:hover {
    background: #6d3bd4;
    color: #fff;
    border-color: transparent;
  }
  &.off {
    opacity: 0.35;
    cursor: not-allowed;
  }
}
.sc-nav.prev {
  left: -52px;
}
.sc-nav.next {
  right: -52px;
}

@media (max-width: 1050px) {
  .scene {
    flex: 0 0 calc((100% - 22px) / 2);
  }
  .sc-nav.prev {
    left: -14px;
  }
  .sc-nav.next {
    right: -14px;
  }
}
@media (max-width: 679px) {
  .scene {
    flex: 0 0 100%;
  }
}
</style>
