<!--
  标题：         resource.vue
  功能：         数据资源页（原交易大厅拆分）
  说明：         数据市场按新设计稿拆分为「数据产品」「数据资源」两个独立页面；本页负责数据资源的筛选、搜索与列表展示
  当前版本：     1.1
  创建人：       沈鑫
  创建信息：     Created by 沈鑫 on 2026-12-11
  修改记录：
  修改人：       沈鑫
    -  2026-12-11：创建：从交易大厅拆出数据资源页，改为左侧筛选栏 + 右侧搜索 / 结果 / 列表两栏布局，主色调整为门户深紫
    -  2026-12-14：筛选条件 4 个分组 icon 由蓝色 SVG 替换为紫色渐变 PNG（行业分类 / 数据类型 / 所属专区 / 是否包含个人信息）
-->
<template>
  <div class="hall-page">
    <div class="hall-page__body">
      <div class="hall-page__inner">
        <div class="hall-page__head">
          <h1 class="hall-page__title">数据资源</h1>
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

              <!-- 资源格式：父级格式可勾选，子格式通过弹层多选 -->
              <div v-if="group.key === 'format'" class="filter-group__options">
                <div v-for="option in group.treeOptions || []" :key="option.value" class="format-tree__item">
                  <el-checkbox
                    :model-value="getFormatParentChecked(option)"
                    :indeterminate="getFormatParentIndeterminate(option)"
                    @change="(val: CheckboxValueType) => handleFormatParentChange(option, val)"
                  >
                    {{ option.label }}
                  </el-checkbox>
                  <el-popover
                    v-if="option.children?.length"
                    placement="right-start"
                    :width="320"
                    trigger="click"
                    popper-class="format-filter-popper"
                    @show="expandedFormatKey = String(option.value)"
                    @hide="handleFormatPopoverHide(option.value)"
                  >
                    <template #reference>
                      <button
                        type="button"
                        class="format-tree__arrow"
                        :class="{ 'is-expanded': expandedFormatKey === String(option.value) }"
                        aria-label="展开子格式"
                      >
                        <el-icon><CaretBottom /></el-icon>
                      </button>
                    </template>
                    <el-checkbox-group v-model="filters.format" class="format-tree__children" @change="handleFilterChange">
                      <el-checkbox v-for="child in option.children" :key="child.value" :value="child.value">
                        {{ child.label }}
                      </el-checkbox>
                    </el-checkbox-group>
                  </el-popover>
                </div>
              </div>

              <el-checkbox-group v-else v-model="filters[group.key]" class="filter-group__options" @change="handleFilterChange">
                <el-checkbox v-for="option in getVisibleOptions(group)" :key="option.value" :value="option.value">
                  {{ option.label }}
                </el-checkbox>
              </el-checkbox-group>

              <button
                v-if="group.key !== 'format' && hasMoreOptions(group)"
                type="button"
                class="filter-group__more"
                @click="toggleGroupExpand(group.key)"
              >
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
                placeholder="搜索想要的数据: 数据资源名称、描述或标签"
                class="hall-search__input"
                maxlength="128"
                @keyup.enter="handleSearch"
              />
              <button class="hall-search__btn" type="button" @click="handleSearch">
                <svg-icon icon-class="send" />
                搜索
              </button>
            </div>

            <!-- 搜索历史：有记录时才展示 -->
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
                <el-select v-model="sortType" class="sort-select" placeholder="默认排序" @change="handleFilterChange">
                  <el-option label="默认排序" value="default" />
                  <el-option label="创建时间升序" value="timeAsc" />
                  <el-option label="创建时间降序" value="timeDesc" />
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

            <!-- 资源卡片列表：整卡可点击进入详情 -->
            <div v-loading="loading" class="hall-grid resource-grid" element-loading-text="加载中...">
              <article
                v-for="resource in resourceList"
                :key="resource.resourceId"
                class="resource-card"
                @click="handleViewResourceDetail(resource)"
              >
                <div class="resource-card__title" :title="resource.resourceName">{{ resource.resourceName }}</div>
                <div class="resource-card__company">
                  <img class="resource-card__company-icon" :src="titleIcon" alt="" />
                  <span class="resource-card__company-name">{{ resource.dataProvider }}</span>
                </div>
                <p class="resource-card__desc">{{ resource.resourceDesc }}</p>
                <span class="resource-card__more">
                  查看详情
                  <el-icon><ArrowRight /></el-icon>
                </span>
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

<script setup lang="ts" name="DataResourceHall">
import { computed, reactive, ref } from 'vue';
import type { CheckboxValueType } from 'element-plus';
import { ElMessageBox } from 'element-plus';
import { ArrowRight, CaretBottom, Close, Refresh } from '@element-plus/icons-vue';
import industryCategoryIcon from '@/assets/icons/png/industryCategory.png';
import dataTypeIcon from '@/assets/icons/png/dataType.png';
import dataTradeIcon from '@/assets/icons/png/zone.png';
import chanpinleixingIcon from '@/assets/icons/png/personalInfo.png';
import titleIcon from '@/assets/images/titleIcon.png';
import { getDataResourceList, getSearchKeywords, deleteSearchKeywords } from '@/api/portal/tradingfloor';
import { ResourceItem } from '@/api/portal/tradingfloor/types';
import { getIndustryClassificationOptions } from '@/utils/industryClassification';
import { getDicts } from '@/api/system/dict/data';
import type { DictDataVO } from '@/api/system/dict/data/types';
import FilterResultBar from '@/components/FilterResultBar/index.vue';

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

/** 筛选分组折叠阈值：默认展示前 4 项 */
const FILTER_COLLAPSE_LIMIT = 4;

/** 资源格式父级分组（字典无父子关系时按标签兜底匹配） */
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

/** 把资源格式字典构建为父子树 */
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
// 数据来源
const { data_resource_data_source } = toRefs<any>(proxy?.useDict('data_resource_data_source'));
// 是否包含个人信息
const { personal_information } = toRefs<any>(proxy?.useDict('personal_information'));
const router = useRouter();
const keyword = ref('');
const sortType = ref('default');
const dateRange = ref<[string, string] | null>(null);
const pageNum = ref(1);
const pageSize = ref(12);
const searchHistory = ref([]);
const MAX_SEARCH_HISTORY = 8;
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
const industryOptions = ref<FilterOption[]>([]);
// 已展开的筛选分组
const expandedGroups = ref<string[]>([]);

const filters = reactive<Record<string, Array<string | number>>>({
  industry: [],
  format: [],
  source: [],
  personal: []
});

// 数据资源筛选分组：行业分类 / 资源格式 / 数据来源 / 是否包含个人信息
const filterGroups = computed<FilterGroup[]>(() => [
  {
    key: 'industry',
    label: '行业分类',
    icon: industryCategoryIcon,
    options: industryOptions.value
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

// 加载筛选选项
const loadFilterOptions = async () => {
  filterLoading.value = true;
  try {
    await Promise.all([getSearchKeywordsList(), loadIndustryOptions(), loadResourceFormatOptions()]);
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
      await deleteSearchKeywords({ keywordIds: [id.toString()], type: 2, all: false });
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
    await deleteSearchKeywords({ type: 2, all: true });
    searchHistory.value = [];
  });
};

// 查看数据资源详情
const handleViewResourceDetail = (resource: ResourceItem) => {
  router.push({ name: 'PortalTradeResourceDetail', params: { id: resource.resourceId } });
};

// 查询数据资源列表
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

    switch (sortType.value) {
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

    const resourceRes = await getDataResourceList(params);
    resourceList.value = resourceRes.rows ?? [];
    totalCount.value = resourceRes.total ?? 0;
  } finally {
    loading.value = false;
  }
};

// 获取用户搜索关键词（数据资源类型固定为 2）
const getSearchKeywordsList = async () => {
  const res = await getSearchKeywords({ types: 2, count: 10 });
  searchHistory.value = res.data ?? [];
};

// 已弃用：搜索历史接口按类型区分，资源页固定 types=2，无需再按 Tab 计算
onMounted(async () => {
  await loadFilterOptions();
  await getList();
});
</script>

<style src="../../../assets/styles/portal-hall.scss" scoped></style>
<style src="./resource.scss" scoped></style>

<style lang="scss">
/* 资源格式子格式弹层：与筛选侧栏胶囊风格统一 */
.format-filter-popper {
  padding: 16px 18px !important;
  border: 1px solid #f0eef6 !important;
  border-radius: 10px !important;
  box-shadow: 0 10px 28px rgba(86, 41, 203, 0.14) !important;

  .format-tree__children {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;

    .el-checkbox {
      margin-right: 0;
      height: 28px;
      align-items: center;
    }

    .el-checkbox__label {
      font-size: 13px;
      color: #5a5570;
    }

    .el-checkbox__input.is-checked + .el-checkbox__label {
      color: #7c32ae;
    }
  }
}
</style>
