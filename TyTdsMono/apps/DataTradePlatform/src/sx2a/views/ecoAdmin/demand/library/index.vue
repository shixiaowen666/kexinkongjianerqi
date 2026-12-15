<!--
  标题：      ecoAdmin/demand/library/index.vue
  功能：      P02 需求库（生态管理端 · 需求域）
  说明：      列表（来源 / 状态 pill / 紧急度 / 认领人 / 超市上架状态 / 已转线索）+ 录入 / 编辑弹窗（form.vue）+ 详情弹窗（detail.vue）+ 认领弹窗（claim.vue）。
              URL ?demandId= 直接打开详情，?action=create 打开录入。
              【阶段 2 UI】按墨刀 _materials/ui/modao/eco/054_P02-需求库.png：ts-page → ts-page-head（右「录入客户需求」）→ 单张 ts-card
              （数据范围 ts-tag → ts-filter 4 列 → 工具行「查询 重置 ｜ 导出」+ 右侧计数 → ts-table → 分页）→ 底部 ts-tip-bar。
              保留 .query-card / .table-card / .table-toolbar / .el-table__row（AppMain 内滚 + e2e_w4_demand.py）。
  当前版本：   3.1
  创建信息：   AI研发（W4） 2026-12-11
  修改记录：
    - 2026-12-14：R10 UA-77：快捷筛选改 ts-seg（含计数徽标）；操作列固定 3 槽位（不可用置灰）
    - 2026-12-13：UI 改版 R6（统计卡并入工具行计数；操作列文字链 ≤3；dict-tag → ts-tag）
    - 2026-12-13：R7 F-17 单卡改 ts-card--tabs：「需求列表」默认排除已转线索需求，「已转化」页签（converted=true）只看已转化；
                  F-12 认领 / 跟进按钮完全以后端 canClaim / canFollow 为准；积木回收 ts-filter__switch（删本地样式）
    - 2026-12-14：R8-C3 UA-26：范围 / 权限两枚标签合并为 ts-tip-bar--plain；「仅看我的」switch → 工具行 checkbox（筛选 8 项 → 7 项）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">需求库</div>
        <div class="ts-page-head__desc page-head__desc">统一结构化录入与归档来自生态伙伴（客户）的需求信息；录入后进入部门待认领队列，认领后跟进、匹配资源并可转为线索。</div>
      </div>
      <div class="ts-page-head__extra">
        <el-button v-hasPermi="['ts:demand:add']" type="primary" @click="openForm()">+ 录入客户需求</el-button>
      </div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="tab" class="library-tabs" @tab-change="onTabChange">
        <el-tab-pane name="ACTIVE"><template #label>需求列表<span v-if="tab === 'ACTIVE' && total" class="ts-tabs__count">{{ total }}</span></template></el-tab-pane>
        <el-tab-pane name="CONVERTED"><template #label>已转化<span v-if="stats.toClue" class="ts-tabs__count">{{ stats.toClue }}</span></template></el-tab-pane>
      </el-tabs>
      <!-- R8-C3 UA-26：范围 + 权限说明合并为一条 ts-tip-bar--plain（去两枚标签并排的高密度头部） -->
      <div class="ts-tip-bar ts-tip-bar--plain scope-row">
        <span>当前数据范围：<b>{{ (userStore as any).deptName || '本人' }}{{ (userStore as any).deptName ? '（本部门）' : '' }}</b> · 本人 / 本部门需求可见，跨部门不可见；未发布到需求超市的需求仅录入人可见</span>
      </div>

      <div class="ts-filter query-card" style="--ts-filter-cols: 4">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">关键字</label>
            <el-input v-model="query.keyword" placeholder="需求名称 / 编号 / 提出方 / 标签" clearable maxlength="50" @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">需求类型</label>
            <el-select v-model="query.demandTypes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_demand_type" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">所属行业</label>
            <el-select v-model="query.industryCodes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">状态</label>
            <el-select v-model="query.demandStatusList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_demand_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">紧急程度</label>
            <el-select v-model="query.urgencyList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_urgency" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">来源</label>
            <el-select v-model="query.demandSources" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_demand_source" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">录入时间</label>
            <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" />
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
            <!-- R8-C3 UA-26：「仅看我的」从筛选栅格里的 switch 改为工具行 checkbox，与快捷按钮同高 -->
            <el-checkbox v-model="query.mineOnly" class="ml-2" @change="search">仅看我的（本人录入 / 认领）</el-checkbox>
            <template v-if="tab === 'ACTIVE'">
              <el-divider direction="vertical" />
              <!-- R10 UA-77：快捷筛选 plain 按钮 → ts-seg 分段切换（与查询 / 重置操作组区分） -->
              <el-radio-group :model-value="quickKey" class="ts-seg" @change="(v: string | number | boolean | undefined) => quickFilter(String(v) as keyof DemandStats)">
                <el-radio-button value="">全部</el-radio-button>
                <el-radio-button value="UNCLAIMED">待认领<span class="ts-tabs__count">{{ stats.UNCLAIMED ?? 0 }}</span></el-radio-button>
                <el-radio-button value="FOLLOWING">跟进中<span class="ts-tabs__count">{{ stats.FOLLOWING ?? 0 }}</span></el-radio-button>
              </el-radio-group>
            </template>
          </div>
          <div class="ts-table-toolbar__right">共 {{ total }} 条<template v-if="tab === 'ACTIVE'"> · 已转线索 {{ stats.toClue ?? 0 }}（见「已转化」页签）</template></div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" @sort-change="onSortChange">
        <el-table-column prop="demandNo" label="需求编号" width="170" />
        <el-table-column label="需求名称" min-width="220">
          <template #default="{ row }">
            <b class="link ts-cell-title" @click="openDetail(row)">{{ row.demandName }}</b>
           <span v-if="row.tags" class="ts-cell-sub">{{ splitTags(row.tags).join(' · ') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="行业" width="96">
          <template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ row.industryName || '—' }}</span></template>
        </el-table-column>
        <el-table-column prop="proposerName" label="提出方" min-width="160" show-overflow-tooltip />
        <el-table-column prop="urgency" label="紧急程度" width="96" sortable="custom">
          <template #default="{ row }"><span class="ts-tag" :class="urgencyClass(row.urgency)">{{ dictLabel(ts_urgency, row.urgency) }}</span></template>
        </el-table-column>
        <el-table-column label="类型" width="110">
          <template #default="{ row }">{{ dictLabel(ts_demand_type, row.demandType) }}</template>
        </el-table-column>
        <el-table-column label="来源" width="90">
          <template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ dictLabel(ts_demand_source, row.demandSource) }}</span></template>
        </el-table-column>
        <el-table-column prop="createTime" label="录入时间" width="150" sortable="custom">
          <template #default="{ row }">{{ fmtTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column prop="demandStatus" label="状态" width="100" sortable="custom">
          <template #default="{ row }"><span :class="pillClass(row.demandStatus)">{{ dictLabel(ts_demand_status, row.demandStatus) }}</span></template>
        </el-table-column>
        <el-table-column label="认领人" min-width="150">
          <template #default="{ row }">
            <template v-if="row.claimUserName"><span class="ts-cell-title">{{ row.claimUserName }}</span><span class="ts-cell-sub">{{ row.claimDeptName }} · {{ row.followCount || 0 }} 次跟进</span></template>
            <template v-else><span class="text-gray-400">未认领</span><span class="ts-cell-sub">{{ row.ownerDeptName || '—' }}</span></template>
          </template>
        </el-table-column>
        <el-table-column label="超市 / 线索" width="150">
          <template #default="{ row }">
           <span v-if="row.shelfStatus" :class="pillClass(row.shelfStatus)">{{ shelfLabel(row.shelfStatus) }}</span>
            <span v-else class="text-gray-400">未发布</span>
            <el-link v-if="row.clueNo" type="primary" :underline="false" class="ts-cell-sub" @click="goClue(row)">{{ row.clueNo }}</el-link>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <!-- R10 UA-77：操作列固定 3 槽位（详情 ｜ 认领/跟进 ｜ 编辑/删除），不可用置灰占位，行间不再错位 -->
            <div class="ts-ops ts-ops--slots">
              <el-button link type="primary" @click="openDetail(row)">详情</el-button>
              <el-button v-if="row.canClaim" v-hasPermi="['ts:demandMarket:claim']" link type="primary" @click="doClaim(row)">认领</el-button>
              <el-button v-else-if="row.canFollow" v-hasPermi="['ts:demand:follow']" link type="primary" @click="openDetail(row, 'follow')">跟进</el-button>
              <el-button v-else link disabled>跟进</el-button>
              <el-button v-if="row.demandStatus === 'DRAFT' && row.canEdit" v-hasPermi="['ts:demand:remove']" link type="danger" @click="doRemove(row)">删除</el-button>
              <el-button v-else-if="row.canEdit" v-hasPermi="['ts:demand:edit']" link type="primary" @click="openForm(row)">编辑</el-button>
              <el-button v-else link disabled>编辑</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar">
      <span>规则说明：需求库为<b>内部 CRM 性质的客户需求</b>（区别于门户交易需求）；状态流转 待认领 → 跟进中 → 已转线索 / 已关闭；<b>需求须发布到需求超市并经空间管理员审核通过后方可被认领</b>，未发布前仅录入人可见、可跟进；认领后他人不可再认领；已转为线索的需求移入「已转化」页签；数据权限复用部门范围。</span>
    </div>

    <demand-form v-model="form.visible" :demand-id="form.id" @saved="afterChange" />
    <demand-detail-dialog v-model="detail.visible" :demand-id="detail.id" :initial-tab="detail.tab" @changed="afterChange" @edit="(id: number | string) => openForm({ demandId: id } as TsDemandVo)" />
    <demand-claim-dialog v-model="claim.visible" :demand="claim.row" @claimed="afterChange" />
  </div>
</template>

<script setup lang="ts" name="DemandLibrary">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { getDemandStats, listDemand, removeDemandDraft } from '@sx2a/api/trustspace/demand';
import type { DemandStats, TsDemandQuery, TsDemandVo } from '@sx2a/api/trustspace/demand/types';
import { INDUSTRIES, pillClass } from '@sx2a/enums/trustspace';
import { useConfirmAction, usePageList } from '@sx2a/hooks/trustspace';
import { useUserStore } from '@/store/modules/user';
import { fmtTime } from '@sx2a/utils/trustspace/format';
import DemandForm from './form.vue';
import DemandDetailDialog from './detail.vue';
import DemandClaimDialog from './claim.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_demand_status, ts_demand_type, ts_demand_source, ts_urgency } = toRefs<any>(
  sx2aUseDict('ts_demand_status', 'ts_demand_type', 'ts_demand_source', 'ts_urgency')
);
const dictLabel = (dict: any[], v?: string) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const shelfLabel = (s?: string) => ({ AUDITING: '审核中', ON: '超市已发布', OFF: '已下架', EXPIRED: '已过期' } as Record<string, string>)[s || ''] || s || '—';
const urgencyClass = (u?: string) => (({ URGENT: 'ts-tag--danger', HIGH: 'ts-tag--danger', MEDIUM: 'ts-tag--warning', LOW: 'ts-tag--grey' }) as Record<string, string>)[u || ''] ?? 'ts-tag--grey';
const splitTags = (t?: string) => (t || '').split(/[,，;；\s]+/).filter(Boolean).slice(0, 4);
const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const dateRange = ref<[string, string] | null>(null);
/** F-17：ACTIVE 默认列表（后端排除 clue_id 不为空）；CONVERTED 只看已转化 */
const tab = ref<'ACTIVE' | 'CONVERTED'>('ACTIVE');
const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset, onSortChange } = usePageList<TsDemandQuery, TsDemandVo>({
  fetcher: (q) => listDemand({ ...q, converted: tab.value === 'CONVERTED' ? true : undefined }),
  initialQuery: () => ({ keyword: '', industryCodes: [], demandStatusList: [], demandTypes: [], demandSources: [], urgencyList: [], mineOnly: false }),
  sortable: ['createTime', 'urgency', 'demandStatus', 'lastFollowTime', 'expectedValue', 'claimTime'],
  pageSize: 20,
  immediate: false
});
const syncQuery = () => {
  query.createTimeFrom = dateRange.value?.[0];
  query.createTimeTo = dateRange.value?.[1] ? dateRange.value[1] + ' 23:59:59' : undefined;
};
const load = () => { syncQuery(); return rawLoad(); };
const search = () => { syncQuery(); return rawSearch(); };
const handleReset = () => { dateRange.value = null; return reset(); };
const onTabChange = () => { pageNum.value = 1; search(); };

// ---------------------------------------------------------------- 统计（并入工具行）
const stats = ref<Partial<DemandStats>>({});
const loadStats = async () => {
  try { stats.value = (await getDemandStats()).data || {}; } catch { stats.value = {}; }
};
const quickFilter = (key: keyof DemandStats) => {
  query.demandStatusList = key === 'UNCLAIMED' || key === 'FOLLOWING' ? [key] : [];
  search();
};
/** R10 UA-77：快捷分段的当前值 —— 仅当状态筛选恰为单个 UNCLAIMED / FOLLOWING 时高亮 */
const quickKey = computed(() => (query.demandStatusList?.length === 1 && ['UNCLAIMED', 'FOLLOWING'].includes(query.demandStatusList[0]) ? query.demandStatusList[0] : ''));
const afterChange = () => { load(); loadStats(); };

// ---------------------------------------------------------------- 弹窗
const form = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const openForm = (row?: TsDemandVo) => { form.id = row?.demandId; form.visible = true; };
const detail = reactive<{ visible: boolean; id?: number | string; tab: string }>({ visible: false, tab: 'follow' });
const openDetail = (row: TsDemandVo, tab = 'follow') => { detail.id = row.demandId; detail.tab = tab; detail.visible = true; };
const goClue = (row: TsDemandVo) => router.push({ path: '/sx2/eco-management/crm/clue', query: { clueId: String(row.clueId) } });
const claim = reactive<{ visible: boolean; row?: TsDemandVo }>({ visible: false });
const doClaim = (row: TsDemandVo) => { claim.row = row; claim.visible = true; };

const { run } = useConfirmAction();
const doRemove = (row: TsDemandVo) =>
  run({ message: `确认删除草稿「${row.demandName}」？删除后该需求及其跟进记录一并归档，暂不可见。建议优先使用「需求关闭」保留业务沉淀。`, type: 'error', successText: '已删除' }, () => removeDemandDraft(row.demandId), afterChange);

onMounted(async () => {
  if (route.query.tab === 'CONVERTED') tab.value = 'CONVERTED';
  await Promise.all([load(), loadStats()]);
  if (route.query.demandId) { detail.id = String(route.query.demandId); detail.visible = true; }
  if (route.query.action === 'create') openForm();
});
</script>

<style lang="scss" scoped>
.scope-row { margin: 0 0 12px; } // R8-C3 UA-26：合并为 ts-tip-bar--plain
</style>
