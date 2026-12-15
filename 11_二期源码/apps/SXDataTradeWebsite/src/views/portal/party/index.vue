<!--
  标题：         index.vue
  功能：         党建页
  说明：         党建背景图，顶栏叠在图上
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-06-30
  修改记录：
  修改人：       沈鑫
    -  2026-06-30：[修改内容]
  - 2026-10-26：党建背景换成设计稿图，高度 1520
  - 2026-10-27：党建上方标题、横幅和头条文案按设计稿字号用边距排布
  - 2026-10-27：党建背景改为一张，宽 1920、高 2967
  - 2026-10-27：党建中间内容宽 1446，与系统公告中间栏一致
  - 2026-10-28：党建动态查看更多箭头换成设计稿图标，20×20
  - 2026-10-27：党建动态标题、配图和列表按设计稿尺寸排布
  - 2026-10-27：党建动态白底高 699，三张小图贴住大图
  - 2026-10-28：头条轮播红条 654×52，当前页圆点 29×13，图片横向切换
  - 2026-10-28：头条图和红条之间的白边去掉，红条上移盖住接缝
  - 2026-10-29：党建列表进系统公告详情，查看更多仍进系统公告列表
  - 2026-11-04：党建动态标题下方按设计稿新增「2026山西两会」副标题；副标题改为绝对定位叠在标题图上，不单独占行，左右横线与副标题对齐；取消副标题底色与斜切，仅保留文字；副标题限制在标题图宽度内，超出省略显示
 -->
<template>
  <div class="party-page">
    <section class="party-banner" aria-label="党建">
      <h1 class="party-banner__title">加快建设现代化新山西</h1>
      <p class="party-banner__slogan">把握精髓要义 凝聚奋进力量</p>
      <div class="party-banner__headline">
        <img class="party-banner__badge" :src="headlineBadge" alt="头条" />
        <div class="party-banner__copy">
          <h2 class="party-banner__headline-title">深入学习贯彻习近平总书记“七一”重要讲话精神，习近平党建思想</h2>
          <p class="party-banner__headline-desc">习近平:在庆祝中国共产党成立105周年大会上的讲话</p>
        </div>
      </div>

      <div class="party-main">
        <div class="party-feature">
          <div class="party-feature__media">
            <div class="party-feature__viewport">
              <div class="party-feature__track" :style="{ transform: `translateX(-${featureIndex * 100}%)` }">
                <img v-for="slide in featureSlides" :key="slide.title" class="party-feature__cover" :src="newsImage" :alt="slide.title" />
              </div>
            </div>
            <div class="party-feature__caption" @click="handleOpenDetail(featureIndex + 1)">
              <Transition name="party-caption" mode="out-in">
                <span :key="featureIndex" class="party-feature__caption-text">{{ featureSlides[featureIndex].title }}</span>
              </Transition>
              <span class="party-feature__dots">
                <button
                  v-for="(slide, index) in featureSlides"
                  :key="slide.title"
                  type="button"
                  class="party-feature__pager"
                  :class="{ 'is-active': index === featureIndex }"
                  :aria-label="`第${index + 1}张`"
                  @click="handleFeature(index)"
                ></button>
              </span>
            </div>
          </div>
          <ul class="party-feature__list">
            <li v-for="(item, index) in featureList" :key="`feature-${index}`" class="party-feature__item" @click="handleOpenDetail(index + 1)">
              <i class="party-feature__dot"></i>
              <span class="party-feature__text">{{ item }}</span>
            </li>
          </ul>
        </div>

        <div class="party-dynamics">
          <div class="party-dynamics__head">
            <i class="party-dynamics__line party-dynamics__line--left"></i>
            <!-- 标题图容器：副标题用绝对定位叠在标题图底部，不额外占行高 -->
            <div class="party-dynamics__title">
              <img class="party-dynamics__logo" :src="dynamicsLogo" alt="党建动态" />
              <span class="party-dynamics__sub">2026山西两会</span>
            </div>
            <div class="party-dynamics__aside">
              <router-link class="party-dynamics__more" to="/portal/notice">
                <span>查看更多</span>
                <img class="party-dynamics__more-icon" :src="moreArrow" alt="" />
              </router-link>
              <i class="party-dynamics__line party-dynamics__line--right"></i>
            </div>
          </div>
          <div class="party-dynamics__body">
            <div class="party-dynamics__panel">
              <ul class="party-dynamics__list">
                <li
                  v-for="(item, index) in dynamicsList"
                  :key="`dynamics-${index}`"
                  class="party-dynamics__item"
                  @click="handleOpenDetail(index + 101)"
                >
                  <i class="party-feature__dot"></i>
                  <span class="party-feature__text">{{ item }}</span>
                </li>
              </ul>
            </div>
            <div class="party-dynamics__gallery">
              <div class="party-dynamics__deco">
                <i class="party-dynamics__gold"></i>
                <i class="party-dynamics__red"></i>
              </div>
              <img class="party-dynamics__photo" :src="newsImage" alt="" />
              <div class="party-dynamics__thumbs">
                <img :src="newsImage" alt="" />
                <img :src="newsImage" alt="" />
                <img :src="newsImage" alt="" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts" name="PortalParty">
import { onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import headlineBadge from '@/assets/images/party-headline-badge.png';
import dynamicsLogo from '@/assets/images/party-dynamics-logo.png';
import moreArrow from '@/assets/images/party-more-arrow.png';
import newsImage from '@/assets/images/news-placeholder.png';

const router = useRouter();

interface FeatureSlide {
  title: string;
}

const featureSlides: FeatureSlide[] = [
  { title: '习近平:前瞻布局和发展未来产业' },
  { title: '习近平:在庆祝中国共产党成立105周年大会上的讲话' },
  { title: '庆祝中国共产党成立105周年大会在京隆重举行' }
];

const featureIndex = ref(0);
let featureTimer = 0;

/** 切到指定头条图 */
const handleFeature = (index: number) => {
  featureIndex.value = index;
};

/** 党建条目进系统公告详情 */
const handleOpenDetail = (id: number) => {
  router.push(`/portal/notice/detail?id=${id}`);
};

onMounted(() => {
  featureTimer = window.setInterval(() => {
    featureIndex.value = (featureIndex.value + 1) % featureSlides.length;
  }, 4000);
});

onUnmounted(() => {
  window.clearInterval(featureTimer);
});

const featureList = [
  '习近平出席国家科学技术奖励大会两院院士大会中国科协第十一次全国代表大会并发表重要讲话',
  '庆祝中国共产党成立105周年大会在京隆重举行',
  '习近平:在庆祝中国共产党成立105周年大会上的讲话',
  '中共中央政治局召开会议 研究部署防汛抗旱工作 习近平主持会议',
  '习近平:前瞻布局和发展未来产业',
  '《求是》杂志发表习近平总书记重要文章《坚强组织做大实体经济》',
  '在“五一”国际劳动节到来之际习近平向全国广大劳动群众致以节日祝贺和诚挚慰问',
  '习近平:着力提高防范应对自然灾害能力切实维护人民群众生命财产安全'
];

const dynamicsList = [
  '山西省第十四届人民代表大会第五次会议主席团和秘书长名单',
  '山西省第十四届人民代表大会第五次会议议程',
  '山西省第十四届人民代表大会第五次会议主席团常务主席名单',
  '山西省第十四届人民代表大会第五次会议副秘书长名单',
  '庆祝中国共产党成立105周年大会在京隆重举行',
  '习近平:在庆祝中国共产党成立105周年大会上的讲话',
  '中共中央政治局召开会议 研究部署防汛抗旱工作',
  '习近平出席国家科学技术奖励大会两院院士大会中国科协第十一次全国代表大会并发表重要讲话',
  '庆祝中国共产党成立105周年大会在京隆重举行'
];
</script>

<style lang="scss" scoped>
.party-page {
  width: 100%;
  height: 2967px;
  background: #b70c1b url('@/assets/images/party-bg.png') center top / 1920px 2967px no-repeat;
}

.party-banner {
  box-sizing: border-box;
  width: 100%;
  padding-top: 357px;
}

.party-banner__title {
  margin: 0;
  color: #e8271b;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 60px;
  font-weight: 700;
  line-height: 90px;
  text-align: center;
}

.party-banner__slogan {
  width: 577px;
  height: 53px;
  margin: 62px auto 0;
  background: linear-gradient(90deg, transparent 0%, #bf0000 60.53%, transparent 100%);
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 28px;
  font-weight: 700;
  line-height: 53px;
  text-align: center;
}

.party-banner__headline {
  display: flex;
  align-items: flex-start;
  margin: 469px 0 0 281px;
}

.party-banner__badge {
  display: block;
  flex-shrink: 0;
  width: 56px;
  height: 102px;
  margin: 12px 36px 0 0;
}

.party-banner__headline-title {
  margin: 0;
  color: #fbdc92;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 31px;
  font-weight: 700;
  line-height: 60px;
  white-space: nowrap;
}

.party-banner__headline-desc {
  margin: 30px 0 0;
  color: #fbdc92;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 22px;
  font-weight: 400;
  line-height: 33px;
  white-space: nowrap;
}

.party-main {
  width: 1446px;
  margin: 302px auto 0;
}

.party-feature {
  display: flex;
  align-items: flex-start;
}

.party-feature__media {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 654px;
  height: 443px;
  margin-left: 12px;
  overflow: hidden;
  background: #c00201;
}

.party-feature__viewport {
  overflow: hidden;
  flex: 1;
  height: 0;
  min-height: 0;
}

.party-feature__track {
  display: flex;
  width: 100%;
  height: 100%;
  transition: transform 0.5s ease;
}

.party-feature__cover {
  display: block;
  flex: 0 0 100%;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.party-feature__caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  height: 52px;
  margin-top: -2px;
  padding: 0 16px;
  background: linear-gradient(90deg, #c00201 0%, #fc5238 100%);
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 52px;
  cursor: pointer;
}

.party-feature__caption-text {
  overflow: hidden;
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.party-caption-enter-active,
.party-caption-leave-active {
  transition: opacity 0.35s ease;
}

.party-caption-enter-from,
.party-caption-leave-to {
  opacity: 0;
}

.party-feature__dots {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 8px;
  margin-left: 16px;
}

.party-feature__pager {
  width: 13px;
  height: 13px;
  padding: 0;
  border: 0;
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.55);
  cursor: pointer;
  transition:
    width 0.3s ease,
    background-color 0.3s ease;
}

.party-feature__pager.is-active {
  width: 29px;
  background: #ffffff;
}

@media (prefers-reduced-motion: reduce) {
  .party-feature__track,
  .party-feature__pager,
  .party-caption-enter-active,
  .party-caption-leave-active {
    transition: none;
  }
}

.party-feature__list {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: space-between;
  height: 443px;
  margin: 0 16px 0 50px;
  padding: 13px 0;
  list-style: none;
}

.party-feature__item {
  display: flex;
  align-items: center;
  min-width: 0;
  height: 28px;
  cursor: pointer;
}

.party-feature__dot {
  flex-shrink: 0;
  width: 6px;
  height: 6px;
  margin-right: 13px;
  border-radius: 50%;
  background: #e61412;
}

.party-feature__text {
  overflow: hidden;
  color: #000000;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 18px;
  font-weight: 400;
  line-height: 28px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.party-dynamics {
  margin-top: 71px;
}

.party-dynamics__head {
  display: flex;
  align-items: flex-end;
  margin-left: 12px;
}

.party-dynamics__line {
  display: block;
  height: 2px;
  flex-shrink: 0;
}

.party-dynamics__line--left {
  width: 517px;
  margin-bottom: 21px;
  background: #f1402a;
}

/* 标题图容器：仅包裹 logo，作为副标题的定位父级，高度仍等于图片高度 */
.party-dynamics__title {
  position: relative;
  flex-shrink: 0;
}

.party-dynamics__logo {
  display: block;
  flex-shrink: 0;
  width: 393px;
  height: 134px;
  object-fit: contain;
}

/* 副标题「2026山西两会」：绝对定位叠在标题图底部，仅纯文字、无底色，不占额外行高；超出标题图宽度省略 */
.party-dynamics__sub {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 170px;
  height: 44px;
  overflow: hidden;
  color: #a32224;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 19px;
  font-weight: 700;
  line-height: 44px;
  white-space: nowrap;
  text-overflow: ellipsis;
  pointer-events: none;
  text-align: center;
  width: 190px;
}

.party-dynamics__aside {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-end;
  justify-content: flex-end;
  margin-bottom: 20px;
}

.party-dynamics__more {
  display: inline-flex;
  align-items: center;
  margin: 0 10px 8px 0;
  color: #c00201;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 19px;
  font-weight: 500;
  line-height: 28px;
  text-align: center;
  text-decoration: none;
}

.party-dynamics__more-icon {
  display: block;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  object-fit: contain;
}

.party-dynamics__line--right {
  width: 100%;
  background: #fcd291;
}

.party-dynamics__body {
  display: flex;
  flex-direction: column;
  margin-top: 70px;
}

.party-dynamics__panel {
  box-sizing: border-box;
  width: 930px;
  height: 699px;
  margin-left: 502px;
  background: #ffffff;
}

.party-dynamics__gallery {
  width: 930px;
  margin-top: -699px;
  margin-left: 11px;
}

.party-dynamics__deco {
  display: flex;
  align-items: flex-start;
  margin-bottom: -735px;
  margin-left: -94px;
}

.party-dynamics__gold {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  margin-top: 437px;
  margin-right: -24px;
  background: #f1c48d;
  z-index: 10;
}

.party-dynamics__red {
  width: 930px;
  height: 285px;
  margin-top: 450px;
  background: #f41111;
}

.party-dynamics__photo {
  display: block;
  width: 930px;
  height: 506px;
  object-fit: cover;
}

.party-dynamics__thumbs {
  display: flex;
  width: 930px;
  margin-top: -2px;

  img {
    display: block;
    width: 0;
    height: 195px;
    flex: 1;
    object-fit: cover;
  }
}

.party-dynamics__list {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-sizing: border-box;
  width: 431px;
  height: 699px;
  margin: 0 0 0 484px;
  padding: 44px 0 16px;
  list-style: none;
}

.party-dynamics__item {
  display: flex;
  align-items: center;
  min-width: 0;
  height: 28px;
  cursor: pointer;
}
</style>
