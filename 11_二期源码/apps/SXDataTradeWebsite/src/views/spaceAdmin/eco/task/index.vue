<!--
  标题：      spaceAdmin/eco/task/index.vue
  功能：      P20 任务协同（行业空间端 · 生态管理）
  说明：      任务列表（页签：全部 / 待受理 / 进行中 / 待验收 / 已完成 / 已逾期；类型 / 优先级 / 仅我分派筛选，逾期行红字）+ 分派任务（两步：选受理人 ReceiverPicker → 填任务；伙伴仅 ACTIVE 可选）
              + 任务详情弹窗 components/TaskDetailDialog.vue（与伙伴侧「我的任务」共用）+ 追加分派 / 转交 / 验收通过（评分）/ 逐项驳回（原因必填）
              + 「逾期扫描」手动触发（ts:task:scan；定时任务每日 09:00 同逻辑，同日幂等）+ 受理人「查看伙伴门户主页」（ts:task:preview，详情弹窗内）。
              接口 /trustspace/task/**；PAUSED / TERMINATED 伙伴由后端拒绝分派。
              【R7 UI】按墨刀 047_P20-任务协同.png + 045 分派任务 + 046 任务详情：ts-page → ts-page-head → ts-stat-grid 四指标卡 → 单张 ts-card--tabs（页签 + 竖排 ts-filter + 工具行 + ts-table + 分页）→ ts-tip-bar；
              分派 el-dialog.ts-dialog--lg.eco-task-assign-dialog（ts-steps 两步）；详情 ts-dialog--xl.eco-task-dialog；验收 / 驳回 ts-dialog--sm / --md；FilePreviewDrawer 不动。
  当前版本：   3.0
  创建信息：   AI研发(W3) 2026-12-12
  修改记录：
    - 2026-12-14：Q-7 / P2-06 进度列改用后端 progress（受理人填报均值）（架构师）
    - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
    - 2026-12-14：R9 UA-20：逾期行仅红「截止 + 状态」；统计卡数字统一默认色（仅逾期红）
    - 2026-12-14：R9 UA-07：页头补统一空间徽标 SpaceBadge
    - 2026-12-13：R7 UI 收尾：列表骨架 + 页签 + 分派两步弹窗 + 详情弹窗组件化（本地 .stat-card / .link 等换积木）（W3）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">任务协同与交付</div>
        <div class="ts-page-head__desc page-head__desc">支持向指定生态伙伴（或内部同事）分派任务：资料补充、方案撰写、客户对接等，跟踪受理、交付物版本与验收，实现跨组织在线协作；截止已过且未完成的任务标红为「逾期」。</div>
      </div>
      <div class="ts-page-head__extra">
        <space-badge />
        <el-button v-hasPermi="['ts:task:scan']" :loading="scanning" class="btn-overdue-scan" @click="runOverdueScan">逾期扫描</el-button>
        <el-button v-hasPermi="['ts:task:assign']" type="primary" @click="openCreate">+ 分派任务</el-button>
      </div>
    </div>

    <div class="ts-stat-grid" style="--ts-stat-cols: 4">
      <div v-for="s in statCards" :key="s.key" class="stat-card stat-card--clickable" :class="{ 'is-active': tab === s.key }" @click="tab = s.key; onTabChange()">
        <div class="stat-card__label">{{ s.label }}</div>
        <!-- R9 UA-20：统计卡数字统一默认色，仅「已逾期」保留红色强调 -->
        <div class="stat-card__value" :class="s.key === 'OVERDUE' && s.value ? 'text-danger' : ''">{{ s.value }}<span class="stat-card__unit">个</span></div>
        <div class="stat-card__foot">{{ s.foot }}</div>
      </div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="tab" @tab-change="onTabChange">
        <el-tab-pane name="" label="全部" />
        <el-tab-pane name="PENDING_ACCEPT" label="待受理" />
        <el-tab-pane name="IN_PROGRESS" label="进行中" />
        <el-tab-pane name="PENDING_ACCEPTANCE" label="待验收" />
        <el-tab-pane name="DONE" label="已完成" />
        <el-tab-pane name="OVERDUE"><template #label><span :class="{ 'text-danger': stats.overdue }">已逾期</span></template></el-tab-pane>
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
            <el-divider direction="vertical" />
            <el-checkbox v-model="query.mineOnly" @change="search">仅我分派</el-checkbox>
          </div>
          <div class="ts-table-toolbar__right">共 {{ total }} 条</div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" :row-class-name="rowClass" @sort-change="onSortChange">
        <el-table-column prop="taskNo" label="任务编号" width="150" />
        <el-table-column prop="title" label="任务名称" min-width="240" sortable="custom">
          <template #default="{ row }">
            <!-- R9 UA-20：逾期只红「截止」与状态标签，标题不再整体变红 -->
            <span class="ts-cell-title link" @click="openDetail(row)">{{ row.title }}</span>
            <span class="ts-cell-sub">{{ row.refType ? `${row.refType} · ${row.refName || row.refId}` : row.description || '' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="taskType" label="类型" width="110"><template #default="{ row }"><span class="ts-tag">{{ dictLabel(ts_task_type, row.taskType) }}</span></template></el-table-column>
        <el-table-column prop="assignerName" label="负责人" width="90"><template #default="{ row }">{{ row.assignerName || '—' }}</template></el-table-column>
        <el-table-column prop="receiverNames" label="协作伙伴 / 受理人" min-width="170" show-overflow-tooltip><template #default="{ row }">{{ row.receiverNames || '—（内部）' }}</template></el-table-column>
        <el-table-column prop="priority" label="优先级" width="90" sortable="custom">
          <template #default="{ row }"><span class="ts-tag" :class="priorityTagClass(row.priority)">{{ dictLabel(ts_priority, row.priority) }}</span></template>
        </el-table-column>
        <el-table-column prop="taskStatus" label="状态" width="100" sortable="custom">
          <template #default="{ row }"><span :class="row.overdue ? 'status-pill status-pill--danger' : pillClass(row.taskStatus)">{{ row.overdue ? '已逾期' : dictLabel(ts_task_status, row.taskStatus) }}</span></template>
        </el-table-column>
        <el-table-column prop="deadline" label="截止" width="120" sortable="custom">
          <template #default="{ row }">
            <span :class="{ 'text-danger': row.overdue }">{{ parseTime(row.deadline, '{y}-{m}-{d}') || '—' }}</span>
            <span v-if="row.daysLeft != null && !row.overdue && row.taskStatus !== 'DONE'" class="ts-cell-sub">剩 {{ row.daysLeft }} 天</span>
          </template>
        </el-table-column>
        <el-table-column label="进度" width="150">
          <template #default="{ row }"><el-progress :percentage="progressOf(row)" :status="row.taskStatus === 'DONE' ? 'success' : row.overdue ? 'exception' : undefined" :stroke-width="6" /></template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
              <el-button v-if="has(row, 'acceptance')" v-hasPermi="['ts:task:pass']" type="primary" link @click="openAcceptance(row)">验收</el-button>
              <el-button v-else-if="has(row, 'transfer')" v-hasPermi="['ts:task:transfer']" type="primary" link @click="openTransfer(row)">催办 / 转交</el-button>
              <el-button v-if="has(row, 'reject')" v-hasPermi="['ts:task:reject']" type="danger" link @click="openReject(row)">驳回</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      设计说明：ts_task（任务）+ ts_task_deliverable（交付物）+ ts_task_log（协作记录）。任务分派触发消息中心定向通知；交付物走一期 OSS 上传；逾期扫描每日 09:00 自动执行（同日幂等），不引入独立项目管理引擎。
    </div>

    <!-- 任务详情（墨刀 046；与伙伴侧共用组件） -->
    <task-detail-dialog ref="detailRef" mode="admin" @action="onDetailAction" @preview="preview" />
    <file-preview-drawer ref="previewRef" />

    <!-- 分派任务（墨刀 045；两步：选受理人 → 填任务） -->
    <el-dialog v-model="create.visible" title="分派任务" class="ts-dialog ts-dialog--lg eco-task-assign-dialog" align-center destroy-on-close append-to-body :close-on-click-modal="false">
      <el-steps :active="create.step" finish-status="success" align-center class="ts-steps">
        <el-step title="选择受理人" description="生态伙伴（仅合作中）或内部同事" />
        <el-step title="填写任务" description="名称 / 类型 / 截止 / 说明 / 附件" />
      </el-steps>
      <el-form ref="createRef" :model="create.data" :rules="createRules" label-position="top">
        <div v-show="create.step === 0">
          <el-form-item label="受理人（协作伙伴 / 负责人）" prop="receivers">
            <receiver-picker v-model="create.data.receivers" />
          </el-form-item>
          <div class="ts-tip-bar ts-tip-bar--plain">「暂停」「终止」合作的伙伴不可被分派；可同时选择多位受理人，各自独立受理与交付。</div>
        </div>
        <div v-show="create.step === 1">
          <el-row :gutter="16">
            <el-col :span="12"><el-form-item label="任务名称" prop="title"><el-input v-model="create.data.title" maxlength="60" show-word-limit placeholder="如：为「晋商银行供应链金融需求」撰写初步方案" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="任务类型" prop="taskType"><el-select v-model="create.data.taskType" style="width: 100%"><el-option v-for="d in ts_task_type" :key="d.value" :label="d.label" :value="d.value" /></el-select></el-form-item></el-col>
          </el-row>
          <el-row :gutter="16">
            <el-col :span="12"><el-form-item label="优先级" prop="priority"><el-select v-model="create.data.priority" style="width: 100%"><el-option v-for="d in ts_priority" :key="d.value" :label="d.label" :value="d.value" /></el-select></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="截止时间" prop="deadline"><el-date-picker v-model="create.data.deadline" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" :disabled-date="(d: Date) => d.getTime() < Date.now() - 86400000" /></el-form-item></el-col>
          </el-row>
          <el-row :gutter="16">
            <el-col :span="12"><el-form-item label="关联需求 / 商机（选填）"><el-input v-model="create.data.refName" placeholder="可关联需求库或商机名称" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="关联类型（选填）"><el-input v-model="create.data.refType" placeholder="如 DEMAND / PRODUCT / ORDER" /></el-form-item></el-col>
          </el-row>
          <el-form-item label="任务说明" prop="description"><el-input v-model="create.data.description" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="任务目标、交付要求、验收标准…" /></el-form-item>
          <el-form-item label="附件（选填）"><file-upload v-model="create.attachments" :limit="5" :file-size="20" :file-type="['pdf', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'png', 'jpg']" /></el-form-item>
          <div class="ts-tip-bar ts-tip-bar--plain">分派后自动向负责人与协作伙伴发送站内通知（消息中心「任务提醒」）；交付物上传走一期 OSS。</div>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="create.visible = false">取 消</el-button>
        <el-button v-if="create.step === 1" @click="create.step = 0">上一步</el-button>
        <el-button v-if="create.step === 0" type="primary" @click="nextStep">下一步</el-button>
        <el-button v-else type="primary" :loading="create.saving" @click="saveCreate">分派并通知</el-button>
      </template>
    </el-dialog>

    <!-- 追加分派 / 转交 -->
    <el-dialog v-model="assign.visible" :title="assign.mode === 'transfer' ? '转交任务' : '追加分派'" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <el-form ref="assignRef" :model="assign" label-position="top">
        <div class="ts-desc ts-desc--cols-1 mb-3"><div class="ts-desc__item"><span class="ts-desc__label">任务</span><span class="ts-desc__value">{{ assign.row?.taskNo }} · {{ assign.row?.title }}</span></div></div>
        <el-form-item v-if="assign.mode === 'transfer'" label="转出受理人" prop="fromReceiverId" :rules="[{ required: true, message: '请选择被转交的受理人', trigger: 'change' }]">
          <el-select v-model="assign.fromReceiverId" style="width: 100%">
            <el-option v-for="r in (assign.row?.receivers || []).filter((x) => x.status !== 'TRANSFERRED' && x.status !== 'DONE')" :key="r.id" :label="`${r.receiverName}（${receiverStatusLabel(r.status)}）`" :value="r.id" />
          </el-select>
        </el-form-item>
        <el-form-item :label="assign.mode === 'transfer' ? '转入受理人' : '新增受理人'" prop="receivers" :rules="[{ validator: (_r: any, v: any, cb: any) => (v && v.length ? cb() : cb(new Error('请选择受理人'))), trigger: 'change' }]">
          <receiver-picker v-model="assign.receivers" :single="assign.mode === 'transfer'" />
        </el-form-item>
        <el-form-item label="说明"><el-input v-model="assign.opinion" type="textarea" :rows="2" maxlength="500" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="assign.visible = false">取消</el-button>
        <el-button type="primary" :loading="assign.saving" @click="saveAssign">确定</el-button>
      </template>
    </el-dialog>

    <!-- 验收通过 -->
    <el-dialog v-model="acc.visible" title="验收通过" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <el-form label-position="top">
        <div class="ts-desc ts-desc--cols-1 mb-3"><div class="ts-desc__item"><span class="ts-desc__label">任务</span><span class="ts-desc__value">{{ acc.row?.taskNo }} · {{ acc.row?.title }}</span></div></div>
        <el-form-item label="伙伴评分"><el-rate v-model="acc.score" :max="5" allow-half show-score /><span class="ts-cell-sub ml-2">0 分表示不评分</span></el-form-item>
        <el-form-item label="验收意见"><el-input v-model="acc.opinion" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="acc.visible = false">取消</el-button>
        <el-button type="primary" :loading="acc.saving" @click="saveAcceptance">通过</el-button>
      </template>
    </el-dialog>

    <!-- 驳回 -->
    <el-dialog v-model="rej.visible" title="验收不通过（驳回交付物）" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <el-form ref="rejRef" :model="rej" label-position="top">
        <div class="ts-desc ts-desc--cols-1 mb-3"><div class="ts-desc__item"><span class="ts-desc__label">任务</span><span class="ts-desc__value">{{ rej.row?.taskNo }} · {{ rej.row?.title }}</span></div></div>
        <el-form-item label="驳回范围">
          <el-table :data="rej.candidates" class="ts-table" size="small" @selection-change="(v: TsTaskDeliverableVo[]) => (rej.selected = v)">
            <el-table-column type="selection" width="40" />
            <el-table-column prop="versionNo" label="版本" width="60"><template #default="{ row }">v{{ row.versionNo }}</template></el-table-column>
            <el-table-column prop="fileName" label="文件" min-width="200" />
            <el-table-column prop="receiverName" label="提交人" width="100" />
          </el-table>
          <div class="ts-cell-sub mt-1">不勾选 = 驳回当前全部待验收交付物。</div>
        </el-form-item>
        <el-form-item label="驳回原因" prop="opinion" :rules="[{ required: true, message: '驳回原因必填', trigger: 'blur' }]">
          <el-input v-model="rej.opinion" type="textarea" :rows="3" maxlength="500" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rej.visible = false">取消</el-button>
        <el-button type="danger" :loading="rej.saving" @click="saveReject" plain>驳回</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="EcoTask">
import { listTask, getTask, createTask, assignTask, transferTask, acceptanceTask, rejectTask, overdueScanTask } from '@/api/trustspace/task';
import type { TsTaskBo, TsTaskDeliverableVo, TsTaskQuery, TsTaskReceiverBo, TsTaskVo, TaskAction } from '@/api/trustspace/task/types';
import { pillClass } from '@/enums/trustspace';
import { usePageList } from '@/hooks/trustspace';
import { parseTime } from '@/utils/ruoyi';
import type { FormInstance, FormRules } from 'element-plus';
import ReceiverPicker from './components/ReceiverPicker.vue';
import FilePreviewDrawer from './components/FilePreviewDrawer.vue';
import TaskDetailDialog from './components/TaskDetailDialog.vue';
import type { PreviewFile } from './components/FilePreviewDrawer.vue';
import SpaceBadge from '@/components/trustspace/SpaceBadge.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_task_type, ts_task_status, ts_priority } = toRefs<any>(proxy?.useDict('ts_task_type', 'ts_task_status', 'ts_priority'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const priorityTagClass = (p?: string) => (p === 'URGENT' || p === 'HIGH' ? 'ts-tag--danger' : p === 'MEDIUM' ? 'ts-tag--warning' : 'ts-tag--grey');
const receiverStatusLabel = (s?: string) => ({ PENDING_ACCEPT: '待受理', IN_PROGRESS: '进行中', SUBMITTED: '已提交', DONE: '已完成', REJECTED: '已驳回', TRANSFERRED: '已转交' })[s || ''] || s || '-';
const has = (row: TsTaskVo | undefined, a: TaskAction) => !!row?.actions?.includes(a);
const rowClass = ({ row }: { row: TsTaskVo }) => (row.overdue ? 'row-overdue' : '');
/** Q-7：进度以后端 progress（活跃受理人填报均值）为准；缺省回落状态映射 */
const progressOf = (r: TsTaskVo) => (typeof r.progress === 'number' ? r.progress : ((({ PENDING_ACCEPT: 0, IN_PROGRESS: 40, PENDING_ACCEPTANCE: 80, REJECTED: 60, DONE: 100, OVERDUE: 40 }) as Record<string, number>)[r.taskStatus] ?? 0));

// 页签（墨刀 047 状态）→ taskStatusList / overdueOnly
const tab = ref<string>('');
const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange } = usePageList<TsTaskQuery, TsTaskVo>({
  fetcher: (q) => listTask({ ...q, taskStatusList: tab.value && tab.value !== 'OVERDUE' ? [tab.value] : [], overdueOnly: tab.value === 'OVERDUE' ? true : undefined }),
  initialQuery: () => ({ keyword: '', taskTypes: [], taskStatusList: [], priorities: [], overdueOnly: false, mineOnly: false }),
  sortable: ['title', 'priority', 'deadline', 'taskStatus', 'createTime']
});
const onTabChange = () => search();
const handleReset = () => {
  tab.value = '';
  reset();
};
// 指标卡（墨刀 047）：进行中 / 待接收 / 待验收 / 已逾期（各一次 pageSize=1 计数）
const stats = reactive({ inProgress: 0, pending: 0, acceptance: 0, overdue: 0 });
const refreshStats = async () => {
  const cnt = async (p: Partial<TsTaskQuery>) => (await listTask({ pageNum: 1, pageSize: 1, ...p })).total || 0;
  [stats.inProgress, stats.pending, stats.acceptance, stats.overdue] = await Promise.all([
    cnt({ taskStatusList: ['IN_PROGRESS'] }), cnt({ taskStatusList: ['PENDING_ACCEPT'] }), cnt({ taskStatusList: ['PENDING_ACCEPTANCE'] }), cnt({ overdueOnly: true })
  ]);
};
const statCards = computed(() => [
  { key: 'IN_PROGRESS', label: '进行中任务', value: stats.inProgress, cls: 'text-primary', foot: '按期推进' },
  { key: 'PENDING_ACCEPT', label: '待接收', value: stats.pending, cls: '', foot: '已通知伙伴' },
  { key: 'PENDING_ACCEPTANCE', label: '待验收', value: stats.acceptance, cls: 'text-warning', foot: '伙伴已提交交付物' },
  { key: 'OVERDUE', label: '已逾期', value: stats.overdue, cls: 'text-danger', foot: '需催办 / 转交' }
]);

// ---------------------------------------------------------------- 逾期扫描（手动触发；定时任务每日 09:00 同逻辑，同日幂等）
const scanning = ref(false);
const runOverdueScan = async () => {
  try {
    await ElMessageBox.confirm('扫描截止已过且未完成的任务：置为「已逾期」并向受理人与分派人发送站内提醒（同一任务每天最多提醒一次）。是否继续？', '逾期扫描', { type: 'warning' });
  } catch {
    return;
  }
  scanning.value = true;
  try {
    const r = (await overdueScanTask()).data;
    ElMessage.success(`扫描 ${r.scanned} 条逾期任务：新标记 ${r.marked}，本次提醒 ${r.notified}，今日已提醒跳过 ${r.skipped}`);
    refreshAll();
  } finally {
    scanning.value = false;
  }
};

// ---------------------------------------------------------------- 详情（共用组件）
const detailRef = ref<InstanceType<typeof TaskDetailDialog>>();
const previewRef = ref<InstanceType<typeof FilePreviewDrawer>>();
/** 交付物 / 任务附件在线预览（图片 / PDF 内嵌，其他下载） */
const preview = (f: PreviewFile) => previewRef.value?.open(f);
const openDetail = (row: TsTaskVo) => detailRef.value?.open(row);
const onDetailAction = (name: TaskAction, task: TsTaskVo) => {
  if (name === 'assign') openAssign(task);
  else if (name === 'transfer') openTransfer(task);
  else if (name === 'acceptance') openAcceptance(task);
  else if (name === 'reject') openReject(task);
};
const refreshAll = async () => {
  await Promise.all([load(), refreshStats(), detailRef.value?.refresh()]);
};

// ---------------------------------------------------------------- 分派（两步）
const createRef = ref<FormInstance>();
const emptyCreate = (): TsTaskBo => ({ title: '', taskType: 'MATERIAL', priority: 'MEDIUM', deadline: undefined, description: '', refType: '', refName: '', receivers: [], attachmentOssIds: [] });
const create = reactive<{ visible: boolean; saving: boolean; step: number; data: TsTaskBo; attachments: string }>({ visible: false, saving: false, step: 0, data: emptyCreate(), attachments: '' });
const createRules: FormRules = {
  title: [{ required: true, message: '请输入任务名称', trigger: 'blur' }],
  taskType: [{ required: true, message: '请选择任务类型', trigger: 'change' }],
  priority: [{ required: true, message: '请选择优先级', trigger: 'change' }],
  deadline: [{ required: true, message: '请选择截止时间', trigger: 'change' }],
  description: [{ required: true, message: '请填写任务说明', trigger: 'blur' }],
  receivers: [{ validator: (_r, v, cb) => (v && v.length ? cb() : cb(new Error('至少选择一位受理人'))), trigger: 'change' }]
};
const openCreate = () => {
  create.data = emptyCreate();
  create.attachments = '';
  create.step = 0;
  create.visible = true;
};
const nextStep = async () => {
  await createRef.value?.validateField('receivers');
  create.step = 1;
};
const saveCreate = async () => {
  await createRef.value?.validate();
  create.saving = true;
  try {
    const ossIds = String(create.attachments || '').split(',').filter(Boolean).map(Number);
    await createTask({ ...create.data, refType: create.data.refType || undefined, refName: create.data.refName || undefined, attachmentOssIds: ossIds });
    ElMessage.success('任务已创建并分派');
    create.visible = false;
    refreshAll();
  } finally {
    create.saving = false;
  }
};

// ---------------------------------------------------------------- 追加分派 / 转交
const assignRef = ref<FormInstance>();
const assign = reactive<{ visible: boolean; saving: boolean; mode: 'assign' | 'transfer'; row?: TsTaskVo; fromReceiverId?: number; receivers: TsTaskReceiverBo[]; opinion: string }>({
  visible: false, saving: false, mode: 'assign', receivers: [], opinion: ''
});
const ensureFull = async (row: TsTaskVo) => (row.receivers && row.logs ? row : (await getTask(row.taskId)).data);
const openAssign = async (row: TsTaskVo) => {
  assign.row = await ensureFull(row);
  assign.mode = 'assign';
  assign.receivers = [];
  assign.fromReceiverId = undefined;
  assign.opinion = '';
  assign.visible = true;
};
const openTransfer = async (row: TsTaskVo) => {
  await openAssign(row);
  assign.mode = 'transfer';
};
const saveAssign = async () => {
  await assignRef.value?.validate();
  assign.saving = true;
  try {
    const bo = { taskId: assign.row!.taskId, receivers: assign.receivers, fromReceiverId: assign.fromReceiverId, opinion: assign.opinion || undefined };
    if (assign.mode === 'transfer') await transferTask(bo);
    else await assignTask(bo);
    ElMessage.success(assign.mode === 'transfer' ? '任务已转交' : '已追加受理人');
    assign.visible = false;
    refreshAll();
  } finally {
    assign.saving = false;
  }
};

// ---------------------------------------------------------------- 验收
const acc = reactive<{ visible: boolean; saving: boolean; row?: TsTaskVo; score: number; opinion: string }>({ visible: false, saving: false, score: 0, opinion: '' });
const openAcceptance = (row: TsTaskVo) => {
  acc.row = row;
  acc.score = 0;
  acc.opinion = '';
  acc.visible = true;
};
const saveAcceptance = async () => {
  acc.saving = true;
  try {
    await acceptanceTask({ taskId: acc.row!.taskId, score: acc.score > 0 ? acc.score : undefined, opinion: acc.opinion || undefined });
    ElMessage.success('验收通过');
    acc.visible = false;
    refreshAll();
  } finally {
    acc.saving = false;
  }
};

// ---------------------------------------------------------------- 驳回
const rejRef = ref<FormInstance>();
const rej = reactive<{ visible: boolean; saving: boolean; row?: TsTaskVo; candidates: TsTaskDeliverableVo[]; selected: TsTaskDeliverableVo[]; opinion: string }>({
  visible: false, saving: false, candidates: [], selected: [], opinion: ''
});
const openReject = async (row: TsTaskVo) => {
  const full = await ensureFull(row);
  rej.row = full;
  rej.candidates = (full.deliverables || []).filter((d) => d.status === 'SUBMITTED');
  rej.selected = [];
  rej.opinion = '';
  rej.visible = true;
};
const saveReject = async () => {
  await rejRef.value?.validate();
  rej.saving = true;
  try {
    await rejectTask({ taskId: rej.row!.taskId, deliverableIds: rej.selected.map((d) => d.deliverableId), opinion: rej.opinion });
    ElMessage.success('已驳回');
    rej.visible = false;
    refreshAll();
  } finally {
    rej.saving = false;
  }
};

onMounted(() => {
  load();
  refreshStats();
});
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
.ts-table-toolbar .el-divider--vertical { margin: 0 4px; }
.stat-card.is-active { border-color: var(--el-color-primary); }
.stat-card__unit { font-size: 13px; font-weight: 400; color: var(--el-text-color-secondary); margin-left: 4px; }
.stat-card__foot { font-size: 12px; color: var(--el-text-color-secondary); margin-top: 6px; }
.link { cursor: pointer; &:hover { color: var(--el-color-primary); } }
.text-danger { color: var(--el-color-danger); }
.text-warning { color: var(--el-color-warning); }
.text-primary { color: var(--el-color-primary); }
.ts-steps { margin-bottom: 16px; }
.mb-3 { margin-bottom: 12px; }
.mt-1 { margin-top: 4px; }
.ml-2 { margin-left: 8px; }
// 逾期行：红字（墨刀 047 / docs/11 规则），不整行底色
// R9 UA-20：逾期行不再整行红字 → 行首 3px 危险色条（与线索页逾期行一致），红色只留截止 + 状态标签
:deep(.row-overdue) td:first-child { position: relative; }
:deep(.row-overdue) td:first-child::before { content: ''; position: absolute; left: 0; top: 6px; bottom: 6px; width: 3px; border-radius: 2px; background: var(--el-color-danger); }
</style>
