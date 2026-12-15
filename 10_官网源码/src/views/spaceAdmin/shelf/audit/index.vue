<!--
  标题：      spaceAdmin/shelf/audit/index.vue
  功能：      P06 上下架审批：资源 / 产品 / 需求 三页签待审队列（待审优先）；多选批量通过；逐条驳回（意见必填）；审核弹窗（对象快照 + 流转日志 + 审批意见）；
              需求页签：审核通过 / 驳回 / 下架；支持 ?applyId= 直达打开弹窗（待办跳转）；导出当前视图。
  说明：      数据来源 /trustspace/shelf/apply/*、/trustspace/shelf/demand/*；空间取 X-Space-Id（store/modules/space.ts 自动附加）。
              【阶段 2 UI 样板页】严格按墨刀 _materials/ui/modao/space/012_P06-上下架审批.png + 011（审批弹窗）：
              ts-page → ts-page-head → 单张 ts-card（页签 + 竖排筛选 ts-filter + 工具行 + 表格 + 分页）→ 底部 ts-tip-bar 规则说明。
              保留 .query-card / .table-card / .table-toolbar 类名：AppMain 内滚布局与 E2E（e2e_w1_shelf.py）依赖。
  当前版本：   3.0
  创建信息：   AI研发（W1） 2026-12-12
  修改记录：
    - 2026-12-13：阶段 2 UI 改版样板页：墨刀 P06 版式、审批抽屉改居中弹窗（架构师）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">上下架审批</div>
        <div class="ts-page-head__desc page-head__desc">审核本空间资源 / 产品的上架、下架申请及需求超市发布；通过后对象即在门户展示，驳回须填写意见。</div>
      </div>
      <div class="ts-page-head__extra">
        <span v-if="space" class="ts-tag"><span class="dotc mr-1" :style="{ background: space.themeColor }" />{{ space.spaceName }}</span>
      </div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="tab" @tab-change="onTabChange">
        <el-tab-pane name="RESOURCE"><template #label>数据资源 <el-badge v-if="pendingCount.RESOURCE" :value="pendingCount.RESOURCE" class="ml-1" /></template></el-tab-pane>
        <el-tab-pane name="PRODUCT"><template #label>数据产品 <el-badge v-if="pendingCount.PRODUCT" :value="pendingCount.PRODUCT" class="ml-1" /></template></el-tab-pane>
        <el-tab-pane name="DEMAND"><template #label>数据需求 <el-badge v-if="pendingCount.DEMAND" :value="pendingCount.DEMAND" class="ml-1" /></template></el-tab-pane>
      </el-tabs>

      <!-- ============ 资源 / 产品 ============ -->
      <template v-if="tab !== 'DEMAND'">
        <div class="ts-filter query-card" style="--ts-filter-cols: 4">
          <div class="ts-filter__grid">
            <div class="ts-filter__row">
              <label class="ts-filter__label">关键字</label>
              <el-input v-model="query.keyword" placeholder="对象名称 / 编码 / 申请单号" clearable maxlength="50" @keyup.enter="search" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">审批状态</label>
              <el-select v-model="query.auditStatusList" multiple collapse-tags clearable placeholder="全部">
                <el-option v-for="s in ts_audit_status" :key="s.value" :label="s.label" :value="s.value" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">申请类型</label>
              <el-select v-model="query.applyType" clearable placeholder="全部">
                <el-option v-for="s in ts_apply_type" :key="s.value" :label="s.label" :value="s.value" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">申请时间</label>
              <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" />
            </div>
          </div>
          <div class="ts-table-toolbar table-toolbar">
            <div class="ts-table-toolbar__left">
              <el-button type="primary" :loading="loading" @click="search">查询</el-button>
              <el-button @click="handleReset">重置</el-button>
              <el-divider direction="vertical" />
              <el-button v-hasPermi="['ts:shelfAudit:batch']" :disabled="!selectedPending.length" :loading="batching" @click="handleBatchApprove">
                批量通过<span v-if="selectedPending.length">（{{ selectedPending.length }}）</span>
              </el-button>
              <el-button v-hasPermi="['ts:shelfAudit:export']" @click="handleExport">导出</el-button>
            </div>
            <div class="ts-table-toolbar__right">共 {{ total }} 条，默认待审批优先</div>
          </div>
        </div>

        <el-table ref="tableRef" v-loading="loading" :data="rows" class="ts-table" row-key="applyId" @selection-change="onSelection" @sort-change="onSortChange">
          <el-table-column type="selection" width="44" :selectable="(row: TsShelfApplyVo) => row.auditStatus === 'PENDING'" />
          <el-table-column prop="applyNo" label="申请编号" width="170" />
          <el-table-column prop="applyType" label="类型" width="80">
            <template #default="{ row }"><span class="ts-tag" :class="row.applyType === 'OFF' ? 'ts-tag--danger' : 'ts-tag--success'">{{ dictLabel(ts_apply_type, row.applyType) }}</span></template>
          </el-table-column>
          <el-table-column label="对象类型" width="100"><template #default>{{ tab === 'PRODUCT' ? '数据产品' : '数据资源' }}</template></el-table-column>
          <el-table-column prop="objName" label="名称" min-width="220" sortable="custom">
            <template #default="{ row }">
              <el-link type="primary" :underline="false" class="ts-cell-title" @click="openDetail(row.applyId)">{{ row.objName }}</el-link>
              <span class="ts-cell-sub">{{ row.objCode }}<span v-if="row.productVersion"> · {{ row.productVersion }}</span></span>
            </template>
          </el-table-column>
          <el-table-column prop="subjectName" label="申请方" min-width="160" show-overflow-tooltip />
          <el-table-column prop="applicantName" label="申请人" width="100" />
          <el-table-column prop="auditStatus" label="状态" width="100">
            <template #default="{ row }"><span :class="pillClass(row.auditStatus)">{{ auditLabel(row.auditStatus) }}</span></template>
          </el-table-column>
          <el-table-column prop="applyTime" label="申请时间" width="150" sortable="custom"><template #default="{ row }">{{ fmtTime(row.applyTime) }}</template></el-table-column>
          <el-table-column prop="auditTime" label="审批人 / 时间" width="180" sortable="custom">
            <template #default="{ row }"><span v-if="row.auditUserName">{{ row.auditUserName }} {{ fmtTime(row.auditTime) }}</span><span v-else class="text-gray-400">—</span></template>
          </el-table-column>
          <el-table-column label="操作" width="130" fixed="right">
            <template #default="{ row }">
              <div class="ts-ops">
                <template v-if="row.auditStatus === 'PENDING'">
                  <el-button v-hasPermi="['ts:shelfAudit:approve']" link type="primary" @click="openDetail(row.applyId)">审核</el-button>
                  <el-button v-hasPermi="['ts:shelfAudit:reject']" link type="danger" @click="handleReject(row)">驳回</el-button>
                </template>
                <el-button v-else link type="primary" @click="openDetail(row.applyId)">详情</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
        <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
      </template>

      <!-- ============ 需求 ============ -->
      <template v-else>
        <div class="ts-filter query-card" style="--ts-filter-cols: 3">
          <div class="ts-filter__grid">
            <div class="ts-filter__row">
              <label class="ts-filter__label">关键字</label>
              <el-input v-model="dq.keyword" placeholder="需求名称 / 编号" clearable maxlength="50" @keyup.enter="dSearch" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">审核状态</label>
              <el-select v-model="dq.auditStatusList" multiple collapse-tags clearable placeholder="全部">
                <el-option v-for="s in ts_audit_status" :key="s.value" :label="s.label" :value="s.value" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">在架状态</label>
              <el-select v-model="dq.shelfStatusList" multiple collapse-tags clearable placeholder="全部">
                <el-option v-for="s in ts_shelf_status" :key="s.value" :label="s.label" :value="s.value" />
              </el-select>
            </div>
          </div>
          <div class="ts-table-toolbar table-toolbar">
            <div class="ts-table-toolbar__left">
              <el-button type="primary" :loading="dLoading" @click="dSearch">查询</el-button>
              <el-button @click="dReset">重置</el-button>
            </div>
            <div class="ts-table-toolbar__right">共 {{ dTotal }} 条</div>
          </div>
        </div>
        <el-table v-loading="dLoading" :data="dRows" class="ts-table" row-key="shelfId">
          <el-table-column prop="demandNo" label="需求编号" width="170" />
          <el-table-column prop="demandName" label="需求名称" min-width="220" show-overflow-tooltip>
            <template #default="{ row }"><span class="ts-cell-title">{{ row.demandName }}</span></template>
          </el-table-column>
          <el-table-column prop="proposerName" label="提出方" min-width="150" show-overflow-tooltip />
          <el-table-column prop="urgency" label="紧急度" width="90">
            <template #default="{ row }"><span class="ts-tag" :class="urgencyClass(row.urgency)">{{ dictLabel(ts_urgency, row.urgency) }}</span></template>
          </el-table-column>
          <el-table-column prop="validUntil" label="有效期至" width="110" />
          <el-table-column prop="auditStatus" label="审核状态" width="100"><template #default="{ row }"><span :class="pillClass(row.auditStatus)">{{ dictLabel(ts_audit_status, row.auditStatus) }}</span></template></el-table-column>
          <el-table-column prop="shelfStatus" label="在架状态" width="100"><template #default="{ row }"><span :class="pillClass(row.shelfStatus)">{{ dictLabel(ts_shelf_status, row.shelfStatus) }}</span></template></el-table-column>
          <el-table-column prop="publishTime" label="发布时间" width="150"><template #default="{ row }">{{ fmtTime(row.publishTime) }}</template></el-table-column>
          <el-table-column prop="auditRemark" label="审核意见" min-width="160" show-overflow-tooltip />
          <el-table-column label="操作" width="130" fixed="right">
            <template #default="{ row }">
              <div class="ts-ops">
                <template v-if="row.auditStatus === 'PENDING'">
                  <el-button v-hasPermi="['ts:shelfAudit:demandApprove']" link type="primary" @click="handleDemandApprove(row)">通过</el-button>
                  <el-button v-hasPermi="['ts:shelfAudit:demandReject']" link type="danger" @click="handleDemandReject(row)">驳回</el-button>
                </template>
                <el-button v-else-if="row.shelfStatus === 'ON'" v-hasPermi="['ts:shelfAudit:demandOffline']" link type="warning" @click="handleDemandOffline(row)">下架</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
        <pagination v-show="dTotal > 0" v-model:page="dPageNum" v-model:limit="dPageSize" :total="dTotal" @pagination="dLoad" />
      </template>
    </div>

    <div class="ts-tip-bar">
      <span>规则说明：审批通过仅改变对象在本空间门户的归属与展示，<b>不改变基础支撑平台的登记 / 凭证状态</b>；驳回须填写意见，申请人可在「上架管理」查看并重新发起。</span>
    </div>

    <apply-detail-dialog v-model="detail.visible" :apply-id="detail.id" @changed="afterChanged" />
  </div>
</template>

<script setup lang="ts" name="ShelfAudit">
import {
  approveDemandShelf, batchApproveShelfApply, listDemandShelf, listShelfApply, offlineDemandShelf, rejectDemandShelf,
  rejectShelfApply, SHELF_APPLY_EXPORT_URL, normalizeShelfQuery
} from '@/api/trustspace/shelf';
import type { ShelfObjType, TsDemandShelfQuery, TsDemandShelfVo, TsShelfApplyQuery, TsShelfApplyVo } from '@/api/trustspace/shelf/types';
import { pillClass } from '@/enums/trustspace';
import { usePageList } from '@/hooks/trustspace';
import { useSpaceStore } from '@/store/modules/space';
import { fmtTime } from '@/utils/trustspace/format';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { TableInstance } from 'element-plus';
import ApplyDetailDialog from '../components/ApplyDetailDialog.vue';

type Tab = ShelfObjType | 'DEMAND';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_audit_status, ts_apply_type, ts_shelf_status, ts_urgency } = toRefs<any>(proxy?.useDict('ts_audit_status', 'ts_apply_type', 'ts_shelf_status', 'ts_urgency'));
const dictLabel = (dict: DictDataOption[] | undefined, v?: string | null) => dict?.find((o) => o.value === v)?.label ?? v ?? '—';
const auditLabel = (s?: string) => (s === 'WITHDRAWN' ? '已撤回' : dictLabel(ts_audit_status.value, s));
const urgencyClass = (u?: string) => (({ URGENT: 'ts-tag--danger', HIGH: 'ts-tag--warning', MEDIUM: '', LOW: 'ts-tag--grey' }) as Record<string, string>)[u || ''] ?? 'ts-tag--grey';

const route = useRoute();
const spaceStore = useSpaceStore();
const space = computed(() => spaceStore.currentSpace);

const tab = ref<Tab>((route.query.tab as Tab) || 'RESOURCE');
const pendingCount = reactive<Record<Tab, number>>({ RESOURCE: 0, PRODUCT: 0, DEMAND: 0 });
/** 页签角标计数：单个页签无权限（403）或失败时只记 0，不让整页 mounted 抛未处理异常（卖方直达 URL / 仅有部分审核权限的角色） */
const safeTotal = (p: Promise<{ total?: number }>) => p.then((r) => r.total || 0).catch(() => 0);
const refreshPending = async () => {
  const [r, p, d] = await Promise.all([
    safeTotal(listShelfApply({ pageNum: 1, pageSize: 1, objType: 'RESOURCE', auditStatusList: ['PENDING'] })),
    safeTotal(listShelfApply({ pageNum: 1, pageSize: 1, objType: 'PRODUCT', auditStatusList: ['PENDING'] })),
    safeTotal(listDemandShelf({ pageNum: 1, pageSize: 1, auditStatusList: ['PENDING'] }))
  ]);
  pendingCount.RESOURCE = r;
  pendingCount.PRODUCT = p;
  pendingCount.DEMAND = d;
};

// ---------------------------------------------------------------- 资源 / 产品 申请
const dateRange = ref<[string, string] | null>(null);
const tableRef = ref<TableInstance>();
const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange, buildParams } = usePageList<TsShelfApplyQuery, TsShelfApplyVo>({
  fetcher: (q) => listShelfApply({ ...q, objType: tab.value === 'DEMAND' ? undefined : tab.value, applyFrom: dateRange.value?.[0], applyTo: dateRange.value?.[1] }),
  initialQuery: () => ({ keyword: '', auditStatusList: [], applyType: undefined }),
  sortable: ['applyTime', 'auditTime', 'objName'],
  immediate: false
});
const handleReset = () => { dateRange.value = null; return reset(); };

const selected = ref<TsShelfApplyVo[]>([]);
const onSelection = (list: TsShelfApplyVo[]) => (selected.value = list);
const selectedPending = computed(() => selected.value.filter((r) => r.auditStatus === 'PENDING'));
const batching = ref(false);

const afterChanged = async () => {
  await Promise.all([tab.value === 'DEMAND' ? dLoad() : load(), refreshPending()]);
};
const promptReason = async (title: string, msg: string) => {
  try {
    const { value } = await ElMessageBox.prompt(msg, title, {
      inputType: 'textarea', inputPlaceholder: '请填写意见（必填，≤500 字）', confirmButtonText: '确定', cancelButtonText: '取消',
      inputValidator: (v: string) => (!!v && !!v.trim() && v.trim().length <= 500) || '意见必填且不超过 500 字'
    });
    return (value || '').trim();
  } catch { return null; }
};
const handleReject = async (row: TsShelfApplyVo) => {
  const remark = await promptReason('驳回申请', `驳回「${row.objName}」的${dictLabel(ts_apply_type.value, row.applyType)}申请，请填写驳回意见：`);
  if (remark === null) return;
  await rejectShelfApply({ applyId: row.applyId, remark });
  ElMessage.success('已驳回');
  await afterChanged();
};
const handleBatchApprove = async () => {
  const ids = selectedPending.value.map((r) => r.applyId);
  if (!ids.length) return;
  try {
    await ElMessageBox.confirm(`确定批量通过选中的 ${ids.length} 条待审批申请？任一条失败将整体回滚。`, '批量通过', { type: 'warning', confirmButtonText: '通过' });
  } catch { return; }
  batching.value = true;
  try {
    const n = (await batchApproveShelfApply({ applyIds: ids, remark: '批量通过' })).data;
    ElMessage.success(`已通过 ${n} 条`);
    tableRef.value?.clearSelection();
    await afterChanged();
  } finally {
    batching.value = false;
  }
};
const handleExport = () => {
  const params = normalizeShelfQuery({ ...buildParams(), objType: tab.value, applyFrom: dateRange.value?.[0], applyTo: dateRange.value?.[1] });
  proxy?.download(SHELF_APPLY_EXPORT_URL, params, `上下架申请_${tab.value}_${Date.now()}.xlsx`);
};

// ---------------------------------------------------------------- 需求
const { loading: dLoading, rows: dRows, total: dTotal, pageNum: dPageNum, pageSize: dPageSize, query: dq, load: dLoad, search: dSearch, reset: dReset } =
  usePageList<TsDemandShelfQuery, TsDemandShelfVo>({ fetcher: listDemandShelf, initialQuery: () => ({ keyword: '', auditStatusList: [], shelfStatusList: [] }), immediate: false });
const handleDemandApprove = async (row: TsDemandShelfVo) => {
  try {
    await ElMessageBox.confirm(`确定通过需求「${row.demandName}」发布到需求超市？`, '审核通过', { type: 'info', confirmButtonText: '通过' });
  } catch { return; }
  await approveDemandShelf({ shelfId: row.shelfId });
  ElMessage.success('审核通过');
  await afterChanged();
};
const handleDemandReject = async (row: TsDemandShelfVo) => {
  const remark = await promptReason('驳回需求发布', `驳回需求「${row.demandName}」的发布申请，请填写驳回意见：`);
  if (remark === null) return;
  await rejectDemandShelf({ shelfId: row.shelfId, remark });
  ElMessage.success('已驳回');
  await afterChanged();
};
const handleDemandOffline = async (row: TsDemandShelfVo) => {
  const reason = await promptReason('下架需求', `将需求「${row.demandName}」从需求超市下架，请填写原因：`);
  if (reason === null) return;
  await offlineDemandShelf(row.shelfId, reason);
  ElMessage.success('已下架');
  await afterChanged();
};

// ---------------------------------------------------------------- 详情 / 页签 / 直达
const detail = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const openDetail = (id: number | string) => { detail.id = id; detail.visible = true; };
const onTabChange = () => { selected.value = []; return tab.value === 'DEMAND' ? dSearch() : search(); };

watch(() => spaceStore.currentSpaceId, () => afterChanged());
onMounted(async () => {
  await Promise.all([tab.value === 'DEMAND' ? dLoad() : load(), refreshPending()]);
  if (route.query.applyId) openDetail(String(route.query.applyId));
});
</script>

<style lang="scss" scoped>
// 卡内：页签 / 筛选 / 工具行不参与纵向收缩，表格区内滚（配合 AppMain :has(.table-card)）
.ts-card.table-card {
  > .el-tabs,
  > .ts-filter,
  > .pagination-container {
    flex-shrink: 0;
  }
  > .el-tabs {
    margin-bottom: 4px;
  }
}
.ts-filter {
  margin-bottom: 12px;
}
.ts-table-toolbar .el-divider--vertical {
  margin: 0 4px;
}
</style>
