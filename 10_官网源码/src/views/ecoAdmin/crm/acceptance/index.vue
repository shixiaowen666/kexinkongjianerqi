<!--
  标题：      ecoAdmin/crm/acceptance/index.vue
  功能：      P15 交付与结项（生态管理端 · 商机管理）：待验收 / 待结项 / 已完成 队列；部门负责人（ts_dept_leader）/ 管理员 确认弹窗（通过 / 不通过，不通过意见必填）；
              已结项 / 已终止 只读查看（交付物 / 验收记录）。
  说明：      数据来源 /trustspace/project/**（quick=ACCEPTING 待确认；statusList=DELIVERED/CLOSED/TERMINATED 已完成）；
              确认接口 acceptance/confirm 与 close/confirm 由后端按 CrmScope 收口（本部门或管理员；发起人≠确认人）。?projectId= 直接打开确认弹窗。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-12
-->
<template>
  <div class="list-page p-4">
    <div class="page-head">
      <div>
        <div class="page-head__title">交付与结项</div>
        <div class="page-head__desc">项目负责人发起验收 / 结项后由部门负责人确认：验收通过 → 已交付；结项通过 → 已结项并归档只读。</div>
      </div>
    </div>

    <el-row :gutter="16" class="mb-4">
      <el-col :span="6"><div class="stat-card stat-card--clickable" :class="{ 'stat-card--active': tab === 'accept' }" @click="switchTab('accept')"><div class="stat-card__label">待验收确认</div><div class="stat-card__value">{{ stats.accept }}</div><div class="stat-card__hint">acceptance_status = PENDING</div></div></el-col>
      <el-col :span="6"><div class="stat-card stat-card--clickable" :class="{ 'stat-card--active': tab === 'close' }" @click="switchTab('close')"><div class="stat-card__label">待结项确认</div><div class="stat-card__value">{{ stats.close }}</div><div class="stat-card__hint">acceptance_status = CLOSING</div></div></el-col>
      <el-col :span="6"><div class="stat-card stat-card--clickable" :class="{ 'stat-card--active': tab === 'delivered' }" @click="switchTab('delivered')"><div class="stat-card__label">已交付待结项</div><div class="stat-card__value">{{ stats.delivered }}</div><div class="stat-card__hint">DELIVERED</div></div></el-col>
      <el-col :span="6"><div class="stat-card stat-card--clickable" :class="{ 'stat-card--active': tab === 'done' }" @click="switchTab('done')"><div class="stat-card__label">已结项 / 已终止</div><div class="stat-card__value">{{ stats.done }}</div><div class="stat-card__hint">只读归档</div></div></el-col>
    </el-row>

    <el-card shadow="never" class="query-card mb-4">
      <el-form :model="query" inline label-width="70px" @submit.prevent="search">
        <el-form-item label="关键字"><el-input v-model="query.keyword" placeholder="项目 / 客户 / 编号 / 订单号" clearable maxlength="50" style="width: 220px" @keyup.enter="search" /></el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" :loading="loading" @click="search">查询</el-button>
          <el-button icon="Refresh" @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <div class="table-toolbar"><b>{{ TAB_TITLE[tab] }}</b><span class="text-xs text-gray-400 ml-2">共 {{ total }} 条</span></div>
      <el-table v-loading="loading" :data="rows" border>
        <el-table-column label="项目" min-width="240" fixed="left">
          <template #default="{ row }"><b class="link" @click="openDetail(row)">{{ row.projectName }}</b><div class="text-xs text-gray-400">{{ row.projectNo }} · 订单 {{ row.orderNo }}</div></template>
        </el-table-column>
        <el-table-column prop="customerName" label="客户" min-width="150" show-overflow-tooltip />
        <el-table-column label="状态" width="100"><template #default="{ row }"><span :class="pillClass(row.projectStatus)">{{ dictLabel(ts_project_status, row.projectStatus) }}</span></template></el-table-column>
        <el-table-column label="申请类型" width="100"><template #default="{ row }">{{ row.acceptanceStatus === 'PENDING' ? '验收' : row.acceptanceStatus === 'CLOSING' ? '结项' : '—' }}</template></el-table-column>
        <el-table-column label="进度 / 里程碑" width="170"><template #default="{ row }"><el-progress :percentage="row.progress" :stroke-width="6" style="width: 100px; display: inline-block" /> <span class="text-xs text-gray-400">{{ row.milestoneDone }}/{{ row.milestoneTotal }}</span></template></el-table-column>
        <el-table-column prop="signAmount" label="签约金额(元)" width="130" align="right"><template #default="{ row }">{{ fmtAmount(row.signAmount) }}</template></el-table-column>
        <el-table-column label="计划结束" width="120"><template #default="{ row }"><span :class="{ 'text-red-500': row.overdue }">{{ row.planEndDate }}</span></template></el-table-column>
        <el-table-column label="负责人" width="110"><template #default="{ row }">{{ row.ownerName }}<div class="text-xs text-gray-400">{{ row.ownerDeptName || '' }}</div></template></el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
            <el-button v-if="row.canConfirm" v-hasPermi="['ts:projectClose:confirm']" link type="success" @click="openConfirm(row)">确认{{ row.acceptanceStatus === 'PENDING' ? '验收' : '结项' }}</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </el-card>

    <!-- 确认弹窗 -->
    <el-dialog v-model="confirm.visible" :title="`确认${confirm.isClose ? '结项' : '验收'} · ${confirm.data?.projectNo || ''}`" width="820px" destroy-on-close append-to-body>
      <div v-loading="confirm.loading">
        <template v-if="confirm.data">
          <el-descriptions :column="3" border size="small" class="mb-3">
            <el-descriptions-item label="项目" :span="2">{{ confirm.data.projectName }}</el-descriptions-item>
            <el-descriptions-item label="状态"><span :class="pillClass(confirm.data.projectStatus)">{{ dictLabel(ts_project_status, confirm.data.projectStatus) }}</span></el-descriptions-item>
            <el-descriptions-item label="客户">{{ confirm.data.customerName }}</el-descriptions-item>
            <el-descriptions-item label="负责人">{{ confirm.data.ownerName }}</el-descriptions-item>
            <el-descriptions-item label="签约金额">{{ fmtAmount(confirm.data.signAmount) }} 元</el-descriptions-item>
            <el-descriptions-item label="计划周期" :span="2">{{ confirm.data.planStartDate }} ~ {{ confirm.data.planEndDate }}</el-descriptions-item>
            <el-descriptions-item label="进度 / 里程碑">{{ confirm.data.progress }}% · {{ confirm.data.milestoneDone }}/{{ confirm.data.milestoneTotal }}</el-descriptions-item>
            <el-descriptions-item label="发起说明" :span="3">{{ pendingRecord?.opinion || '—' }}<span class="text-xs text-gray-400 ml-2">{{ pendingRecord?.initiateUserName }} · {{ fmtTime(pendingRecord?.initiateTime) }}</span></el-descriptions-item>
            <el-descriptions-item label="交付内容" :span="3"><div class="pre-wrap">{{ confirm.data.deliveryContent }}</div></el-descriptions-item>
          </el-descriptions>
          <div class="mb-1 font-600">交付物（{{ confirm.data.deliverables?.length || 0 }}）</div>
          <el-table :data="confirm.data.deliverables" size="small" border class="mb-3" max-height="200">
            <el-table-column label="类型" width="90"><template #default="{ row }">{{ dictLabel(ts_project_deliverable_type, row.deliverableType) }}</template></el-table-column>
            <el-table-column prop="title" label="标题" min-width="160" />
            <el-table-column label="版本" width="60" align="center"><template #default="{ row }">v{{ row.version }}</template></el-table-column>
            <el-table-column label="文件" min-width="140"><template #default="{ row }"><el-link v-if="row.url" type="primary" :href="row.url" target="_blank">{{ row.fileName || '下载' }}</el-link><span v-else class="text-gray-400">{{ row.description || '—' }}</span></template></el-table-column>
            <el-table-column label="上传" width="160"><template #default="{ row }">{{ row.uploadUserName }} · {{ fmtTime(row.uploadTime) }}</template></el-table-column>
          </el-table>
          <div class="mb-1 font-600">最近周报</div>
          <div v-if="confirm.data.weeklies?.length" class="text-sm text-gray-600 mb-3">{{ confirm.data.weeklies[0].yearWeek }} · {{ confirm.data.weeklies[0].progress }}% · {{ confirm.data.weeklies[0].doneContent }}</div>
          <div v-else class="text-sm text-gray-400 mb-3">无周报</div>
          <el-form v-if="confirm.data.canConfirm" :model="confirm" label-width="80px">
            <el-form-item label="确认意见"><el-input v-model="confirm.opinion" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="不通过时必填" /></el-form-item>
          </el-form>
          <el-alert v-else type="info" :closable="false" show-icon title="仅本部门负责人或管理员可确认，且发起人不能自确认。" />
        </template>
      </div>
      <template #footer>
        <el-button @click="confirm.visible = false">关闭</el-button>
        <template v-if="confirm.data?.canConfirm">
          <el-button type="danger" :loading="confirm.saving" @click="doConfirm(false)">不通过</el-button>
          <el-button type="success" :loading="confirm.saving" @click="doConfirm(true)">通过</el-button>
        </template>
      </template>
    </el-dialog>

    <!-- 只读详情 -->
    <el-drawer v-model="detail.visible" size="760px" destroy-on-close>
      <template #header><div class="flex items-center gap-2"><b class="text-base">{{ detail.data?.projectName }}</b><span v-if="detail.data" :class="pillClass(detail.data.projectStatus)">{{ dictLabel(ts_project_status, detail.data.projectStatus) }}</span></div></template>
      <div v-loading="detail.loading">
        <template v-if="detail.data">
          <el-descriptions :column="2" border size="small" class="mb-3">
            <el-descriptions-item label="项目编号">{{ detail.data.projectNo }}</el-descriptions-item>
            <el-descriptions-item label="客户">{{ detail.data.customerName }}</el-descriptions-item>
            <el-descriptions-item label="订单 / 金额">{{ detail.data.orderNo }} · {{ fmtAmount(detail.data.signAmount) }} 元</el-descriptions-item>
            <el-descriptions-item label="负责人">{{ detail.data.ownerName }}（{{ detail.data.ownerDeptName || '—' }}）</el-descriptions-item>
            <el-descriptions-item label="计划 / 实际">{{ detail.data.planStartDate }} ~ {{ detail.data.planEndDate }} / {{ detail.data.actualEndDate || '—' }}</el-descriptions-item>
            <el-descriptions-item label="结项">{{ fmtTime(detail.data.closeTime) }} {{ detail.data.closeDesc || '' }}</el-descriptions-item>
          </el-descriptions>
          <div class="mb-1 font-600">验收 / 结项记录</div>
          <el-table :data="detail.data.acceptances" size="small" border class="mb-3">
            <el-table-column label="类型" width="70"><template #default="{ row }">{{ row.acceptanceType === 'ACCEPT' ? '验收' : '结项' }}</template></el-table-column>
            <el-table-column label="发起" width="190"><template #default="{ row }">{{ row.initiateUserName }} · {{ fmtTime(row.initiateTime) }}</template></el-table-column>
            <el-table-column label="结果" width="80"><template #default="{ row }"><span v-if="row.result" :class="pillClass(row.result === 'PASS' ? 'APPROVED' : 'REJECTED')">{{ row.result === 'PASS' ? '通过' : '不通过' }}</span><span v-else :class="pillClass('PENDING')">待确认</span></template></el-table-column>
            <el-table-column label="确认" width="190"><template #default="{ row }"><template v-if="row.confirmTime">{{ row.confirmUserName }} · {{ fmtTime(row.confirmTime) }}</template><span v-else class="text-gray-300">—</span></template></el-table-column>
            <el-table-column prop="opinion" label="意见" min-width="140" show-overflow-tooltip />
          </el-table>
          <div class="mb-1 font-600">交付物</div>
          <el-table :data="detail.data.deliverables" size="small" border>
            <el-table-column label="类型" width="90"><template #default="{ row }">{{ dictLabel(ts_project_deliverable_type, row.deliverableType) }}</template></el-table-column>
            <el-table-column prop="title" label="标题" min-width="160" />
            <el-table-column label="版本" width="60" align="center"><template #default="{ row }">v{{ row.version }}</template></el-table-column>
            <el-table-column label="文件" min-width="140"><template #default="{ row }"><el-link v-if="row.url" type="primary" :href="row.url" target="_blank">{{ row.fileName || '下载' }}</el-link><span v-else class="text-gray-400">{{ row.description || '—' }}</span></template></el-table-column>
          </el-table>
        </template>
      </div>
      <template #footer>
        <el-button @click="detail.visible = false">关闭</el-button>
        <el-button type="primary" plain @click="router.push({ path: '/eco-admin/crm/project', query: { projectId: String(detail.data!.projectId) } })">在项目管理中查看</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts" name="CrmAcceptance">
import { confirmAcceptance, confirmClose, getProject, listProject } from '@/api/trustspace/project';
import type { TsProjectQuery, TsProjectVo } from '@/api/trustspace/project/types';
import { pillClass } from '@/enums/trustspace';
import { usePageList } from '@/hooks/trustspace';
import { fmtAmount, fmtTime } from '@/utils/trustspace/format';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();
const { ts_project_status, ts_project_deliverable_type } = toRefs<any>(proxy?.useDict('ts_project_status', 'ts_project_deliverable_type'));
const dictLabel = (dict: any[] | undefined, v?: string | null) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';

type Tab = 'accept' | 'close' | 'delivered' | 'done';
const TAB_TITLE: Record<Tab, string> = { accept: '待验收确认', close: '待结项确认', delivered: '已交付（待发起结项）', done: '已结项 / 已终止' };
const tab = ref<Tab>('accept');
const stats = reactive({ accept: 0, close: 0, delivered: 0, done: 0 });

const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset } = usePageList<TsProjectQuery, TsProjectVo>({
  fetcher: (q) => listProject(tabParams(q)),
  initialQuery: () => ({ keyword: '' }),
  pageSize: 20,
  immediate: false
});
const tabParams = (q: TsProjectQuery): TsProjectQuery => {
  const base: TsProjectQuery = { pageNum: q.pageNum, pageSize: q.pageSize, keyword: q.keyword };
  if (tab.value === 'accept') return { ...base, quick: 'ACCEPTING', statusList: ['IN_PROGRESS', 'DELAYED'] };
  if (tab.value === 'close') return { ...base, quick: 'ACCEPTING', statusList: ['DELIVERED'] };
  if (tab.value === 'delivered') return { ...base, statusList: ['DELIVERED'] };
  return { ...base, statusList: ['CLOSED', 'TERMINATED'] };
};
const loadStats = async () => {
  const [a, c, d, f] = await Promise.all([
    listProject({ pageNum: 1, pageSize: 1, quick: 'ACCEPTING', statusList: ['IN_PROGRESS', 'DELAYED'] }),
    listProject({ pageNum: 1, pageSize: 1, quick: 'ACCEPTING', statusList: ['DELIVERED'] }),
    listProject({ pageNum: 1, pageSize: 1, statusList: ['DELIVERED'] }),
    listProject({ pageNum: 1, pageSize: 1, statusList: ['CLOSED', 'TERMINATED'] })
  ]);
  stats.accept = a.total; stats.close = c.total; stats.delivered = d.total; stats.done = f.total;
};
const load = () => Promise.all([rawLoad(), loadStats()]);
const search = () => Promise.all([rawSearch(), loadStats()]);
const switchTab = (t: Tab) => { tab.value = t; rawSearch(); };

// ---------------------------------------------------------------- 确认
const confirm = reactive<{ visible: boolean; loading: boolean; saving: boolean; isClose: boolean; opinion: string; data?: TsProjectVo }>({ visible: false, loading: false, saving: false, isClose: false, opinion: '' });
const pendingRecord = computed(() => confirm.data?.acceptances?.find((a) => !a.result));
const openConfirm = async (row: TsProjectVo | { projectId: number | string }) => {
  confirm.visible = true;
  confirm.loading = true;
  confirm.opinion = '';
  try {
    confirm.data = (await getProject(row.projectId)).data;
    confirm.isClose = confirm.data.acceptanceStatus === 'CLOSING';
  } finally { confirm.loading = false; }
};
const doConfirm = async (pass: boolean) => {
  if (!pass && !confirm.opinion.trim()) return ElMessage.warning('不通过时请填写意见');
  if (pass) {
    try {
      await ElMessageBox.confirm(confirm.isClose ? '确认结项后项目将归档并转为只读，是否继续？' : '确认验收通过后项目进入「已交付」，是否继续？', '确认', { type: 'warning' });
    } catch { return; }
  }
  confirm.saving = true;
  try {
    const bo = { projectId: confirm.data!.projectId, result: (pass ? 'PASS' : 'REJECT') as 'PASS' | 'REJECT', opinion: confirm.opinion || undefined };
    await (confirm.isClose ? confirmClose(bo) : confirmAcceptance(bo));
    ElMessage.success(pass ? (confirm.isClose ? '已结项' : '验收已通过') : '已退回');
    confirm.visible = false;
    load();
  } finally { confirm.saving = false; }
};

// ---------------------------------------------------------------- 只读详情
const detail = reactive<{ visible: boolean; loading: boolean; data?: TsProjectVo }>({ visible: false, loading: false });
const openDetail = async (row: TsProjectVo) => {
  if (row.canConfirm) return openConfirm(row);
  detail.visible = true;
  detail.loading = true;
  try { detail.data = (await getProject(row.projectId)).data; } finally { detail.loading = false; }
};

onMounted(async () => {
  await load();
  if (route.query.projectId) openConfirm({ projectId: String(route.query.projectId) });
});
</script>

<style lang="scss" scoped>
.font-600 { font-weight: 600; }
.pre-wrap { white-space: pre-wrap; word-break: break-all; }
.stat-card--active { outline: 2px solid var(--el-color-primary); }
</style>
