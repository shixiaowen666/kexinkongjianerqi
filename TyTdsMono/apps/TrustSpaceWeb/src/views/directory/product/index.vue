<!--
  标题：      DataProduct.vue
  功能：      数据产品目录页面
  说明：      左侧行业分类树 + 右侧数据产品列表，查询区使用 PageQueryForm
  当前版本：   1.2
  开发信息：   Created by 黄斌斌 2026-06-09
  修改记录：
    2026-06-09  基础页面绘制
  修改人：        郭旭东
  修改时间：      2026-06-27
  修改内容：      接入 IndustryCategorySidebar 公共组件，支持行业多选筛选与侧栏折叠
  修改人：        李杰
  修改时间：      2026-07-01
  修改内容：      优化提交时间列，添加 show-overflow-tooltip 防止换行；调整查询区域为响应式布局（大屏4列、中小屏3列）
  修改人：        黄斌斌
  修改时间：      2026-08-14
  修改内容：      查询区改用 PageQueryForm 公共组件
  -  2026-10-22：检索框与列表「数据产品名称」改为「产品名称」
  修改人：        沈鑫
  修改时间：      2026-11-16
  修改内容：      登记状态列改用字典 resource_status_zh 渲染（dict-tag，接口直出中文、字典 value 配中文原文），移除中文类名圆点样式
-->
<template>
  <div class="list-page data-product-page">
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
          :model="queryParams"
          :fields="queryFields"
          :loading="loading"
          label-width="100px"
          input-background="#f7f8fa"
          reset-button-type="primary"
          :actions-inline="true"
          :reset-fields-on-reset="false"
          @search="handleSearch"
          @reset="handleReset"
        />

        <PageDataTable
          :data="tableList"
          :columns="tableColumns"
          :total="total"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          :loading="loading"
          row-key="id"
          toolbar-inside
          @pagination="loadTableData"
        >
          <template #toolbar>
            <el-button type="primary" class="export-btn" :loading="exportLoading" @click="handleExport">
              <svg-icon v-if="!exportLoading" icon-class="downloadBtn" class-name="export-btn-icon" />
              导出
            </el-button>
          </template>
          <template #registerApprovalStatus="{ row }">
            <dict-tag :options="resource_status_zh" :value="row.registerApprovalStatus" />
          </template>
          <template #actions="{ row }">
            <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
          </template>
        </PageDataTable>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="DataProduct">
import { computed, onMounted, reactive, ref, toRefs } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import FileSaver from 'file-saver';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import type { IndustryCategoryOption } from '@/types/industryCategory';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { exportDataProductList, listDataProduct } from '@/api/directory/product';
import { errorCode } from '@/utils/errorCode';
import { displayText } from '@/utils/formatter';
import { blobValidate } from '@/utils/ruoyi';

interface TableRow {
  prodId: number;
  productName: string;
  prodNo: string;
  productType: string;
  providerName: string;
  registerSource: string;
  nodeIdentity: string;
  industryCategory: string;
  submitTime: string;
  status: 'registered' | 'reviewing' | 'rejected';
}

interface QueryParam {
  providerName: string;
  registerSource: string;
  productName: string;
  prodNo: string;
  productType: string;
  registerStatus: string;
  /** 提交时间范围，同步到 beginSubmitTime / endSubmitTime */
  submitTime: string[];
  pageNum: number;
  pageSize: number;
  beginSubmitTime: string;
  endSubmitTime: string;
  industryIds: string[];
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 登记状态列表回显：接口直出中文（待登记/已登记/已撤销），字典 resource_status_zh 的 value 配中文原文
const { registration_status, resource_status_zh } = toRefs<any>(proxy?.useDict('registration_status', 'resource_status_zh'));
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
const router = useRouter();
const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();
/** 重置时跳过侧栏 change 触发的列表请求，避免与 handleSearch 重复 */
let isResetting = false;

const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};

const handleIndustryChange = (options: string[]) => {
  queryParams.industryIds = options;
  queryParams.pageNum = 1;
  if (isResetting) return;
  loadTableData();
};

const initQuery = (): QueryParam => ({
  providerName: '',
  registerSource: '',
  productName: '',
  prodNo: '',
  productType: '',
  registerStatus: '',
  submitTime: [],
  pageNum: 1,
  pageSize: 10,
  beginSubmitTime: '',
  endSubmitTime: '',
  industryIds: []
});

const queryParams = reactive<QueryParam>(initQuery());
const tableList = ref<TableRow[]>([]);
const total = ref(0);
const loading = ref(false);
const exportLoading = ref(false);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'providerName', label: '持有方名称', type: 'input', placeholder: '请输入持有方名称' },
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'prodNo', label: '数据产品标识码', type: 'input', placeholder: '请输入数据产品标识码' },
  {
    prop: 'productType',
    label: '产品类型',
    type: 'select',
    placeholder: '请选择产品类型',
    options: product_type.value,
    componentProps: { filterable: true }
  },
  {
    prop: 'registerStatus',
    label: '登记状态',
    type: 'select',
    placeholder: '请选择状态',
    options: registration_status.value,
    componentProps: { filterable: true }
  },
  {
    prop: 'submitTime',
    label: '提交时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 表格列配置（PageDataTable 调用列 formatter 时入参为单元格值，因此使用单参的 displayText） */
const tableColumns = computed<PageTableColumn[]>(() => [
  { type: 'index', label: '序号', width: 70, fixed: 'left' },
  { prop: 'productName', label: '产品名称', minWidth: 150, showOverflowTooltip: true, formatter: displayText },
  { prop: 'prodNo', label: '数据产品标识码', minWidth: 160, showOverflowTooltip: true, formatter: displayText },
  { prop: 'productType', label: '产品类型', minWidth: 100, showOverflowTooltip: true, formatter: displayText },
  { prop: 'providerName', label: '持有方名称', minWidth: 140, showOverflowTooltip: true, formatter: displayText },
  { prop: 'identityId', label: '持有方标识码', minWidth: 180, showOverflowTooltip: true, formatter: displayText },
  { prop: 'industry', label: '行业分类', minWidth: 160, showOverflowTooltip: true, formatter: displayText },
  { prop: 'createTime', label: '提交时间', minWidth: 180, showOverflowTooltip: true, formatter: displayText },
  { label: '登记状态', minWidth: 96, slot: 'registerApprovalStatus' },
  { label: '操作', width: 80, align: 'center', fixed: 'right', slot: 'actions' }
]);

/** 同步提交时间到查询参数 */
const syncSubmitTime = () => {
  if (queryParams.submitTime?.length === 2) {
    queryParams.beginSubmitTime = queryParams.submitTime[0];
    queryParams.endSubmitTime = queryParams.submitTime[1];
  } else {
    queryParams.beginSubmitTime = '';
    queryParams.endSubmitTime = '';
  }
};

/** 组装接口入参（去掉仅用于表单的 submitTime） */
const buildListQuery = () => {
  syncSubmitTime();
  queryParams.industryIds = [...selectedIndustries.value];
  const payload = { ...queryParams };
  delete payload.submitTime;
  return payload;
};

/** 获取表格数据 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listDataProduct(buildListQuery());
    tableList.value = res.rows;
    total.value = res.total;
  } finally {
    loading.value = false;
  }
};

/** 列表搜索 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 重置查询条件 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  isResetting = true;
  industrySidebarRef.value?.reset();
  isResetting = false;
  handleSearch();
};

/** 导出当前筛选条件下的产品目录 */
const handleExport = async () => {
  if (exportLoading.value) return;
  if (!total.value) {
    ElMessage.warning('暂无数据可导出');
    return;
  }

  exportLoading.value = true;
  try {
    const blob = await exportDataProductList(buildListQuery());
    if (blobValidate(blob)) {
      FileSaver.saveAs(blob, `数据产品目录_${Date.now()}.xlsx`);
      ElMessage.success('导出成功');
      return;
    }

    const responseText = await blob.text();
    const response = JSON.parse(responseText);
    const message = errorCode[response.code] || response.msg || errorCode.default;
    ElMessage.error(message);
  } catch {
    // 错误提示由请求拦截器处理
  } finally {
    exportLoading.value = false;
  }
};

/**
 * 详情
 */
const handleDetail = (row: TableRow) => {
  router.push({
    path: `/ProductDetail/ProductDetail/${row.prodId}`
  });
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.data-product-page {
  .list-page--split.is-sidebar-collapsed {
    overflow: visible;
    gap: 0;
  }

  :deep(.industry-category-sidebar.is-collapsed) {
    overflow: visible;
  }
}

.list-page--split {
  position: relative;

  :deep(.industry-category-sidebar) {
    height: 100%;
  }
}

.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.export-btn-icon {
  font-size: 14px;
}
</style>
