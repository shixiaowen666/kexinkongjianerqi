<!--
  标题：         index.vue
  功能：         数商大厅主页面
  说明：         左侧筛选栏 + 右侧搜索 / 结果 / 数商卡片两栏布局；卡片整卡可点击进入数商详情
  当前版本：     2.1
  创建信息：     Created on 2026-06-27
  修改记录：
  修改人：       沈鑫
    -  2026-12-11：按新设计稿改为左侧筛选栏 + 右侧搜索 / 结果 / 列表两栏布局，数商卡片补充行业标签并支持整卡点击进详情，主色调整为门户深紫
    -  2026-12-14：筛选条件 3 个分组 icon 由蓝色 SVG 替换为紫色渐变 PNG（行业分类 / 数商类型 / 主体类型）
    -  2026-12-16：卡片右侧「查看详情」对齐 UI 改为常驻淡紫色整块（文字居中），改 button 并阻止冒泡避免与整卡点击重复跳转
-->
<template>
  <div class="hall-page">
    <div class="hall-page__body">
      <div class="hall-page__inner">
        <div class="hall-page__head">
          <h1 class="hall-page__title">数商大厅</h1>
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
                placeholder="搜索想要的数据: 数商名称、描述及身份标识"
                maxlength="128"
                class="hall-search__input"
                @keyup.enter="handleSearch"
              />
              <button class="hall-search__btn" type="button" @click="handleSearch">
                <svg-icon icon-class="send" />
                搜索
              </button>
            </div>

            <FilterResultBar
              :total="totalCount"
              :filters="filters"
              :filter-groups="filterGroups"
              @remove="removeSelectedFilter"
              @clear="clearSelectedFilters"
            >
              <template #actions>
                <el-select v-model="sortType" class="sort-select" placeholder="默认排序" @change="handleFilterChange">
                  <el-option label="默认排序" value="default" />
                  <el-option label="上架产品最多" value="listProductCount" />
                  <el-option label="交易数量最多" value="orderCount" />
                </el-select>
                <el-date-picker
                  v-model="dateRange"
                  class="date-picker"
                  type="daterange"
                  range-separator="-"
                  @change="handleFilterChange"
                  start-placeholder="开始日期"
                  end-placeholder="结束日期"
                  value-format="YYYY-MM-DD"
                />
              </template>
            </FilterResultBar>

            <!-- 数商卡片：单列横向，整卡可点击 -->
            <div v-loading="loading" class="merchant-list" element-loading-text="加载中...">
              <article v-for="item in merchantList" :key="item.id" class="merchant-card" @click="handleViewDetail(item)">
                <img class="merchant-card__cover" :src="getMerchantLogo(item.logoFileUrl)" :alt="item.name" @error="handleLogoError" />
                <div class="merchant-card__body">
                  <div class="merchant-card__head">
                    <h3 class="merchant-card__name">{{ item.name }}</h3>
                    <span v-if="item.tag" class="merchant-card__tag">{{ item.tag }}</span>
                  </div>
                  <div class="merchant-card__stats">
                    <span class="merchant-card__stat">
                      <span class="merchant-card__stat-label">成立时间</span>
                      <span class="merchant-card__stat-value">{{ item.registeredYear || '-' }}</span>
                    </span>
                    <span class="merchant-card__stat">
                      <span class="merchant-card__stat-label">上架产品数</span>
                      <span class="merchant-card__stat-value">{{ item.listProductCount }}</span>
                    </span>
                    <span class="merchant-card__stat">
                      <span class="merchant-card__stat-label">交易数量</span>
                      <span class="merchant-card__stat-value">{{ item.orderCount }}</span>
                    </span>
                  </div>
                  <p class="merchant-card__desc">{{ item.desc }}</p>
                </div>
                <!-- 整卡可点，按钮单独触发并阻止冒泡，避免重复跳转 -->
                <button type="button" class="merchant-card__more" @click.stop="handleViewDetail(item)">查看详情</button>
              </article>
            </div>

            <pagination v-show="totalCount > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="totalCount" @pagination="getList" />
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { CaretBottom, Refresh } from '@element-plus/icons-vue';
import industryCategoryIcon from '@/assets/icons/png/industryCategory.png';
import dataTypeIcon from '@/assets/icons/png/dataType.png';
import dataSourceIcon from '@/assets/icons/png/productType.png';
import { getDemandList } from '@/api/portal/merchantHall';
import { getIndustryClassificationOptions, type IndustryOption } from '@/utils/industryClassification';
import { QueryParams } from '@/api/portal/merchantHall/types';
import FilterResultBar from '@/components/FilterResultBar/index.vue';
import defaultMerchantLogo from '@/assets/images/data_quotientLogo.png';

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

interface MerchantItem {
  id: number;
  name: string;
  tag: string;
  desc: string;
  registeredYear: string;
  /** 数商 Logo 文件地址 */
  logoFileUrl: string;
  listProductCount: number;
  orderCount: number;
}

/** 筛选分组折叠阈值：默认展示前 4 项 */
const FILTER_COLLAPSE_LIMIT = 4;

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 数商类型
const { merchant_type } = toRefs<any>(proxy?.useDict('merchant_type'));
// 主体类型
const { dt_org_type } = toRefs<any>(proxy?.useDict('dt_org_type'));
const router = useRouter();
const keyword = ref('');
const sortType = ref('default');
const dateRange = ref<[string, string] | null>(null);
const pageNum = ref(1);
const pageSize = ref(10);
const totalCount = ref(0);
const merchantList = ref<MerchantItem[]>([]);
const industryOptions = ref<IndustryOption[]>([]);
const filterLoading = ref(false);
const loading = ref(false);
// 已展开的筛选分组
const expandedGroups = ref<string[]>([]);
const filters = reactive<Record<string, Array<string | number>>>({
  industry: [],
  service: [],
  entity: []
});

const filterGroups = computed<FilterGroup[]>(() => [
  {
    key: 'industry',
    label: '行业分类',
    icon: industryCategoryIcon,
    options: industryOptions.value
  },
  {
    key: 'service',
    label: '数商类型',
    icon: dataTypeIcon,
    options: (merchant_type.value ?? []).map((item: DictDataOption) => ({
      label: item.label,
      value: item.value
    }))
  },
  {
    key: 'entity',
    label: '主体类型',
    icon: dataSourceIcon,
    options: (dt_org_type.value ?? []).map((item: DictDataOption) => ({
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

// 查询
const handleSearch = () => {
  pageNum.value = 1;
  getList();
};

// 选中筛选项
const handleFilterChange = () => {
  pageNum.value = 1;
  getList();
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

// 查看详情
const handleViewDetail = (item: MerchantItem) => {
  router.push({ name: 'PortalMerchantDetail', params: { id: item.id } });
};

/** 数商 Logo，无值时用默认图 */
const getMerchantLogo = (logo?: string) => {
  return logo?.trim() ? logo : defaultMerchantLogo;
};

/** Logo 加载失败回退默认图 */
const handleLogoError = (event: Event) => {
  const img = event.target as HTMLImageElement;
  if (img.dataset.fallback === '1') return;
  img.dataset.fallback = '1';
  img.src = defaultMerchantLogo;
};

// 加载行业分类选项
const loadIndustryOptions = async () => {
  filterLoading.value = true;
  try {
    industryOptions.value = await getIndustryClassificationOptions();
  } finally {
    filterLoading.value = false;
  }
};

// 查询参数
const buildListQuery = (): QueryParams => {
  const params: QueryParams = {
    pageNum: pageNum.value,
    pageSize: pageSize.value
  };

  const kw = keyword.value.trim();
  if (kw) {
    params.keyword = kw;
  }

  if (filters.industry.length) {
    params.industryCodes = filters.industry.join(',');
  }

  if (filters.service.length) {
    params.types = filters.service.join(',');
  }

  if (filters.entity.length) {
    params.providerTypes = filters.entity.join(',');
  }

  if (dateRange.value?.length === 2) {
    params.startDate = `${dateRange.value[0]}`;
    params.endDate = `${dateRange.value[1]}`;
  }

  switch (sortType.value) {
    case 'registeredYear':
      params.orderByColumn = 'registeredYear';
      params.isAsc = 'desc';
      break;
    case 'listProductCount':
      params.orderByColumn = 'listProductCount';
      params.isAsc = 'desc';
      break;
    case 'orderCount':
      params.orderByColumn = 'orderCount';
      params.isAsc = 'desc';
      break;
    default:
      break;
  }
  return params;
};

// 获取商家列表
const getList = async () => {
  loading.value = true;
  try {
    const res = await getDemandList(buildListQuery());
    merchantList.value = res.rows;
    totalCount.value = res.total;
  } finally {
    loading.value = false;
  }
};

// 初始化
onMounted(async () => {
  await loadIndustryOptions();
  await getList();
});
</script>

<style src="../../../assets/styles/portal-hall.scss" scoped></style>
<style src="./index.scss" scoped></style>
