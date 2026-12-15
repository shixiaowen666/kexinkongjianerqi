<!--
  标题：      spaceAdmin/analysis/cockpit/index.vue
  功能：      P21 生态经营总览：空间范围 + 统计周期 + 对比口径 + 7 指标卡（含环比箭头）+ 交易趋势 + 行业/区域分布 + Top10 产品/伙伴 + 60s 自动刷新 + 下钻
  说明：      数据来源 GET /trustspace/stat/{overview,trend,distribution,top}（spaceId=0 全部空间，仅管理员可选）；
              指标口径 = ts_stat_daily（订单经一期 Gateway 汇总），页面标注分母仅含当前可见范围；
              自动刷新定时器在 onBeforeUnmount 清理；下钻跳转目标页 query 以目标页 queryParams 为准。
  当前版本：   3.0
  创建信息：   AI研发（W6） 2026-12-12
  修改记录：
    - 2026-12-14：R8-C3 UA-21：页头 11 个控件两行 → 右侧仅「自动 / 刷新 / 重算」，周期 / 对比 / 空间归一为一条工具栏卡；第二 / 三行卡 stretch 等高；行业分布改 donutOption
    - 2026-12-13：阶段 2 UI 改版（UI-W6-1）：按墨刀 space/048 改为 ts-page / ts-page-head（右侧 统计周期 / 对比 / 刷新数据）/ ts-stat-grid / 每图一张 ts-card / 底部 ts-tip-bar；
      图表配色全部取自 CSS 变量（components/chartTheme.ts）；保留 .cockpit-page .stat-card .stat-card__value .space-select .period-group .top-table .metric-card[data-key]
-->
<template>
  <div class="ts-page list-page cockpit-page">
    <!-- 页头：左标题 + 说明，右侧筛选（统计周期 / 对比 / 空间）—— 按墨刀 048 -->
    <div class="ts-page-head page-head cockpit-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">
          <span class="dotc mr-2" :style="{ background: headColor }" />生态经营总览
          <span v-if="overview" class="ts-tag ts-tag--grey ml-2">{{ overview.spaceName }}</span>
        </div>
        <div class="ts-page-head__desc page-head__desc">
          面向管理层的一站式、可视化全局运营健康度视图。数据来源 = 一期交易域 + 二期生态 / 商机 / 资源库新域；
          统计周期 {{ overview?.periodStart }} ~ {{ overview?.periodEnd }}，{{ compare === 'YOY' ? '同比' : '环比' }} {{ overview?.prevStart }} ~ {{ overview?.prevEnd }}；
          分母仅含当前可见范围（{{ overview?.spaceCount || 0 }} 个空间），汇总至 {{ overview?.lastStatDate || '—' }}；在跟商机为实时。
        </div>
      </div>
      <!-- R8-C3 UA-21：页头右侧只留「自动刷新 + 刷新 / 重算」；周期 / 对比 / 空间归一到下方一条 ts-toolbar -->
      <div class="ts-page-head__extra cockpit-head__actions">
        <el-tooltip :content="autoRefresh ? '自动刷新开启（60s）' : '自动刷新已关闭'">
          <el-switch v-model="autoRefresh" inline-prompt active-text="自动" inactive-text="手动" @change="setupTimer" />
        </el-tooltip>
        <el-button type="primary" :loading="loading" @click="loadAll">刷新数据</el-button>
        <el-button v-hasPermi="['ts:cockpit:rebuild']" :loading="rebuilding" @click="onRebuild">手动重算</el-button>
      </div>
    </div>

    <!-- R8-C3 UA-21：筛选归一为一条工具栏（周期 Tab + 自定义区间 + 对比 + 空间） -->
    <div class="ts-card cockpit-toolbar">
      <div class="cockpit-toolbar__item">
        <label class="ts-filter__label">统计周期</label>
        <el-radio-group v-model="period" v-hasPermi="['ts:cockpit:period']" class="ts-seg period-group" @change="onPeriodChange">
          <el-radio-button v-for="o in periodOptions" :key="o.value" :value="o.value">{{ o.label }}</el-radio-button>
        </el-radio-group>
        <el-date-picker
          v-if="period === 'CUSTOM'"
          v-model="range"
          type="daterange"
          value-format="YYYY-MM-DD"
          start-placeholder="开始"
          end-placeholder="结束"
          :disabled-date="(d: Date) => d.getTime() > Date.now()"
          style="width: 240px"
          @change="loadAll"
        />
      </div>
      <div class="cockpit-toolbar__item">
        <label class="ts-filter__label">对比</label>
        <el-select v-model="compare" style="width: 96px" @change="loadAll">
          <el-option label="环比" value="MOM" />
          <el-option label="同比" value="YOY" />
        </el-select>
      </div>
      <div class="cockpit-toolbar__item">
        <label class="ts-filter__label">空间范围</label>
        <el-select v-model="spaceId" class="space-select" placeholder="空间范围" style="width: 200px" @change="loadAll">
          <el-option v-if="isAdmin" label="全部空间" value="0" />
          <el-option v-for="s in spaceStore.mySpaces" :key="s.spaceId" :label="s.spaceName" :value="String(s.spaceId)" />
        </el-select>
      </div>
    </div>

    <!-- 指标卡 8 张（stat-card，保留 .stat-card__value） -->
    <div v-loading="loading && !overview" class="ts-stat-grid stat-grid metric-row" style="--ts-stat-cols: 4">
      <div v-for="m in overview?.metrics || []" :key="m.key" class="stat-card metric-card" :class="{ 'stat-card--clickable': canJump(m) }" :data-key="m.key" @click="jump(m)">
        <div class="stat-card__label">{{ m.label }}</div>
        <div class="stat-card__value">{{ fmtMetric(m) }}<span v-if="m.unit === 'AMOUNT'" class="stat-card__unit">元</span></div>
        <div class="stat-card__hint">
          <template v-if="m.ratio !== null && m.ratio !== undefined">
            <span :class="ratioClass(Number(m.ratio))">{{ ratioText(Number(m.ratio)) }}</span> {{ compare === 'YOY' ? '同比' : '环比' }}
          </template>
          <template v-else>上期 {{ fmtNum(m.prevValue) }}</template>
        </div>
      </div>
    </div>

    <!-- 第二行：交易趋势（宽）+ 行业分布 -->
    <div class="cockpit-grid cockpit-grid--2">
      <div class="ts-card table-card">
        <div class="ts-card__title table-toolbar">
          <span>交易趋势</span>
          <span class="ts-card__sub">按{{ granularityLabel }}聚合：订单数（柱）/ 交易额（线，元）</span>
          <span class="flex-1" />
          <el-radio-group v-model="trendMetric" size="small">
            <el-radio-button value="trade">交易</el-radio-button>
            <el-radio-button value="eco">生态</el-radio-button>
          </el-radio-group>
        </div>
        <stat-chart :option="trendOption" :empty="!trend.length" height="320px" />
      </div>
      <div class="ts-card table-card">
        <div class="ts-card__title"><span>行业分布</span><span class="ts-card__sub">按交易额占比，点击扇区切换到该空间</span></div>
        <stat-chart :option="industryOption" :empty="!industry.length" height="320px" @click="onIndustryClick" />
      </div>
    </div>

    <!-- 第三行：子空间运营热度（区域分布）+ 热门产品 / 重点伙伴 Top10 -->
    <div class="cockpit-grid cockpit-grid--3">
      <div class="ts-card table-card">
        <div class="ts-card__title"><span>区域分布</span><span class="ts-card__sub">{{ region.length }} 个地市，按交易额</span></div>
        <div v-if="region.length === 1" class="region-single">
          <div class="region-single__name">{{ region[0].dimName || region[0].dimValue }}</div>
          <div class="region-single__value">{{ fmtAmount(region[0].orderAmount) }}</div>
          <div class="ts-card__sub">当前范围内订单仅来自该地市（{{ fmtNum(region[0].orderCount) }} 单，占比 100%）</div>
        </div>
        <stat-chart v-else :option="regionOption" :empty="!region.length" height="320px" />
      </div>
      <div class="ts-card table-card cockpit-grid__wide">
        <div class="ts-card__title">
          <span>{{ topType === 'PRODUCT' ? '热门产品 TOP10' : '重点伙伴 TOP10' }}</span>
          <el-radio-group v-model="topType" size="small" class="ml-3" @change="loadTop">
            <el-radio-button value="PRODUCT">热门产品</el-radio-button>
            <el-radio-button value="PARTNER">重点伙伴</el-radio-button>
          </el-radio-group>
          <span class="flex-1" />
          <span class="ts-card__sub">点击行下钻到明细</span>
        </div>
        <el-table v-loading="topLoading" :data="top" class="ts-table top-table" :empty-text="'暂无数据'" @row-click="drillTop">
          <el-table-column prop="rank" label="#" width="48" align="center">
            <template #default="{ row }"><span class="rank-badge" :class="{ 'rank-badge--top': row.rank <= 3 }">{{ row.rank }}</span></template>
          </el-table-column>
          <el-table-column prop="objName" :label="topType === 'PRODUCT' ? '产品' : '伙伴'" min-width="200" show-overflow-tooltip>
            <template #default="{ row }"><span class="ts-cell-title link">{{ row.objName }}</span></template>
          </el-table-column>
          <el-table-column prop="spaceName" label="所属空间" min-width="130" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="dotc mr-1" :style="{ background: industryOf(row.industryCode || undefined)?.color }" />{{ row.spaceName }}
            </template>
          </el-table-column>
          <el-table-column prop="orderCount" label="订单数" width="80" align="right" />
          <el-table-column prop="orderAmount" label="交易额" width="120" align="right">
            <template #default="{ row }">{{ fmtAmount(row.orderAmount) }}</template>
          </el-table-column>
          <el-table-column prop="percent" label="占比" width="140">
            <template #default="{ row }">
              <el-progress :percentage="Math.min(100, Number(row.percent || 0))" :stroke-width="8" :format="(p: number) => p.toFixed(1) + '%'" />
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>

    <div class="ts-tip-bar">口径说明：订单数 / 交易额取一期订单（非 CLOSED），其余指标为本空间二期数据；<b>分母仅含当前可见范围</b>；日汇总每日 00:30 生成，当日可手动重算。</div>
  </div>
</template>

<script setup lang="ts">
import type { EChartsOption } from 'echarts';
import { getStatDistribution, getStatOverview, getStatTop, getStatTrend, rebuildStat } from '@sx2a/api/trustspace/stat';
import { COCKPIT_PERIODS } from '@sx2a/api/trustspace/stat/types';
import type { StatCompare, StatPeriod, StatTopType, TsStatDistributionVo, TsStatMetricVo, TsStatOverviewVo, TsStatTopItemVo, TsStatTrendPointVo } from '@sx2a/api/trustspace/stat/types';
import { usePeriodOptions } from '../usePeriodOptions';
import { industryOf } from '@sx2a/enums/trustspace';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';
import { useUserStore } from '@/store/modules/user';
import { checkPermi, checkRole } from '@sx2a/utils/permission';
import { fmtAmount, ratioClass, ratioText } from '@sx2a/utils/trustspace/format';
import StatChart from './components/StatChart.vue';
import { axisStyle as themeAxis, chartColors, donutOption, wanFormatter } from './components/chartTheme';

defineOptions({ name: 'AnalysisCockpit' });

const REFRESH_MS = 60_000;
const router = useRouter();
const periodOptions = usePeriodOptions(COCKPIT_PERIODS);
const spaceStore = useSpaceStore();
const userStore = useUserStore();

const isAdmin = computed(() => checkRole(['superadmin', 'ts_admin', 'ts_operator']) || userStore.roles.includes('admin'));

const spaceId = ref<string>('');
const period = ref<StatPeriod>('30D');
const range = ref<[string, string] | null>(null);
const compare = ref<StatCompare>('MOM');
const autoRefresh = ref(true);
const loading = ref(false);
const topLoading = ref(false);
const rebuilding = ref(false);

const overview = ref<TsStatOverviewVo>();
const trend = ref<TsStatTrendPointVo[]>([]);
const industry = ref<TsStatDistributionVo[]>([]);
const region = ref<TsStatDistributionVo[]>([]);
const top = ref<TsStatTopItemVo[]>([]);
const topType = ref<StatTopType>('PRODUCT');
const trendMetric = ref<'trade' | 'eco'>('trade');
let timer: ReturnType<typeof setInterval> | null = null;

const headColor = computed(() => overview.value?.themeColor || industryOf(overview.value?.industryCode)?.color || chartColors().primary);
const granularityLabel = computed(() => (trend.value.length && trend.value[0].label?.length === 7 ? '月' : trend.value[0]?.label?.includes('-W') ? '周' : '日'));

const baseParams = () => ({
  spaceId: spaceId.value === '' ? undefined : spaceId.value,
  period: period.value,
  start: period.value === 'CUSTOM' ? range.value?.[0] : undefined,
  end: period.value === 'CUSTOM' ? range.value?.[1] : undefined
});

const fmtNum = (v?: number | string | null) => Number(v ?? 0).toLocaleString('zh-CN');
const fmtMetric = (m: TsStatMetricVo) => (m.unit === 'AMOUNT' ? fmtAmount(m.value) : m.unit === 'PERCENT' ? `${m.value}%` : fmtNum(m.value));

const loadTop = async () => {
  topLoading.value = true;
  try {
    top.value = (await getStatTop({ ...baseParams(), type: topType.value, limit: 10 })).data || [];
  } finally {
    topLoading.value = false;
  }
};

const loadAll = async () => {
  if (period.value === 'CUSTOM' && !range.value) return;
  if (!spaceId.value && !spaceStore.currentSpaceId && !isAdmin.value) return;
  loading.value = true;
  try {
    const p = baseParams();
    const [ov, tr, ind, reg] = await Promise.all([
      getStatOverview({ ...p, compare: compare.value }),
      getStatTrend(p),
      getStatDistribution({ ...p, dim: 'INDUSTRY' }),
      getStatDistribution({ ...p, dim: 'REGION' })
    ]);
    overview.value = ov.data;
    trend.value = tr.data || [];
    industry.value = ind.data || [];
    region.value = reg.data || [];
    await loadTop();
    // 同步 store 当前空间（非全部时），便于其他页面延续
    if (spaceId.value && spaceId.value !== '0') spaceStore.setCurrentSpace(spaceId.value);
  } finally {
    loading.value = false;
  }
};

const onPeriodChange = () => {
  if (period.value !== 'CUSTOM') {
    range.value = null;
    loadAll();
  }
};

const setupTimer = () => {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (autoRefresh.value) timer = setInterval(() => loadAll(), REFRESH_MS);
};

const onRebuild = async () => {
  try {
    await ElMessageBox.confirm('将重算昨日 ts_stat_daily / ts_stat_dim_daily（仅该日期 delete-then-insert），确认继续？', '手动重算', { type: 'warning' });
  } catch {
    return;
  }
  rebuilding.value = true;
  try {
    const r = (await rebuildStat()).data;
    ElMessage.success(`已重算 ${r.statDate}：日表 ${r.dailyRows} 行 / 维度 ${r.dimRows} 行，用时 ${r.costMs}ms`);
    await loadAll();
  } finally {
    rebuilding.value = false;
  }
};

// ---------------------------------------------------------------- 下钻
const canJump = (m: TsStatMetricVo) => !!m.route && (!m.perms || checkPermi([m.perms]));
const jump = (m: TsStatMetricVo) => {
  if (canJump(m)) router.push(m.route as string);
};
const drillTop = (row: TsStatTopItemVo) => {
  if (row.spaceId && String(row.spaceId) !== '0') spaceStore.setCurrentSpace(row.spaceId);
  if (topType.value === 'PRODUCT') {
    router.push({ path: '/sx2/industry-space/shelf/manage', query: { objType: 'PRODUCT', keyword: row.objName } });
  } else {
    router.push({ path: '/sx2/industry-space/eco/partner', query: { keyword: row.objName } });
  }
};
const onIndustryClick = (p: { dataIndex?: number }) => {
  const d = industry.value[p.dataIndex ?? -1];
  if (!d?.spaceId) return;
  if (!isAdmin.value && !spaceStore.mySpaces.some((s) => String(s.spaceId) === String(d.spaceId))) return;
  spaceId.value = String(d.spaceId);
  loadAll();
};

// ---------------------------------------------------------------- 图表 option
const trendOption = computed<EChartsOption>(() => {
  const c = chartColors();
  const axisStyle = themeAxis();
  // 全部空间用主色；单空间用空间主题色（空间身份点缀）
  const color = spaceId.value && spaceId.value !== '0' ? headColor.value : c.primary;
  const x = trend.value.map((p) => (p.label?.length === 10 ? p.label.slice(5) : p.label));
  if (trendMetric.value === 'eco') {
    return {
      tooltip: { trigger: 'axis' },
      legend: { data: ['新增需求', '新增伙伴', '活跃用户'], top: 0 },
      grid: { left: 48, right: 24, top: 32, bottom: 32 },
      xAxis: { type: 'category', data: x, ...axisStyle, splitLine: { show: false } },
      yAxis: { type: 'value', minInterval: 1, ...axisStyle, axisLine: { show: false } },
      series: [
        { name: '新增需求', type: 'line', smooth: true, data: trend.value.map((p) => Number(p.newDemands)) },
        { name: '新增伙伴', type: 'line', smooth: true, data: trend.value.map((p) => Number(p.newPartners)) },
        { name: '活跃用户', type: 'line', smooth: true, data: trend.value.map((p) => Number(p.activeUsers)) }
      ]
    };
  }
  return {
    tooltip: { trigger: 'axis' },
    legend: { data: ['订单数', '交易额'], top: 0 },
    grid: { left: 48, right: 64, top: 32, bottom: 32 },
    xAxis: { type: 'category', data: x, ...axisStyle, splitLine: { show: false } },
    yAxis: [
      { type: 'value', name: '订单数', minInterval: 1, ...axisStyle, axisLine: { show: false } },
      { type: 'value', name: '交易额(元)', ...axisStyle, axisLine: { show: false }, splitLine: { show: false }, axisLabel: { ...axisStyle.axisLabel, formatter: wanFormatter } }
    ],
    series: [
      { name: '订单数', type: 'bar', data: trend.value.map((p) => Number(p.orderCount)), itemStyle: { color: c.primaryL5, borderRadius: [3, 3, 0, 0] }, barMaxWidth: 28 },
      { name: '交易额', type: 'line', yAxisIndex: 1, smooth: true, data: trend.value.map((p) => Number(p.orderAmount)), itemStyle: { color }, lineStyle: { color }, areaStyle: { color: c.primaryL9 } }
    ]
  };
});
// R8-C3 UA-21/37：行业分布改统一环形图模板（radius 45/70、legend 置底）
const industryOption = computed<EChartsOption>(
  () =>
    donutOption(
      industry.value.map((d) => ({ name: d.dimName || d.dimValue, value: Number(d.orderAmount), itemStyle: { color: d.color || undefined } })),
      { tooltipFormatter: (p: any) => `${p.name}<br/>交易额 ${fmtAmount(p.value)} 元（${p.percent}%）<br/>订单 ${industry.value[p.dataIndex]?.orderCount} 单` }
    ) as EChartsOption
);
const regionOption = computed<EChartsOption>(() => {
  const rows = [...region.value].reverse();
  const c = chartColors();
  const axisStyle = themeAxis();
  // 墨刀 048「子空间运营热度」：横向进度条，颜色按名次主色 → 成功 → 警告 → 危险
  const rankColor = (i: number) => [c.primary, c.success, c.warning, c.danger][Math.min(3, Math.floor(((rows.length - 1 - i) / Math.max(1, rows.length)) * 4))];
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps: any) => `${ps[0].name}<br/>交易额 ${fmtAmount(ps[0].value)} 元 · 占比 ${rows[ps[0].dataIndex]?.percent ?? 0}%` },
    grid: { left: 70, right: 56, top: 8, bottom: 24 },
    xAxis: { type: 'value', ...axisStyle, axisLine: { show: false }, axisLabel: { ...axisStyle.axisLabel, formatter: wanFormatter } },
    yAxis: { type: 'category', data: rows.map((d) => d.dimName || d.dimValue), ...axisStyle, splitLine: { show: false } },
    series: [{ type: 'bar', data: rows.map((d, i) => ({ value: Number(d.orderAmount), itemStyle: { color: rankColor(i) } })), barMaxWidth: 10, itemStyle: { borderRadius: 5 }, showBackground: true, backgroundStyle: { color: c.border, borderRadius: 5 }, label: { show: true, position: 'right', color: c.textSecondary, fontSize: 12, formatter: (p: any) => fmtAmount(p.value) } }]
  };
});

onMounted(async () => {
  await spaceStore.loadMySpaces();
  spaceId.value = isAdmin.value ? '0' : spaceStore.currentSpaceId || String(spaceStore.mySpaces[0]?.spaceId || '');
  await loadAll();
  setupTimer();
});
onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
  timer = null;
});
</script>

<style lang="scss" scoped>
/* R8-C3 UA-21：页头右侧仅动作；筛选归一到一条工具栏卡（周期 / 对比 / 空间） */
.cockpit-head__actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.cockpit-toolbar {
  display: flex; align-items: center; flex-wrap: wrap; gap: 8px 24px; padding: 10px 16px;
  &__item { display: flex; align-items: center; gap: 8px; .ts-filter__label { margin: 0; white-space: nowrap; } }
}
.metric-card { min-height: 92px; }
/* 图表卡网格：第二行 3:2、第三行 2:3；align-items:stretch 让同一行两卡等高（UA-21） */
.cockpit-grid { display: grid; gap: 16px; align-items: stretch; }
.cockpit-grid > .ts-card { display: flex; flex-direction: column; }
/* 图表以自身 320px 为基准向下填满卡片（flex-basis:auto，勿用 flex:1 —— basis 0 会把图压扁） */
.cockpit-grid > .ts-card > .stat-chart { flex: 1 1 auto; }
.cockpit-grid--3 .region-single { flex: 1 1 auto; min-height: 320px; }
.cockpit-grid--2 { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); }
.cockpit-grid--3 { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); }
.rank-badge {
  display: inline-block;
  min-width: 20px;
  line-height: 20px;
  border-radius: 10px;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-regular);
  font-size: 12px;
  &--top { background: var(--el-color-primary); color: var(--el-color-white); }
}
.top-table :deep(.el-table__row) { cursor: pointer; }
.region-single {
  height: 320px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  &__name { font-size: 18px; font-weight: 600; color: var(--el-text-color-primary); }
  &__value { font-size: 28px; font-weight: 700; color: var(--el-color-primary); }
}
@media (max-width: 1200px) {
  .cockpit-grid--2, .cockpit-grid--3 { grid-template-columns: 1fr; }
}
</style>
