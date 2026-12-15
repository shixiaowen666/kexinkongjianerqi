<!--
  标题：      spaceAdmin/analysis/scale/index.vue
  功能：      P23 规模与增长：指标 × 同比/环比切换、目标达成率（实际/目标，进度条）、增长曲线（当期 vs 对比期）、帕累托贡献度、结构变化（≤30 维，超出归其他）、维护经营目标抽屉
  说明：      数据来源 GET /trustspace/stat/growth（含 dim 拆解维度）；目标 GET/PUT /trustspace/stat/target（权限 ts:scale:target，管理员）；
              达成率 = current / targetValue；period=YEAR 命中年度目标，其他周期按覆盖月份目标折算；页面标注分母仅含当前可见范围。
  当前版本：   3.0
  创建信息：   AI研发（W6） 2026-12-12
  修改记录：
    - 2026-12-14：U-04 对比期无历史数据显示「上期无数据 · 不参与环比」（架构师）
    - 2026-12-14：R10 UA-66：抽屉加 ts-drawer--fit（body 随内容，不再上半满下半空）
    - 2026-12-14：R8-C3 UA-23：页头说明收成一行 + tooltip；对比 / 维度切换改 ts-seg；③④ 卡标题等高同基线
    - 2026-12-13：阶段 2 UI 改版（UI-W6-3）：按墨刀 space/050 改为 ts-page / ts-page-head（右侧 周期 / 对比 / 指标 / 空间 / 查询）/ 一张 ts-card 承载 4 张 stat-card / 2×2 图表·表格 ts-card / ts-tip-bar；
      目标抽屉保留 el-drawer.ts-drawer（多字段表单 + 列表），内部改 ts-section-title + ts-filter 栅格，footer「取消 ｜ 清空 ｜ 保存目标」；图表配色取 CSS 变量；
      保留 .scale-page .stat-card .stat-card__value .achieve-card .period-group .el-drawer（e2e 按 filter(has_text=维护经营目标) 定位）
-->
<template>
  <div class="ts-page list-page scale-page">
    <!-- 页头：标题 + 说明；右侧 周期 / 对比 / 指标 / 空间 / 查询（墨刀 050 右上） -->
    <div class="ts-page-head page-head scale-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">生态业务规模与增长</div>
        <!-- R8-C3 UA-23：说明收成一行（范围 + 周期），长文说明进 tooltip -->
        <div class="ts-page-head__desc page-head__desc">
          {{ spaceLabel }} · 当期 {{ g?.periodStart || '—' }} ~ {{ g?.periodEnd || '—' }} vs {{ compare === 'YOY' ? '去年同期' : '上一周期' }} {{ g?.compareStart || '—' }} ~ {{ g?.compareEnd || '—' }}
          <el-tooltip content="规模与增长指标：交易规模 / 用户规模 / 生态规模的同比、环比与目标达成；分母仅含当前可见范围。" placement="bottom">
            <el-icon class="scale-head__help"><QuestionFilled /></el-icon>
          </el-tooltip>
        </div>
      </div>
      <div class="ts-page-head__extra scale-head__filters">
        <div class="scale-head__row">
          <label class="ts-filter__label">周期</label>
          <el-select v-model="period" class="period-group" style="width: 120px" @change="onPeriodChange">
            <el-option v-for="o in periodOptions" :key="o.value" :label="o.label" :value="o.value" />
          </el-select>
          <el-date-picker
            v-if="period === 'CUSTOM'"
            v-model="range"
            type="daterange"
            value-format="YYYY-MM-DD"
            start-placeholder="开始"
            end-placeholder="结束"
            :disabled-date="(d: Date) => d.getTime() > Date.now()"
            style="width: 240px"
            @change="load"
          />
          <label class="ts-filter__label ml-3">对比</label>
          <el-radio-group v-model="compare" class="ts-seg" @change="load">
            <el-radio-button value="MOM">环比</el-radio-button>
            <el-radio-button value="YOY">同比</el-radio-button>
          </el-radio-group>
        </div>
        <div class="scale-head__row">
          <label class="ts-filter__label">指标</label>
          <el-select v-model="metric" style="width: 130px" @change="load">
            <el-option v-for="m in METRIC_OPTIONS" :key="m.key" :label="m.label" :value="m.key" />
          </el-select>
          <label class="ts-filter__label ml-3">空间范围</label>
          <el-select v-model="spaceId" style="width: 180px" @change="load">
            <el-option v-if="isAdmin" label="全部空间" value="0" />
            <el-option v-for="s in spaceStore.mySpaces" :key="s.spaceId" :label="s.spaceName" :value="String(s.spaceId)" />
          </el-select>
          <el-button type="primary" :loading="loading" class="ml-2" @click="load">查 询</el-button>
          <el-button v-hasPermi="['ts:scale:target']" @click="openTarget">维护经营目标</el-button>
        </div>
      </div>
    </div>

    <!-- ① 规模指标：一张 ts-card 承载 4 张 stat-card（墨刀 050「① 交易规模 ② 用户规模」） -->
    <!-- 注意：不要加 .table-card —— AppMain 内滚规则会把 ts-page 直接子级的 .table-card 压成 flex:1/min-height:0 导致指标卡被裁切 -->
    <div v-loading="loading && !g" class="ts-card scale-summary">
      <div class="ts-card__title"><span>① {{ g?.metricLabel || metricMeta.label }}规模　② 目标达成</span><span class="ts-card__sub">{{ compare === 'YOY' ? '同比' : '环比' }}对比 · 目标来自经营目标表</span></div>
      <div class="ts-stat-grid stat-grid" style="--ts-stat-cols: 4">
        <div class="stat-card">
          <div class="stat-card__label">{{ g?.metricLabel || metricMeta.label }} · 当期</div>
          <div class="stat-card__value">{{ fmtVal(g?.current) }}<span v-if="metricMeta.unit === 'AMOUNT'" class="stat-card__unit">元</span></div>
          <div class="stat-card__hint">
            <span :class="ratioClass(num(g?.growthRate))">{{ ratioText(g?.growthRate === null || g?.growthRate === undefined ? null : num(g?.growthRate)) }}</span>
            {{ compare === 'YOY' ? '同比' : '环比' }}
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-card__label">对比期</div>
          <!-- U-04：对比期无数据（值为 0 / 空且环比为空）→ 文案说明，不显示 0.00 / — -->
          <template v-if="noCompare">
            <div class="stat-card__value stat-card__value--muted">上期无数据</div>
            <div class="stat-card__hint">{{ g?.compareStart }} ~ {{ g?.compareEnd }} · 不参与{{ compare === 'YOY' ? '同比' : '环比' }}</div>
          </template>
          <template v-else>
            <div class="stat-card__value">{{ fmtVal(g?.compareValue) }}<span v-if="metricMeta.unit === 'AMOUNT'" class="stat-card__unit">元</span></div>
            <div class="stat-card__hint">{{ g?.compareStart }} ~ {{ g?.compareEnd }}</div>
          </template>
        </div>
        <div class="stat-card">
          <div class="stat-card__label">目标（{{ g?.targetPeriodType === 'YEAR' ? '年度' : '月度折算' }} {{ g?.targetPeriodValue || '' }}）</div>
          <div class="stat-card__value">{{ g?.targetValue === null || g?.targetValue === undefined ? '未设置' : fmtVal(g?.targetValue) }}</div>
          <div class="stat-card__hint">{{ g?.targetValue ? '来源 ts_stat_target' : '请在「维护经营目标」中设置' }}</div>
        </div>
        <div class="stat-card achieve-card">
          <div class="stat-card__label">目标达成率</div>
          <div class="stat-card__value">{{ g?.achieveRate === null || g?.achieveRate === undefined ? '—' : `${num(g?.achieveRate).toFixed(1)}%` }}</div>
          <el-progress :percentage="Math.min(100, num(g?.achieveRate))" :stroke-width="8" :status="achieveStatus" :show-text="false" class="mt-1" />
          <div class="stat-card__hint">实际 / 目标</div>
        </div>
      </div>
    </div>

    <!-- ③ 增长曲线 ｜ ④ 贡献度（帕累托） -->
    <div class="scale-grid">
      <div class="ts-card table-card">
        <div class="ts-card__title"><span>③ 增长曲线</span><span class="ts-card__sub">{{ metricMeta.label }}：当期（实线）vs 对比期（虚线），按{{ curveLabel }}对齐</span></div>
        <stat-chart :option="curveOption" :empty="!g?.curve?.length" height="320px" />
      </div>
      <div class="ts-card table-card">
        <div class="ts-card__title">
          <span>④ 贡献度（帕累托）</span>
          <el-radio-group v-model="dim" class="ts-seg ts-seg--sm ml-3" @change="load">
            <el-radio-button value="INDUSTRY">行业</el-radio-button>
            <el-radio-button value="REGION">区域</el-radio-button>
            <el-radio-button value="PARTNER">伙伴</el-radio-button>
            <el-radio-button value="PRODUCT">产品</el-radio-button>
          </el-radio-group>
          <span class="flex-1" />
          <span v-if="g && g.contributionMetric !== g.metric" class="ts-card__sub">该维度仅支持订单口径，按「订单数」展示</span>
        </div>
        <stat-chart :option="paretoOption" :empty="!g?.contribution?.length" height="320px" />
      </div>
    </div>

    <!-- ⑤ 结构变化：左横向条 ｜ 右明细表 -->
    <div class="scale-grid scale-grid--table">
      <div class="ts-card table-card">
        <div class="ts-card__title"><span>⑤ 结构变化（{{ dimLabel }}）</span><span class="ts-card__sub">当期 vs 对比期占比</span></div>
        <stat-chart :option="structureOption" :empty="!g?.structure?.length" height="320px" />
      </div>
      <div class="ts-card table-card">
        <div class="ts-card__title"><span>⑥ 结构变化明细</span><span class="ts-card__sub">维度 ≤30（超出归入「其他」），按占比变化绝对值倒序</span></div>
        <el-table :data="g?.structure || []" class="ts-table structure-table" max-height="320">
          <el-table-column prop="dimName" :label="dimLabel" min-width="140" show-overflow-tooltip />
          <el-table-column prop="current" label="当期" width="120" align="right"><template #default="{ row }">{{ fmtContrib(row.current) }}</template></el-table-column>
          <el-table-column prop="currentPercent" label="当期占比" width="90" align="right"><template #default="{ row }">{{ pctText(row.currentPercent) }}</template></el-table-column>
          <el-table-column prop="compareValue" label="对比期" width="120" align="right"><template #default="{ row }">{{ fmtContrib(row.compareValue) }}</template></el-table-column>
          <el-table-column prop="comparePercent" label="对比期占比" width="100" align="right"><template #default="{ row }">{{ pctText(row.comparePercent) }}</template></el-table-column>
          <el-table-column prop="percentDelta" label="占比变化" width="100" align="right">
            <template #default="{ row }"><span :class="ratioClass(num(row.percentDelta))">{{ row.percentDelta === null || row.percentDelta === undefined ? '—' : `${num(row.percentDelta) > 0 ? '+' : ''}${num(row.percentDelta).toFixed(1)}pp` }}</span></template>
          </el-table-column>
        </el-table>
      </div>
    </div>

    <div class="ts-tip-bar">口径说明：同比 = 去年同期，环比 = 上一等长周期；<b>目标达成率 = 当期实际 / 目标</b>（本年命中年度目标，其他周期按覆盖月份目标按天折算）；贡献度与结构变化一次返回全部维度，上限 30 个，超出归入「其他」。</div>

    <!-- 维护经营目标：多字段表单 + 列表（档案类），按 docs/11 保留 el-drawer.ts-drawer -->
    <el-drawer v-model="target.visible" title="维护经营目标" size="640px" class="ts-drawer ts-drawer--fit target-drawer" destroy-on-close>
      <div class="ts-section-title">新增 / 修改目标</div>
      <el-form :model="target.form" :rules="targetRules" ref="targetFormRef" label-position="top" class="ts-filter target-form" style="--ts-filter-cols: 3">
        <div class="ts-filter__grid">
          <el-form-item label="空间" prop="spaceId">
            <el-select v-model="target.form.spaceId" @change="loadTargets">
              <el-option label="全部空间" :value="0" />
              <el-option v-for="s in spaceStore.mySpaces" :key="s.spaceId" :label="s.spaceName" :value="Number(s.spaceId)" />
            </el-select>
          </el-form-item>
          <el-form-item label="周期类型" prop="periodType">
            <el-select v-model="target.form.periodType" @change="onTargetTypeChange">
              <el-option label="月度" value="MONTH" />
              <el-option label="季度" value="QUARTER" />
              <el-option label="年度" value="YEAR" />
            </el-select>
          </el-form-item>
          <el-form-item label="周期值" prop="periodValue">
            <el-date-picker v-if="target.form.periodType === 'MONTH'" v-model="target.form.periodValue" type="month" value-format="YYYY-MM" placeholder="选择月份" />
            <el-date-picker v-else-if="target.form.periodType === 'YEAR'" v-model="target.form.periodValue" type="year" value-format="YYYY" placeholder="选择年份" />
            <el-input v-else v-model="target.form.periodValue" placeholder="如 2026-Q1" />
          </el-form-item>
          <el-form-item label="指标" prop="metric">
            <el-select v-model="target.form.metric">
              <el-option v-for="m in METRIC_OPTIONS" :key="m.target" :label="m.label" :value="m.target" />
            </el-select>
          </el-form-item>
          <el-form-item label="目标值" prop="targetValue">
            <el-input-number v-model="target.form.targetValue" :min="0" :precision="2" :controls="false" placeholder="金额单位：元" style="width: 100%" />
          </el-form-item>
          <el-form-item label="备注" prop="remark">
            <el-input v-model="target.form.remark" maxlength="200" placeholder="选填" />
          </el-form-item>
        </div>
      </el-form>
      <div class="ts-section-title mt-2">
        已设置目标（{{ target.form.periodType === 'YEAR' ? '年度' : target.form.periodType === 'QUARTER' ? '季度' : '月度' }} · {{ target.prefix }}）
        <el-date-picker v-model="target.prefix" type="year" value-format="YYYY" :clearable="false" size="small" style="width: 110px" class="ml-2" @change="loadTargets" />
        <span class="ts-card__sub ml-2">点击行回填到表单修改</span>
      </div>
      <el-table v-loading="target.loading" :data="target.rows" class="ts-table" max-height="380" @row-click="fillTarget">
        <el-table-column prop="periodValue" label="周期" width="100" />
        <el-table-column prop="metric" label="指标" width="110"><template #default="{ row }">{{ METRIC_OPTIONS.find((m) => m.target === row.metric)?.label || row.metric }}</template></el-table-column>
        <el-table-column prop="targetValue" label="目标值" min-width="120" align="right"><template #default="{ row }">{{ Number(row.targetValue).toLocaleString('zh-CN') }}</template></el-table-column>
        <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
        <el-table-column prop="updateTime" label="更新时间" width="150"><template #default="{ row }">{{ fmtTime(row.updateTime) }}</template></el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="target.visible = false">取消</el-button>
        <el-button @click="resetTargetForm">清空</el-button>
        <el-button type="primary" :loading="target.saving" @click="saveTarget">保存目标</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import type { EChartsOption } from 'echarts';
import type { FormInstance, FormRules } from 'element-plus';
import { getStatGrowth, listStatTarget, saveStatTarget } from '@/api/trustspace/stat';
import { METRIC_OPTIONS, SCALE_PERIODS } from '@/api/trustspace/stat/types';
import { usePeriodOptions } from '../usePeriodOptions';
import type { StatCompare, StatGrowthDim, StatMetricKey, StatPeriod, StatTargetMetric, StatTargetPeriodType, TsStatGrowthVo, TsStatTargetVo } from '@/api/trustspace/stat/types';
import { useSpaceStore } from '@/store/modules/space';
import { useUserStore } from '@/store/modules/user';
import { checkRole } from '@/utils/permission';
import { fmtAmount, fmtTime, ratioClass, ratioText } from '@/utils/trustspace/format';
import StatChart from '../cockpit/components/StatChart.vue';
import { axisStyle as themeAxis, chartColors, wanFormatter } from '../cockpit/components/chartTheme';

defineOptions({ name: 'AnalysisScale' });

const spaceStore = useSpaceStore();
const userStore = useUserStore();
const isAdmin = computed(() => checkRole(['superadmin', 'ts_admin', 'ts_operator']) || userStore.roles.includes('admin'));
const periodOptions = usePeriodOptions(SCALE_PERIODS);

const spaceId = ref('');
const metric = ref<StatMetricKey>('orderAmount');
const compare = ref<StatCompare>('MOM');
const period = ref<StatPeriod>('YEAR');
const range = ref<[string, string] | null>(null);
const dim = ref<StatGrowthDim>('INDUSTRY');
const loading = ref(false);
const g = ref<TsStatGrowthVo>();

const DIM_LABELS: Record<StatGrowthDim, string> = { INDUSTRY: '行业', REGION: '区域', PARTNER: '伙伴', PRODUCT: '产品' };
const metricMeta = computed(() => METRIC_OPTIONS.find((m) => m.key === metric.value)!);
const dimLabel = computed(() => DIM_LABELS[dim.value]);
const spaceLabel = computed(() => (spaceId.value === '0' ? '全部空间' : spaceStore.mySpaces.find((s) => String(s.spaceId) === spaceId.value)?.spaceName || '当前空间'));
const curveLabel = computed(() => (g.value?.curve?.[0]?.label?.length === 7 ? '月' : g.value?.curve?.[0]?.label?.includes('-W') ? '周' : '日'));
const achieveStatus = computed(() => (num(g.value?.achieveRate) >= 100 ? 'success' : num(g.value?.achieveRate) >= 60 ? undefined : 'exception'));

const num = (v?: number | string | null) => Number(v ?? 0);
/** U-04：对比期无历史数据 = 对比值为空 / 0 且增长率为空 */
const noCompare = computed(() => !!g.value && num(g.value.compareValue) === 0 && (g.value.growthRate === null || g.value.growthRate === undefined));
const fmtVal = (v?: number | string | null) => (metricMeta.value.unit === 'AMOUNT' ? fmtAmount(v) : num(v).toLocaleString('zh-CN'));
const fmtContrib = (v?: number | string | null) => (g.value?.contributionMetric === 'orderAmount' ? fmtAmount(v) : num(v).toLocaleString('zh-CN'));
const pctText = (v?: number | string | null) => (v === null || v === undefined ? '—' : `${num(v).toFixed(1)}%`);

const params = () => ({
  spaceId: spaceId.value === '' ? undefined : spaceId.value,
  period: period.value,
  start: period.value === 'CUSTOM' ? range.value?.[0] : undefined,
  end: period.value === 'CUSTOM' ? range.value?.[1] : undefined,
  metric: metric.value,
  compare: compare.value,
  dim: dim.value
});
const load = async () => {
  if (period.value === 'CUSTOM' && !range.value) return;
  loading.value = true;
  try {
    g.value = (await getStatGrowth(params())).data;
  } finally {
    loading.value = false;
  }
};
const onPeriodChange = () => {
  if (period.value !== 'CUSTOM') {
    range.value = null;
    load();
  }
};

// ---------------------------------------------------------------- 图表
const metricOf = (p: any) => Number(p?.[metric.value] ?? 0);
const curveOption = computed<EChartsOption>(() => {
  const cur = g.value?.curve || [];
  const cmp = g.value?.compareCurve || [];
  const c = chartColors();
  const axisStyle = themeAxis();
  const x = cur.map((p) => (p.label?.length === 10 ? p.label.slice(5) : p.label));
  return {
    tooltip: { trigger: 'axis', formatter: (ps: any[]) => ps.map((p) => `${p.marker}${p.seriesName}（${p.seriesIndex === 0 ? cur[p.dataIndex]?.label : cmp[p.dataIndex]?.label || '—'}）: ${metricMeta.value.unit === 'AMOUNT' ? fmtAmount(p.value) : p.value}`).join('<br/>') },
    legend: { data: ['当期', '对比期'], top: 0 },
    grid: { left: 56, right: 24, top: 32, bottom: 32 },
    xAxis: { type: 'category', data: x, ...axisStyle, splitLine: { show: false } },
    yAxis: { type: 'value', ...axisStyle, axisLine: { show: false }, axisLabel: { ...axisStyle.axisLabel, formatter: wanFormatter } },
    series: [
      { name: '当期', type: 'line', smooth: true, data: cur.map(metricOf), itemStyle: { color: c.primary }, lineStyle: { color: c.primary }, areaStyle: { color: c.primaryL9 } },
      { name: '对比期', type: 'line', smooth: true, data: cmp.map(metricOf), itemStyle: { color: c.placeholder }, lineStyle: { color: c.placeholder, type: 'dashed' } }
    ]
  };
});
const paretoOption = computed<EChartsOption>(() => {
  const rows = g.value?.contribution || [];
  const isAmt = g.value?.contributionMetric === 'orderAmount';
  const c = chartColors();
  const axisStyle = themeAxis();
  return {
    tooltip: { trigger: 'axis', formatter: (ps: any[]) => `${ps[0].name}<br/>${isAmt ? fmtAmount(ps[0].value) : ps[0].value}（${rows[ps[0].dataIndex]?.percent ?? 0}%）<br/>累计 ${rows[ps[0].dataIndex]?.cumPercent ?? 0}%` },
    grid: { left: 56, right: 48, top: 24, bottom: 56 },
    xAxis: { type: 'category', data: rows.map((r) => r.objName), ...axisStyle, splitLine: { show: false }, axisLabel: { ...axisStyle.axisLabel, rotate: rows.length > 8 ? 30 : 0, width: 72, overflow: 'truncate' } },
    yAxis: [
      { type: 'value', ...axisStyle, axisLine: { show: false }, axisLabel: { ...axisStyle.axisLabel, formatter: wanFormatter } },
      { type: 'value', max: 100, ...axisStyle, axisLine: { show: false }, splitLine: { show: false }, axisLabel: { ...axisStyle.axisLabel, formatter: '{value}%' } }
    ],
    series: [
      { type: 'bar', data: rows.map((r) => Number(r[(g.value?.contributionMetric || 'orderAmount') as 'orderAmount'] ?? 0)), barMaxWidth: 24, itemStyle: { color: c.primaryL3, borderRadius: [3, 3, 0, 0] } },
      { type: 'line', yAxisIndex: 1, data: rows.map((r) => Number(r.cumPercent ?? 0)), smooth: true, itemStyle: { color: c.warning }, lineStyle: { color: c.warning }, markLine: { silent: true, symbol: 'none', data: [{ yAxis: 80 }], lineStyle: { color: c.warning, type: 'dashed' }, label: { formatter: '80% 线', position: 'insideStartTop', color: c.warning, fontSize: 12 } } }
    ]
  };
});
const structureOption = computed<EChartsOption>(() => {
  const rows = g.value?.structure || [];
  const c = chartColors();
  const axisStyle = themeAxis();
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { data: ['当期占比', '对比期占比'], top: 0 },
    grid: { left: 90, right: 24, top: 32, bottom: 24 },
    xAxis: { type: 'value', max: 100, ...axisStyle, axisLine: { show: false }, axisLabel: { ...axisStyle.axisLabel, formatter: '{value}%' } },
    yAxis: { type: 'category', data: rows.map((r) => r.dimName || r.dimValue).reverse(), ...axisStyle, splitLine: { show: false }, axisLabel: { ...axisStyle.axisLabel, width: 80, overflow: 'truncate', color: c.textRegular } },
    series: [
      { name: '当期占比', type: 'bar', data: rows.map((r) => num(r.currentPercent)).reverse(), barMaxWidth: 10, itemStyle: { color: c.primary, borderRadius: 5 } },
      { name: '对比期占比', type: 'bar', data: rows.map((r) => num(r.comparePercent)).reverse(), barMaxWidth: 10, itemStyle: { color: c.border, borderRadius: 5 } }
    ]
  };
});

// ---------------------------------------------------------------- 目标维护
const targetFormRef = ref<FormInstance>();
const emptyForm = () => ({
  spaceId: Number(spaceId.value || 0),
  periodType: 'MONTH' as StatTargetPeriodType,
  periodValue: new Date().toISOString().slice(0, 7),
  metric: metricMeta.value.target as StatTargetMetric,
  targetValue: undefined as number | undefined,
  remark: ''
});
const target = reactive({ visible: false, loading: false, saving: false, prefix: String(new Date().getFullYear()), rows: [] as TsStatTargetVo[], form: emptyForm() });
const targetRules: FormRules = {
  spaceId: [{ required: true, message: '请选择空间', trigger: 'change' }],
  periodType: [{ required: true, message: '请选择周期类型', trigger: 'change' }],
  periodValue: [
    { required: true, message: '请选择周期值', trigger: 'change' },
    {
      validator: (_r, v, cb) => {
        const t = target.form.periodType;
        const ok = (t === 'MONTH' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v)) || (t === 'QUARTER' && /^\d{4}-Q[1-4]$/.test(v)) || (t === 'YEAR' && /^\d{4}$/.test(v));
        cb(ok ? undefined : new Error('周期值与类型不匹配（YYYY-MM / YYYY-Qn / YYYY）'));
      },
      trigger: 'blur'
    }
  ],
  metric: [{ required: true, message: '请选择指标', trigger: 'change' }],
  targetValue: [{ required: true, message: '请输入目标值', trigger: 'blur' }]
};
const openTarget = () => {
  target.form = emptyForm();
  target.visible = true;
  loadTargets();
};
const onTargetTypeChange = () => {
  const y = target.prefix;
  target.form.periodValue = target.form.periodType === 'YEAR' ? y : target.form.periodType === 'QUARTER' ? `${y}-Q1` : `${y}-01`;
};
const loadTargets = async () => {
  target.loading = true;
  try {
    target.rows = (await listStatTarget({ spaceId: target.form.spaceId, periodType: target.form.periodType, periodPrefix: target.prefix })).data || [];
  } finally {
    target.loading = false;
  }
};
watch(() => target.form.periodType, () => target.visible && loadTargets());
const fillTarget = (row: TsStatTargetVo) => {
  target.form.periodValue = row.periodValue;
  target.form.metric = row.metric;
  target.form.targetValue = Number(row.targetValue);
  target.form.remark = row.remark || '';
};
const resetTargetForm = () => {
  target.form = { ...emptyForm(), spaceId: target.form.spaceId, periodType: target.form.periodType };
};
const saveTarget = async () => {
  await targetFormRef.value?.validate();
  target.saving = true;
  try {
    await saveStatTarget({ ...target.form, targetValue: Number(target.form.targetValue) });
    ElMessage.success('目标已保存');
    await Promise.all([loadTargets(), load()]);
  } finally {
    target.saving = false;
  }
};

onMounted(async () => {
  await spaceStore.loadMySpaces();
  spaceId.value = isAdmin.value ? '0' : spaceStore.currentSpaceId || String(spaceStore.mySpaces[0]?.spaceId || '');
  await load();
});
</script>

<style lang="scss" scoped>
.stat-card__value--muted { color: var(--el-text-color-placeholder); font-size: 16px; font-weight: 500; }
/* 阶段 2 UI：墨刀 050 — 页头右侧两行筛选；1 张规模卡 + 2×2 图表 / 表格卡 */
.scale-head__filters { display: flex; flex-direction: column; gap: 8px; align-items: flex-end; }
.scale-head__row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.scale-head__row .ts-filter__label { margin: 0; }
/* R8-C3 UA-23：说明行 tooltip 图标；③ / ④ 卡标题统一 36px 高、Tab 垂直居中与左卡同基线 */
.scale-head__help { vertical-align: -2px; margin-left: 4px; color: var(--el-text-color-placeholder); cursor: help; }
.scale-grid > .ts-card > .ts-card__title { min-height: 36px; align-items: center; }
.scale-grid { display: grid; gap: 16px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.scale-grid--table { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); }
.achieve-card :deep(.el-progress) { margin: 4px 0; }
/* 抽屉内表单复用 ts-filter 栅格（label-position=top），el-form-item 占一格 */
.target-form :deep(.el-form-item) { margin-bottom: 0; }
.target-form :deep(.el-form-item__label) { font-size: 13px; color: var(--el-text-color-regular); padding-bottom: 4px; }
.target-form :deep(.el-select), .target-form :deep(.el-input), .target-form :deep(.el-date-editor) { width: 100%; }
@media (max-width: 1200px) {
  .scale-grid, .scale-grid--table { grid-template-columns: 1fr; }
}
</style>
