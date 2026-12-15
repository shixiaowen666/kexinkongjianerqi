<!--
  标题：         dataAnalysis/dataProductRegister/detail/index.vue
  功能：         数据产品登记分析-来源分布详情（产品登记列表）
  说明：         蓝湖「数据产品登记分析-详情」；左侧 IndustryCategorySidebar + 右侧查询表格
  当前版本：     1.4
  创建信息：     Created by 郭旭东 on 2026-08-12
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-09-16
  修改内容：      表格空值展示由“--”/“-”改为“无”
  -  2026-10-22：检索框与列表「数据产品名称」改为「产品名称」
  修改人：        郭旭东
  修改时间：      2026-08-18
  修改内容：      查询区改为默认收起
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      初始接入产品登记分页查询与导出
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      按蓝湖稿对齐查询/表格列，接入行业分类侧栏公共组件
  修改人：        郭旭东
  修改时间：      2026-09-10
  修改内容：      上架状态改用 list-status-tone 公共样式
  修改人：        沈鑫
  修改时间：      2026-11-13
  修改内容：      上架状态改用 dict-tag 渲染（暂用本地 options，后端建上架状态字典后替换为 useDict），移除 statusTone 五色体系
  修改人：        沈鑫
  修改时间：      2026-11-13
  修改内容：      上架状态接入字典 data_product_list_status，移除本地状态选项
-->
<template>
  <div class="list-page product-register-detail">
    <div class="detail-title-bar" @click="handleGoBack">
      <img src="@/assets/images/back.png" alt="返回" />
      <span class="page-title">返回</span>
    </div>

    <div class="list-page--split" :class="{ 'is-sidebar-collapsed': sidebarCollapsed }">
      <IndustryCategorySidebar
        ref="industrySidebarRef"
        v-model="selectedIndustries"
        v-model:collapsed="sidebarCollapsed"
        auto-fetch
        variant="page"
        :expand-gutter="16"
        :max-level="1"
        @change="handleIndustryChange"
        @loaded="handleIndustryOptionsLoaded"
      />

      <div class="list-page__main">
        <PageQueryForm
          ref="queryFormRef"
          :model="queryParams"
          :fields="queryFields"
          :loading="loading"
          label-width="95px"
          actions-inline
          :actions-col-span="12"
          reset-button-type="primary"
          input-background="#f7f8fa"
          :reset-fields-on-reset="false"
          :default-expanded="false"
          @search="handleSearch"
          @reset="handleReset"
        />

        <PageDataTable
          :data="tableList"
          :columns="tableColumns"
          :total="total"
          :loading="loading"
          row-key="prodId"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          stripe
          toolbar-inside
          table-class="data-table"
          @pagination="handlePagination"
        >
          <template #toolbar>
            <el-button type="primary" class="export-btn" :loading="exportLoading" @click="handleExport">
              <svg class="svg-icon" aria-hidden="true">
                <use xlink:href="#icon-downloadBtn"></use>
              </svg>
              导出
            </el-button>
          </template>
          <template #listStatus="{ row }">
            <dict-tag :options="data_product_list_status" :value="row.listStatus" />
          </template>
        </PageDataTable>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="ProductRegisterDetail">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import type { IndustryCategoryOption } from '@/types/industryCategory';
import { exportProductRegisterPage, listProductRegisterPage } from '@/api/dataAnalysis/dataProductRegister';
import type { DataProductRegisterFormQuery, DataProductRegisterPageQuery, DataProductRegisterVO } from '@/api/dataAnalysis/dataProductRegister/types';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 上架状态（0 待上架/1 待审核/2 已上架/3 已驳回/4 已撤回）字典 data_product_list_status
const { product_type, data_product_list_status } = toRefs<any>(proxy?.useDict('product_type', 'data_product_list_status'));

const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();
const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
/** 重置时跳过侧栏 change 触发的列表请求，避免与 handleSearch 重复 */
let isResetting = false;

const loading = ref(false);
const exportLoading = ref(false);
const total = ref(0);
const tableList = ref<DataProductRegisterVO[]>([]);

const initQuery = (): DataProductRegisterFormQuery => ({
  holderName: '',
  productName: '',
  prodNo: '',
  productType: '',
  industryIds: [],
  submitTimeRange: null,
  beginSubmitTime: undefined,
  endSubmitTime: undefined,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<DataProductRegisterFormQuery>(initQuery());

/**
 * 查询区（蓝湖）：
 * 产品持有方 / 产品名称 / 数据产品标识码 / 产品类型 / 提交时间
 */
const queryFields = computed<PageQueryFieldConfig[]>(() => {
  void product_type.value;
  return [
    {
      prop: 'holderName',
      label: '产品持有方',
      type: 'input',
      placeholder: '请输入产品持有方',
      row: 1
    },
    {
      prop: 'productName',
      label: '产品名称',
      type: 'input',
      placeholder: '请输入产品名称',
      row: 1
    },
    {
      prop: 'prodNo',
      label: '数据产品标识码',
      type: 'input',
      placeholder: '请输入数据产品标识码',
      row: 1
    },
    {
      prop: 'productType',
      label: '产品类型',
      type: 'select',
      options: product_type.value || [],
      placeholder: '全部',
      row: 1
    },
    {
      prop: 'submitTimeRange',
      label: '提交时间',
      type: 'daterange',
      row: 1,
      valueFormat: 'YYYY-MM-DD',
      format: 'YYYY-MM-DD',
      rangeSeparator: '-',
      startPlaceholder: '开始时间',
      endPlaceholder: '结束时间'
    }
  ];
});

/** 空值展示为「无」 */
const formatCellText = (value: unknown) => {
  if (value === undefined || value === null || value === '') return '无';
  return String(value);
};

/** 产品类型文案（字典 product_type） */
const formatProductType = (value: unknown) => {
  const list = product_type.value || [];
  const hit = list.find((item: any) => String(item.value) === String(value));
  return hit?.label || formatCellText(value);
};

/** 行业分类展示：优先名称，其次侧栏选项回显 */
const formatIndustry = (value: unknown, row?: DataProductRegisterVO) => {
  if (row?.industryCategoryName) return row.industryCategoryName;
  const code = value ?? row?.industry ?? row?.industryId;
  if (code === undefined || code === null || code === '') return '无';
  const hit = industryOptions.value.find((item) => String(item.value) === String(code));
  return hit?.label || formatCellText(code);
};

/**
 * 表格列（蓝湖）：
 * 序号 / 产品名称 / 数据产品标识码 / 产品类型 / 产品持有方 /
 * 持有方标识码 / 行业分类 / 提交时间 / 上架状态
 */
const tableColumns = computed<PageTableColumn[]>(() => {
  void product_type.value;
  void industryOptions.value;
  return [
    { type: 'index', label: '序号', width: 70, fixed: 'left' },
    {
      prop: 'productName',
      label: '产品名称',
      minWidth: 160,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'prodNo',
      label: '数据产品标识码',
      minWidth: 160,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'productType',
      label: '产品类型',
      minWidth: 110,
      showOverflowTooltip: true,
      formatter: (value) => formatProductType(value)
    },
    {
      prop: 'holderName',
      label: '产品持有方',
      minWidth: 160,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'holderIdentifier',
      label: '持有方标识码',
      minWidth: 220,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'industry',
      label: '行业分类',
      minWidth: 140,
      showOverflowTooltip: true,
      formatter: (value, row) => formatIndustry(value, row as DataProductRegisterVO)
    },
    {
      prop: 'submitTime',
      label: '提交时间',
      minWidth: 170,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'listStatus',
      label: '上架状态',
      width: 110,
      align: 'center',
      slot: 'listStatus'
    }
  ];
});

/** 组装列表/导出请求参数 */
const buildListQuery = (): DataProductRegisterPageQuery => {
  const submitTimeRange = queryParams.submitTimeRange;
  const industryIds = selectedIndustries.value.length ? [...selectedIndustries.value] : undefined;
  return {
    holderName: queryParams.holderName || undefined,
    productName: queryParams.productName || undefined,
    prodNo: queryParams.prodNo || undefined,
    productType: queryParams.productType || undefined,
    industryIds,
    beginSubmitTime: submitTimeRange?.length === 2 ? submitTimeRange[0] : undefined,
    endSubmitTime: submitTimeRange?.length === 2 ? submitTimeRange[1] : undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listProductRegisterPage(buildListQuery());
    tableList.value = res?.rows || [];
    total.value = res?.total || 0;
  } catch {
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};

const handleIndustryChange = (options: string[]) => {
  queryParams.industryIds = options;
  queryParams.pageNum = 1;
  if (isResetting) return;
  loadTableData();
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

const handleReset = () => {
  isResetting = true;
  Object.assign(queryParams, initQuery());
  selectedIndustries.value = [];
  industrySidebarRef.value?.reset();
  isResetting = false;
  loadTableData();
};

const handlePagination = () => {
  loadTableData();
};

const handleExport = async () => {
  exportLoading.value = true;
  try {
    const { pageNum: _pageNum, pageSize: _pageSize, ...exportQuery } = buildListQuery();
    await exportProductRegisterPage(exportQuery);
  } finally {
    exportLoading.value = false;
  }
};

const handleGoBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }
  router.push({ path: '/dataAnalysis/dataProductRegister' });
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.product-register-detail {
  padding-top: 0;

  .detail-title-bar {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    width: 100%;
    height: 56px;
    margin-bottom: 16px;
    padding: 0 20px;
    box-sizing: border-box;
    background: #fff;
    border-radius: 8px;
    cursor: pointer;
    user-select: none;

    img {
      width: 16px;
      height: 16px;
      margin-right: 8px;
    }

    .page-title {
      color: #333;
      font-size: 16px;
      font-weight: 500;
      line-height: 24px;
    }
  }

  .list-page--split {
    position: relative;
    flex: 1;
    min-height: 0;

    :deep(.industry-category-sidebar) {
      height: 100%;
    }

    &.is-sidebar-collapsed {
      overflow: visible;
      gap: 0;
    }
  }

  :deep(.industry-category-sidebar.is-collapsed) {
    overflow: visible;
  }

  .list-page__main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  .export-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .svg-icon {
    width: 16px;
    height: 16px;
    fill: currentColor;
  }

  :deep(.query-card) {
    overflow: hidden;
    border-radius: 8px !important;
  }
}
</style>
