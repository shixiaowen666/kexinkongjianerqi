<!--
  标题：         index.vue
  功能：         数据产品页（原交易大厅拆分）
  说明：         数据市场按新设计稿拆分为「数据产品」「数据资源」两个独立页面；本页负责数据产品的筛选、搜索、列表与订购入口
  当前版本：     2.2
  创建信息：     Created by  黄斌斌 on 2026-06-27
  修改记录：
  修改人：        黄斌斌
    -  2026-06-27：[修改内容]
    -  2026-08-03：搜索历史增加「历史记录」标题与清空全部
    -  2026-08-04：产品卡片购物车支持 isAdded 高亮与取消
    -  2026-08-05：参照新闻中心补充顶部 Banner
    -  2026-08-24：产品卡片按设计稿调整为左图右文 + 底部操作布局
  修改人：        沈鑫
    -  2026-12-08：「立即订购」增加登录校验，未登录提示「请先登录」并跳 4A 统一认证登录页（复用 request.ts 的 redirectToUamLogin），已登录仍走买方身份校验
    -  2026-12-11：立即订购 / 申请体验的前置校验统一改为复用 checkOrderEligibility，补充认证状态校验与去认证 / 去开通引导；数据市场按新设计稿拆分为数据产品页与数据资源页，本页改为数据产品专用（移除产品 / 资源 Tab 与资源逻辑），UI 改为左侧筛选栏 + 右侧搜索 / 结果 / 列表两栏布局，主色调整为门户深紫
    -  2026-12-14：筛选条件 4 个分组 icon 由蓝色 SVG 替换为紫色渐变 PNG（行业分类 / 数据类型 / 所属专区 / 产品类型）
    -  2026-12-15：计量单位由 listing_pricing_unit 字典改为本地常量 LISTING_PRICING_UNIT，移除对应 useDict 请求；推荐角标前置盾牌图标，配色改左至右渐变橙（#F77015→#C5430C）
-->
<template>
  <div class="hall-page">
    <div class="hall-page__body">
      <div class="hall-page__inner">
        <div class="hall-page__head">
          <h1 class="hall-page__title">数据产品</h1>
        </div>

        <div class="hall-layout">
          <!-- 左侧筛选侧栏 -->
          <aside v-loading="filterLoading" class="hall-sidebar filter-sidebar" element-loading-text="加载中...">
            <div class="filter-sidebar__head">
              <span class="filter-sidebar__title">
                <svg class="filter-sidebar__title-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 7h16M7 12h10M10 17h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                </svg>
                筛选条件
              </span>
              <button type="button" class="filter-sidebar__reset" @click="handleResetFilters">
                <el-icon><Refresh /></el-icon>
                重置
              </button>
            </div>

            <div v-for="group in filterGroups" :key="group.key" class="filter-group">
              <div class="filter-group__head">
                <span class="filter-group__title">
                  <span class="filter-group__icon"><img :src="group.icon" :alt="group.label" /></span>
                  {{ group.label }}
                </span>
                <span class="filter-group__unlimited" @click="handleClearGroup(group.key)">不限</span>
              </div>

              <el-checkbox-group v-model="filters[group.key]" class="filter-group__options" @change="handleFilterChange">
                <el-checkbox v-for="option in getVisibleOptions(group)" :key="option.value" :value="option.value">
                  {{ option.label }}
                </el-checkbox>
              </el-checkbox-group>

              <button v-if="hasMoreOptions(group)" type="button" class="filter-group__more" @click="toggleGroupExpand(group.key)">
                {{ isGroupExpanded(group.key) ? '收起' : '展开全部' }}
                <el-icon :class="{ 'is-expanded': isGroupExpanded(group.key) }"><CaretBottom /></el-icon>
              </button>
            </div>
          </aside>

          <!-- 右侧内容区 -->
          <section class="hall-main">
            <div class="hall-search">
              <svg class="hall-search__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.8" />
                <path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
              </svg>
              <el-input
                v-model="keyword"
                placeholder="搜索想要的数据: 数据产品名称、描述或标签"
                class="hall-search__input"
                maxlength="128"
                @keyup.enter="handleSearch"
              />
              <button class="hall-search__btn" type="button" @click="handleSearch">
                <svg-icon icon-class="send" />
                搜索
              </button>
            </div>

            <!-- 搜索历史：有记录时才展示，避免空态占位 -->
            <div v-if="searchHistory.length" class="search-history">
              <div class="search-history__header">
                <span class="search-history__title">历史记录：</span>
                <button type="button" class="search-history__clear" @click="handleHistoryClearAll">
                  <span>清空</span>
                </button>
              </div>
              <div class="search-history__list">
                <div v-for="(item, index) in searchHistory" :key="getHistoryKey(item, index)" class="search-history__item">
                  <button type="button" class="search-history__text" @click="handleHistoryClick(item)">
                    {{ getHistoryKeyword(item) }}
                  </button>
                  <button type="button" class="search-history__remove" aria-label="删除" @click.stop="handleHistoryRemove(item, index)">
                    <el-icon><Close /></el-icon>
                  </button>
                </div>
              </div>
            </div>

            <FilterResultBar
              :total="totalCount"
              :filters="filters"
              :filter-groups="filterGroups"
              @remove="removeSelectedFilter"
              @clear="clearSelectedFilters"
            >
              <template #actions>
                <el-select v-model="experienceStatus" class="sort-select" placeholder="全部产品" @change="handleFilterChange">
                  <el-option label="全部产品" value="" />
                  <el-option label="支持体验产品" value="2" />
                </el-select>
                <el-select v-model="sortType" class="sort-select" placeholder="默认排序" @change="handleFilterChange">
                  <el-option label="默认排序" value="default" />
                  <el-option label="价格从低到高" value="priceAsc" />
                  <el-option label="价格从高到低" value="priceDesc" />
                  <el-option label="销量最多" value="soldDesc" />
                </el-select>
                <el-date-picker
                  v-model="dateRange"
                  class="date-picker"
                  type="daterange"
                  range-separator="-"
                  start-placeholder="开始日期"
                  end-placeholder="结束日期"
                  value-format="YYYY-MM-DD"
                  @change="handleDateRangeChange"
                />
              </template>
            </FilterResultBar>

            <!-- 产品卡片列表 -->
            <div v-loading="loading" class="hall-grid product-grid" element-loading-text="加载中...">
              <article
                v-for="product in productList"
                :key="product.productId"
                class="product-card"
                :class="{ 'product-card--recommend': isProductRecommended(product) }"
              >
                <!-- 推荐角标：盾牌图标 + 文案，配色由 index.scss 控制 -->
                <span v-if="isProductRecommended(product)" class="product-card__recommend">
                  <img class="product-card__recommend-icon" :src="recommendShieldIcon" alt="" />
                  <span>推荐</span>
                </span>

                <div class="product-card__main">
                  <div class="product-card__cover">
                    <img class="product-card__cover-img" :src="getProductCover(product)" alt="" />
                    <img v-if="canProductExperience(product)" class="product-card__trial" :src="trialBadgeIcon" alt="可体验" />
                  </div>

                  <div class="product-card__content">
                    <div class="product-card__title" :title="product.productName">{{ product.productName }}</div>
                    <div class="product-card__company">
                      <img class="product-card__company-icon" :src="titleIcon" alt="" />
                      <span class="product-card__company-name">来源：{{ product.dataProvider }}</span>
                    </div>
                    <div class="product-card__tags">
                      <span v-if="getProductTypeLabel(product)" class="product-card__tag product-card__tag--primary">
                        {{ getProductTypeLabel(product) }}
                      </span>
                      <span v-if="getProductIndustryLabel(product)" class="product-card__tag">
                        {{ getProductIndustryLabel(product) }}
                      </span>
                    </div>
                    <p class="product-card__desc" :title="product.productDesc">{{ product.productDesc }}</p>
                  </div>
                </div>

                <div class="product-card__footer">
                  <div class="product-card__price">
                    <template v-if="product.price && product.pricingUnit">
                      <span class="product-card__price-symbol">¥</span>
                      <span class="product-card__price-amount">{{ product.price }}</span>
                      <span class="product-card__price-unit">
                        {{ LISTING_PRICING_UNIT.find((item) => item.value === product.pricingUnit)?.label }}
                      </span>
                    </template>
                    <span v-else class="product-card__price-text">面议</span>
                  </div>
                  <span class="product-card__sold">已售：{{ product.sellCount ?? 0 }}</span>
                </div>

                <!-- 悬停时底部滑出操作区，保持卡片常态简洁 -->
                <div class="product-card__actions">
                  <button type="button" class="product-card__order-btn" @click.stop="handleOrder(product)">立即订购</button>
                  <button
                    v-if="product.experienceStatus === '1'"
                    type="button"
                    class="product-card__trial-btn"
                    @click.stop="handleApplyExperience(product)"
                  >
                    申请体验
                  </button>
                  <button type="button" class="product-card__detail-btn" @click.stop="handleViewDetail(product)">查看详情</button>
                  <button
                    type="button"
                    class="product-card__cart-btn"
                    :class="{ 'product-card__cart-btn--added': product.isAdded }"
                    :aria-label="product.isAdded ? '取消购物车' : '加入购物车'"
                    @click.stop="handleToggleCart(product)"
                  >
                    <span class="product-card__cart-icon" aria-hidden="true" />
                  </button>
                </div>
              </article>
            </div>

            <pagination
              v-show="totalCount > 0"
              :page-sizes="[12, 24, 48, 96]"
              v-model:page="pageNum"
              v-model:limit="pageSize"
              :total="totalCount"
              @pagination="getList"
            />
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="DataProductHall">
import { computed, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { CaretBottom, Close, Refresh } from '@element-plus/icons-vue';
import industryCategoryIcon from '@/assets/icons/png/industryCategory.png';
import dataTypeIcon from '@/assets/icons/png/dataType.png';
import dataTradeIcon from '@/assets/icons/png/zone.png';
import chanpinleixingIcon from '@/assets/icons/png/productType.png';
import titleIcon from '@/assets/images/titleIcon.png';
import trialBadgeIcon from '@/assets/images/tiyan.png';
// 推荐角标盾牌图标（由用户提供图片落地到 assets）
import recommendShieldIcon from '@/assets/images/recommendShield.png';
import productCoverPlaceholder from '@/assets/images/data_quotientLogo.png';
import { getDataProductList, getFavoriteList, addToCart, deleteCartItem, getSearchKeywords, deleteSearchKeywords } from '@/api/portal/tradingfloor';
import { ProductItem } from '@/api/portal/tradingfloor/types';
import { getIndustryClassificationOptions } from '@/utils/industryClassification';
import FilterResultBar from '@/components/FilterResultBar/index.vue';
import { useCartStore } from '@/store/modules/cart';
import { checkOrderEligibility } from '@/utils/checkOrderEligibility';
import { LISTING_PRICING_UNIT } from '@/utils/dict';

interface FilterOption {
  label: string;
  value: string | number;
}

interface FilterGroup {
  key: string;
  label: string;
  icon: string;
  options: FilterOption[];
}

/** 筛选分组折叠阈值：默认展示前 4 项，超出后提供「展开全部」 */
const FILTER_COLLAPSE_LIMIT = 4;

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 数据类型
const { data_type } = toRefs<any>(proxy?.useDict('data_type'));
// 产品类型
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
const FILTER_TITLE_KEY_MAP: Record<string, string> = {
  所属专区: 'zone',
  产品类型: 'productType'
};
const router = useRouter();
const cartStore = useCartStore();
const keyword = ref('');
const sortType = ref('default');
/** 体验筛选：空=全部产品，1=支持体验产品 */
const experienceStatus = ref('');
const dateRange = ref<[string, string] | null>(null);
const pageNum = ref(1);
const pageSize = ref(12);
const searchHistory = ref([]);
const MAX_SEARCH_HISTORY = 8;
// 数据产品列表
const productList = ref<ProductItem[]>([]);
// 总条数
const totalCount = ref(0);
// 筛选区加载状态
const filterLoading = ref(false);
// 列表加载状态
const loading = ref(false);
// 已展开的筛选分组
const expandedGroups = ref<string[]>([]);

const filters = reactive<Record<string, Array<string | number>>>({
  industry: [],
  dataType: [],
  zone: [],
  productType: []
});

const industryOptions = ref<FilterOption[]>([]);
const zoneOptions = ref<FilterOption[]>([]);
const productTypeOptions = ref<FilterOption[]>([]);

// 数据产品筛选分组：行业分类 / 数据类型 / 所属专区 / 产品类型
const filterGroups = computed<FilterGroup[]>(() => [
  {
    key: 'industry',
    label: '行业分类',
    icon: industryCategoryIcon,
    options: industryOptions.value
  },
  {
    key: 'dataType',
    label: '数据类型',
    icon: dataTypeIcon,
    options: (data_type.value ?? []).map((item: DictDataOption) => ({
      label: item.label,
      value: item.value
    }))
  },
  {
    key: 'zone',
    label: '所属专区',
    icon: dataTradeIcon,
    options: zoneOptions.value
  },
  {
    key: 'productType',
    label: '产品类型',
    icon: chanpinleixingIcon,
    options: (product_type.value ?? []).map((item: DictDataOption) => ({
      label: item.label,
      value: item.value
    }))
  }
]);

/** 折叠态仅展示前 N 项 */
const getVisibleOptions = (group: FilterGroup) => {
  if (isGroupExpanded(group.key)) return group.options;
  return group.options.slice(0, FILTER_COLLAPSE_LIMIT);
};

const hasMoreOptions = (group: FilterGroup) => group.options.length > FILTER_COLLAPSE_LIMIT;

const isGroupExpanded = (key: string) => expandedGroups.value.includes(key);

const toggleGroupExpand = (key: string) => {
  const index = expandedGroups.value.indexOf(key);
  if (index >= 0) {
    expandedGroups.value.splice(index, 1);
  } else {
    expandedGroups.value.push(key);
  }
};

const removeSelectedFilter = (tag: { key: string; value: string | number }) => {
  filters[tag.key] = (filters[tag.key] ?? []).filter((value) => String(value) !== String(tag.value));
  handleFilterChange();
};

const clearSelectedFilters = () => {
  filterGroups.value.forEach((group) => {
    filters[group.key] = [];
  });
  handleFilterChange();
};

/** 点击「不限」清空当前分组 */
const handleClearGroup = (key: string) => {
  filters[key] = [];
  handleFilterChange();
};

/** 重置全部筛选与折叠状态 */
const handleResetFilters = () => {
  Object.keys(filters).forEach((key) => {
    filters[key] = [];
  });
  expandedGroups.value = [];
  handleFilterChange();
};

const setFilterOptions = (key: string, options: FilterOption[]) => {
  if (key === 'zone') {
    zoneOptions.value = options;
  } else if (key === 'productType') {
    productTypeOptions.value = options;
  }
};

// 加载行业分类选项
const loadIndustryOptions = async () => {
  industryOptions.value = await getIndustryClassificationOptions();
};

// 加载产品筛选项（所属专区 / 产品类型）
const loadProductOptions = async () => {
  try {
    const res = await getFavoriteList();
    (res.data ?? []).forEach((group) => {
      const key = FILTER_TITLE_KEY_MAP[group.title];
      if (!key) return;

      setFilterOptions(
        key,
        group.items.map((item) => ({
          label: item.name,
          value: item.name
        }))
      );
    });
  } catch {
    zoneOptions.value = [];
    productTypeOptions.value = [];
  }
};

// 加载筛选选项
const loadFilterOptions = async () => {
  filterLoading.value = true;
  try {
    await Promise.all([getSearchKeywordsList(), loadIndustryOptions(), loadProductOptions()]);
  } finally {
    filterLoading.value = false;
  }
};

const getHistoryKeyword = (item: unknown) => {
  if (typeof item === 'string') return item;
  if (item && typeof item === 'object' && 'keyword' in item) {
    return String((item as { keyword?: string }).keyword ?? '');
  }
  return '';
};

const getHistoryId = (item: unknown) => {
  if (item && typeof item === 'object' && 'id' in item) {
    const id = (item as { id?: string | number }).id;
    return id == null || id === '' ? undefined : id;
  }
  return undefined;
};

const getHistoryKey = (item: unknown, index: number) => {
  const id = getHistoryId(item);
  if (id != null) return `id-${id}`;
  const kw = getHistoryKeyword(item);
  return kw ? `kw-${kw}-${index}` : `idx-${index}`;
};

const saveSearchHistory = (value: string) => {
  searchHistory.value = [value, ...searchHistory.value.filter((item) => getHistoryKeyword(item) !== value)].slice(0, MAX_SEARCH_HISTORY);
};

// 搜索
const handleSearch = async () => {
  const kw = keyword.value.trim();
  if (kw) {
    saveSearchHistory(kw);
  }
  pageNum.value = 1;
  // 搜索接口会落库关键词，需等列表请求完成后再拉历史，否则会被旧数据覆盖
  await getList();
  if (kw) {
    await getSearchKeywordsList();
  }
};

// 过滤条件变化
const handleFilterChange = () => {
  pageNum.value = 1;
  getList();
};

// 日期范围变化
const handleDateRangeChange = () => {
  pageNum.value = 1;
  getList();
};

// 点击搜索历史
const handleHistoryClick = (item: any) => {
  keyword.value = getHistoryKeyword(item);
  handleSearch();
};

// 删除单条搜索历史
const handleHistoryRemove = async (item: unknown, index: number) => {
  const id = getHistoryId(item);
  if (id != null) {
    try {
      await deleteSearchKeywords({ keywordIds: [id.toString()], type: 1, all: false });
    } catch {
      return;
    }
    searchHistory.value = searchHistory.value.filter((historyItem) => getHistoryId(historyItem) !== id);
    return;
  }

  searchHistory.value = searchHistory.value.filter((_, historyIndex) => historyIndex !== index);
};

/** 清空全部搜索历史 */
const handleHistoryClearAll = async () => {
  if (!searchHistory.value.length) {
    return;
  }
  ElMessageBox.confirm(`确定删除全部搜索历史吗？`, '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await deleteSearchKeywords({ type: 1, all: true });
    searchHistory.value = [];
  });
};

/** 是否展示推荐标签 */
const isProductRecommended = (product: ProductItem) => {
  const value = product.isEndorse;
  return value === 1 || value === '1' || value === true;
};

/** 是否可体验 */
const canProductExperience = (product: ProductItem) => {
  const value = product.experienceStatus;
  return value === 1 || value === '1' || value === true;
};

/** 产品封面：取图片列表首条 */
const getProductCover = (product: ProductItem) => product.productImgOssIdList?.[0]?.fileUrl || productCoverPlaceholder;

/** 产品类型文案 */
const getProductTypeLabel = (product: ProductItem) => {
  if (product.productTypeName) return product.productTypeName;
  if (!product.productType) return '';
  return product_type.value?.find((item: DictDataOption) => String(item.value) === String(product.productType))?.label || product.productType;
};

/** 行业分类文案 */
const getProductIndustryLabel = (product: ProductItem) => product.industryName || product.industry || '';

// 立即订购
const handleOrder = async (product: ProductItem) => {
  if (!(await checkOrderEligibility())) return;
  router.push({ name: 'PortalTradeOrder', params: { id: product.productId } });
};

/** 申请体验：跳转订单页（体验模式） */
const handleApplyExperience = async (product: ProductItem) => {
  if (!(await checkOrderEligibility('申请体验'))) return;

  router.push({
    name: 'PortalTradeOrder',
    params: { id: product.productId },
    query: { orderType: 'experience' }
  });
};

// 查看详情
const handleViewDetail = (product: ProductItem) => {
  router.push({ name: 'PortalTradeDetail', params: { id: product.productId } });
};

/** 加入 / 取消购物车 */
const handleToggleCart = async (product: ProductItem) => {
  if (product.isAdded) {
    const cartId = cartStore.getCartIdByProductId(product.productId);
    if (cartId == null) {
      ElMessage.warning('未找到对应购物车项，请稍后重试');
      await cartStore.fetchCartList();
      return;
    }
    await deleteCartItem([cartId]);
    product.isAdded = false;
    cartStore.removeByProductId(product.productId);
    ElMessage.success('已取消购物车');
    return;
  }
  await addToCart({ productId: product.productId });
  product.isAdded = true;
  await cartStore.refreshAfterChange();
  ElMessage.success('加入购物车成功');
};

// 查询数据产品列表
const getList = async () => {
  loading.value = true;
  try {
    const params: Record<string, string | number> = {
      pageNum: pageNum.value,
      pageSize: pageSize.value
    };

    // 关键词
    const kw = keyword.value.trim();
    if (kw) {
      params.keyword = keyword.value;
    }

    // 行业分类
    if (filters.industry.length) {
      params.industryCodes = filters.industry.join(',');
    }

    // 数据类型
    if (filters.dataType.length) {
      params.dataTypes = filters.dataType.join(',');
    }

    // 所属专区
    if (filters.zone.length) {
      params.sourceCategories = filters.zone.join(',');
    }

    // 产品类型
    if (filters.productType.length) {
      params.productTypes = filters.productType.join(',');
    }

    // 体验状态：全部传空，支持体验传 1
    if (experienceStatus.value) {
      params.experienceStatus = experienceStatus.value;
    }

    switch (sortType.value) {
      case 'priceAsc':
        params.orderByColumn = 'price';
        params.isAsc = 'asc';
        break;
      case 'priceDesc':
        params.orderByColumn = 'price';
        params.isAsc = 'desc';
        break;
      case 'soldDesc':
        params.orderByColumn = 'sellCount';
        params.isAsc = 'desc';
        break;
      default:
        break;
    }

    if (dateRange.value?.length === 2) {
      params.startDate = dateRange.value[0];
      params.endDate = dateRange.value[1];
    }

    const productRes = await getDataProductList(params);
    productList.value = productRes.rows ?? [];
    totalCount.value = productRes.total ?? 0;
  } finally {
    loading.value = false;
  }
};

// 获取用户搜索关键词（数据产品类型固定为 1）
const getSearchKeywordsList = async () => {
  const res = await getSearchKeywords({ types: 1, count: 10 });
  searchHistory.value = res.data ?? [];
};
// 初始化
onMounted(async () => {
  await loadFilterOptions();
  await getList();
});
</script>

<style src="../../../assets/styles/portal-hall.scss" scoped></style>
<style src="./index.scss" scoped></style>
