<!--
  标题: index.vue
  功能: 数据资源登记审核
  说明: 顶部状态标签统计、多条件检索区、导出按钮、完整表格+分页、状态标签、查看/审核操作按钮
  当前版本: 1.1
  开发信息: Created by 李春雷 2026-07-21
  修改记录:
  修改人: 郭旭东
    - 2026-08-14：查询区改用 PageQueryForm
    - 2026-09-13：审核状态字典统一为 wf_business_status，列表状态优先字典回显
    - 2026-09-13：「当前审核节点」改为「基础支撑平台审核状态」，字段 basicSupportApprovalStatus
    - 2026-09-14：基础支撑平台审核状态改用 list-status-tone 小圆点+色阶回显
    - 2026-09-14：「状态」移至行业分类后；「基础支撑平台审核状态」文案改为「总流程状态」（字段仍为 basicSupportApprovalStatus）
    - 2026-09-14：删除「总流程状态」；「状态」改为「审核状态」；其后新增「资源状态」（currentNodeName / current_approval_node_type）
    - 2026-09-14：列表「审核状态」改取原总流程状态字段 basicSupportApprovalStatus（字典仍为 wf_business_status）
    - 2026-09-14：查询区审核状态筛选入参改为 basicSupportApprovalStatus
    -  2026-09-15：空值展示由“-”改为“无”
  修改人：        沈鑫
    -  2026-10-23：新增批量审核（通用组件 BatchAudit），列表支持多选，仅审核中（canAudit）的数据可选
    -  2026-10-27：批量审核组件迁入公共包 @trustspace/components，导入改为统一包入口
    -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
-->
<template>
  <div class="list-page" v-if="showType === 'list'">
    <!-- 查询条件区域 -->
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
    <!-- 表格区域 -->
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="table-card fixed-pagination-card" shadow="never">
      <div class="table-toolbar">
        <el-button type="primary" class="export-btn" @click="handleExport">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn"></use>
          </svg>
          导出
        </el-button>
        <BatchAuditButton :count="batchSelectedCount" item-name="资源" @click="openBatchAudit" />
      </div>
      <el-table
        ref="batchTableRef"
        v-loading="loading"
        :data="tableData"
        row-key="approveNo"
        border
        stripe
        height="100%"
        style="width: 100%"
        @selection-change="handleBatchSelectionChange"
      >
        <el-table-column type="selection" width="50" fixed="left" align="center" :selectable="batchSelectable" />
        <el-table-column type="index" label="序号" width="60" fixed="left" />
        <el-table-column prop="approveNo" label="审核单号" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.approveNo || '无' }}</template>
        </el-table-column>
        <el-table-column prop="resourceName" label="资源名称" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.resourceName || '无' }}</template>
        </el-table-column>
        <el-table-column prop="resourceOwner" label="资源持有方" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.resourceOwner || '无' }}</template>
        </el-table-column>
        <el-table-column prop="registerType" label="登记类型" width="100" show-overflow-tooltip>
          <template #default="{ row }">
            {{ registerTypeMap[row.registerType] || row.registerType || '无' }}
          </template>
        </el-table-column>
        <el-table-column prop="dataSource" label="数据来源" width="110" show-overflow-tooltip>
          <template #default="{ row }">
            {{ dataSourceMap[row.dataSource] || row.dataSource || '无' }}
          </template>
        </el-table-column>
        <el-table-column prop="industryName" label="行业分类" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ row.industryName || '无' }}</template>
        </el-table-column>
        <el-table-column prop="basicSupportApprovalStatus" label="审核状态" width="110" align="center" show-overflow-tooltip>
          <template #default="{ row }"><dict-tag :options="wf_business_status" :value="row.basicSupportApprovalStatus" /></template>
        </el-table-column>
        <el-table-column prop="currentNodeName" label="资源状态" min-width="180" align="center" show-overflow-tooltip>
          <template #default="{ row }"><dict-tag :options="current_approval_node_type" :value="row.currentNodeName" /></template>
        </el-table-column>
        <el-table-column prop="identityId" label="持有方标识码" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.identityId || '无' }}
          </template>
        </el-table-column>
        <el-table-column prop="personalInformation" label="是否涉及个人信息" width="160" align="center" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.personalInformation === 1 ? '是' : '否' }}
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="提交时间" width="170" align="center" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.createTime || '无' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right" align="center">
          <template #default="{ row }">
            <el-button v-if="row.canAudit" link type="primary" @click="handleAudit(row)">审核</el-button>
            <el-button v-else link type="primary" @click="handleView(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <pagination v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="handlePageChange" />
    </el-card>

    <BatchAuditDialog
      v-model="batchDialogVisible"
      :rows="batchSelectedRows"
      :columns="batchAuditColumns"
      :loading="batchSubmitting"
      row-key="approveNo"
      @confirm="handleBatchConfirm"
    />
  </div>
  <DataResourceAuditPage v-else-if="showType === 'detail' || showType === 'approve'" @back="showType = 'list'" />
</template>

<script lang="ts" setup name="DataResourceRegisterList">
import { reactive, ref, computed, onMounted, getCurrentInstance, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { useRoute, useRouter } from 'vue-router';
import DataResourceAuditPage from './DataResourceAuditPage.vue';
import { BatchAuditButton, BatchAuditDialog, useBatchAudit } from '@trustspace/components';
import type { BatchAuditColumn } from '@trustspace/components';
import { getDataResourceList, exportDataResourceList, batchAuditDataResource } from '@/api/dataTrade/dataResourcesReview';
import type { DataResourceBaseVo, DataResourceListQuery } from '@/api/dataTrade/dataResourcesReview';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';

const router = useRouter();
const route = useRoute();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 列表筛选用字典；行业分类走公共接口 */
const { data_resource_data_source, data_resource_register_type, wf_business_status, current_approval_node_type } = toRefs<any>(
  proxy?.useDict('data_resource_data_source', 'data_resource_register_type', 'wf_business_status', 'current_approval_node_type')
);

/** 公共行业分类扁平选项（value 为 code，查询时传 code） */
const industryOptions = ref<IndustryCategoryOption[]>([]);

/** 加载公共行业分类树并扁平化（选项 value = code） */
const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

/** 登记类型编码 → 中文映射 */
const registerTypeMap = computed(() => {
  const map: Record<string, string> = {};
  (data_resource_register_type.value || []).forEach((item: any) => {
    map[item.value] = item.label;
  });
  return map;
});

/** 数据来源编码 → 中文映射 */
const dataSourceMap = computed(() => {
  const map: Record<string, string> = {};
  (data_resource_data_source.value || []).forEach((item: any) => {
    map[item.value] = item.label;
  });
  return map;
});

const showType = ref<'list' | 'detail' | 'approve'>('list');

const personalInformationOptions = [
  { label: '是', value: 1 },
  { label: '否', value: 0 }
];

type ResourceQueryForm = DataResourceListQuery & { submitTimeRange: string[] };

// ==================== 查询参数 ====================
const initQueryParams = (): ResourceQueryForm => ({
  approveNo: '',
  resourceName: '',
  resourceOwner: '',
  industry: '',
  registerType: '',
  personalInformation: undefined,
  dataSource: '',
  basicSupportApprovalStatus: '',
  submitTimeRange: [],
  pageNum: 1,
  pageSize: 10
});
const queryParams = reactive<ResourceQueryForm>(initQueryParams());
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'approveNo', label: '审核单号', type: 'input', placeholder: '请输入审核单号' },
  { prop: 'resourceName', label: '资源名称', type: 'input', placeholder: '请输入资源名称' },
  { prop: 'resourceOwner', label: '资源持有方', type: 'input', placeholder: '请输入资源持有方' },
  {
    prop: 'industry',
    label: '行业分类',
    type: 'select',
    options: industryOptions.value,
    placeholder: '请选择行业分类',
    componentProps: { filterable: true }
  },
  { prop: 'registerType', label: '登记类型', type: 'select', options: data_resource_register_type.value, placeholder: '请选择登记类型' },
  {
    prop: 'personalInformation',
    label: '是否涉及个人信息',
    type: 'select',
    options: personalInformationOptions,
    placeholder: '请选择是否涉及个人信息'
  },
  { prop: 'dataSource', label: '数据来源', type: 'select', options: data_resource_data_source.value, placeholder: '请选择数据来源' },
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

const loading = ref(false);
const tableData = ref<DataResourceBaseVo[]>([]);
const total = ref(0);

onMounted(async () => {
  await loadIndustryOptions();
  getTableData();
});

// 监听审核详情返回时的刷新标记，兼容列表页被 keep-alive 复用的场景
watch(
  () => route.query.refresh,
  (newVal) => {
    if (newVal) {
      getTableData();
    }
  }
);

// 获取数据列表
const getTableData = async () => {
  loading.value = true;
  try {
    const { submitTimeRange, ...rest } = queryParams;
    const params: Record<string, any> = { ...rest };
    // 日期范围：起始补 00:00:00，结束补 23:59:59，覆盖整日
    if (submitTimeRange?.length === 2) {
      params.sumbitTimeStart = `${submitTimeRange[0]} 00:00:00`;
      params.sumbitTimeEnd = `${submitTimeRange[1]} 23:59:59`;
    }
    // 移除空值
    Object.keys(params).forEach((key) => {
      if (params[key] === '' || params[key] === undefined || params[key] === null) {
        delete params[key];
      }
    });

    const res: any = await getDataResourceList(params);
    tableData.value = res.rows || [];
    total.value = res.total || 0;
  } catch {
    // 错误由拦截器统一处理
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
  /** 批量提交：数据资源登记批量办理 */
  submitFn: ({ rows, result, opinion }) =>
    batchAuditDataResource({
      recordIds: rows.map((row) => row.recordId).filter((id) => id != null && id !== ''),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => getTableData()
});

/** 批量审核弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'approveNo', label: '审核单号', minWidth: 160 },
  { prop: 'resourceName', label: '资源名称', minWidth: 160 },
  { prop: 'resourceOwner', label: '资源持有方', minWidth: 160 },
  { prop: 'registerType', label: '登记类型', minWidth: 100, formatter: (row) => registerTypeMap.value[row.registerType] || '无' }
];

// 搜索
const handleSearch = () => {
  queryParams.pageNum = 1;
  getTableData();
};

// 重置查询参数
const handleReset = () => {
  Object.assign(queryParams, initQueryParams());
  getTableData();
};

// 分页切换：清空批量审核勾选后重新加载
const handlePageChange = () => {
  clearSelection();
  getTableData();
};

// 导出
const handleExport = async () => {
  try {
    const { submitTimeRange, ...rest } = queryParams;
    const params: Record<string, any> = { ...rest };
    if (submitTimeRange?.length === 2) {
      params.sumbitTimeStart = `${submitTimeRange[0]} 00:00:00`;
      params.sumbitTimeEnd = `${submitTimeRange[1]} 23:59:59`;
    }
    // 导出透传当前筛选，审核状态走 basicSupportApprovalStatus
    const res: any = await exportDataResourceList(params);
    // 创建下载链接
    const blob = new Blob([res], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `数据资源导出_${new Date().toISOString().slice(0, 10)}.xlsx`;
    link.click();
    window.URL.revokeObjectURL(url);
    ElMessage.success('导出成功');
  } catch {
    // 错误由拦截器统一处理
  }
};

// 查看详情
const handleView = (row: DataResourceBaseVo) => {
  router.push(`/dataResourceAuditPage/${row.resourceId}?mode=view&recordId=${row.recordId}`);
};

// 审核
const handleAudit = (row: DataResourceBaseVo) => {
  router.push(`/dataResourceAuditPage/${row.resourceId}?mode=approve&recordId=${row.recordId}`);
};
</script>

<style lang="scss" scoped>
.query-card,
.table-card {
  border: 0;
  border-radius: 8px;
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

.pagination-wrap {
  padding-top: 8px;
}

// 表格统一样式
::deep(.el-table__header th) {
  background-color: #fbfcfe;
  font-weight: 600;
  white-space: nowrap;
}
::deep(.el-table__row) {
  height: 42px;
}
::deep(.el-table__body-wrapper td) {
  white-space: nowrap;
}

/* 状态圆点基础通用样式 */
.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #1677ff;
  color: #fff;
  border: none;
  border-radius: 8px;
}

.export-btn svg {
  display: block;
  width: 16px;
  height: 16px;
  margin-right: 4px;
}
</style>
