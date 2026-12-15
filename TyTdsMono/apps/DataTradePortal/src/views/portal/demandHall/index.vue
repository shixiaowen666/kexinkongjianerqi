<!--
  标题：         index.vue
  功能：         需求大厅主页面
  说明：         [补充说明（如使用场景、注意事项等）]
  当前版本：     1.1
  创建信息：     Created by  黄斌斌 on 2026-06-27
  修改记录：
  修改人：        XXX
    -  2026-06-27：[修改内容]
    -  2026-08-06：validTag 按状态区分文字与背景色
    -  2026-08-06：参照交易大厅补充顶部 Banner
    -  2026-08-11：参照交易大厅去除 Banner，改为页内标题
    -  2026-10-12：发布需求前校验买方身份，无买方身份不可进入发布页
 -->
<template>
  <div class="demand-hall">
    <div class="demand-hall__body">
      <div class="demand-hall__inner">
        <div class="demand-hall__title">需求大厅</div>
        <div class="demand-hall__search">
          <div class="search-box">
            <div class="search-box__field">
              <div class="search-box__input-area">
                <el-input
                  v-model="keyword"
                  placeholder="搜索想要的数据: 需求名称、描述或发布企业"
                  class="search-box__input"
                  maxlength="128"
                  @keyup.enter="handleSearch"
                />
              </div>
            </div>
            <button class="search-btn" type="button" @click="handleSearch">
              <svg-icon icon-class="send" />
              搜索
            </button>
          </div>
          <button type="button" class="publish-btn" @click="handlePublish">发布需求</button>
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

        <div v-loading="loading" class="demand-grid" element-loading-text="加载中...">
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

            <p class="demand-card__desc">{{ demand.demandDescribe }}</p>
            <span class="demand-card__type">{{ translateDemandType(demand.demandType) }}</span>
            <p class="demand-card__requester">需求方：{{ demand.demandRequesterName }}</p>

            <div class="demand-card__footer">
              <div class="demand-card__price">
                <template v-if="demand.demandBudgetMin">
                  <span class="demand-card__price-symbol">¥</span>
                  <span class="demand-card__price-amount">{{ demand.demandBudgetMin }}-{{ demand.demandBudgetMax }}</span>
                </template>
                <span v-else class="demand-card__price-text">面议</span>
              </div>
              <button v-if="shouldShowResponseBtn(demand)" type="button" class="demand-card__claim-btn" @click.stop="handleClaim(demand.demandId)">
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
      </div>
    </div>

    <!-- 响应需求弹窗 -->
    <demand-response-dialog ref="demandResponseDialogRef" @success="getList" />
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { ElMessageBox } from 'element-plus';
import { useUserStore } from '@/store/modules/user';
import industryCategoryIcon from '@/assets/icons/svg/industryCategory.svg';
import moneyIcon from '@/assets/icons/svg/xuqiuyusuan.svg';
import chanpinleixingIcon from '@/assets/icons/svg/xuqiuleixing.svg';
import timeIcon from '@/assets/icons/svg/xuqiuzhuangtai.svg';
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

// 响应需求弹框
const demandResponseDialogRef = ref<InstanceType<typeof demandResponseDialog>>();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const userStore = useUserStore();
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

/** 发布需求：无买方身份时不可进入发布页 */
const handlePublish = () => {
  if (!userStore.roles.includes('BuyerUser')) {
    ElMessageBox.alert('您当前账号没有买方身份，无法发布需求。请联系管理员开通买方权限。', '提示', {
      confirmButtonText: '确定',
      type: 'warning'
    });
    return;
  }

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
type ValidTagType = 'active' | 'warning' | 'ended' | 'default';

/**
 * 根据 validTag 文案区分状态样式
 * active：征集中/进行中；warning：即将截止；ended：已截止/已结束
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
  if (/匹配|有效/.test(text)) {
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

<style src="./index.scss" scoped></style>
