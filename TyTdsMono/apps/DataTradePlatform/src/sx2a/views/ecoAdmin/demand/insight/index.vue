<!--
  标题：      ecoAdmin/demand/insight/index.vue
  功能：      P04 需求洞察（生态管理端 · 需求管理）
  说明：      页头右侧周期切换（7D / 30D / 90D / 本年 / 自定义）+ 行业 / 类型筛选 → 4 指标卡 → 热门领域 TOP（点击领域名 → 领域需求明细弹窗）+ 需求趋势
              → 类型分布（环形图 + 表：数量 / 占比 / 转化商机 / 转化率）+ 本期需求热点分析报告（结论 / 建议时间线，「查看全文」弹窗预览）
              → 同类需求 Top10 + 价格走势 + 供需缺口（无稿区块，仅换肤）→ 底部规则说明。
              「生成需求热点分析报告」跳转报告中心（TOPIC 模板）。图表 ECharts，主色从 CSS 变量读取。
              【阶段 2 UI 改版】按墨刀 _materials/ui/modao/eco/068_P04-需求洞察.png + 069_P04-I01-领域需求明细.png + 070_P04-I02-需求热点分析报告.png。
              保留 .insight-page / .page-head__title / .query-card .el-radio-button / .stat-card__label / .summary-card / .summary-list li / .type-table / b.link（E2E e2e_w7_report.py 第 8 步依赖）。
  当前版本：   3.0
  创建信息：   AI研发(W7) 2026-12-12
  修改记录：
    - 2026-12-13：R5 UI 改版：ts-page 骨架、页头右侧周期切换、领域明细 ts-dialog--lg、热点报告 ts-dialog--xl、去写死颜色（W7）
    - 2026-12-14：R8-C3 UA-28：类型分布环形图改 donutOption 模板并放大 200px；结论正文 13px
-->
<template>
  <div class="ts-page list-page insight-page">
    <!-- 页头：右侧周期切换 + 筛选 + 生成报告 -->
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">需求洞察</div>
        <div class="ts-page-head__desc page-head__desc">对需求数据进行多维度分析（热门领域 / 趋势 / 类型分布 / 同类需求 / 价格走势 / 供需缺口），结论由规则模板生成，可复核。</div>
      </div>
      <div class="ts-page-head__extra query-card head-filter">
        <el-radio-group v-model="query.period" @change="onPeriodChange">
          <el-radio-button value="7D">近 7 天</el-radio-button>
          <el-radio-button value="30D">近 30 天</el-radio-button>
          <el-radio-button value="90D">近 90 天</el-radio-button>
          <el-radio-button value="YEAR">本年</el-radio-button>
          <el-radio-button value="CUSTOM">自定义</el-radio-button>
        </el-radio-group>
        <el-date-picker v-if="query.period === 'CUSTOM'" v-model="range" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" style="width: 240px" @change="loadAll" />
        <el-select v-model="query.industryCode" clearable placeholder="全部行业" style="width: 130px" @change="loadAll">
          <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
        </el-select>
        <el-select v-model="query.demandType" clearable placeholder="全部类型" style="width: 130px" @change="loadAll">
          <el-option v-for="d in ts_demand_type" :key="d.value" :label="d.label" :value="d.value" />
        </el-select>
        <el-button v-hasPermi="['ts:insight:report']" type="primary" @click="goReport">生成需求热点分析报告</el-button>
      </div>
    </div>

    <!-- 指标卡 -->
    <div v-loading="loading" class="ts-stat-grid">
      <div class="stat-card">
        <div class="stat-card__label">本期录入需求</div>
        <div class="stat-card__value">{{ summary?.totalDemands ?? 0 }}<span class="stat-card__unit">条</span></div>
        <div class="stat-card__hint">环比 <span :class="ratioClass(summary?.ratio)">{{ ratioText(summary?.ratio) }}</span>（上期 {{ summary?.prevDemands ?? 0 }} 条）</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__label">需求转化商机</div>
        <div class="stat-card__value">{{ summary?.convertedOpps ?? 0 }}<span class="stat-card__unit">个</span></div>
        <div class="stat-card__hint">转化率 {{ summary?.convertRate != null ? `${summary.convertRate}%` : '—' }} · 预期价值合计 {{ fmtAmount(summary?.totalExpectedValue) }} 元</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__label">热门领域</div>
        <div class="stat-card__value stat-card__value--text">{{ summary?.hotIndustryName || '—' }}</div>
        <div class="stat-card__hint">主要类型：{{ summary?.hotTypeName || '—' }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__label">待认领 / 跟进中</div>
        <div class="stat-card__value">{{ summary?.unclaimed ?? 0 }}<span class="stat-card__unit">/ {{ summary?.following ?? 0 }}</span></div>
        <div class="stat-card__hint">最大缺口：{{ summary?.gapIndustryName || '—' }}{{ summary?.gapValue != null ? `（${summary.gapValue}）` : '' }}</div>
      </div>
    </div>

    <!-- 热门领域 TOP + 需求趋势 -->
    <div class="ts-two-col" style="--ts-aside-w: 1fr">
      <div class="ts-card">
        <div class="ts-card__title">热门需求领域 TOP<span class="ts-card__sub">{{ PERIOD_LABEL[query.period] }} · 点击领域查看明细</span></div>
        <div v-if="hot.length" class="hot-list">
          <div v-for="row in hot" :key="row.code" class="hot-list__item">
            <div class="hot-list__head">
              <span class="hot-list__rank" :class="{ 'ts-tag--warning': (row.rank || 9) <= 3, 'ts-tag--grey': (row.rank || 9) > 3 }">{{ row.rank }}</span>
              <b class="link hot-list__name" @click="openDomain(row)">{{ row.name }}</b>
              <span class="hot-list__ratio" :class="ratioClass(row.ratio)">{{ ratioText(row.ratio) }}</span>
              <span class="hot-list__count">{{ row.count }}</span>
            </div>
            <el-progress :percentage="Number(row.share || 0)" :stroke-width="8" :show-text="false" :color="industryOf(row.code)?.color" />
          </div>
        </div>
        <div v-else class="ts-empty">期内暂无需求</div>
      </div>
      <div class="ts-card">
        <div class="ts-card__title">需求趋势<span class="ts-card__sub">{{ GRAN_LABEL[trend?.granularity || 'DAY'] }} · 单位：条</span></div>
        <div ref="trendRef" class="chart" />
      </div>
    </div>

    <!-- 类型分布 + 热点分析报告 -->
    <div class="ts-two-col" style="--ts-aside-w: 1fr">
      <div class="ts-card">
        <div class="ts-card__title">需求类型分布<span class="ts-card__sub">转化率 = 该类型转化商机数 / 需求数</span></div>
        <div class="type-wrap">
          <div ref="typeRef" class="chart chart--sm" />
          <el-table :data="types" class="ts-table type-table">
            <el-table-column prop="name" label="需求类型" min-width="100" />
            <el-table-column prop="count" label="数量" width="64" align="right" />
            <el-table-column label="占比" min-width="140">
              <template #default="{ row }">
                <div class="share-cell"><el-progress :percentage="Number(row.share || 0)" :stroke-width="8" :show-text="false" /><span>{{ row.share != null ? `${row.share}%` : '—' }}</span></div>
              </template>
            </el-table-column>
            <el-table-column label="转化商机" width="80" align="right"><template #default="{ row }">{{ row.convertedOpps ?? 0 }}</template></el-table-column>
            <el-table-column label="转化率" width="72" align="right">
              <template #default="{ row }"><b :class="{ 'text-success': row.convertRate != null && row.convertRate > 0 }">{{ row.convertRate != null ? `${row.convertRate}%` : '—' }}</b></template>
            </el-table-column>
          </el-table>
        </div>
      </div>
      <div class="ts-card summary-card">
        <div class="ts-card__title">
          <span>本期需求热点分析报告<span class="ts-card__sub ml-2">{{ summary?.periodStart }} ~ {{ summary?.periodEnd }} · 规则模板自动生成</span></span>
          <el-button size="small" @click="hotReport.visible = true">查看全文</el-button>
        </div>
        <div class="ts-block-title summary-title">结论</div>
        <ol class="summary-list"><li v-for="(c, i) in summary?.conclusions || []" :key="i">{{ c }}</li></ol>
        <div class="ts-block-title summary-title mt-3">建议</div>
        <ul class="summary-list summary-list--tip"><li v-for="(s, i) in summary?.suggestions || []" :key="i">{{ s }}</li></ul>
        <div v-if="!summary?.conclusions?.length && !summary?.suggestions?.length" class="ts-empty">期内数据不足，暂无结论</div>
      </div>
    </div>

    <!-- 无稿区块：同类需求 / 价格走势（仅换肤） -->
    <div class="ts-two-col" style="--ts-aside-w: 1fr">
      <div class="ts-card">
        <div class="ts-card__title">同类需求 Top10<span class="ts-card__sub">按标签聚类</span></div>
        <el-table :data="similar" class="ts-table" max-height="320">
          <el-table-column label="#" width="48" align="center"><template #default="{ row }">{{ row.rank }}</template></el-table-column>
          <el-table-column prop="name" label="标签" width="120"><template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ row.name }}</span></template></el-table-column>
          <el-table-column prop="count" label="次数" width="64" align="right" />
          <el-table-column prop="extra" label="代表需求" min-width="160" show-overflow-tooltip />
        </el-table>
        <div v-if="!similar.length" class="ts-empty empty-tip">期内暂无带标签的需求</div>
      </div>
      <div class="ts-card">
        <div class="ts-card__title">价格走势<span class="ts-card__sub">一期订单 · 客单价 / 交易额</span></div>
        <div ref="priceRef" class="chart" />
      </div>
    </div>

    <!-- 供需缺口 -->
    <div class="ts-card">
      <div class="ts-card__title">供需缺口<span class="ts-card__sub">缺口 = 有效需求数 − 在架产品数（按行业）；&gt;0 供给不足、=0 均衡、&lt;0 供给充足</span></div>
      <div class="ts-two-col" style="--ts-aside-w: 1fr">
        <div ref="gapRef" class="chart chart--gap" />
        <el-table :data="gaps" class="ts-table">
          <el-table-column label="行业" width="110"><template #default="{ row }"><span class="flex items-center gap-2"><span class="dotc" :style="{ background: row.color }" />{{ row.industryName }}</span></template></el-table-column>
          <el-table-column prop="demandCount" label="需求数" width="80" align="right" />
          <el-table-column prop="shelfProductCount" label="在架产品" width="80" align="right" />
          <el-table-column prop="shelfResourceCount" label="在架资源" width="80" align="right" />
          <el-table-column prop="gap" label="缺口" width="70" align="right">
            <template #default="{ row }"><b :class="row.gap > 0 ? 'text-danger' : row.gap < 0 ? 'text-success' : 'text-muted'">{{ row.gap > 0 ? '+' : '' }}{{ row.gap }}</b></template>
          </el-table-column>
          <el-table-column label="判定" min-width="90"><template #default="{ row }"><span :class="pillClass(GAP_PILL[row.level])">{{ GAP_LABEL[row.level] }}</span></template></el-table-column>
        </el-table>
      </div>
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      <span>设计说明：统计直接基于需求库（ts_demand）与一期交易数据实时聚合；热点分析报告由规则模板自动生成，「生成需求热点分析报告」可生成正式 PDF（报告中心 · 专题模板）。</span>
    </div>

    <!-- 069 领域需求明细 -->
    <el-dialog v-model="domain.visible" class="ts-dialog ts-dialog--lg domain-dialog" align-center destroy-on-close>
      <template #header><span class="el-dialog__title">领域需求明细 · {{ domain.item?.name }}（{{ PERIOD_LABEL[query.period] }}）</span></template>
      <el-table v-loading="domain.loading" :data="domain.rows" class="ts-table" max-height="420">
        <el-table-column prop="demandNo" label="需求编号" width="150" />
        <el-table-column prop="demandName" label="需求名称" min-width="200" show-overflow-tooltip>
          <template #default="{ row }"><span class="ts-cell-title">{{ row.demandName }}</span></template>
        </el-table-column>
        <el-table-column prop="proposerName" label="提出方" min-width="120" show-overflow-tooltip />
        <el-table-column prop="urgency" label="紧急程度" width="90">
          <template #default="{ row }"><span class="ts-tag" :class="urgencyClass(row.urgency)">{{ dictLabel(ts_urgency, row.urgency) }}</span></template>
        </el-table-column>
        <el-table-column prop="demandStatus" label="状态" width="100">
          <template #default="{ row }"><span :class="pillClass(row.demandStatus)">{{ dictLabel(ts_demand_status, row.demandStatus) }}</span></template>
        </el-table-column>
        <el-table-column prop="ownerDeptName" label="归属部门" width="120" show-overflow-tooltip><template #default="{ row }">{{ row.ownerDeptName || '—' }}</template></el-table-column>
      </el-table>
      <div class="ts-tip-bar mt-3">
        <span>明细已按部门数据权限过滤展示（当前账号可见范围内的需求）；共 {{ domain.total }} 条，仅显示最近 {{ domain.rows.length }} 条，完整列表请前往需求库。</span>
      </div>
      <template #footer>
        <el-button @click="domain.visible = false">关闭</el-button>
        <el-button type="primary" @click="drill(domain.item?.code || '')">前往需求库</el-button>
      </template>
    </el-dialog>

    <!-- 070 需求热点分析报告 -->
    <el-dialog v-model="hotReport.visible" class="ts-dialog ts-dialog--xl hot-report-dialog" align-center destroy-on-close>
      <template #header><span class="el-dialog__title">需求热点分析报告 · {{ summary?.periodStart }} ~ {{ summary?.periodEnd }}</span></template>
      <div class="ts-desc">
        <div class="ts-desc__item"><div class="ts-desc__label">报告期</div><div class="ts-desc__value">{{ summary?.periodStart }} ~ {{ summary?.periodEnd }}（{{ PERIOD_LABEL[query.period] }}）</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">发布方式</div><div class="ts-desc__value">系统自动汇总（规则模板）</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">筛选范围</div><div class="ts-desc__value">{{ industryOf(query.industryCode)?.name || '全部行业' }} · {{ dictLabel(ts_demand_type, query.demandType) || '全部类型' }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">本期需求</div><div class="ts-desc__value">{{ summary?.totalDemands ?? 0 }} 条 · 转化商机 {{ summary?.convertedOpps ?? 0 }} 个（{{ summary?.convertRate != null ? `${summary.convertRate}%` : '—' }}）</div></div>
      </div>
      <div class="ts-section-title">一、总体情况</div>
      <p v-for="(c, i) in summary?.conclusions || []" :key="'c' + i" class="report-p">{{ c }}</p>
      <p v-if="!summary?.conclusions?.length" class="report-p text-muted">期内数据不足，暂无结论。</p>
      <div class="ts-section-title">二、热点领域</div>
      <p class="report-p">
        <template v-for="(h, i) in hot.slice(0, 3)" :key="h.code">{{ ['①', '②', '③'][i] }} {{ h.name }}：{{ h.count }} 条，占比 {{ h.share ?? 0 }}%，环比 {{ ratioText(h.ratio) }}；</template>
        <span v-if="!hot.length" class="text-muted">期内暂无需求。</span>
      </p>
      <div class="ts-section-title">三、类型结构</div>
      <p class="report-p">
        <template v-for="t in types" :key="t.code">{{ t.name }} {{ t.count }} 条（{{ t.share ?? 0 }}%，转化率 {{ t.convertRate != null ? `${t.convertRate}%` : '—' }}）；</template>
        <span v-if="!types.length" class="text-muted">期内暂无需求。</span>
      </p>
      <div class="ts-section-title">四、建议</div>
      <p v-for="(s, i) in summary?.suggestions || []" :key="'s' + i" class="report-p">{{ i + 1 }}. {{ s }}</p>
      <p v-if="!summary?.suggestions?.length" class="report-p text-muted">暂无建议。</p>
      <template #footer>
        <el-button @click="hotReport.visible = false">关闭</el-button>
        <el-button v-hasPermi="['ts:insight:report']" type="primary" @click="goReport">生成需求热点分析报告</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="DemandInsight">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import * as echarts from 'echarts';
import { donutOption } from '@sx2a/views/spaceAdmin/analysis/cockpit/components/chartTheme';
import { listDemand } from '@sx2a/api/trustspace/demand';
import type { TsDemandVo } from '@sx2a/api/trustspace/demand/types';
import { getInsightGap, getInsightHot, getInsightPrice, getInsightSimilarTop, getInsightSummary, getInsightTrend, getInsightTypeDist } from '@sx2a/api/trustspace/insight';
import type { InsightPeriod, TsInsightGapVo, TsInsightItemVo, TsInsightQuery, TsInsightSummaryVo, TsInsightTrendVo } from '@sx2a/api/trustspace/insight/types';
import { INDUSTRIES, industryOf, pillClass } from '@sx2a/enums/trustspace';
import { fmtAmount, ratioClass, ratioText } from '@sx2a/utils/trustspace/format';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const { ts_demand_type, ts_urgency, ts_demand_status } = toRefs<any>(sx2aUseDict('ts_demand_type', 'ts_urgency', 'ts_demand_status'));
const dictLabel = (dict: DictDataOption[] | undefined, v?: string | null) => dict?.find((o) => o.value === v)?.label ?? v ?? '';
const urgencyClass = (u?: string) => (({ URGENT: 'ts-tag--danger', HIGH: 'ts-tag--danger', MEDIUM: 'ts-tag--warning', LOW: 'ts-tag--grey' }) as Record<string, string>)[u || ''] ?? 'ts-tag--grey';
/** 主题色从 CSS 变量读取（ECharts 不认 var()），页面内不写死颜色 */
const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || undefined;

const GRAN_LABEL: Record<string, string> = { DAY: '按日', WEEK: '按周', MONTH: '按月', TOTAL: '累计' };
const PERIOD_LABEL: Record<string, string> = { '7D': '近 7 天', '30D': '近 30 天', '90D': '近 90 天', YEAR: '本年', CUSTOM: '自定义周期' };
const GAP_LABEL: Record<string, string> = { SHORT: '供给不足', BALANCED: '供需均衡', SURPLUS: '供给充足' };
/** 缺口等级映射到 status-pill 语义色（枚举值复用 enums/trustspace 已有键） */
const GAP_PILL: Record<string, string> = { SHORT: 'FAILED', BALANCED: 'PENDING', SURPLUS: 'SUCCESS' };

const loading = ref(false);
const query = reactive<{ period: InsightPeriod; industryCode?: string; demandType?: string }>({ period: '30D', industryCode: undefined, demandType: undefined });
const range = ref<[string, string] | null>(null);
const summary = ref<TsInsightSummaryVo>();
const hot = ref<TsInsightItemVo[]>([]);
const trend = ref<TsInsightTrendVo>();
const types = ref<TsInsightItemVo[]>([]);
const similar = ref<TsInsightItemVo[]>([]);
const price = ref<TsInsightTrendVo>();
const gaps = ref<TsInsightGapVo[]>([]);

const trendRef = ref<HTMLDivElement>();
const typeRef = ref<HTMLDivElement>();
const priceRef = ref<HTMLDivElement>();
const gapRef = ref<HTMLDivElement>();
const charts: echarts.ECharts[] = [];
const chartOf = (el?: HTMLDivElement) => {
  if (!el) return null;
  let c = echarts.getInstanceByDom(el);
  if (!c) {
    c = echarts.init(el);
    charts.push(c);
  }
  return c;
};

const params = (): TsInsightQuery => ({
  period: query.period,
  start: query.period === 'CUSTOM' ? range.value?.[0] : undefined,
  end: query.period === 'CUSTOM' ? range.value?.[1] : undefined,
  industryCode: query.industryCode || undefined,
  demandType: query.demandType || undefined
});

const onPeriodChange = () => {
  if (query.period !== 'CUSTOM') {
    range.value = null;
    loadAll();
  }
};

const loadAll = async () => {
  if (query.period === 'CUSTOM' && !range.value) return;
  loading.value = true;
  try {
    const p = params();
    const [s, h, t, ty, si, pr, g] = await Promise.all([
      getInsightSummary(p),
      getInsightHot(p),
      getInsightTrend(p),
      getInsightTypeDist(p),
      getInsightSimilarTop({ ...p, top: 10 }),
      getInsightPrice(p),
      getInsightGap(p)
    ]);
    summary.value = s.data;
    hot.value = h.data || [];
    trend.value = t.data;
    types.value = ty.data || [];
    similar.value = si.data || [];
    price.value = pr.data;
    gaps.value = g.data || [];
    await nextTick();
    renderCharts();
  } finally {
    loading.value = false;
  }
};

const renderCharts = () => {
  const primary = cssVar('--el-color-primary');
  const success = cssVar('--el-color-success');
  const warning = cssVar('--el-color-warning');
  const danger = cssVar('--el-color-danger');
  const muted = cssVar('--el-text-color-placeholder');
  const axisStyle = { axisLine: { lineStyle: { color: cssVar('--el-border-color') } }, axisLabel: { color: cssVar('--el-text-color-secondary') } };
  const splitLine = { lineStyle: { color: cssVar('--el-border-color-lighter') } };
  // 趋势：柱（需求数）+ 线（预期价值）
  const tc = chartOf(trendRef.value);
  if (tc && trend.value) {
    const [cnt, amt] = trend.value.series;
    tc.setOption({
      color: [primary, success],
      tooltip: { trigger: 'axis' },
      legend: { top: 0 },
      grid: { left: 48, right: 64, top: 36, bottom: 28 },
      xAxis: { type: 'category', data: trend.value.x, ...axisStyle },
      yAxis: [
        { type: 'value', name: '需求数', minInterval: 1, splitLine },
        { type: 'value', name: '预期价值(元)', splitLine: { show: false } }
      ],
      series: [
        { name: cnt?.name, type: 'bar', data: cnt?.data || [], itemStyle: { borderRadius: [3, 3, 0, 0] }, barMaxWidth: 26, label: { show: true, position: 'top', color: cssVar('--el-text-color-secondary'), fontSize: 11 } },
        { name: amt?.name, type: 'line', yAxisIndex: 1, smooth: true, data: amt?.data || [], areaStyle: { opacity: 0.08 } }
      ]
    }, true);
  }
  // 类型分布：环形饼
  const yc = chartOf(typeRef.value);
  if (yc) {
    yc.setOption({
      color: [primary, success, warning, danger, muted],
      // R8-C3 UA-28：统一环形图模板（radius 45/70、legend 置底）
      ...donutOption(types.value.map((t) => ({ name: t.name, value: t.count })), { tooltipFormatter: (p: any) => `${p.name}: ${p.value} 条 (${p.percent}%)` })
    }, true);
  }
  // 价格走势
  const pc = chartOf(priceRef.value);
  if (pc && price.value) {
    const s = price.value.series;
    pc.setOption({
      color: [warning, primary, cssVar('--el-border-color')],
      tooltip: { trigger: 'axis' },
      legend: { top: 0, data: s.map((x) => x.name) },
      grid: { left: 56, right: 56, top: 36, bottom: 28 },
      xAxis: { type: 'category', data: price.value.x, ...axisStyle },
      yAxis: [{ type: 'value', name: '客单价', splitLine }, { type: 'value', name: '交易额', splitLine: { show: false } }],
      series: s.map((x, i) => ({
        name: x.name,
        type: i === 2 ? 'bar' : 'line',
        yAxisIndex: i === 1 ? 1 : 0,
        smooth: true,
        data: x.data,
        barMaxWidth: 18,
        ...(i === 2 ? { yAxisIndex: 1 } : {})
      }))
    }, true);
  }
  // 供需缺口：双向条形
  const gc = chartOf(gapRef.value);
  if (gc) {
    const g = [...gaps.value].reverse();
    gc.setOption({
      color: [primary, success, danger],
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { top: 0 },
      grid: { left: 70, right: 24, top: 36, bottom: 20 },
      xAxis: { type: 'value', minInterval: 1, ...axisStyle },
      yAxis: { type: 'category', data: g.map((x) => x.industryName), axisLabel: { color: cssVar('--el-text-color-regular') } },
      series: [
        { name: '需求数', type: 'bar', data: g.map((x) => x.demandCount), barMaxWidth: 14 },
        { name: '在架产品', type: 'bar', data: g.map((x) => x.shelfProductCount), barMaxWidth: 14 },
        { name: '缺口', type: 'bar', data: g.map((x) => x.gap), itemStyle: { color: (p: any) => (p.value > 0 ? danger : muted) }, barMaxWidth: 14, label: { show: true, position: 'right', formatter: (p: any) => (p.value > 0 ? '+' : '') + p.value } }
      ]
    }, true);
  }
};

// ---------------------------------------------------------------- 领域需求明细（069）
const domain = reactive<{ visible: boolean; loading: boolean; item?: TsInsightItemVo; rows: TsDemandVo[]; total: number }>({ visible: false, loading: false, rows: [], total: 0 });
const openDomain = async (item: TsInsightItemVo) => {
  domain.item = item;
  domain.rows = [];
  domain.total = 0;
  domain.visible = true;
  domain.loading = true;
  try {
    const res = await listDemand({
      pageNum: 1,
      pageSize: 20,
      industryCodes: [item.code],
      demandTypes: query.demandType ? [query.demandType] : undefined,
      createTimeFrom: summary.value?.periodStart ? `${summary.value.periodStart} 00:00:00` : undefined,
      createTimeTo: summary.value?.periodEnd ? `${summary.value.periodEnd} 23:59:59` : undefined
    });
    domain.rows = res.rows || [];
    domain.total = res.total || 0;
  } finally {
    domain.loading = false;
  }
};
// ---------------------------------------------------------------- 热点分析报告（070）
const hotReport = reactive({ visible: false });

const drill = (industryCode: string) => router.push({ path: '/sx2/eco-management/demand/library', query: { industryCode } });
const goReport = () => router.push({ path: '/sx2/industry-space/analysis/report', query: { action: 'create', template: 'TOPIC' } });

const onResize = () => charts.forEach((c) => c.resize());
onMounted(async () => {
  await loadAll();
  window.addEventListener('resize', onResize);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
  charts.forEach((c) => c.dispose());
  charts.length = 0;
});
</script>

<style lang="scss" scoped>
.head-filter {
  flex-wrap: wrap;
  justify-content: flex-end;
}
.stat-card__value--text {
  font-size: 22px;
}
.chart {
  height: 300px;
  // R8-C3 UA-28：类型分布环形图 150 → 200，与右侧表格垂直居中（.type-wrap align-items:center）
  &--sm {
    width: 200px;
    height: 200px;
    flex: none;
  }
  &--gap {
    height: 300px;
  }
}
// 热门领域：名称 + 环比 + 数量 一行，下方进度条（设计稿 068 左上卡）
.hot-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  &__head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
    font-size: 13px;
  }
  &__rank {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: var(--app-radius-base, 4px);
    font-size: 12px;
    font-weight: 600;
  }
  &__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__count {
    font-weight: 600;
    color: var(--el-text-color-primary);
    min-width: 28px;
    text-align: right;
  }
}
.type-wrap {
  display: flex;
  align-items: center;
  gap: 16px;
  .type-table {
    flex: 1;
    min-width: 0;
  }
}
.share-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  .el-progress {
    flex: 1;
  }
  span {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    min-width: 36px;
    text-align: right;
  }
}
.summary-list {
  margin: 0;
  padding-left: 20px;
  line-height: 1.8;
  font-size: 13px; // R8-C3 UA-28：报告结论正文与同页表格字号统一为 13
  color: var(--el-text-color-regular);
  li::marker {
    color: var(--el-color-primary);
  }
  &--tip li::marker {
    color: var(--el-color-warning);
  }
}
.text-success {
  color: var(--el-color-success);
}
.text-danger {
  color: var(--el-color-danger);
}
.text-muted {
  color: var(--el-text-color-secondary);
}
.report-p {
  margin: 0 0 8px;
  line-height: 1.9;
  color: var(--el-text-color-primary);
  font-size: 13px;
}
</style>
