<!--
  标题：      ecoAdmin/task/my/index.vue
  功能：      伙伴侧「我的任务」（/eco-admin/task/my，角色 15 卖方 / 16 服务商）
  说明：      列出当前账号为受理人的任务；支持受理（ts:task:accept）、上传交付物并提交验收（ts:task:upload / ts:task:submit，版本累加）、
              转交给同伙伴其他账号或其他 ACTIVE 伙伴、查看详情 / 交付物版本 / 日志。接口 /trustspace/task/my 与动作接口。
              【R7 UI】无稿，参照 047_P20-任务协同.png 同骨架：ts-page → ts-page-head → 单张 ts-card--tabs（状态页签 + 竖排 ts-filter + 工具行 + ts-table + 分页）→ ts-tip-bar；
              任务详情复用 spaceAdmin/eco/task/components/TaskDetailDialog.vue（mode=partner，不复制代码）；交付 / 转交弹窗 ts-dialog--md / --sm。
  当前版本：   3.0
  创建信息：   AI研发(W3) 2026-12-12
  修改记录：
    - 2026-12-14：Q-7 / P2-06 受理人「填报进度」（滑块 0–100 + 说明，POST /task/progress）（架构师）
    - 2026-12-13：R7 UI 收尾：列表骨架 + 详情弹窗组件复用（W3）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">我的任务</div>
        <div class="ts-page-head__desc page-head__desc">平台运营分派给您的任务：请在截止时间前受理并上传交付物；被驳回的交付物可重新上传新版本。</div>
      </div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="tab" @tab-change="search">
        <el-tab-pane name="" label="全部" />
        <el-tab-pane v-for="d in ts_task_status" :key="d.value" :name="d.value" :label="d.label" />
      </el-tabs>

      <div class="ts-filter query-card" style="--ts-filter-cols: 3">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">搜索任务</label>
            <el-input v-model="query.keyword" placeholder="任务编号 / 名称" clearable @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">任务类型</label>
            <el-select v-model="query.taskTypes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_task_type" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">优先级</label>
            <el-select v-model="query.priorities" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_priority" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
          </div>
          <div class="ts-table-toolbar__right">共 {{ total }} 条</div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" :row-class-name="rowClass">
        <el-table-column prop="taskNo" label="任务编号" width="150" />
        <el-table-column prop="title" label="任务名称" min-width="240">
          <template #default="{ row }">
            <span class="ts-cell-title link" :class="{ 'text-danger': row.overdue }" @click="openDetail(row)">{{ row.title }}</span>
            <span class="ts-cell-sub">{{ row.description || '' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="taskType" label="类型" width="110"><template #default="{ row }"><span class="ts-tag">{{ dictLabel(ts_task_type, row.taskType) }}</span></template></el-table-column>
        <el-table-column prop="priority" label="优先级" width="90">
          <template #default="{ row }"><span class="ts-tag" :class="priorityTagClass(row.priority)">{{ dictLabel(ts_priority, row.priority) }}</span></template>
        </el-table-column>
        <el-table-column prop="assignerName" label="分派人" width="90"><template #default="{ row }">{{ row.assignerName || '—' }}</template></el-table-column>
        <el-table-column prop="deadline" label="截止" width="120">
          <template #default="{ row }">
            <span :class="{ 'text-danger': row.overdue }">{{ parseTime(row.deadline, '{y}-{m}-{d}') || '—' }}</span>
            <span v-if="row.daysLeft != null && !row.overdue && row.taskStatus !== 'DONE'" class="ts-cell-sub">剩 {{ row.daysLeft }} 天</span>
          </template>
        </el-table-column>
        <el-table-column label="我的状态" width="100">
          <template #default="{ row }"><span :class="row.overdue ? 'status-pill status-pill--danger' : pillClass(row.myReceiver?.status)">{{ row.overdue ? '已逾期' : receiverStatusLabel(row.myReceiver?.status) }}</span></template>
        </el-table-column>
        <el-table-column prop="deliverableCount" label="交付物" width="80" align="center" />
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
              <el-button v-if="has(row, 'accept')" v-hasPermi="['ts:task:accept']" type="primary" link @click="doAccept(row)">受理</el-button>
              <el-button v-if="has(row, 'progress')" v-hasPermi="['ts:task:accept', 'ts:task:upload', 'ts:task:submit']" type="primary" link @click="openProgress(row)">填报进度</el-button>
              <el-button v-if="has(row, 'deliver')" v-hasPermi="['ts:task:upload', 'ts:task:submit']" type="primary" link @click="openDeliver(row)">上传交付物</el-button>
              <el-button v-if="has(row, 'transfer')" v-hasPermi="['ts:task:accept']" type="primary" link @click="openTransfer(row)">转交</el-button>
            </div>
          </template>
        </el-table-column>
        <template #empty><div class="ts-empty">暂无分派给您的任务</div></template>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar">
      说明：受理后进入「进行中」；上传交付物并提交后由平台运营验收，被驳回可重新上传新版本（版本号自增）；逾期任务红字提示，请及时联系分派人。
    </div>

    <!-- 任务详情（复用 P20 组件，伙伴视角） -->
    <task-detail-dialog ref="detailRef" mode="partner" @action="onDetailAction" @preview="preview" />
    <file-preview-drawer ref="previewRef" />

    <!-- 交付 -->
    <!-- Q-7：进度填报 -->
    <el-dialog v-model="prog.visible" title="填报进度" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <div v-if="prog.row" class="ts-form-tip mb-3">任务「{{ prog.row.title }}」 · 截止 {{ parseTime(prog.row.deadline, "{y}-{m}-{d}") }}</div>
      <div class="flex items-center gap-3 mb-3">
        <el-slider v-model="prog.value" :step="5" show-stops class="flex-1" />
        <el-input-number v-model="prog.value" :min="0" :max="100" :step="5" controls-position="right" style="width: 110px" />
        <span>%</span>
      </div>
      <el-input v-model="prog.opinion" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="进展说明（可选，写入流转记录）" />
      <div class="ts-form-tip mt-2">提交验收后进度自动置为 100%；多人任务的整体进度为各受理人进度的平均值。</div>
      <template #footer>
        <el-button @click="prog.visible = false">取消</el-button>
        <el-button type="primary" :loading="prog.saving" @click="saveProgress">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="deliver.visible" title="上传交付物并提交验收" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <el-form ref="deliverRef" :model="deliver" label-position="top">
        <div class="ts-desc ts-desc--cols-1 mb-3"><div class="ts-desc__item"><span class="ts-desc__label">任务</span><span class="ts-desc__value">{{ deliver.row?.taskNo }} · {{ deliver.row?.title }}</span></div></div>
        <el-form-item label="交付文件" prop="files" :rules="[{ validator: (_r: any, v: any, cb: any) => (String(v || '').split(',').filter(Boolean).length ? cb() : cb(new Error('请至少上传一个文件'))), trigger: 'change' }]">
          <file-upload v-model="deliver.files" :limit="10" :file-size="50" :file-type="['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'rar', 'png', 'jpg', 'jpeg', 'csv', 'json']" />
          <div class="ts-cell-sub">每个文件生成一条交付物记录，版本号在本人既有版本基础上自增。</div>
        </el-form-item>
        <el-form-item label="交付说明"><el-input v-model="deliver.opinion" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="deliver.visible = false">取消</el-button>
        <el-button type="primary" :loading="deliver.saving" @click="saveDeliver">提交验收</el-button>
      </template>
    </el-dialog>

    <!-- 转交 -->
    <el-dialog v-model="transfer.visible" title="转交任务" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <el-form ref="transferRef" :model="transfer" label-position="top">
        <div class="ts-desc ts-desc--cols-1 mb-3"><div class="ts-desc__item"><span class="ts-desc__label">任务</span><span class="ts-desc__value">{{ transfer.row?.taskNo }} · {{ transfer.row?.title }}</span></div></div>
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
        <el-button type="primary" :loading="transfer.saving" @click="saveTransfer">转交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="EcoMyTask">
import { listMyTask, acceptTask, deliverTask, transferTask, progressTask } from '@/api/trustspace/task';
import type { TsTaskQuery, TsTaskVo, TaskAction } from '@/api/trustspace/task/types';
import { searchUserOptions } from '@/api/trustspace/common';
import type { TsUserOptionVo } from '@/api/trustspace/types';
import { pillClass } from '@/enums/trustspace';
import { usePageList, useConfirmAction } from '@/hooks/trustspace';
import { parseTime } from '@/utils/ruoyi';
import type { FormInstance } from 'element-plus';
import FilePreviewDrawer from '@/views/spaceAdmin/eco/task/components/FilePreviewDrawer.vue';
import TaskDetailDialog from '@/views/spaceAdmin/eco/task/components/TaskDetailDialog.vue';
import type { PreviewFile } from '@/views/spaceAdmin/eco/task/components/FilePreviewDrawer.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_task_type, ts_task_status, ts_priority } = toRefs<any>(proxy?.useDict('ts_task_type', 'ts_task_status', 'ts_priority'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const priorityTagClass = (p?: string) => (p === 'URGENT' || p === 'HIGH' ? 'ts-tag--danger' : p === 'MEDIUM' ? 'ts-tag--warning' : 'ts-tag--grey');
const receiverStatusLabel = (s?: string) => ({ PENDING_ACCEPT: '待受理', IN_PROGRESS: '进行中', SUBMITTED: '待验收', DONE: '已完成', REJECTED: '已驳回', TRANSFERRED: '已转交' })[s || ''] || s || '-';
const has = (row: TsTaskVo | undefined, a: TaskAction) => !!row?.actions?.includes(a);
const rowClass = ({ row }: { row: TsTaskVo }) => (row.overdue ? 'row-overdue' : '');
const { run } = useConfirmAction();

const tab = ref<string>('');
const { loading, rows, total, pageNum, pageSize, query, load, search, reset } = usePageList<TsTaskQuery, TsTaskVo>({
  fetcher: (q) => listMyTask({ ...q, taskStatusList: tab.value && tab.value !== 'OVERDUE' ? [tab.value] : [], overdueOnly: tab.value === 'OVERDUE' || undefined }),
  initialQuery: () => ({ keyword: '', taskTypes: [], priorities: [] })
});
const handleReset = () => {
  tab.value = '';
  reset();
};

// ---------------------------------------------------------------- 详情（共用组件）
const detailRef = ref<InstanceType<typeof TaskDetailDialog>>();
const previewRef = ref<InstanceType<typeof FilePreviewDrawer>>();
const preview = (f: PreviewFile) => previewRef.value?.open(f);
const openDetail = (row: TsTaskVo) => detailRef.value?.open(row);
const onDetailAction = (name: TaskAction, task: TsTaskVo) => {
  if (name === 'accept') doAccept(task);
  else if (name === 'progress') openProgress(task);
  else if (name === 'deliver') openDeliver(task);
  else if (name === 'transfer') openTransfer(task);
};

// ---------------------------------------------------------------- Q-7 进度填报（受理人本人，0–100）
const prog = reactive<{ visible: boolean; saving: boolean; row?: TsTaskVo; value: number; opinion: string }>({ visible: false, saving: false, value: 0, opinion: '' });
const openProgress = (row: TsTaskVo) => {
  prog.row = row;
  prog.value = row.myReceiver?.progress ?? row.progress ?? 0;
  prog.opinion = '';
  prog.visible = true;
};
const saveProgress = async () => {
  prog.saving = true;
  try {
    await progressTask({ taskId: prog.row!.taskId, progress: prog.value, opinion: prog.opinion || undefined });
    ElMessage.success('进度已更新');
    prog.visible = false;
    await refreshAll();
  } finally {
    prog.saving = false;
  }
};
const refreshAll = async () => {
  await Promise.all([load(), detailRef.value?.refresh()]);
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
.ts-card.table-card {
  > .el-tabs,
  > .ts-filter,
  > .pagination-container {
    flex-shrink: 0;
  }
}
.ts-filter { margin-bottom: 12px; }
.link { cursor: pointer; &:hover { color: var(--el-color-primary); } }
.text-danger { color: var(--el-color-danger); }
.mb-3 { margin-bottom: 12px; }
// 逾期行：红字（与 P20 一致）
:deep(.row-overdue) td { color: var(--el-color-danger); }
</style>
