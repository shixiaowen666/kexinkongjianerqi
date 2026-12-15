<!--
  标题：      ecoAdmin/demand/market/index.vue
  功能：      P03 需求超市（生态管理端 · 需求域）
  说明：      三页签：待认领（按本部门 owner_dept_id，管理员全量）/ 已认领 / 我认领的；卡片网格 + 认领（弹窗，067）/ 释放（原因必填）/ 驳回后重新发布；
              认领成功后跳转需求库详情（/sx2/eco-management/demand/library?demandId=）。数据来源 GET /trustspace/demand/market/list?tab=。
              详情 = 超市脱敏视图（market/detail.vue，064/065）；「去跟进」进入需求库详情（library/detail.vue）。
              【阶段 2 UI】按墨刀 _materials/ui/modao/eco/064_P03-需求超市.png / 066 待认领 / 065 已认领 / 067 认领：ts-page → ts-page-head → 单张 ts-card--tabs
              （页签 → ts-filter 3 列 → 工具行「查询 重置 ｜ 卡片/表格」+ 右侧计数 → card-grid/obj-card 或 ts-table → 分页）→ 底部 ts-tip-bar 设计说明。
              保留 .query-card / .table-card / .table-toolbar / .obj-card / .el-tabs__item / .empty-tip（e2e_w4_demand.py）。
  当前版本：   3.1
  创建信息：   AI研发（W4） 2026-12-12
  修改记录：
    - 2026-12-14：R9 UA-61：释放认领 prompt 加 ts-msgbox--reason
    - 2026-12-13：UI 改版 R6（双卡 → 单卡骨架；el-tag → ts-tag；认领 ElMessageBox → claim.vue 弹窗；新增超市详情弹窗）
    - 2026-12-13：R7：F-12 认领 / 跟进按钮只凭后端 canClaim / canFollow，待认领未上架显示置灰「待上架」；F-17 已转化需求后端恒排除；
                  积木回收 v3.1：card-grid--wide / obj-card__name（删本地样式）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">需求超市</div>
        <div class="ts-page-head__desc page-head__desc">需求归属部门可将本部门需求发布至需求超市，其他部门可认领并协同跟进；认领后他人不可再认领，可释放回队列。</div>
      </div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="tab" class="market-tabs" @tab-change="onTabChange">
        <el-tab-pane v-for="t in TABS" :key="t.key" :name="t.key">
          <template #label>{{ t.label }}<span v-if="counts[t.key] != null" class="ts-tabs__count">{{ counts[t.key] }}</span></template>
        </el-tab-pane>
      </el-tabs>

      <div class="ts-filter query-card" style="--ts-filter-cols: 3">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">搜索需求</label>
            <el-input v-model="query.keyword" placeholder="需求名称 / 编号 / 提出方 / 标签" clearable maxlength="50" @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">行业</label>
            <el-select v-model="query.industryCodes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">需求类型</label>
            <el-select v-model="query.demandTypes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_demand_type" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">紧急程度</label>
            <el-select v-model="query.urgencyList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_urgency" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="reset">重置</el-button>
            <el-divider direction="vertical" />
            <el-radio-group v-model="view" size="small">
              <el-radio-button value="card">卡片</el-radio-button>
              <el-radio-button value="table">表格</el-radio-button>
            </el-radio-group>
          </div>
          <div class="ts-table-toolbar__right">共 {{ total }} 条 · {{ currentTab.hint }}</div>
        </div>
      </div>

      <div v-loading="loading" class="market-body">
        <div v-if="!rows.length && !loading" class="ts-empty empty-tip">{{ currentTab.empty }}</div>

        <!-- 卡片（墨刀 064：行业 ts-tag + 右上状态 → 标题 → 描述 → 提出方 / 日期 → 认领人 ｜ 详情 认领） -->
        <!-- 积木 v3.1：card-grid--wide（minmax 340）；保留 .market-grid 语义类 -->
        <div v-else-if="view === 'card'" class="card-grid card-grid--wide market-grid">
          <div v-for="row in rows" :key="row.demandId" class="obj-card" @click="openDetail(row)">
            <div class="obj-card__title">
              <span class="ts-tag ts-tag--grey">{{ row.industryName || '—' }}</span>
              <span class="ts-tag" :class="urgencyClass(row.urgency)">{{ dictLabel(ts_urgency, row.urgency) }}</span>
              <span class="flex-1" />
              <span :class="pillClass(row.demandStatus)">{{ statusLabel(row) }}</span>
            </div>
            <div class="obj-card__name"><b>{{ row.demandName }}</b></div>
            <div class="obj-card__desc">{{ row.description }}</div>
            <div v-if="isRejected(row)" class="ts-tip-bar ts-tip-bar--warning shelf-note" :title="row.shelfAuditRemark">需求超市发布被驳回：{{ row.shelfAuditRemark || '—' }}</div>
            <div v-else-if="row.shelfStatus === 'ON'" class="ts-tip-bar shelf-note">已在需求超市上架</div>
            <div v-else-if="row.shelfStatus === 'AUDITING'" class="ts-tip-bar shelf-note">发布审核中</div>
            <div class="obj-card__meta">
              <span>提出方：{{ row.proposerName }}</span>
              <span>归属：{{ row.ownerDeptName || '—' }}</span>
              <span class="ml-auto">{{ fmtTime(row.publishTime || row.createTime, '{y}-{m}-{d}') }}</span>
            </div>
            <div class="obj-card__foot">
              <span>认领人：<template v-if="row.claimUserName">{{ fmtUser(row.claimUserName, row.claimDeptName) }}</template><template v-else>无</template></span>
              <span class="ts-ops" @click.stop>
                <el-button size="small" @click="openDetail(row)">详情</el-button>
                <!-- F-12：认领 / 跟进完全以后端 canClaim / canFollow 为准；待认领但未上架（shelf 非 ON）显示置灰「待上架」 -->
                <el-button v-if="row.canClaim" v-hasPermi="['ts:demandMarket:claim']" type="primary" size="small" @click="doClaim(row)">认领</el-button>
                <el-button v-else-if="row.canRelease" v-hasPermi="['ts:demandMarket:release']" size="small" @click="doRelease(row)">释放</el-button>
                <el-button v-else-if="row.canFollow" type="primary" size="small" @click="goLibrary(row)">去跟进</el-button>
                <el-button v-else-if="row.demandStatus === 'FOLLOWING'" size="small" disabled>已认领</el-button>
                <el-button v-else-if="row.demandStatus === 'UNCLAIMED' && row.shelfStatus !== 'ON'" size="small" disabled title="需求发布审核通过后方可认领">待上架</el-button>
                <el-button v-if="isRejected(row) && row.canPublish" v-hasPermi="['ts:demand:publish']" type="danger" size="small" plain @click="doRepublish(row)">重新发布</el-button>
              </span>
            </div>
          </div>
        </div>

        <!-- 表格 -->
        <el-table v-else :data="rows" class="ts-table">
          <el-table-column prop="demandNo" label="需求编号" width="170" />
          <el-table-column label="需求名称" min-width="220">
            <template #default="{ row }"><b class="link ts-cell-title" @click="openDetail(row)">{{ row.demandName }}</b><span class="ts-cell-sub">{{ row.description }}</span></template>
          </el-table-column>
          <el-table-column label="行业" width="96"><template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ row.industryName || '—' }}</span></template></el-table-column>
          <el-table-column prop="proposerName" label="提出方" min-width="150" show-overflow-tooltip />
          <el-table-column label="类型" width="100"><template #default="{ row }">{{ dictLabel(ts_demand_type, row.demandType) }}</template></el-table-column>
          <el-table-column label="紧急程度" width="96"><template #default="{ row }"><span class="ts-tag" :class="urgencyClass(row.urgency)">{{ dictLabel(ts_urgency, row.urgency) }}</span></template></el-table-column>
          <el-table-column label="发布时间" width="110"><template #default="{ row }">{{ fmtTime(row.publishTime || row.createTime, '{y}-{m}-{d}') }}</template></el-table-column>
          <el-table-column label="认领人" width="150">
            <template #default="{ row }">
              <template v-if="row.claimUserName"><span class="ts-cell-title">{{ row.claimUserName }}</span><span class="ts-cell-sub">{{ row.claimDeptName }}</span></template>
              <span v-else class="text-gray-400">无</span>
            </template>
          </el-table-column>
          <el-table-column label="认领状态" width="100"><template #default="{ row }"><span :class="pillClass(row.demandStatus)">{{ statusLabel(row) }}</span></template></el-table-column>
          <el-table-column label="超市上架" width="110">
            <template #default="{ row }">
              <el-tooltip v-if="isRejected(row)" :content="`驳回原因：${row.shelfAuditRemark || '—'}`" placement="top"><span class="ts-tag ts-tag--danger">已驳回</span></el-tooltip>
              <span v-else-if="row.shelfStatus === 'ON'" class="ts-tag ts-tag--success">已上架</span>
              <span v-else-if="row.shelfStatus === 'AUDITING'" class="ts-tag ts-tag--warning">审核中</span>
              <span v-else class="text-gray-400">—</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="170" fixed="right">
            <template #default="{ row }">
              <div class="ts-ops">
                <el-button link type="primary" @click="openDetail(row)">详情</el-button>
                <el-button v-if="row.canClaim" v-hasPermi="['ts:demandMarket:claim']" link type="primary" @click="doClaim(row)">认领</el-button>
                <el-button v-else-if="row.canRelease" v-hasPermi="['ts:demandMarket:release']" link type="danger" @click="doRelease(row)">释放</el-button>
                <el-button v-else-if="row.canFollow" link type="primary" @click="goLibrary(row)">去跟进</el-button>
                <el-button v-if="isRejected(row) && row.canPublish" v-hasPermi="['ts:demand:publish']" link type="danger" @click="doRepublish(row)">重新发布</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" :page-sizes="[12, 24, 48]" @pagination="load" />
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      <span>设计说明：需求超市 = 需求库的<b>跨部门共享视图</b>（发布后字段脱敏：隐藏提出方联系人 / 联系方式 / 预算）；认领产生协作记录，无独立新表；认领后仅认领人本人、其部门负责人或管理员可释放。</span>
    </div>

    <market-demand-detail v-model="detail.visible" :demand-id="detail.id" @claim="(row) => { detail.visible = false; doClaim(row); }" @follow="(row) => { detail.visible = false; goLibrary(row); }" />
    <demand-detail-dialog v-model="libDetail.visible" :demand-id="libDetail.id" @changed="refreshAll" />
    <demand-claim-dialog v-model="claim.visible" :demand="claim.row" @claimed="(id) => { refreshAll(); goLibrary({ demandId: id } as TsDemandVo); }" />
  </div>
</template>

<script setup lang="ts" name="DemandMarket">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { listMarketDemand, publishDemand, releaseDemand } from '@sx2a/api/trustspace/demand';
import type { MarketTab, TsDemandQuery, TsDemandVo } from '@sx2a/api/trustspace/demand/types';
import { INDUSTRIES, pillClass } from '@sx2a/enums/trustspace';
import { useConfirmAction, usePageList } from '@sx2a/hooks/trustspace';
import { fmtTime, fmtUser } from '@sx2a/utils/trustspace/format';
import DemandDetailDialog from '../library/detail.vue';
import DemandClaimDialog from '../library/claim.vue';
import MarketDemandDetail from './detail.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_demand_status, ts_demand_type, ts_urgency } = toRefs<any>(sx2aUseDict('ts_demand_status', 'ts_demand_type', 'ts_urgency'));
const dictLabel = (dict: any[], v?: string) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const urgencyClass = (u?: string) => (({ URGENT: 'ts-tag--danger', HIGH: 'ts-tag--danger', MEDIUM: 'ts-tag--warning', LOW: 'ts-tag--grey' }) as Record<string, string>)[u || ''] ?? 'ts-tag--grey';
/** 超市视角的认领状态文案（墨刀：待认领 / 已认领 N） */
const statusLabel = (row: TsDemandVo) => (row.demandStatus === 'FOLLOWING' ? '已认领' : dictLabel(ts_demand_status.value, row.demandStatus));
const router = useRouter();
const route = useRoute();

const TABS: { key: MarketTab; label: string; hint: string; empty: string }[] = [
  { key: 'UNCLAIMED', label: '待认领', hint: '按本部门归属分发（管理员可见全部）', empty: '本部门暂无待认领需求' },
  { key: 'CLAIMED', label: '已认领', hint: '本部门已认领、跟进中', empty: '暂无已认领需求' },
  { key: 'MINE', label: '我认领的', hint: '由我负责跟进（含已关闭）', empty: '您还没有认领需求，去「待认领」看看' }
];
const tab = ref<MarketTab>((route.query.tab as MarketTab) || 'UNCLAIMED');
const currentTab = computed(() => TABS.find((t) => t.key === tab.value) || TABS[0]);
const view = ref<'card' | 'table'>('card');

const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset: rawReset } = usePageList<TsDemandQuery, TsDemandVo>({
  fetcher: listMarketDemand,
  initialQuery: () => ({ keyword: '', industryCodes: [], demandTypes: [], urgencyList: [], tab: tab.value }),
  pageSize: 12,
  immediate: false
});
const sync = () => { query.tab = tab.value; };
const load = () => { sync(); return rawLoad(); };
const search = () => { sync(); return rawSearch(); };
const reset = () => { sync(); return rawReset().then(() => { query.tab = tab.value; }); };
const onTabChange = () => { search(); loadCounts(); };

// 页签角标：各页签 total（轻量，pageSize=1）
const counts = reactive<Partial<Record<MarketTab, number>>>({});
const loadCounts = async () => {
  await Promise.all(TABS.map(async (t) => {
    try { counts[t.key] = (await listMarketDemand({ tab: t.key, pageNum: 1, pageSize: 1 })).total ?? 0; } catch { counts[t.key] = undefined; }
  }));
};
const refreshAll = () => { load(); loadCounts(); };

// ---------------------------------------------------------------- 详情 / 认领 / 释放 / 重新发布
const detail = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const openDetail = (row: TsDemandVo) => { detail.id = row.demandId; detail.visible = true; };
const libDetail = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const goLibrary = (row: TsDemandVo) => router.push({ path: '/sx2/eco-management/demand/library', query: { demandId: String(row.demandId) } });

const claim = reactive<{ visible: boolean; row?: TsDemandVo }>({ visible: false });
const doClaim = (row: TsDemandVo) => { claim.row = row; claim.visible = true; };

const { run } = useConfirmAction();
const doRelease = async (row: TsDemandVo) => {
  let reason: string;
  try {
    const r = await ElMessageBox.prompt('释放后需求回到待认领队列，请填写原因', '释放认领', {
      inputType: 'textarea', customClass: 'ts-msgbox--reason', inputPlaceholder: '必填', inputValidator: (v) => (!!v && !!v.trim()) || '请填写释放原因', confirmButtonText: '确定', cancelButtonText: '取消'
    });
    reason = r.value.trim();
  } catch {
    return;
  }
  await releaseDemand({ demandId: row.demandId, reason });
  ElMessage.success('已释放');
  refreshAll();
};
/** W1 P06 驳回：shelfAuditStatus=REJECTED 且 shelfStatus=OFF；复用同一 shelf 记录重新提交审核（后端 publish 会清空审核字段） */
const isRejected = (row: TsDemandVo) => row.shelfAuditStatus === 'REJECTED' && row.shelfStatus === 'OFF';
const doRepublish = (row: TsDemandVo) =>
  run(
    { message: `上次发布被驳回：「${row.shelfAuditRemark || '—'}」。确认按原内容重新提交需求超市审核？如需修改说明请到需求库详情操作。`, successText: '已重新提交审核' },
    () => publishDemand({ demandId: row.demandId }),
    refreshAll
  );

onMounted(async () => {
  await Promise.all([load(), loadCounts()]);
  if (route.query.demandId) { libDetail.id = String(route.query.demandId); libDetail.visible = true; }
});
</script>

<style lang="scss" scoped>
// R7 积木回收：.market-grid 列宽 → card-grid--wide；.obj-card__name → 积木 11.7（本地样式已删）
.market-body { min-height: 200px; }
.shelf-note { padding: 4px 8px; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ml-auto { margin-left: auto; }
.obj-card__foot .ts-ops { gap: 8px; }
</style>
