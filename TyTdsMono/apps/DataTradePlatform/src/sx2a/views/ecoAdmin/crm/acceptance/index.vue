<!--
  标题：      ecoAdmin/crm/acceptance/index.vue
  功能：      P15 交付与结项（生态管理端 · 商机管理）：待验收 / 待结项 / 已交付 / 已完成 队列（4 张可点指标卡切换）；部门负责人（ts_dept_leader）/ 管理员 确认弹窗
              （通过 / 不通过，不通过意见必填）；已结项 / 已终止 只读查看（交付物 / 验收记录）。
  说明：      数据来源 /trustspace/project/**（quick=ACCEPTING 待确认；statusList=DELIVERED/CLOSED/TERMINATED 已完成）；
              确认接口 acceptance/confirm 与 close/confirm 由后端按 CrmScope 收口（本部门或管理员；发起人≠确认人）。?projectId= 直接打开确认弹窗。
              【阶段 E UI】按墨刀 eco/108 发起验收 / 110 发起结项 同族视觉：ts-page 单卡（ts-stat-grid 4 卡 → ts-filter → 工具行 → ts-table 去 border → 分页）→ ts-tip-bar；
              确认弹窗 `ts-dialog--lg.crm-acceptance-dialog`（ts-desc 两列 + 交付物 ts-table + 最近周报 + *确认意见；底部「关闭 ｜ 不通过(红) ｜ 通过(绿)」）；
              只读详情抽屉 → `ts-dialog--lg.crm-acceptance-detail`。E2E 选择器 .el-table__row / button「确认验收|结项」/ .el-dialog textarea / button「通过」保留。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-12
  修改记录：   2026-12-13 v3.0 架构师 阶段 E：W5 R7 顺延项收口（列表骨架 + 确认 / 详情改 ts-dialog）
               - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
-->
<template>
  <div class="ts-page list-page acceptance-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">交付与结项</div>
        <div class="ts-page-head__desc page-head__desc">项目负责人发起验收 / 结项后由部门负责人确认：验收通过 → 已交付；结项通过 → 已结项并归档只读。</div>
      </div>
    </div>

    <div class="ts-stat-grid" style="--ts-stat-cols: 4">
      <div v-for="t in TABS" :key="t.key" class="stat-card stat-card--clickable" :class="{ 'stat-card--active': tab === t.key }" @click="switchTab(t.key)">
        <div class="stat-card__label">{{ t.label }}</div>
        <div class="stat-card__value">{{ stats[t.key] }}</div>
        <div class="stat-card__hint">{{ t.hint }}</div>
      </div>
    </div>

    <div class="ts-card table-card">
      <div class="ts-filter query-card" style="--ts-filter-cols: 4">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">搜索</label>
            <el-input v-model="query.keyword" placeholder="项目 / 客户 / 编号 / 订单号" clearable maxlength="50" @keyup.enter="search" />
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="reset">重置</el-button>
          </div>
          <div class="ts-table-toolbar__right"><b class="mr-2">{{ TAB_TITLE[tab] }}</b>共 {{ total }} 条</div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" row-key="projectId">
        <el-table-column label="项目" min-width="240" fixed="left">
          <template #default="{ row }">
            <el-link type="primary" :underline="false" class="ts-cell-title link" @click="openDetail(row)">{{ row.projectName }}</el-link>
            <span class="ts-cell-sub">{{ row.projectNo }} · 订单 {{ row.orderNo }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="customerName" label="客户" min-width="150" show-overflow-tooltip />
        <el-table-column label="状态" width="100"><template #default="{ row }"><span :class="pillClass(row.projectStatus)">{{ dictLabel(ts_project_status, row.projectStatus) }}</span></template></el-table-column>
        <el-table-column label="申请类型" width="100">
          <template #default="{ row }">
            <span v-if="row.acceptanceStatus === 'PENDING'" class="ts-tag">验收</span>
            <span v-else-if="row.acceptanceStatus === 'CLOSING'" class="ts-tag ts-tag--warning">结项</span>
            <span v-else class="text-gray-400">—</span>
          </template>
        </el-table-column>
        <el-table-column label="进度 / 里程碑" width="180">
          <template #default="{ row }"><div class="flex items-center gap-2"><el-progress :percentage="row.progress" :stroke-width="6" :show-text="false" style="width: 100px" /><span class="text-xs text-gray-400">{{ row.progress }}% · {{ row.milestoneDone }}/{{ row.milestoneTotal }}</span></div></template>
        </el-table-column>
        <el-table-column prop="signAmount" label="签约金额(元)" width="130" align="right"><template #default="{ row }">{{ fmtAmount(row.signAmount) }}</template></el-table-column>
        <el-table-column label="计划结束" width="120"><template #default="{ row }"><span :class="{ 'text-danger': row.overdue }">{{ row.planEndDate }}</span></template></el-table-column>
        <el-table-column label="负责人" width="130"><template #default="{ row }">{{ row.ownerName }}<span class="ts-cell-sub">{{ row.ownerDeptName || '' }}</span></template></el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button link type="primary" @click="openDetail(row)">详情</el-button>
              <el-button v-if="row.canConfirm" v-hasPermi="['ts:projectClose:confirm']" link type="success" @click="openConfirm(row)">确认{{ row.acceptanceStatus === 'PENDING' ? '验收' : '结项' }}</el-button>
            </div>
          </template>
        </el-table-column>
        <template #empty><div class="empty-tip">当前队列暂无项目</div></template>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar"><b>说明：</b>验收 / 结项由项目负责人在「项目管理」详情发起，本页由本部门负责人或管理员确认（发起人不能自确认）；不通过须填写意见并退回项目负责人；结项通过后项目归档只读，并按沉淀规则生成场景方案草稿。</div>

    <!-- 确认弹窗（墨刀 108 / 110 同族） -->
    <el-dialog v-model="confirm.visible" class="ts-dialog ts-dialog--lg crm-acceptance-dialog" align-center destroy-on-close append-to-body :close-on-click-modal="false">
      <template #header><span class="el-dialog__title">确认{{ confirm.isClose ? '结项' : '验收' }} · {{ confirm.data?.projectNo || '' }}</span></template>
      <div v-loading="confirm.loading">
        <template v-if="confirm.data">
          <div class="ts-desc">
            <div class="ts-desc__item"><div class="ts-desc__label">项目</div><div class="ts-desc__value"><b>{{ confirm.data.projectName }}</b></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">状态</div><div class="ts-desc__value"><span :class="pillClass(confirm.data.projectStatus)">{{ dictLabel(ts_project_status, confirm.data.projectStatus) }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">客户</div><div class="ts-desc__value">{{ confirm.data.customerName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">负责人</div><div class="ts-desc__value">{{ confirm.data.ownerName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">签约金额</div><div class="ts-desc__value">{{ fmtAmount(confirm.data.signAmount) }} 元</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">计划周期</div><div class="ts-desc__value">{{ confirm.data.planStartDate }} ~ {{ confirm.data.planEndDate }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">进度 / 里程碑</div><div class="ts-desc__value">{{ confirm.data.progress }}% · {{ confirm.data.milestoneDone }}/{{ confirm.data.milestoneTotal }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">发起说明</div><div class="ts-desc__value">{{ pendingRecord?.opinion || '—' }}<span class="text-xs text-gray-400 ml-2">{{ pendingRecord?.initiateUserName }} · {{ fmtTime(pendingRecord?.initiateTime) }}</span></div></div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">交付内容</div><div class="ts-desc__value pre-wrap">{{ confirm.data.deliveryContent || '—' }}</div></div>
          </div>
          <div class="ts-section-title">交付物（{{ confirm.data.deliverables?.length || 0 }}）</div>
          <el-table :data="confirm.data.deliverables" size="small" class="ts-table" max-height="200">
            <el-table-column label="类型" width="90"><template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ dictLabel(ts_project_deliverable_type, row.deliverableType) }}</span></template></el-table-column>
            <el-table-column prop="title" label="标题" min-width="160" />
            <el-table-column label="版本" width="60" align="center"><template #default="{ row }">v{{ row.version }}</template></el-table-column>
            <el-table-column label="文件" min-width="140"><template #default="{ row }"><el-link v-if="row.url" type="primary" :href="row.url" target="_blank">{{ row.fileName || '下载' }}</el-link><span v-else class="text-gray-400">{{ row.description || '—' }}</span></template></el-table-column>
            <el-table-column label="上传" width="160"><template #default="{ row }">{{ row.uploadUserName }} · {{ fmtTime(row.uploadTime) }}</template></el-table-column>
          </el-table>
          <div class="ts-section-title">最近周报</div>
          <div v-if="confirm.data.weeklies?.length" class="ts-tip-bar ts-tip-bar--plain">{{ confirm.data.weeklies[0].yearWeek }} · {{ confirm.data.weeklies[0].progress }}% · {{ confirm.data.weeklies[0].doneContent }}</div>
          <div v-else class="ts-tip-bar ts-tip-bar--plain">无周报</div>
          <template v-if="confirm.data.canConfirm">
            <div class="ts-section-title is-required">确认意见<small class="text-gray-400 font-normal">（不通过时必填）</small></div>
            <el-input v-model="confirm.opinion" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="填写验收 / 结项意见" />
          </template>
          <div v-else class="ts-tip-bar ts-tip-bar--warning mt-3">仅本部门负责人或管理员可确认，且发起人不能自确认。</div>
        </template>
      </div>
      <template #footer>
        <el-button @click="confirm.visible = false">关闭</el-button>
        <template v-if="confirm.data?.canConfirm">
          <el-button type="danger" :loading="confirm.saving" @click="doConfirm(false)" plain>不通过</el-button>
          <el-button type="success" :loading="confirm.saving" @click="doConfirm(true)">通过</el-button>
        </template>
      </template>
    </el-dialog>

    <!-- 只读详情 -->
    <el-dialog v-model="detail.visible" class="ts-dialog ts-dialog--lg crm-acceptance-detail" align-center destroy-on-close append-to-body>
      <template #header><span class="el-dialog__title">{{ detail.data?.projectName || '项目详情' }}<span v-if="detail.data" :class="pillClass(detail.data.projectStatus)" class="ml-2">{{ dictLabel(ts_project_status, detail.data.projectStatus) }}</span></span></template>
      <div v-loading="detail.loading">
        <template v-if="detail.data">
          <div class="ts-desc">
            <div class="ts-desc__item"><div class="ts-desc__label">项目编号</div><div class="ts-desc__value">{{ detail.data.projectNo }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">客户</div><div class="ts-desc__value">{{ detail.data.customerName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">订单 / 金额</div><div class="ts-desc__value">{{ detail.data.orderNo }} · {{ fmtAmount(detail.data.signAmount) }} 元</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">负责人</div><div class="ts-desc__value">{{ fmtUser(detail.data.ownerName, detail.data.ownerDeptName) }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">计划 / 实际</div><div class="ts-desc__value">{{ detail.data.planStartDate }} ~ {{ detail.data.planEndDate }} / {{ detail.data.actualEndDate || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">结项</div><div class="ts-desc__value">{{ fmtTime(detail.data.closeTime) }} {{ detail.data.closeDesc || '' }}</div></div>
          </div>
          <div class="ts-section-title">验收 / 结项记录</div>
          <el-table :data="detail.data.acceptances" size="small" class="ts-table">
            <el-table-column label="类型" width="70"><template #default="{ row }"><span class="ts-tag" :class="row.acceptanceType === 'ACCEPT' ? '' : 'ts-tag--warning'">{{ row.acceptanceType === 'ACCEPT' ? '验收' : '结项' }}</span></template></el-table-column>
            <el-table-column label="发起" width="190"><template #default="{ row }">{{ row.initiateUserName }} · {{ fmtTime(row.initiateTime) }}</template></el-table-column>
            <el-table-column label="结果" width="80"><template #default="{ row }"><span v-if="row.result" :class="pillClass(row.result === 'PASS' ? 'APPROVED' : 'REJECTED')">{{ row.result === 'PASS' ? '通过' : '不通过' }}</span><span v-else :class="pillClass('PENDING')">待确认</span></template></el-table-column>
            <el-table-column label="确认" width="190"><template #default="{ row }"><template v-if="row.confirmTime">{{ row.confirmUserName }} · {{ fmtTime(row.confirmTime) }}</template><span v-else class="text-gray-300">—</span></template></el-table-column>
            <el-table-column prop="opinion" label="意见" min-width="140" show-overflow-tooltip />
          </el-table>
          <div class="ts-section-title">交付物</div>
          <el-table :data="detail.data.deliverables" size="small" class="ts-table">
            <el-table-column label="类型" width="90"><template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ dictLabel(ts_project_deliverable_type, row.deliverableType) }}</span></template></el-table-column>
            <el-table-column prop="title" label="标题" min-width="160" />
            <el-table-column label="版本" width="60" align="center"><template #default="{ row }">v{{ row.version }}</template></el-table-column>
            <el-table-column label="文件" min-width="140"><template #default="{ row }"><el-link v-if="row.url" type="primary" :href="row.url" target="_blank">{{ row.fileName || '下载' }}</el-link><span v-else class="text-gray-400">{{ row.description || '—' }}</span></template></el-table-column>
          </el-table>
        </template>
      </div>
      <template #footer>
        <el-button @click="detail.visible = false">关闭</el-button>
        <el-button type="primary" plain @click="router.push({ path: '/sx2/eco-management/crm/project', query: { projectId: String(detail.data!.projectId) } })">在项目管理中查看</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="CrmAcceptance">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { confirmAcceptance, confirmClose, getProject, listProject } from '@sx2a/api/trustspace/project';
import type { TsProjectQuery, TsProjectVo } from '@sx2a/api/trustspace/project/types';
import { pillClass } from '@sx2a/enums/trustspace';
import { usePageList } from '@sx2a/hooks/trustspace';
import { fmtAmount, fmtTime, fmtUser } from '@sx2a/utils/trustspace/format';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();
const { ts_project_status, ts_project_deliverable_type } = toRefs<any>(sx2aUseDict('ts_project_status', 'ts_project_deliverable_type'));
const dictLabel = (dict: any[] | undefined, v?: string | null) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';

type Tab = 'accept' | 'close' | 'delivered' | 'done';
const TAB_TITLE: Record<Tab, string> = { accept: '待验收确认', close: '待结项确认', delivered: '已交付（待发起结项）', done: '已结项 / 已终止' };
const TABS: { key: Tab; label: string; hint: string }[] = [
  { key: 'accept', label: '待验收确认', hint: 'acceptance_status = PENDING' },
  { key: 'close', label: '待结项确认', hint: 'acceptance_status = CLOSING' },
  { key: 'delivered', label: '已交付待结项', hint: 'DELIVERED' },
  { key: 'done', label: '已结项 / 已终止', hint: '只读归档' }
];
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
.pre-wrap { white-space: pre-wrap; word-break: break-all; }
.stat-card--active { outline: 2px solid var(--el-color-primary); }
.text-danger { color: var(--el-color-danger); }
.link { cursor: pointer; }
</style>
