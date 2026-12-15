<!--
  标题：      ecoAdmin/crm/performance/index.vue
  功能：      P12 业绩分析（生态管理端 · 商机管理，菜单 3303）
  说明：      人员业绩 / 团队业绩 / 渠道分析 三页签；页头右侧周期切换（本月 / 本季 / 本年 / 近 30 天 / 近 90 天 / 自定义，参数名不变）+ 部门筛选（管理员）+ 导出；
              每页签：4 指标卡 → 图表区（左 月度趋势折线 · 右 签约额占比环形）→ 排名表（前三名徽标、转化率 / 目标达成 el-progress、目标 / 实际 / 差额、评级）。
              数据：团队 /trustspace/perf/team、渠道 /trustspace/perf/channel、人员 /trustspace/perf/board?dim=OWNER（需 ts:crmDashboard:query，无权限时隐藏页签）；
              趋势折线取 board.trend（同周期 / 同范围），无权限时左图退化为签约额条形。W6 ts_stat_target 有 sign_amount 目标时显示目标达成（团队按均摊，口径页面标注）。
              数据范围按角色收敛：管理员全部（可按部门筛选）/ 部门负责人本部门 / 其他本人。
              【阶段 2 UI 改版】按墨刀 _materials/ui/modao/eco/100_P12-业绩分析.png + 098（团队业绩页签）+ 099（渠道分析页签）。
              保留 .perf-page / .page-head / .page-head__title / .query-card / .table-card / .el-radio-button / .el-tabs__item / .perf-table（E2E e2e_w7_report.py 第 10 步依赖）。
  当前版本：   3.0
  创建信息：   AI研发(W7) 2026-12-12
  修改记录：
    - 2026-12-14：U-09 转化率 / 赢单率改同期口径（后端 TsPerfService），表头加口径 tooltip，abnormal 行置顶提示（架构师）
    - 2026-12-13：R7 UI 改版：ts-page 骨架、三页签、趋势 / 环形图、排名表徽标与目标列，配色全部读 CSS 变量（W7）
    - 2026-12-14：R8-C3 UA-34：签约额占比改 donutOption 模板（单系列圆心显示占比）；排名表去固定留白
-->
<template>
  <!-- R8-C3 UA-34：去 list-page（不再被 AppMain 内滚规则拉伸 table-card，2 行表后不留 300px 空白） -->
  <div class="ts-page perf-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">业绩分析</div>
        <div class="ts-page-head__desc page-head__desc">统计每位业务人员、每个团队、每个渠道的商机转化率、成交金额、平均周期等核心业绩指标，支撑绩效管理与策略调整；数据范围按角色收敛（管理员全部 / 部门负责人本部门 / 业务员本人）。</div>
      </div>
      <div class="ts-page-head__extra query-card head-filter">
        <el-radio-group v-model="query.period" @change="onPeriodChange">
          <el-radio-button value="THIS_MONTH">本月</el-radio-button>
          <el-radio-button value="THIS_QUARTER">本季</el-radio-button>
          <el-radio-button value="YEAR">本年</el-radio-button>
          <el-radio-button value="30D">近 30 天</el-radio-button>
          <el-radio-button value="90D">近 90 天</el-radio-button>
          <el-radio-button value="CUSTOM">自定义</el-radio-button>
        </el-radio-group>
        <el-date-picker v-if="query.period === 'CUSTOM'" v-model="range" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" style="width: 240px" @change="load" />
        <el-select v-if="isAdmin" v-model="query.deptId" clearable placeholder="全部部门" style="width: 140px" @change="load">
          <el-option v-for="d in deptOptions" :key="d.deptId" :label="d.deptName" :value="d.deptId" />
        </el-select>
        <el-button v-hasPermi="['ts:performance:export']" @click="exportCsv">导出 Excel</el-button>
      </div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="tab" @tab-change="load">
        <el-tab-pane v-if="canBoard" label="人员业绩" name="person" />
        <el-tab-pane label="团队业绩" name="team" />
        <el-tab-pane label="渠道分析" name="channel" />
      </el-tabs>

      <!-- 指标卡 -->
      <div v-loading="loading" class="ts-stat-grid">
        <div class="stat-card">
          <div class="stat-card__label">成交金额（元）</div>
          <div class="stat-card__value stat-card__value--text">{{ fmtAmount(sum.signAmount) }}</div>
          <div class="stat-card__hint">环比 <span :class="ratioClass(sum.ratio)">{{ ratioText(sum.ratio) }}</span>（上期 {{ fmtAmount(sum.prevSignAmount) }}）</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__label">线索 → 商机 → 赢单</div>
          <div class="stat-card__value">{{ sum.clueCount }}<span class="stat-card__unit">/ {{ sum.oppCount }} / {{ sum.wonCount }}</span></div>
          <div class="stat-card__hint">线索→商机 {{ pct(sum.convertRate) }} · 赢单率 {{ pct(sum.winRate) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__label">商机金额（元）</div>
          <div class="stat-card__value stat-card__value--text">{{ fmtAmount(sum.oppAmount) }}</div>
          <div class="stat-card__hint">期内新建商机 expected_amount 合计 · {{ TAB_LABEL[tab] }} {{ rows.length }} 个</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__label">目标达成</div>
          <template v-if="target">
            <div class="stat-card__value">{{ pct(attain) }}</div>
            <div class="stat-card__hint">目标 {{ fmtAmount(target) }} 元 · 差额 {{ fmtAmount(target - sum.signAmount) }} 元</div>
          </template>
          <template v-else>
            <div class="stat-card__value stat-card__value--muted">未设目标</div>
            <div class="stat-card__hint">在「经营分析 › 增长分析」配置 sign_amount 目标后显示</div>
          </template>
        </div>
      </div>

      <!-- 图表区：左趋势折线 / 右占比环形 -->
      <div class="chart-row">
        <div class="ts-card chart-card">
          <div class="ts-card__title">
            {{ trend.length ? '商机 / 赢单 / 签约额 月度趋势' : `${TAB_LABEL[tab]}签约额对比` }}
            <span class="ts-card__sub">{{ trend.length ? '同周期 · 同数据范围' : '按签约额倒序' }}</span>
          </div>
          <div ref="trendRef" class="chart" />
        </div>
        <div class="ts-card chart-card">
          <div class="ts-card__title">{{ TAB_LABEL[tab] }}签约额占比<span class="ts-card__sub">Top 8，其余归并「其他」</span></div>
          <div ref="shareRef" class="chart" />
        </div>
      </div>

      <!-- 排名表 -->
      <!-- U-09：口径说明 + 历史脏数据（赢单 > 商机）置顶提示 -->
      <div v-if="abnormalRows.length" class="ts-tip-bar ts-tip-bar--warning mb-3">
        <span>数据异常：{{ abnormalRows.map((r) => r.dimName).join('、') }} 的赢单数大于商机数（历史数据商机创建期与签约期不一致），比率已按同期口径收敛；请核对商机创建时间。</span>
      </div>
      <el-table v-loading="loading" :data="rows" class="ts-table perf-table" :default-sort="{ prop: 'signAmount', order: 'descending' }" :row-class-name="({ row }) => (row.abnormal ? 'is-abnormal' : '')">
        <el-table-column label="#" width="56" align="center">
          <template #default="{ row }"><span class="ts-tag rank-tag" :class="(row.rank || 9) <= 3 ? 'ts-tag--warning' : 'ts-tag--grey'">{{ row.rank }}</span></template>
        </el-table-column>
        <el-table-column :label="DIM_LABEL[tab]" min-width="160">
          <template #default="{ row }">
            <span class="dim-cell">
              <span v-if="tab === 'person'" class="ts-avatar ts-avatar--sm">{{ (row.dimName || '?')[0] }}</span>
              <span v-else class="dotc" :style="{ background: colorOf(row) }" />
              <b class="ts-cell-title">{{ row.dimName }}</b>
            </span>
          </template>
        </el-table-column>
        <el-table-column v-if="tab === 'person'" prop="deptName" label="所属团队" min-width="120" show-overflow-tooltip>
          <template #default="{ row }"><span v-if="row.deptName" class="ts-tag ts-tag--grey">{{ row.deptName }}</span><span v-else class="text-gray-400">—</span></template>
        </el-table-column>
        <el-table-column v-if="tab === 'team'" prop="memberCount" label="团队人数" width="90" align="right" sortable />
        <el-table-column prop="clueCount" label="线索数" width="80" align="right" sortable />
        <el-table-column prop="oppCount" label="商机数" width="80" align="right" sortable />
        <el-table-column prop="wonCount" label="赢单数" width="80" align="right" sortable />
        <el-table-column width="150">
          <template #header>线索→商机转化率<el-tooltip content="口径：本期新建线索中已转商机的条数 / 本期新建线索数（≤100%）" placement="top"><el-icon class="ml-1 text-gray-400"><QuestionFilled /></el-icon></el-tooltip></template>
          <template #default="{ row }"><div class="rate-cell"><el-progress :percentage="Math.min(100, Number(row.convertRate || 0))" :stroke-width="8" :show-text="false" /><span>{{ pct(row.convertRate) }}</span></div></template>
        </el-table-column>
        <el-table-column v-if="tab === 'channel'" label="商机→赢单" width="140">
          <template #default="{ row }"><div class="rate-cell"><el-progress :percentage="Math.min(100, Number(row.winRate || 0))" :stroke-width="8" :show-text="false" :color="successColor" /><span>{{ pct(row.winRate) }}</span></div></template>
        </el-table-column>
        <el-table-column prop="signAmount" label="成交金额（元）" width="140" align="right" sortable><template #default="{ row }"><b>{{ fmtAmount(row.signAmount) }}</b></template></el-table-column>
        <el-table-column label="环比上期" width="100" align="right"><template #default="{ row }"><span class="ts-tag" :class="ratioTag(row.ratio)">{{ ratioText(row.ratio) }}</span></template></el-table-column>
        <el-table-column v-if="tab === 'team'" prop="perCapita" label="人均产出（元）" width="130" align="right" sortable><template #default="{ row }">{{ fmtAmount(row.perCapita) }}</template></el-table-column>
        <el-table-column prop="avgCycleDays" label="平均周期（天）" width="120" align="right" sortable><template #default="{ row }">{{ row.avgCycleDays ?? '—' }}</template></el-table-column>
        <template v-if="tab === 'team' && target">
          <el-table-column label="目标（元）" width="120" align="right"><template #default="{ row }">{{ fmtAmount(row.targetAmount) }}</template></el-table-column>
          <el-table-column label="差额（元）" width="120" align="right">
            <template #default="{ row }"><span :class="Number(row.targetAmount || 0) - Number(row.signAmount || 0) > 0 ? 'text-danger' : 'text-success'">{{ fmtAmount(Number(row.targetAmount || 0) - Number(row.signAmount || 0)) }}</span></template>
          </el-table-column>
          <el-table-column label="完成率" width="140">
            <template #default="{ row }"><div class="rate-cell"><el-progress :percentage="Math.min(100, Number(row.attainRate || 0))" :stroke-width="8" :show-text="false" :color="Number(row.attainRate || 0) >= 100 ? successColor : warningColor" /><span>{{ pct(row.attainRate) }}</span></div></template>
          </el-table-column>
        </template>
        <el-table-column :label="tab === 'team' ? '团队评级' : '绩效评级'" width="90" align="center">
          <template #default="{ row }"><span class="ts-tag grade-tag" :class="gradeClass(row)">{{ grade(row) }}</span></template>
        </el-table-column>
        <template #empty><div class="ts-empty empty-tip">期内暂无业绩数据</div></template>
      </el-table>
      <div v-if="tab === 'team' && target" class="ts-table-foot">目标达成口径：W6 经营目标为空间级总目标，按团队数均摊（{{ fmtAmount(rows[0]?.targetAmount) }} 元 / 团队）；团队级目标待甲方确认后再细化。</div>
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      <span>设计说明：全部基于 ts_clue / ts_opportunity / ts_project 实时聚合查询（独立统计 SQL，不受线索 / 商机默认列表过滤影响）；绩效评级 = 本期签约额相对榜首比例（S ≥80% / A ≥40% / B ≥15% / C 其余 / D 无商机），不做独立绩效系统。</span>
    </div>
  </div>
</template>

<script setup lang="ts" name="CrmPerformance">
import * as echarts from 'echarts';
import { donutOption } from '@/views/spaceAdmin/analysis/cockpit/components/chartTheme';
import { getPerfBoard, getPerfChannel, getPerfTeam, PERF_EXPORT_URL } from '@/api/trustspace/insight';
import type { PerfPeriod, TsPerfBoardVo, TsPerfQuery, TsPerfRowVo } from '@/api/trustspace/insight/types';
import { fmtAmount, ratioClass, ratioText } from '@/utils/trustspace/format';
import { useUserStore } from '@/store/modules/user';

type Tab = 'person' | 'team' | 'channel';
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const userStore = useUserStore();
const isAdmin = computed(() => userStore.roles.some((r) => ['superadmin', 'ts_admin', 'ts_operator'].includes(r)));
/** 人员页签复用多维看板接口（dim=OWNER），需 ts:crmDashboard:query */
const canBoard = computed(() => !!proxy?.$auth?.hasPermi('ts:crmDashboard:query'));
/** 主题色从 CSS 变量读取（ECharts / el-progress 不认 var()），页面内不写死颜色 */
const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || undefined;
const successColor = cssVar('--el-color-success');
const warningColor = cssVar('--el-color-warning');
const palette = () => [cssVar('--el-color-primary'), cssVar('--el-color-success'), cssVar('--el-color-warning'), cssVar('--el-color-danger'), cssVar('--el-color-info'), cssVar('--el-color-primary-light-3'), cssVar('--el-color-success-light-3'), cssVar('--el-color-warning-light-3'), cssVar('--el-color-danger-light-3'), cssVar('--el-text-color-placeholder')];

const TAB_LABEL: Record<Tab, string> = { person: '人员', team: '团队', channel: '渠道' };
const DIM_LABEL: Record<Tab, string> = { person: '业务人员', team: '团队', channel: '线索来源渠道' };

const tab = ref<Tab>('team');
const loading = ref(false);
const query = reactive<{ period: PerfPeriod; deptId?: number | string }>({ period: 'THIS_MONTH', deptId: undefined });
const range = ref<[string, string] | null>(null);
const rows = ref<TsPerfRowVo[]>([]);
/** U-09：后端 abnormal 标记（赢单 > 商机）的行，置顶提示 */
const abnormalRows = computed(() => rows.value.filter((r) => r.abnormal));
const trend = ref<TsPerfBoardVo['trend']>([]);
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
const colorOf = (row: TsPerfRowVo) => row.color || palette()[((row.rank || 1) - 1) % 10];
const ratioTag = (r?: number | null) => (r === null || r === undefined || r === 0 ? 'ts-tag--grey' : r > 0 ? 'ts-tag--success' : 'ts-tag--danger');
const grade = (r: TsPerfRowVo) => {
  const max = rows.value[0]?.signAmount || 0;
  if (!max || !r.signAmount) return r.oppCount > 0 ? 'C' : 'D';
  const s = Number(r.signAmount) / Number(max);
  return s >= 0.8 ? 'S' : s >= 0.4 ? 'A' : s >= 0.15 ? 'B' : 'C';
};
const gradeClass = (r: TsPerfRowVo) => ({ S: 'ts-tag--danger', A: 'ts-tag--warning', B: '', C: 'ts-tag--grey', D: 'ts-tag--grey' })[grade(r)];

const trendRef = ref<HTMLDivElement>();
const shareRef = ref<HTMLDivElement>();
const chartOf = (el?: HTMLDivElement) => (el ? echarts.getInstanceByDom(el) || echarts.init(el) : null);
const renderCharts = () => {
  const colors = palette();
  const axis = { axisLine: { lineStyle: { color: cssVar('--el-border-color') } }, axisLabel: { color: cssVar('--el-text-color-secondary') } };
  const splitLine = { lineStyle: { color: cssVar('--el-border-color-lighter') } };
  // 左：月度趋势折线（board.trend）；无权限 / 无数据时退化为签约额条形
  const t = chartOf(trendRef.value);
  if (t) {
    if (trend.value.length) {
      t.setOption({
        color: [colors[0], colors[1], colors[2]],
        tooltip: { trigger: 'axis' },
        legend: { top: 0 },
        grid: { left: 48, right: 64, top: 36, bottom: 28 },
        xAxis: { type: 'category', data: trend.value.map((x) => x.label), ...axis },
        yAxis: [{ type: 'value', name: '数量', minInterval: 1, splitLine }, { type: 'value', name: '签约额(元)', splitLine: { show: false }, axisLabel: { formatter: (v: number) => (v >= 10000 ? `${(v / 10000).toFixed(0)}万` : v) } }],
        series: [
          { name: '商机数', type: 'line', smooth: true, data: trend.value.map((x) => x.oppCount) },
          { name: '赢单数', type: 'line', smooth: true, data: trend.value.map((x) => x.wonCount) },
          { name: '签约额', type: 'line', smooth: true, yAxisIndex: 1, data: trend.value.map((x) => x.signAmount), areaStyle: { opacity: 0.08 } }
        ]
      }, true);
    } else {
      t.setOption({
        grid: { left: 8, right: 56, top: 10, bottom: 10, containLabel: true },
        tooltip: { trigger: 'axis', valueFormatter: (v: any) => fmtAmount(v) + ' 元' },
        xAxis: { type: 'value', ...axis, splitLine, axisLabel: { ...axis.axisLabel, formatter: (v: number) => (v >= 10000 ? `${(v / 10000).toFixed(0)}万` : v) } },
        yAxis: { type: 'category', data: rows.value.map((r) => r.dimName), inverse: true, axisLabel: { width: 90, overflow: 'truncate', color: cssVar('--el-text-color-regular') } },
        series: [{ type: 'bar', data: rows.value.map((r) => ({ value: r.signAmount, itemStyle: { color: colorOf(r) } })), barMaxWidth: 18, label: { show: true, position: 'right', formatter: (p: any) => fmtAmount(p.value) } }]
      }, true);
    }
  }
  // 右：签约额占比环形（Top 8 + 其他）
  const s = chartOf(shareRef.value);
  if (s) {
    const sorted = [...rows.value].sort((a, b) => Number(b.signAmount || 0) - Number(a.signAmount || 0));
    const top = sorted.slice(0, 8).map((r) => ({ name: r.dimName, value: Number(r.signAmount || 0) }));
    const rest = sorted.slice(8).reduce((a, r) => a + Number(r.signAmount || 0), 0);
    if (rest > 0) top.push({ name: '其他', value: rest });
    // R8-C3 UA-34：统一环形图模板；单系列时圆心显示「名称 + 100%」而非整圆蓝环
    s.setOption(
      {
        ...donutOption(top, { color: colors, tooltipFormatter: (p: any) => `${p.name}<br/>签约额 ${fmtAmount(p.value)} 元（${p.percent}%）` }),
        textStyle: { color: cssVar('--el-text-color-regular') }
      },
      true
    );
  }
};

const load = async () => {
  if (query.period === 'CUSTOM' && !range.value) return;
  loading.value = true;
  try {
    const p = params();
    if (tab.value === 'person') {
      const res = await getPerfBoard({ ...p, dim: 'OWNER' });
      rows.value = res.data?.rows || [];
      trend.value = res.data?.trend || [];
    } else {
      const [res, board] = await Promise.all([tab.value === 'team' ? getPerfTeam(p) : getPerfChannel(p), canBoard.value ? getPerfBoard({ ...p, dim: 'STAGE', limit: 1 }).catch(() => null) : Promise.resolve(null)]);
      rows.value = res.data || [];
      trend.value = board?.data?.trend || [];
    }
    if (tab.value === 'team' && !query.deptId) {
      deptOptions.value = rows.value.filter((r) => r.dimValue && /^\d+$/.test(r.dimValue)).map((r) => ({ deptId: r.dimValue!, deptName: r.dimName! }));
    }
    await nextTick();
    renderCharts();
  } finally {
    loading.value = false;
  }
};

/** 导出当前页签（后端 Excel，含 5000 行守卫；中文表头 @ExcelProperty）；人员页签无独立导出接口，导出团队口径 */
const exportCsv = () => {
  const exportTab = tab.value === 'person' ? 'team' : tab.value;
  const p: Record<string, any> = { ...params(), tab: exportTab };
  delete p.limit;
  proxy?.download(PERF_EXPORT_URL, p, `业绩分析-${TAB_LABEL[exportTab]}-${query.period}_${new Date().getTime()}.xlsx`);
};

const onResize = () => [trendRef.value, shareRef.value].forEach((el) => el && echarts.getInstanceByDom(el)?.resize());
onMounted(() => {
  load();
  window.addEventListener('resize', onResize);
});
onBeforeUnmount(() => window.removeEventListener('resize', onResize));
</script>

<style lang="scss" scoped>
.head-filter {
  flex-wrap: wrap;
  justify-content: flex-end;
}
.ts-card--tabs > .ts-stat-grid {
  margin-bottom: 16px;
}
.stat-card__value--text {
  font-size: 22px;
}
.stat-card__value--muted {
  font-size: 18px;
  color: var(--el-text-color-secondary);
}
.chart-row {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 16px;
  margin-bottom: 16px;
  .chart-card + .chart-card {
    margin-top: 0;
  }
}
.chart {
  height: 240px;
}
.rank-tag {
  min-width: 22px;
  justify-content: center;
  font-weight: 600;
}
.grade-tag {
  min-width: 24px;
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
.text-danger {
  color: var(--el-color-danger);
}
.text-success {
  color: var(--el-color-success);
}
.ts-table-foot {
  margin-top: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
