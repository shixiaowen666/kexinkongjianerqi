<!--
  标题：      index.vue
  功能：      新闻中心列表页
  说明：      展示政策法规、新闻资讯、通知公告，支持分类筛选；点击跳转独立详情路由
  修改人：    李春雷
  修改记录：
  修改人：        杨一良
    -  2026-09-08：列表摘要优先 newsSummary，为空时从 newsContent 抽纯文本并两行截断
              CodeBuddy - 2026-09-21：顶部 Banner 改为 el-carousel 轮播，接入 websiteStore（bannerType=3）
    -  2026-09-22：列表项右侧展示封面 coverImgFileUrl，无图或加载失败用默认图
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）；tabs 选中态背景改为左到右渐变（#7225A6 → #2E2EFF）；新闻列表 item hover 主题色改为 #5629CB
-->
<template>
  <div class="news-page">
    <!-- 顶部 Banner：轮播 / 回退静态 -->
    <section class="news-hero">
      <el-carousel
        v-if="activeBanners.length"
        class="news-hero__carousel"
        height="559px"
        :interval="5000"
        arrow="always"
        indicator-position="outside"
        :autoplay="true"
        :pause-on-hover="true"
      >
        <el-carousel-item v-for="item in activeBanners" :key="item.bannerId">
          <a class="news-hero__slide" :href="item.ossIdFileUrl" target="_blank" rel="noopener">
            <img class="news-hero__slide-img" :src="item.ossIdFileUrl" :alt="item.bannerName" loading="lazy" />
            <div class="news-hero__overlay">
              <div class="news-hero__title">新闻中心</div>
              <div class="news-hero__subtitle">关注山西可信数据空间最新动态，了解产业智能化最新成果</div>
            </div>
          </a>
        </el-carousel-item>
      </el-carousel>

      <!-- 回退：原静态 newsBanner.png -->
      <div v-else class="news-hero__fallback">
        <div class="news-hero__title">新闻中心</div>
        <div class="news-hero__subtitle">关注山西可信数据空间最新动态，了解产业智能化最新成果</div>
      </div>
    </section>

    <!-- 分类筛选 + 列表 -->
    <div class="news-tabs-wrap">
      <div class="news-tabs">
        <button
          v-for="tab in categories"
          :key="tab.key"
          type="button"
          :class="['news-tabs__item', { 'news-tabs__item--active': activeCategory === tab.key }]"
          @click="activeCategory = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <section class="news-list">
      <article v-for="item in newsList" :key="item.infoId" class="news-item" @click="handleNewsClick(item)">
        <div class="news-item__date">
          <span class="news-item__day">{{ formatDay(item.publishTime) }}</span>
          <span class="news-item__month">{{ formatMonth(item.publishTime) }}</span>
        </div>
        <i class="news-item__connector" aria-hidden="true" />
        <div class="news-item__content">
          <h2 class="news-item__title">{{ item.newsTitle }}</h2>
          <time class="news-item__time">{{ item.publishTime }}</time>
          <p v-if="getNewsExcerpt(item)" class="news-item__summary">{{ getNewsExcerpt(item) }}</p>
        </div>
        <img class="news-item__cover" :src="getNewsCover(item)" :alt="item.newsTitle" @error="handleCoverError" />
      </article>

      <el-empty v-if="!loading && newsList.length === 0" description="暂无相关新闻" />
      <div v-if="loading" class="news-loading">加载中...</div>

      <pagination
        v-show="total > 0"
        v-model:page="pageNum"
        v-model:limit="pageSize"
        class="news-pagination"
        :total="total"
        layout="prev, pager, next, jumper, sizes"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, onMounted, ref, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import type { NewsInfoVo } from '@/api/portal/news/types';
import { getNewsList } from '@/api/portal/news';
import { useWebsiteStore, type BannerScene as SceneValue } from '@/store/modules/website';
import newsCoverFallback from '@/assets/images/newsCoverFallback.png';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const { news_category: newsCategoryDict } = toRefs<any>(proxy?.useDict('news_category'));

/** 分类列表：全部 + 字典数据 */
const categories = computed<{ key: string; label: string }[]>(() => {
  const list: { key: string; label: string }[] = [{ key: 'all', label: '全部' }];
  if (newsCategoryDict?.value && Array.isArray(newsCategoryDict.value)) {
    for (const item of newsCategoryDict.value) {
      list.push({ key: item.value, label: item.label });
    }
  }
  return list;
});

const activeCategory = ref<string>('all');
const pageNum = ref(1);
const pageSize = ref(10);
const total = ref(0);
const loading = ref(false);
const newsList = ref<NewsInfoVo[]>([]);

/** 从 HTML 正文提取纯文本 */
const stripHtmlText = (html?: string | null) => {
  if (!html) return '';
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
};

/** 列表摘要：优先 newsSummary，为空时用 newsContent 纯文本 */
const getNewsExcerpt = (item: NewsInfoVo) => {
  const summary = item.newsSummary?.trim();
  if (summary) return summary;
  return stripHtmlText(item.newsContent);
};

/** 列表封面：优先接口 coverImgFileUrl，无值用默认图 */
const getNewsCover = (item: NewsInfoVo) => {
  const url = item.coverImgFileUrl?.trim();
  return url || newsCoverFallback;
};

/** 封面加载失败回退默认图 */
const handleCoverError = (event: Event) => {
  const img = event.target as HTMLImageElement;
  if (img.dataset.fallback === '1') return;
  img.dataset.fallback = '1';
  img.src = newsCoverFallback;
};

/** 获取新闻列表 */
const fetchNewsList = async () => {
  loading.value = true;
  try {
    const params: Record<string, string | number> = {
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      publishStatus: '1' // 只查已发布
    };
    if (activeCategory.value !== 'all') {
      params.category = activeCategory.value;
    }
    const res = await getNewsList(params);
    newsList.value = (res.rows ?? []) as NewsInfoVo[];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
};

watch(activeCategory, () => {
  pageNum.value = 1;
  fetchNewsList();
});

watch([pageNum, pageSize], () => {
  fetchNewsList();
});

const websiteStore = useWebsiteStore();
const { activeBanners, activeScene } = storeToRefs(websiteStore);

/** 切换到指定场景并按需加载 Banner */
const ensureSceneLoaded = async (scene: SceneValue) => {
  if (websiteStore.activeScene !== scene) {
    websiteStore.setActiveScene(scene);
  }
  await websiteStore.loadBanners(scene);
};

onMounted(() => {
  fetchNewsList();
  // 顶部 Banner 区按「新闻中心」场景（bannerType=3）加载
  ensureSceneLoaded(3);
});

/** 监听激活场景变化：缓存为空时按需补拉（兼容父级切换场景） */
watch(activeScene, (scene) => {
  if (websiteStore.bannerMap[scene].length === 0 && !websiteStore.loadingMap[scene]) {
    websiteStore.loadBanners(scene);
  }
});

const formatDay = (datetime?: string) => {
  if (!datetime) return '';
  return datetime.slice(8, 10);
};

const formatMonth = (datetime?: string) => {
  if (!datetime) return '';
  return datetime.slice(0, 7);
};

const handleNewsClick = (item: NewsInfoVo) => {
  if (!item.infoId) return;
  router.push(`/news/detail/${item.infoId}`);
};
</script>

<style lang="scss" scoped>
.news-page {
  background: #f8f5fe;
}

.news-hero {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  height: 559px;
  background: url('@/assets/images/newsBanner.png') no-repeat center center;
  background-size: cover;
  overflow: hidden;

  &__carousel {
    width: 100%;
    height: 100%;

    :deep(.el-carousel__indicators--outside) {
      bottom: 16px;
    }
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
    padding: 8% 24px 0 15.6%;
    box-sizing: border-box;
  }

  &__fallback {
    width: 100%;
    height: 100%;
    padding: 8% 24px 0 15.6%;
    box-sizing: border-box;
  }
}

.news-hero__title {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: 500;
  font-size: 45px;
  color: #000000;
  line-height: 62px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.news-hero__subtitle {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 20px;
  color: #000000;
  margin-top: clamp(24px, 4.58vw, 66px);
}
.news-tabs-wrap {
  padding: 20px;
  display: flex;
  justify-content: center;
}

.news-tabs {
  box-sizing: border-box;
  width: 622px;
  height: 67px;
  padding: 4px;
  background: #ffffff;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.news-tabs__item {
  width: 152px;
  height: 51px;
  border-radius: 12px;
  padding: 0;
  border: none;
  background: transparent;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 20px;
  color: #262626;
  line-height: 30px;
  font-style: normal;
  text-transform: none;
  transition:
    background 0.2s,
    color 0.2s;

  &:hover:not(&--active) {
    color: #7c32ae;
  }

  &--active {
    // 选中态背景：左到右渐变 #7225A6 → #2E2EFF
    background: linear-gradient(to right, #7225A6, #2E2EFF);
    color: #ffffff;
    font-weight: 500;
  }
}

.news-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 24px 80px;
}

.news-pagination {
  width: 1614px;
  max-width: 100%;
  margin-top: 32px;
  display: flex;

  :deep(.pagination-container) {
    width: 100%;

    .el-pagination {
      float: none;
      justify-content: center;
    }
  }
}

/* 分页样式对齐 Platform 上架管理，避免被上方筛选框灰底样式覆盖 */
:deep(.pagination-container) {
  margin-top: 20px;
  padding: 10px 0 0 !important;

  .el-pagination {
    --el-pagination-hover-color: #7c32ae;
    --el-pagination-button-bg-color: #f3f4f5;
    --el-disabled-bg-color: #f3f4f5;

    .el-select__wrapper,
    .el-input__wrapper {
      min-height: 32px !important;
      background-color: #f3f4f5 !important;
      border-radius: 4px !important;
      // border: 1px solid #dadde6 !important;
      box-shadow: none !important;
      color: var(--el-input-text-color, var(--el-text-color-regular)) !important;
    }

    .btn-prev,
    .btn-next,
    .el-pager li {
      border-radius: 4px;
    }

    &.is-background {
      .btn-prev,
      .btn-next,
      .el-pager li:not(.is-active) {
        background-color: #f3f4f5;
      }

      .el-pager li.is-active {
        background-color: #7c32ae;
        color: #ffffff;
        font-weight: 600;
        border-radius: 6px;
      }
    }

    .number {
      margin-right: 4px;
    }
  }
}

.news-item {
  position: relative;
  box-sizing: border-box;
  width: 1614px;
  height: 208px;
  display: flex;
  align-items: stretch;
  cursor: pointer;
  background: #f9f9f9;
  border-bottom: 1px solid #d4d4d4;
  transition:
    background 0.2s,
    border-color 0.2s;

  // item hover 主题色：日期块 / 连接三角 / 连接线 / 标题统一改为 #5629CB
  &:hover {
    background: #ffffff;
    border-bottom-color: #ffffff;

    .news-item__date {
      background: #5629cb;

      .news-item__day,
      .news-item__month {
        color: #ffffff;
      }

      .news-item__month {
        margin-top: 6px;
        color: #ffffff;
      }
    }

    .news-item__connector {
      &::before {
        content: '';
        flex-shrink: 0;
        width: 0;
        height: 0;
        border-top: 14px solid transparent;
        border-bottom: 14px solid transparent;
        border-left: 14px solid #5629cb;
        opacity: 1;
        transition: opacity 0.2s;
      }

      &::after {
        width: 31px;
        background: #5629cb;
      }
    }

    .news-item__title {
      color: #5629cb;
    }
  }
}

.news-item__date {
  flex-shrink: 0;
  width: 144px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
}

.news-item__connector {
  position: absolute;
  left: 144px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  width: auto;
  height: 10px;
  pointer-events: none;

  &::after {
    content: '';
    width: 45px;
    height: 1px;
    background: #d4d4d4;
  }
}

.news-item__day {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: 800;
  font-size: 75px;
  color: #333333;
  line-height: 105px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.news-item__month {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 22px;
  color: #333333;
  line-height: 31px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.news-item__content {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  padding-left: 73px;
  padding-right: 32px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.news-item__cover {
  flex-shrink: 0;
  width: 323px;
  height: 178px;
  margin: auto 40px auto 0;
  object-fit: cover;
  display: block;
}

.news-item__title {
  margin: 0 0 8px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 29px;
  color: #333333;
  line-height: 29px;
  font-style: normal;
  text-transform: none;
  transition: color 0.2s;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 24px;
}

.news-item__time {
  display: block;
  margin-bottom: 10px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 14px;
  color: #999999;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.news-item__summary {
  margin-right: 0;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 14px;
  color: #3d3d3d;
  line-height: 26px;
  font-style: normal;
  text-transform: none;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
}

.news-loading {
  text-align: center;
  padding: 40px 0;
  font-size: 16px;
  color: #999;
}

@media (max-width: 768px) {
  .news-hero,
  .news-hero__carousel,
  .news-hero__fallback {
    height: 320px;
  }

  .news-hero__overlay,
  .news-hero__fallback {
    padding: 8% 24px 0;
  }

  .news-hero__title {
    font-size: 32px;
    line-height: 1.4;
  }

  .news-hero__subtitle {
    font-size: 16px;
    margin-top: 16px;
  }
}
</style>
