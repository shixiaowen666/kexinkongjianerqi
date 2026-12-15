<!--
  标题：      productApproval/index.vue
  功能：      数据产品审核列表页
  说明：      查询表单（含状态下拉）、数据表格、导出、批量审批
  当前版本：   1.5
  开发信息：   Created by 纪计伟 2026-06-09
  修改记录：
  修改人：        纪计伟
  修改时间：      2026-06-13
  修改内容：      状态同步修改
  修改人：        郭旭东
  修改时间：      2026-06-24
  修改内容：      ProductTabs 左侧边距 16px
  修改人：        郭旭东
  修改时间：      2026-07-13
  修改内容：      1.使用 PageQueryForm、PageDataTable 组件重构查询与表格区域
                2.接入 /dataProduct/list 接口，字段对齐后端定义
                3./dataProduct/statistics 状态数量统计
  修改人：        郭旭东
  修改时间：      2026-07-25
  修改内容：      切换到 /data-product/register/** 登记审核接口
  修改时间：      2026-07-30
  修改内容：      注释数据产品标识码字段、登记来源字段
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      新增审核单号查询字段
  修改人：        郭旭东
  修改时间：      2026-08-26
  修改内容：      列表新增产品标签字段
  修改人：        郭旭东
  修改时间：      2026-09-01
  修改内容：      移除顶部状态 Tab，筛选条件增加「状态」下拉
  修改人：        郭旭东
  修改时间：      2026-09-04
  修改内容：      产品标签筛选项接入查询参数透传（单选）
  修改人：        郭旭东
  修改时间：      2026-09-10
  修改内容：      页面字体统一为 14px
  修改人：        郭旭东
  修改时间：      2026-09-13
  修改内容：      审核状态字典统一为 wf_business_status
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-10-22：检索框与列表「数据产品名称」改为「产品名称」
  修改人：        沈鑫
  修改时间：      2026-10-27
  修改内容：      新增批量审批：列表勾选（仅 canAudit 的行可选）+ 工具栏批量审批按钮 + 审批弹窗（支持是否公示/公示天数），接入 POST /basic-support/data-product/register/batch-audit
  修改人：        沈鑫
  修改时间：      2026-11-13
  修改内容：      状态列与批量审批预览列改用字典 wf_business_status 渲染（dict-tag），移除 statusTone 五色体系
-->

<template>
  <div class="list-page">
    <template v-if="showType === 'list'">
      <!-- 查询表单区 -->
      <PageQueryForm
        ref="queryFormRef"
        :model="queryParams"
        :fields="queryFields"
        :loading="false"
        label-width="108px"
        actions-inline
        :actions-col-span="12"
        reset-button-type="primary"
        :reset-fields-on-reset="false"
        @search="handleQuery"
        @reset="resetQuery"
      />

      <!-- 数据表格 -->
      <PageDataTable
        ref="batchTableRef"
        :data="tableList"
        :columns="tableColumns"
        :total="total"
        :loading="loading"
        row-key="recordId"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        stripe
        table-class="data-table"
        toolbar-inside
        @pagination="changePage"
        @selection-change="handleBatchSelectionChange"
      >
        <!-- 工具栏：导出 + 批量审批 -->
        <template #toolbar>
          <el-button type="primary" class="export-btn" @click="handleExport">
            <svg class="svg-icon" aria-hidden="true">
              <use xlink:href="#icon-downloadBtn"></use>
            </svg>
            导出
          </el-button>
          <BatchAuditButton :count="batchSelectedCount" item-name="产品" text="批量审批" @click="openBatchAudit" />
        </template>
        <!-- 状态列：字典 wf_business_status 渲染，码值取 approvalStatus/registerApprovalStatus 双字段归一 -->
        <template #status="{ row }">
          <dict-tag :options="wf_business_status" :value="resolveProductApprovalStatus(row as TableRow)" />
        </template>
        <!-- 操作列：详情 / 审核 -->
        <template #actions="{ row }">
          <el-button type="primary" link @click="openDetail(row as TableRow)">详情</el-button>
          <el-button v-if="isProductApprovalPending(row as TableRow)" type="primary" link @click="openApproval(row as TableRow)"> 审核 </el-button>
        </template>
      </PageDataTable>

      <!-- 批量审批弹窗：预览已勾选的登记审核单，统一提交审批结果与意见（通过时可配置是否公示/公示天数） -->
      <BatchAuditDialog
        v-model="batchAuditVisible"
        :rows="batchSelectedRows"
        :columns="batchAuditColumns"
        :loading="batchSubmitting"
        row-key="recordId"
        title="批量审批"
        show-publicity
        @confirm="handleBatchConfirm"
      />
    </template>

    <!-- 页内详情（备用） -->
    <CertificateDetail v-if="showType === 'detail'" ref="detailRef" :category-rows="categoryRows" @back="showType = 'list'" />
    <!-- 页内审核（备用） -->
    <ApprovalDetail v-if="showType === 'approve'" :category-rows="categoryRows" @back="showType = 'list'" />
  </div>
</template>

<script lang="ts" setup name="ProductApproval">
import { ref, reactive, computed, onMounted, onUnmounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import FileSaver from 'file-saver';
import { batchAuditProductApproval, exportProductApproval, listProductApproval } from '@/api/dataResource/productApproval';
import {
  isProductApprovalPending,
  resolveProductApprovalStatus,
  resolveProductRegisterType,
  type ProductApprovalFormQuery,
  type ProductApprovalQuery,
  type ProductApprovalVO
} from '@/api/dataResource/productApproval/types';
import type { BatchAuditColumn, PageQueryFieldConfig } from '@trustspace/components';
import { BatchAuditButton, BatchAuditDialog, PageQueryForm, useBatchAudit } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import { useIndustryCategoryQueryField } from '@/utils/useIndustryCategoryQueryField';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { blobValidate, formatQueryBeginTime, formatQueryEndTime, selectDictLabel } from '@/utils/ruoyi';
import { errorCode } from '@/utils/errorCode';
import CertificateDetail from './components/certificateDetail.vue';
import ApprovalDetail from './components/approvalDetail.vue';

type TableRow = ProductApprovalVO;

// ========== 字典 ==========
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { registration_type, product_type, register_source, wf_business_status, product_label } = toRefs<any>(
  proxy?.useDict('registration_type', 'product_type', 'register_source', 'wf_business_status', 'product_label')
);

/** 行业分类级联展示层数：暂用一层 */
const {
  categoryRows,
  queryField: industryQueryField,
  getQueryValue: getIndustryQueryValue,
  getDisplayValue: getIndustryDisplayValue
} = useIndustryCategoryQueryField('industryPath', { maxLevel: 1 });

const formatDictLabel = (dictOptions: DictDataOption[] = [], value?: unknown) => {
  if (value == null || value === '') {
    return '无';
  }
  return selectDictLabel(dictOptions, String(value));
};

// ========== 查询字段 / 表格列 ==========
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称', row: 1 },
  // { prop: 'prodNo', label: '数据产品标识码', type: 'input', placeholder: '请输入数据产品标识码', row: 1 },
  { prop: 'providerName', label: '产品持有方', type: 'input', placeholder: '请输入产品持有方', row: 1 },
  {
    prop: 'registerType',
    label: '登记类型',
    type: 'select',
    options: registration_type.value,
    placeholder: '请选择登记类型',
    row: 1
  },
  industryQueryField.value,
  {
    prop: 'productType',
    label: '产品类型',
    type: 'select',
    options: product_type.value,
    placeholder: '请选择产品类型',
    row: 1
  },
  // {
  //   prop: 'registerSource',
  //   label: '登记来源',
  //   type: 'select',
  //   options: register_source.value,
  //   placeholder: '请选择登记来源',
  //   row: 1
  // },
  {
    prop: 'productLabel',
    label: '产品标签',
    type: 'select',
    options: product_label.value,
    placeholder: '请选择产品标签',
    row: 1
  },
  {
    prop: 'approvalStatus',
    label: '状态',
    type: 'select',
    options: wf_business_status.value,
    placeholder: '请选择状态',
    row: 1
  },
  {
    prop: 'submitTime',
    label: '提交时间',
    type: 'daterange',
    span: 4,
    row: 1,
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  },
  { prop: 'approvalNo', label: '审核单号', type: 'input', placeholder: '请输入审核单号', row: 1 }
]);

/**
 * 批量审批：勾选管理 + 弹窗开关 + 提交
 * submitFn 为适配层：把通用 payload 映射为后端 Bo（recordId 用原值传递；公示字段仅通过时提交）
 */
const {
  selectedRows: batchSelectedRows,
  selectedCount: batchSelectedCount,
  dialogVisible: batchAuditVisible,
  submitting: batchSubmitting,
  tableRef: batchTableRef,
  selectable: batchSelectable,
  handleSelectionChange: handleBatchSelectionChange,
  clearSelection: clearBatchSelection,
  openBatchAudit,
  handleBatchConfirm
} = useBatchAudit({
  rowKey: 'recordId',
  submitFn: ({ rows, result, opinion, isPublicity, publicityDays }) =>
    batchAuditProductApproval({
      recordIds: rows.map((row) => row.recordId).filter((id) => id !== undefined && id !== null && id !== ''),
      approved: result === 'agree',
      message: opinion,
      // 后端 Bo 的 allowPublicity 取值为 0/1，仅在审核通过时提交公示配置
      ...(result === 'agree' ? { allowPublicity: isPublicity ? 1 : 0, publicityDays } : {})
    }),
  onSuccess: () => loadData()
});

/** 批量审批弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'approvalNo', label: '审核单号', minWidth: 160 },
  { prop: 'productName', label: '产品名称', minWidth: 200 },
  { prop: 'providerName', label: '产品持有方', minWidth: 160 },
  {
    prop: 'approvalStatus',
    label: '状态',
    width: 100,
    formatter: (row) => formatDictLabel(wf_business_status.value || [], resolveProductApprovalStatus(row as TableRow))
  }
];

const tableColumns = computed<PageTableColumn[]>(() => {
  void categoryRows.value;
  void registration_type.value;
  void product_type.value;
  void register_source.value;
  void product_label.value;
  void wf_business_status.value;

  return [
    // 勾选列：仅后端判定可审批（canAudit）的行可选，配合批量审批弹窗使用
    { type: 'selection', label: '', width: 50, align: 'center', fixed: 'left', selectable: batchSelectable },
    { type: 'index', label: '序号', width: 70, fixed: 'left' },
    { prop: 'approvalNo', label: '审核单号', showOverflowTooltip: true, minWidth: 150 },
    { prop: 'productName', label: '产品名称', showOverflowTooltip: true, minWidth: 180 },
    // { prop: 'prodNo', label: '数据产品标识码', showOverflowTooltip: true },
    {
      prop: 'productType',
      label: '产品类型',
      showOverflowTooltip: true,
      minWidth: 120,
      formatter: (value) => formatDictLabel(product_type.value, value)
    },
    {
      prop: 'productLabel',
      label: '产品标签',
      showOverflowTooltip: true,
      minWidth: 120,
      formatter: (value) => formatDictLabel(product_label.value, value)
    },
    { prop: 'providerName', label: '产品持有方', showOverflowTooltip: true, minWidth: 160 },
    {
      prop: 'approvalType',
      label: '登记类型',
      showOverflowTooltip: true,
      minWidth: 90,
      formatter: (_value, row) => formatDictLabel(registration_type.value, resolveProductRegisterType(row as TableRow))
    },
    // {
    //   prop: 'registerSource',
    //   label: '登记来源',
    //   showOverflowTooltip: true,
    //   formatter: (value) => formatDictLabel(register_source.value, value)
    // },
    { prop: 'industry', label: '行业分类', showOverflowTooltip: true, minWidth: 150, formatter: (value) => getIndustryDisplayValue(value) },
    { prop: 'identityId', label: '持有方标识码', showOverflowTooltip: true, minWidth: 120 },
    { prop: 'submitTime', label: '提交时间', showOverflowTooltip: true, minWidth: 180 },
    { prop: 'approvalStatus', label: '状态', align: 'center', slot: 'status', minWidth: 120 },
    { label: '操作', fixed: 'right', align: 'center', slot: 'actions', minWidth: 120 }
  ];
});

// ========== 列表状态 ==========
const showType = ref<'list' | 'detail' | 'approve'>('list');
const loading = ref(false);
const router = useRouter();
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const detailRef = ref<InstanceType<typeof CertificateDetail>>();
const tableList = ref<TableRow[]>([]);
const total = ref(0);

// ========== 查询参数 ==========
const initQueryParams = (): ProductApprovalFormQuery => ({
  approvalNo: '',
  productName: '',
  prodNo: '',
  providerName: '',
  industryPath: null,
  registerType: '',
  productType: '',
  productLabel: '',
  registerSource: '',
  approvalStatus: '',
  submitTime: null,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<ProductApprovalFormQuery>(initQueryParams());

// ========== 组装请求参数 ==========
const buildFilterQuery = (): ProductApprovalQuery => {
  const industry = getIndustryQueryValue(queryParams.industryPath) || undefined;
  const query: ProductApprovalQuery = {
    approvalNo: queryParams.approvalNo || undefined,
    productName: queryParams.productName || undefined,
    prodNo: queryParams.prodNo || undefined,
    providerName: queryParams.providerName || undefined,
    industry,
    approvalType: queryParams.registerType || undefined,
    registerType: queryParams.registerType || undefined,
    productType: queryParams.productType || undefined,
    productLabel: queryParams.productLabel || undefined,
    registerSource: queryParams.registerSource || undefined,
    approvalStatus: queryParams.approvalStatus || undefined
  };

  if (queryParams.submitTime?.length === 2) {
    query.beginSubmitTime = formatQueryBeginTime(queryParams.submitTime[0]);
    query.endSubmitTime = formatQueryEndTime(queryParams.submitTime[1]);
  }

  return query;
};

const buildListQuery = (): ProductApprovalQuery => {
  return {
    ...buildFilterQuery(),
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

/** 加载列表数据 */
const loadData = async () => {
  // 列表刷新（查询/重置/翻页/初始化）时清空勾选，避免带着旧数据提交批量审批
  clearBatchSelection();
  loading.value = true;
  try {
    const res = await listProductApproval(buildListQuery());
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (error) {
    console.error('数据产品审核列表加载失败：', error);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// ========== 查询 / 重置 ==========
const handleQuery = () => {
  queryParams.pageNum = 1;
  loadData();
};

const resetQuery = () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, initQueryParams());
  loadData();
};

// ========== 导出 ==========
const handleExport = async () => {
  if (!total.value) {
    ElMessage.warning('暂无数据可导出');
    return;
  }
  try {
    const blob = await exportProductApproval(buildFilterQuery());
    if (blobValidate(blob)) {
      FileSaver.saveAs(blob, `数据产品登记审核_${Date.now()}.xlsx`);
      ElMessage.success('导出成功');
      return;
    }
    const responseText = await blob.text();
    const response = JSON.parse(responseText);
    const message = errorCode[response.code] || response.msg || errorCode.default;
    ElMessage.error(message);
  } catch (error) {
    console.error('数据产品登记审核导出失败：', error);
  }
};

// ========== 跳转详情 / 审核（按 recordId） ==========
const openDetail = (row: TableRow) => {
  const id = row.recordId || row.prodId;
  if (!id) {
    ElMessage.warning('审核记录 ID 不存在');
    return;
  }
  router.push({ path: `/dataProductDetail/${id}`, query: { mode: 'view' } });
};

const openApproval = (row: TableRow) => {
  const id = row.recordId || row.prodId;
  if (!id) {
    ElMessage.warning('审核记录 ID 不存在');
    return;
  }
  router.push({ path: `/productApproval/${id}`, query: { mode: 'approve' } });
};

// ========== 分页 ==========
const changePage = () => {
  loadData();
};

// ========== 生命周期 ==========
onMounted(() => {
  loadData();
});

onUnmounted(() => {
  tableList.value = [];
});
</script>

<style lang="scss" scoped>
.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #1677ff;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 10px 28px;
  font-size: 14px;
}

.export-btn svg {
  display: block;
  width: 16px;
  height: 16px;
  margin-right: 4px;
}
</style>
