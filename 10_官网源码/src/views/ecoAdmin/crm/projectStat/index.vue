<!--
  标题：      ecoAdmin/crm/projectStat/index.vue
  功能：      P16 项目统计（生态管理端 · 商机管理，菜单 3307）
  说明：      总览指标卡（项目数 / 合同金额 / 按时交付率 / 伙伴贡献占比 / 延期 & 风险）→ 状态分布 + 按期率季度趋势
              → 四维下钻（行业 / 区域 / 伙伴 / 时间，点击行过滤清单与导出）→ 延期与风险项目清单（责任人 + 逾期天数，跳 W5 项目详情）
              → 导出 Excel（按当前筛选，/trustspace/project/stat/export）。延期口径见页面提示（待与 W5 R4 对齐）。
  当前版本：   2.0
  创建信息：   AI研发(W7) 2026-12-12
-->
<template>
  <div class="list-page p-4 pstat-page">
    <div class="page-head">
      <div>
        <div class="page-head__title">项目统计</div>
        <div class="page-head__desc">从全局视角统计项目健康度：按期交付率、合同金额、伙伴贡献与延期风险；支持行业 / 区域 / 伙伴 / 时间四维下钻。数据范围：{{ ov?.scopeName || '—' }}。</div>
      </div>
      <el-button v-hasPermi="['ts:projectStat:export']" type="primary" icon="Download" :loading="exporting" @click="handleExport">导出 Excel</el-button>
    </div>

    <el-card shadow="never" class="query-card mb-4">
      <el-form inline label-width="70px" @submit.prevent="loadAll">
        <el-form-item label="立项时间">
          <el-radio-group v-model="query.period" @change="onPeriodChange">
            <el-radio-button value="YEAR">本年</el-radio-button>
            <el-radio-button value="THIS_QUARTER">本季</el-radio-button>
            <el-radio-button value="THIS_MONTH">本月</el-radio-button>
            <el-radio-button value="90D">近 90 天</el-radio-button>
            <el-radio-button value="CUSTOM">自定义</el-radio-button>
          </el-radio-group>
          <el-date-picker v-if="query.period === 'CUSTOM'" v-model="range" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" class="ml-2" style="width: 240px" @change="loadAll" />
        </el-form-item>
        <el-form-item label="下钻维度">
          <el-radio-group v-model="query.dim" @change="onDimChange">
            <el-radio-button value="INDUSTRY">行业</el-radio-button>
            <el-radio-button value="REGION">区域</el-radio-button>
            <el-radio-button value="PARTNER">伙伴</el-radio-button>
            <el-radio-button value="TIME">时间</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="项目状态">
          <el-select v-model="query.statusList" multiple collapse-tags clearable placeholder="全部" style="width: 200px" @change="loadRisk">
            <el-option v-for="d in ts_project_status" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" icon="Refresh" :loading="loading" @click="loadAll">刷新</el-button></el-form-item>
      </el-form>
    </el-card>

    <el-row :gutter="16" class="mb-4">
      <el-col :span="6"><div class="stat-card"><div class="stat-card__label">期内立项项目</div><div class="stat-card__value">{{ ov?.projectCount ?? 0 }}<span class="stat-card__unit">个</span></div><div class="stat-card__hint">上期 {{ ov?.prevProjectCount ?? 0 }} · 进行中 {{ ov?.activeCount ?? 0 }} · 已交付/结项 {{ ov?.deliveredCount ?? 0 }}</div></div></el-col>
      <el-col :span="6"><div class="stat-card"><div class="stat-card__label">合同金额（元）</div><div class="stat-card__value" style="font-size: 22px">{{ fmtAmount(ov?.signAmount) }}</div><div class="stat-card__hint">环比 <span :class="ratioClass(amtRatio)">{{ ratioText(amtRatio) }}</span>（上期 {{ fmtAmount(ov?.prevSignAmount) }}）</div></div></el-col>
      <el-col :span="6"><div class="stat-card"><div class="stat-card__label">按期交付率</div><div class="stat-card__value">{{ pct(ov?.onTimeRate) }}</div><div class="stat-card__hint">{{ ov?.onTimeCount ?? 0 }} / {{ ov?.deliveredCount ?? 0 }} 个已交付项目按期 · 伙伴贡献 {{ pct(ov?.partnerShare) }}</div></div></el-col>
      <el-col :span="6">
        <div class="stat-card" style="cursor: pointer" @click="riskType = 'ALL'; loadRisk()">
          <div class="stat-card__label">延期 / 风险项目</div>
          <div class="stat-card__value" :style="{ color: (ov?.delayedCount || 0) + (ov?.riskCount || 0) > 0 ? '#f56c6c' : undefined }">{{ ov?.delayedCount ?? 0 }}<span class="stat-card__unit">/ {{ ov?.riskCount ?? 0 }}</span></div>
          <div class="stat-card__hint">健康项目占比 {{ pct(ov?.healthyRate) }}（进行中且无延期无风险）</div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="mb-4">
      <el-col :span="10">
        <el-card shadow="never"><template #header><b>项目状态分布</b></template><div ref="statusRef" class="chart" /></el-card>
      </el-col>
      <el-col :span="14">
        <el-card shadow="never"><template #header><b>按期交付率趋势（季度，按实际结束时间）</b></template><div ref="trendRef" class="chart" /></el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="mb-4">
      <el-col :span="14">
        <el-card shadow="never" class="table-card">
          <template #header>
            <b>{{ DIM_LABEL[query.dim] }}下钻</b>
            <span class="text-xs ml-2" style="color: #8c8c8c">点击行过滤下方清单与导出</span>
            <el-tag v-if="query.dimValue" size="small" closable class="ml-2" @close="clearDim">{{ DIM_LABEL[query.dim] }}：{{ dimLabel }}</el-tag>
          </template>
          <el-table v-loading="loading" :data="drill" border size="small" class="dim-table" :row-class-name="({ row }) => (row.dimValue === query.dimValue ? 'is-picked' : '')" @row-click="pickDim">
            <el-table-column label="#" width="44" align="center"><template #default="{ row }">{{ row.rank }}</template></el-table-column>
            <el-table-column :label="DIM_LABEL[query.dim]" min-width="140"><template #default="{ row }"><span class="flex items-center gap-2"><span class="dotc" :style="{ background: row.color || '#409eff' }" /><b class="link">{{ row.dimName }}</b></span></template></el-table-column>
            <el-table-column prop="projectCount" label="项目数" width="80" align="right" />
            <el-table-column label="合同金额（元）" width="130" align="right"><template #default="{ row }"><b>{{ fmtAmount(row.signAmount) }}</b></template></el-table-column>
            <el-table-column label="占比" width="110"><template #default="{ row }"><el-progress :percentage="Number(row.percent || 0)" :stroke-width="6" :color="row.color || '#409eff'" /></template></el-table-column>
            <el-table-column prop="activeCount" label="进行中" width="76" align="right" />
            <el-table-column label="按期率" width="80" align="right"><template #default="{ row }">{{ pct(row.onTimeRate) }}</template></el-table-column>
            <el-table-column label="延期 / 风险" width="100" align="right"><template #default="{ row }"><span :style="{ color: row.delayedCount + row.riskCount > 0 ? '#f56c6c' : undefined }">{{ row.delayedCount }} / {{ row.riskCount }}</span></template></el-table-column>
            <template #empty><div class="empty-tip">期内暂无项目</div></template>
          </el-table>
        </el-card>
      </el-col>
      <el-col :span="10">
        <el-card shadow="never"><template #header><b>{{ DIM_LABEL[query.dim] }}合同金额分布</b></template><div ref="dimRef" class="chart" /></el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="table-card">
      <template #header>
        <div class="flex items-center">
          <b>延期与风险项目清单</b>
          <el-radio-group v-model="riskType" size="small" class="ml-3" @change="loadRisk">
            <el-radio-button value="ALL">全部</el-radio-button>
            <el-radio-button value="DELAYED">已延期</el-radio-button>
            <el-radio-button value="RISK">有风险</el-radio-button>
          </el-radio-group>
          <el-input v-model="query.keyword" placeholder="项目名称 / 编号 / 客户" clearable size="small" style="width: 220px" class="ml-3" @keyup.enter="loadRisk" @clear="loadRisk" />
          <span class="text-xs ml-auto" style="color: #8c8c8c">{{ ov?.delayRule }}</span>
        </div>
      </template>
      <el-table v-loading="riskLoading" :data="risks" border size="small">
        <el-table-column label="项目" min-width="220">
          <template #default="{ row }">
            <b class="link" @click="goProject(row)">{{ row.projectName }}</b>
            <div class="text-xs" style="color: #8c8c8c">{{ row.projectNo }} · {{ row.customerName }}</div>
          </template>
        </el-table-column>
        <el-table-column label="行业 / 地市" width="140"><template #default="{ row }">{{ row.industryName }} / {{ row.regionCity }}</template></el-table-column>
        <el-table-column label="状态" width="100"><template #default="{ row }"><span :class="pillClass(row.projectStatus)">{{ dictLabel(ts_project_status.value, row.projectStatus) }}</span></template></el-table-column>
        <el-table-column label="进度" width="130"><template #default="{ row }"><el-progress :percentage="row.progress || 0" :stroke-width="6" :status="row.delayed ? 'exception' : row.risk ? 'warning' : undefined" /></template></el-table-column>
        <el-table-column label="计划结束" width="110"><template #default="{ row }">{{ row.planEndDate || '-' }}</template></el-table-column>
        <el-table-column label="逾期天数" width="90" align="right"><template #default="{ row }"><b :style="{ color: row.delayed ? '#f56c6c' : undefined }">{{ row.delayed ? `+${row.overdueDays}` : '—' }}</b></template></el-table-column>
        <el-table-column label="风险" min-width="160" show-overflow-tooltip><template #default="{ row }"><span v-if="row.risk" style="color: #e6a23c">⚠ {{ row.riskDesc || '已标记风险' }}</span><span v-else>-</span></template></el-table-column>
        <el-table-column label="责任人" width="130"><template #default="{ row }">{{ row.ownerName }}<div class="text-xs" style="color: #8c8c8c">{{ row.ownerDeptName || '' }}</div></template></el-table-column>
        <el-table-column label="合同金额（元）" width="130" align="right"><template #default="{ row }">{{ fmtAmount(row.signAmount) }}</template></el-table-column>
        <el-table-column prop="milestoneText" label="里程碑" width="80" align="center" />
        <template #empty><div class="empty-tip">{{ riskType === 'ALL' ? '暂无延期或风险项目' : riskType === 'DELAYED' ? '暂无延期项目' : '暂无风险项目' }}</div></template>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts" name="CrmProjectStat">
import * as echarts from 'echarts';
import { getProjectStatDrill, getProjectStatOverview, getProjectStatRisk, PROJECT_STAT_EXPORT_URL } from '@/api/trustspace/insight';
import type { ProjectStatDim, TsProjectStatDrillVo, TsProjectStatOverviewVo, TsProjectStatQuery, TsProjectStatRowVo } from '@/api/trustspace/insight/types';
import { pillClass } from '@/enums/trustspace';
import { fmtAmount, ratioClass, ratioText } from '@/utils/trustspace/format';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const { ts_project_status } = toRefs<any>(proxy?.useDict('ts_project_status'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string | null) => opts?.find((o) => o.value === v)?.label || v || '-';
const DIM_LABEL: Record<ProjectStatDim, string> = { INDUSTRY: '行业', REGION: '区域', PARTNER: '伙伴', TIME: '时间' };
const STATUS_COLOR: Record<string, string> = { PENDING: '#909399', IN_PROGRESS: '#409EFF', DELAYED: '#F56C6C', DELIVERED: '#E6A23C', CLOSED: '#67C23A', TERMINATED: '#C0C4CC' };
const PALETTE = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#722ed1', '#13c2c2', '#fa8c16', '#2f54eb', '#eb2f96', '#909399'];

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
const trendRef = ref<HTMLDivElement>();
const dimRef = ref<HTMLDivElement>();
const chartOf = (el?: HTMLDivElement) => (el ? echarts.getInstanceByDom(el) || echarts.init(el) : null);
const renderOverview = () => {
  const dist = (ov.value?.statusDist || []).filter((d) => d.count > 0);
  chartOf(statusRef.value)?.setOption({
    tooltip: { trigger: 'item', formatter: (p: any) => `${p.name}：${p.value} 个（${p.percent}%）` },
    legend: { bottom: 0, type: 'scroll' },
    series: [{ type: 'pie', radius: ['40%', '68%'], center: ['50%', '44%'], data: dist.map((d) => ({ name: d.name, value: d.count, itemStyle: { color: STATUS_COLOR[d.status] || '#409eff' } })), label: { formatter: '{b}\n{c}' } }]
  }, true);
  const tr = ov.value?.onTimeTrend || [];
  chartOf(trendRef.value)?.setOption({
    grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
    legend: { top: 0 },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: tr.map((t) => t.label) },
    yAxis: [{ type: 'value', name: '个', minInterval: 1 }, { type: 'value', name: '%', max: 100 }],
    series: [
      { name: '已交付', type: 'bar', data: tr.map((t) => t.total), barMaxWidth: 26, itemStyle: { color: '#a0cfff' } },
      { name: '按期', type: 'bar', data: tr.map((t) => t.onTime), barMaxWidth: 26, itemStyle: { color: '#67C23A' } },
      { name: '按期率', type: 'line', yAxisIndex: 1, smooth: true, data: tr.map((t) => t.rate ?? null), itemStyle: { color: '#E6A23C' }, label: { show: true, formatter: (p: any) => (p.value == null ? '' : `${p.value}%`) } }
    ]
  }, true);
};
const renderDim = () => {
  chartOf(dimRef.value)?.setOption({
    grid: { left: 8, right: 40, top: 10, bottom: 10, containLabel: true },
    tooltip: { trigger: 'axis', valueFormatter: (v: any) => fmtAmount(v) + ' 元' },
    xAxis: { type: 'value', axisLabel: { formatter: (v: number) => (v >= 10000 ? `${(v / 10000).toFixed(0)}万` : v) } },
    yAxis: { type: 'category', data: drill.value.map((d) => d.dimName), inverse: true, axisLabel: { width: 90, overflow: 'truncate' } },
    series: [{ type: 'bar', data: drill.value.map((d, i) => ({ value: d.signAmount, itemStyle: { color: d.color || PALETTE[i % PALETTE.length] } })), barMaxWidth: 18, label: { show: true, position: 'right', formatter: (p: any) => `${p.data?.value != null ? fmtAmount(p.data.value) : ''}` } }]
  }, true);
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
    proxy?.download(PROJECT_STAT_EXPORT_URL, p, `项目统计_${query.period}_${new Date().getTime()}.xlsx`);
  } finally {
    setTimeout(() => (exporting.value = false), 800);
  }
};
const goProject = (row: TsProjectStatRowVo) => router.push({ path: '/eco-admin/crm/project', query: { projectId: String(row.projectId) } });

const onResize = () => [statusRef.value, trendRef.value, dimRef.value].forEach((el) => el && echarts.getInstanceByDom(el)?.resize());
onMounted(() => {
  loadAll();
  window.addEventListener('resize', onResize);
});
onBeforeUnmount(() => window.removeEventListener('resize', onResize));
</script>

<style lang="scss" scoped>
.chart {
  height: 240px;
}
.dim-table :deep(tbody tr) {
  cursor: pointer;
}
.dim-table :deep(tr.is-picked > td) {
  background: #ecf5ff;
}
</style>
