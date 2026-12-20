<!--
  标题：      spaceAdmin/eco/task/components/TaskDetailDialog.vue
  功能：      任务详情弹窗（P20 任务协同 与 伙伴侧「我的任务」共用；墨刀 046_P20-I02-弹窗-任务详情）
  说明：      el-dialog.ts-dialog--xl.eco-task-dialog：ts-steps 四步（任务分派 → 伙伴接收 → 执行中 → 交付验收）
              → ts-two-col（左：ts-desc 基本信息 + 协作记录 ts-timeline；右：交付物 ts-file-card（预览 .btn-preview / 下载）+ 任务附件 + 受理人（.btn-portal-preview））
              → 底部按钮由 mode 决定：admin = 追加分派 / 转交 / 驳回(红) / 验收通过(蓝)；partner = 转交 / 受理 / 上传交付物。
              只做展示与事件转发（emit action），业务弹窗与接口调用仍在父页面；文件预览复用 FilePreviewDrawer（保留抽屉 + .file-preview__iframe）。
  当前版本：   1.0
  创建信息：   AI研发(W3) 2026-12-13
  修改记录：   - 2026-12-14：Q-7 进度改后端 progress（受理人填报均值）；伙伴侧 footer 增「填报进度」动作（架构师）
              - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
-->
<template>
  <el-dialog v-model="visible" class="ts-dialog ts-dialog--xl eco-task-dialog" align-center destroy-on-close append-to-body>
    <template #header>
      <div class="ts-dialog__head">
        <b class="ts-dialog__head-title">任务详情 · {{ data?.taskNo || '' }}</b>
        <span v-if="data" class="ts-dialog__head-tags">
          <span :class="pillClass(data.taskStatus)">{{ dictLabel(ts_task_status, data.taskStatus) }}</span>
          <span v-if="data.overdue" class="ts-tag ts-tag--danger">逾期</span>
          <span class="ts-tag" :class="priorityTagClass(data.priority)">{{ dictLabel(ts_priority, data.priority) }}</span>
        </span>
      </div>
    </template>

    <template v-if="data">
      <el-steps :active="stepActive" :process-status="data.taskStatus === 'REJECTED' ? 'error' : 'process'" finish-status="success" align-center class="ts-steps">
        <el-step title="任务分派" :description="parseTime(data.createTime, '{y}-{m}-{d} {h}:{i}') || ''" />
        <el-step title="伙伴接收" :description="firstTime('acceptTime')" />
        <el-step title="执行中" :description="firstTime('submitTime') ? `已提交 ${firstTime('submitTime')}` : ''" />
        <el-step :title="data.taskStatus === 'REJECTED' ? '已驳回' : '交付验收'" :description="data.taskStatus === 'DONE' ? parseTime(data.finishTime || data.updateTime, '{y}-{m}-{d} {h}:{i}') || '' : ''" />
      </el-steps>

      <div class="ts-two-col eco-task-dialog__cols" style="--ts-aside-w: 400px">
        <div>
          <div class="ts-desc">
            <div class="ts-desc__item ts-desc__item--full"><span class="ts-desc__label">任务名称</span><span class="ts-desc__value"><b>{{ data.title }}</b></span></div>
            <div class="ts-desc__item"><span class="ts-desc__label">任务类型</span><span class="ts-desc__value"><span class="ts-tag">{{ dictLabel(ts_task_type, data.taskType) }}</span></span></div>
            <div class="ts-desc__item"><span class="ts-desc__label">负责人（分派）</span><span class="ts-desc__value">{{ data.assignerName || '—' }}</span></div>
            <div class="ts-desc__item"><span class="ts-desc__label">协作伙伴 / 受理人</span><span class="ts-desc__value">{{ data.receiverNames || receiverSummary || '—' }}</span></div>
            <div class="ts-desc__item"><span class="ts-desc__label">截止时间</span><span class="ts-desc__value" :class="{ 'text-danger': data.overdue }">{{ parseTime(data.deadline) || '—' }}<span v-if="data.daysLeft != null && !data.overdue && data.taskStatus !== 'DONE'" class="ts-cell-sub">剩 {{ data.daysLeft }} 天</span></span></div>
            <div v-if="mode === 'partner' && data.myReceiver" class="ts-desc__item"><span class="ts-desc__label">我的状态</span><span class="ts-desc__value"><span :class="pillClass(data.myReceiver.status)">{{ receiverStatusLabel(data.myReceiver.status) }}</span></span></div>
            <div class="ts-desc__item"><span class="ts-desc__label">关联需求 / 商机</span><span class="ts-desc__value">{{ data.refType ? `${data.refType} · ${data.refName || data.refId}` : '—' }}</span></div>
            <div class="ts-desc__item ts-desc__item--full"><span class="ts-desc__label">任务说明</span><span class="ts-desc__value pre-wrap">{{ data.description || '—' }}</span></div>
            <div class="ts-desc__item ts-desc__item--full">
              <span class="ts-desc__label">当前进度</span>
              <span class="ts-desc__value eco-task-dialog__progress"><span v-if="data.myReceiver && typeof data.myReceiver.progress === 'number' && mode === 'partner'" class="ts-cell-sub">我的填报：{{ data.myReceiver.progress }}%</span><el-progress :percentage="progressPct" :status="data.taskStatus === 'DONE' ? 'success' : data.taskStatus === 'REJECTED' || data.overdue ? 'exception' : undefined" :stroke-width="8" /></span>
            </div>
          </div>

          <div class="ts-section-title mt-4">协作记录</div>
          <ul v-if="data.logs?.length" class="ts-timeline">
            <li v-for="(l, i) in data.logs" :key="l.logId" :class="{ 'is-active': i === 0, 'is-done': i > 0 && l.action !== 'REJECT', 'is-danger': l.action === 'REJECT' || l.action === 'OVERDUE' }">
              <span class="ts-timeline__dot" />
              <div class="ts-timeline__body">
                <div class="ts-timeline__meta">{{ parseTime(l.operateTime, '{m}-{d} {h}:{i}') }} · {{ l.operatorName || '系统' }} · {{ actionLabel(l.action) }}</div>
                <div class="ts-timeline__text">{{ l.content || '—' }}</div>
              </div>
            </li>
          </ul>
          <div v-else class="ts-empty">暂无协作记录</div>
        </div>

        <aside>
          <div class="ts-section-title">交付物<small class="ts-cell-sub ml-1">（{{ data.deliverables?.length || 0 }}）</small></div>
          <div class="eco-task-dialog__files">
            <div v-for="d in data.deliverables || []" :key="d.deliverableId" class="ts-file-card">
              <el-icon class="ts-file-card__icon"><Document /></el-icon>
              <div class="ts-file-card__body">
                <div class="ts-file-card__name link" @click="emit('preview', d)">v{{ d.versionNo }} · {{ d.fileName }}</div>
                <div class="ts-file-card__meta">{{ d.receiverName || '伙伴' }}上传 · {{ parseTime(d.uploadTime, '{m}-{d} {h}:{i}') }} · <span :class="pillClass(d.status)">{{ dictLabel(ts_deliverable_status, d.status) }}</span><span v-if="d.rejectReason"> · 驳回：{{ d.rejectReason }}</span></div>
              </div>
              <div class="ts-file-card__ops">
                <el-button v-hasPermi="['ts:task:viewDeliverable']" type="primary" link class="btn-preview" @click="emit('preview', d)">预览</el-button>
                <el-button v-if="d.url" type="primary" link @click="download(d)">下载</el-button>
              </div>
            </div>
            <div v-if="mode === 'partner' && has('deliver')" class="ts-file-card is-empty eco-task-dialog__upload" @click="emit('action', 'deliver', data)">+ 上传交付物</div>
            <div v-else-if="!data.deliverables?.length" class="ts-file-card is-empty">暂无交付物</div>
          </div>

          <div class="ts-section-title mt-4">任务附件<small class="ts-cell-sub ml-1">（{{ data.attachments?.length || 0 }}）</small></div>
          <div class="eco-task-dialog__files">
            <div v-for="a in data.attachments || []" :key="a.ossId" class="ts-file-card">
              <el-icon class="ts-file-card__icon"><Paperclip /></el-icon>
              <div class="ts-file-card__body">
                <div class="ts-file-card__name link" @click="emit('preview', a)">{{ a.fileName }}</div>
                <div class="ts-file-card__meta">{{ (a.fileSuffix || '').replace('.', '').toUpperCase() || '文件' }}<span v-if="a.fileSize"> · {{ Math.max(1, Math.round(a.fileSize / 1024)) }} KB</span></div>
              </div>
              <div class="ts-file-card__ops"><el-button type="primary" link class="btn-preview" @click="emit('preview', a)">预览</el-button></div>
            </div>
            <div v-if="!data.attachments?.length" class="ts-file-card is-empty">暂无附件</div>
          </div>

          <div class="ts-section-title mt-4">受理人<small class="ts-cell-sub ml-1">（{{ data.receivers?.length || 0 }}）</small></div>
          <el-table :data="data.receivers || []" class="ts-table" size="small">
            <el-table-column prop="receiverName" label="受理人" min-width="120">
              <template #default="{ row }"><span class="ts-cell-title">{{ row.receiverName }}</span><span class="ts-cell-sub">{{ row.receiverType === 'PARTNER' ? row.partnerName || '生态伙伴' : '内部人员' }}</span></template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="90"><template #default="{ row }"><span :class="pillClass(row.status)">{{ receiverStatusLabel(row.status) }}</span></template></el-table-column>
            <el-table-column v-if="mode === 'admin'" label="" width="130" align="right">
              <template #default="{ row }">
                <el-button v-if="row.receiverType === 'PARTNER' && row.partnerId" v-hasPermi="['ts:task:preview']" type="primary" link class="btn-portal-preview" @click="openPartnerPortal(row)">查看伙伴门户主页</el-button>
              </template>
            </el-table-column>
          </el-table>
        </aside>
      </div>
    </template>

    <template #footer>
      <template v-if="mode === 'admin'">
        <el-button @click="visible = false">关 闭</el-button>
        <el-button v-if="has('assign')" v-hasPermi="['ts:task:assign']" @click="emit('action', 'assign', data!)">追加分派</el-button>
        <el-button v-if="has('transfer')" v-hasPermi="['ts:task:transfer']" @click="emit('action', 'transfer', data!)">转交</el-button>
        <el-button v-if="has('reject')" v-hasPermi="['ts:task:reject']" type="danger" @click="emit('action', 'reject', data!)" plain>验收不通过</el-button>
        <el-button v-if="has('acceptance')" v-hasPermi="['ts:task:pass']" type="primary" @click="emit('action', 'acceptance', data!)">验收通过</el-button>
      </template>
      <template v-else>
        <el-button @click="visible = false">关 闭</el-button>
        <el-button v-if="has('transfer')" v-hasPermi="['ts:task:accept']" @click="emit('action', 'transfer', data!)">转交</el-button>
        <el-button v-if="has('accept')" v-hasPermi="['ts:task:accept']" type="primary" @click="emit('action', 'accept', data!)">受理</el-button>
        <el-button v-if="has('progress')" v-hasPermi="['ts:task:accept', 'ts:task:upload', 'ts:task:submit']" @click="emit('action', 'progress', data!)">填报进度</el-button>
        <el-button v-if="has('deliver')" v-hasPermi="['ts:task:upload', 'ts:task:submit']" type="primary" @click="emit('action', 'deliver', data!)">上传交付物</el-button>
      </template>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { getTask } from '@/api/trustspace/task';
import type { TsTaskDeliverableVo, TsTaskReceiverVo, TsTaskVo, TaskAction } from '@/api/trustspace/task/types';
import { pillClass } from '@/enums/trustspace';
import { parseTime } from '@/utils/ruoyi';
import type { PreviewFile } from './FilePreviewDrawer.vue';

const props = withDefaults(defineProps<{ mode?: 'admin' | 'partner' }>(), { mode: 'admin' });
const emit = defineEmits<{
  (e: 'action', name: TaskAction, task: TsTaskVo): void;
  (e: 'preview', file: PreviewFile): void;
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_task_type, ts_task_status, ts_priority, ts_deliverable_status } = toRefs<any>(proxy?.useDict('ts_task_type', 'ts_task_status', 'ts_priority', 'ts_deliverable_status'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const priorityTagClass = (p?: string) => (p === 'URGENT' || p === 'HIGH' ? 'ts-tag--danger' : p === 'MEDIUM' ? 'ts-tag--warning' : 'ts-tag--grey');
const receiverStatusLabel = (s?: string) => ({ PENDING_ACCEPT: '待受理', IN_PROGRESS: '进行中', SUBMITTED: '待验收', DONE: '已完成', REJECTED: '已驳回', TRANSFERRED: '已转交' })[s || ''] || s || '-';
const actionLabel = (a?: string) => ({ CREATE: '创建', ASSIGN: '分派', TRANSFER: '转交', ACCEPT: '受理', UPLOAD: '上传交付物', SUBMIT: '提交验收', PASS: '验收通过', REJECT: '驳回', OVERDUE: '逾期' })[a || ''] || a || '-';

const visible = ref(false);
const data = ref<TsTaskVo>();
const has = (a: TaskAction) => !!data.value?.actions?.includes(a);
const stepActive = computed(() => (({ PENDING_ACCEPT: 1, IN_PROGRESS: 2, PENDING_ACCEPTANCE: 3, REJECTED: 3, DONE: 4, OVERDUE: 2 }) as Record<string, number>)[data.value?.taskStatus || ''] ?? 1);
/** Q-7：进度以后端 progress 为准（受理人填报均值），缺省回落状态映射 */
const progressPct = computed(() => (typeof data.value?.progress === 'number' ? data.value.progress : ((({ PENDING_ACCEPT: 0, IN_PROGRESS: 40, PENDING_ACCEPTANCE: 80, REJECTED: 60, DONE: 100, OVERDUE: 40 }) as Record<string, number>)[data.value?.taskStatus || ''] ?? 0)));
const receiverSummary = computed(() => (data.value?.receivers || []).map((r) => r.receiverName).filter(Boolean).join('、'));
const firstTime = (k: 'acceptTime' | 'submitTime') => {
  const t = (data.value?.receivers || []).map((r) => r[k]).filter(Boolean).sort()[0];
  return t ? parseTime(t, '{y}-{m}-{d} {h}:{i}') || '' : '';
};
const download = (d: TsTaskDeliverableVo) => {
  if (!d.url) return;
  const a = document.createElement('a');
  a.href = d.url;
  a.download = d.fileName;
  a.click();
};
/** 新标签打开 /space/{slug}/merchant?partnerId=&id=（slug = 任务所属空间 space_code 小写；W2 数商页以 query.id 直开主页抽屉） */
const openPartnerPortal = (r: TsTaskReceiverVo) => {
  const slug = (data.value?.spaceCode || '').toLowerCase();
  if (!slug) {
    ElMessage.warning('该任务未关联行业空间，无法打开门户');
    return;
  }
  const url = `${import.meta.env.BASE_URL || '/'}space/${slug}/merchant?partnerId=${r.partnerId}&id=${r.partnerId}`.replace(/\/{2,}/g, '/');
  window.open(url, '_blank', 'noopener');
};

const open = async (row: TsTaskVo | number) => {
  data.value = (await getTask(typeof row === 'number' ? row : row.taskId)).data;
  visible.value = true;
};
const refresh = async () => {
  if (visible.value && data.value) data.value = (await getTask(data.value.taskId)).data;
};
const close = () => (visible.value = false);
defineExpose({ open, refresh, close, visible, data });
</script>

<style scoped lang="scss">
.ts-steps { margin-bottom: 16px; }
.eco-task-dialog__cols { margin-top: 4px; }
.eco-task-dialog__files { display: flex; flex-direction: column; gap: 8px; }
.eco-task-dialog__upload { cursor: pointer; color: var(--el-color-primary); &:hover { border-color: var(--el-color-primary); } }
.eco-task-dialog__progress { display: block; :deep(.el-progress) { width: 100%; } }
.link { cursor: pointer; &:hover { color: var(--el-color-primary); } }
.pre-wrap { white-space: pre-wrap; }
.text-danger { color: var(--el-color-danger); }
.mt-4 { margin-top: 16px; }
.ml-1 { margin-left: 4px; }
</style>
