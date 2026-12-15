<!--
  标题：         dataAnalysis/dataResourceRegister/detail/index.vue
  功能：         数据资源登记分析-来源分布详情（资源登记列表）
  说明：         蓝湖「数据资源登记分析-详情」；PageQueryForm + PageDataTable；返回分析看板
  当前版本：     1.3
  创建信息：     Created by 郭旭东 on 2026-08-11
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-09-16
  修改内容：      表格空值展示由“--”改为“无”
  修改人：        郭旭东
  修改时间：      2026-08-18
  修改内容：      查询区改为默认收起
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      初始接入资源登记分页查询与导出
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      按蓝湖详情稿对齐查询项与表格列（去掉行业筛选、格式/状态列）
-->
<template>
  <div class="list-page resource-register-detail">
    <div class="detail-title-bar" @click="handleGoBack">
      <img src="@/assets/images/back.png" alt="返回" />
      <span class="page-title">返回</span>
    </div>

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
    </PageDataTable>
  </div>
</template>

<script lang="ts" setup name="ResourceRegisterDetail">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { exportResourceRegisterPage, listResourceRegisterPage } from '@/api/dataAnalysis/dataResourceRegister';
import type {
  DataResourceRegisterFormQuery,
  DataResourceRegisterPageQuery,
  DataResourceRegisterVO
} from '@/api/dataAnalysis/dataResourceRegister/types';

const router = useRouter();

/** 是否涉及个人信息（蓝湖占位「全部」） */
const PERSONAL_INFO_OPTIONS = [
  { label: '是', value: 1 },
  { label: '否', value: 0 }
];

const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const loading = ref(false);
const exportLoading = ref(false);
const total = ref(0);
const tableList = ref<DataResourceRegisterVO[]>([]);

const initQuery = (): DataResourceRegisterFormQuery => ({
  resourceName: '',
  resourceNo: '',
  personalInformation: undefined,
  registerTime: null,
  registerStartDate: undefined,
  registerEndDate: undefined,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<DataResourceRegisterFormQuery>(initQuery());

/**
 * 查询区（蓝湖）：数据资源名称 / 资源标识码 / 是否涉及个人信息 / 登记时间
 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  {
    prop: 'resourceName',
    label: '数据资源名称',
    type: 'input',
    placeholder: '请输入数据资源名称',
    row: 1
  },
  {
    prop: 'resourceNo',
    label: '资源标识码',
    type: 'input',
    placeholder: '请输入资源标识码',
    row: 1
  },
  {
    prop: 'personalInformation',
    label: '是否涉及个人信息',
    type: 'select',
    options: PERSONAL_INFO_OPTIONS,
    placeholder: '全部',
    row: 1
  },
  {
    prop: 'registerTime',
    label: '登记时间',
    type: 'daterange',
    row: 1,
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 空值展示为「无」 */
const formatCellText = (value: unknown) => {
  if (value === undefined || value === null || value === '') return '无';
  return String(value);
};

/** 是否涉及个人信息文案 */
const formatPersonalInformation = (value: unknown) => {
  if (value === 1 || value === '1') return '是';
  if (value === 0 || value === '0') return '否';
  return '无';
};

/**
 * 表格列（蓝湖）：
 * 序号 / 数据资源名称 / 资源标识码 / 资源持有方 / 持有方标识码 / 行业分类 / 是否涉及个人信息 / 登记时间
 */
const tableColumns = computed<PageTableColumn[]>(() => [
  { type: 'index', label: '序号', width: 70, fixed: 'left' },
  {
    prop: 'resourceName',
    label: '数据资源名称',
    minWidth: 160,
    showOverflowTooltip: true,
    formatter: (value) => formatCellText(value)
  },
  {
    prop: 'resourceNo',
    label: '资源标识码',
    minWidth: 160,
    showOverflowTooltip: true,
    formatter: (value) => formatCellText(value)
  },
  {
    prop: 'resourceOwner',
    label: '资源持有方',
    minWidth: 160,
    showOverflowTooltip: true,
    formatter: (value) => formatCellText(value)
  },
  {
    prop: 'identityId',
    label: '持有方标识码',
    minWidth: 180,
    showOverflowTooltip: true,
    formatter: (value) => formatCellText(value)
  },
  {
    prop: 'industryName',
    label: '行业分类',
    minWidth: 120,
    showOverflowTooltip: true,
    formatter: (value) => formatCellText(value)
  },
  {
    prop: 'personalInformation',
    label: '是否涉及个人信息',
    width: 140,
    formatter: (value) => formatPersonalInformation(value)
  },
  {
    prop: 'registerTime',
    label: '登记时间',
    minWidth: 170,
    showOverflowTooltip: true,
    formatter: (value) => formatCellText(value)
  }
]);

/** 组装列表/导出请求参数 */
const buildListQuery = (): DataResourceRegisterPageQuery => {
  const registerTime = queryParams.registerTime;
  return {
    resourceName: queryParams.resourceName || undefined,
    resourceNo: queryParams.resourceNo || undefined,
    personalInformation: queryParams.personalInformation === 0 || queryParams.personalInformation === 1 ? queryParams.personalInformation : undefined,
    registerStartDate: registerTime?.length === 2 ? registerTime[0] : undefined,
    registerEndDate: registerTime?.length === 2 ? registerTime[1] : undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listResourceRegisterPage(buildListQuery());
    tableList.value = res?.rows || [];
    total.value = res?.total || 0;
  } catch {
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

const handlePagination = () => {
  loadTableData();
};

const handleExport = async () => {
  exportLoading.value = true;
  try {
    const { pageNum: _pageNum, pageSize: _pageSize, ...exportQuery } = buildListQuery();
    await exportResourceRegisterPage(exportQuery);
  } finally {
    exportLoading.value = false;
  }
};

const handleGoBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }
  router.push({ path: '/dataAnalysis/dataResourceRegister' });
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.resource-register-detail {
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
