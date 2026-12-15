<!--
  标题：      HeroBanner.vue
  功能：      首页 Hero 区，根据 websiteStore 当前激活场景的 Banner 列表自动轮播
  说明：      默认展示「首页」场景（bannerType=1）的 Banner；空数据时回退为原静态文案，
              保证视觉不空白；切换场景后由 store 统一驱动，本组件只关注当前激活场景
  当前版本：  1.1
  创建信息：  Created by 黄斌斌
  修改记录：
              CodeBuddy - 2026-09-21：替换为基于 el-carousel 的多 Banner 轮播，接入 websiteStore
-->
<template>
  <section class="hero-banner">
    <!-- 加载中或无 Banner 时回退静态内容，保持首屏视觉 -->
    <div v-if="!activeBanners.length" class="hero-banner__fallback" :style="{ backgroundImage: `url(${bannerBg})` }">
      <div class="hero-banner__content">
        <div class="hero-banner__title">释放数据价值 驱动数字经济</div>
        <div class="hero-banner__desc">国家级数据要素流通基础设施 · 山西枢纽构建安全、高效、可信的数据交易生态</div>
        <button class="hero-banner__btn" type="button" @click="handleEnter">
          <span>进入交易大厅</span>
          <img class="hero-banner__arrow" :src="goDataIcon" alt="" />
        </button>
      </div>
    </div>

    <!-- 有 Banner 时展示轮播 -->
    <el-carousel
      v-else
      class="hero-banner__carousel"
      height="1037px"
      :interval="5000"
      arrow="always"
      indicator-position="outside"
      :autoplay="true"
      :pause-on-hover="true"
    >
      <el-carousel-item v-for="item in activeBanners" :key="item.bannerId">
        <a class="hero-banner__slide" :href="item.ossIdFileUrl" target="_blank" rel="noopener">
          <img class="hero-banner__slide-img" :src="item.ossIdFileUrl" :alt="item.bannerName" loading="lazy" />
          <div class="hero-banner__content">
            <div class="hero-banner__title">释放数据价值 驱动数字经济</div>
            <div class="hero-banner__desc">把握数据要素时代机遇，共筑可信数据流通生态</div>
            <button class="hero-banner__btn" type="button" @click.stop.prevent="handleEnter">
              <span>进入交易大厅</span>
              <img class="hero-banner__arrow" :src="goDataIcon" alt="" />
            </button>
          </div>
        </a>
      </el-carousel-item>
    </el-carousel>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue';
import { storeToRefs } from 'pinia';
import bannerBg from '@/assets/images/bannerBg.png';
import goDataIcon from '@/assets/icons/svg/goDataIcon.svg';
import { useWebsiteStore, type BannerScene as SceneValue } from '@/store/modules/website';

const router = useRouter();

const websiteStore = useWebsiteStore();
const { activeBanners, activeScene } = storeToRefs(websiteStore);

/** 默认进入时切换到「首页」场景并按需加载 Banner */
const ensureSceneLoaded = async (scene: SceneValue) => {
  if (websiteStore.activeScene !== scene) {
    websiteStore.setActiveScene(scene);
  }
  await websiteStore.loadBanners(scene);
};

onMounted(() => {
  // 首页组件对应 bannerType=1（首页 Banner）
  ensureSceneLoaded(1);
});

/** 监听激活场景变化：若数据未加载则按需补拉（兼容父级切换场景） */
watch(activeScene, (scene) => {
  if (websiteStore.bannerMap[scene].length === 0 && !websiteStore.loadingMap[scene]) {
    websiteStore.loadBanners(scene);
  }
});

/** 离开首页时清理：避免下次进入残留旧场景，并释放 loading 状态 */
onBeforeUnmount(() => {
  websiteStore.loadingMap[1] = false;
});

const PORTAL_PORT_BY_WEBSITE_PORT: Record<string, string> = {
  '20088': '20086',
  '30088': '30086'
};

const handleEnter = () => {
  const portalPort = PORTAL_PORT_BY_WEBSITE_PORT[window.location.port];
  if (!portalPort) {
    router.push('/trade-hall');
    return;
  }

  window.location.assign(`${window.location.protocol}//${window.location.hostname}:${portalPort}/trade-hall`);
};
</script>

<style lang="scss" scoped>
.hero-banner {
  position: relative;
  width: 100%;
  height: 1037px;
  box-sizing: border-box;
  overflow: hidden;

  &__fallback {
    width: 100%;
    height: 100%;
    background-repeat: no-repeat;
    background-position: center top;
    background-size: cover;
  }

  &__carousel {
    width: 100%;
    height: 100%;

    // 让轮播指示器落在 banner 内部而非底部外
    :deep(.el-carousel__indicators--outside) {
      bottom: 24px;
    }
  }

  &__slide {
    display: block;
    width: 100%;
    height: 100%;
    text-decoration: none;
    cursor: pointer;
  }

  &__slide-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__content {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    margin: 0 auto;
    padding: 239px 40px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    box-sizing: border-box;
  }

  &__title {
    margin: 0 0 85px;
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 62px;
    color: #ffffff;
    line-height: 68px;
  }

  &__desc {
    margin: 0 0 142px;
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 32px;
    color: #ffffff;
    line-height: 28px;
  }

  &__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 180px;
    height: 56px;
    padding: 0;
    border: none;
    border-radius: 12px;
    background: #177fff;
    font-size: 16px;
    font-weight: normal;
    color: #ffffff;
    cursor: pointer;
    transition: background 0.2s;

    &:hover {
      background: #0f6fe0;
    }
  }

  &__arrow {
    width: 20px;
    height: auto;
    object-fit: contain;
  }
}

@media (max-width: 1400px) {
  .hero-banner__desc {
    font-size: 28px;
  }
}

@media (max-width: 768px) {
  .hero-banner__content {
    padding-top: 120px;
  }

  .hero-banner__title {
    margin-bottom: 40px;
    font-size: 32px;
    white-space: normal;
  }

  .hero-banner__desc {
    font-size: 16px;
    white-space: normal;
    line-height: 1.6;
  }
}
</style>
