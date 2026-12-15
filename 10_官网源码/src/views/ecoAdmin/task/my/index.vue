<!--
  标题：      ecoAdmin/task/my/index.vue
  功能：      伙伴侧「我的任务」（/eco-admin/task/my，角色 15 卖方 / 16 服务商）
  说明：      列出当前账号为受理人的任务；支持受理（ts:task:accept）、上传交付物并提交验收（ts:task:upload / ts:task:submit，版本累加）、
              转交给同伙伴其他账号或其他 ACTIVE 伙伴、查看详情 / 交付物版本 / 日志。接口 /trustspace/task/my 与动作接口。
  当前版本：   2.0
  创建信息：   AI研发(W3) 2026-12-12
-->
<template>
  <div class="list-page p-4">
    <div class="page-head">
      <div>
        <div class="page-head__title">我的任务</div>
        <div class="page-head__desc">平台运营分派给您的任务：请在截止时间前受理并上传交付物；被驳回的交付物可重新上传新版本。</div>
      </div>
    </div>

    <el-card shadow="never" class="query-card mb-4">
      <el-form :model="query" inline label-width="70px" @submit.prevent="search">
        <el-form-item label="关键字"><el-input v-model="query.keyword" placeholder="任务编号 / 标题" clearable style="width: 200px" @keyup.enter="search" /></el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="statusFilter" @change="search">
            <el-radio-button value="">全部</el-radio-button>
            <el-radio-button v-for="d in ts_task_status" :key="d.value" :value="d.value">{{ d.label }}</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" :loading="loading" @click="search">查询</el-button>
          <el-button icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <el-table v-loading="loading" :data="rows" border :row-class-name="rowClass">
        <el-table-column prop="taskNo" label="任务编号" width="170" fixed="left" />
        <el-table-column prop="title" label="任务标题" min-width="220">
          <template #default="{ row }">
            <b class="link" @click="openDetail(row)">{{ row.title }}</b>
            <el-tag v-if="row.overdue" type="danger" size="small" effect="dark" class="ml-1">逾期</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="taskType" label="类型" width="100"><template #default="{ row }">{{ dictLabel(ts_task_type, row.taskType) }}</template></el-table-column>
        <el-table-column prop="priority" label="优先级" width="90">
          <template #default="{ row }"><el-tag :type="priorityTag(row.priority)" size="small" effect="plain">{{ dictLabel(ts_priority, row.priority) }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="assignerName" label="分派人" width="90" />
        <el-table-column prop="deadline" label="截止时间" width="150">
          <template #default="{ row }">
            <span :class="{ 'text-danger': row.overdue }">{{ parseTime(row.deadline, '{y}-{m}-{d} {h}:{i}') || '-' }}</span>
            <div v-if="row.daysLeft != null && !row.overdue && row.taskStatus !== 'DONE'" class="muted">剩 {{ row.daysLeft }} 天</div>
          </template>
        </el-table-column>
        <el-table-column label="我的状态" width="100">
          <template #default="{ row }"><span :class="pillClass(row.myReceiver?.status)">{{ receiverStatusLabel(row.myReceiver?.status) }}</span></template>
        </el-table-column>
        <el-table-column prop="deliverableCount" label="交付物" width="70" align="center" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="openDetail(row)">详情</el-button>
            <el-button v-if="has(row, 'accept')" v-hasPermi="['ts:task:accept']" type="success" link @click="doAccept(row)">受理</el-button>
            <el-button v-if="has(row, 'deliver')" v-hasPermi="['ts:task:upload', 'ts:task:submit']" type="primary" link @click="openDeliver(row)">交付</el-button>
            <el-button v-if="has(row, 'transfer')" v-hasPermi="['ts:task:accept']" type="warning" link @click="openTransfer(row)">转交</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </el-card>

    <!-- 详情 -->
    <el-drawer v-model="detail.visible" :title="detail.data?.title || '任务详情'" size="780px" destroy-on-close>
      <template v-if="detail.data">
        <el-descriptions :column="2" border size="small" class="mb-3">
          <el-descriptions-item label="任务编号">{{ detail.data.taskNo }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ dictLabel(ts_task_type, detail.data.taskType) }}</el-descriptions-item>
          <el-descriptions-item label="优先级"><el-tag :type="priorityTag(detail.data.priority)" size="small" effect="plain">{{ dictLabel(ts_priority, detail.data.priority) }}</el-tag></el-descriptions-item>
          <el-descriptions-item label="截止时间"><span :class="{ 'text-danger': detail.data.overdue }">{{ parseTime(detail.data.deadline) || '-' }}</span></el-descriptions-item>
          <el-descriptions-item label="分派人">{{ detail.data.assignerName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="我的状态"><span :class="pillClass(detail.data.myReceiver?.status)">{{ receiverStatusLabel(detail.data.myReceiver?.status) }}</span></el-descriptions-item>
          <el-descriptions-item label="关联对象" :span="2">{{ detail.data.refType ? `${detail.data.refType} · ${detail.data.refName || detail.data.refId}` : '-' }}</el-descriptions-item>
          <el-descriptions-item label="任务说明" :span="2"><div class="pre-wrap">{{ detail.data.description || '-' }}</div></el-descriptions-item>
        </el-descriptions>
        <el-tabs v-model="detail.tab">
          <el-tab-pane :label="`交付物（${detail.data.deliverables?.length || 0}）`" name="deliverables">
            <el-table :data="detail.data.deliverables || []" border size="small">
              <el-table-column prop="versionNo" label="版本" width="70" align="center"><template #default="{ row }">v{{ row.versionNo }}</template></el-table-column>
              <el-table-column prop="fileName" label="文件" min-width="220">
                <template #default="{ row }"><b class="link" @click="preview(row)">{{ row.fileName }}</b></template>
              </el-table-column>
              <el-table-column label="预览" width="90" align="center"><template #default="{ row }"><el-button type="primary" link icon="View" class="btn-preview" @click="preview(row)">预览</el-button></template></el-table-column>
              <el-table-column prop="receiverName" label="提交人" width="100" />
              <el-table-column prop="status" label="状态" width="90"><template #default="{ row }"><span :class="pillClass(row.status)">{{ dictLabel(ts_deliverable_status, row.status) }}</span></template></el-table-column>
              <el-table-column prop="uploadTime" label="上传时间" width="140"><template #default="{ row }">{{ parseTime(row.uploadTime, '{y}-{m}-{d} {h}:{i}') }}</template></el-table-column>
              <el-table-column prop="rejectReason" label="驳回原因" min-width="160" show-overflow-tooltip><template #default="{ row }">{{ row.rejectReason || '-' }}</template></el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane :label="`任务附件（${detail.data.attachments?.length || 0}）`" name="attachments">
            <el-table :data="detail.data.attachments || []" border size="small">
              <el-table-column prop="fileName" label="文件" min-width="240"><template #default="{ row }"><b class="link" @click="preview(row)">{{ row.fileName }}</b></template></el-table-column>
              <el-table-column prop="fileSize" label="大小" width="100"><template #default="{ row }">{{ row.fileSize ? `${Math.max(1, Math.round(row.fileSize / 1024))} KB` : '-' }}</template></el-table-column>
              <el-table-column label="操作" width="90" align="center"><template #default="{ row }"><el-button type="primary" link icon="View" class="btn-preview" @click="preview(row)">预览</el-button></template></el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane label="操作日志" name="logs">
            <el-timeline>
              <el-timeline-item v-for="l in detail.data.logs || []" :key="l.logId" :timestamp="parseTime(l.operateTime) || ''" placement="top">
                <b>{{ actionLabel(l.action) }}</b> · {{ l.operatorName || '系统' }}
                <div class="muted">{{ l.content }}</div>
              </el-timeline-item>
            </el-timeline>
          </el-tab-pane>
        </el-tabs>
      </template>
      <template #footer>
        <el-button v-if="has(detail.data, 'accept')" v-hasPermi="['ts:task:accept']" type="success" @click="doAccept(detail.data!)">受理</el-button>
        <el-button v-if="has(detail.data, 'deliver')" v-hasPermi="['ts:task:upload', 'ts:task:submit']" type="primary" @click="openDeliver(detail.data!)">上传交付物</el-button>
        <el-button v-if="has(detail.data, 'transfer')" v-hasPermi="['ts:task:accept']" type="warning" @click="openTransfer(detail.data!)">转交</el-button>
      </template>
    </el-drawer>

    <file-preview-drawer ref="previewRef" />

    <!-- 交付 -->
    <el-dialog v-model="deliver.visible" title="上传交付物并提交验收" width="600px" destroy-on-close>
      <el-form ref="deliverRef" :model="deliver" label-width="90px">
        <el-form-item label="任务">{{ deliver.row?.taskNo }} · {{ deliver.row?.title }}</el-form-item>
        <el-form-item label="交付文件" prop="files" :rules="[{ validator: (_r: any, v: any, cb: any) => (String(v || '').split(',').filter(Boolean).length ? cb() : cb(new Error('请至少上传一个文件'))), trigger: 'change' }]">
          <file-upload v-model="deliver.files" :limit="10" :file-size="50" :file-type="['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'rar', 'png', 'jpg', 'jpeg', 'csv', 'json']" />
          <div class="muted">每个文件生成一条交付物记录，版本号在本人既有版本基础上自增。</div>
        </el-form-item>
        <el-form-item label="交付说明"><el-input v-model="deliver.opinion" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="deliver.visible = false">取消</el-button>
        <el-button type="primary" :loading="deliver.saving" @click="saveDeliver">提交验收</el-button>
      </template>
    </el-dialog>

    <!-- 转交 -->
    <el-dialog v-model="transfer.visible" title="转交任务" width="560px" destroy-on-close>
      <el-form ref="transferRef" :model="transfer" label-width="90px">
        <el-form-item label="任务">{{ transfer.row?.taskNo }} · {{ transfer.row?.title }}</el-form-item>
        <el-form-item label="转交给" prop="userId" :rules="[{ required: true, message: '请选择接收人', trigger: 'change' }]">
          <el-select v-model="transfer.userId" filterable remote reserve-keyword placeholder="搜索接收人（姓名 / 账号）" :remote-method="searchUsers" :loading="userLoading" style="width: 100%">
            <el-option v-for="u in userOptions" :key="u.userId" :label="`${u.nickName}（${u.userName}）`" :value="Number(u.userId)" />
          </el-select>
        </el-form-item>
        <el-form-item label="转交原因" prop="opinion" :rules="[{ required: true, message: '请填写转交原因', trigger: 'blur' }]">
          <el-input v-model="transfer.opinion" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="transfer.visible = false">取消</el-button>
        <el-button type="warning" :loading="transfer.saving" @click="saveTransfer">转交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="EcoMyTask">
import { listMyTask, getTask, acceptTask, deliverTask, transferTask } from '@/api/trustspace/task';
import type { TsTaskQuery, TsTaskVo, TaskAction } from '@/api/trustspace/task/types';
import { searchUserOptions } from '@/api/trustspace/common';
import type { TsUserOptionVo } from '@/api/trustspace/types';
import { pillClass } from '@/enums/trustspace';
import { usePageList, useConfirmAction } from '@/hooks/trustspace';
import { parseTime } from '@/utils/ruoyi';
import type { FormInstance } from 'element-plus';
import FilePreviewDrawer from '@/views/spaceAdmin/eco/task/components/FilePreviewDrawer.vue';
import type { PreviewFile } from '@/views/spaceAdmin/eco/task/components/FilePreviewDrawer.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_task_type, ts_task_status, ts_priority, ts_deliverable_status } = toRefs<any>(proxy?.useDict('ts_task_type', 'ts_task_status', 'ts_priority', 'ts_deliverable_status'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const priorityTag = (p?: string) => (p === 'URGENT' || p === 'HIGH' ? 'danger' : p === 'MEDIUM' ? 'warning' : 'info');
const receiverStatusLabel = (s?: string) => ({ PENDING_ACCEPT: '待受理', IN_PROGRESS: '进行中', SUBMITTED: '待验收', DONE: '已完成', REJECTED: '已驳回', TRANSFERRED: '已转交' })[s || ''] || s || '-';
const actionLabel = (a?: string) => ({ CREATE: '创建', ASSIGN: '分派', TRANSFER: '转交', ACCEPT: '受理', UPLOAD: '上传交付物', SUBMIT: '提交验收', PASS: '验收通过', REJECT: '驳回', OVERDUE: '逾期' })[a || ''] || a || '-';
const has = (row: TsTaskVo | undefined, a: TaskAction) => !!row?.actions?.includes(a);
const rowClass = ({ row }: { row: TsTaskVo }) => (row.overdue ? 'row-overdue' : '');
const { run } = useConfirmAction();

const statusFilter = ref<string>('');
const { loading, rows, total, pageNum, pageSize, query, load, search, reset } = usePageList<TsTaskQuery, TsTaskVo>({
  fetcher: (q) => listMyTask({ ...q, taskStatusList: statusFilter.value ? [statusFilter.value] : [], overdueOnly: statusFilter.value === 'OVERDUE' || undefined }),
  initialQuery: () => ({ keyword: '' })
});
const handleReset = () => {
  statusFilter.value = '';
  reset();
};

const detail = reactive<{ visible: boolean; tab: string; data?: TsTaskVo }>({ visible: false, tab: 'deliverables' });
const previewRef = ref<InstanceType<typeof FilePreviewDrawer>>();
const preview = (f: PreviewFile) => previewRef.value?.open(f);
const openDetail = async (row: TsTaskVo) => {
  detail.data = (await getTask(row.taskId)).data;
  detail.tab = 'deliverables';
  detail.visible = true;
};
const refreshAll = async () => {
  await load();
  if (detail.visible && detail.data) detail.data = (await getTask(detail.data.taskId)).data;
};

const doAccept = (row: TsTaskVo) => run({ message: `确认受理任务「${row.title}」？`, successText: '已受理' }, () => acceptTask({ taskId: row.taskId }), refreshAll);

// ---------------------------------------------------------------- 交付
const deliverRef = ref<FormInstance>();
const deliver = reactive<{ visible: boolean; saving: boolean; row?: TsTaskVo; files: string; opinion: string }>({ visible: false, saving: false, files: '', opinion: '' });
const openDeliver = (row: TsTaskVo) => {
  deliver.row = row;
  deliver.files = '';
  deliver.opinion = '';
  deliver.visible = true;
};
const saveDeliver = async () => {
  await deliverRef.value?.validate();
  deliver.saving = true;
  try {
    const ossIds = String(deliver.files || '').split(',').filter(Boolean).map(Number);
    await deliverTask({ taskId: deliver.row!.taskId, ossIds, opinion: deliver.opinion || undefined });
    ElMessage.success('交付物已提交，等待验收');
    deliver.visible = false;
    refreshAll();
  } finally {
    deliver.saving = false;
  }
};

// ---------------------------------------------------------------- 转交
const transferRef = ref<FormInstance>();
const transfer = reactive<{ visible: boolean; saving: boolean; row?: TsTaskVo; userId?: number; opinion: string }>({ visible: false, saving: false, opinion: '' });
const userOptions = ref<TsUserOptionVo[]>([]);
const userLoading = ref(false);
const searchUsers = async (kw: string) => {
  userLoading.value = true;
  try {
    userOptions.value = (await searchUserOptions({ keyword: kw, limit: 30 })).data || [];
  } finally {
    userLoading.value = false;
  }
};
const openTransfer = (row: TsTaskVo) => {
  transfer.row = row;
  transfer.userId = undefined;
  transfer.opinion = '';
  transfer.visible = true;
  searchUsers('');
};
const saveTransfer = async () => {
  await transferRef.value?.validate();
  transfer.saving = true;
  try {
    await transferTask({ taskId: transfer.row!.taskId, receivers: [{ receiverType: 'STAFF', receiverId: transfer.userId }], opinion: transfer.opinion });
    ElMessage.success('任务已转交');
    transfer.visible = false;
    refreshAll();
  } finally {
    transfer.saving = false;
  }
};

onMounted(load);
</script>

<style scoped lang="scss">
.page-head { margin-bottom: 16px;
  &__title { font-size: 18px; font-weight: 600; }
  &__desc { color: var(--el-text-color-secondary); font-size: 13px; margin-top: 4px; }
}
.link { color: var(--el-color-primary); cursor: pointer; }
.muted { color: var(--el-text-color-secondary); font-size: 12px; }
.text-danger { color: var(--el-color-danger); }
.pre-wrap { white-space: pre-wrap; }
:deep(.row-overdue) td { background: var(--el-color-danger-light-9) !important; }
</style>
