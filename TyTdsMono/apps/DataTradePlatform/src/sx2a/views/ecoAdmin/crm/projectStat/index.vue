<!--
  标题：      ecoAdmin/crm/projectStat/index.vue
  功能：      P16 项目统计（生态管理端 · 商机管理，菜单 3307）
  说明：      页头右侧周期切换（本年 / 本季 / 本月 / 近 90 天 / 自定义）+ 导出 → ts-stat-grid 4 卡（项目总数 / 进行中 / 已结项 / 有风险）
              → 健康度看板 card-grid--wide 四卡（按状态环形 / 按风险环形 / 按维度分布环形 / 按期交付率季度趋势）
              → 维度下钻 ts-table（行业 / 区域 / 伙伴 / 时间；点击行过滤清单与导出）→ 延期与风险项目清单（跳 W5 项目详情）→ ts-tip-bar。
              导出 Excel 按当前筛选（/trustspace/project/stat/export）。
              【阶段 2 UI 改版】按墨刀 _materials/ui/modao/eco/112_P16-项目统计.png。
              保留 .pstat-page / .page-head（button 导出 Excel）/ .page-head__title / .query-card / .stat-card（恰 4 个）/ .el-radio-button / .dim-table（E2E e2e_w7_report.py 第 12 步依赖）。
  当前版本：   3.0
  创建信息：   AI研发(W7) 2026-12-12
  修改记录：
    - 2026-12-13：R7 UI 改版：ts-page 骨架、健康度看板四卡、维度表 ts-table、配色全部读 CSS 变量（W7）
    - 2026-12-14：R8-C3 UA-37：环形图改 donutOption 模板；按期率趋势全 0 时 emptyGraphic 提示
-->
<template>
  <div class="ts-page list-page pstat-page ts-page--free">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">项目数据统计与分析</div>
        <div class="ts-page-head__desc page-head__desc">从全局视角统计项目健康度：按期交付率、合同金额、伙伴贡献与延期风险，支撑管理决策与运营优化；支持行业 / 区域 / 伙伴 / 时间四维下钻。数据范围：{{ ov?.scopeName || '—' }}。</div>
      </div>
      <div class="ts-page-head__extra query-card head-filter">
        <el-radio-group v-model="query.period" @change="onPeriodChange">
          <el-radio-button value="YEAR">本年</el-radio-button>
          <el-radio-button value="THIS_QUARTER">本季</el-radio-button>
          <el-radio-button value="THIS_MONTH">本月</el-radio-button>
          <el-radio-button value="90D">近 90 天</el-radio-button>
          <el-radio-button value="CUSTOM">自定义</el-radio-button>
        </el-radio-group>
        <el-date-picker v-if="query.period === 'CUSTOM'" v-model="range" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" style="width: 240px" @change="loadAll" />
        <el-button v-hasPermi="['ts:projectStat:export']" :loading="exporting" @click="handleExport">导出 Excel</el-button>
      </div>
    </div>

    <!-- 4 指标卡（E2E：.pstat-page .stat-card 恰 4 个） -->
    <div v-loading="loading" class="ts-stat-grid">
      <div class="stat-card">
        <div class="stat-card__label">项目总数</div>
        <div class="stat-card__value">{{ ov?.projectCount ?? 0 }}<span class="stat-card__unit">个</span></div>
        <div class="stat-card__hint">上期 {{ ov?.prevProjectCount ?? 0 }} 个 · 合同金额 {{ fmtAmount(ov?.signAmount) }} 元（环比 <span :class="ratioClass(amtRatio)">{{ ratioText(amtRatio) }}</span>）</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__label">进行中</div>
        <div class="stat-card__value">{{ ov?.activeCount ?? 0 }}<span class="stat-card__unit">个</span></div>
        <div class="stat-card__hint">健康项目占比 {{ pct(ov?.healthyRate) }}（进行中且无延期无风险）</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__label">已结项</div>
        <div class="stat-card__value">{{ ov?.deliveredCount ?? 0 }}<span class="stat-card__unit">个</span></div>
        <div class="stat-card__hint">按期交付率 {{ pct(ov?.onTimeRate) }}（{{ ov?.onTimeCount ?? 0 }} / {{ ov?.deliveredCount ?? 0 }}）· 伙伴贡献 {{ pct(ov?.partnerShare) }}</div>
      </div>
      <div class="stat-card stat-card--clickable" @click="riskType = 'ALL'; loadRisk()">
        <div class="stat-card__label">有风险 / 已延期</div>
        <div class="stat-card__value" :class="{ 'text-danger': (ov?.delayedCount || 0) + (ov?.riskCount || 0) > 0 }">{{ ov?.riskCount ?? 0 }}<span class="stat-card__unit">/ {{ ov?.delayedCount ?? 0 }}</span></div>
        <div class="stat-card__hint">{{ (ov?.delayedCount || 0) + (ov?.riskCount || 0) }} 个风险项待处置 · 点击查看清单</div>
      </div>
    </div>

    <!-- 健康度看板：四卡 -->
    <div class="card-grid card-grid--wide board-grid">
      <div class="ts-card board-card">
        <div class="ts-card__title">按状态分布<span class="ts-card__sub">期内立项项目</span></div>
        <div ref="statusRef" class="chart" />
      </div>
      <div class="ts-card board-card">
        <div class="ts-card__title">按风险分布<span class="ts-card__sub">健康 / 延期 / 风险</span></div>
        <div ref="riskRef" class="chart" />
      </div>
      <div class="ts-card board-card">
        <div class="ts-card__title">
          <span>按{{ DIM_LABEL[query.dim] }}分布</span>
          <el-radio-group v-model="query.dim" size="small" @change="onDimChange">
            <el-radio-button value="INDUSTRY">行业</el-radio-button>
            <el-radio-button value="REGION">区域</el-radio-button>
            <el-radio-button value="PARTNER">伙伴</el-radio-button>
            <el-radio-button value="TIME">时间</el-radio-button>
          </el-radio-group>
        </div>
        <div ref="dimRef" class="chart" />
      </div>
      <div class="ts-card board-card">
        <div class="ts-card__title">交付按期完成率趋势<span class="ts-card__sub">季度 · 按实际结束时间</span></div>
        <div ref="trendRef" class="chart" />
      </div>
    </div>

    <!-- 维度下钻表 -->
    <!-- 不加 .table-card：避免 AppMain 内滚布局把中部卡片压缩为 0 高 -->
    <div class="ts-card">
      <div class="ts-card__title">
        <span>{{ DIM_LABEL[query.dim] }}下钻<span class="ts-card__sub ml-2">点击行过滤下方清单与导出</span><span v-if="query.dimValue" class="ts-tag ml-2">{{ DIM_LABEL[query.dim] }}：{{ dimLabel }} <span class="ts-link ml-1" @click.stop="clearDim">×</span></span></span>
      </div>
      <el-table v-loading="loading" :data="drill" class="ts-table dim-table" :row-class-name="({ row }) => (row.dimValue === query.dimValue ? 'is-picked' : '')" @row-click="pickDim">
        <el-table-column label="#" width="56" align="center"><template #default="{ row }"><span class="ts-tag rank-tag" :class="row.rank <= 3 ? 'ts-tag--warning' : 'ts-tag--grey'">{{ row.rank }}</span></template></el-table-column>
        <el-table-column :label="DIM_LABEL[query.dim]" min-width="160"><template #default="{ row }"><span class="dim-cell"><span class="dotc" :style="{ background: row.color || primaryColor }" /><b class="link ts-cell-title">{{ row.dimName }}</b></span></template></el-table-column>
        <el-table-column prop="projectCount" label="项目数" width="90" align="right" />
        <el-table-column label="合同金额（元）" width="140" align="right"><template #default="{ row }"><b>{{ fmtAmount(row.signAmount) }}</b></template></el-table-column>
        <el-table-column label="占比" min-width="160"><template #default="{ row }"><div class="rate-cell"><el-progress :percentage="Number(row.percent || 0)" :stroke-width="8" :show-text="false" :color="row.color || primaryColor" /><span>{{ pct(row.percent) }}</span></div></template></el-table-column>
        <el-table-column prop="activeCount" label="进行中" width="90" align="right" />
        <el-table-column label="按期率" width="100" align="right"><template #default="{ row }">{{ pct(row.onTimeRate) }}</template></el-table-column>
        <el-table-column label="延期 / 风险" width="110" align="right"><template #default="{ row }"><span :class="{ 'text-danger': row.delayedCount + row.riskCount > 0 }">{{ row.delayedCount }} / {{ row.riskCount }}</span></template></el-table-column>
        <template #empty><div class="ts-empty empty-tip">期内暂无项目</div></template>
      </el-table>
    </div>

    <!-- 延期与风险项目清单 -->
    <div class="ts-card">
      <div class="ts-card__title">
        <span>项目健康度清单<span class="ts-card__sub ml-2">{{ ov?.delayRule }}</span></span>
        <span class="risk-tools">
          <el-radio-group v-model="riskType" size="small" @change="loadRisk">
            <el-radio-button value="ALL">全部</el-radio-button>
            <el-radio-button value="DELAYED">已延期</el-radio-button>
            <el-radio-button value="RISK">有风险</el-radio-button>
          </el-radio-group>
          <el-select v-model="query.statusList" multiple collapse-tags clearable placeholder="项目状态" size="small" style="width: 160px" @change="loadRisk">
            <el-option v-for="d in ts_project_status" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
          <el-input v-model="query.keyword" placeholder="项目名称 / 编号 / 客户" clearable size="small" style="width: 200px" @keyup.enter="loadRisk" @clear="loadRisk" />
        </span>
      </div>
      <el-table v-loading="riskLoading" :data="risks" class="ts-table">
        <el-table-column label="项目" min-width="220">
          <template #default="{ row }">
            <b class="link ts-cell-title" @click="goProject(row)">{{ row.projectName }}</b>
            <span class="ts-cell-sub">{{ row.projectNo }} · {{ row.customerName }}</span>
          </template>
        </el-table-column>
        <el-table-column label="行业 / 地市" width="140"><template #default="{ row }">{{ row.industryName }} / {{ row.regionCity }}</template></el-table-column>
        <el-table-column label="状态" width="100"><template #default="{ row }"><span :class="pillClass(row.projectStatus)">{{ dictLabel(ts_project_status.value, row.projectStatus) }}</span></template></el-table-column>
        <el-table-column label="交付进度" width="150"><template #default="{ row }"><div class="rate-cell"><el-progress :percentage="row.progress || 0" :stroke-width="8" :show-text="false" :color="row.delayed ? dangerColor : row.risk ? warningColor : successColor" /><span>{{ row.progress || 0 }}%</span></div></template></el-table-column>
        <el-table-column label="计划结束" width="110"><template #default="{ row }">{{ row.planEndDate || '—' }}</template></el-table-column>
        <el-table-column label="交付偏差" width="100" align="right"><template #default="{ row }"><b :class="{ 'text-danger': row.delayed }">{{ row.delayed ? `+${row.overdueDays} 天` : '按期' }}</b></template></el-table-column>
        <el-table-column label="风险" min-width="160" show-overflow-tooltip><template #default="{ row }"><span v-if="row.risk" class="text-warning">⚠ {{ row.riskDesc || '已标记风险' }}</span><span v-else>—</span></template></el-table-column>
        <el-table-column label="责任人" width="130"><template #default="{ row }">{{ row.ownerName }}<span class="ts-cell-sub">{{ row.ownerDeptName || '' }}</span></template></el-table-column>
        <el-table-column label="合同金额（元）" width="130" align="right"><template #default="{ row }">{{ fmtAmount(row.signAmount) }}</template></el-table-column>
        <el-table-column label="健康度" width="90" align="center">
          <template #default="{ row }"><span class="ts-tag" :class="row.delayed ? 'ts-tag--danger' : row.risk ? 'ts-tag--warning' : 'ts-tag--success'">{{ row.delayed ? '风险' : row.risk ? '关注' : '健康' }}</span></template>
        </el-table-column>
        <template #empty><div class="ts-empty empty-tip">{{ riskType === 'ALL' ? '暂无延期或风险项目' : riskType === 'DELAYED' ? '暂无延期项目' : '暂无风险项目' }}</div></template>
      </el-table>
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      <span>设计说明：健康度 = 按期交付 / 延期 / 风险标记综合判定（健康 = 进行中且无延期无风险）；基于 ts_project + 里程碑实时聚合（独立统计 SQL），不依赖线索 / 商机列表口径；导出 Excel 按当前周期 / 维度 / 状态 / 关键字筛选。</span>
    </div>
  </div>
</template>

<script setup lang="ts" name="CrmProjectStat">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { download as sx2aDownload } from '@sx2a/utils/download';
import * as echarts from 'echarts';
import { donutOption, emptyGraphic } from '@sx2a/views/spaceAdmin/analysis/cockpit/components/chartTheme';
import { getProjectStatDrill, getProjectStatOverview, getProjectStatRisk, PROJECT_STAT_EXPORT_URL } from '@sx2a/api/trustspace/insight';
import type { ProjectStatDim, TsProjectStatDrillVo, TsProjectStatOverviewVo, TsProjectStatQuery, TsProjectStatRowVo } from '@sx2a/api/trustspace/insight/types';
import { pillClass } from '@sx2a/enums/trustspace';
import { fmtAmount, ratioClass, ratioText } from '@sx2a/utils/trustspace/format';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const { ts_project_status } = toRefs<any>(sx2aUseDict('ts_project_status'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string | null) => opts?.find((o) => o.value === v)?.label || v || '-';
const DIM_LABEL: Record<ProjectStatDim, string> = { INDUSTRY: '行业', REGION: '区域', PARTNER: '伙伴', TIME: '时间' };
/** 主题色从 CSS 变量读取（ECharts / el-progress 不认 var()），页面内不写死颜色 */
const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || undefined;
const primaryColor = cssVar('--el-color-primary');
const successColor = cssVar('--el-color-success');
const warningColor = cssVar('--el-color-warning');
const dangerColor = cssVar('--el-color-danger');
const palette = () => [cssVar('--el-color-primary'), cssVar('--el-color-success'), cssVar('--el-color-warning'), cssVar('--el-color-danger'), cssVar('--el-color-info'), cssVar('--el-color-primary-light-3'), cssVar('--el-color-success-light-3'), cssVar('--el-color-warning-light-3'), cssVar('--el-color-danger-light-3'), cssVar('--el-text-color-placeholder')];
const STATUS_COLOR = (): Record<string, string | undefined> => ({ PENDING: cssVar('--el-color-info'), IN_PROGRESS: primaryColor, DELAYED: dangerColor, DELIVERED: warningColor, CLOSED: successColor, TERMINATED: cssVar('--el-text-color-placeholder') });

const loading = ref(false);
const riskLoading = ref(false);
const exporting = ref(false);
const query = reactive<{ period: NonNullable<TsProjectStatQuery['period']>; dim: ProjectStatDim; dimValue?: string; statusList: string[]; keyword: string }>({ period: 'YEAR', dim: 'INDUSTRY', dimValue: undefined, statusList: [], keyword: '' });
const range = ref<[string, string] | null>(null);
const riskType = ref<'ALL' | 'DELAYED' | 'RISK'>('ALL');
const ov = ref<TsProjectStatOverviewVo>();
const drill = ref<TsProjectStatDrillVo[]>([]);
const risks = ref<TsProjectStatRowVo[]>([]);

const pct = (v?: number | null) => (v === null || v === undefined ? '—' : `${Number(v).toFixed(1)}%`);
const amtRatio = computed(() => {
  const o = ov.value;
  if (!o || !Number(o.prevSignAmount)) return null;
  return Math.round(((Number(o.signAmount) - Number(o.prevSignAmount)) * 1000) / Number(o.prevSignAmount)) / 10;
});
const dimLabel = computed(() => drill.value.find((d) => d.dimValue === query.dimValue)?.dimName || query.dimValue);

const base = (): TsProjectStatQuery => ({
  period: query.period,
  start: query.period === 'CUSTOM' ? range.value?.[0] : undefined,
  end: query.period === 'CUSTOM' ? range.value?.[1] : undefined
});
const riskParams = (): TsProjectStatQuery => ({ ...base(), dim: query.dimValue ? query.dim : undefined, dimValue: query.dimValue || undefined, riskType: riskType.value, keyword: query.keyword || undefined, statusList: query.statusList });

const onPeriodChange = () => {
  if (query.period !== 'CUSTOM') {
    range.value = null;
    loadAll();
  }
};
const onDimChange = () => {
  query.dimValue = undefined;
  loadDrill();
  loadRisk();
};
const pickDim = (row: TsProjectStatDrillVo) => {
  query.dimValue = query.dimValue === row.dimValue ? undefined : row.dimValue;
  loadRisk();
};
const clearDim = () => {
  query.dimValue = undefined;
  loadRisk();
};

const statusRef = ref<HTMLDivElement>();
const riskRef = ref<HTMLDivElement>();
const trendRef = ref<HTMLDivElement>();
const dimRef = ref<HTMLDivElement>();
const chartOf = (el?: HTMLDivElement) => (el ? echarts.getInstanceByDom(el) || echarts.init(el) : null);
// R8-C3 UA-37：三个环形图统一走 donutOption 模板（radius 45/70、legend 置底）
const donut = (data: { name: string; value: number; itemStyle?: any }[], fmt: (p: any) => string) => ({
  ...donutOption(data, { color: palette(), tooltipFormatter: fmt }),
  textStyle: { color: cssVar('--el-text-color-regular') }
});
const renderOverview = () => {
  const sc = STATUS_COLOR();
  const dist = (ov.value?.statusDist || []).map((d) => ({ name: d.name, value: d.count, itemStyle: { color: sc[d.status] } }));
  chartOf(statusRef.value)?.setOption(donut(dist, (p) => `${p.name}：${p.value} 个（${p.percent}%）`), true);
  const o = ov.value;
  const healthy = Math.max(0, (o?.activeCount || 0) - (o?.delayedCount || 0) - (o?.riskCount || 0));
  chartOf(riskRef.value)?.setOption(
    donut(
      [
        { name: '健康', value: healthy, itemStyle: { color: successColor } },
        { name: '有风险', value: o?.riskCount || 0, itemStyle: { color: warningColor } },
        { name: '已延期', value: o?.delayedCount || 0, itemStyle: { color: dangerColor } },
        { name: '已结项', value: o?.deliveredCount || 0, itemStyle: { color: cssVar('--el-color-info') } }
      ],
      (p) => `${p.name}：${p.value} 个（${p.percent}%）`
    ),
    true
  );
  const tr = ov.value?.onTimeTrend || [];
  // R8-C3 UA-37：四季度全 0 时坐标系中央显示提示，不再是空坐标系
  const trendEmpty = !tr.length || tr.every((t) => !t.total && !t.onTime);
  chartOf(trendRef.value)?.setOption({
    color: [cssVar('--el-color-primary-light-5'), successColor, warningColor],
    graphic: trendEmpty ? [emptyGraphic('期内暂无已交付项目')] : [],
    grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
    legend: { top: 0 },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: tr.map((t) => t.label), axisLabel: { color: cssVar('--el-text-color-secondary') }, axisLine: { lineStyle: { color: cssVar('--el-border-color') } } },
    yAxis: [{ type: 'value', name: '个', minInterval: 1, splitLine: { lineStyle: { color: cssVar('--el-border-color-lighter') } } }, { type: 'value', name: '%', max: 100, splitLine: { show: false } }],
    series: [
      { name: '已交付', type: 'bar', data: tr.map((t) => t.total), barMaxWidth: 22, itemStyle: { borderRadius: [3, 3, 0, 0] } },
      { name: '按期', type: 'bar', data: tr.map((t) => t.onTime), barMaxWidth: 22, itemStyle: { borderRadius: [3, 3, 0, 0] } },
      { name: '按期率', type: 'line', yAxisIndex: 1, smooth: true, data: tr.map((t) => t.rate ?? null), label: { show: true, formatter: (p: any) => (p.value == null ? '' : `${p.value}%`) } }
    ]
  }, true);
};
const renderDim = () => {
  const colors = palette();
  chartOf(dimRef.value)?.setOption(
    donut(
      drill.value.map((d, i) => ({ name: d.dimName, value: Number(d.signAmount || 0), itemStyle: { color: d.color || colors[i % colors.length] } })),
      (p) => `${p.name}：${fmtAmount(p.value)} 元（${p.percent}%）`
    ),
    true
  );
};

const loadOverview = async () => {
  const res = await getProjectStatOverview(base());
  ov.value = res.data;
  await nextTick();
  renderOverview();
};
const loadDrill = async () => {
  const res = await getProjectStatDrill({ ...base(), dim: query.dim, limit: 20 });
  drill.value = res.data || [];
  await nextTick();
  renderDim();
};
const loadRisk = async () => {
  riskLoading.value = true;
  try {
    const res = await getProjectStatRisk(riskParams());
    risks.value = res.data || [];
  } finally {
    riskLoading.value = false;
  }
};
const loadAll = async () => {
  if (query.period === 'CUSTOM' && !range.value) return;
  loading.value = true;
  try {
    await Promise.all([loadOverview(), loadDrill(), loadRisk()]);
  } finally {
    loading.value = false;
  }
};

/** 导出当前筛选（周期 / 维度值 / 状态 / 关键字；清单类型 ALL → 导出全部项目，DELAYED/RISK → 仅对应清单） */
const handleExport = () => {
  exporting.value = true;
  const p: Record<string, any> = { ...riskParams(), riskType: riskType.value === 'ALL' ? undefined : riskType.value, statusList: query.statusList.length ? query.statusList.join(',') : undefined };
  try {
    sx2aDownload(PROJECT_STAT_EXPORT_URL, p, `项目统计_${query.period}_${new Date().getTime()}.xlsx`);
  } finally {
    setTimeout(() => (exporting.value = false), 800);
  }
};
const goProject = (row: TsProjectStatRowVo) => router.push({ path: '/sx2/eco-management/crm/project', query: { projectId: String(row.projectId) } });

const onResize = () => [statusRef.value, riskRef.value, trendRef.value, dimRef.value].forEach((el) => el && echarts.getInstanceByDom(el)?.resize());
onMounted(() => {
  loadAll();
  window.addEventListener('resize', onResize);
});
onBeforeUnmount(() => window.removeEventListener('resize', onResize));
</script>

<style lang="scss" scoped>
.head-filter {
  flex-wrap: wrap;
  justify-content: flex-end;
}
.board-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  .ts-card + .ts-card {
    margin-top: 0;
  }
}
.chart {
  height: 220px;
}
.rank-tag {
  min-width: 22px;
  justify-content: center;
  font-weight: 600;
}
.dim-cell {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.rate-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  .el-progress {
    flex: 1;
  }
  span {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    min-width: 42px;
    text-align: right;
  }
}
.risk-tools {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 400;
}
.text-danger {
  color: var(--el-color-danger);
}
.text-warning {
  color: var(--el-color-warning);
}
.dim-table :deep(tbody tr) {
  cursor: pointer;
}
.dim-table :deep(tr.is-picked > td) {
  background: var(--el-color-primary-light-9);
}
</style>
