<!--
  标题：         数据产品上架审核列表
  功能：         查询并展示数据产品上架审核列表
  说明：         包含状态 Tab 筛选、多条件检索、列表分页、状态展示、查看/审批操作
  当前版本：     1.1
  创建信息：     Created by 姚磊 on 2026-06-12
  修改记录：
  修改人：        姚磊
    - 2026-06-12：完成数据产品上架审核列表页面，审核详情页面待接入后端接口后完善
  修改人          郭旭东
    - 2026-06-29：按照蓝湖、原型图修改搜索区域表单搜索项
    - 2026-06-29：按照蓝湖、原型图修改表格展示列
  修改人：       周鹤松
    -  2026-07-01 列表筛选区域按大屏4列，小屏3列优化
  修改人：       李杰
    -  2026-07-08 对接查询数据产品上架分页列表接口
    -  2026-07-08 对接统计数据产品上架数量接口
    -  2026-07-08 对接导出数据产品上架列表接口
    -  2026-07-08 对接获取数据产品上架详情接口
    -  2026-07-08 根据最新原型更新搜索区域字段
    -  2026-07-16 新增审核单号搜索字段,审核类型字段改为listingApprovalType
    -  2026-07-16 更新导出方法为POST请求,直接处理Blob响应下载
    接口对接人：李春雷
  修改人：        郭旭东
    - 2026-08-14：查询区改用 PageQueryForm
  修改人：        anran
    - 2026-08-31：新增产品标签查询、列表字典显示及统计筛选
  修改人：        郭旭东
    - 2026-09-14：去除上架业务节点名称/ID列；「状态」移至审核类型后；「基础支撑平台审核状态」文案改为「总流程状态」（字段仍为 basicSupportApprovalStatus）
    - 2026-09-14：删除「总流程状态」与上架业务节点筛选项；「状态」改为「审核状态」；其后新增「产品上架状态」（currentNodeName / current_approval_node_type）
    - 2026-09-14：currentNodeName 为空时产品上架状态只展示 `-`，不套 list-status-tone
    - 2026-09-14：列表「审核状态」改取原总流程状态字段 basicSupportApprovalStatus（字典仍为 wf_business_status）
    - 2026-09-14：查询区审核状态筛选入参改为 basicSupportApprovalStatus
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-10-22：检索框与列表「数据产品名称」改为「产品名称」
  修改人：        沈鑫
    -  2026-10-23：新增批量审核（通用组件 BatchAudit），列表支持多选，仅审核中（canAudit）的数据可选
    -  2026-10-27：批量审核组件迁入公共包 @trustspace/components，导入改为统一包入口
    -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      input-background="#f7f8fa"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    >
    </PageQueryForm>
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="table-card fixed-pagination-card" shadow="never">
      <div class="table-toolbar">
        <el-button type="primary" class="export-btn" @click="handleExport">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn"></use>
          </svg>
          导出
        </el-button>
        <BatchAuditButton :count="batchSelectedCount" item-name="产品" @click="openBatchAudit" />
      </div>
      <el-table
        ref="batchTableRef"
        v-loading="loading"
        :data="tableList"
        class="order-table"
        row-key="approvalNo"
        height="100%"
        @selection-change="handleBatchSelectionChange"
      >
        <el-table-column type="selection" width="50" fixed="left" align="center" :selectable="batchSelectable" />
        <el-table-column type="index" label="序号" width="55" fixed="left" />
        <el-table-column prop="approvalNo" label="审核单号" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ row.approvalNo || '无' }}</template>
        </el-table-column>
        <el-table-column prop="productName" label="产品名称" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ row.productName || '无' }}</template>
        </el-table-column>
        <el-table-column prop="prodNo" label="数据产品标识码" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ row.prodNo || '无' }}</template>
        </el-table-column>
        <el-table-column prop="productLabel" label="产品标签" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">
            {{ getProductLabelText(row.productLabel) }}
          </template>
        </el-table-column>
        <el-table-column prop="listingApprovalType" label="审核类型" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">
            {{ getApprovalTypeText(row.listingApprovalType) }}
          </template>
        </el-table-column>
        <el-table-column prop="basicSupportApprovalStatus" label="审核状态" min-width="100" align="center" show-overflow-tooltip>
          <template #default="{ row }"><dict-tag :options="wf_business_status" :value="row.basicSupportApprovalStatus" /></template>
        </el-table-column>
        <el-table-column prop="currentNodeName" label="产品上架状态" min-width="180" align="center" show-overflow-tooltip>
          <template #default="{ row }"><dict-tag :options="current_approval_node_type" :value="row.currentNodeName" /></template>
        </el-table-column>
        <el-table-column prop="pricingWayName" label="计量方式" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ row.pricingWayName || '无' }}</template>
        </el-table-column>
        <el-table-column prop="pricingAmount" label="价格" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ row.pricingAmount || '无' }}</template>
        </el-table-column>
        <el-table-column prop="pricingUnitName" label="计量单位" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ row.pricingUnitName || '无' }}</template>
        </el-table-column>
        <el-table-column prop="submitTime" label="提交时间" width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row.submitTime || '无' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right" align="center">
          <template #default="{ row }">
            <el-button v-if="row.canAudit" type="primary" link @click="handleAudit(row)">审核</el-button>
            <el-button type="primary" link @click="openDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="changePage"
      />
    </el-card>

    <BatchAuditDialog
      v-model="batchDialogVisible"
      :rows="batchSelectedRows"
      :columns="batchAuditColumns"
      :loading="batchSubmitting"
      row-key="approvalNo"
      @confirm="handleBatchConfirm"
    />
  </div>
</template>

<script lang="ts" setup name="ProductLaunchAudit">
import { ref, reactive, onMounted, getCurrentInstance, toRefs, watch, computed } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { useRouter, useRoute } from 'vue-router';
import { BatchAuditButton, BatchAuditDialog, useBatchAudit } from '@trustspace/components';
import type { BatchAuditColumn } from '@trustspace/components';
import { fetchProductListingList, exportProductListingList, batchAuditProductListing } from '@/api/dataTrade/productLaunch';
import type { ProductListingQueryParams, ProductListingApprovalVo } from '@/api/dataTrade/productLaunch/types';

const router = useRouter();
const route = useRoute();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const {
  data_product_pricing_way,
  data_product_pricing_unit,
  data_product_list_approval_type,
  wf_business_status,
  product_label,
  current_approval_node_type
} = toRefs<any>(
  proxy?.useDict(
    'data_product_pricing_way',
    'data_product_pricing_unit',
    'data_product_list_approval_type',
    'wf_business_status',
    'product_label',
    'current_approval_node_type'
  )
);

type ProductLaunchQueryForm = ProductListingQueryParams & { submitTimeRange: [string, string] | null };

const initQuery = (): ProductLaunchQueryForm => ({
  approvalNo: '',
  productName: '',
  productLabel: '',
  prodNo: '',
  listingApprovalType: '',
  pricingWay: '',
  pricingUnit: '',
  basicSupportApprovalStatus: '',
  beginSubmitTime: '',
  endSubmitTime: '',
  submitTimeRange: null,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<ProductLaunchQueryForm>(initQuery());
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'approvalNo', label: '审核单号', type: 'input', placeholder: '请输入审核单号' },
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'productLabel', label: '产品标签', type: 'select', options: product_label.value, placeholder: '请选择产品标签' },
  { prop: 'prodNo', label: '数据产品标识码', type: 'input', placeholder: '请输入数据产品标识码' },
  { prop: 'listingApprovalType', label: '审核类型', type: 'select', options: data_product_list_approval_type.value, placeholder: '全部' },
  { prop: 'pricingWay', label: '计量方式', type: 'select', options: data_product_pricing_way.value, placeholder: '全部' },
  { prop: 'pricingUnit', label: '计量单位', type: 'select', options: data_product_pricing_unit.value, placeholder: '全部' },
  { prop: 'basicSupportApprovalStatus', label: '审核状态', type: 'select', options: wf_business_status.value, placeholder: '请选择审核状态' },
  {
    prop: 'submitTimeRange',
    label: '提交时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);
const tableList = ref<ProductListingApprovalVo[]>([]);
const total = ref(0);
const loading = ref(false);

/**
 * 处理提交时间变化
 */
const handleDateChange = (value: [string, string] | null) => {
  if (value && value.length === 2) {
    // 起始补 00:00:00，结束补 23:59:59，覆盖整日
    queryParams.beginSubmitTime = `${value[0]} 00:00:00`;
    queryParams.endSubmitTime = `${value[1]} 23:59:59`;
  } else {
    queryParams.beginSubmitTime = '';
    queryParams.endSubmitTime = '';
  }
};

const buildListingQuery = () => {
  handleDateChange(queryParams.submitTimeRange);
  const { submitTimeRange: _submitTimeRange, ...rest } = queryParams;
  void _submitTimeRange;
  return rest;
};

/**
 * 获取审核类型显示文本
 */
const getApprovalTypeText = (type: string) => {
  const dictItem = data_product_list_approval_type.value?.find((item: any) => item.value === type);
  return dictItem ? dictItem.label : type || '无';
};

/** 产品标签字典回显。 */
const getProductLabelText = (value?: string | number) => {
  if (value == null || value === '') return '无';
  return product_label.value?.find((item: any) => String(item.value) === String(value))?.label || String(value);
};

/**
 * 加载表格数据
 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await fetchProductListingList(buildListingQuery());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } catch (err) {
    console.error('查询数据产品上架列表失败：', err);
    ElMessage.error('查询失败');
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/**
 * 查看详情
 */
const openDetail = (row: ProductListingApprovalVo) => {
  // 使用字符串避免长整型精度丢失
  router.push(`/productLaunchDetail/${String(row.recordId)}`);
};

/**
 * 审批
 */
const handleAudit = (row: ProductListingApprovalVo) => {
  // 使用字符串避免长整型精度丢失
  router.push(`/productLaunchAuditPage/${String(row.recordId)}`);
};

/**
 * 导出
 */
const handleExport = async () => {
  const exportParams = { ...buildListingQuery() };
  delete exportParams.pageNum;
  delete exportParams.pageSize;
  delete exportParams.orderByColumn;
  delete exportParams.isAsc;

  try {
    loading.value = true;
    const res = await exportProductListingList(exportParams);
    // 创建下载链接
    const blob = new Blob([res], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `数据产品上架审核列表_${new Date().getTime()}.xlsx`;
    link.click();
    window.URL.revokeObjectURL(url);
    ElMessage.success('导出成功');
  } catch (err) {
    console.error('导出失败:', err);
    ElMessage.error('导出失败');
  } finally {
    loading.value = false;
  }
};

/** 批量审核：仅审核中（canAudit）的数据可被选中，提交成功后刷新列表 */
const {
  selectedRows: batchSelectedRows,
  selectedCount: batchSelectedCount,
  dialogVisible: batchDialogVisible,
  submitting: batchSubmitting,
  tableRef: batchTableRef,
  selectable: batchSelectable,
  handleSelectionChange: handleBatchSelectionChange,
  clearSelection,
  openBatchAudit,
  handleBatchConfirm
} = useBatchAudit({
  /** 批量提交：数据产品上架审核批量审批 */
  submitFn: ({ rows, result, opinion }) =>
    batchAuditProductListing({
      recordIds: rows.map((row) => row.recordId).filter((id) => id != null && id !== ''),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => loadTableData()
});

/** 批量审核弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'approvalNo', label: '审核单号', minWidth: 160 },
  { prop: 'productName', label: '产品名称', minWidth: 140 },
  { prop: 'listingApprovalType', label: '审核类型', minWidth: 110, formatter: (row) => getApprovalTypeText(row.listingApprovalType) },
  { prop: 'pricingAmount', label: '价格', minWidth: 100 }
];

/**
 * 查询
 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/**
 * 重置
 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

/**
 * 分页变化：清空批量审核勾选后重新加载
 */
const changePage = () => {
  clearSelection();
  loadTableData();
};

onMounted(() => {
  loadTableData();
});

// 监听路由query变化,审批后返回时刷新数据
watch(
  () => route.query.refresh,
  (newVal) => {
    if (newVal) {
      queryParams.basicSupportApprovalStatus = '';
      loadTableData();
    }
  }
);
</script>

<style lang="scss" scoped>
.query-card,
.table-card {
  border: 0;
  border-radius: 2px;
}

.toolbar-row {
  padding-top: 4px;
}

.order-table {
  color: #334155;
  font-size: 13px;

  :deep(.el-table__header-wrapper th) {
    white-space: nowrap;
  }

  :deep(.el-table__body-wrapper td) {
    white-space: nowrap;
  }
}

.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 16px;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}

.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #1677ff;
  color: #fff;
  border: none;
  border-radius: 8px;
}
/* 修复SVG图标基线偏移 */
.export-btn svg {
  display: block; /* 消除svg行内空白基线偏移 */
  width: 16px;
  height: 16px;
  margin-right: 4px;
}
</style>
