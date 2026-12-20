<!--
  标题：      PartnerMarquee.vue
  功能：      首页「合作伙伴」板块：真实 Logo 双行相向无限轮播
  说明：      Logo 已落盘至 data/partners.ts + assets/images/home/partners/，2026-12-11 起全量更新为新版 30 家白色 Logo；
              有官网的 Logo 可点击新窗口跳转；深紫渐变背景承接热门产品板块并收尾到页脚同色；
              素材为透明底白色 PNG，直接按原样展示，不再做反相/调色处理
  当前版本：  1.7
  创建人：    沈鑫
  创建信息：  Created by 沈鑫 on 2026-12-03
  修改记录：
  修改人：    沈鑫
    -  2026-12-03：创建：首页深紫改版合作伙伴板块；板块根元素挂 v-reveal 滚动淡入（进入视口 12% 触发）
    -  2026-12-07：配合 Logo 素材升级为 4 倍高清 PNG，明确 img 展示尺寸依据：36px CSS 高在 DPR=2 下需 72px 素材高，源图最小 72px 不再放大；添加渲染说明注释
    -  2026-12-07：Logo 全量替换为生产站生态合作模块 30 家（数据源 /api/partner/logo/searchBy）；有官网链接的伙伴 Logo 渲染为 <a> 新窗口跳转（rel=noopener noreferrer），无官网的保持普通展示；Logo 展示高度 36px→56px、max-width 260→320px，轮播项间距 64px→24px、行间距 36px→20px；30 张 Logo 统一处理为透明底黑白 PNG，img 增加 brightness(0) invert(1) 滤镜在深紫背景上显示为白色单色图标
    -  2026-12-09：将 v-reveal 从板块根元素下沉至内容容器 .section-inner，避免板块背景随内容一起淡出而在模块之间露出页面底色；30 张 Logo 按 alpha 裁剪透明留白（四周保留 4px），素材尺寸随内容自适应，消除轮播中 Logo 周围空白过大
    -  2026-12-10：合作伙伴精简为 14 家新白色 Logo；移除 img 的 brightness(0) invert(1) 反相滤镜与 0.9 透明度，直接展示素材原色
    -  2026-12-11：配合 Logo 全量更新为新版 30 家素材；组件逻辑不变，双行均分逻辑自动适配新增条目，展示样式与反相策略沿用旧版
-->
<template>
  <section id="partners" class="partner-section">
    <!-- v-reveal 挂在内容容器而非板块根元素：保持板块背景常驻，避免淡入时模块之间露出页面底色 -->
    <div v-reveal class="section-inner">
      <PortalSectionTitle en="Partners" cn="合作伙伴" desc="携手头部科技企业与生态伙伴，共建可信数据要素产业生态。" white />
      <div class="partner-marquee">
        <div class="pm-track rt">
          <!-- 有官网链接的伙伴渲染为 <a> 新窗口跳转；无链接（link 为空串）保持普通展示 -->
          <component
            :is="p.link ? 'a' : 'div'"
            v-for="(p, i) in rowA"
            :key="`a${i}`"
            class="pm-item"
            :href="p.link || undefined"
            :target="p.link ? '_blank' : undefined"
            :rel="p.link ? 'noopener noreferrer' : undefined"
            :title="p.name"
          >
            <img :src="p.logo" :alt="p.name" loading="lazy" />
          </component>
        </div>
        <div class="pm-track">
          <component
            :is="p.link ? 'a' : 'div'"
            v-for="(p, i) in rowB"
            :key="`b${i}`"
            class="pm-item"
            :href="p.link || undefined"
            :target="p.link ? '_blank' : undefined"
            :rel="p.link ? 'noopener noreferrer' : undefined"
            :title="p.name"
          >
            <img :src="p.logo" :alt="p.name" loading="lazy" />
          </component>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import PortalSectionTitle from './PortalSectionTitle.vue';
import { PARTNERS } from '../data/partners';
import { vReveal } from '../reveal';

// 双行各复制一份实现无缝循环；上行向右、下行向左
const mid = Math.ceil(PARTNERS.length / 2);
const rowA = computed(() => [...PARTNERS.slice(0, mid), ...PARTNERS.slice(0, mid)]);
const rowB = computed(() => [...PARTNERS.slice(mid), ...PARTNERS.slice(mid)]);
</script>

<style lang="scss" scoped>
.partner-section {
  padding: 240px 6vw 200px;
  background: linear-gradient(
    180deg,
    #eae2f6 0%,
    #d8d2e7 8%,
    #bcb2d6 16%,
    #9a8dc0 24%,
    #7c6ca8 32%,
    #5e4e90 42%,
    #47397c 52%,
    #362b64 62%,
    #2a2154 72%,
    #221b4c 80%,
    #1d1645 88%,
    #1a1240 94%,
    #170d3f 100%
  );
}
.section-inner {
  max-width: 1440px;
  margin: 0 auto;
}
.partner-marquee {
  position: relative;
  overflow: hidden;
  padding: 8px 0 0;
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%);

  &:hover .pm-track {
    animation-play-state: paused;
  }
}
.pm-track {
  display: flex;
  // 间距 64px → 24px：Logo 放大后收窄留白，排布更紧凑
  gap: 32px;
  width: max-content;
  animation: pmRun 96s linear infinite;
}
.pm-track.rt {
  animation-name: pmRunR;
  margin-bottom: 20px;
}
@keyframes pmRun {
  to {
    transform: translateX(-50%);
  }
}
@keyframes pmRunR {
  from {
    transform: translateX(-50%);
  }
  to {
    transform: translateX(0);
  }
}
.pm-item {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  padding: 0;
  text-decoration: none;

  /* 有官网链接的 Logo 可点击（渲染为 <a>） */
  &[href] {
    cursor: pointer;
  }
}
.pm-item img {
  display: block;
  /* 展示高 64px；素材为透明底白色原图，直接按原样展示，不再裁剪/放大/反相 */
  height: 64px;
  width: auto;
  max-width: 320px;
  object-fit: contain;
}

@media (max-width: 900px) {
  .partner-section {
    padding: 80px 6vw 170px;
  }
}
</style>
