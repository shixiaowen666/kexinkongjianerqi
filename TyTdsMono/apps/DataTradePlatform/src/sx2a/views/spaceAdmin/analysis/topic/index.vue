<!--
  标题：      spaceAdmin/analysis/topic/index.vue
  功能：      P22 深度专题分析：4 专题（交易 / 需求 / 伙伴 / 产品）× 维度（行业 / 区域 / 类型 / 时间）切换，Top20 / Top50 表格 + 柱图，导出 Excel（即当前筛选视图）
  说明：      数据来源 GET /trustspace/stat/topic；导出 POST /trustspace/stat/topic/export（proxy.download，行数 ≤50）；
              维度随专题联动（PRD：每个专题最多 3 个可选维度 + 时间）；页面标注仅统计当前可见范围；点击行下钻到 P21（带 spaceId / 行业）。
  当前版本：   3.0
  创建信息：   AI研发（W6） 2026-12-12
  修改记录：
    - 2026-12-14：R8-C3 UA-22：分析条件四行控件 → ts-filter 3 列栅格（专题 ts-seg / 维度 ts-tag-cloud / 排名 ts-seg / 空间 / 时间 / 区间）；「累计」列 fixed right；右栏 34%
    - 2026-12-13：阶段 2 UI 改版（UI-W6-2）：按墨刀 space/049 改为 ts-page / 页头右上导出 / 单张 ts-card（分析对象按钮组 → ts-filter 维度 chips + 空间 / 周期 / Top → 生成分析 → ts-two-col 左表右图）/ ts-tip-bar；
      图表配色取 CSS 变量；保留 .topic-page .topic-group .dim-group .period-group .topic-table .sort-tag .query-card .table-card .table-toolbar；维度 chip 由 el-radio-button 改为 .topic-chip（e2e_w6_analysis.py 同步）
-->
<template>
  <div class="ts-page list-page topic-page">
    <!-- 页头：标题 + 说明，右上 导出（墨刀 049） -->
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">深度专题分析</div>
        <div class="ts-page-head__desc page-head__desc">
          面向各业务部门负责人的多维度、可交互深度分析工具，解决特定业务问题；支持维度组合与导出。
          仅统计当前可见范围（{{ spaceLabel }}）· 周期 {{ data?.periodStart || '—' }} ~ {{ data?.periodEnd || '—' }}。
        </div>
      </div>
      <div class="ts-page-head__extra">
        <el-button :loading="loading" @click="load">刷新</el-button>
        <el-button v-hasPermi="['ts:topic:export']" :disabled="!data?.rows?.length" @click="onExport">导出 Excel</el-button>
      </div>
    </div>

    <!-- 分析条件卡：分析对象（专题）通栏 → 维度组合 chips + 周期 / 空间 / Top → 生成分析 -->
    <div class="ts-card table-card">
      <!-- R8-C3 UA-22：分析条件统一进 ts-filter 3 列栅格（专题 / 维度 / 排名 三个选择器同宽同高；空间 / 时间 / 自定义区间第二行） -->
      <div class="ts-card__title">分析对象</div>
      <div class="ts-filter query-card topic-filter" style="--ts-filter-cols: 3">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">分析专题</label>
            <el-radio-group v-model="topic" class="ts-seg topic-group topic-radio" @change="onTopicChange">
              <el-radio-button v-for="t in TOPICS" :key="t.value" :value="t.value">{{ t.label }}</el-radio-button>
            </el-radio-group>
          </div>
          <div class="ts-filter__row topic-filter__dims">
            <label class="ts-filter__label">维度组合</label>
            <div class="dim-group topic-chips ts-tag-cloud">
              <span v-for="d in dimOptions" :key="d.value" class="ts-tag ts-tag--grey topic-chip" :class="{ 'is-active': dim === d.value }" @click="onDimClick(d.value)">{{ d.label }}</span>
            </div>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">排名范围</label>
            <el-radio-group v-model="limit" class="ts-seg" @change="load">
              <el-radio-button :value="20">Top 20</el-radio-button>
              <el-radio-button :value="50">Top 50</el-radio-button>
            </el-radio-group>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">空间范围</label>
            <el-select v-model="spaceId" @change="load">
              <el-option v-if="isAdmin" label="全部空间" value="0" />
              <el-option v-for="s in spaceStore.mySpaces" :key="s.spaceId" :label="s.spaceName" :value="String(s.spaceId)" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">时间范围</label>
            <el-select v-model="period" class="period-group" @change="onPeriodChange">
              <el-option v-for="o in periodOptions" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
          </div>
          <div v-if="period === 'CUSTOM'" class="ts-filter__row">
            <label class="ts-filter__label">自定义区间</label>
            <el-date-picker
              v-model="range"
              type="daterange"
              value-format="YYYY-MM-DD"
              start-placeholder="开始"
              end-placeholder="结束"
              :disabled-date="(d: Date) => d.getTime() > Date.now()"
              @change="load"
            />
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="load">生成分析</el-button>
          </div>
          <div class="ts-table-toolbar__right">
            {{ topicMeta.label }} · 合计{{ primaryLabel }} <b class="ml-1">{{ primaryIsAmount ? fmtAmount(data?.totalAmount) : fmtNum(data?.totalCount) }}</b>
            <span v-if="!primaryIsAmount" class="ml-3">关联交易额 <b>{{ fmtAmount(data?.totalAmount) }}</b></span>
            <span class="ml-3">Top3 集中度 <b>{{ top3Percent }}%</b></span>
          </div>
        </div>
      </div>

      <!-- 分析区：左 交叉表 / 右 柱图（墨刀 049 两栏） -->
      <div class="topic-two-col ts-two-col">
        <div class="topic-two-col__main">
          <div class="ts-card__title">
            <span>{{ topicMeta.label }} × {{ dimMeta.label }}（{{ primaryLabel }}）</span>
            <span class="ts-tag ts-tag--grey ml-2 sort-tag">按{{ SORT_LABEL[sortBy] }}排序</span>
            <span class="flex-1" />
            <span class="ts-card__sub">点击「交易额 / 订单数 / 环比」表头切换排序；点击行下钻到总览</span>
          </div>
          <el-table v-loading="loading" :data="data?.rows || []" class="ts-table topic-table" max-height="560" :default-sort="defaultSort" @row-click="drill" @sort-change="onSortChange">
            <el-table-column prop="rank" label="#" width="48" align="center" />
            <el-table-column prop="objName" :label="dimMeta.label" min-width="180" show-overflow-tooltip>
              <template #default="{ row }">
                <span v-if="dim === 'INDUSTRY'" class="dotc mr-1" :style="{ background: industryOf(row.industryCode || row.objId)?.color }" />
                <span class="ts-cell-title link">{{ row.objName }}</span>
              </template>
            </el-table-column>
            <el-table-column v-if="dim !== 'INDUSTRY' && dim !== 'TIME'" prop="spaceName" label="所属空间" min-width="130" show-overflow-tooltip />
            <el-table-column prop="orderCount" label="订单数" width="90" align="right" sortable="custom" :sort-orders="['descending']" />
            <el-table-column prop="orderAmount" label="交易额" width="130" align="right" sortable="custom" :sort-orders="['descending']"><template #default="{ row }">{{ fmtAmount(row.orderAmount) }}</template></el-table-column>
            <el-table-column v-if="topic === 'DEMAND'" prop="demandCount" label="需求数" width="80" align="right" />
            <el-table-column v-if="topic === 'PARTNER'" prop="partnerCount" label="伙伴数" width="80" align="right" />
            <el-table-column prop="momRate" label="环比" width="100" align="right" sortable="custom" :sort-orders="['descending']">
              <template #default="{ row }">
                <span v-if="sortBy !== 'MOM'" class="text-placeholder">—</span>
                <span v-else :class="ratioClass(row.momRate === null || row.momRate === undefined ? null : Number(row.momRate))">{{ ratioText(row.momRate === null || row.momRate === undefined ? null : Number(row.momRate)) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="percent" label="占比" width="140">
              <template #default="{ row }">
                <el-progress :percentage="Math.min(100, Number(row.percent || 0))" :stroke-width="8" :format="(p: number) => p.toFixed(1) + '%'" />
              </template>
            </el-table-column>
            <el-table-column prop="cumPercent" label="累计" width="76" align="right" fixed="right"><template #default="{ row }">{{ Number(row.cumPercent || 0).toFixed(1) }}%</template></el-table-column>
          </el-table>
        </div>
        <div class="topic-two-col__aside">
          <div class="ts-card__title">
            <span>钻取：{{ data?.rows?.[0]?.objName || '—' }} 领先</span>
            <span class="ts-card__sub">{{ data?.rows?.[0] ? fmtPrimary(data.rows[0]) : '暂无数据' }}</span>
          </div>
          <stat-chart :option="chartOption" :empty="!data?.rows?.length" :height="chartHeight" @click="onBarClick" />
          <div class="ts-card__sub mt-2">点击任意柱条 / 表格行可下钻到生态经营总览（带空间 / 行业参数）。</div>
        </div>
      </div>
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">设计说明：专题分析 = 预置维度组合的参数化查询（专题 × 维度 × 周期 × 排序），不做自助 BI；<b>排名榜 Top 20，下钻明细 Top 50</b>，超出请缩小筛选范围；图表复用一期 ECharts。</div>
  </div>
</template>

<script setup lang="ts">
import { download as sx2aDownload } from '@sx2a/utils/download';
import type { EChartsOption } from 'echarts';
import { getStatTopic, TOPIC_EXPORT_URL } from '@sx2a/api/trustspace/stat';
import { TOPIC_PERIODS } from '@sx2a/api/trustspace/stat/types';
import type { StatDim, StatPeriod, StatSortBy, StatTopic, TsStatTopicVo, TsStatTopItemVo } from '@sx2a/api/trustspace/stat/types';
import { usePeriodOptions } from '../usePeriodOptions';
import { industryOf } from '@sx2a/enums/trustspace';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';
import { useUserStore } from '@/store/modules/user';
import { checkRole } from '@sx2a/utils/permission';
import { fmtAmount, ratioClass, ratioText } from '@sx2a/utils/trustspace/format';
import StatChart from '../cockpit/components/StatChart.vue';
import { axisStyle as themeAxis, chartColors, wanFormatter } from '../cockpit/components/chartTheme';

defineOptions({ name: 'AnalysisTopic' });

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const route = useRoute();
const spaceStore = useSpaceStore();
const userStore = useUserStore();
const isAdmin = computed(() => checkRole(['superadmin', 'ts_admin', 'ts_operator']) || userStore.roles.includes('admin'));

const TOPICS: { value: StatTopic; label: string; dims: StatDim[]; primary: string }[] = [
  { value: 'TRADE', label: '交易专题', dims: ['INDUSTRY', 'REGION', 'TYPE', 'TIME'], primary: '交易额' },
  { value: 'DEMAND', label: '需求专题', dims: ['INDUSTRY', 'REGION', 'TYPE', 'TIME'], primary: '需求数' },
  { value: 'PARTNER', label: '伙伴专题', dims: ['INDUSTRY', 'REGION', 'TYPE', 'TIME'], primary: '伙伴数' },
  { value: 'PRODUCT', label: '产品专题', dims: ['INDUSTRY', 'REGION', 'TYPE', 'TIME'], primary: '交易额' }
];
const DIM_LABEL: Record<StatTopic, Record<StatDim, string>> = {
  TRADE: { INDUSTRY: '行业', REGION: '区域', TYPE: '产品', TIME: '时间' },
  DEMAND: { INDUSTRY: '行业', REGION: '区域', TYPE: '需求类型', TIME: '时间' },
  PARTNER: { INDUSTRY: '行业', REGION: '区域', TYPE: '主体类型', TIME: '时间' },
  PRODUCT: { INDUSTRY: '行业', REGION: '区域', TYPE: '产品', TIME: '时间' }
};

const topic = ref<StatTopic>((route.query.topic as StatTopic) || 'TRADE');
const dim = ref<StatDim>((route.query.dim as StatDim) || 'INDUSTRY');
const period = ref<StatPeriod>('90D');
const range = ref<[string, string] | null>(null);
const limit = ref<20 | 50>(20);
const sortBy = ref<StatSortBy>('AMOUNT');
const SORT_LABEL: Record<StatSortBy, string> = { AMOUNT: '交易额', COUNT: '订单量', MOM: '环比增幅' };
const SORT_PROP: Record<StatSortBy, string> = { AMOUNT: 'orderAmount', COUNT: 'orderCount', MOM: 'momRate' };
const defaultSort = computed(() => ({ prop: SORT_PROP[sortBy.value], order: 'descending' as const }));
const periodOptions = usePeriodOptions(TOPIC_PERIODS);
const spaceId = ref('');
const loading = ref(false);
const data = ref<TsStatTopicVo>();

const topicMeta = computed(() => TOPICS.find((t) => t.value === topic.value)!);
const dimOptions = computed(() => topicMeta.value.dims.map((d) => ({ value: d, label: DIM_LABEL[topic.value][d] })));
const dimMeta = computed(() => dimOptions.value.find((d) => d.value === dim.value) || dimOptions.value[0]);
const primaryIsAmount = computed(() => data.value?.primaryMetric === 'orderAmount');
const primaryLabel = computed(() => topicMeta.value.primary);
const spaceLabel = computed(() => (spaceId.value === '0' ? '全部空间' : spaceStore.mySpaces.find((s) => String(s.spaceId) === spaceId.value)?.spaceName || '当前空间'));
const chartHeight = computed(() => `${Math.max(320, Math.min(560, (data.value?.rows?.length || 0) * 26 + 60))}px`);

const fmtNum = (v?: number | string | null) => Number(v ?? 0).toLocaleString('zh-CN');
const primaryValue = (r: TsStatTopItemVo) => Number(r[(data.value?.primaryMetric || 'orderAmount') as keyof TsStatTopItemVo] ?? 0);
const fmtPrimary = (r: TsStatTopItemVo) => (primaryIsAmount.value ? `${fmtAmount(primaryValue(r))} 元` : `${fmtNum(primaryValue(r))} · 占比 ${Number(r.percent || 0).toFixed(1)}%`);
const top3Percent = computed(() => (data.value?.rows || []).slice(0, 3).reduce((s, r) => s + Number(r.percent || 0), 0).toFixed(1));

const params = () => ({
  spaceId: spaceId.value === '' ? undefined : spaceId.value,
  period: period.value,
  start: period.value === 'CUSTOM' ? range.value?.[0] : undefined,
  end: period.value === 'CUSTOM' ? range.value?.[1] : undefined,
  topic: topic.value,
  dim: dim.value,
  limit: limit.value,
  sortBy: sortBy.value
});

const load = async () => {
  if (period.value === 'CUSTOM' && !range.value) return;
  loading.value = true;
  try {
    data.value = (await getStatTopic(params())).data;
  } finally {
    loading.value = false;
  }
};
/** 表头排序 → 服务端 sortBy（只允许降序；再次点击同列不变） */
const onSortChange = ({ prop }: { prop?: string; order?: string | null }) => {
  const next = (Object.keys(SORT_PROP) as StatSortBy[]).find((k) => SORT_PROP[k] === prop);
  if (!next || next === sortBy.value) return;
  sortBy.value = next;
  load();
};
const onDimClick = (d: StatDim) => {
  if (dim.value === d) return;
  dim.value = d;
  load();
};
const onTopicChange = () => {
  if (!topicMeta.value.dims.includes(dim.value)) dim.value = topicMeta.value.dims[0];
  load();
};
const onPeriodChange = () => {
  if (period.value !== 'CUSTOM') {
    range.value = null;
    load();
  }
};
const onExport = () => {
  sx2aDownload(TOPIC_EXPORT_URL, params(), `专题分析_${topic.value}_${dim.value}_${Date.now()}.xlsx`);
};
const drill = (row: TsStatTopItemVo) => {
  if (row.spaceId && String(row.spaceId) !== '0') spaceStore.setCurrentSpace(row.spaceId);
  router.push({ path: '/sx2/industry-space/analysis/cockpit', query: { spaceId: String(row.spaceId || spaceId.value || 0), topic: topic.value, dim: dim.value } });
};
const onBarClick = (p: { dataIndex?: number }) => {
  const rows = data.value?.rows || [];
  const r = rows[rows.length - 1 - (p.dataIndex ?? -1)];
  if (r) drill(r);
};

const chartOption = computed<EChartsOption>(() => {
  const rows = [...(data.value?.rows || [])].reverse();
  const c = chartColors();
  const axisStyle = themeAxis();
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps: any) => `${ps[0].name}<br/>${primaryLabel.value} ${primaryIsAmount.value ? fmtAmount(ps[0].value) : ps[0].value} · 占比 ${rows[ps[0].dataIndex]?.percent ?? 0}%` },
    grid: { left: 110, right: 48, top: 8, bottom: 24 },
    xAxis: { type: 'value', ...axisStyle, axisLine: { show: false }, axisLabel: { ...axisStyle.axisLabel, formatter: wanFormatter } },
    yAxis: { type: 'category', data: rows.map((r) => r.objName), ...axisStyle, splitLine: { show: false }, axisLabel: { ...axisStyle.axisLabel, color: c.textRegular, width: 100, overflow: 'truncate' } },
    series: [{ type: 'bar', data: rows.map((r) => ({ value: primaryValue(r), itemStyle: { color: dim.value === 'INDUSTRY' ? industryOf(r.industryCode || r.objId)?.color || c.primary : c.primary } })), barMaxWidth: 14, itemStyle: { borderRadius: [0, 3, 3, 0] }, label: { show: true, position: 'right', color: c.textSecondary, fontSize: 12, formatter: (p: any) => (primaryIsAmount.value ? fmtAmount(p.value) : p.value) } }]
  };
});

onMounted(async () => {
  await spaceStore.loadMySpaces();
  spaceId.value = isAdmin.value ? '0' : spaceStore.currentSpaceId || String(spaceStore.mySpaces[0]?.spaceId || '');
  if (!topicMeta.value.dims.includes(dim.value)) dim.value = 'INDUSTRY';
  await load();
});
</script>

<style lang="scss" scoped>
/* 阶段 2 UI：墨刀 049 — 分析对象通栏按钮组、维度 chips、左表右图两栏（左宽右窄：覆盖 ts-two-col 列宽） */
/* R8-C3 UA-22：分析条件进 ts-filter 3 列栅格；专题 / 排名用 ts-seg；维度 chips 复用 ts-tag-cloud */
.topic-filter { margin-top: 0; }
.topic-filter__dims { min-width: 0; }
.topic-chips { min-height: 32px; align-items: center; }
.topic-chip { cursor: pointer; user-select: none; }
/* 右栏图卡 34%，表格列「累计」fixed right，窄屏不再被图卡遮住 */
.topic-two-col { --ts-aside-w: 34%; margin-top: 16px; }
.topic-two-col__main, .topic-two-col__aside { min-width: 0; }
.topic-table :deep(.el-table__row) { cursor: pointer; }
.text-placeholder { color: var(--el-text-color-placeholder); }
@media (max-width: 1200px) {
  .topic-two-col { grid-template-columns: 1fr; }
}
</style>
