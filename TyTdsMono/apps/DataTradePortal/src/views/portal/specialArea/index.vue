<!--
  标题：   index.vue
  功能：   特色专区-页面
  说明：   顶部 Banner 区使用 websiteStore 中 bannerType=2（特色专区）的轮播图；
           没有可用 Banner 时回退为原 banner.png，保证首屏不空白。
  当前版本：1.1
  开发信息：Created by 李春雷 2026-07-22
  修改记录：
            CodeBuddy - 2026-09-21：顶部静态 Banner 改为 el-carousel 轮播，接入 websiteStore
  修改人：       沈鑫
            CodeBuddy -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
-->
<template>
  <div class="sector-page">
    <!-- 顶部 Banner 区：轮播 / 回退静态 -->
    <div class="page-header">
      <el-carousel
        v-if="activeBanners.length"
        class="page-header__carousel"
        height="559px"
        :interval="5000"
        arrow="always"
        indicator-position="outside"
        :autoplay="true"
        :pause-on-hover="true"
      >
        <el-carousel-item v-for="item in activeBanners" :key="item.bannerId">
          <a class="page-header__slide" :href="item.ossIdFileUrl" target="_blank" rel="noopener">
            <img class="page-header__slide-img" :src="item.ossIdFileUrl" :alt="item.bannerName" loading="lazy" />
            <div class="page-header__overlay">
              <div class="header-title">特色专区</div>
              <div class="header-desc">汇聚七大行业特色数据，精准匹配您的业务需求</div>
            </div>
          </a>
        </el-carousel-item>
      </el-carousel>

      <!-- 回退：原静态 banner.png -->
      <div v-else class="page-header__fallback">
        <div class="header-title">特色专区</div>
        <div class="header-desc">汇聚七大行业特色数据，精准匹配您的业务需求</div>
      </div>
    </div>

    <div class="card-grid-wrap">
      <div
        v-for="(item, index) in areaList"
        :key="item.zoneId"
        :class="['sector-card', index % 2 === 0 ? 'sector-card--img-left' : 'sector-card--img-right']"
      >
        <img :src="item.backgroundUrl" class="card-header-image" />
        <div class="card-content">
          <div class="card-content__title">
            <img :src="specialIcons[index % specialIcons.length]" width="32" />
            <div class="card-title">{{ item.zoneTitle }}</div>
          </div>
          <div class="card-desc">{{ item.zoneDesc }}</div>
          <div class="card-btn">
            <el-button type="primary" class="btn-primary" @click="goSector(item.zoneId)">进入专区</el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { getSpecialZoneList } from '@/api/portal/specialArea';
import type { RemoteSpecialZoneVo } from '@/api/portal/specialArea/types';
import { useWebsiteStore, type BannerScene as SceneValue } from '@/store/modules/website';
import icon1 from '@/assets/images/specialArea/special-icon-1.svg';
import icon2 from '@/assets/images/specialArea/special-icon-2.svg';
import icon3 from '@/assets/images/specialArea/special-icon-3.svg';
import icon4 from '@/assets/images/specialArea/special-icon-4.svg';
import icon5 from '@/assets/images/specialArea/special-icon-5.svg';
import icon6 from '@/assets/images/specialArea/special-icon-6.svg';
import icon7 from '@/assets/images/specialArea/special-icon-7.svg';

const router = useRouter();

const specialIcons = [icon1, icon2, icon3, icon4, icon5, icon6, icon7];

const areaList = ref<RemoteSpecialZoneVo[]>([]);
const loading = ref(false);

const fetchList = async () => {
  loading.value = true;
  try {
    const res = await getSpecialZoneList({
      publishStatus: '1', // 只查已发布
      pageNum: 1,
      pageSize: 100
    });
    areaList.value = res.rows ?? [];
  } finally {
    loading.value = false;
  }
};

const websiteStore = useWebsiteStore();
const { activeBanners, activeScene } = storeToRefs(websiteStore);

/** 切换到「特色专区」场景（bannerType=2）并按需加载 */
const ensureSceneLoaded = async (scene: SceneValue) => {
  if (websiteStore.activeScene !== scene) {
    websiteStore.setActiveScene(scene);
  }
  await websiteStore.loadBanners(scene);
};

onMounted(() => {
  // 列表数据
  fetchList();
  // 顶部 banner 走「特色专区」场景（bannerType=2）
  ensureSceneLoaded(2);
});

/** 监听激活场景变化：缓存为空时按需补拉（兼容父级切换场景） */
watch(activeScene, (scene) => {
  if (websiteStore.bannerMap[scene].length === 0 && !websiteStore.loadingMap[scene]) {
    websiteStore.loadBanners(scene);
  }
});

// 跳转到专区详情
const goSector = (zoneId: number) => {
  router.push({ name: 'SpecialAreaDetail', query: { zoneId } });
};
</script>

<style scoped lang="scss">
.sector-page {
  background-color: #f8f5fe;
  min-height: 100vh;
}

.card-grid-wrap {
  width: 100%;
  margin: 0 auto;
  // padding: 0 24px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin-bottom: 24px;
}

// 顶部 Banner 区
.page-header {
  position: relative;
  width: 100%;
  height: 559px;
  overflow: hidden;
  background: url('@/assets/images/specialArea/banner.png') no-repeat;
  background-size: 100% 100%;

  &__carousel {
    width: 100%;
    height: 100%;
  }

  &__slide {
    display: block;
    width: 100%;
    height: 100%;
    text-decoration: none;
  }

  &__slide-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__overlay {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    padding: 10% 0 0 20%;
    box-sizing: border-box;
  }

  &__fallback {
    width: 100%;
    height: 100%;
    padding: 10% 0 0 20%;
    box-sizing: border-box;
  }

  .header-title {
    font-weight: bold;
    font-size: 58px;
    color: #262626;
  }

  .header-desc {
    font-size: 18px;
    color: #404040;
    margin-top: 70px;
  }
}

.sector-card {
  display: flex;
  align-items: stretch;
  width: 100%;
  padding: 80px 18%;
  background: #ffffff;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  gap: 48px;
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease;

  &:hover {
    transform: scale(1.02);
    box-shadow: 0 12px 32px rgba(124, 50, 174, 0.12);
  }

  // 默认：图片在左
  &--img-left {
    flex-direction: row;
    background-color: #ffffff;
  }

  // 交替：图片在右
  &--img-right {
    flex-direction: row-reverse;
    background-color: #f8f5fe;
  }

  .card-header-image {
    width: 50%;
    aspect-ratio: 4 / 2;
    height: auto;
    flex-shrink: 0;
    object-fit: cover;
    border-radius: 12px;
  }

  .card-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 24px;
    .card-content__title {
      display: flex;
      gap: 12px;
      margin-bottom: 22px;
    }
  }

  .card-title {
    font-weight: bold;
    font-size: 32px;
    color: #000000;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .card-desc {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 18px;
    color: #404040;
    line-height: 28px;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
  }

  .card-btn {
    margin-top: 24px;
    font-family: Inter, Inter;
    font-weight: 400;
    font-size: 20px;
    color: #7c32ae;
    cursor: pointer;

    .btn-primary {
      width: 154px;
      height: 52px;
      padding: 0;
      font-size: 16px;
      line-height: 52px;
    }

    :hover {
      opacity: 0.8;
    }
  }
}

.summary {
  margin: 45px 0 60px;
  .summary-title {
    height: 70px;
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: 500;
    font-size: 50px;
    color: #262626;
    line-height: 70px;
    text-align: center;
  }
  .summary-label {
    margin-top: 17px;
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: bold;
    font-size: 18px;
    color: #262626;
    line-height: 28px;
    text-align: center;
  }
}

@media (max-width: 1200px) {
  .card-grid-wrap {
    padding: 0 20px;
  }

  .sector-card .card-content {
    padding: 24px 36px;
  }

  .sector-card .card-title {
    font-size: 28px;
  }
}

@media (max-width: 768px) {
  .card-grid-wrap {
    padding: 0 16px;
  }

  .sector-page {
    .page-header,
    .page-header__carousel,
    .page-header__fallback {
      height: 320px;
    }

    .page-header .header-title,
    .page-header__fallback .header-title {
      font-size: 36px;
    }

    .page-header .header-desc,
    .page-header__fallback .header-desc {
      margin-top: 24px;
      font-size: 14px;
    }
  }

  .sector-card {
    flex-direction: column !important;
  }

  .sector-card .card-header-image {
    width: 100%;
    height: auto;
    min-height: unset;
    aspect-ratio: 16 / 9;
  }

  .sector-card .card-content {
    padding: 28px 20px;
  }

  .sector-card .card-title {
    font-size: 28px;
  }

  .sector-card .card-desc {
    font-size: 16px;
  }
}

.btn-primary {
  background-color: #7c32ae;
  color: #fff;
}
</style>
