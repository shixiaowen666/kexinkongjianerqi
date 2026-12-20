<!--
  标题: detail.vue
  功能: 特色专区详情页面
  说明: 展示特色专区的详情信息
  当前版本: 1.0
  开发信息: Created by 李春雷 2026-07-22
  修改记录：
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
-->

<template>
  <div class="special-area-detail">
    <!-- Banner -->
    <div class="page-banner" :style="{ backgroundImage: `url(${detail?.bannerUrl})` }">
      <div class="banner-content">
        <div class="banner-title">{{ detail?.zoneTitle }}</div>
        <div class="banner-desc">{{ detail?.zoneDesc }}</div>
        <div class="banner-stats">
          <div class="stat-item">
            <div class="stat-number">
              <span class="stat-num">{{ detail?.productCount ?? 0 }}</span>
              <span class="stat-unit">个</span>
            </div>
            <span class="stat-label">专区产品</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <div class="stat-number">
              <span class="stat-num">{{ detail?.merchantCount ?? 0 }}</span>
              <span class="stat-unit">家</span>
            </div>
            <span class="stat-label">数商会员</span>
          </div>
        </div>
      </div>
    </div>

    <div class="container">
      <!-- 重磅推荐 -->
      <section class="recommend-section">
        <div class="section-title">重磅推荐</div>
        <div v-if="recommendProducts.length === 0" class="empty-container">
          <div class="empty-data">
            <img src="@/assets/images/EmptyStateImg.png" class="empty-data__icon" alt="" />
            <div class="empty-data__title">暂无推荐产品</div>
          </div>
        </div>
        <div v-else class="recommend-card-wrap">
          <div v-for="item in recommendProducts" :key="item.id" class="recommend-card">
            <div class="product-card-heading">
              <img class="product-card-icon" :src="getProductImage(item)" alt="" />
              <div class="product-card-heading__content">
                <div class="card-title">{{ item.productName }}</div>
                <span v-if="item.productTypeName" class="product-type-tag">{{ item.productTypeName }}</span>
              </div>
            </div>
            <div class="card-sub-desc">{{ item.productDesc }}</div>
            <div class="feature-list">
              <div class="feature-item" v-if="item.productTypeName">
                <img src="@/assets/images/home/correct-icon.svg" />
                <div>{{ item.productTypeName }}</div>
              </div>
              <div class="feature-item" v-if="item.industryName">
                <img src="@/assets/images/home/correct-icon.svg" />
                <div>{{ item.industryName }}</div>
              </div>
              <div class="feature-item" v-if="item.deliveryModeName">
                <img src="@/assets/images/home/correct-icon.svg" />
                <div>{{ item.deliveryModeName }}</div>
              </div>
              <div class="feature-item" v-if="item.providerName">
                <img src="@/assets/images/home/correct-icon.svg" />
                <div>{{ item.providerName }}</div>
              </div>
            </div>
            <el-button class="detail-btn" type="primary" @click="handleViewDetail(item.prodId)"> 了解详情 </el-button>
          </div>
        </div>
      </section>

      <!-- 特色主题产品 -->
      <section class="product-section">
        <div class="section-title">特色主题产品</div>
        <div v-if="total === 0" class="empty-container">
          <div class="empty-data">
            <img src="@/assets/images/EmptyStateImg.png" class="empty-data__icon" alt="" />
            <div class="empty-data__title">暂无数据</div>
          </div>
        </div>
        <div v-else class="product-grid">
          <div v-for="item in productList" :key="item.id" class="product-card" @click="handleViewDetail(item.prodId)">
            <div class="product-card-heading">
              <img class="product-card-icon" :src="getProductImage(item)" alt="" />
              <div class="product-card-heading__content">
                <div class="prod-title">{{ item.productName }}</div>
                <span v-if="item.productTypeName" class="product-type-tag">{{ item.productTypeName }}</span>
              </div>
            </div>
            <div class="prod-content">
              <div class="prod-desc">{{ item.productDesc }}</div>
            </div>
          </div>
        </div>
        <div class="pagination-wrap">
          <Pagination
            v-show="total > 0"
            v-model:page="pageNum"
            v-model:limit="pageSize"
            :total="total"
            :page-sizes="[9, 18, 27, 36]"
            @pagination="fetchThemeProducts"
          />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getSpecialZoneDetail, getThemeProducts } from '@/api/portal/specialArea';
import type { RemoteSpecialZoneDetailVo, RemoteSpecialZoneProductVo } from '@/api/portal/specialArea/types';
import productCoverPlaceholder from '@/assets/images/data_quotientLogo.png';

const route = useRoute();
const router = useRouter();

const detail = ref<RemoteSpecialZoneDetailVo | null>(null);
const loading = ref(false);

const zoneId = computed(() => {
  return route.query.zoneId as string;
});

// ---------- 重磅推荐 ----------
const recommendProducts = computed<RemoteSpecialZoneProductVo[]>(() => {
  return detail.value?.recommendProducts ?? [];
});

// ---------- 特色主题产品 ----------
const pageNum = ref(1);
const pageSize = ref(9);
const total = ref(0);
const productList = ref<RemoteSpecialZoneProductVo[]>([]);

/** 产品封面：优先取交易大厅同源图片列表，兼容专区接口返回的 listingOssIds 文件字段。 */
const getProductImage = (product: RemoteSpecialZoneProductVo) => {
  const imageUrl = product.productImgOssIdList?.[0]?.fileUrl || product.listingOssIdsList?.[0]?.fileUrl || product.listingOssIdsFileUrl;
  return imageUrl || productCoverPlaceholder;
};

const fetchThemeProducts = async () => {
  if (!zoneId.value) return;
  loading.value = true;
  try {
    const res = await getThemeProducts(zoneId.value, {
      pageNum: pageNum.value,
      pageSize: pageSize.value
    });
    productList.value = (res as any).rows ?? [];
    total.value = (res as any).total ?? 0;
  } finally {
    loading.value = false;
  }
};

const fetchDetail = async () => {
  if (!zoneId.value) return;
  loading.value = true;
  try {
    const res = await getSpecialZoneDetail(zoneId.value);
    detail.value = (res as any).data ?? null;
  } finally {
    loading.value = false;
  }
};

// 分页变化
watch([pageNum, pageSize], () => {
  fetchThemeProducts();
});

/** zoneId 就绪或变化时拉取详情与主题产品 */
watch(
  zoneId,
  (id) => {
    if (!id) return;
    fetchDetail();
    fetchThemeProducts();
  },
  { immediate: true }
);

const handleViewDetail = (prodId: number) => {
  router.push({ name: 'PortalTradeDetail', params: { id: prodId } });
};
</script>

<style scoped lang="scss">
.special-area-detail {
  background-color: #f8f5fe;
  min-height: 100vh;
}

.page-banner {
  background-position: center top;
  background-repeat: no-repeat;
  background-size: cover;
  width: 100%;
  height: 560px;
  display: flex;
  align-items: center;
  box-sizing: border-box;
}

.banner-content {
  margin-left: 337px;
  max-width: 658px;
  display: flex;
  flex-direction: column;
}

.banner-title {
  width: 300px;
  height: 70px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30,
    sans-serif;
  font-weight: normal;
  font-size: 50px;
  color: #262626;
  line-height: 70px;
  margin: 0 0 58px;
}

.banner-desc {
  width: 658px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30,
    sans-serif;
  font-weight: normal;
  font-size: 20px;
  color: #404040;
  line-height: 28px;
  margin: 0 0 33px;
}

.banner-stats {
  display: flex;
  align-items: center;
  gap: 24px;

  .stat-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .stat-number {
    display: flex;
    align-items: baseline;
    gap: 2px;
  }

  .stat-num {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30,
      sans-serif;
    font-weight: 500;
    font-size: 54px;
    color: #7c32ae;
    line-height: 60px;
  }

  .stat-unit,
  .stat-label {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30,
      sans-serif;
    font-weight: normal;
    color: #7c32ae;
  }

  .stat-unit {
    font-size: 18px;
    line-height: 28px;
  }

  .stat-label {
    color: #262626;
    font-size: 18px;
    line-height: 28px;
  }

  .stat-divider {
    width: 1px;
    height: 64px;
    background: rgba(124, 50, 174, 0.25);
  }
}

.container {
  width: 1550px;
  max-width: 100%;
  margin: 40px auto 0;
}

.section-title {
  margin: 0 0 24px;
  font-size: 28px;
  font-weight: 600;
  color: #262626;
  text-align: center;
}

.recommend-section,
.product-section {
  margin-bottom: 48px;
}

.recommend-card-wrap,
.product-grid {
  display: grid;
  gap: 24px;
}

.recommend-card-wrap {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.recommend-card,
.product-card {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

.product-card-heading {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  min-width: 0;
  margin-bottom: 18px;
}

.product-card-icon {
  width: 83px;
  height: 83px;
  flex: none;
  border-radius: 4px;
  object-fit: cover;
}

.product-card-heading__content {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
}

.product-type-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-width: 24px;
  height: 25px;
  padding: 8px;
  border: 1px solid #e9dcf4;
  border-radius: 2px;
  background: #f5f0fd;
  color: #606266;
  font-size: 12px;
  line-height: 12px;
  white-space: nowrap;
}

.product-card {
  .prod-content {
    height: 78px;
    background: #fafafa;
    padding: 16px 12px;
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    .prod-desc {
      font-size: 17px;
      line-height: 27px;
      color: #999999;
      // 文字超出显示省略号
      overflow: hidden;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      line-clamp: 3;
      -webkit-box-orient: vertical;
    }
  }
  .tag-group {
    margin-top: 16px;
    gap: 12px;
    display: flex;
    flex-wrap: wrap;
    .prod-tag {
      background: rgba(124, 50, 174, 0.1);
    }
  }
}

.recommend-card {
  padding: 24px;
  .tag-group {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 22px;
  }
}

.card-tag,
.prod-tag {
  padding: 4px 10px;
  border-radius: 4px;
  background: #f0f0f0;
  font-size: 16px;
  color: #262626;
}

.card-title,
.prod-title {
  max-width: 100%;
  margin: 0;
  overflow: hidden;
  color: #262626;
  font-size: 29px;
  font-weight: 600;
  line-height: 38px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.prod-title {
  font-size: 23px;
  line-height: 31px;
}

.card-sub-desc {
  height: 54px;
  line-height: 28px;
  font-size: 19px;
  color: #404040;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2; /* 写很大数字，填满剩余高度再省略 */
  line-clamp: 2;
  -webkit-box-orient: vertical;
}

.feature-list {
  padding-left: 0;
  margin: 16px 0 24px;
  list-style: none;

  .feature-item {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 14px;
    font-size: 16px;
    color: #999999;
  }
}

.detail-btn {
  width: 100%;
  height: 44px;
  background: #7c32ae;
}

.product-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.product-card {
  padding: 24px;
}

.pagination-wrap {
  display: flex;
  justify-content: end;
  margin-top: 24px;
}

.empty-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 320px;
}

.empty-data {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48px 24px;
}

.empty-data__icon {
  width: 200px;
  height: 200px;
  margin-bottom: 16px;
  object-fit: contain;
}

.empty-data__title {
  margin: 0;
  font-size: 16px;
  font-weight: 400;
  color: #909399;
}

@media (max-width: 1200px) {
  .banner-content {
    margin-left: 80px;
    max-width: calc(100% - 160px);
  }

  .recommend-card-wrap,
  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 800px) {
  .banner-content {
    margin-left: 24px;
    max-width: calc(100% - 48px);
  }

  .page-banner {
    height: auto;
    padding: 60px 0;
  }

  .recommend-card-wrap,
  .product-grid {
    grid-template-columns: 1fr;
  }
}
</style>
