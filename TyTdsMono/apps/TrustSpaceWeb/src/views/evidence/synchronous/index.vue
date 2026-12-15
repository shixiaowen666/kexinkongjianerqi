<!--
  标题：      index.vue
  功能：      存证同步与协同
  说明：      存证查询、同步状态展示及存证同步操作
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-03
  修改内容：      按设计稿完成列表查询、筛选、分页及存证同步操作
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      列表空单元格与空表格占位统一展示「无」
-->
<template>
  <div class="list-page synchronous-page">
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      actions-inline
      :actions-col-span="6"
      :actions-row="2"
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <!-- 表格列表区域：使用 PageDataTable 统一工具栏与分页 -->
    <PageDataTable
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="evSyncId"
      table-class="evidence-table"
      stripe
      toolbar-inside
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="changePage"
    >
      <template #toolbar>
        <el-button type="primary" class="export-btn" @click="handleSyncAll">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn" />
          </svg>
          一键同步
        </el-button>
      </template>
      <template #evSyncStatus="{ row }">
        <dict-tag :options="ev_sync_status" :value="row.evSyncStatus" />
      </template>
      <template #actions="{ row }">
        <el-button v-if="row.evSyncStatus !== '1'" type="primary" link @click="handleSync(row)">立即同步</el-button>
        <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
      </template>
    </PageDataTable>
  </div>
</template>

<script lang="ts" setup name="EvidenceSynchronous">
import { computed, getCurrentInstance, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { listEvDepositSync } from '@/api/evidence/synchronous';
import type { EvDepositSyncPageQuery, EvDepositSyncVo } from '@/api/evidence/synchronous/types';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 同步状态字典 ev_sync_status（0 待同步 / 1 已同步 / 2 同步失败）
const { ev_sync_status } = toRefs<any>(proxy?.useDict('ev_sync_status'));

// 查询表单模型，同时承载分页参数；字段名需与 queryFields 保持一致。
interface SynchronousQuery {
  evCertType: string;
  relatedObject: string;
  evSyncStatus: string;
  /** 同步时间范围：开始时间、结束时间。 */
  syncTime: string[];
  pageNum: number;
  pageSize: number;
}

// 查询字段配置；前三项放在第一行，同步时间放在第二行。
const evCertTypeOptions = [
  { label: '全部', value: '' },
  { label: '登记存证', value: '登记存证' },
  { label: '审核存证', value: '审核存证' },
  { label: '公示存证', value: '公示存证' },
  { label: '合同存证', value: '合同存证' },
  { label: '交付存证', value: '交付存证' }
];

/** 同步状态查询选项：字典 + 「全部」伪选项 */
const evSyncStatusOptions = computed(() => [{ label: '全部', value: '' }, ...(ev_sync_status.value || [])]);

/** 单元格空值统一展示为「无」；0 属于有效数值，不能当作空值处理（PageDataTable 列格式化函数入参为单元格值）。 */
const emptyTextFormatter = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return '无';
  }
  return String(value);
};

// 表格列配置（PageDataTable）：同步状态列与操作列沿用原有单元格逻辑与样式
const tableColumns = computed<PageTableColumn[]>(() => [
  { type: 'index', label: '序号', width: 60, fixed: 'left' },
  { prop: 'businessId', label: '业务主ID', width: 189, showOverflowTooltip: true, formatter: (value) => emptyTextFormatter(value) },
  { prop: 'certNo', label: '存证编号', width: 180, showOverflowTooltip: true, formatter: (value) => emptyTextFormatter(value) },
  { prop: 'relatedObject', label: '关联对象', width: 190, showOverflowTooltip: true, formatter: (value) => emptyTextFormatter(value) },
  { prop: 'evObjectType', label: '对象类型', width: 90, align: 'center', formatter: (value) => emptyTextFormatter(value) },
  { prop: 'evSourceModule', label: '来源模块', width: 90, showOverflowTooltip: true, formatter: (value) => emptyTextFormatter(value) },
  { prop: 'evCertType', label: '存证类型', width: 90, align: 'center', formatter: (value) => emptyTextFormatter(value) },
  { prop: 'chainHash', label: '存证地址哈希值', minWidth: 250, showOverflowTooltip: true, formatter: (value) => emptyTextFormatter(value) },
  { prop: 'syncTime', label: '同步时间', width: 210, formatter: (value) => emptyTextFormatter(value) },
  { prop: 'evSyncStatus', label: '同步状态', width: 90, align: 'center', slot: 'evSyncStatus' },
  { label: '操作', width: 180, fixed: 'right', align: 'center', slot: 'actions' }
]);

// 查询字段配置使用接口原字段名，同步时间按开始、结束范围查询。
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'evCertType', label: '存证类型', type: 'select', options: evCertTypeOptions, placeholder: '请选择存证类型', row: 1, span: 6 },
  { prop: 'relatedObject', label: '关联对象', type: 'input', placeholder: '请输入关联对象', row: 1, span: 6 },
  { prop: 'evSyncStatus', label: '同步状态', type: 'select', options: evSyncStatusOptions.value, placeholder: '请选择同步状态', row: 1, span: 6 },
  {
    prop: 'syncTime',
    label: '同步时间',
    type: 'daterange',
    row: 2,
    span: 6,
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

// 查询表单实例，用于重置组件内部字段状态。
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
// 详情页路由实例，用于从列表跳转到同步详情。
const router = useRouter();
// 页面接口请求加载状态。
const loading = ref(false);
// 接口返回的列表数据，字段保持服务端原命名。
const tableList = ref<EvDepositSyncVo[]>([]);
// 接口返回的总记录数。
const total = ref(0);
// 当前查询条件和分页参数，字段保持接口原命名。
const queryParams = reactive<SynchronousQuery>({
  evCertType: '',
  relatedObject: '',
  evSyncStatus: '',
  syncTime: [],
  pageNum: 1,
  pageSize: 10
});

// 构造列表接口参数，同步时间范围拆分为开始、结束时间。
const buildListQuery = (): EvDepositSyncPageQuery => {
  const [beginSyncTime, endSyncTime] = queryParams.syncTime;
  return {
    evCertType: queryParams.evCertType || undefined,
    relatedObject: queryParams.relatedObject || undefined,
    evSyncStatus: queryParams.evSyncStatus || undefined,
    beginSyncTime: beginSyncTime || undefined,
    endSyncTime: endSyncTime || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

// 加载服务端分页数据，失败时清空列表避免保留旧数据。
const loadListData = async () => {
  loading.value = true;
  try {
    const res = await listEvDepositSync(buildListQuery());
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (error) {
    console.error('存证同步协同记录列表加载失败：', error);
    tableList.value = [];
    total.value = 0;
    ElMessage.error('数据加载失败');
  } finally {
    loading.value = false;
  }
};

// 执行查询时回到第一页，避免当前页超出筛选结果范围。
const handleQuery = async () => {
  queryParams.pageNum = 1;
  await loadListData();
};

// 清空查询条件并恢复默认分页设置。
const resetQuery = async () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, {
    evCertType: '',
    relatedObject: '',
    evSyncStatus: '',
    syncTime: [],
    pageNum: 1,
    pageSize: 10
  });
  await loadListData();
};

// 接收分页组件事件，同步页码和每页条数。
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  loadListData();
};

// 接口文档未提供执行同步端点，暂不修改服务端记录。
const handleSync = (_row: EvDepositSyncVo) => {
  ElMessage.warning('未提供同步执行接口');
};

// 接口文档未提供批量同步端点，暂不修改服务端记录。
const handleSyncAll = () => {
  ElMessage.warning('未提供批量同步接口');
};

// 携带服务端主键跳转详情页。
const handleDetail = (row: EvDepositSyncVo) => {
  if (row.evSyncId === undefined) {
    ElMessage.error('存证同步主键不能为空');
    return;
  }
  router.push({ path: '/evidenceSynchronousDetail', query: { id: String(row.evSyncId) } });
};

loadListData();
</script>

<style lang="scss" scoped>
.synchronous-page {
  position: relative;
}

.export-btn,
.query-action-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border-radius: 4px;
  background: #1677ff;
  border-color: #1677ff;
  padding: 10px 28px;
  font-size: 16px;
}

.export-btn svg {
  display: block;
  width: 16px;
  height: 16px;
  margin-right: 4px;
}

.query-action-button + .query-action-button {
  margin-left: 16px;
}

:deep(.query-card .query-form .el-form-item:not(.page-actions) .el-form-item__content) {
  flex: 1 1 auto;
  min-width: 0;
}

:deep(.query-card .query-form .query-item-width),
:deep(.query-card .query-form .query-item-width.el-input),
:deep(.query-card .query-form .query-item-width.el-select) {
  width: min(220px, 100%) !important;
  max-width: 100%;
}

:deep(.query-card .query-form .el-date-editor.query-date-picker) {
  width: 220px !important;
  max-width: 220px;
  flex-shrink: 0;
  --el-date-editor-width: 220px;
  --el-date-editor-daterange-width: 220px;
}

:deep(.evidence-table) {
  border: 2px solid #3d7eff;
}

:deep(.evidence-table .el-table__header th) {
  height: 48px;
  color: #333;
  font-weight: 500;
  background: #fafafa;
}

:deep(.evidence-table .el-table__row td) {
  height: 56px;
}

:deep(.evidence-table .el-table__body-wrapper),
:deep(.evidence-table .el-scrollbar__wrap) {
  overflow: auto;
}
</style>

<!--
  状态标签由全局组件 dict-tag 渲染（样式来自全局 status-pill/字典 cssClass）。
-->
<style lang="scss">
/* 预留：页面级全局样式（如后续需要覆盖 dict-tag 展示时使用） */
</style>
