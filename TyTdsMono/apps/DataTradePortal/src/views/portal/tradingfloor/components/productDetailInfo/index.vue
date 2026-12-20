<!--
  标题：      productDetailInfo/index.vue
  功能：      门户交易大厅数据产品详情展示组件
  说明：      基础信息/持有方信息/计量与交付/评价信息分区展示；产品数据由父组件透传
  当前版本：  1.2
  修改记录：
  修改人：       沈鑫
    -  2026-11-09：覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；补齐文件头信息块
    -  2026-12-15：计量单位由 listing_pricing_unit 字典改为本地常量 LISTING_PRICING_UNIT，移除对应 useDict 请求
    -  2026-12-16：交付方式说明文件无值时仅展示「无」文本，不渲染链接及预览点击事件
    -  2026-12-17：数据规模无数值时显示 "-"+单位（如 -MB），与上方 productDetail 数据大小展示保持一致
-->
<template>
  <section class="product-detail-info">
    <div class="product-detail-info__title">基本信息</div>
    <div class="info-grid">
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">数据产品标识码：</span>
          <span class="info-row__value">{{ displayText(product.identifier) }}</span>
        </div>
        <div class="info-row">
          <span class="info-row__label">行业分类：</span>
          <span class="info-row__value">{{ displayText(product.industry) }}</span>
        </div>
        <div class="info-row">
          <span class="info-row__label">覆盖时间范围：</span>
          <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
          <span class="info-row__value">
            <TimeRangeText :start="product.coverageStartTime ?? ''" :end="product.coverageEndTime ?? ''" placeholder="无" />
          </span>
        </div>
        <div class="info-row">
          <span class="info-row__label">地域分类：</span>
          <span class="info-row__value">{{ displayText(product.region) }}</span>
        </div>
      </div>
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">产品名称：</span>
          <span class="info-row__value">{{ displayText(product.name) }}</span>
        </div>
        <div class="info-row">
          <span class="info-row__label">使用限制：</span>
          <span class="info-row__value">{{ displayText(product.usageLimit) }}</span>
        </div>
        <div class="info-row">
          <span class="info-row__label">是否涉及个人信息：</span>
          <span class="info-row__value">{{ personalInfoText }}</span>
        </div>
        <div class="info-row">
          <span class="info-row__label">首次上架时间：</span>
          <span class="info-row__value">{{ displayText(product.listTime) }}</span>
        </div>
      </div>
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">产品类型：</span>
          <span class="info-row__value">{{ getDictLabel(product.type, product_type) || '无' }}</span>
        </div>
        <div class="info-row">
          <span class="info-row__label">授权使用：</span>
          <span class="info-row__value">{{ authorizationUseText }}</span>
        </div>
        <div class="info-row">
          <span class="info-row__label">更新时间：</span>
          <span class="info-row__value">{{ displayText(product.updateTime) }}</span>
        </div>
      </div>
      <!-- 产品描述另起一行，放在地域分类下方全宽展示 -->
      <div class="info-row info-row--full">
        <span class="info-row__label">产品描述：</span>
        <span class="info-row__value">{{ displayText(product.desc) }}</span>
      </div>
    </div>

    <div class="product-detail-info__title">持有方信息</div>
    <div class="info-grid">
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">产品持有方：</span>
          <span class="info-row__value">{{ displayText(product.dataProvider) }}</span>
        </div>
      </div>
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">持有方类型：</span>
          <span class="info-row__value">{{ getDictLabel(product.dataProviderType, provider_type) || '无' }}</span>
        </div>
      </div>
    </div>

    <div class="product-detail-info__title">数据概览</div>
    <div class="info-grid">
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">数据主体：</span>
          <span class="info-row__value">{{ getDictLabel(product.dataSubject, data_subject) || '无' }}</span>
        </div>
      </div>
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">数据规模：</span>
          <span class="info-row__value">{{ dataSizeText }}</span>
        </div>
      </div>
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">更新频率：</span>
          <span class="info-row__value">{{ displayText(product.updateFrequencyDesc) }}</span>
        </div>
      </div>
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">交付方式：</span>
          <span class="info-row__value">{{ getDictLabel(product.deliveryMethod, delivery_type) || '无' }}</span>
        </div>
      </div>
    </div>

    <div class="product-detail-info__title">计量信息</div>
    <div class="info-grid">
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">计量方式：</span>
          <span class="info-row__value">{{ getDictLabel(product.pricingWay, listing_pricing_way) || '无' }}</span>
        </div>
      </div>
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">单价：</span>
          <span class="info-row__value">{{ displayText(product.price) }}</span>
        </div>
      </div>
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">计量单位：</span>
          <span class="info-row__value">{{ getDictLabel(product.pricingUnit, LISTING_PRICING_UNIT) || '无' }}</span>
        </div>
      </div>
      <div class="info-grid__col">
        <div class="info-row">
          <span class="info-row__label">交付方式说明文件：</span>
          <!-- 无文件时仅展示「无」文本，避免渲染可点击链接及预览事件 -->
          <span v-if="!hasDeliveryFile" class="info-row__value">无</span>
          <el-link
            v-else
            type="primary"
            underline="never"
            class="info-link"
            @click="
              openFilePreview({
                url: product.deliveryMethodDescriptionFileOssIdFileUrl,
                ossId: product.deliveryMethodDescriptionFileOssId,
                fileName: product.deliveryMethodDescriptionFileOssIdFileName
              })
            "
          >
            {{ displayText(product.deliveryMethodDescriptionFileOssIdFileName) }}
          </el-link>
        </div>
      </div>
    </div>

    <div class="product-detail-info__title">评价信息</div>
    <div class="review-list">
      <template v-if="reviews.length">
        <article v-for="review in reviews" :key="review.id" class="review-item">
          <img class="review-item__avatar" :src="review.avatar || profileImg" :alt="review.userName" />
          <div class="review-item__body">
            <div class="review-item__head">
              <span class="review-item__name">{{ review.userName }}</span>
              <span class="review-item__date">{{ review.commentTime }}</span>
            </div>
            <el-rate :model-value="review.grade" disabled />
            <p class="review-item__content">{{ review.content }}</p>
          </div>
        </article>
      </template>
      <el-empty v-else description="暂无评价数据" :image-size="80" />
    </div>
    <div v-if="reviewTotal > 0" class="review-footer">
      <button v-if="hasMoreReviews" type="button" class="review-footer__more" :disabled="reviewLoading" @click="emit('load-more')">
        {{ reviewLoading ? '加载中...' : '加载更多' }}
      </button>
      <p v-else class="review-footer__done">已显示全部{{ reviewTotal }}条评价</p>
      <div ref="loadMoreSentinelRef" class="review-footer__sentinel" aria-hidden="true" />
    </div>

    <!-- 文件预览弹窗：仅打开时挂载，避免空 fileUrl / 预览依赖过早加载 -->
    <FileViewer v-if="previewVisible" v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" />
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import profileImg from '@/assets/images/profile.jpg';
import type { ProductDetailData } from '@/api/portal/tradingfloor/detail/types';
import type { CommentItem } from '@/api/portal/tradingfloor/types';
import { getDictLabel, LISTING_PRICING_UNIT } from '@/utils/dict';
import FileViewer from '@/components/FileViewer/index.vue';
import { TimeRangeText } from '@trustspace/components';

const props = withDefaults(
  defineProps<{
    product: ProductDetailData;
    reviews: CommentItem[];
    reviewTotal?: number;
    reviewLoading?: boolean;
  }>(),
  {
    reviewTotal: 0,
    reviewLoading: false
  }
);

const emit = defineEmits<{
  'load-more': [];
}>();

/** 空值统一展示「无」 */
const displayText = (value?: string | number | null) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** 是否存在有效的交付方式说明文件：文件名非空且不为「无」时才渲染链接与预览事件 */
const hasDeliveryFile = computed(() => {
  const name = props.product.deliveryMethodDescriptionFileOssIdFileName;
  return name != null && String(name).trim() !== '' && String(name).trim() !== '无';
});

/** 文件预览弹窗 */
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

/**
 * 打开文件预览
 * 无 fileUrl 时用 fileName 识别类型，再用 ossId 鉴权下载
 */
const openFilePreview = (file?: string | { url?: string; ossId?: string | number; fileName?: string }) => {
  if (typeof file === 'string') {
    if (!file) {
      ElMessage.warning('暂无可预览文件');
      return;
    }
    previewFileUrl.value = file;
    previewFileName.value = '';
    previewOssId.value = '';
    previewVisible.value = true;
    return;
  }

  const fileName = file?.fileName || '';
  const ossId = file?.ossId ?? '';
  const fileUrl = file?.url || '';
  if (!fileUrl && (ossId === '' || ossId == null)) {
    ElMessage.warning('暂无可预览文件');
    return;
  }

  previewFileName.value = fileName;
  previewOssId.value = ossId;
  // 无真实 url 时拼伪路径，保证 FileViewer 能解析后缀并选对 Viewer
  previewFileUrl.value = fileUrl || (fileName ? `/${fileName}` : '');
  previewVisible.value = true;
};

const loadMoreSentinelRef = ref<HTMLElement | null>(null);
const autoLoadEnabled = ref(false);
let loadMoreObserver: IntersectionObserver | null = null;

const hasMoreReviews = computed(() => props.reviews.length < props.reviewTotal);

const setupLoadMoreObserver = async () => {
  await nextTick();
  loadMoreObserver?.disconnect();
  if (!loadMoreSentinelRef.value || !hasMoreReviews.value) return;

  loadMoreObserver = new IntersectionObserver(
    (entries) => {
      if (!autoLoadEnabled.value || props.reviewLoading) return;
      if (entries.some((entry) => entry.isIntersecting)) {
        emit('load-more');
      }
    },
    { root: null, rootMargin: '120px 0px', threshold: 0 }
  );
  loadMoreObserver.observe(loadMoreSentinelRef.value);
};

const enableAutoLoadOnScroll = () => {
  if (autoLoadEnabled.value) return;
  autoLoadEnabled.value = true;
  setupLoadMoreObserver();
};

watch(
  () => [props.reviews.length, props.reviewTotal, props.reviewLoading] as const,
  () => {
    setupLoadMoreObserver();
  }
);

watch(
  () => props.reviewTotal,
  () => {
    autoLoadEnabled.value = false;
  }
);

onMounted(() => {
  setupLoadMoreObserver();
  window.addEventListener('scroll', enableAutoLoadOnScroll, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', enableAutoLoadOnScroll);
  loadMoreObserver?.disconnect();
  loadMoreObserver = null;
});

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { delivery_type } = toRefs<any>(proxy?.useDict('delivery_type'));
const { data_subject } = toRefs<any>(proxy?.useDict('data_subject'));
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
const { provider_type } = toRefs<any>(proxy?.useDict('provider_type'));
const { listing_pricing_way } = toRefs<any>(proxy?.useDict('listing_pricing_way'));
const { data_size_unit } = toRefs<any>(proxy?.useDict('data_size_unit'));
const { personal_information } = toRefs<any>(proxy?.useDict('personal_information'));

// 覆盖时间范围改由模板中 TimeRangeText 直接渲染（product.coverageStartTime / product.coverageEndTime），不再本地拼接

/** 是否涉及个人信息 */
const personalInfoText = computed(() => {
  const val = props.product.personalInformation;
  const label = getDictLabel(val, personal_information.value);
  if (label !== '-') return label;
  const raw = String(val ?? '');
  if (raw === '0' || raw === '否') return '否';
  if (raw === '1' || raw === '是') return '是';
  return displayText(val);
});

/** 授权使用 */
const authorizationUseText = computed(() => {
  const val = String(props.product.authorize ?? '');
  if (val == '1' || val === '是') return '是';
  if (val == '0' || val === '否') return '否';
  return displayText(props.product.authorize);
});

/** 数据规模：数值 + 单位；无数值时用 "-" 占位，与上方 productDetail 数据大小展示保持一致（如 -MB） */
const dataSizeText = computed(() => {
  const size = props.product.dataSize || '-';
  const unitLabel = getDictLabel(props.product.dataSizeUnit, data_size_unit.value);
  const unit = unitLabel === '-' ? '' : unitLabel;
  return `${size}${unit}`;
});
</script>

<style src="./index.scss" scoped></style>
