<!--
  标题：         index.vue
  功能：         数据产品详情页面
  说明：         [补充说明（如使用场景、注意事项等）]
  当前版本：     1.3
  创建信息：     Created by  黄斌斌 on 2026-06-27
  修改记录：
  修改人：        黄斌斌
    -  2026-06-27：[修改内容]
    -  2026-08-04：证书改用 PdfToImage 渲染（鉴权下载后转图片）
    -  2026-08-04：点击证书弹框 FileViewer 预览
    -  2026-08-27：证书点击预览改用 CertificatePreview 组件 yaolei
  修改人：        沈鑫
    -  2026-12-08：「立即订购」增加登录校验，未登录提示「请先登录」并跳 4A 统一认证登录页（复用 request.ts 的 redirectToUamLogin），已登录仍走买方身份校验
    -  2026-12-11：立即订购 / 申请体验的前置校验统一改为复用 checkOrderEligibility，补充认证状态校验与去认证 / 去开通引导
    -  2026-12-16：持有方名称前新增来源图标（复用列表 titleIcon），与交易大厅列表展示保持一致
    -  2026-12-17：证书预览弹窗传入 show-footer=false，隐藏底部下载/关闭操作栏；「进入数商主页」按钮移至左侧主内容区，与操作按钮并排展示
 -->
<template>
  <div class="product-detail">
    <div v-loading="loading" class="product-detail__inner">
      <template v-if="product">
        <article class="detail-header">
          <div class="detail-header__main">
            <el-button type="primary" link class="order-back" @click="() => router.back()">
              <el-icon class="order-back__icon"><Back /></el-icon>
              <span class="order-back__text">返回</span>
            </el-button>
            <div class="detail-header__top">
              <div class="detail-header__summary">
                <img class="detail-header__cover" :src="productCover" alt="" />
                <div class="detail-header__content">
                  <div class="detail-header__title-row">
                    <div class="detail-header__title">{{ product.name }}</div>
                    <button
                      type="button"
                      class="favorite-btn"
                      :class="{ 'favorite-btn--active': product.isCollected }"
                      @click="handleFavorite(product.id, product.isCollected)"
                    >
                      <el-icon class="favorite-btn__icon">
                        <StarFilled v-if="product.isCollected" />
                        <Star v-else />
                      </el-icon>
                      <span>{{ product.isCollected ? '已收藏' : '收藏' }}</span>
                    </button>
                  </div>
                  <div class="detail-header__company">
                    <!-- 来源图标与交易大厅列表保持一致，使用同一 titleIcon 资源 -->
                    <img class="detail-header__company-icon" :src="titleIcon" alt="" />
                    <span class="detail-header__company-name">{{ product.dataProvider }}</span>
                  </div>
                </div>
              </div>
              <div v-if="getProductTypeLabel(product) || product.industryName || product.industry" class="detail-header__tags">
                <span v-if="getProductTypeLabel(product)" class="detail-header__tag detail-header__tag--primary">
                  {{ getProductTypeLabel(product) }}
                </span>
                <span v-if="product.industryName || product.industry" class="detail-header__tag detail-header__tag--secondary">
                  {{ product.industryName || product.industry }}
                </span>
              </div>
              <p class="detail-header__desc">{{ product.desc }}</p>
            </div>

            <div class="detail-header__metrics">
              <div class="metric-item">
                <span class="metric-item__icon" v-html="dataProductIconRaw" />
                <div class="metric-item__text">
                  <span class="metric-item__label">产品类型</span>
                  <span class="metric-item__value">{{ getProductTypeLabel(product) || '无' }}</span>
                </div>
              </div>
              <div class="metric-item">
                <span class="metric-item__icon" v-html="serverIconRaw" />
                <div class="metric-item__text">
                  <span class="metric-item__label">数据大小</span>
                  <span class="metric-item__value">{{ product.dataSize || '-' }}{{ getDictLabel(product.dataSizeUnit, data_size_unit) }}</span>
                </div>
              </div>
              <div v-if="product.dataQuality" class="metric-item">
                <span class="metric-item__icon" v-html="serverIconRaw" />
                <div class="metric-item__text">
                  <span class="metric-item__label">数据质量</span>
                  <span class="metric-item__value">{{ product.dataQuality }}</span>
                </div>
              </div>
            </div>

            <div class="detail-header__bottom">
              <div class="detail-header__price">
                <template v-if="product.price && product.pricingUnit">
                  <span class="detail-header__price-symbol">¥</span>
                  <span class="detail-header__price-amount">{{ product.price }}</span>
                  <span class="detail-header__price-unit">{{ getDictLabel(product.pricingUnit, data_product_pricing_unit) }}</span>
                </template>
                <span v-else class="detail-header__price-text">面议</span>
              </div>
              <div class="detail-header__actions">
                <button type="button" class="action-btn action-btn--primary" @click="handleSubscribe">立即订购</button>
                <button v-if="product.experienceStatus === '1'" type="button" class="action-btn" @click="handleApplyExperience">
                  申请体验{{ formatExperiencePrice(product.experiencePrice) }}
                </button>
                <button type="button" class="action-btn" @click="handleAddCart(product.id)">加入购物车</button>
                <button type="button" class="action-btn" @click="handleConsult">售前咨询</button>
                <!-- 进入数商主页按钮与左侧操作按钮并排展示 -->
                <button type="button" class="detail-header__merchant-btn" @click="handleGoMerchant">进入数商主页</button>
              </div>
            </div>
          </div>

          <aside class="detail-header__aside">
            <button
              v-if="product.certificateOssId || product.certificateOssIdFileUrl"
              type="button"
              class="detail-header__cert"
              aria-label="预览登记证书"
              @click="handleCertPreview"
            >
              <PdfToImage :pdf-url="product.certificateOssIdFileUrl" :oss-id="product.certificateOssId" :max-pages="1" />
            </button>
          </aside>
        </article>

        <!-- 基本信息 -->
        <div class="product-detail__info">
          <ProductDetailInfo
            :product="product"
            :reviews="reviews"
            :review-total="reviewTotal"
            :review-loading="reviewLoading"
            @load-more="handleLoadMoreReviews"
          />
        </div>
      </template>
    </div>

    <!-- 售前咨询弹框 -->
    <ConsultDialog ref="consultDialogRef" />

    <!-- 证书预览弹框 -->
    <CertificatePreview
      v-model="certPreviewVisible"
      :file-url="product?.certificateOssIdFileUrl || ''"
      :file-name="product?.certificateOssIdFileName || '证书.pdf'"
      :oss-id="product?.certificateOssId || ''"
      :show-footer="false"
    />
  </div>
</template>

<script setup lang="ts">
import PdfToImage from '@/components/PdfToImage/index.vue';
import CertificatePreview from '@/components/CertificatePreview/index.vue';
import { onMounted, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Star, StarFilled } from '@element-plus/icons-vue';
import dataProductIconRaw from '@/assets/icons/svg/chanpinmingcheng.svg?raw';
import serverIconRaw from '@/assets/icons/svg/shujusize.svg?raw';
import productCoverPlaceholder from '@/assets/images/data_quotientLogo.png';
import titleIcon from '@/assets/images/titleIcon.png';
import { addToCart, getDataProductDetail, getlistComment, moveToFavorite, removeFromFavorite } from '@/api/portal/tradingfloor';
import { ProductDetailData } from '@/api/portal/tradingfloor/detail/types';
import { CommentItem } from '@/api/portal/tradingfloor/types';
import { getDictLabel } from '@/utils/dict';
import { useCartStore } from '@/store/modules/cart';
import ProductDetailInfo from '../productDetailInfo/index.vue';
import ConsultDialog from '../consult/index.vue';
import { checkOrderEligibility } from '@/utils/checkOrderEligibility';

const REVIEW_PAGE_SIZE = 10;

const route = useRoute();
const router = useRouter();
const cartStore = useCartStore();
const consultDialogRef = ref<InstanceType<typeof ConsultDialog>>();
const product = ref<ProductDetailData | null>(null);
const reviews = ref<CommentItem[]>([]);
const reviewTotal = ref(0);
const reviewPageNum = ref(1);
const reviewLoading = ref(false);
const loading = ref(true);
const certPreviewVisible = ref(false);

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
const { data_product_pricing_unit } = toRefs<any>(proxy?.useDict('data_product_pricing_unit'));
const { data_size_unit } = toRefs<any>(proxy?.useDict('data_size_unit'));

const productCover = computed(() => {
  const currentProduct = product.value;
  if (!currentProduct) return productCoverPlaceholder;
  return (
    currentProduct.productImgOssIdList?.[0]?.fileUrl ||
    currentProduct.listingOssIdsList?.[0]?.fileUrl ||
    currentProduct.listingOssIdsFileUrl ||
    currentProduct.productImgOssIdFileUrl ||
    productCoverPlaceholder
  );
});

const getProductTypeLabel = (currentProduct: ProductDetailData) => {
  if (currentProduct.productTypeName) return currentProduct.productTypeName;
  if (!currentProduct.type) return '';
  return product_type.value?.find((item: DictDataOption) => String(item.value) === String(currentProduct.type))?.label || currentProduct.type;
};

/** 产品详情标签：与交易大厅列表保持一致，展示产品类型和行业分类。 */

/** 体验价格展示：0 或空不显示 */
const formatExperiencePrice = (price?: string | number) => {
  if (price == null || price === '') return '';
  const num = Number(price);
  if (Number.isNaN(num) || num <= 0) return '';
  return `（¥${price}）`;
};

/** 打开证书预览弹框 */
const handleCertPreview = () => {
  if (!product.value?.certificateOssIdFileUrl && product.value?.certificateOssId == null) {
    ElMessage.warning('暂无证书文件');
    return;
  }
  certPreviewVisible.value = true;
};

// 立即订购
const handleSubscribe = async () => {
  if (!product.value) return;

  if (!(await checkOrderEligibility())) return;
  router.push({ name: 'PortalTradeOrder', params: { id: product.value.id } });
};

/** 申请体验：跳转订单页（体验模式） */
const handleApplyExperience = async () => {
  if (!product.value) return;

  if (!(await checkOrderEligibility('申请体验'))) return;

  router.push({
    name: 'PortalTradeOrder',
    params: { id: product.value.id },
    query: { orderType: 'experience' }
  });
};

// 收藏产品
const handleFavorite = async (id: number, isCollected: boolean) => {
  if (isCollected) {
    await removeFromFavorite({
      itemIds: [id],
      dataType: 1
    });
    await getProductDetail();
    ElMessage.success(`取消收藏成功`);
    return;
  }
  await moveToFavorite({ itemIds: [id], dataType: 1 });
  await getProductDetail();
  ElMessage.success(`收藏成功`);
};

// 加入购物车
const handleAddCart = async (id: number) => {
  await addToCart({ productId: id.toString() });
  await cartStore.refreshAfterChange();
  ElMessage.success(`加入购物车成功`);
};

// 售前咨询
const handleConsult = () => {
  if (!product.value) return;
  consultDialogRef.value?.open({
    productId: product.value.id,
    dataType: 1,
    productName: product.value.name,
    company: product.value.dataProvider
  });
};

// 跳转数商大厅
const handleGoMerchant = () => {
  if (!product.value?.dataProviderId) return ElMessage.error('数商不存在');
  router.push({ name: 'PortalMerchantDetail', params: { id: product.value?.dataProviderId } });
};

// 获取产品评价列表
const fetchReviews = async (productId: number, append = false) => {
  if (reviewLoading.value) return;
  if (append && reviews.value.length >= reviewTotal.value) return;

  reviewLoading.value = true;
  try {
    const pageNum = append ? reviewPageNum.value + 1 : 1;
    const res = await getlistComment({
      pageNum,
      pageSize: REVIEW_PAGE_SIZE,
      productId
    });
    const rows = res.rows ?? [];
    reviewTotal.value = res.total ?? 0;
    if (append) {
      reviews.value = [...reviews.value, ...rows];
      reviewPageNum.value = pageNum;
    } else {
      reviews.value = rows;
      reviewPageNum.value = 1;
    }
  } catch {
    if (!append) {
      reviews.value = [];
      reviewTotal.value = 0;
      reviewPageNum.value = 1;
    }
  } finally {
    reviewLoading.value = false;
  }
};

const handleLoadMoreReviews = () => {
  if (!product.value) return;
  fetchReviews(product.value.id, true);
};

// 获取数据产品详情
const getProductDetail = async () => {
  loading.value = true;
  try {
    const res = (await getDataProductDetail(route.params.id as string)) as {
      data: ProductDetailData;
    };
    product.value = res.data;
    await fetchReviews(res.data.id);
  } finally {
    loading.value = false;
  }
};

// 初始化
onMounted(() => {
  getProductDetail();
});
</script>

<style src="./index.scss" scoped></style>
