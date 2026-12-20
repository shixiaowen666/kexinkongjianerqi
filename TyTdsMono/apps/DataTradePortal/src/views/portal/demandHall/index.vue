<!--
  标题：         index.vue
  功能：         需求大厅主页面
  说明：         左侧筛选栏 + 右侧搜索 / 结果 / 需求卡片两栏布局；标题右侧提供发布需求入口
  当前版本：     2.1
  创建信息：     Created by  黄斌斌 on 2026-06-27
  修改记录：
  修改人：        XXX
    -  2026-06-27：[修改内容]
    -  2026-08-06：validTag 按状态区分文字与背景色
    -  2026-08-06：参照交易大厅补充顶部 Banner
    -  2026-08-11：参照交易大厅去除 Banner，改为页内标题
    -  2026-10-12：发布需求前校验买方身份，无买方身份不可进入发布页
  修改人：        沈鑫
    -  2026-12-08：发布需求增加登录校验，未登录提示「请先登录」并跳 4A 统一认证登录页（复用 request.ts 的 redirectToUamLogin），已登录仍校验买方身份
    -  2026-12-11：发布需求的前置校验统一改为复用 checkOrderEligibility，补充认证状态校验与去认证 / 去开通引导；按新设计稿改为左侧筛选栏 + 右侧搜索 / 结果 / 列表两栏布局，发布需求入口移到标题右侧，卡片结构调整为需求方 / 描述 / 类型 / 价格，主色调整为门户深紫
    -  2026-12-14：筛选条件 4 个分组 icon 由蓝色 SVG 替换为紫色渐变 PNG（行业分类 / 需求预算 / 需求类型 / 需求状态）
-->
<template>
  <div class="hall-page">
    <div class="hall-page__body">
      <div class="hall-page__inner">
        <div class="hall-page__head">
          <h1 class="hall-page__title">需求大厅</h1>
          <button type="button" class="hall-page__primary-btn" @click="handlePublish">发布需求</button>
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
                placeholder="搜索想要的数据: 需求名称、描述或发布企业"
                class="hall-search__input"
                maxlength="128"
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
                <el-select v-model="sortType" class="sort-select" placeholder="默认排序" @change="handleSortChange">
                  <el-option v-for="item in sortTypeOptions" :key="item.value || 'default'" :label="item.label" :value="item.value" />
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

            <!-- 需求卡片列表：整卡可点击进入详情 -->
            <div v-loading="loading" class="hall-grid demand-grid" element-loading-text="加载中...">
              <article
                v-for="demand in demandList"
                :key="demand.demandId"
                class="demand-card"
                @click="handleViewDetail(demand.demandId, demand.hasResponse, demand.showResponseBtn)"
              >
                <div class="demand-card__header">
                  <div class="demand-card__title" :title="demand.demandTitle">{{ demand.demandTitle }}</div>
                  <span v-if="demand.validTag" class="demand-card__status" :class="`demand-card__status--${resolveValidTagType(demand.validTag)}`">
                    {{ demand.validTag }}
                  </span>
                </div>

                <div class="demand-card__requester">
                  <svg-icon icon-class="company" class="demand-card__requester-icon" />
                  <span class="demand-card__requester-text">需求方：{{ demand.demandRequesterName }}</span>
                </div>

                <span class="demand-card__type">{{ translateDemandType(demand.demandType) }}</span>
                <p class="demand-card__desc">{{ demand.demandDescribe }}</p>

                <div class="demand-card__footer">
                  <div class="demand-card__price">
                    <template v-if="demand.demandBudgetMin">
                      <span class="demand-card__price-symbol">¥</span>
                      <span class="demand-card__price-amount">{{ demand.demandBudgetMin }}-{{ demand.demandBudgetMax }}</span>
                    </template>
                    <span v-else class="demand-card__price-text">面议</span>
                  </div>
                  <button
                    v-if="shouldShowResponseBtn(demand)"
                    type="button"
                    class="demand-card__claim-btn"
                    @click.stop="handleClaim(demand.demandId)"
                  >
                    响应需求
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

    <!-- 响应需求弹窗 -->
    <demand-response-dialog ref="demandResponseDialogRef" @success="getList" />
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { CaretBottom, Refresh } from '@element-plus/icons-vue';
import { checkOrderEligibility } from '@/utils/checkOrderEligibility';
import industryCategoryIcon from '@/assets/icons/png/industryCategory.png';
import moneyIcon from '@/assets/icons/png/budget.png';
import chanpinleixingIcon from '@/assets/icons/png/demandType.png';
import timeIcon from '@/assets/icons/png/demandStatus.png';
import { getDemandList } from '@/api/portal/demandHall';
import type { DemandListItem, DemandListQuery } from '@/api/portal/demandHall/types';
import { getIndustryClassificationOptions, IndustryOption } from '@/utils/industryClassification';
import FilterResultBar from '@/components/FilterResultBar/index.vue';
import demandResponseDialog from './components/respond.vue';

interface FilterOption {
  label: string;
  value: string;
}

interface FilterGroup {
  key: string;
  label: string;
  icon: string;
  options: FilterOption[];
}

/** 筛选分组折叠阈值：默认展示前 4 项 */
const FILTER_COLLAPSE_LIMIT = 4;

// 响应需求弹框
const demandResponseDialogRef = ref<InstanceType<typeof demandResponseDialog>>();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const keyword = ref('');
const sortType = ref('');
const dateRange = ref<[string, string] | null>(null);
const pageNum = ref(1);
const pageSize = ref(12);
const demandList = ref<DemandListItem[]>([]);
const industryOptions = ref<IndustryOption[]>([]);
const totalCount = ref(0);
const filterLoading = ref(false);
const loading = ref(false);
// 需求类型
const { trade_demand_type } = toRefs<any>(proxy?.useDict('trade_demand_type'));
// 需求预算
const { trade_demand_budget } = toRefs<any>(proxy?.useDict('trade_demand_budget'));
// 需求状态
const { trade_demand_status } = toRefs<any>(proxy?.useDict('trade_demand_status'));
// 排序类型
const { sort_type } = toRefs<any>(proxy?.useDict('sort_type'));

// 已展开的筛选分组
const expandedGroups = ref<string[]>([]);

const sortTypeOptions = computed<DictDataOption[]>(() => [{ label: '默认排序', value: '' }, ...(sort_type.value ?? [])]);
const filters = reactive<Record<string, string[]>>({
  industry: [],
  budget: [],
  demandType: [],
  status: []
});

const filterGroups = computed<FilterGroup[]>(() => [
  {
    key: 'industry',
    label: '行业分类',
    icon: industryCategoryIcon,
    options: industryOptions.value
  },
  {
    key: 'budget',
    label: '需求预算',
    icon: moneyIcon,
    options: (trade_demand_budget.value ?? []).map((item: DictDataOption) => ({
      label: item.label,
      value: item.value
    }))
  },
  {
    key: 'demandType',
    label: '需求类型',
    icon: chanpinleixingIcon,
    options: (trade_demand_type.value ?? []).map((item: DictDataOption) => ({
      label: item.label,
      value: item.value
    }))
  },
  {
    key: 'status',
    label: '需求状态',
    icon: timeIcon,
    options: (trade_demand_status.value ?? []).map((item: DictDataOption) => ({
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

// 加载行业分类选项
const loadIndustryOptions = async () => {
  filterLoading.value = true;
  try {
    industryOptions.value = await getIndustryClassificationOptions();
  } finally {
    filterLoading.value = false;
  }
};

const handleSearch = () => {
  pageNum.value = 1;
  getList();
};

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

const handleDateRangeChange = () => {
  pageNum.value = 1;
  getList();
};

const handleSortChange = () => {
  pageNum.value = 1;
  getList();
};

const buildListQuery = (): DemandListQuery => {
  const params: DemandListQuery = {
    pageNum: pageNum.value,
    pageSize: pageSize.value
  };

  const kw = keyword.value.trim();
  if (kw) {
    params.title = kw;
  }

  if (sortType.value) {
    params.sortType = sortType.value;
  }

  if (filters.industry.length) {
    params.industryCatId = filters.industry.join(',');
  }

  if (filters.budget.length) {
    params.budgetDictValues = filters.budget.join(',');
  }

  if (filters.demandType.length) {
    params.demandType = filters.demandType.join(',');
  }

  if (filters.status.length) {
    params.auditStatus = filters.status.join(',');
  }

  if (dateRange.value?.length === 2) {
    params.deadlineStart = `${dateRange.value[0]} 00:00:00`;
    params.deadlineEnd = `${dateRange.value[1]} 23:59:59`;
  }

  switch (sortType.value) {
    case 'budgetAsc':
      params.orderByColumn = 'demandBudgetMin';
      params.isAsc = 'asc';
      break;
    case 'budgetDesc':
      params.orderByColumn = 'demandBudgetMin';
      params.isAsc = 'desc';
      break;
    case 'timeDesc':
      params.orderByColumn = 'createTime';
      params.isAsc = 'desc';
      break;
    default:
      break;
  }

  return params;
};

/** 发布需求：统一前置校验（登录 / 认证状态 / 买方身份）通过后再跳发布页 */
const handlePublish = async () => {
  if (!(await checkOrderEligibility('发布需求'))) return;
  router.push({ name: 'PortalDemandClaim' });
};

// 查看需求详情
const handleViewDetail = (demandId: number, hasResponse: boolean, showResponseBtn: boolean) => {
  router.push({
    name: 'PortalDemandDetail',
    params: { id: demandId },
    query: {
      hasResponse: String(hasResponse),
      showResponseBtn: String(showResponseBtn)
    }
  });
};

// 需求类型转译
const translateDemandType = (demandType: string) => {
  return trade_demand_type.value.find((item: any) => item.value === demandType)?.label || '未知';
};

/** 有效期标签样式类型 */
type ValidTagType = 'active' | 'warning' | 'matching' | 'ended' | 'default';

/**
 * 根据 validTag 文案区分状态样式
 * active：长期有效 / 进行中；warning：即将截止；matching：匹配中；ended：已截止
 */
const resolveValidTagType = (tag?: string): ValidTagType => {
  const text = String(tag || '').trim();
  if (!text) return 'default';
  if (/已截止/.test(text)) {
    return 'ended';
  }
  if (/后截止|内截止/.test(text)) {
    return 'warning';
  }
  if (/匹配/.test(text)) {
    return 'matching';
  }
  if (/有效/.test(text)) {
    return 'active';
  }
  return 'default';
};

/**
 * 是否显示「响应需求」按钮
 * 依次判断：demandStatus → hasResponse → showResponseBtn
 */
const shouldShowResponseBtn = (demand: DemandListItem) => {
  // 1. 需求状态：不可响应状态不展示（对齐原 auditStatus != 1）
  if (Number(demand.demandStatus) === 1) {
    return false;
  }
  // 2. 当前用户是否具备/允许响应
  if (demand.hasResponse) {
    return false;
  }
  // 3. 后端是否允许展示响应按钮
  if (!demand.showResponseBtn) {
    return false;
  }
  return true;
};

// 响应需求
const handleClaim = (demandId: number) => {
  demandResponseDialogRef.value?.open(demandId);
};

// 获取需求列表
const getList = async () => {
  loading.value = true;
  try {
    const res = await getDemandList(buildListQuery());
    demandList.value = res.rows;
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
