<!--
  标题：      detail.vue
  功能：      新闻中心详情页
  说明：      通过路由参数 id 查询新闻详情，样式与接口逻辑与原内嵌详情一致
  修改记录：
  修改人：        杨一良
    -  2026-09-07：详情页增加返回按钮
    -  2026-09-08：返回按钮移入白色内容卡片内左上角
  修改人：       沈鑫
    -  2026-12-15：浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
-->
<template>
  <div class="news-page">
    <div class="news-detail-wrap">
      <article class="news-detail">
        <el-button type="primary" link class="order-back" @click="handleBack">
          <el-icon class="order-back__icon"><Back /></el-icon>
          <span class="order-back__text">返回</span>
        </el-button>

        <div v-if="detailLoading" class="news-loading">加载中...</div>
        <template v-else-if="activeNews">
          <h1 class="news-detail__title">{{ activeNews.detailTitle || activeNews.newsTitle }}</h1>

          <div class="news-detail__meta">
            <div class="news-detail__meta-row">
              <span class="news-detail__meta-item">发布日期：{{ activeNews.publishTime?.slice(0, 10) || '' }}</span>
              <span class="news-detail__meta-item">作者：{{ activeNews.author || '—' }}</span>
            </div>
            <div v-if="activeNews.viewCount !== undefined" class="news-detail__meta-row">
              <span class="news-detail__meta-item">阅读量：{{ activeNews.viewCount }}</span>
            </div>
          </div>
          <div class="news-detail__body" v-html="activeNews.newsContent || activeNews.newsSummary"></div>
        </template>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Back } from '@element-plus/icons-vue';
import type { NewsInfoVo } from '@/api/portal/news/types';
import { getNewsDetail, addViewCount } from '@/api/portal/news';
import { scrollTo } from '@/utils/scroll-to';

interface NewsItem extends NewsInfoVo {
  detailTitle?: string;
}

const route = useRoute();
const router = useRouter();
const activeNews = ref<NewsItem | null>(null);
const detailLoading = ref(false);

/** 返回新闻列表（无历史栈时直达列表页） */
const handleBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }
  router.push({ name: 'PortalNews' });
};

const fetchDetail = async (infoId: string | string[]) => {
  const id = Array.isArray(infoId) ? infoId[0] : infoId;
  if (!id) return;

  detailLoading.value = true;
  try {
    const res = await getNewsDetail(id);
    activeNews.value = { ...res.data } as unknown as NewsItem;
    addViewCount(id).catch(() => {});
  } catch {
    activeNews.value = null;
  } finally {
    detailLoading.value = false;
    scrollTo(0, 300);
  }
};

onMounted(() => {
  fetchDetail(route.params.id);
});

watch(
  () => route.params.id,
  (id) => {
    if (id) fetchDetail(id);
  }
);
</script>

<style lang="scss" scoped>
.news-page {
  background: #f8f5fe;
  min-height: 60vh;
}

.news-detail-wrap {
  width: 1614px;
  margin: 20px auto;
  position: relative;
  z-index: 1;
}

.order-back {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  padding: 0;
  cursor: pointer;
  user-select: none;

  &__icon {
    font-size: 18px;
    color: #606266;
  }

  &__text {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    line-height: 1.4;
  }
}

.news-loading {
  text-align: center;
  padding: 40px 0;
  font-size: 16px;
  color: #999;
}

.news-detail {
  box-sizing: border-box;
  width: 100%;
  padding: 36px;
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 16px rgba(0, 0, 0, 0.06);
}

.news-detail__title {
  font-size: 36px;
  font-weight: bold;
  color: #3d3d3d;
  line-height: 50px;
  text-align: center;
}

.news-detail__meta {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  height: 91px;
  margin: 40px 0;
  padding: 0 20px;
  background: #f7f7f7;
  border-radius: 0;
}

.news-detail__meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 36px;
  height: 44px;
}

.news-detail__meta-item {
  font-size: 16px;
  font-weight: normal;
  color: #3d3d3d;
  line-height: 44px;
  white-space: nowrap;
}

.news-detail__body {
  height: 650px;
  overflow: auto;
  color: #3d3d3d;
  font-size: 24px;
  line-height: 44px;
  text-indent: 2em;

  :deep(p) {
    margin: 0 0 16px;
    text-indent: 2em;
  }

  :deep(p:last-child) {
    margin-bottom: 0;
  }
}
</style>
