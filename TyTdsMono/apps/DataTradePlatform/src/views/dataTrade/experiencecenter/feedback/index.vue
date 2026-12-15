<!--
  标题：      index.vue
  功能：      体验产品反馈管理
  说明：      交易后台体验产品反馈列表，包含多条件筛选、服务端分页、详情查看和删除操作
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-21
  修改记录：
  修改人：        anran
  - 2026-08-21：接入体验产品反馈真实接口，删除本地 mock 数据并补充详情、删除操作
-->
<template>
  <div class="list-page feedback-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="95px"
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <PageDataTable
      :data="feedbacks"
      :columns="tableColumns"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      :loading="loading"
      table-class="feedback-table"
      @pagination="getList"
    >
      <template #column-score="{ row }">
        <div class="score-cell">
          <el-rate :model-value="Number(row.grade ?? 0)" :max="5" disabled :colors="['#fd7031', '#fd7031', '#fd7031']" />
          <span>{{ row.grade == null ? '无' : `${row.grade}分` }}</span>
        </div>
      </template>
      <template #actions="{ row }">
        <el-button link type="primary" @click="handleDetail(row)">详情</el-button>
        <el-button link type="primary" @click="handleDelete(row)">删除</el-button>
      </template>
    </PageDataTable>

    <FeedbackDetailDialog ref="detailDialog" />
  </div>
</template>

<script lang="ts" setup name="ExperienceFeedback">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { deleteDataTradeFeedback, listDataTradeFeedback, type FeedbackListQuery, type FeedbackVo } from '@/api/dataTrade/feedback';
import FeedbackDetailDialog from './components/FeedbackDetailDialog.vue';

/** 当前页反馈数据，直接使用接口返回字段。 */
const feedbacks = ref<FeedbackVo[]>([]);
/** 服务端返回的反馈总数。 */
const total = ref(0);
/** 列表请求加载状态。 */
const loading = ref(false);
/** 反馈详情弹窗实例。 */
const detailDialog = ref<InstanceType<typeof FeedbackDetailDialog>>();
/** 查询区绑定参数，时间范围仅用于组装接口的起止时间参数。 */
const queryParams = reactive<FeedbackListQuery & { commentTimeRange: string[] }>({
  productName: '',
  dataProvider: '',
  grade: undefined,
  commentTimeRange: [],
  productType: '',
  pageNum: 1,
  pageSize: 10
});

/** 查询表单配置。 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '体验产品名称', type: 'input', placeholder: '请输入体验产品名称' },
  { prop: 'dataProvider', label: '数据名称', type: 'input', placeholder: '请输入数据名称' },
  {
    prop: 'grade',
    label: '评分',
    type: 'select',
    options: [
      { label: '1分', value: 1 },
      { label: '2分', value: 2 },
      { label: '3分', value: 3 },
      { label: '4分', value: 4 },
      { label: '5分', value: 5 }
    ],
    placeholder: '请选择评分'
  },
  {
    prop: 'commentTimeRange',
    label: '评价时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 反馈列表表格列配置。 */
const tableColumns: PageTableColumn[] = [
  { type: 'index', label: '序号', width: 60, align: 'center' },
  { prop: 'content', label: '反馈内容', minWidth: 80, showOverflowTooltip: true },
  { prop: 'productName', label: '体验产品名称', minWidth: 110, showOverflowTooltip: true },
  { prop: 'dataProvider', label: '数据名称', minWidth: 140, showOverflowTooltip: true },
  { prop: 'grade', label: '评分', minWidth: 120, slot: 'column-score' },
  { prop: 'user', label: '评价用户', minWidth: 110, showOverflowTooltip: true },
  { prop: 'commentTime', label: '评价时间', minWidth: 120, showOverflowTooltip: true },
  { label: '操作', minWidth: 120, fixed: 'right', align: 'center', slot: 'actions' }
];

/** 请求服务端反馈分页列表。 */
const getList = async () => {
  loading.value = true;
  try {
    const { commentTimeRange, ...params } = queryParams;
    const response = await listDataTradeFeedback({
      ...params,
      startDate: commentTimeRange[0] || undefined,
      endDate: commentTimeRange[1] || undefined
    });
    feedbacks.value = response.rows ?? [];
    total.value = response.total ?? 0;
  } finally {
    loading.value = false;
  }
};

/** 重置页码后按查询条件加载反馈。 */
const handleSearch = async () => {
  queryParams.pageNum = 1;
  await getList();
};
/** 清空查询条件并恢复默认分页。 */
const handleReset = async () => {
  Object.assign(queryParams, {
    productName: '',
    dataProvider: '',
    grade: undefined,
    commentTimeRange: [],
    productType: '',
    pageNum: 1,
    pageSize: 10
  });
  await getList();
};

/** 按评论 ID 打开并加载反馈详情。 */
const handleDetail = async (row: FeedbackVo) => {
  if (row.id == null) return;
  await detailDialog.value?.open(row.id);
};

/** 确认后删除反馈并刷新当前页。 */
const handleDelete = async (row: FeedbackVo) => {
  if (row.id == null) return;
  try {
    await ElMessageBox.confirm(`确定删除评价用户“${row.user ?? ''}”的反馈吗？`, '提示', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    });
  } catch {
    return;
  }
  await deleteDataTradeFeedback(row.id);
  ElMessage.success('删除成功');
  if (feedbacks.value.length === 1 && queryParams.pageNum > 1) queryParams.pageNum -= 1;
  await getList();
};

onMounted(getList);
</script>

<style lang="scss" scoped>
.feedback-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  padding: 12px;
  overflow: hidden;
  color: #30343b;
}
.feedback-table {
  color: #334155;
  font-size: 14px;
}
.feedback-table :deep(.el-table__header-wrapper th) {
  height: 44px;
  color: #111827;
  font-weight: 600;
  background: #fbfcfe;
  white-space: nowrap;
}
.feedback-table :deep(.el-table__row) {
  height: 44px;
}
.feedback-table :deep(.el-table__body-wrapper td) {
  white-space: nowrap;
}
.score-cell {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.score-cell :deep(.el-rate) {
  --el-rate-icon-size: 16px;
}
.score-cell :deep(.el-rate__icon) {
  margin-right: 2px;
}
.score-cell span {
  color: #4e5969;
}
@media (max-width: 1050px) {
  .feedback-page {
    height: auto;
    min-height: 100%;
    overflow: auto;
  }
}
@media (max-width: 640px) {
  .feedback-page {
    padding: 8px;
  }
}
</style>
