<!--
  标题：      approval/index.vue
  功能：      数据资源审核
  说明：      对接支撑平台 /data-resource/list、export；筛选含状态下拉；批量审批；详情与审核跳转
              批量审批通过时可配置「是否公示 / 公示天数」，随 allowPublicity / publicityDays 提交
  当前版本：   1.8
  开发信息：   Created by 纪计伟 2026-06-09
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-07-23
  修改内容：      切换到数据资源管理-支撑平台接口；接入状态统计
  修改人：        郭旭东
  修改时间：      2026-07-30
  修改内容：      注释资源标识码字段、登记来源
  修改人：        郭旭东
  修改时间：      2026-08-27
  修改内容：      彻底移除资源标识码、登记来源相关查询与列表字段
  修改人：        郭旭东
  修改时间：      2026-09-01
  修改内容：      移除顶部状态 Tab，筛选条件增加「状态」下拉
  修改人：        郭旭东
  修改时间：      2026-09-10
  修改内容：      状态列字典未返回时展示 -，不使用本地硬编码文案兜底
  修改人：        郭旭东
  修改时间：      2026-09-10
  修改内容：      页面字体统一为 14px
  修改人：        郭旭东
  修改时间：      2026-09-13
  修改内容：      表格移除「当前审核节点」列
  修改人：        郭旭东
  修改时间：      2026-09-13
  修改内容：      审核状态字典统一为 wf_business_status
    -  2026-09-15：空值展示由“-”改为“无”
  修改人：        沈鑫
  修改时间：      2026-10-27
  修改内容：      新增批量审批：列表勾选（仅 canAudit 的行可选）+ 工具栏批量审批按钮 + 审批弹窗，接入 POST /basic-support/data-resource/register/batch-audit
  修改人：        沈鑫
  修改时间：      2026-10-29
  修改内容：      批量审批弹窗开启 show-publicity，通过时采集「是否公示 / 公示天数」并随 allowPublicity / publicityDays 提交；弹窗文案统一为「审批结果 / 审批通过 / 审批驳回 / 审批意见」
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
        label-width="110px"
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
          <el-button type="primary" class="export-btn" :loading="exportLoading" @click="handleExport">
            <svg class="svg-icon" aria-hidden="true">
              <use xlink:href="#icon-downloadBtn"></use>
            </svg>
            导出
          </el-button>
          <BatchAuditButton :count="batchSelectedCount" item-name="数据资源" text="批量审批" @click="openBatchAudit" />
        </template>
        <!-- 状态列：字典 wf_business_status 渲染，码值取 approveStatus/status 双字段归一 -->
        <template #status="{ row }">
          <dict-tag :options="wf_business_status" :value="resolveRowStatus(row as TableRow)" />
        </template>
        <!-- 操作列：详情 / 审核 -->
        <template #actions="{ row }">
          <el-button type="primary" link @click="openDetail(row as TableRow)">详情</el-button>
          <el-button v-if="(row as TableRow).canAudit" type="primary" link @click="openApprove(row as TableRow)"> 审核 </el-button>
        </template>
      </PageDataTable>

      <!-- 批量审批弹窗：预览已勾选的登记审批单，统一提交审批结果与意见 -->
      <!-- show-publicity：审核通过时额外采集「是否公示 / 公示天数」，随批量审批一并提交 -->
      <BatchAuditDialog
        v-model="batchAuditVisible"
        :rows="batchSelectedRows"
        :columns="batchAuditColumns"
        :loading="batchSubmitting"
        row-key="recordId"
        title="批量审批"
        result-label="审批结果"
        agree-label="审批通过"
        reject-label="审批驳回"
        opinion-label="审批意见"
        placeholder="请输入审批意见（将统一应用到全部已选数据）"
        :show-publicity="true"
        @confirm="handleBatchConfirm"
      />
    </template>
  </div>
</template>

<script lang="ts" setup name="ResourceApproval">
import { ref, reactive, computed, onMounted, onUnmounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import FileSaver from 'file-saver';
import { useRouter } from 'vue-router';
import { batchAuditResourceApproval, exportResourceApproval, listResourceApproval } from '@/api/dataResource/approval';
import {
  DICT_TYPE_APPROVE_STATUS,
  DICT_TYPE_DATA_SOURCE,
  DICT_TYPE_REGISTER_TYPE,
  PERSONAL_INFORMATION_OPTIONS,
  formatDataSourceLabel,
  formatPersonalInformationLabel,
  formatRegisterTypeLabel,
  type ResourceApprovalFormQuery,
  type ResourceApprovalQuery,
  type ResourceApprovalVO
} from '@/api/dataResource/approval/types';
import type { BatchAuditColumn, PageQueryFieldConfig } from '@trustspace/components';
import { BatchAuditButton, BatchAuditDialog, PageQueryForm, useBatchAudit } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import { useIndustryCategoryQueryField } from '@/utils/useIndustryCategoryQueryField';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { blobValidate, formatQueryBeginTime, formatQueryEndTime, selectDictLabel } from '@/utils/ruoyi';
import { errorCode } from '@/utils/errorCode';

type TableRow = ResourceApprovalVO;

// ========== 字典 ==========
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_register_type, data_resource_data_source, wf_business_status } = toRefs<any>(
  proxy?.useDict(DICT_TYPE_REGISTER_TYPE, DICT_TYPE_DATA_SOURCE, DICT_TYPE_APPROVE_STATUS)
);

/** 状态码值归一：approveStatus 优先，兼容旧数据回退 status */
const resolveRowStatus = (row: TableRow) =>
  row.approveStatus != null && row.approveStatus !== '' ? String(row.approveStatus) : String(row.status ?? '');

/** 行业分类级联展示层数：不传或 <=0 表示全部；例如 maxLevel:2 表示只展示两级 */
const {
  categoryRows,
  queryField: industryQueryField,
  getQueryValue: getIndustryQueryValue,
  getDisplayValue: getIndustryDisplayValue
} = useIndustryCategoryQueryField('industryPath', {
  maxLevel: 1
});

// ========== 查询字段 / 表格列 ==========
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'approveNo', label: '审核单号', type: 'input', placeholder: '请输入审核单号', row: 1 },
  { prop: 'resourceName', label: '资源名称', type: 'input', placeholder: '请输入资源名称', row: 1 },
  { prop: 'resourceOwner', label: '资源持有方', type: 'input', placeholder: '请输入资源持有方', row: 1 },
  {
    prop: 'registerType',
    label: '登记类型',
    type: 'select',
    options: data_resource_register_type.value,
    placeholder: '请选择登记类型',
    row: 1
  },
  industryQueryField.value,
  {
    prop: 'personalInformation',
    label: '是否涉及个人信息',
    type: 'select',
    options: PERSONAL_INFORMATION_OPTIONS,
    placeholder: '请选择是否涉及个人信息',
    row: 1
  },
  {
    prop: 'dataSource',
    label: '数据来源',
    type: 'select',
    options: data_resource_data_source.value,
    placeholder: '请选择数据来源',
    row: 1
  },
  {
    prop: 'approveStatus',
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
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/**
 * 批量审批：勾选管理 + 弹窗开关 + 提交
 * submitFn 为适配层：把通用 payload 映射为后端 Bo（recordId 用原值传递）
 * 审批通过时携带公示配置：allowPublicity 1-公示 / 0-不公示，允许公示时传 publicityDays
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
    batchAuditResourceApproval({
      recordIds: rows.map((row) => row.recordId).filter((id) => id !== undefined && id !== null && id !== ''),
      approved: result === 'agree',
      message: opinion,
      // 仅审批通过需要公示配置，驳回不传；沿用单条审批（POST /data-resource/approve）的字段命名
      ...(result === 'agree' ? { allowPublicity: isPublicity ? 1 : 0, ...(isPublicity ? { publicityDays } : {}) } : {})
    }),
  onSuccess: () => loadData()
});

/** 批量审批弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'approveNo', label: '审核单号', minWidth: 160 },
  { prop: 'resourceName', label: '资源名称', minWidth: 200 },
  { prop: 'resourceOwner', label: '资源持有方', minWidth: 160 },
  { prop: 'approveStatus', label: '状态', width: 100, formatter: (row) => selectDictLabel(wf_business_status.value || [], resolveRowStatus(row as TableRow)) || '无' }
];

const tableColumns = computed<PageTableColumn[]>(() => {
  void categoryRows.value;
  void data_resource_register_type.value;
  void data_resource_data_source.value;
  void wf_business_status.value;
  return [
    // 勾选列：仅后端判定可审批（canAudit）的行可选，配合批量审批弹窗使用
    { type: 'selection', label: '', width: 50, align: 'center', fixed: 'left', selectable: batchSelectable },
    { type: 'index', label: '序号', width: 70, fixed: 'left' },
    { prop: 'approveNo', label: '审核单号', width: 150, showOverflowTooltip: true },
    { prop: 'resourceName', label: '资源名称', minWidth: 180, showOverflowTooltip: true },
    { prop: 'resourceOwner', label: '资源持有方', minWidth: 180, showOverflowTooltip: true },
    {
      prop: 'registerType',
      label: '登记类型',
      width: 110,
      showOverflowTooltip: true,
      formatter: (value) => formatRegisterTypeLabel(data_resource_register_type.value, value)
    },
    {
      prop: 'industry',
      label: '行业分类',
      width: 140,
      showOverflowTooltip: true,
      formatter: (_value, row) => (row as TableRow).industryName || getIndustryDisplayValue((row as TableRow).industry)
    },
    {
      prop: 'dataSource',
      label: '数据来源',
      width: 120,
      showOverflowTooltip: true,
      formatter: (value) => formatDataSourceLabel(data_resource_data_source.value, value)
    },
    { prop: 'identityId', label: '持有方标识码', width: 180, showOverflowTooltip: true },
    {
      prop: 'personalInformation',
      label: '是否涉及个人信息',
      width: 150,
      formatter: (value) => formatPersonalInformationLabel(value)
    },
    {
      prop: 'createTime',
      label: '提交时间',
      width: 170,
      showOverflowTooltip: true
    },
    {
      prop: 'status',
      label: '状态',
      width: 100,
      type: 'status',
      slot: 'status'
    },
    { label: '操作', width: 120, fixed: 'right', slot: 'actions' }
  ];
});

// ========== 列表状态 ==========
const showType = ref('list');
const loading = ref(false);
const exportLoading = ref(false);
const router = useRouter();
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const tableList = ref<TableRow[]>([]);
const total = ref(0);

// ========== 查询参数 ==========
const initQuery = (): ResourceApprovalFormQuery => ({
  approveNo: '',
  resourceName: '',
  resourceOwner: '',
  personalInformation: '',
  industryPath: null,
  registerType: '',
  dataSource: '',
  approveStatus: '',
  submitTime: null,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<ResourceApprovalFormQuery>(initQuery());

// ========== 组装请求参数 ==========
const buildFilterQuery = (): ResourceApprovalQuery => {
  const query: ResourceApprovalQuery = {
    approveNo: queryParams.approveNo || undefined,
    resourceName: queryParams.resourceName || undefined,
    resourceOwner: queryParams.resourceOwner || undefined,
    industry: getIndustryQueryValue(queryParams.industryPath) || undefined,
    registerType: queryParams.registerType || undefined,
    dataSource: queryParams.dataSource || undefined,
    personalInformation: queryParams.personalInformation === '' ? undefined : queryParams.personalInformation
  };

  if (queryParams.submitTime?.length === 2) {
    query.sumbitTimeStart = formatQueryBeginTime(queryParams.submitTime[0]);
    query.sumbitTimeEnd = formatQueryEndTime(queryParams.submitTime[1]);
  }

  return query;
};

const buildQuery = (): ResourceApprovalQuery => {
  return {
    ...buildFilterQuery(),
    approveStatus: queryParams.approveStatus || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

// ========== 加载列表 ==========
const loadData = async () => {
  // 列表刷新（查询/重置/翻页/初始化）时清空勾选，避免带着旧数据提交批量审批
  clearBatchSelection();
  loading.value = true;
  try {
    const listRes = await listResourceApproval(buildQuery());
    tableList.value = listRes.rows ?? [];
    total.value = listRes.total ?? 0;
  } catch (error) {
    console.error('数据资源审核列表加载失败：', error);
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
  Object.assign(queryParams, initQuery());
  loadData();
};

// ========== 导出 ==========
const handleExport = async () => {
  if (!total.value) {
    ElMessage.warning('暂无数据可导出');
    return;
  }
  exportLoading.value = true;
  try {
    const blob = await exportResourceApproval(buildQuery());
    if (blobValidate(blob)) {
      FileSaver.saveAs(blob, `数据资源审核_${Date.now()}.xlsx`);
      ElMessage.success('导出成功');
      return;
    }
    const responseText = await blob.text();
    const response = JSON.parse(responseText);
    const message = errorCode[response.code] || response.msg || errorCode.default;
    ElMessage.error(message);
  } catch (error) {
    console.error('导出失败：', error);
  } finally {
    exportLoading.value = false;
  }
};

// ========== 跳转详情 / 审核 ==========
const openDetail = (row: TableRow) => {
  if (!row.recordId) {
    ElMessage.warning('审批记录 ID 不存在');
    return;
  }
  router.push({ path: `/certificateDetail/${row.recordId}`, query: { mode: 'view' } });
};

const openApprove = (row: TableRow) => {
  if (!row.recordId) {
    ElMessage.warning('审批记录 ID 不存在');
    return;
  }
  router.push({ path: `/approvalDetail/${row.recordId}`, query: { mode: 'approve' } });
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
