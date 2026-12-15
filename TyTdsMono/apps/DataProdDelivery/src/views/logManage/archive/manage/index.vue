<!--
  标题：         logManage/archive/manage/index.vue
  功能：         归档管理
  说明：         基础支撑平台-日志管理-清理归档-归档管理；联调 /logArchiveRecord
  当前版本：     1.7
  创建信息：     Created by  郭旭东 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-03：筛选/概览/列表/新建/详情/恢复
    -  2026-08-13：概览卡片按原型接入切片图标；状态改为圆点样式
    -  2026-08-13：概览区按原型改为整块白底三等分+竖分隔线
    -  2026-08-14：联调 /basic-support/logArchiveRecord
    -  2026-08-14：任务范围/归档目标改用 clean_log_type、archive_target 字典
    -  2026-08-15：重新归档改为打开同款表单，PUT 更新并校验执行时间
    -  2026-08-17：查询区改用 PageQueryForm
    -  2026-08-18：归档时间改为 params.beginRealExecuteTime / endRealExecuteTime
    -  2026-08-20：列表操作列增加下载（对象存储走 ossIdFileUrl，本地存储走 download 接口）
    -  2026-08-21：下载分流改为 archive_target（oss/disk）优先，ossId 兜底
    -  2026-09-09：列表状态色对齐全局状态颜色规范
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="72px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <div v-if="visibleSummaryCards.length" class="summary-panel">
      <div v-for="item in visibleSummaryCards" :key="item.key" class="summary-card">
        <div class="summary-card__info">
          <div class="summary-card__value">{{ overviewDisplay[item.key] }}</div>
          <div class="summary-card__label">{{ item.label }}</div>
        </div>
        <div class="summary-card__icon-wrap">
          <img :src="item.icon" class="summary-card__icon" :alt="item.label" />
        </div>
      </div>
    </div>

    <el-card class="table-card" shadow="never" v-loading="loading">
      <div class="table-actions">
        <el-button class="export-btn" type="primary" icon="Plus" @click="handleAdd">新增归档任务</el-button>
      </div>
      <el-table :data="tableList" row-key="archiveId">
        <el-table-column label="任务名称" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="task-name" @click="handleOpenDetail(row)">{{ row.archiveName || '无' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="任务范围" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ getArchiveScopeText(row.archiveScope, clean_log_type) }}</template>
        </el-table-column>
        <el-table-column label="总容量" width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ formatArchiveSize(row.totalSize, 'GB') }}</template>
        </el-table-column>
        <el-table-column label="归档目标" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ getArchiveTargetText(row.archiveTarget, archive_target) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag :options="log_archive_status" :value="normalizeArchiveStatus(row.archiveStatus)" />
          </template>
        </el-table-column>
        <el-table-column label="归档时间" width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row.realExecuteTime || row.planExecuteTime || '无' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleOpenDetail(row)">详情</el-button>
            <el-button v-if="isArchiveDownloadable(row.archiveStatus)" link type="primary" @click="handleDownload(row)">下载</el-button>
            <!-- <el-button v-if="!isArchiveRunning(row.archiveStatus)" link type="primary" @click="handleOpenRestore(row)">恢复</el-button> -->
            <el-button v-if="isArchiveFailed(row.archiveStatus)" link type="primary" @click="handleRetry(row)">重新归档</el-button>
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

    <ArchiveTaskFormDialog
      ref="formDialogRef"
      :visible="formDialog.visible"
      :title="formDialog.title"
      :submitting="submitting"
      v-model:form="form"
      @cancel="handleCancel"
      @submit="handleSubmit"
    />

    <ArchiveTaskDetailDialog :visible="detailDialog.visible" :detail="detailDialog.data" :loading="detailDialog.loading" @close="handleCloseDetail" />

    <ArchiveRestoreDialog
      :visible="restoreDialog.visible"
      :detail="restoreDialog.data"
      :submitting="restoring"
      @close="handleCloseRestore"
      @submit="handleRestoreSubmit"
    />
  </div>
</template>

<script setup lang="ts" name="LogArchiveManage">
import { computed, getCurrentInstance, nextTick, onMounted, reactive, ref, toRefs } from 'vue';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import {
  addArchiveTask,
  getArchiveDownloadUrl,
  getArchiveStatistics,
  getArchiveTask,
  listArchiveTask,
  restoreArchiveTask,
  updateArchiveTask,
  type ArchiveTaskForm,
  type ArchiveTaskVo,
  type LogArchiveStatisticsVo
} from '@/api/logManage/archive/manage';
import iconArchived from '@/assets/images/archiveManage/archiveManageArchived.png';
import iconTasks from '@/assets/images/archiveManage/archiveManageTasks.png';
import iconSuccess from '@/assets/images/archiveManage/archiveManageSuccess.png';
import ArchiveRestoreDialog from './components/archiveRestoreDialog.vue';
import ArchiveTaskDetailDialog from './components/archiveTaskDetailDialog.vue';
import ArchiveTaskFormDialog from './components/archiveTaskFormDialog.vue';
import {
  ARCHIVE_DIALOG_TITLES,
  ARCHIVE_TARGET_DICT,
  CLEAN_LOG_TYPE_DICT,
  formatArchiveSize,
  getArchiveScopeText,
  getArchiveTargetText,
  isArchiveDownloadable,
  isArchiveFailed,
  isOssArchiveTarget,
  normalizeArchiveStatus
} from './constants';

/** 归档任务状态字典（log_archive_status，与后端 LogArchiveStatusEnum 码值一致） */
const ARCHIVE_STATUS_DICT = 'log_archive_status';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { clean_log_type, archive_target, log_archive_status } = toRefs<any>(
  proxy?.useDict(CLEAN_LOG_TYPE_DICT, ARCHIVE_TARGET_DICT, ARCHIVE_STATUS_DICT)
);

const defaultTimeRange: [Date, Date] = [new Date(2000, 0, 1, 0, 0, 0), new Date(2000, 0, 1, 23, 59, 59)];

/** 概览卡片元数据：apiKey 为统计接口字段 */
const SUMMARY_CARD_META = [
  { apiKey: 'totalDataSize', key: 'archivedSizeText', label: '已归档日志', icon: iconArchived },
  { apiKey: 'totalTasks', key: 'taskCount', label: '归档任务', icon: iconTasks },
  { apiKey: 'successRate', key: 'successRateText', label: '归档成功率', icon: iconSuccess }
] as const;

const formDialogRef = ref<InstanceType<typeof ArchiveTaskFormDialog>>();
const loading = ref(false);
const submitting = ref(false);
const restoring = ref(false);
const total = ref(0);
const tableList = ref<ArchiveTaskVo[]>([]);
const statisticsRaw = ref<LogArchiveStatisticsVo | undefined>();

const overviewDisplay = reactive<Record<string, string>>({
  archivedSizeText: '无',
  taskCount: '无',
  successRateText: '无'
});

const hasOwnField = (data: object | undefined, key: string) => !!data && Object.prototype.hasOwnProperty.call(data, key);

/** 仅展示接口返回了对应字段的概览卡 */
const visibleSummaryCards = computed(() =>
  SUMMARY_CARD_META.filter((item) => hasOwnField(statisticsRaw.value, item.apiKey)).map((item) => ({
    key: item.key,
    label: item.label,
    icon: item.icon
  }))
);

const queryParams = reactive({
  archiveScope: '',
  archiveName: '',
  dateRange: [] as string[],
  pageNum: 1,
  pageSize: 10
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'archiveScope', label: '任务范围', type: 'select', placeholder: '请选择任务范围', options: clean_log_type.value },
  { prop: 'archiveName', label: '任务名称', type: 'input', placeholder: '请输入任务名称' },
  {
    prop: 'dateRange',
    label: '归档时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间',
    componentProps: { defaultTime: defaultTimeRange }
  }
]);

const formDialog = reactive<{
  visible: boolean;
  title: (typeof ARCHIVE_DIALOG_TITLES)[keyof typeof ARCHIVE_DIALOG_TITLES];
}>({
  visible: false,
  title: ARCHIVE_DIALOG_TITLES.create
});

const detailDialog = reactive<{ visible: boolean; loading: boolean; data: ArchiveTaskVo | null }>({
  visible: false,
  loading: false,
  data: null
});

const restoreDialog = reactive<{ visible: boolean; data: ArchiveTaskVo | null }>({
  visible: false,
  data: null
});

const createEmptyForm = (): ArchiveTaskForm => ({
  archiveId: undefined,
  archiveName: '',
  archiveScope: '',
  timeRange: [],
  archiveTarget: '',
  planExecuteTime: '',
  retainDay: 365,
  compressType: 'gzip'
});

/** 接口日期时间截取为 YYYY-MM-DD，供日期范围选择器回填 */
const toDatePart = (value?: string) => (value ? value.slice(0, 10) : '');

const form = ref<ArchiveTaskForm>(createEmptyForm());

const unwrapData = <T,>(res: unknown): T | undefined => {
  const raw = res as { data?: T } & T;
  return (raw?.data ?? raw) as T | undefined;
};

/** 归档时间映射为实际执行时间区间 */
const buildListQuery = () =>
  proxy?.addDateRange(
    {
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize,
      archiveScope: queryParams.archiveScope || undefined,
      archiveName: queryParams.archiveName.trim() || undefined
    },
    queryParams.dateRange,
    'RealExecuteTime'
  );

/** 加载概览统计 */
const loadOverview = async () => {
  try {
    const res = await getArchiveStatistics();
    const data = unwrapData<LogArchiveStatisticsVo>(res);
    statisticsRaw.value = data;
    overviewDisplay.archivedSizeText = hasOwnField(data, 'totalDataSize') ? formatArchiveSize(data?.totalDataSize, 'GB') : '无';
    overviewDisplay.taskCount = hasOwnField(data, 'totalTasks') ? String(data?.totalTasks ?? 0) : '无';
    overviewDisplay.successRateText = hasOwnField(data, 'successRate') ? `${Number(data?.successRate) || 0}%` : '无';
  } catch {
    statisticsRaw.value = undefined;
  }
};

/** 查询列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = (await listArchiveTask(buildListQuery())) as unknown as {
      data?: { rows?: ArchiveTaskVo[]; total?: number };
      rows?: ArchiveTaskVo[];
      total?: number;
    };
    const page = res?.data ?? res;
    tableList.value = page?.rows ?? [];
    total.value = page?.total ?? 0;
  } finally {
    loading.value = false;
  }
};

const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  getList();
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  getList();
};

const handleReset = () => {
  queryParams.archiveScope = '';
  queryParams.archiveName = '';
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
  queryParams.dateRange = [];
  getList();
};

const handleAdd = async () => {
  form.value = createEmptyForm();
  formDialog.title = ARCHIVE_DIALOG_TITLES.create;
  formDialog.visible = true;
  await nextTick();
  formDialogRef.value?.clearFormValidate();
};

const handleCancel = async () => {
  formDialog.visible = false;
  form.value = createEmptyForm();
  await nextTick();
  formDialogRef.value?.clearFormValidate();
};

const buildSubmitPayload = () => {
  const begin = form.value.timeRange?.[0] || '';
  const end = form.value.timeRange?.[1] || '';
  return {
    archiveId: form.value.archiveId,
    archiveName: form.value.archiveName.trim(),
    archiveScope: form.value.archiveScope,
    dataStartTime: begin.length > 10 ? begin : `${begin} 00:00:00`,
    dataEndTime: end.length > 10 ? end : `${end} 23:59:59`,
    planExecuteTime: form.value.planExecuteTime,
    archiveTarget: form.value.archiveTarget || undefined,
    compressType: form.value.compressType || undefined,
    retainDay: Number(form.value.retainDay ?? 365)
  };
};

const handleSubmit = async () => {
  const isValid = await formDialogRef.value?.validateForm();
  if (!isValid) return;
  submitting.value = true;
  try {
    const payload = buildSubmitPayload();
    const isRetry = form.value.archiveId != null && form.value.archiveId !== '';
    if (isRetry) {
      await updateArchiveTask(payload);
      proxy?.$modal.msgSuccess('已重新发起归档');
    } else {
      await addArchiveTask(payload);
      proxy?.$modal.msgSuccess(`已创建归档任务：${form.value.archiveName}`);
    }
    await handleCancel();
    await Promise.all([getList(), loadOverview()]);
  } finally {
    submitting.value = false;
  }
};

const handleOpenDetail = async (row: ArchiveTaskVo) => {
  detailDialog.data = { ...row };
  detailDialog.visible = true;
  detailDialog.loading = true;
  try {
    if (row.archiveId == null || row.archiveId === '') {
      return;
    }
    const res = await getArchiveTask(row.archiveId);
    detailDialog.data = unwrapData<ArchiveTaskVo>(res) ?? { ...row };
  } catch {
    detailDialog.data = { ...row };
  } finally {
    detailDialog.loading = false;
  }
};

const handleCloseDetail = () => {
  detailDialog.visible = false;
  detailDialog.data = null;
};

const handleOpenRestore = (row: ArchiveTaskVo) => {
  restoreDialog.visible = true;
  restoreDialog.data = { ...row };
};

const handleCloseRestore = () => {
  restoreDialog.visible = false;
  restoreDialog.data = null;
};

const handleRestoreSubmit = async () => {
  const archiveId = restoreDialog.data?.archiveId;
  if (archiveId == null || archiveId === '') return;
  restoring.value = true;
  try {
    await restoreArchiveTask(archiveId);
    proxy?.$modal.msgSuccess(`已发起恢复：${restoreDialog.data?.archiveName || ''}`);
    handleCloseRestore();
    await Promise.all([getList(), loadOverview()]);
  } finally {
    restoring.value = false;
  }
};

/**
 * 下载归档文件（按归档目标）：
 * - 对象存储（archiveTarget=oss，或有 ossId 兜底）：用 ossIdFileUrl 直链
 * - 本地存储（disk）：GET /logArchiveRecord/download/{archiveId}
 */
const resolveArchiveFileName = (row: ArchiveTaskVo) => {
  const fromOss = String(row.ossIdFileName || row.ossIdList?.[0]?.fileName || '').trim();
  if (fromOss) return fromOss;

  const base = (row.archiveName || '归档文件').trim() || '归档文件';
  const type = String(row.compressType || '').toLowerCase();
  if (type === 'gzip') return `${base}.gz`;
  if (type === 'none') return base;
  return `${base}.zip`;
};

/** 字典优先判断对象存储；目标缺失时用 ossId 兜底 */
const isOssArchive = (row: ArchiveTaskVo) => {
  if (isOssArchiveTarget(row.archiveTarget, archive_target.value || [])) return true;
  return row.ossId != null && row.ossId !== '';
};

const resolveOssDownloadUrl = (row: ArchiveTaskVo) => {
  const fromRoot = String(row.ossIdFileUrl || '').trim();
  if (fromRoot) return fromRoot;
  const fromList = String(row.ossIdList?.[0]?.fileUrl || '').trim();
  return fromList;
};

const handleDownloadByUrl = (fileUrl: string, fileName: string) => {
  const link = document.createElement('a');
  link.href = fileUrl;
  link.download = fileName;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const handleDownload = (row: ArchiveTaskVo) => {
  if (row.archiveId == null || row.archiveId === '') {
    proxy?.$modal.msgWarning('缺少归档 ID，无法下载');
    return;
  }

  const fileName = resolveArchiveFileName(row);

  // 对象存储：用翻译出的预签名 URL 下载
  if (isOssArchive(row)) {
    const fileUrl = resolveOssDownloadUrl(row);
    if (!fileUrl) {
      proxy?.$modal.msgWarning('暂无可用的下载地址');
      return;
    }
    handleDownloadByUrl(fileUrl, fileName);
    return;
  }

  // 本地存储：走归档下载接口
  proxy?.$download.zip(getArchiveDownloadUrl(row.archiveId), fileName);
};

/**
 * 重新归档：打开与新建同款表单，修改后走 PUT /logArchiveRecord（多传 archiveId）
 * 执行时间须重新选择且大于当前时间
 */
const handleRetry = async (row: ArchiveTaskVo) => {
  if (row.archiveId == null || row.archiveId === '') return;
  const start = toDatePart(row.dataStartTime);
  const end = toDatePart(row.dataEndTime);
  form.value = {
    archiveId: row.archiveId,
    archiveName: row.archiveName || '',
    archiveScope: row.archiveScope || '',
    timeRange: start && end ? [start, end] : [],
    archiveTarget: row.archiveTarget || '',
    planExecuteTime: '',
    retainDay: Number(row.retainDay ?? 365),
    compressType: row.compressType || 'gzip'
  };
  formDialog.title = ARCHIVE_DIALOG_TITLES.retry;
  formDialog.visible = true;
  await nextTick();
  formDialogRef.value?.clearFormValidate();
};

onMounted(async () => {
  await Promise.all([getList(), loadOverview()]);
});
</script>

<style scoped lang="scss">
.table-actions {
  margin-bottom: 16px;
}

.summary-panel {
  flex-shrink: 0;
  display: flex;
  align-items: stretch;
  box-sizing: border-box;
  height: 192px;
  margin-bottom: 16px;
  background: #ffffff;
  border-radius: 8px;
}

.summary-card {
  display: flex;
  flex: 1 1 0;
  gap: 32px;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-width: 0;
  padding: 0 24px;

  &:not(:last-child) {
    position: relative;

    &::after {
      content: '';
      position: absolute;
      top: 50%;
      right: 0;
      width: 1px;
      height: 80px;
      background: #eef0f5;
      transform: translateY(-50%);
    }
  }

  &__info {
    flex-shrink: 0;
    min-width: 0;
    text-align: left;
  }

  &__value {
    overflow: hidden;
    max-width: 220px;
    color: #262626;
    font-size: 32px;
    font-weight: 600;
    line-height: 40px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__label {
    margin-top: 8px;
    color: #8c8c8c;
    font-size: 14px;
    line-height: 22px;
  }

  &__icon-wrap {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 80px;
    height: 80px;
  }

  &__icon {
    display: block;
    width: 80px;
    height: 80px;
    object-fit: contain;
  }
}

.task-name {
  color: var(--el-color-primary);
  cursor: pointer;
}

.export-btn {
  height: 32px !important;
  min-height: 32px !important;
}
</style>
