<!--
  标题: index.vue
  功能: 公示入口页面
  说明: 数据资产公示门户，展示公示中的数据资源和数据产品。
  当前版本: 1.2
  开发信息: Created by 李春雷 2026-07-22
  修改记录:
  修改人: 李春雷
    - 2026-08-13：剩余天数角标按天数区间区分背景色与文字色
    - 2026-08-13：标题与剩余天数改为同一行左右布局
  修改人: CodeBuddy
    - 2026-09-21：顶部 Banner 改为 el-carousel 轮播，接入 websiteStore（bannerType=4）
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
-->
<template>
  <div class="publicity-page">
    <!-- Banner 区域：轮播 / 回退静态 -->
    <section class="publicity-banner">
      <el-carousel
        v-if="activeBanners.length"
        class="publicity-banner__carousel"
        height="500px"
        :interval="5000"
        arrow="always"
        indicator-position="outside"
        :autoplay="true"
        :pause-on-hover="true"
      >
        <el-carousel-item v-for="item in activeBanners" :key="item.bannerId">
          <a class="publicity-banner__slide" :href="item.ossIdFileUrl" target="_blank" rel="noopener">
            <img class="publicity-banner__slide-img" :src="item.ossIdFileUrl" :alt="item.bannerName" loading="lazy" />
            <div class="banner-inner">
              <div class="banner-content">
                <div class="banner-title">数据资产公示门户</div>
                <div class="banner-desc">数据资产登记、公示、查询一站式服务平台，保障数据资产权益清晰透明</div>
              </div>
            </div>
          </a>
        </el-carousel-item>
      </el-carousel>

      <!-- 回退：原静态 publicityBanner.png -->
      <div v-else class="publicity-banner__fallback">
        <div class="banner-inner">
          <div class="banner-content">
            <div class="banner-title">数据资产公示门户</div>
            <div class="banner-desc">数据资产登记、公示、查询一站式服务平台，保障数据资产权益清晰透明</div>
          </div>
        </div>
      </div>
    </section>

    <!-- 功能入口 -->
    <section class="publicity-actions">
      <div class="actions-inner">
        <div class="action-card" @click="goRegisterQuery">
          <div class="action-card-left">
            <div class="action-card-title">登记查询</div>
            <div class="action-card-desc">发起各类产权登记申请，查看申请进度和已颁</div>
          </div>
          <div class="action-card-right action-card-right--register">
            <img :src="registrationQueryImg" alt="登记查询" />
          </div>
          <div class="action-card-arrow">
            <img :src="arrowRightLine" alt="arrow" />
          </div>
        </div>
        <div class="action-card" @click="goCertificateVerify">
          <div class="action-card-left">
            <div class="action-card-title">证书核验</div>
            <div class="action-card-desc">发起各类产权登记申请，查看申请进度和已颁</div>
          </div>
          <div class="action-card-right action-card-right--cert">
            <img :src="certVerificationImg" alt="证书核验" />
          </div>
          <div class="action-card-arrow">
            <img :src="arrowRightLine" alt="arrow" />
          </div>
        </div>
      </div>
    </section>

    <!-- 内容区域 -->
    <section class="publicity-content">
      <div class="content-inner">
        <!-- Tab 切换 + 搜索栏 -->
        <div class="content-header">
          <div class="content-tabs">
            <span v-for="tab in tabs" :key="tab.key" :class="['tab-item', { active: activeTab === tab.key }]" @click="activeTab = tab.key">
              {{ tab.label }}
            </span>
          </div>
          <div class="search-bar">
            <span class="search-label">搜索想要的数据:</span>
            <el-input v-model="searchKeyword" placeholder="请输入内容" size="large" @keyup.enter="handleSearch">
              <template #suffix>
                <el-icon class="pointer" @click="handleSearch">
                  <Search />
                </el-icon>
              </template>
            </el-input>
          </div>
        </div>

        <!-- 数据卡片列表 - 九宫格 -->
        <div v-loading="loading" class="data-list">
          <div v-for="item in dataList" :key="item.publicityId" class="data-card" @click="goDetail(item)">
            <div class="card-header">
              <div class="card-title">
                {{ activeTab === 'dataResource' ? (item as DataResourcePublicityVo).resourceName : (item as DataProductPublicityVo).productName }}
              </div>
              <div class="card-remaining" :class="getRemainingClass(item.publicityEndAt)">
                剩余<span class="remaining-days">{{ getDisplayRemainingDays(item.publicityEndAt) }}</span
                >天
              </div>
            </div>
            <div class="card-tags">
              <span v-if="item.status" class="tag-status">{{ STATUS_MAP[item.status] || item.status }}</span>
              <span class="tag-type">{{ activeTab === 'dataResource' ? '数据资源' : '数据产品' }}</span>
            </div>
            <div class="card-body">
              <div class="card-info">
                <div class="info-item">
                  <span class="info-label">数据来源：</span>
                  <span class="info-value">{{
                    activeTab === 'dataResource'
                      ? (item as DataResourcePublicityVo).resourceNo || '-'
                      : (item as DataProductPublicityVo).prodNo || '-'
                  }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">持有人：</span>
                  <span class="info-value">{{
                    activeTab === 'dataResource' ? (item as DataResourcePublicityVo).resourceOwner : (item as DataProductPublicityVo).providerName
                  }}</span>
                </div>
              </div>
            </div>
            <div class="card-footer">
              <div class="info-item-data">
                <span class="info-label">公示期：</span>
                <span class="info-value">{{ formatPeriod(item.publicityStartAt, item.publicityEndAt) }}</span>
              </div>
              <el-button type="primary" plain size="small" @click.stop="goObject(item)">提异议</el-button>
            </div>
          </div>
        </div>

        <!-- 分页 -->
        <div class="pagination-wrapper">
          <pagination
            v-show="total > 0"
            v-model:page="queryParams.pageNum"
            v-model:limit="queryParams.pageSize"
            :pageSizes="[9, 18, 27, 36]"
            :total="total"
            @pagination="fetchData"
          />
        </div>

        <!-- 空状态 -->
        <el-empty v-if="dataList.length === 0" description="暂无公示数据" />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import { getResources, getProducts } from '@/api/portal/publicity';
import type { DataResourcePublicityVo, DataProductPublicityVo } from '@/api/portal/publicity/types';
import { useWebsiteStore, type BannerScene as SceneValue } from '@/store/modules/website';
import registrationQueryImg from '@/assets/images/registrationQueryImg.png';
import certVerificationImg from '@/assets/images/certVerificationImg.png';
import arrowRightLine from '@/assets/images/arrowRightLine.svg';
import publicitySend from '@/assets/images/publicitySend.png';

const router = useRouter();

// Tab 切换
const tabs = [
  { key: 'dataResource', label: '数据资源' },
  { key: 'dataProduct', label: '数据产品' }
];

// 当前 Tab
const activeTab = ref('dataResource');

// 搜索关键词
const searchKeyword = ref('');

// 分页参数
const queryParams = reactive({
  pageNum: 1,
  pageSize: 9
});
const total = ref(0);
const loading = ref(false);
const dataList = ref<(DataResourcePublicityVo | DataProductPublicityVo)[]>([]);

// 状态映射
const STATUS_MAP: Record<string, string> = {
  '0': '公示中',
  '1': '异议处理中',
  '2': '已作废',
  '3': '已颁证'
};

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
  fetchData();
  // 顶部 Banner 区按「公示大厅」场景（bannerType=4）加载
  ensureSceneLoaded(4);
});

/** 监听激活场景变化：缓存为空时按需补拉（兼容父级切换场景） */
watch(activeScene, (scene) => {
  if (websiteStore.bannerMap[scene].length === 0 && !websiteStore.loadingMap[scene]) {
    websiteStore.loadBanners(scene);
  }
});

// 数据请求
const fetchData = async () => {
  loading.value = true;
  try {
    const params: Record<string, unknown> = {
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    };

    const keyword = searchKeyword.value.trim();
    if (keyword) {
      params.keyword = keyword;
    }

    if (activeTab.value === 'dataResource') {
      const res = await getResources(params as any);
      dataList.value = (res.rows ?? []) as any[];
      total.value = res.total ?? 0;
    } else {
      const res = await getProducts(params as any);
      dataList.value = (res.rows ?? []) as any[];
      total.value = res.total ?? 0;
    }
  } finally {
    loading.value = false;
  }
};

// 搜索
const handleSearch = () => {
  queryParams.pageNum = 1;
  fetchData();
};

// Tab 切换 / 分页变化时请求
watch(activeTab, () => {
  queryParams.pageNum = 1;
  fetchData();
});

// 计算剩余天数
const calcRemainingDays = (endAt: string): number => {
  if (!endAt) return 0;
  const end = new Date(endAt.replace(/-/g, '/'));
  const now = new Date();
  const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
};

/** 展示用剩余天数（无效时兜底 30） */
const getDisplayRemainingDays = (endAt: string): number => calcRemainingDays(endAt) || 30;

/** 按剩余天数返回样式等级：>=7 安全，2-6 提醒，1 紧急 */
const getRemainingClass = (endAt: string): string => {
  const days = getDisplayRemainingDays(endAt);
  if (days >= 7) return 'is-safe';
  if (days > 1) return 'is-warn';
  return 'is-urgent';
};

// 仅取日期部分（YYYY-MM-DD），去掉时分秒
const formatDate = (date: string): string => {
  if (!date) return '';
  return date.slice(0, 10);
};

// 格式化公示期（仅展示年月日）
const formatPeriod = (startAt: string, endAt: string): string => {
  if (!startAt && !endAt) return '';
  return `${formatDate(startAt)} 至 ${formatDate(endAt)}`;
};

// 跳转至注册查询页面
const goRegisterQuery = () => {
  router.push('/publicity/registrationQuery');
};

// 跳转至证书验证页面
const goCertificateVerify = () => {
  router.push('/publicity/certificateVerify');
};

// 公示详情页面
const goDetail = (item: any) => {
  router.push(`/publicity/detail/${item.publicityId}?type=${activeTab.value}`);
};

// 跳转至异议处理页面
const goObject = (item: any) => {
  router.push(`/publicity/objection?publicityId=${item.publicityId}&type=${activeTab.value}`);
};
</script>

<style lang="scss" scoped>
.publicity-page {
  width: 100%;
  background: #f8f5fe;
  min-height: calc(100vh - 70px);
}

/* Banner */
.publicity-banner {
  position: relative;
  width: 100%;
  height: 500px;
  background: url('@/assets/images/publicityBanner.png') no-repeat center center;
  background-size: cover;
  box-sizing: border-box;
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

  &__fallback {
    width: 100%;
    height: 100%;
  }
}

.banner-inner {
  width: 100%;
  height: 100%;
  position: relative;
}

.banner-content {
  position: absolute;
  /* 原 section 有 24px 左 padding，移除后补偿保持文案位置不变（287 + 24） */
  left: 311px;
  top: 148px;
}

.banner-title {
  font-size: 45px;
  color: #000000;
  line-height: 62px;
  text-align: left;
  margin-bottom: 0;
  font-weight: 600;
}

.banner-desc {
  font-size: 18px;
  color: #000000;
  line-height: 25px;
  text-align: left;
  margin-top: 66px;
}

/* 功能入口 */
.publicity-actions {
  // min-width: 1140px;
  // max-width: 1570px;
  padding: 0 10vw;
  margin-top: 25px;
  position: relative;
  z-index: 10;
}

.actions-inner {
  min-width: 1140px;
  max-width: 1570px;
  margin: 0 auto;
  display: flex;
  gap: 20px;
}

.action-card {
  flex: 1;
  height: 210px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  position: relative;
  background: url('@/assets/images/publicityCardBg.png') no-repeat center center;
  background-size: cover;
  border-radius: 8px;
  padding: 32px 34px;
  cursor: pointer;
  transition: all 0.3s;

  &:hover {
    transform: translateY(-2px);
  }
}

.action-card-left {
  min-width: 0;
}

.action-card-title {
  font-size: 26px;
  color: #333333;
  line-height: 33px;
  text-align: left;
  margin: 0;
  font-weight: 600;
}

.action-card-desc {
  font-size: 14px;
  color: #404040;
  line-height: 19px;
  text-align: left;
  margin-top: 24px;
}

.action-card-right {
  position: absolute;
  width: 160px;
  height: 160px;

  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
}

.action-card-right--register {
  top: 12px;
  right: 24px;
}

.action-card-right--cert {
  top: 24px;
  right: 24px;
}

.action-card-arrow {
  position: absolute;
  left: 43px;
  bottom: 32px;
  width: 18px;
  height: 18px;

  img {
    width: 100%;
    height: 100%;
  }
}

/* 内容区域 */
.publicity-content {
  padding: 32px 10vw 60px;
}

.content-inner {
  min-width: 1140px;
  max-width: 1570px;
  margin: 0 auto;
}

/* Tab + 搜索栏头部 */
.content-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

/* Tab */
.content-tabs {
  display: flex;
  gap: 8px;
  background: #fff;
  padding: 8px;
  border-radius: 12px;
}

.tab-item {
  width: 150px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  font-weight: 500;
  color: #333333;
  cursor: pointer;
  border-radius: 12px;
  transition: all 0.3s;

  &:hover {
    color: #7c32ae;
    border-color: #7c32ae;
  }

  &.active {
    color: #ffffff;
    background: #7c32ae;
    border-color: #7c32ae;
    font-weight: 600;
  }
}

/* 搜索栏 */
.search-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 594px;
  height: 50px;
  flex-shrink: 0;
  background: #ffffff;
  border-radius: 8px;
  padding: 0 18px;

  :deep(.el-input__wrapper) {
    border-radius: 8px;
    box-shadow: none;
    background: transparent;
    padding: 0;
  }

  :deep(.el-input__inner) {
    color: #999;
    font-size: 14px;

    &::placeholder {
      color: #999;
      font-size: 14px;
    }
  }
}

.search-label {
  font-size: 14px;
  color: #404040;
  line-height: 19px;
  text-align: left;
  white-space: nowrap;
}

/* 九宫格数据列表 */
.data-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}

.data-card {
  background: linear-gradient(180deg, #f5f6f9 0%, #fefefe 100%);
  border-radius: 5px;
  padding: 24px;
  border: 2px solid #ffffff;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  flex-direction: column;

  &:hover {
    background: #ffffff;
    border-color: #7c32ae;
    box-shadow: 0 2px 12px rgba(124, 50, 174, 0.08);
  }
}

/* 标题与剩余天数左右排布 */
.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.card-title {
  flex: 1;
  min-width: 0;
  font-size: 25px;
  color: #262626;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  line-clamp: 2;
  overflow: hidden;
  font-weight: 500;
}

.card-remaining {
  flex-shrink: 0;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 16px;
  line-height: 22px;
  white-space: nowrap;

  &.is-safe {
    background: #e6faf7;
    color: #2fc0a8;
  }

  &.is-warn {
    background: rgba(170, 76, 232, 0.11);
    color: #aa4ce8;
  }

  &.is-urgent {
    background: #f5f0fd;
    color: #7c32ae;
  }
}

.remaining-days {
  font-weight: 700;
  font-size: 14px;
}

.card-tags {
  display: flex;
  gap: 12px;
  margin-top: 16px;
  margin-bottom: 32px;
}
.tag-type,
.tag-status {
  display: inline-block;
  padding: 6px;
  font-size: 16px;
  color: #2fc0a8;
  background: #e6faf7;
  border-radius: 4px;
  line-height: 22px;
}

.tag-status {
  color: #7c32ae;
  background: #f5f0fd;
}

.card-body {
  flex: 1;
  margin-bottom: 18px;
}

.card-info {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.info-item-data {
  font-size: 16px;
  line-height: 22px;
  text-align: left;
  .info-label,
  .info-value {
    font-size: 16px;
    color: #404040;
    line-height: 22px;
    text-align: left;
    font-style: normal;
    text-transform: none;
  }
}

.info-label {
  font-size: 16px;
  color: #999999;
  line-height: 22px;
  flex-shrink: 0;
}

.info-value {
  font-size: 16px;
  color: #999999;
  line-height: 22px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;

  :deep(.el-button) {
    width: 124px;
    height: 44px;
    background: #7c32ae;
    border-radius: 8px;
    border: none;
    color: #fff;
    font-size: 14px;

    &:hover {
      background: #7c32ae;
    }
  }
}

/* 分页 */
.pagination-wrapper {
  margin-top: 32px;
  display: flex;
  justify-content: flex-end;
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

@media (max-width: 992px) {
  .publicity-banner,
  .publicity-banner__carousel,
  .publicity-banner__fallback {
    height: 360px;
  }

  .banner-title {
    font-size: 32px;
  }

  .data-list {
    grid-template-columns: repeat(2, 1fr);
  }

  .actions-inner {
    flex-direction: column;
  }
}

@media (max-width: 576px) {
  .publicity-banner,
  .publicity-banner__carousel,
  .publicity-banner__fallback {
    height: 280px;
  }

  .banner-title {
    font-size: 24px;
  }

  .banner-desc {
    font-size: 14px;
  }

  .data-list {
    grid-template-columns: 1fr;
  }
}
</style>
