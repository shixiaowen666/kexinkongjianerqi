<!--
  标题：         coreAdvantages.vue
  功能：         首页核心优势轮播
  说明：         Banner 下方核心优势，两侧用完整背景图裁出照片，不用半边缩略图
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-06-30
  修改记录：
  - 2026-10-26：按设计稿新增核心优势轮播
  - 2026-10-27：两侧贴页面外沿，紫色条左贴左、右贴右，与中间大图留白
  - 2026-10-28：核心优势页码当前页 47/28、总页 27/28，下一张用设计稿箭头
  - 2026-10-28：页码左侧上一张改用 Vector 60 箭头
  - 2026-10-28：轮播切换增加方向滑动与淡入过渡
  - 2026-10-28：文案区改为 579×613，了解更多固定在区域内，不随正文长短移动
  - 2026-10-28：标题圆点移到文案左侧外面，标题与副标题、正文左对齐
  修改人：       沈鑫
  - 2026-11-04：了解更多按钮左移，与上方文字左对齐（去掉居中定位）；两侧竖条圆点距顶部 48px、与文字间距 38px；文案标题字号改为 65px；标题左侧圆点改为与标题垂直居中
-->
<template>
  <section class="core-advantages">
    <div class="core-advantages__inner">
      <header class="core-advantages__head">
        <div class="core-advantages__titles">
          <span class="core-advantages__en">CORE ADVANTAGES</span>
          <span class="core-advantages__zh">核心优势</span>
        </div>
        <i class="core-advantages__bar"></i>
        <p class="core-advantages__slogan">勇做先锋，开拓创新，深耕数字资产，共铸数据价值新篇章</p>
      </header>

      <div class="core-advantages__stage">
        <button type="button" class="core-advantages__side core-advantages__side--prev" @click="handlePrev">
          <span class="core-advantages__side-bar">
            <i class="core-advantages__side-dot"></i>
            <Transition name="advantage-fade" mode="out-in">
              <span :key="prevSlide.title" class="core-advantages__side-title">{{ prevSlide.title }}</span>
            </Transition>
          </span>
          <span class="core-advantages__side-photo-slot">
            <Transition name="advantage-fade">
              <img :key="prevSlide.title" class="core-advantages__side-photo" :src="prevSlide.image" alt="" />
            </Transition>
          </span>
        </button>

        <article class="core-advantages__card">
          <Transition :name="slideMotion">
            <img :key="currentSlide.title" class="core-advantages__card-bg" :src="currentSlide.image" :alt="currentSlide.title" />
          </Transition>
          <Transition :name="slideMotion">
            <div :key="currentSlide.title" class="core-advantages__card-body">
              <i class="core-advantages__dot"></i>
              <h3 class="core-advantages__card-title">{{ currentSlide.title }}</h3>
              <p class="core-advantages__card-subtitle">{{ currentSlide.subtitle }}</p>
              <p class="core-advantages__card-desc">{{ currentSlide.desc }}</p>
              <button type="button" class="core-advantages__more">了解更多</button>
            </div>
          </Transition>
        </article>

        <button type="button" class="core-advantages__side core-advantages__side--next" @click="handleNext">
          <span class="core-advantages__side-photo-slot">
            <Transition name="advantage-fade">
              <img :key="nextSlide.title" class="core-advantages__side-photo" :src="nextSlide.image" alt="" />
            </Transition>
          </span>
          <span class="core-advantages__side-bar">
            <i class="core-advantages__side-dot"></i>
            <Transition name="advantage-fade" mode="out-in">
              <span :key="nextSlide.title" class="core-advantages__side-title">{{ nextSlide.title }}</span>
            </Transition>
          </span>
        </button>
      </div>

      <div class="core-advantages__pager">
        <button type="button" class="core-advantages__pager-prev" aria-label="上一张" @click="handlePrev">
          <img class="core-advantages__pager-arrow" :src="pagerPrevArrow" alt="" />
        </button>
        <span class="core-advantages__pager-current">
          <Transition name="advantage-fade" mode="out-in">
            <span :key="currentIndex">{{ currentIndex + 1 }}</span>
          </Transition>
        </span>
        <span class="core-advantages__pager-split">/</span>
        <span class="core-advantages__pager-total">{{ slides.length }}</span>
        <button type="button" class="core-advantages__pager-next" aria-label="下一张" @click="handleNext">
          <img class="core-advantages__pager-arrow" :src="pagerArrow" alt="" />
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts" name="CoreAdvantages">
import { computed, ref } from 'vue';
import advantageSystemImage from '@/assets/images/advantage-bg-system.png';
import advantageTechImage from '@/assets/images/advantage-bg-tech.png';
import advantageEcologyImage from '@/assets/images/advantage-bg-ecology.png';
import pagerArrow from '@/assets/images/advantage-pager-arrow.png';
import pagerPrevArrow from '@/assets/images/advantage-pager-prev.png';

interface AdvantageSlide {
  title: string;
  subtitle: string;
  desc: string;
  image: string;
}

const slides: AdvantageSlide[] = [
  {
    title: '制度保障',
    subtitle: '筑牢数据治理屏障\n激活要素流通潜能',
    desc: '以系统完备、权责清晰的健全制度体系作为发展基石，搭建全方位布局、多层次覆盖的治理保障框架。从严筑牢数据安全防线，划定合规使用边界，保障各类数据要素在合法合规、安全可控的前提下顺畅自由流通，集约高效盘活利用，充分释放数据要素价值，持续夯实产业发展根基，稳步引领数字经济提质增效、长期平稳健康发展。',
    image: advantageSystemImage
  },
  {
    title: '生态运营',
    subtitle: '数据产品挂牌、供需智能匹配\n实现价值流通',
    desc: '打造一个、教育、整合等多功能一体的生态服务枢纽中心，吸取企业各特点赋能并有序推进数据产业繁荣与创新，形成数据流通、价值链整合新篇章。',
    image: advantageEcologyImage
  },
  {
    title: '技术支撑',
    subtitle: '依托技术体系护航\n保障要素规范流通',
    desc: '依托顶级的技术，设施端全面覆盖合法合规技术体系如同一把坚不可摧的盾牌，为数据提供全流程保障，形成支撑数据要素规范流通全方位技术体系护航。',
    image: advantageTechImage
  }
];

const currentIndex = ref(0);
const slideMotion = ref<'advantage-next' | 'advantage-prev'>('advantage-next');
const currentSlide = computed(() => slides[currentIndex.value]);
const prevSlide = computed(() => slides[(currentIndex.value - 1 + slides.length) % slides.length]);
const nextSlide = computed(() => slides[(currentIndex.value + 1) % slides.length]);

/** 切换到上一张，内容从左侧滑入 */
const handlePrev = () => {
  slideMotion.value = 'advantage-prev';
  currentIndex.value = (currentIndex.value - 1 + slides.length) % slides.length;
};

/** 切换到下一张，内容从右侧滑入 */
const handleNext = () => {
  slideMotion.value = 'advantage-next';
  currentIndex.value = (currentIndex.value + 1) % slides.length;
};
</script>

<style lang="scss" scoped>
.core-advantages {
  padding: 64px 0 28px;
}

.core-advantages__inner {
  width: 100%;
}

.core-advantages__head {
  display: flex;
  align-items: center;
  width: 1240px;
  margin: 0 auto 36px;
}

.core-advantages__titles {
  display: flex;
  flex-direction: column;
}

.core-advantages__en {
  color: #000000;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 18px;
}

.core-advantages__zh {
  color: #262626;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 26px;
  font-weight: 700;
  line-height: 28px;
}

.core-advantages__bar {
  width: 2px;
  height: 44px;
  margin: 0 16px 0 18px;
  background: #7466a3;
}

.core-advantages__slogan {
  margin: 0;
  color: #999999;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 28px;
}

.core-advantages__stage {
  position: relative;
  width: 100%;
  height: 830px;
}

.core-advantages__side {
  position: absolute;
  top: 153px;
  display: flex;
  width: 247px;
  height: 524px;
  padding: 0;
  border: 0;
  overflow: hidden;
  background: #7c32ae;
  cursor: pointer;
}

.core-advantages__side--prev {
  left: 0;
}

.core-advantages__side--next {
  right: 0;
}

.core-advantages__side-bar {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  flex-shrink: 0;
  width: 103px;
  height: 524px;
  padding-top: 48px;
  background: #7c32ae;
}

.core-advantages__side-dot {
  width: 20px;
  height: 20px;
  margin-bottom: 38px;
  border-radius: 50%;
  background: #fbdc92;
}

.core-advantages__side-photo-slot {
  position: relative;
  flex: none;
  width: 144px;
  height: 524px;
  overflow: hidden;
}

.core-advantages__side-photo {
  position: absolute;
  top: 0;
  left: 0;
  width: 144px;
  height: 524px;
  object-fit: cover;
  object-position: 22% top;
  transform: translateY(-5%) scale(1.28);
  transform-origin: left top;
  pointer-events: none;
}

.core-advantages__side--next .core-advantages__side-photo {
  transform-origin: right top;
}

.core-advantages__side-title {
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 32px;
  font-weight: 400;
  line-height: 24px;
  letter-spacing: 4px;
  writing-mode: vertical-lr;
}

.core-advantages__card {
  position: relative;
  width: 1240px;
  height: 830px;
  margin: 0 auto;
  overflow: hidden;
  flex-shrink: 0;
}

.core-advantages__card-bg {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.advantage-next-enter-active,
.advantage-next-leave-active,
.advantage-prev-enter-active,
.advantage-prev-leave-active {
  transition:
    opacity 0.55s ease,
    transform 0.55s ease;
}

.advantage-next-enter-active,
.advantage-prev-enter-active {
  z-index: 2;
}

.advantage-next-leave-active,
.advantage-prev-leave-active {
  z-index: 1;
  pointer-events: none;
}

.advantage-next-enter-from,
.advantage-prev-leave-to {
  transform: translateX(48px);
  opacity: 0;
}

.advantage-next-leave-to,
.advantage-prev-enter-from {
  transform: translateX(-48px);
  opacity: 0;
}

.advantage-fade-enter-active,
.advantage-fade-leave-active {
  transition: opacity 0.45s ease;
}

.advantage-fade-enter-from,
.advantage-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .advantage-next-enter-active,
  .advantage-next-leave-active,
  .advantage-prev-enter-active,
  .advantage-prev-leave-active,
  .advantage-fade-enter-active,
  .advantage-fade-leave-active {
    transition: none;
  }
}

.core-advantages__card-body {
  position: absolute;
  top: 109px;
  right: 53px;
  width: 579px;
  height: 613px;
}

.core-advantages__card-title {
  margin: 0;
  color: #ccbfd6;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 65px;
  font-weight: 400;
  line-height: 78px;
}

.core-advantages__dot {
  position: absolute;
  /* 与标题垂直居中：(标题行高 78px - 圆点 20px) / 2 = 29px */
  top: 29px;
  left: -32px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fbdc92;
}

.core-advantages__card-subtitle {
  margin: 40px 0 0;
  color: #ccbfd6;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 29px;
  font-weight: 400;
  line-height: 43px;
  white-space: pre-line;
}

.core-advantages__card-desc {
  margin: 40px 0 0;
  color: #ccbfd6;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 20px;
  font-weight: 400;
  line-height: 28px;
}

.core-advantages__more {
  position: absolute;
  bottom: 80px;
  left: 0;
  display: block;
  width: 148px;
  height: 44px;
  margin: 0 auto;
  border: 1px solid #ccbfd6;
  background: transparent;
  color: #ccbfd6;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 42px;
  cursor: pointer;
}

.core-advantages__pager {
  display: flex;
  align-items: flex-start;
  width: 1240px;
  margin: 50px auto 0;
  padding-left: 1075px;
  color: #7c32ae;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-weight: 400;
}

.core-advantages__pager-current {
  width: 28px;
  height: 28px;
  color: #7c32ae;
  font-size: 47px;
  line-height: 28px;
}

.core-advantages__pager-split {
  width: 15px;
  height: 28px;
  margin-top: 7px;
  color: #7c32ae;
  font-size: 27px;
  line-height: 28px;
  text-align: center;
}

.core-advantages__pager-total {
  width: 16px;
  height: 28px;
  margin-top: 7px;
  color: #7c32ae;
  font-size: 27px;
  line-height: 28px;
}

.core-advantages__pager-prev,
.core-advantages__pager-next {
  margin-top: 12px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.core-advantages__pager-prev {
  margin-right: 20px;
}

.core-advantages__pager-next {
  margin-left: 20px;
}

.core-advantages__pager-arrow {
  display: block;
  width: 29px;
  height: 17px;
}
</style>
