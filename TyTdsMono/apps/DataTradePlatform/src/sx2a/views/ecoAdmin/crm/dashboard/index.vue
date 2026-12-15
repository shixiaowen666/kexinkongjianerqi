<!--
  标题：      ecoAdmin/crm/dashboard/index.vue
  功能：      P13 多维分析看板（生态管理端 · 商机管理，菜单 3304）
  说明：      汇总卡 → 商机总量与赢单趋势（月）+ 维度签约额分布（页签切换 行业 / 区域 / 阶段 / 负责人）
              → 转化漏斗（线索→商机→方案报价→商务谈判→赢单）+ 交叉表（行业 × 阶段）→ 维度分布明细（点击下钻到 W5 商机列表页带参数）。
              接口 /trustspace/perf/board；数据范围按角色收敛。
  当前版本：   3.0
  创建信息：   AI研发(W7) 2026-12-12
  修改记录：
    - 2026-12-13：阶段 2 UI 改版（UI-W6-4，W6 代改）：按墨刀 eco/101 改为 ts-page / ts-page-head（右侧 时间 + 应用筛选）/ ts-stat-grid /
      2×2 ts-card（趋势图 ｜ 维度签约额分布 ts-card--tabs 页签 ｜ 转化漏斗 ｜ 交叉分析）/ 维度明细 ts-table / ts-tip-bar；
      图表统一走 StatChart + chartTheme（CSS 变量取色，页面不写死色值）；漏斗 / 分布条改纯 DOM 条形。
    - 2026-12-14：R8-C3 UA-35：漏斗条居中成梯形、条内仅数量（金额 / 占比移至右侧列，不再截断）；分布条行高 40 + 排名序号与漏斗对齐
      保留 .board-page .query-card .table-card .dim-table .funnel .funnel__row(5 级) .stat-card .stat-card__value .el-table__row（e2e_w7_report 依赖）
-->
<template>
  <div class="ts-page list-page board-page">
    <!-- 页头：左标题 + 说明；右侧筛选（墨刀 101 右上「时间 / 应用筛选」） -->
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">多维分析看板</div>
        <div class="ts-page-head__desc page-head__desc">从时间、行业、区域、阶段、负责人维度交叉分析商机总量、转化率与签约额；点击维度行可下钻到商机列表。数据范围：{{ board?.scopeName || '—' }}。</div>
      </div>
      <div class="ts-page-head__extra board-head__filters query-card">
        <div class="board-head__row">
          <label class="ts-filter__label">时间</label>
          <el-radio-group v-model="query.period" class="period-group" @change="onPeriodChange">
            <el-radio-button value="THIS_MONTH">本月</el-radio-button>
            <el-radio-button value="THIS_QUARTER">本季</el-radio-button>
            <el-radio-button value="YEAR">本年</el-radio-button>
            <el-radio-button value="90D">近 90 天</el-radio-button>
            <el-radio-button value="CUSTOM">自定义</el-radio-button>
          </el-radio-group>
          <el-date-picker v-if="query.period === 'CUSTOM'" v-model="range" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" style="width: 240px" @change="load" />
          <el-button type="primary" :loading="loading" @click="load">应用筛选</el-button>
        </div>
        <div class="board-head__row ts-card__sub">统计区间 {{ board?.periodStart || '—' }} ~ {{ board?.periodEnd || '—' }}</div>
      </div>
    </div>

    <!-- 汇总指标卡（保留 .stat-card / .stat-card__value） -->
    <div class="ts-stat-grid" style="--ts-stat-cols: 4">
      <div class="stat-card">
        <div class="stat-card__label">商机总量</div>
        <div class="stat-card__value">{{ total.oppCount }}<span class="stat-card__unit">个</span></div>
        <div class="stat-card__hint">线索 {{ total.clueCount }} 条 · 转化率 {{ pct(total.convertRate) }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__label">赢单</div>
        <div class="stat-card__value">{{ total.wonCount }}<span class="stat-card__unit">单</span></div>
        <div class="stat-card__hint">赢单率 {{ pct(total.winRate) }} · 输单 {{ total.lostCount }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__label">签约额</div>
        <div class="stat-card__value">{{ fmtAmount(total.signAmount) }}<span class="stat-card__unit">元</span></div>
        <div class="stat-card__hint">环比 <span :class="ratioClass(total.ratio)">{{ ratioText(total.ratio) }}</span></div>
      </div>
      <div class="stat-card">
        <div class="stat-card__label">商机金额</div>
        <div class="stat-card__value">{{ fmtAmount(total.oppAmount) }}<span class="stat-card__unit">元</span></div>
        <div class="stat-card__hint">{{ board?.periodStart }} ~ {{ board?.periodEnd }}</div>
      </div>
    </div>

    <!-- 第一行：商机总量与赢单趋势（月） ｜ 维度签约额分布（页签切换维度，墨刀 101「行业销售额分布」） -->
    <div class="board-grid">
      <div class="ts-card">
        <div class="ts-card__title"><span>商机总量与赢单趋势（月）</span><span class="ts-card__sub">新增商机 / 赢单（个）· 签约额（元，右轴）</span></div>
        <stat-chart :option="trendOption" :empty="!board?.trend?.length" height="260px" />
      </div>
      <div class="ts-card ts-card--tabs dim-card">
        <el-tabs v-model="query.dim" class="dim-tabs" @tab-change="load">
          <el-tab-pane v-for="(l, k) in DIM_LABEL" :key="k" :name="k" :label="`${l}签约额分布`" />
        </el-tabs>
        <div v-loading="loading" class="bar-list">
          <div v-for="(r, i) in barRows" :key="r.dimValue || i" class="bar-list__item link" @click="drill(r)">
            <div class="bar-list__head">
              <!-- R8-C3 UA-35：加排名序号，行高 40 与左侧漏斗对齐 -->
              <span class="bar-list__name"><i class="bar-list__rank" :class="{ 'is-top': i < 3 }">{{ i + 1 }}</i><span class="dotc mr-1" :style="{ background: r.color || palette[i % palette.length] }" />{{ r.dimName }}</span>
              <span class="bar-list__val">{{ useAmount ? `${fmtWan(r.signAmount)} 万` : `${r.oppCount} 个` }}</span>
            </div>
            <div class="bar-list__track"><div class="bar-list__fill" :style="{ width: `${barWidth(r)}%`, background: r.color || palette[i % palette.length] }" /></div>
          </div>
          <div v-if="!barRows.length" class="ts-empty empty-tip">期内暂无数据</div>
        </div>
      </div>
    </div>

    <!-- 第二行：转化漏斗 ｜ 交叉分析 行业 × 阶段 -->
    <div class="board-grid">
      <div class="ts-card">
        <div class="ts-card__title"><span>转化漏斗</span><span class="ts-card__sub">以线索数为 100%</span></div>
        <div class="funnel">
          <div v-for="(f, i) in board?.funnel || []" :key="f.name" class="funnel__row">
            <span class="funnel__name">{{ f.name }}</span>
            <!-- R8-C3 UA-35：条内只放数量，金额移到条右侧文字，窄条不再截断；条居中呈漏斗形 -->
            <div class="funnel__track">
              <div class="funnel__bar" :class="`funnel__bar--${i}`" :style="{ width: `${Math.max(14, f.percent)}%` }">{{ f.value }}</div>
            </div>
            <span class="funnel__meta"><b>{{ f.percent }}%</b><span v-if="f.amount != null" class="funnel__amt">{{ fmtAmount(f.amount) }} 元</span></span>
          </div>
          <div v-if="!board?.funnel?.length" class="ts-empty empty-tip">暂无数据</div>
        </div>
      </div>
      <div class="ts-card">
        <div class="ts-card__title"><span>交叉分析：行业 × 阶段</span><span class="ts-card__sub">期内新建商机数，点击行业下钻</span></div>
        <el-table :data="board?.cross || []" class="ts-table cross-table" size="small">
          <el-table-column label="行业" min-width="96" show-overflow-tooltip><template #default="{ row }"><span class="ts-cell-title link" @click="drillIndustry(row.industryCode)">{{ row.industryName }}</span></template></el-table-column>
          <el-table-column v-for="s in STAGES" :key="s.code" :label="s.label" min-width="64" align="right"><template #default="{ row }"><span :class="{ 'text-muted': !row[s.code] }">{{ row[s.code] || 0 }}</span></template></el-table-column>
          <el-table-column prop="total" label="合计" width="64" align="right"><template #default="{ row }"><b>{{ row.total }}</b></template></el-table-column>
          <template #empty><div class="ts-empty empty-tip">期内暂无商机</div></template>
        </el-table>
        <div v-if="insight" class="board-insight">洞察：{{ insight }}</div>
      </div>
    </div>

    <!-- 第三行：维度分布明细（保留 .table-card .dim-table；外层 .board-row 隔离 AppMain 内滚对 .table-card 的 flex:1 规则） -->
    <div class="board-row">
      <div class="ts-card table-card">
        <div class="ts-card__title"><span>{{ DIM_LABEL[query.dim] }}分布明细</span><span class="ts-card__sub">点击行下钻到商机列表 · 共 {{ board?.rows?.length || 0 }} 项</span></div>
        <el-table v-loading="loading" :data="board?.rows || []" class="ts-table dim-table" @row-click="drill">
          <el-table-column label="#" width="48" align="center"><template #default="{ row }">{{ row.rank }}</template></el-table-column>
          <el-table-column :label="DIM_LABEL[query.dim]" min-width="140"><template #default="{ row }"><span class="flex items-center gap-2"><span class="dotc" :style="{ background: row.color || palette[0] }" /><span class="ts-cell-title link">{{ row.dimName }}</span></span></template></el-table-column>
          <el-table-column v-if="query.dim !== 'REGION' && query.dim !== 'STAGE'" prop="clueCount" label="线索" width="80" align="right" />
          <el-table-column prop="oppCount" label="商机" width="80" align="right" />
          <el-table-column prop="wonCount" label="赢单" width="80" align="right" />
          <el-table-column v-if="query.dim !== 'STAGE'" label="赢单率" width="90" align="right"><template #default="{ row }">{{ pct(row.winRate) }}</template></el-table-column>
          <el-table-column label="签约额（元）" width="140" align="right"><template #default="{ row }"><b>{{ fmtAmount(row.signAmount) }}</b></template></el-table-column>
          <el-table-column label="占比" width="160"><template #default="{ row }"><el-progress :percentage="share(row)" :stroke-width="6" :color="row.color || palette[0]" /></template></el-table-column>
          <el-table-column v-if="query.dim !== 'STAGE'" label="环比" width="90" align="right"><template #default="{ row }"><span :class="ratioClass(row.ratio)">{{ ratioText(row.ratio) }}</span></template></el-table-column>
          <template #empty><div class="ts-empty empty-tip">期内暂无数据</div></template>
        </el-table>
      </div>
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">设计说明：看板 = 预置维度的交叉统计（行业 / 区域 / 阶段 / 负责人 × 时间），接口 /trustspace/perf/board 实时聚合；数据范围按角色收敛（{{ board?.scopeName || '—' }}）；点击维度行 / 行业名可带参下钻到商机列表。</div>
  </div>
</template>

<script setup lang="ts" name="CrmDashboard">
import type { EChartsOption } from 'echarts';
import { getPerfBoard } from '@sx2a/api/trustspace/insight';
import type { PerfDim, PerfPeriod, TsPerfBoardVo, TsPerfQuery, TsPerfRowVo } from '@sx2a/api/trustspace/insight/types';
import { fmtAmount, ratioClass, ratioText } from '@sx2a/utils/trustspace/format';
import StatChart from '@sx2a/views/spaceAdmin/analysis/cockpit/components/StatChart.vue';
import { axisStyle as themeAxis, chartColors, chartPalette, wanFormatter } from '@sx2a/views/spaceAdmin/analysis/cockpit/components/chartTheme';

const router = useRouter();
const DIM_LABEL: Record<PerfDim, string> = { INDUSTRY: '行业', REGION: '区域', STAGE: '阶段', OWNER: '负责人' };
const STAGES = [
  { code: 'CONTACT', label: '初步接触' },
  { code: 'CONFIRM', label: '需求确认' },
  { code: 'QUOTE', label: '方案报价' },
  { code: 'NEGOTIATE', label: '商务谈判' },
  { code: 'WON', label: '赢单' },
  { code: 'LOST', label: '输单' }
];
/** 系列色全部取自 CSS 变量（chartTheme），页面不写死色值 */
const palette = chartPalette();

const loading = ref(false);
const query = reactive<{ period: PerfPeriod; dim: PerfDim }>({ period: 'THIS_QUARTER', dim: 'INDUSTRY' });
const range = ref<[string, string] | null>(null);
const board = ref<TsPerfBoardVo>();
const total = computed<TsPerfRowVo>(() => board.value?.total || ({ clueCount: 0, oppCount: 0, wonCount: 0, lostCount: 0, oppAmount: 0, signAmount: 0, prevSignAmount: 0, memberCount: 0, projectCount: 0 } as TsPerfRowVo));
const pct = (v?: number | null) => (v === null || v === undefined ? '—' : `${Number(v).toFixed(1)}%`);
const fmtWan = (v?: number | null) => (Number(v || 0) / 10000).toFixed(Number(v || 0) >= 1000000 ? 0 : 1);
const share = (row: TsPerfRowVo) => {
  const sum = (board.value?.rows || []).reduce((a, r) => a + Number(r.signAmount || 0), 0) || (board.value?.rows || []).reduce((a, r) => a + r.oppCount, 0);
  const v = sum ? (Number(row.signAmount || 0) || row.oppCount) / sum : 0;
  return Math.round(v * 1000) / 10;
};
const insight = computed(() => {
  const rows = board.value?.rows || [];
  if (!rows.length) return '';
  const top = rows[0];
  const t = total.value;
  const parts = [`${DIM_LABEL[query.dim]}「${top.dimName}」签约额最高（${fmtAmount(top.signAmount)} 元，占 ${share(top)}%）`];
  if (t.convertRate != null) parts.push(`整体线索→商机转化率 ${pct(t.convertRate)}`);
  if (t.winRate != null) parts.push(`赢单率 ${pct(t.winRate)}`);
  return parts.join('；') + '。';
});

/** 维度签约额分布（横向条）：有签约额按签约额，否则按商机数；最多 8 条 */
const useAmount = computed(() => (board.value?.rows || []).some((r) => Number(r.signAmount) > 0));
const barRows = computed(() => (board.value?.rows || []).slice(0, 8));
const barWidth = (r: TsPerfRowVo) => {
  const max = Math.max(...barRows.value.map((x) => (useAmount.value ? Number(x.signAmount || 0) : x.oppCount)), 0);
  const v = useAmount.value ? Number(r.signAmount || 0) : r.oppCount;
  return max ? Math.max(2, Math.round((v / max) * 100)) : 0;
};

const trendOption = computed<EChartsOption>(() => {
  const tr = board.value?.trend || [];
  const c = chartColors();
  const axis = themeAxis();
  return {
    grid: { left: 8, right: 8, top: 36, bottom: 8, containLabel: true },
    legend: { top: 0 },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: tr.map((t) => t.label), ...axis, splitLine: { show: false } },
    yAxis: [
      { type: 'value', name: '个', minInterval: 1, ...axis, axisLine: { show: false }, nameTextStyle: { color: c.textSecondary, fontSize: 12 } },
      { type: 'value', name: '元', ...axis, axisLine: { show: false }, splitLine: { show: false }, axisLabel: { ...axis.axisLabel, formatter: wanFormatter }, nameTextStyle: { color: c.textSecondary, fontSize: 12 } }
    ],
    series: [
      { name: '新增商机', type: 'bar', data: tr.map((t) => t.oppCount), barMaxWidth: 22, itemStyle: { color: c.primaryL3, borderRadius: [3, 3, 0, 0] }, label: { show: true, position: 'top', color: c.textSecondary, fontSize: 12 } },
      { name: '赢单', type: 'bar', data: tr.map((t) => t.wonCount), barMaxWidth: 22, itemStyle: { color: c.success, borderRadius: [3, 3, 0, 0] }, label: { show: true, position: 'top', color: c.textSecondary, fontSize: 12 } },
      { name: '签约额', type: 'line', yAxisIndex: 1, smooth: true, data: tr.map((t) => t.signAmount), itemStyle: { color: c.warning }, lineStyle: { color: c.warning } }
    ]
  };
});

const params = (): TsPerfQuery => ({
  period: query.period,
  start: query.period === 'CUSTOM' ? range.value?.[0] : undefined,
  end: query.period === 'CUSTOM' ? range.value?.[1] : undefined,
  dim: query.dim,
  limit: 20
});
const onPeriodChange = () => {
  if (query.period !== 'CUSTOM') {
    range.value = null;
    load();
  }
};

const load = async () => {
  if (query.period === 'CUSTOM' && !range.value) return;
  loading.value = true;
  try {
    const res = await getPerfBoard(params());
    board.value = res.data;
  } finally {
    loading.value = false;
  }
};

/** 下钻：带维度参数跳 W5 商机列表（industryCodes / stageList / keyword(负责人) / region 由列表页按支持程度消费） */
const drill = (row: TsPerfRowVo) => {
  const q: Record<string, string> = { from: 'dashboard', period: query.period };
  if (query.dim === 'INDUSTRY') q.industryCodes = row.dimValue || '';
  else if (query.dim === 'STAGE') q.stageList = row.dimValue || '';
  else if (query.dim === 'OWNER') q.ownerUserId = row.dimValue || '';
  else q.region = row.dimValue || '';
  router.push({ path: '/sx2/eco-management/crm/opportunity', query: q });
};
const drillIndustry = (code: string) => router.push({ path: '/sx2/eco-management/crm/opportunity', query: { from: 'dashboard', industryCodes: code } });

onMounted(() => load());
</script>

<style lang="scss" scoped>
/* 阶段 2 UI：墨刀 eco/101 — 页头右侧筛选；2×2 卡片网格；维度分布条 / 漏斗条均为 DOM 条形，颜色取 CSS 变量 */
.board-head__filters { display: flex; flex-direction: column; gap: 8px; align-items: flex-end; }
.board-head__row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.board-head__row .ts-filter__label { margin: 0; }
.board-grid { display: grid; gap: 16px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.dim-card :deep(.el-tabs__header) { margin-bottom: 12px; }
.bar-list {
  min-height: 220px;
  &__item { height: 40px; box-sizing: border-box; padding: 4px 0; }
  &__head { display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: var(--el-text-color-regular); margin-bottom: 4px; }
  &__name { display: inline-flex; align-items: center; }
  &__rank { display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; margin-right: 6px; border-radius: 9px; font-style: normal; font-size: 12px; background: var(--el-fill-color-light); color: var(--el-text-color-secondary); &.is-top { background: var(--el-color-primary); color: #fff; } }
  &__val { color: var(--el-text-color-primary); font-weight: 600; }
  &__track { height: 8px; border-radius: 4px; background: var(--el-fill-color-light); overflow: hidden; }
  &__fill { height: 100%; border-radius: 4px; background: var(--el-color-primary); transition: width 0.3s; }
}
/* R8-C3 UA-35：漏斗条居中（梯形观感）、条内仅数量、金额与占比在右侧固定列；行高 40 与右卡分布条对齐 */
.funnel {
  padding: 8px 0;
  &__row { display: flex; align-items: center; gap: 12px; height: 40px; margin: 4px 0; }
  &__name { width: 64px; font-size: 13px; color: var(--el-text-color-secondary); text-align: right; flex: none; }
  &__track { flex: 1; min-width: 0; display: flex; justify-content: center; }
  &__meta { width: 132px; flex: none; display: flex; flex-direction: column; line-height: 16px; font-size: 12px; color: var(--el-text-color-secondary); b { color: var(--el-text-color-primary); font-size: 13px; } }
  &__amt { white-space: nowrap; }
  &__bar {
    height: 28px;
    line-height: 28px;
    border-radius: var(--app-radius-md, 4px);
    color: var(--el-color-white);
    text-align: center;
    font-size: 12.5px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    transition: width 0.3s;
    background: var(--el-color-primary);
    /* 五级漏斗由主色逐级变浅（墨刀 101） */
    &--1 { background: var(--el-color-primary-light-3); }
    &--2 { background: var(--el-color-primary-light-5); }
    &--3 { background: var(--el-color-primary-light-7); color: var(--el-text-color-primary); }
    &--4 { background: var(--el-color-primary-light-8); color: var(--el-text-color-primary); }
  }
}
.board-insight { margin-top: 12px; font-size: 13px; color: var(--el-text-color-regular); line-height: 20px; }
.dim-table :deep(tbody tr) { cursor: pointer; }
.text-muted { color: var(--el-text-color-placeholder); }
@media (max-width: 1200px) {
  .board-grid { grid-template-columns: 1fr; }
}
</style>
