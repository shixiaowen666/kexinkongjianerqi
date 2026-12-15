<!--
  标题：      spaceAdmin/eco/task/index.vue
  功能：      P20 任务协同（行业空间端 · 生态管理）
  说明：      任务列表（类型 / 状态 / 优先级 / 仅逾期筛选，逾期红标）+ 创建分派（伙伴仅 ACTIVE 可选，内部人员经 searchUserOptions）
              + 详情抽屉（受理人 / 交付物版本 / 任务附件 / 操作日志，附件与交付物可在线预览）+ 追加分派 / 转交 / 验收通过（评分）/ 逐项驳回（原因必填）
              + 「逾期扫描」手动触发（ts:task:scan；定时任务每日 09:00 同逻辑，同日幂等）
              + 受理人页签「查看伙伴门户主页」（ts:task:preview，仅 PARTNER 受理人；新标签打开 W2 门户 /space/{slug}/merchant?partnerId=）。
              接口 /trustspace/task/**；PAUSED / TERMINATED 伙伴由后端拒绝分派。
  当前版本：   2.0
  创建信息：   AI研发(W3) 2026-12-12
-->
<template>
  <div class="list-page p-4">
    <div class="page-head">
      <div>
        <div class="page-head__title">任务协同</div>
        <div class="page-head__desc">向生态伙伴或内部人员分派任务，跟踪受理、交付物版本与验收；截止已过且未完成的任务标红为「逾期」。</div>
      </div>
      <div>
        <el-button v-hasPermi="['ts:task:scan']" icon="AlarmClock" :loading="scanning" class="btn-overdue-scan" @click="runOverdueScan">逾期扫描</el-button>
        <el-button v-hasPermi="['ts:task:assign']" type="primary" icon="Plus" @click="openCreate">创建任务</el-button>
      </div>
    </div>

    <el-row :gutter="12" class="mb-4">
      <el-col v-for="s in statCards" :key="s.key" :span="6">
        <el-card shadow="never" class="stat-card" :class="{ 'stat-card--active': statusFilter === s.key }" @click="toggleStat(s.key)">
          <div class="stat-card__label">{{ s.label }}</div>
          <div class="stat-card__value" :class="s.cls">{{ s.value }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="query-card mb-4">
      <el-form :model="query" inline label-width="70px" @submit.prevent="search">
        <el-form-item label="关键字"><el-input v-model="query.keyword" placeholder="任务编号 / 标题" clearable style="width: 200px" @keyup.enter="search" /></el-form-item>
        <el-form-item label="类型">
          <el-select v-model="query.taskTypes" multiple collapse-tags clearable placeholder="全部" style="width: 170px">
            <el-option v-for="d in ts_task_type" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.taskStatusList" multiple collapse-tags clearable placeholder="全部" style="width: 170px">
            <el-option v-for="d in ts_task_status" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级">
          <el-select v-model="query.priorities" multiple collapse-tags clearable placeholder="全部" style="width: 130px">
            <el-option v-for="d in ts_priority" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label=" "><el-checkbox v-model="query.overdueOnly" @change="search">仅看逾期</el-checkbox></el-form-item>
        <el-form-item label=" "><el-checkbox v-model="query.mineOnly" @change="search">仅我分派</el-checkbox></el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" :loading="loading" @click="search">查询</el-button>
          <el-button icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <el-table v-loading="loading" :data="rows" border :row-class-name="rowClass" @sort-change="onSortChange">
        <el-table-column prop="taskNo" label="任务编号" width="170" fixed="left" />
        <el-table-column prop="title" label="任务标题" min-width="220" sortable="custom">
          <template #default="{ row }">
            <b class="link" @click="openDetail(row)">{{ row.title }}</b>
            <el-tag v-if="row.overdue" type="danger" size="small" effect="dark" class="ml-1">逾期</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="taskType" label="类型" width="100"><template #default="{ row }">{{ dictLabel(ts_task_type, row.taskType) }}</template></el-table-column>
        <el-table-column prop="priority" label="优先级" width="90" sortable="custom">
          <template #default="{ row }"><el-tag :type="priorityTag(row.priority)" size="small" effect="plain">{{ dictLabel(ts_priority, row.priority) }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="receiverNames" label="受理人" min-width="160" show-overflow-tooltip />
        <el-table-column prop="assignerName" label="分派人" width="90" />
        <el-table-column prop="deadline" label="截止时间" width="150" sortable="custom">
          <template #default="{ row }">
            <span :class="{ 'text-danger': row.overdue }">{{ parseTime(row.deadline, '{y}-{m}-{d} {h}:{i}') || '-' }}</span>
            <div v-if="row.daysLeft != null && !row.overdue && row.taskStatus !== 'DONE'" class="muted">剩 {{ row.daysLeft }} 天</div>
          </template>
        </el-table-column>
        <el-table-column prop="taskStatus" label="状态" width="100" sortable="custom">
          <template #default="{ row }"><span :class="pillClass(row.taskStatus)">{{ dictLabel(ts_task_status, row.taskStatus) }}</span></template>
        </el-table-column>
        <el-table-column prop="deliverableCount" label="交付物" width="70" align="center" />
        <el-table-column label="操作" width="230" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="openDetail(row)">详情</el-button>
            <el-button v-if="has(row, 'assign')" v-hasPermi="['ts:task:assign']" type="primary" link @click="openAssign(row)">追加</el-button>
            <el-button v-if="has(row, 'transfer')" v-hasPermi="['ts:task:transfer']" type="warning" link @click="openTransfer(row)">转交</el-button>
            <el-button v-if="has(row, 'acceptance')" v-hasPermi="['ts:task:pass']" type="success" link @click="openAcceptance(row)">验收</el-button>
            <el-button v-if="has(row, 'reject')" v-hasPermi="['ts:task:reject']" type="danger" link @click="openReject(row)">驳回</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </el-card>

    <!-- 详情抽屉 -->
    <el-drawer v-model="detail.visible" :title="detail.data?.title || '任务详情'" size="860px" destroy-on-close>
      <template v-if="detail.data">
        <el-descriptions :column="3" border size="small" class="mb-3">
          <el-descriptions-item label="任务编号">{{ detail.data.taskNo }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ dictLabel(ts_task_type, detail.data.taskType) }}</el-descriptions-item>
          <el-descriptions-item label="优先级"><el-tag :type="priorityTag(detail.data.priority)" size="small" effect="plain">{{ dictLabel(ts_priority, detail.data.priority) }}</el-tag></el-descriptions-item>
          <el-descriptions-item label="状态"><span :class="pillClass(detail.data.taskStatus)">{{ dictLabel(ts_task_status, detail.data.taskStatus) }}</span><el-tag v-if="detail.data.overdue" type="danger" size="small" effect="dark" class="ml-1">逾期</el-tag></el-descriptions-item>
          <el-descriptions-item label="截止时间"><span :class="{ 'text-danger': detail.data.overdue }">{{ parseTime(detail.data.deadline) || '-' }}</span></el-descriptions-item>
          <el-descriptions-item label="分派人">{{ detail.data.assignerName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="关联对象" :span="3">{{ detail.data.refType ? `${detail.data.refType} · ${detail.data.refName || detail.data.refId}` : '-' }}</el-descriptions-item>
          <el-descriptions-item label="任务说明" :span="3"><div class="pre-wrap">{{ detail.data.description || '-' }}</div></el-descriptions-item>
        </el-descriptions>
        <el-tabs v-model="detail.tab">
          <el-tab-pane label="受理人" name="receivers">
            <el-table :data="detail.data.receivers || []" border size="small">
              <el-table-column prop="receiverName" label="受理人" min-width="120" />
              <el-table-column prop="receiverType" label="类型" width="80"><template #default="{ row }">{{ row.receiverType === 'PARTNER' ? '伙伴' : '内部' }}</template></el-table-column>
              <el-table-column prop="partnerName" label="所属伙伴" min-width="160"><template #default="{ row }">{{ row.partnerName || '-' }}</template></el-table-column>
              <el-table-column prop="status" label="状态" width="100"><template #default="{ row }"><span :class="pillClass(row.status)">{{ receiverStatusLabel(row.status) }}</span></template></el-table-column>
              <el-table-column prop="acceptTime" label="受理时间" width="140"><template #default="{ row }">{{ parseTime(row.acceptTime, '{y}-{m}-{d} {h}:{i}') || '-' }}</template></el-table-column>
              <el-table-column prop="submitTime" label="提交时间" width="140"><template #default="{ row }">{{ parseTime(row.submitTime, '{y}-{m}-{d} {h}:{i}') || '-' }}</template></el-table-column>
              <el-table-column label="操作" width="150" align="center">
                <template #default="{ row }">
                  <el-button v-if="row.receiverType === 'PARTNER' && row.partnerId" v-hasPermi="['ts:task:preview']" type="primary" link icon="Link" class="btn-portal-preview" @click="openPartnerPortal(row)">查看伙伴门户主页</el-button>
                  <span v-else class="muted">-</span>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane :label="`交付物（${detail.data.deliverables?.length || 0}）`" name="deliverables">
            <el-table :data="detail.data.deliverables || []" border size="small">
              <el-table-column prop="versionNo" label="版本" width="70" align="center"><template #default="{ row }">v{{ row.versionNo }}</template></el-table-column>
              <el-table-column prop="fileName" label="文件" min-width="220">
                <template #default="{ row }"><b class="link" @click="preview(row)">{{ row.fileName }}</b></template>
              </el-table-column>
              <el-table-column label="预览" width="110" align="center">
                <template #default="{ row }">
                  <el-button v-hasPermi="['ts:task:viewDeliverable']" type="primary" link icon="View" class="btn-preview" @click="preview(row)">预览</el-button>
                </template>
              </el-table-column>
              <el-table-column prop="receiverName" label="提交人" width="100" />
              <el-table-column prop="status" label="状态" width="90"><template #default="{ row }"><span :class="pillClass(row.status)">{{ dictLabel(ts_deliverable_status, row.status) }}</span></template></el-table-column>
              <el-table-column prop="uploadTime" label="上传时间" width="140"><template #default="{ row }">{{ parseTime(row.uploadTime, '{y}-{m}-{d} {h}:{i}') }}</template></el-table-column>
              <el-table-column prop="rejectReason" label="驳回原因" min-width="160" show-overflow-tooltip><template #default="{ row }">{{ row.rejectReason || '-' }}</template></el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane :label="`任务附件（${detail.data.attachments?.length || 0}）`" name="attachments">
            <el-table :data="detail.data.attachments || []" border size="small">
              <el-table-column prop="fileName" label="文件" min-width="240"><template #default="{ row }"><b class="link" @click="preview(row)">{{ row.fileName }}</b></template></el-table-column>
              <el-table-column prop="fileSuffix" label="类型" width="80"><template #default="{ row }">{{ (row.fileSuffix || '').replace('.', '').toUpperCase() || '-' }}</template></el-table-column>
              <el-table-column prop="fileSize" label="大小" width="100"><template #default="{ row }">{{ row.fileSize ? `${Math.max(1, Math.round(row.fileSize / 1024))} KB` : '-' }}</template></el-table-column>
              <el-table-column label="操作" width="110" align="center"><template #default="{ row }"><el-button type="primary" link icon="View" class="btn-preview" @click="preview(row)">预览</el-button></template></el-table-column>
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
        <el-button v-if="has(detail.data, 'assign')" v-hasPermi="['ts:task:assign']" @click="openAssign(detail.data!)">追加分派</el-button>
        <el-button v-if="has(detail.data, 'transfer')" v-hasPermi="['ts:task:transfer']" type="warning" @click="openTransfer(detail.data!)">转交</el-button>
        <el-button v-if="has(detail.data, 'acceptance')" v-hasPermi="['ts:task:pass']" type="success" @click="openAcceptance(detail.data!)">验收通过</el-button>
        <el-button v-if="has(detail.data, 'reject')" v-hasPermi="['ts:task:reject']" type="danger" @click="openReject(detail.data!)">驳回</el-button>
      </template>
    </el-drawer>

    <!-- 创建任务 -->
    <el-dialog v-model="create.visible" title="创建并分派任务" width="720px" destroy-on-close>
      <el-form ref="createRef" :model="create.data" :rules="createRules" label-width="90px">
        <el-form-item label="任务标题" prop="title"><el-input v-model="create.data.title" maxlength="60" show-word-limit /></el-form-item>
        <el-row :gutter="12">
          <el-col :span="8"><el-form-item label="任务类型" prop="taskType"><el-select v-model="create.data.taskType" style="width: 100%"><el-option v-for="d in ts_task_type" :key="d.value" :label="d.label" :value="d.value" /></el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="优先级" prop="priority"><el-select v-model="create.data.priority" style="width: 100%"><el-option v-for="d in ts_priority" :key="d.value" :label="d.label" :value="d.value" /></el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="截止时间" prop="deadline"><el-date-picker v-model="create.data.deadline" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" :disabled-date="(d: Date) => d.getTime() < Date.now() - 86400000" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="关联对象">
          <el-input v-model="create.data.refName" placeholder="可选：关联的产品 / 申请 / 订单名称" style="width: 60%" />
          <el-input v-model="create.data.refType" placeholder="类型" style="width: 38%; margin-left: 2%" />
        </el-form-item>
        <el-form-item label="任务说明" prop="description"><el-input v-model="create.data.description" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item>
        <el-form-item label="受理人" prop="receivers">
          <receiver-picker v-model="create.data.receivers" />
        </el-form-item>
        <el-form-item label="附件"><file-upload v-model="create.attachments" :limit="5" :file-size="20" :file-type="['pdf', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'png', 'jpg']" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="create.visible = false">取消</el-button>
        <el-button type="primary" :loading="create.saving" @click="saveCreate">创建并分派</el-button>
      </template>
    </el-dialog>

    <!-- 追加分派 / 转交 -->
    <el-dialog v-model="assign.visible" :title="assign.mode === 'transfer' ? '转交任务' : '追加分派'" width="620px" destroy-on-close>
      <el-form ref="assignRef" :model="assign" label-width="90px">
        <el-form-item label="任务">{{ assign.row?.taskNo }} · {{ assign.row?.title }}</el-form-item>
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
    <el-dialog v-model="acc.visible" title="验收通过" width="520px" destroy-on-close>
      <el-form label-width="90px">
        <el-form-item label="任务">{{ acc.row?.taskNo }} · {{ acc.row?.title }}</el-form-item>
        <el-form-item label="伙伴评分"><el-rate v-model="acc.score" :max="5" allow-half show-score /><span class="muted ml-2">0 分表示不评分</span></el-form-item>
        <el-form-item label="验收意见"><el-input v-model="acc.opinion" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="acc.visible = false">取消</el-button>
        <el-button type="success" :loading="acc.saving" @click="saveAcceptance">通过</el-button>
      </template>
    </el-dialog>

    <file-preview-drawer ref="previewRef" />

    <!-- 驳回 -->
    <el-dialog v-model="rej.visible" title="驳回交付物" width="620px" destroy-on-close>
      <el-form ref="rejRef" :model="rej" label-width="90px">
        <el-form-item label="任务">{{ rej.row?.taskNo }} · {{ rej.row?.title }}</el-form-item>
        <el-form-item label="驳回范围">
          <el-table :data="rej.candidates" border size="small" @selection-change="(v: TsTaskDeliverableVo[]) => (rej.selected = v)">
            <el-table-column type="selection" width="40" />
            <el-table-column prop="versionNo" label="版本" width="60"><template #default="{ row }">v{{ row.versionNo }}</template></el-table-column>
            <el-table-column prop="fileName" label="文件" min-width="200" />
            <el-table-column prop="receiverName" label="提交人" width="100" />
          </el-table>
          <div class="muted mt-1">不勾选 = 驳回当前全部待验收交付物。</div>
        </el-form-item>
        <el-form-item label="驳回原因" prop="opinion" :rules="[{ required: true, message: '驳回原因必填', trigger: 'blur' }]">
          <el-input v-model="rej.opinion" type="textarea" :rows="3" maxlength="500" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rej.visible = false">取消</el-button>
        <el-button type="danger" :loading="rej.saving" @click="saveReject">驳回</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="EcoTask">
import { listTask, getTask, createTask, assignTask, transferTask, acceptanceTask, rejectTask, overdueScanTask } from '@/api/trustspace/task';
import type { TsTaskBo, TsTaskDeliverableVo, TsTaskQuery, TsTaskReceiverBo, TsTaskReceiverVo, TsTaskVo, TaskAction } from '@/api/trustspace/task/types';
import { pillClass } from '@/enums/trustspace';
import { usePageList } from '@/hooks/trustspace';
import { parseTime } from '@/utils/ruoyi';
import type { FormInstance, FormRules } from 'element-plus';
import ReceiverPicker from './components/ReceiverPicker.vue';
import FilePreviewDrawer from './components/FilePreviewDrawer.vue';
import type { PreviewFile } from './components/FilePreviewDrawer.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_task_type, ts_task_status, ts_priority, ts_deliverable_status } = toRefs<any>(proxy?.useDict('ts_task_type', 'ts_task_status', 'ts_priority', 'ts_deliverable_status'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const priorityTag = (p?: string) => (p === 'URGENT' || p === 'HIGH' ? 'danger' : p === 'MEDIUM' ? 'warning' : 'info');
const receiverStatusLabel = (s?: string) => ({ PENDING_ACCEPT: '待受理', IN_PROGRESS: '进行中', SUBMITTED: '已提交', DONE: '已完成', REJECTED: '已驳回', TRANSFERRED: '已转交' })[s || ''] || s || '-';
const actionLabel = (a?: string) => ({ CREATE: '创建', ASSIGN: '分派', TRANSFER: '转交', ACCEPT: '受理', UPLOAD: '上传交付物', SUBMIT: '提交验收', PASS: '验收通过', REJECT: '驳回', OVERDUE: '逾期' })[a || ''] || a || '-';
const has = (row: TsTaskVo | undefined, a: TaskAction) => !!row?.actions?.includes(a);
const rowClass = ({ row }: { row: TsTaskVo }) => (row.overdue ? 'row-overdue' : '');

const statusFilter = ref<string>('');
const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange } = usePageList<TsTaskQuery, TsTaskVo>({
  fetcher: (q) => listTask({ ...q, taskStatusList: statusFilter.value ? [statusFilter.value] : q.taskStatusList, overdueOnly: statusFilter.value === 'OVERDUE' ? true : q.overdueOnly }),
  initialQuery: () => ({ keyword: '', taskTypes: [], taskStatusList: [], priorities: [], overdueOnly: false, mineOnly: false }),
  sortable: ['title', 'priority', 'deadline', 'taskStatus', 'createTime']
});
const statCards = computed(() => {
  const c = (k: string) => rows.value.filter((r) => r.taskStatus === k).length;
  return [
    { key: 'PENDING_ACCEPT', label: '待受理', value: c('PENDING_ACCEPT'), cls: '' },
    { key: 'IN_PROGRESS', label: '进行中', value: c('IN_PROGRESS'), cls: 'text-primary' },
    { key: 'PENDING_ACCEPTANCE', label: '待验收', value: c('PENDING_ACCEPTANCE'), cls: 'text-warning' },
    { key: 'OVERDUE', label: '逾期', value: rows.value.filter((r) => r.overdue).length, cls: 'text-danger' }
  ];
});
// ---------------------------------------------------------------- 查看伙伴门户主页（2306 按钮 10 · ts:task:preview，语义：跳 W2 门户数商主页）
/** 新标签打开 /space/{slug}/merchant?partnerId=&id=（slug = 任务所属空间 space_code 小写；W2 数商页以 query.id 直开主页抽屉，同时带 partnerId 便于留痕/对账） */
const openPartnerPortal = (r: TsTaskReceiverVo) => {
  const slug = (detail.data?.spaceCode || '').toLowerCase();
  if (!slug) {
    ElMessage.warning('该任务未关联行业空间，无法打开门户');
    return;
  }
  const url = `${import.meta.env.BASE_URL || '/'}space/${slug}/merchant?partnerId=${r.partnerId}&id=${r.partnerId}`.replace(/\/{2,}/g, '/');
  window.open(url, '_blank', 'noopener');
};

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
    load();
  } finally {
    scanning.value = false;
  }
};

const toggleStat = (k: string) => {
  statusFilter.value = statusFilter.value === k ? '' : k;
  search();
};
const handleReset = () => {
  statusFilter.value = '';
  reset();
};

// ---------------------------------------------------------------- 详情
const detail = reactive<{ visible: boolean; tab: string; data?: TsTaskVo }>({ visible: false, tab: 'receivers' });
const previewRef = ref<InstanceType<typeof FilePreviewDrawer>>();
/** 交付物 / 任务附件在线预览（图片 / PDF 内嵌，其他下载） */
const preview = (f: PreviewFile) => previewRef.value?.open(f);
const openDetail = async (row: TsTaskVo) => {
  detail.data = (await getTask(row.taskId)).data;
  detail.tab = 'receivers';
  detail.visible = true;
};
const refreshAll = async () => {
  await load();
  if (detail.visible && detail.data) detail.data = (await getTask(detail.data.taskId)).data;
};

// ---------------------------------------------------------------- 创建
const createRef = ref<FormInstance>();
const emptyCreate = (): TsTaskBo => ({ title: '', taskType: 'MATERIAL', priority: 'MEDIUM', deadline: undefined, description: '', refType: '', refName: '', receivers: [], attachmentOssIds: [] });
const create = reactive<{ visible: boolean; saving: boolean; data: TsTaskBo; attachments: string }>({ visible: false, saving: false, data: emptyCreate(), attachments: '' });
const createRules: FormRules = {
  title: [{ required: true, message: '请输入任务标题', trigger: 'blur' }],
  taskType: [{ required: true, message: '请选择任务类型', trigger: 'change' }],
  priority: [{ required: true, message: '请选择优先级', trigger: 'change' }],
  deadline: [{ required: true, message: '请选择截止时间', trigger: 'change' }],
  description: [{ required: true, message: '请填写任务说明', trigger: 'blur' }],
  receivers: [{ validator: (_r, v, cb) => (v && v.length ? cb() : cb(new Error('至少选择一位受理人'))), trigger: 'change' }]
};
const openCreate = () => {
  create.data = emptyCreate();
  create.attachments = '';
  create.visible = true;
};
const saveCreate = async () => {
  await createRef.value?.validate();
  create.saving = true;
  try {
    const ossIds = String(create.attachments || '').split(',').filter(Boolean).map(Number);
    await createTask({ ...create.data, refType: create.data.refType || undefined, refName: create.data.refName || undefined, attachmentOssIds: ossIds });
    ElMessage.success('任务已创建并分派');
    create.visible = false;
    load();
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

onMounted(load);
</script>

<style scoped lang="scss">
.page-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px;
  &__title { font-size: 18px; font-weight: 600; }
  &__desc { color: var(--el-text-color-secondary); font-size: 13px; margin-top: 4px; }
}
.stat-card { cursor: pointer; &--active { border-color: var(--el-color-primary); }
  &__label { color: var(--el-text-color-secondary); font-size: 13px; }
  &__value { font-size: 24px; font-weight: 600; margin-top: 4px; }
}
.link { color: var(--el-color-primary); cursor: pointer; }
.muted { color: var(--el-text-color-secondary); font-size: 12px; }
.text-danger { color: var(--el-color-danger); }
.text-warning { color: var(--el-color-warning); }
.text-primary { color: var(--el-color-primary); }
.pre-wrap { white-space: pre-wrap; }
:deep(.row-overdue) td { background: var(--el-color-danger-light-9) !important; }
</style>
