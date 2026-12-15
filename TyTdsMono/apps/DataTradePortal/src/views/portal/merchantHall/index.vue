<template>
  <div class="merchant-hall">
    <div class="merchant-hall__body">
      <div class="merchant-hall__inner">
        <div class="merchant-hall__title">数商大厅</div>
        <div class="merchant-hall__search">
          <div class="search-box">
            <div class="search-box__field">
              <div class="search-box__input-area">
                <el-input
                  v-model="keyword"
                  placeholder="搜索想要数据: 数商名称、描述及身份标识"
                  maxlength="128"
                  class="search-box__input"
                  @keyup.enter="handleSearch"
                />
              </div>
            </div>
            <button class="search-btn" type="button" @click="handleSearch">
              <svg-icon icon-class="send" />
              搜索
            </button>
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
            <el-checkbox-group v-model="filters[group.key]" class="filter-row__options" @change="handleFilterChange">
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

        <div v-loading="loading" class="merchant-list" element-loading-text="加载中...">
          <article v-for="item in merchantList" :key="item.id" class="merchant-card">
            <img class="merchant-card__cover" :src="getMerchantLogo(item.logoFileUrl)" :alt="item.name" @error="handleLogoError" />
            <div class="merchant-card__body">
              <div class="merchant-card__head">
                <h3 class="merchant-card__name">{{ item.name }}</h3>
              </div>
              <div class="merchant-card__stats">
                <span class="merchant-card__stat">
                  <span class="merchant-card__stat-label">注册时间</span>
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
            <button class="merchant-card__btn" type="button" @click="handleViewDetail(item)">查看详情</button>
          </article>
        </div>

        <pagination v-show="totalCount > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="totalCount" @pagination="getList" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import industryCategoryIcon from '@/assets/icons/svg/industryCategory.svg';
import dataTypeIcon from '@/assets/icons/svg/dataType.svg';
import dataSourceIcon from '@/assets/icons/svg/dataSource.svg';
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

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 主体类型
const { dt_org_type } = toRefs<any>(proxy?.useDict('dt_org_type'));
// 主体类型
const { merchant_type } = toRefs<any>(proxy?.useDict('merchant_type'));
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

<style src="./index.scss" scoped></style>
