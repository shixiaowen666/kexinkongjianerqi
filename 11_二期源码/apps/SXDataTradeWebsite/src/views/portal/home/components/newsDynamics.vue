<!--
  标题：         newsDynamics.vue
  功能：         首页新闻动态
  说明：         与核心优势中间卡片同宽 1240，左标题、头条、紫底列表、右侧三张卡片
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-06-30
  修改记录：
  修改人：       沈鑫
  - 2026-10-27：新闻动态整块改为 1240，对齐上方中间卡片
  - 2026-10-27：竖排标题字号对齐核心优势，中英文之间加分隔线
  - 2026-10-27：竖排标题左边缘与核心优势标题、中间卡片对齐
  - 2026-10-27：标题中间竖线贴顶
  - 2026-10-28：查看更多放到标题列底部，与新闻块底对齐，并使用 24×24 Logo
  - 2026-10-28：查看更多角标改为等腰三角形
  - 2026-10-28：查看更多文字右侧使用 Vector 64 箭头，5.07×10.5
  - 2026-10-28：右侧日期块相对封面定位，贴顶并向右凸出 40
  - 2026-10-28：日期块背景改用设计稿渐变图
  - 2026-10-29：查看更多与条目统一进系统公告列表 / 详情
  - 2026-10-29：头条图横向轮播，动画与党建一致；当前点 18×9
  - 2026-10-29：遮罩改紫渐变 742×207，文案上移，指示点单独右下
  - 2026-11-04：紫底列表分割线改为伪元素并左右各收进 28px，长度与行内内容对齐；列表紫底背景色上方叠加设计稿渐变图 news-dynamics-bg.png
  -->
<template>
  <section class="news-dynamics">
    <div class="news-dynamics__label">
      <div class="news-dynamics__label-head">
        <span class="news-dynamics__label-zh">新闻动态</span>
        <i class="news-dynamics__label-bar"></i>
        <span class="news-dynamics__label-en">NEWS INFORMATION</span>
      </div>
      <router-link class="news-dynamics__more" to="/portal/notice">
        <img class="news-dynamics__more-logo" :src="moreLogo" alt="" />
        <i class="news-dynamics__more-arrow"></i>
        <span class="news-dynamics__more-text">查看更多</span>
        <img class="news-dynamics__more-chevron" :src="moreChevron" alt="" />
      </router-link>
    </div>

    <div class="news-dynamics__primary">
      <article class="news-dynamics__hero" @click="handleOpen(currentHeadline.id)">
        <div class="news-dynamics__viewport">
          <div class="news-dynamics__track" :style="{ transform: `translateX(-${headlineIndex * 100}%)` }">
            <img v-for="item in headlines" :key="item.id" class="news-dynamics__hero-img" :src="newsImage" :alt="item.title" />
          </div>
        </div>
        <div class="news-dynamics__hero-mask">
          <div class="news-dynamics__hero-copy">
            <span class="news-dynamics__badge">头条新闻</span>
            <Transition name="news-caption" mode="out-in">
              <h3 :key="currentHeadline.id" class="news-dynamics__hero-title">{{ currentHeadline.title }}</h3>
            </Transition>
            <Transition name="news-caption" mode="out-in">
              <p :key="currentHeadline.id" class="news-dynamics__hero-desc">{{ currentHeadline.desc }}</p>
            </Transition>
          </div>
          <span class="news-dynamics__dots">
            <button
              v-for="(item, index) in headlines"
              :key="item.id"
              type="button"
              class="news-dynamics__dot"
              :class="{ 'is-active': index === headlineIndex }"
              :aria-label="`第${index + 1}条头条`"
              @click.stop="handleHeadline(index)"
            ></button>
          </span>
        </div>
      </article>

      <ul class="news-dynamics__list">
        <li v-for="item in briefList" :key="item.id" class="news-dynamics__row" @click="handleOpen(item.id)">
          <span class="news-dynamics__date">
            <span class="news-dynamics__day">{{ item.day }}</span>
            <span class="news-dynamics__month">{{ item.month }}</span>
          </span>
          <span class="news-dynamics__row-title">{{ item.title }}</span>
        </li>
      </ul>
    </div>

    <div class="news-dynamics__side">
      <article v-for="item in sideList" :key="item.id" class="news-dynamics__card" @click="handleOpen(item.id)">
        <div class="news-dynamics__cover">
          <img :src="newsImage" alt="" />
          <span class="news-dynamics__stamp">
            <span class="news-dynamics__stamp-day">{{ item.day }}</span>
            <span class="news-dynamics__stamp-month">{{ item.month }}</span>
          </span>
        </div>
        <h3 class="news-dynamics__card-title">{{ item.title }}</h3>
        <p class="news-dynamics__card-desc">{{ item.desc }}</p>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts" name="NewsDynamics">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import newsImage from '@/assets/images/news-placeholder.png';
import moreLogo from '@/assets/images/news-more-logo.png';
import moreChevron from '@/assets/images/news-more-chevron.png';

interface NewsBrief {
  id: number;
  day: string;
  month: string;
  title: string;
}

interface NewsHeadline extends NewsBrief {
  desc: string;
}

const router = useRouter();
const headlineIndex = ref(0);
let headlineTimer = 0;

const headlines: NewsHeadline[] = [
  {
    id: 1,
    day: '02',
    month: '2026-04',
    title: '山西数据要素流通交易可信数据空间建设项目监理服务',
    desc: '山西数据要素流通交易可信数据空间建设项目监理服务采购包2026年3月20日完成询价采购工作，现将评审结果公示如下'
  },
  {
    id: 2,
    day: '08',
    month: '2026-04',
    title: '"数据要素"三年行动计划（2024-2026年）',
    desc: '山西数据要素流通交易可信数据空间建设项目一期已完成主体架构及核心功能开发，现正进行系统测试与优化工作。'
  },
  {
    id: 3,
    day: '13',
    month: '2026-03',
    title: '山西数据要素流通交易可信数据空间建设项目取得进展',
    desc: '山西数据要素流通交易可信数据空间建设项目取得进展，将建立安全高效的数据交易平台。'
  },
  {
    id: 4,
    day: '21',
    month: '2026-05',
    title: '推动数据有序流通交易，构建规范高效数据交易体系',
    desc: '山西数据交易中心揭牌成立，标志着我省在数据要素市场化配置改革道路上迈出重要一步。'
  }
];

const briefList: NewsBrief[] = [
  {
    id: 11,
    day: '02',
    month: '2026-04',
    title: '聚焦气象、能源(电力)专区，山西数据交易中心举办2025年聚焦气象、能源(电力)专区，山西数据交易中心举办2025年...'
  },
  {
    id: 12,
    day: '02',
    month: '2026-04',
    title: '聚焦气象、能源(电力)专区，山西数据交易中心举办2025年聚焦气象、能源(电力)专区，山西数据交易中心举办2025年...'
  },
  {
    id: 13,
    day: '02',
    month: '2026-04',
    title: '聚焦气象、能源(电力)专区，山西数据交易中心举办2025年聚焦气象、能源(电力)专区，山西数据交易中心举办2025年...'
  }
];

const sideList: NewsHeadline[] = [
  {
    id: 21,
    day: '02',
    month: '2026-04',
    title: '山西数据要素流通交易可信数据空间建...',
    desc: '山西数据要素流通交易可信数据空间建设项目数据中心机柜租赁及通信线路服务采购成交结果公示'
  },
  {
    id: 22,
    day: '02',
    month: '2026-04',
    title: '山西数据要素流通交易可信数据空间建...',
    desc: '山西数据要素流通交易可信数据空间建设项目数据中心机柜租赁及通信线路服务采购成交结果公示'
  },
  {
    id: 23,
    day: '02',
    month: '2026-04',
    title: '山西数据要素流通交易可信数据空间建...',
    desc: '山西数据要素流通交易可信数据空间建设项目数据中心机柜租赁及通信线路服务采购成交结果公示'
  }
];

const currentHeadline = computed(() => headlines[headlineIndex.value]);

/** 切换头条并重置自动轮播 */
const handleHeadline = (index: number) => {
  headlineIndex.value = index;
  resetHeadlineTimer();
};

/** 打开公告详情 */
const handleOpen = (id: number) => {
  router.push(`/portal/notice/detail?id=${id}`);
};

const resetHeadlineTimer = () => {
  window.clearInterval(headlineTimer);
  headlineTimer = window.setInterval(() => {
    headlineIndex.value = (headlineIndex.value + 1) % headlines.length;
  }, 4000);
};

onMounted(() => {
  resetHeadlineTimer();
});

onUnmounted(() => {
  window.clearInterval(headlineTimer);
});
</script>

<style lang="scss" scoped>
.news-dynamics {
  display: flex;
  align-items: stretch;
  width: 1240px;
  margin: 122px auto 96px;
}

.news-dynamics__label {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  align-items: flex-start;
  justify-content: space-between;
  width: 112px;
  padding: 0;
  box-sizing: border-box;
}

.news-dynamics__label-head {
  display: flex;
  align-items: flex-start;
}

.news-dynamics__label-zh {
  color: #262626;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 26px;
  font-weight: 700;
  line-height: 28px;
  writing-mode: vertical-rl;
}

.news-dynamics__label-bar {
  width: 2px;
  height: 44px;
  margin: 0 8px;
  background: #7466a3;
  flex-shrink: 0;
}

.news-dynamics__label-en {
  color: #666666;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 18px;
  writing-mode: vertical-rl;
}

.news-dynamics__primary {
  width: 742px;
  flex-shrink: 0;
}

.news-dynamics__hero {
  position: relative;
  width: 742px;
  height: 486px;
  overflow: hidden;
  cursor: pointer;
}

.news-dynamics__viewport {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.news-dynamics__track {
  display: flex;
  width: 100%;
  height: 100%;
  transition: transform 0.5s ease;
}

.news-dynamics__hero-img {
  display: block;
  flex: 0 0 100%;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.news-dynamics__hero-mask {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  box-sizing: border-box;
  width: 742px;
  height: 207px;
  padding: 28px 24px 20px;
  background: linear-gradient(180deg, rgba(114, 37, 166, 0) 0%, rgba(114, 37, 166, 0.57) 57%, #7225a6 100%);
}

.news-dynamics__hero-copy {
  width: 620px;
}

.news-dynamics__badge {
  display: inline-block;
  margin-bottom: 10px;
  padding: 2px 8px;
  background: #7c32ae;
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
}

.news-dynamics__hero-title {
  margin: 0;
  overflow: hidden;
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 18px;
  font-weight: 500;
  line-height: 26px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.news-dynamics__hero-desc {
  width: 100%;
  margin: 8px 0 0;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.9);
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 13px;
  font-weight: 400;
  line-height: 20px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.news-dynamics__dots {
  position: absolute;
  right: 24px;
  bottom: 20px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.news-dynamics__dot {
  width: 9px;
  height: 9px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.45);
  cursor: pointer;
  transition:
    width 0.3s ease,
    background-color 0.3s ease;

  &.is-active {
    width: 18px;
    background: #ffffff;
  }
}

.news-caption-enter-active,
.news-caption-leave-active {
  transition: opacity 0.35s ease;
}

.news-caption-enter-from,
.news-caption-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .news-dynamics__track,
  .news-dynamics__dot,
  .news-caption-enter-active,
  .news-caption-leave-active {
    transition: none;
  }
}

.news-dynamics__list {
  display: flex;
  flex-direction: column;
  width: 742px;
  height: 354px;
  margin: 28px 0 0;
  padding: 0;
  list-style: none;
  /* 紫底背景色之上再叠加设计稿渐变图（图片盖在背景色上方） */
  background: #7c32ae url('@/assets/images/news-dynamics-bg.png') center center / 100% 100% no-repeat;
}

.news-dynamics__row {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  min-height: 0;
  padding: 0 28px;
  cursor: pointer;

  /* 分割线收进左右内边距，长度与行内文字内容对齐，不再通铺整块紫底 */
  &::after {
    content: '';
    position: absolute;
    right: 28px;
    bottom: 0;
    left: 28px;
    height: 1px;
    background: rgba(255, 255, 255, 0.35);
  }

  &:last-child::after {
    display: none;
  }

  &:hover .news-dynamics__row-title {
    color: #fbdc92;
  }
}

.news-dynamics__date {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 92px;
  color: #ffffff;
}

.news-dynamics__day {
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 28px;
  font-weight: 500;
  line-height: 32px;
}

.news-dynamics__month {
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
}

.news-dynamics__row-title {
  flex: 1;
  overflow: hidden;
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 26px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.news-dynamics__side {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 356px;
  margin-left: 30px;
  flex-shrink: 0;
}

.news-dynamics__card {
  cursor: pointer;
}

.news-dynamics__cover {
  position: relative;
  width: 356px;
  height: 187px;

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.news-dynamics__stamp {
  position: absolute;
  bottom: 20px;
  right: -20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 62px;
  height: 62px;
  background-color: #5a2d9b;
  background-image: url('@/assets/images/news-date-bg.png');
  background-repeat: no-repeat;
  background-position: center center;
  background-size: 100% 100%;
  color: #ffffff;
  text-align: center;
}

.news-dynamics__stamp-day {
  display: block;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 500;
  line-height: 20px;
}

.news-dynamics__stamp-month {
  display: block;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 10px;
  font-weight: 400;
  line-height: 14px;
}

.news-dynamics__card-title {
  margin: 11px 0 0;
  overflow: hidden;
  color: #404040;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 20px;
  font-weight: 500;
  line-height: 25px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.news-dynamics__card-desc {
  margin: 6px 0 0;
  overflow: hidden;
  color: #8c8c8c;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.news-dynamics__more {
  position: relative;
  box-sizing: border-box;
  width: 98.5px;
  height: 70px;
  margin-top: auto;
  border-left: 1px dashed #999999;
  border-bottom: 1px dashed #999999;
  text-decoration: none;
}

.news-dynamics__more-logo {
  position: absolute;
  top: -24px;
  left: -11px;
  display: block;
  width: 24px;
  height: 24px;
}

.news-dynamics__more-arrow {
  position: absolute;
  top: 59px;
  left: 5px;
  width: 6px;
  height: 6px;
  background-color: #7225a6;
  clip-path: polygon(0 0, 100% 100%, 0 100%);
}

.news-dynamics__more-text {
  position: absolute;
  top: 37px;
  left: 23px;
  color: #999999;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 25px;
  white-space: nowrap;
}

.news-dynamics__more-chevron {
  position: absolute;
  top: 45px;
  left: 86px;
  display: block;
  width: 5.07px;
  height: 10.5px;
}
</style>
