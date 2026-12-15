<!--
  标题：         index.vue
  功能：         交易大厅主页面
  说明：         [补充说明（如使用场景、注意事项等）]
  当前版本：     1.0
  创建信息：     Created by  黄斌斌 on 2026-06-27
  修改记录：
  修改人：        黄斌斌
    -  2026-06-27：[修改内容]
    -  2026-08-03：搜索历史增加「历史记录」标题与清空全部
    -  2026-08-04：产品卡片购物车支持 isAdded 高亮与取消
    -  2026-08-05：参照新闻中心补充顶部 Banner
    -  2026-08-24：产品卡片按设计稿调整为左图右文 + 底部操作布局
 -->
<template>
  <div class="trading-floor">
    <div class="trading-floor__body">
      <div class="trading-floor__inner">
        <div class="trading-floor__title">交易大厅</div>
        <!-- 数据产品和数据资源切换 -->
        <div class="trading-floor__tabs">
          <button
            v-for="tab in hallTabs"
            :key="tab.key"
            type="button"
            :class="['trading-floor__tab', { 'trading-floor__tab--active': activeHallTab === tab.key }]"
            @click="handleHallTabChange(tab.key)"
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="trading-floor__search">
          <div class="search-box">
            <div class="search-box__field">
              <div class="search-box__input-area">
                <el-input
                  v-model="keyword"
                  :placeholder="activeHallTab === 'product' ? '搜索想要的数据: 产品名称、描述或发布企业' : '搜索想要的数据: 资源名称、描述或发布企业'"
                  class="search-box__input"
                  @keyup.enter="handleSearch"
                  maxlength="128"
                />
              </div>
            </div>
            <button class="search-btn" type="button" @click="handleSearch">
              <svg-icon icon-class="send" />
              搜索
            </button>
          </div>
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
        </div>

        <div v-loading="filterLoading" class="filter-panel" element-loading-text="加载中...">
          <div v-for="group in filterGroups" :key="group.key" class="filter-row">
            <div class="filter-row__label">
              <span class="filter-row__icon">
                <img :src="group.icon" :alt="group.label" />
              </span>
              <span class="filter-row__text">{{ group.label }}</span>
            </div>

            <div v-if="group.key === 'format'" class="filter-row__options format-filter">
              <div v-for="option in group.treeOptions || []" :key="option.value" class="format-filter__item">
                <el-checkbox
                  :model-value="getFormatParentChecked(option)"
                  :indeterminate="getFormatParentIndeterminate(option)"
                  @change="(val: CheckboxValueType) => handleFormatParentChange(option, val)"
                >
                  {{ option.label }}
                </el-checkbox>
                <el-popover
                  v-if="option.children?.length"
                  placement="bottom-start"
                  :width="420"
                  trigger="click"
                  popper-class="format-filter-popper"
                  @show="expandedFormatKey = String(option.value)"
                  @hide="handleFormatPopoverHide(option.value)"
                >
                  <template #reference>
                    <button
                      type="button"
                      class="format-filter__arrow"
                      :class="{ 'is-expanded': expandedFormatKey === String(option.value) }"
                      aria-label="展开子格式"
                    >
                      <el-icon><CaretBottom /></el-icon>
                    </button>
                  </template>
                  <el-checkbox-group v-model="filters.format" class="format-filter__children" @change="handleFilterChange">
                    <el-checkbox v-for="child in option.children" :key="child.value" :value="child.value">
                      {{ child.label }}
                    </el-checkbox>
                  </el-checkbox-group>
                </el-popover>
              </div>
            </div>

            <el-checkbox-group v-else v-model="filters[group.key]" class="filter-row__options" @change="handleFilterChange">
              <el-checkbox v-for="option in group.options" :key="option.value" :value="option.value">
                {{ option.label }}
              </el-checkbox>
            </el-checkbox-group>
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
            <el-select
              v-if="activeHallTab === 'product'"
              v-model="experienceStatus"
              class="sort-select"
              placeholder="全部产品"
              @change="handleFilterChange"
            >
              <el-option label="全部产品" value="" />
              <el-option label="支持体验产品" value="2" />
            </el-select>
            <el-select v-model="sortType" class="sort-select" placeholder="默认排序" @change="handleFilterChange">
              <el-option label="默认排序" value="default" />
              <template v-if="activeHallTab === 'product'">
                <el-option label="价格从低到高" value="priceAsc" />
                <el-option label="价格从高到低" value="priceDesc" />
                <el-option label="销量最多" value="soldDesc" />
              </template>
              <template v-else>
                <el-option label="创建时间升序" value="timeAsc" />
                <el-option label="创建时间降序" value="timeDesc" />
              </template>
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

        <!-- 卡片列表 -->
        <div v-loading="loading" class="product-grid" element-loading-text="加载中...">
          <template v-if="activeHallTab === 'product'">
            <article v-for="product in productList" :key="product.productId" class="product-card">
              <img v-if="isProductRecommended(product)" class="product-card__recommend" :src="recommendBadgeIcon" alt="推荐" />

              <div class="product-card__main">
                <div class="product-card__cover">
                  <img class="product-card__cover-img" :src="getProductCover(product)" alt="" />
                  <img v-if="canProductExperience(product)" class="product-card__trial-badge" :src="trialBadgeIcon" alt="可体验" />
                </div>

                <div class="product-card__content">
                  <div class="product-card__title" :title="product.productName">{{ product.productName }}</div>
                  <div class="product-card__tags">
                    <span v-if="getProductTypeLabel(product)" class="product-card__tag product-card__tag--primary">
                      {{ getProductTypeLabel(product) }}
                    </span>
                    <span v-if="getProductIndustryLabel(product)" class="product-card__tag">
                      {{ getProductIndustryLabel(product) }}
                    </span>
                  </div>
                  <div class="product-card__company">
                    <img class="product-card__company-icon" :src="titleIcon" alt="" />
                    <span class="product-card__company-name">{{ product.dataProvider }}</span>
                  </div>
                  <p class="product-card__desc" :title="product.productDesc">{{ product.productDesc }}</p>
                </div>
              </div>

              <div class="product-card__bottom">
                <div class="product-card__bottom-slider">
                  <div class="product-card__footer">
                    <div class="product-card__price">
                      <template v-if="product.price && product.pricingUnit">
                        <span class="product-card__price-symbol">¥</span>
                        <span class="product-card__price-amount">{{ product.price }}</span>
                        <span class="product-card__price-unit">
                          {{ listing_pricing_unit.find((item) => item.value === product.pricingUnit)?.label }}
                        </span>
                      </template>
                      <span v-else class="product-card__price-text">面议</span>
                    </div>
                    <span class="product-card__sold">已售：{{ product.sellCount ?? 0 }}</span>
                  </div>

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
                </div>
              </div>
            </article>
          </template>
          <template v-else>
            <article v-for="resource in resourceList" :key="resource.resourceId" class="resource-card">
              <div class="resource-card__body">
                <div class="resource-card__title">{{ resource.resourceName }}</div>
                <div class="resource-card__company">
                  <img class="resource-card__company-icon" :src="titleIcon" alt="" />
                  <span class="resource-card__company-name">{{ resource.dataProvider }}</span>
                </div>
                <p class="resource-card__desc">{{ resource.resourceDesc }}</p>
              </div>

              <div class="resource-card__actions">
                <button type="button" class="resource-card__detail-btn" @click.stop="handleViewResourceDetail(resource)">查看详情</button>
              </div>
            </article>
          </template>
        </div>

        <pagination
          v-show="totalCount > 0"
          :page-sizes="[12, 24, 48, 96]"
          v-model:page="pageNum"
          v-model:limit="pageSize"
          :total="totalCount"
          @pagination="getList"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="TradingFloor">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import type { CheckboxValueType } from 'element-plus';
import { ElMessage, ElMessageBox } from 'element-plus';
import { CaretBottom, Close } from '@element-plus/icons-vue';
import industryCategoryIcon from '@/assets/icons/svg/industryCategory.svg';
import dataTypeIcon from '@/assets/icons/svg/dataType.svg';
import dataTradeIcon from '@/assets/icons/svg/zhuanqu.svg';
import chanpinleixingIcon from '@/assets/icons/svg/chanpinleixing.svg';
import titleIcon from '@/assets/images/titleIcon.png';
import recommendBadgeIcon from '@/assets/images/recommendation.png';
import trialBadgeIcon from '@/assets/images/tiyan.png';
import productCoverPlaceholder from '@/assets/images/data_quotientLogo.png';
import {
  getDataProductList,
  getFavoriteList,
  getDataResourceList,
  addToCart,
  deleteCartItem,
  getSearchKeywords,
  deleteSearchKeywords
} from '@/api/portal/tradingfloor';
import { ProductItem, ResourceItem } from '@/api/portal/tradingfloor/types';
import { getIndustryClassificationOptions } from '@/utils/industryClassification';
import { getDicts } from '@/api/system/dict/data';
import type { DictDataVO } from '@/api/system/dict/data/types';
import FilterResultBar from '@/components/FilterResultBar/index.vue';
import { useCartStore } from '@/store/modules/cart';
import { useUserStore } from '@/store/modules/user';

interface FilterOption {
  label: string;
  value: string | number;
}

interface FilterTreeOption extends FilterOption {
  children?: FilterOption[];
}

interface FilterGroup {
  key: string;
  label: string;
  icon: string;
  options: FilterOption[];
  treeOptions?: FilterTreeOption[];
}

/** 设计稿中的资源格式分组（字典无父子关系时按标签匹配） */
const RESOURCE_FORMAT_GROUP_DEFS: Array<{ label: string; value: string; children: string[] }> = [
  {
    label: '电子文件存储',
    value: 'electronic_file',
    children: ['et', 'xls', 'xlsx']
  },
  {
    label: '数据库类存储',
    value: 'database_storage',
    children: ['Dm', 'KingbaseES', 'access', 'dbf', 'dbase', 'sysbase', 'oracle', 'sqlserver', 'db2']
  },
  {
    label: '图形图像类存储',
    value: 'image_storage',
    children: ['jpg', 'gif', 'bmp']
  },
  {
    label: '流媒体类存储',
    value: 'stream_storage',
    children: ['swf', 'rm', 'mpg']
  }
];

const buildResourceFormatTree = (list: DictDataVO[]): FilterTreeOption[] => {
  const normalized = list.map((item) => ({
    label: item.dictLabel,
    value: item.dictValue,
    parent: (item.remark || '').trim()
  }));

  const parents = normalized.filter((item) => !item.parent || item.parent === '0');
  const children = normalized.filter((item) => item.parent && item.parent !== '0');
  const hasTree = parents.some((parent) => children.some((child) => child.parent === parent.value));

  if (hasTree) {
    return parents.map((parent) => ({
      label: parent.label,
      value: parent.value,
      children: children.filter((child) => child.parent === parent.value).map((child) => ({ label: child.label, value: child.value }))
    }));
  }

  const byLabel = new Map(normalized.map((item) => [item.label.toLowerCase(), item]));
  return RESOURCE_FORMAT_GROUP_DEFS.map((group) => ({
    label: group.label,
    value: group.value,
    children: group.children.map((label) => {
      const matched = byLabel.get(label.toLowerCase());
      return matched ? { label: matched.label, value: matched.value } : { label, value: label };
    })
  }));
};

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 数据类型
const { data_type } = toRefs<any>(proxy?.useDict('data_type'));
// 产品类型
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
// 数据资源
const { data_resource_data_source } = toRefs<any>(proxy?.useDict('data_resource_data_source'));
// 是否包含个人信息
const { personal_information } = toRefs<any>(proxy?.useDict('personal_information'));
// 单位
const { listing_pricing_unit } = toRefs<any>(proxy?.useDict('listing_pricing_unit'));
const FILTER_TITLE_KEY_MAP: Record<string, string> = {
  所属专区: 'zone',
  产品类型: 'productType'
};
const router = useRouter();
const cartStore = useCartStore();
const userStore = useUserStore();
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
// 数据资源列表
const resourceList = ref<ResourceItem[]>([]);
// 总条数
const totalCount = ref(0);
// 筛选区加载状态
const filterLoading = ref(false);
// 列表加载状态
const loading = ref(false);
const formatTreeOptions = ref<FilterTreeOption[]>([]);
const expandedFormatKey = ref('');

type HallTabKey = 'product' | 'resource';
const hallTabs: { key: HallTabKey; label: string }[] = [
  { key: 'product', label: '数据产品' },
  { key: 'resource', label: '数据资源' }
];
const activeHallTab = ref<HallTabKey>('product');

// 数据产品和数据资源切换
const handleHallTabChange = (key: HallTabKey) => {
  if (activeHallTab.value === key) {
    return;
  }
  activeHallTab.value = key;
  pageNum.value = 1;
  keyword.value = '';
  experienceStatus.value = '';
  searchHistory.value = [];
  getSearchKeywordsList();
  getList();
};

const filters = reactive<Record<string, Array<string | number>>>({
  industry: [],
  dataType: [],
  zone: [],
  productType: [],
  format: [],
  source: [],
  personal: []
});

const industryOptions = ref<FilterOption[]>([]);
const zoneOptions = ref<FilterOption[]>([]);
const productTypeOptions = ref<FilterOption[]>([]);

// 过滤条件
const allFilterGroups = computed<FilterGroup[]>(() => [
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
  },
  {
    key: 'format',
    label: '资源格式',
    icon: dataTypeIcon,
    options: [],
    treeOptions: formatTreeOptions.value
  },
  {
    key: 'source',
    label: '数据来源',
    icon: dataTradeIcon,
    options: (data_resource_data_source.value ?? []).map((item: DictDataOption) => ({
      label: item.label,
      value: item.value
    }))
  },
  {
    key: 'personal',
    label: '是否包含个人信息',
    icon: chanpinleixingIcon,
    options: (personal_information.value ?? []).map((item: DictDataOption) => ({
      label: item.label,
      value: item.value
    }))
  }
]);

// 行业分类共用；产品显示数据类型/所属专区/产品类型；资源显示资源格式/数据来源
const filterGroups = computed(() => {
  const keys = activeHallTab.value === 'product' ? ['industry', 'dataType', 'zone', 'productType'] : ['industry', 'format', 'source', 'personal'];
  return allFilterGroups.value.filter((group) => keys.includes(group.key));
});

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

const setFilterOptions = (key: string, options: FilterOption[]) => {
  if (key === 'industry') {
    industryOptions.value = options;
  } else if (key === 'zone') {
    zoneOptions.value = options;
  } else if (key === 'productType') {
    productTypeOptions.value = options;
  }
};

const getFormatChildValues = (option: FilterTreeOption) => (option.children ?? []).map((child) => child.value);

const getFormatParentChecked = (option: FilterTreeOption) => {
  const childValues = getFormatChildValues(option);
  return childValues.length > 0 && childValues.every((value) => filters.format.includes(value));
};

const getFormatParentIndeterminate = (option: FilterTreeOption) => {
  const childValues = getFormatChildValues(option);
  const selectedCount = childValues.filter((value) => filters.format.includes(value)).length;
  return selectedCount > 0 && selectedCount < childValues.length;
};

const handleFormatParentChange = (option: FilterTreeOption, checked: CheckboxValueType) => {
  const childValues = getFormatChildValues(option);
  if (checked) {
    filters.format = Array.from(new Set([...filters.format, ...childValues]));
  } else {
    filters.format = filters.format.filter((value) => !childValues.includes(value));
  }
  handleFilterChange();
};

const handleFormatPopoverHide = (value: string | number) => {
  if (expandedFormatKey.value === String(value)) {
    expandedFormatKey.value = '';
  }
};

// 加载行业分类选项
const loadIndustryOptions = async () => {
  industryOptions.value = await getIndustryClassificationOptions();
};

// 加载资源格式树
const loadResourceFormatOptions = async () => {
  try {
    const res = await getDicts('resource_format');
    formatTreeOptions.value = buildResourceFormatTree(res.data ?? []);
  } catch {
    formatTreeOptions.value = buildResourceFormatTree([]);
  }
};

// 加载产品选项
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
    await Promise.all([getSearchKeywordsList(), loadIndustryOptions(), loadProductOptions(), loadResourceFormatOptions()]);
  } finally {
    filterLoading.value = false;
  }
};

// 保存搜索历史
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

// 搜索历史
const handleHistoryClick = (item: any) => {
  keyword.value = getHistoryKeyword(item);
  handleSearch();
};

// 删除搜索历史
const handleHistoryRemove = async (item: unknown, index: number) => {
  const id = getHistoryId(item);
  if (id != null) {
    try {
      await deleteSearchKeywords({ keywordIds: [id.toString()], type: activeHallTab.value === 'product' ? 1 : 2, all: false });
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
    await deleteSearchKeywords({ type: activeHallTab.value === 'product' ? 1 : 2, all: true });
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
const handleOrder = (product: ProductItem) => {
  // 检查是否有买方身份
  if (!userStore.roles.includes('BuyerUser')) {
    ElMessageBox.alert('您当前账号没有买方身份，无法下单。请联系管理员开通买方权限。', '提示', {
      confirmButtonText: '确定',
      type: 'warning'
    });
    return;
  }

  router.push({ name: 'PortalTradeOrder', params: { id: product.productId } });
};

/** 申请体验：跳转订单页（体验模式） */
const handleApplyExperience = (product: ProductItem) => {
  if (!userStore.roles.includes('BuyerUser')) {
    ElMessageBox.alert('您当前账号没有买方身份，无法申请体验。请联系管理员开通买方权限。', '提示', {
      confirmButtonText: '确定',
      type: 'warning'
    });
    return;
  }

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

/** 产品扫码入口 */
const handleProductQr = (_product: ProductItem) => {
  ElMessage.info('扫码功能即将上线');
};

// 查看数据资源详情
const handleViewResourceDetail = (resource: ResourceItem) => {
  router.push({ name: 'PortalTradeResourceDetail', params: { id: resource.resourceId } });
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

    // 资源格式
    if (filters.format.length) {
      params.resourceFormats = filters.format.join(',');
    }

    // 数据来源
    if (filters.source.length) {
      params.dataSources = filters.source.join(',');
    }

    // 是否包含个人信息
    if (filters.personal.length) {
      params.personalInformation = filters.personal.join(',');
    }

    // 体验状态：全部传空，支持体验传 1
    if (activeHallTab.value === 'product' && experienceStatus.value) {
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
      case 'timeAsc':
        params.orderByColumn = 'createTime';
        params.isAsc = 'asc';
        break;
      case 'timeDesc':
        params.orderByColumn = 'createTime';
        params.isAsc = 'desc';
        break;
      default:
        break;
    }

    if (dateRange.value?.length === 2) {
      params.startDate = dateRange.value[0];
      params.endDate = dateRange.value[1];
    }

    if (activeHallTab.value === 'product') {
      const productRes = await getDataProductList(params);
      productList.value = productRes.rows ?? [];
      totalCount.value = productRes.total ?? 0;
    } else {
      const resourceRes = await getDataResourceList(params);
      resourceList.value = resourceRes.rows ?? [];
      totalCount.value = resourceRes.total ?? 0;
    }
  } finally {
    loading.value = false;
  }
};

// 获取用户搜索关键词
const getSearchKeywordsList = async () => {
  const res = await getSearchKeywords({ types: activeHallTab.value === 'product' ? 1 : 2, count: 10 });
  searchHistory.value = res.data ?? [];
};
// 初始化
onMounted(async () => {
  await loadFilterOptions();
  await getList();
});
</script>

<style src="./index.scss" scoped></style>

<style lang="scss">
.format-filter-popper {
  padding: 16px 20px !important;
  border: 1px solid #f0f0f0 !important;
  border-radius: 8px !important;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08) !important;

  .format-filter__children {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;

    .el-checkbox {
      --el-checkbox-input-height: 16px;
      --el-checkbox-input-width: 16px;
      margin-right: 0;
      height: 28px;
      align-items: center;
    }

    .el-checkbox__label {
      font-size: 14px;
      font-weight: 400;
      color: #404040;
      line-height: 22px;
    }

    .el-checkbox__input.is-checked + .el-checkbox__label {
      color: #262626;
    }
  }
}
</style>
