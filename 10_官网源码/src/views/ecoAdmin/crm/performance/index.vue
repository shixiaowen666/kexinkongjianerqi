<!--
  标题：      ecoAdmin/crm/performance/index.vue
  功能：      P12 业绩分析（生态管理端 · 商机管理，菜单 3303）
  说明：      团队业绩 / 渠道分析两个 Tab；周期切换（本月 / 本季 / 本年 / 近 30 天 / 近 90 天 / 自定义）；排行表（签约额倒序，支持前端排序）；
              横向对比条形图（ECharts）；W6 ts_stat_target 有 metric=sign_amount 目标时显示目标达成（团队按均摊，口径页面标注）。
              数据范围按角色收敛：管理员全部（可按部门筛选）/ 部门负责人本部门 / 其他本人（接口 /trustspace/perf/team|channel）。
  当前版本：   2.0
  创建信息：   AI研发(W7) 2026-12-12
-->
<template>
  <div class="list-page p-4 perf-page">
    <div class="page-head">
      <div>
        <div class="page-head__title">业绩分析</div>
        <div class="page-head__desc">统计各团队、各线索渠道的线索数 / 商机数 / 赢单数、转化率、签约额与平均成交周期；口径与工作台一致，数据范围按角色收敛（管理员全部 / 部门负责人本部门 / 业务员本人）。</div>
      </div>
      <el-button v-hasPermi="['ts:performance:export']" icon="Download" @click="exportCsv">导出 Excel</el-button>
    </div>

    <el-card shadow="never" class="query-card mb-4">
      <el-form inline label-width="70px" @submit.prevent="load">
        <el-form-item label="统计周期">
          <el-radio-group v-model="query.period" @change="onPeriodChange">
            <el-radio-button value="THIS_MONTH">本月</el-radio-button>
            <el-radio-button value="THIS_QUARTER">本季</el-radio-button>
            <el-radio-button value="YEAR">本年</el-radio-button>
            <el-radio-button value="30D">近 30 天</el-radio-button>
            <el-radio-button value="90D">近 90 天</el-radio-button>
            <el-radio-button value="CUSTOM">自定义</el-radio-button>
          </el-radio-group>
          <el-date-picker v-if="query.period === 'CUSTOM'" v-model="range" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" class="ml-2" style="width: 240px" @change="load" />
        </el-form-item>
        <el-form-item v-if="isAdmin" label="部门">
          <el-select v-model="query.deptId" clearable placeholder="全部部门" style="width: 160px" @change="load">
            <el-option v-for="d in deptOptions" :key="d.deptId" :label="d.deptName" :value="d.deptId" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" icon="Refresh" :loading="loading" @click="load">刷新</el-button></el-form-item>
      </el-form>
    </el-card>

    <!-- 汇总卡 -->
    <el-row :gutter="16" class="mb-4">
      <el-col :span="6"><div class="stat-card"><div class="stat-card__label">签约额（元）</div><div class="stat-card__value" style="font-size: 22px">{{ fmtAmount(sum.signAmount) }}</div><div class="stat-card__hint">环比 <span :class="ratioClass(sum.ratio)">{{ ratioText(sum.ratio) }}</span>（上期 {{ fmtAmount(sum.prevSignAmount) }}）</div></div></el-col>
      <el-col :span="6"><div class="stat-card"><div class="stat-card__label">线索 → 商机 → 赢单</div><div class="stat-card__value">{{ sum.clueCount }}<span class="stat-card__unit">/ {{ sum.oppCount }} / {{ sum.wonCount }}</span></div><div class="stat-card__hint">转化率 {{ pct(sum.convertRate) }} · 赢单率 {{ pct(sum.winRate) }}</div></div></el-col>
      <el-col :span="6"><div class="stat-card"><div class="stat-card__label">商机金额（元）</div><div class="stat-card__value" style="font-size: 22px">{{ fmtAmount(sum.oppAmount) }}</div><div class="stat-card__hint">期内新建商机 expected_amount 合计</div></div></el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-card__label">目标达成</div>
          <template v-if="target">
            <div class="stat-card__value">{{ pct(attain) }}</div>
            <div class="stat-card__hint">目标 {{ fmtAmount(target) }} 元（W6 经营目标 sign_amount）</div>
          </template>
          <template v-else>
            <div class="stat-card__value" style="font-size: 18px; color: #8c8c8c">未设目标</div>
            <div class="stat-card__hint">在「经营分析 › 增长分析」配置 sign_amount 目标后显示</div>
          </template>
        </div>
      </el-col>
    </el-row>

    <el-card shadow="never" class="table-card">
      <el-tabs v-model="tab" @tab-change="load">
        <el-tab-pane label="团队业绩" name="team" />
        <el-tab-pane label="渠道分析" name="channel" />
      </el-tabs>
      <el-row :gutter="16">
        <el-col :span="16">
          <el-table v-loading="loading" :data="rows" border :default-sort="{ prop: 'signAmount', order: 'descending' }" class="perf-table">
            <el-table-column label="#" width="48" align="center"><template #default="{ row }"><span class="rank" :class="{ top: (row.rank || 9) <= 3 }">{{ row.rank }}</span></template></el-table-column>
            <el-table-column :label="tab === 'team' ? '团队' : '线索来源渠道'" min-width="150">
              <template #default="{ row }"><span class="flex items-center gap-2"><span class="dotc" :style="{ background: colorOf(row) }" /><b>{{ row.dimName }}</b></span></template>
            </el-table-column>
            <el-table-column v-if="tab === 'team'" prop="memberCount" label="人数" width="70" align="right" sortable />
            <el-table-column prop="clueCount" label="线索数" width="80" align="right" sortable />
            <el-table-column prop="oppCount" label="商机数" width="80" align="right" sortable />
            <el-table-column prop="wonCount" label="赢单数" width="80" align="right" sortable />
            <el-table-column label="线索→商机" width="120"><template #default="{ row }"><el-progress :percentage="Math.min(100, Number(row.convertRate || 0))" :stroke-width="6" :format="() => pct(row.convertRate)" /></template></el-table-column>
            <el-table-column label="赢单率" width="110"><template #default="{ row }"><el-progress :percentage="Math.min(100, Number(row.winRate || 0))" :stroke-width="6" color="#67c23a" :format="() => pct(row.winRate)" /></template></el-table-column>
            <el-table-column prop="signAmount" label="签约额（元）" width="130" align="right" sortable><template #default="{ row }"><b>{{ fmtAmount(row.signAmount) }}</b></template></el-table-column>
            <el-table-column label="环比" width="90" align="right"><template #default="{ row }"><span :class="ratioClass(row.ratio)">{{ ratioText(row.ratio) }}</span></template></el-table-column>
            <el-table-column v-if="tab === 'team'" prop="perCapita" label="人均（元）" width="110" align="right" sortable><template #default="{ row }">{{ fmtAmount(row.perCapita) }}</template></el-table-column>
            <el-table-column prop="avgCycleDays" label="平均周期（天）" width="120" align="right" sortable><template #default="{ row }">{{ row.avgCycleDays ?? '—' }}</template></el-table-column>
            <el-table-column v-if="tab === 'team' && target" label="目标达成" width="120"><template #default="{ row }"><el-progress :percentage="Math.min(100, Number(row.attainRate || 0))" :stroke-width="6" :color="Number(row.attainRate || 0) >= 100 ? '#67c23a' : '#e6a23c'" :format="() => pct(row.attainRate)" /></template></el-table-column>
            <el-table-column label="评级" width="70" align="center"><template #default="{ row }"><el-tag size="small" :type="gradeType(row)">{{ grade(row) }}</el-tag></template></el-table-column>
            <template #empty><div class="empty-tip">期内暂无业绩数据</div></template>
          </el-table>
          <div v-if="tab === 'team' && target" class="text-xs mt-2" style="color: #8c8c8c">目标达成口径：W6 经营目标为空间级总目标，按团队数均摊（{{ fmtAmount(rows[0]?.targetAmount) }} 元 / 团队）；团队级目标待甲方确认后再细化。</div>
        </el-col>
        <el-col :span="8">
          <el-card shadow="never" class="mb-3"><template #header><b>{{ tab === 'team' ? '团队签约额对比' : '渠道签约额对比' }}</b></template><div ref="amtRef" class="chart" /></el-card>
          <el-card shadow="never"><template #header><b>{{ tab === 'team' ? '团队转化率对比（线索→商机 / 赢单率）' : '渠道转化率对比（线索→商机 / 赢单率）' }}</b></template><div ref="rateRef" class="chart" /></el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup lang="ts" name="CrmPerformance">
import * as echarts from 'echarts';
import { getPerfChannel, getPerfTeam, PERF_EXPORT_URL } from '@/api/trustspace/insight';
import type { PerfPeriod, TsPerfQuery, TsPerfRowVo } from '@/api/trustspace/insight/types';
import { fmtAmount, ratioClass, ratioText } from '@/utils/trustspace/format';
import { useUserStore } from '@/store/modules/user';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const userStore = useUserStore();
const isAdmin = computed(() => userStore.roles.some((r) => ['superadmin', 'ts_admin', 'ts_operator'].includes(r)));
const PALETTE = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#722ed1', '#13c2c2', '#fa8c16', '#2f54eb', '#eb2f96', '#909399'];

const tab = ref<'team' | 'channel'>('team');
const loading = ref(false);
const query = reactive<{ period: PerfPeriod; deptId?: number | string }>({ period: 'THIS_MONTH', deptId: undefined });
const range = ref<[string, string] | null>(null);
const rows = ref<TsPerfRowVo[]>([]);
const deptOptions = ref<{ deptId: number | string; deptName: string }[]>([]);

const params = (): TsPerfQuery => ({
  period: query.period,
  start: query.period === 'CUSTOM' ? range.value?.[0] : undefined,
  end: query.period === 'CUSTOM' ? range.value?.[1] : undefined,
  deptId: query.deptId || undefined,
  limit: 50
});
const onPeriodChange = () => {
  if (query.period !== 'CUSTOM') {
    range.value = null;
    load();
  }
};

const sum = computed(() => {
  const s = { clueCount: 0, oppCount: 0, wonCount: 0, lostCount: 0, oppAmount: 0, signAmount: 0, prevSignAmount: 0, ratio: null as number | null, convertRate: null as number | null, winRate: null as number | null };
  rows.value.forEach((r) => {
    s.clueCount += r.clueCount;
    s.oppCount += r.oppCount;
    s.wonCount += r.wonCount;
    s.lostCount += r.lostCount;
    s.oppAmount += Number(r.oppAmount || 0);
    s.signAmount += Number(r.signAmount || 0);
    s.prevSignAmount += Number(r.prevSignAmount || 0);
  });
  s.ratio = s.prevSignAmount ? Math.round(((s.signAmount - s.prevSignAmount) * 1000) / s.prevSignAmount) / 10 : null;
  s.convertRate = s.clueCount ? Math.round((s.oppCount * 1000) / s.clueCount) / 10 : null;
  s.winRate = s.wonCount + s.lostCount ? Math.round((s.wonCount * 1000) / (s.wonCount + s.lostCount)) / 10 : null;
  return s;
});
/** 空间级目标 = 行目标 × 行数（后端按团队均摊） */
const target = computed(() => (tab.value === 'team' && rows.value.length && rows.value[0].targetAmount ? Number(rows.value[0].targetAmount) * rows.value.length : null));
const attain = computed(() => (target.value ? Math.round((sum.value.signAmount * 1000) / target.value) / 10 : null));

const pct = (v?: number | null) => (v === null || v === undefined ? '—' : `${Number(v).toFixed(1)}%`);
const colorOf = (row: TsPerfRowVo) => row.color || PALETTE[((row.rank || 1) - 1) % PALETTE.length];
const grade = (r: TsPerfRowVo) => {
  const max = rows.value[0]?.signAmount || 0;
  if (!max || !r.signAmount) return r.oppCount > 0 ? 'C' : 'D';
  const s = Number(r.signAmount) / Number(max);
  return s >= 0.8 ? 'S' : s >= 0.4 ? 'A' : s >= 0.15 ? 'B' : 'C';
};
const gradeType = (r: TsPerfRowVo) => ({ S: 'danger', A: 'warning', B: 'primary', C: 'info', D: 'info' })[grade(r)] as any;

const amtRef = ref<HTMLDivElement>();
const rateRef = ref<HTMLDivElement>();
const chartOf = (el?: HTMLDivElement) => (el ? echarts.getInstanceByDom(el) || echarts.init(el) : null);
const renderCharts = () => {
  const names = rows.value.map((r) => r.dimName);
  const a = chartOf(amtRef.value);
  a?.setOption({
    grid: { left: 8, right: 40, top: 10, bottom: 10, containLabel: true },
    tooltip: { trigger: 'axis', valueFormatter: (v: any) => fmtAmount(v) + ' 元' },
    xAxis: { type: 'value', axisLabel: { formatter: (v: number) => (v >= 10000 ? `${(v / 10000).toFixed(0)}万` : v) } },
    yAxis: { type: 'category', data: names, inverse: true, axisLabel: { width: 90, overflow: 'truncate' } },
    series: [{ type: 'bar', data: rows.value.map((r, i) => ({ value: r.signAmount, itemStyle: { color: colorOf(r) || PALETTE[i % PALETTE.length] } })), barMaxWidth: 18, label: { show: true, position: 'right', formatter: (p: any) => fmtAmount(p.value) } }]
  }, true);
  const c = chartOf(rateRef.value);
  c?.setOption({
    grid: { left: 8, right: 30, top: 30, bottom: 10, containLabel: true },
    legend: { top: 0, data: ['线索→商机', '赢单率'] },
    tooltip: { trigger: 'axis', valueFormatter: (v: any) => (v == null ? '—' : `${v}%`) },
    xAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } },
    yAxis: { type: 'category', data: names, inverse: true, axisLabel: { width: 90, overflow: 'truncate' } },
    series: [
      { name: '线索→商机', type: 'bar', data: rows.value.map((r) => r.convertRate ?? 0), barMaxWidth: 12, itemStyle: { color: '#409EFF' } },
      { name: '赢单率', type: 'bar', data: rows.value.map((r) => r.winRate ?? 0), barMaxWidth: 12, itemStyle: { color: '#67C23A' } }
    ]
  }, true);
};

const load = async () => {
  if (query.period === 'CUSTOM' && !range.value) return;
  loading.value = true;
  try {
    const res = tab.value === 'team' ? await getPerfTeam(params()) : await getPerfChannel(params());
    rows.value = res.data || [];
    if (tab.value === 'team' && !query.deptId) {
      deptOptions.value = rows.value.filter((r) => r.dimValue && /^\d+$/.test(r.dimValue)).map((r) => ({ deptId: r.dimValue!, deptName: r.dimName! }));
    }
    await nextTick();
    renderCharts();
  } finally {
    loading.value = false;
  }
};

/** 导出当前 Tab（后端 Excel，含 5000 行守卫；中文表头 @ExcelProperty） */
const exportCsv = () => {
  const p: Record<string, any> = { ...params(), tab: tab.value };
  delete p.limit;
  proxy?.download(PERF_EXPORT_URL, p, `业绩分析-${tab.value === 'team' ? '团队' : '渠道'}-${query.period}_${new Date().getTime()}.xlsx`);
};

const onResize = () => [amtRef.value, rateRef.value].forEach((el) => el && echarts.getInstanceByDom(el)?.resize());
onMounted(() => {
  load();
  window.addEventListener('resize', onResize);
});
onBeforeUnmount(() => window.removeEventListener('resize', onResize));
</script>

<style lang="scss" scoped>
.chart {
  height: 240px;
}
.rank {
  display: inline-block;
  min-width: 20px;
  height: 20px;
  line-height: 20px;
  border-radius: 10px;
  font-size: 12px;
  color: #8c8c8c;
  &.top {
    background: #409eff;
    color: #fff;
  }
}
</style>
