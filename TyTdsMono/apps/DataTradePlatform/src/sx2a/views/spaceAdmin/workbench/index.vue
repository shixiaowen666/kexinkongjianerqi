<!--
  标题：      spaceAdmin/workbench/index.vue
  功能：      P01 行业空间端工作台：页头（空间 / 周期 / 跨端入口）+ 指标卡 + 待办事项 + 平台系统入口 + 核心指标进度与交易趋势
  说明：      数据来源 GET /trustspace/workbench/space（X-Space-Id 自动附加）；切换空间走 store/modules/space；
              指标卡点击按 route 跳转并由目标菜单权限二次判定；待办「去办理」按 perms 判可用。
              版式按墨刀 space/001_P01-工作台.png：ts-page / ts-stat-grid / ts-card / ts-quick-grid / 进度条核心指标；
              保留 .page-head__title / .stat-card / canvas 选择器（e2e_workbench.py）。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-11
  修改记录：   2026-12-13 v3.0 架构师 阶段 C：按墨刀 001 重做版式（积木化，跨端入口上移页头，新增系统入口与核心指标进度）
               - 2026-12-14：R10 UA-66：抽屉加 ts-drawer--fit（body 随内容，不再上半满下半空）
               2026-12-14 v3.1 架构师 R8-C3 UA-04：待办列表限高内滚、入口奇数末块通栏
               2026-12-14 v3.2 架构师 R9 UA-05：核心指标 label 单位去重；左栏补小标题与右图对齐
-->
<template>
  <div class="ts-page list-page">
    <!-- 页头 -->
    <div class="ts-page-head page-head">
      <div>
        <div class="ts-page-head__title page-head__title">
          <span class="dotc" :style="{ background: data?.themeColor || industryOf(data?.industryCode)?.color }" />
          {{ data?.spaceName || '工作台' }}
          <span v-if="data" class="text-xs text-gray-400 font-normal ml-2">{{ data.spaceCode }}</span>
          <span v-if="data" :class="pillClass(data.spaceStatus)" class="ml-2">{{ dictLabel(ts_space_status, data.spaceStatus) }}</span>
        </div>
        <div class="ts-page-head__desc page-head__desc">
          欢迎回来，{{ userStore.nickname }}。今日有 <b>{{ data?.todoTotal || 0 }}</b> 项待办；统计周期 {{ data?.periodStart }} ~ {{ data?.periodEnd }}，订单与交易额取自一期，其余为本空间二期数据。
        </div>
      </div>
      <div class="ts-page-head__extra flex items-center gap-2">
        <el-select v-if="spaceStore.mySpaces.length > 1" v-model="spaceStore.currentSpaceId" placeholder="切换空间" style="width: 180px" @change="load">
          <el-option v-for="s in spaceStore.mySpaces" :key="s.spaceId" :label="s.spaceName" :value="String(s.spaceId)" />
        </el-select>
        <el-radio-group v-model="period" v-hasPermi="['ts:workbench:period']" @change="onPeriodChange">
          <el-radio-button value="TODAY">今日</el-radio-button>
          <el-radio-button value="7D">近 7 天</el-radio-button>
          <el-radio-button value="30D">近 30 天</el-radio-button>
          <el-radio-button value="CUSTOM">自定义</el-radio-button>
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
          @change="load"
        />
        <template v-if="otherEnds.length">
          <el-button v-for="e in otherEnds" :key="e.code" v-hasPermi="['ts:workbench:crossEnd']" type="primary" @click="router.push(e.workbenchPath)">进入{{ e.title }} →</el-button>
        </template>
        <el-button icon="Refresh" circle :loading="loading" @click="load" />
      </div>
    </div>

    <!-- 指标卡 -->
    <div v-loading="loading && !data" class="ts-stat-grid mb-4" style="--ts-stat-cols: 4">
      <div v-for="m in data?.metrics || []" :key="m.key" class="stat-card ts-stat-card" :class="{ 'stat-card--clickable': canJump(m) }" @click="jump(m)">
        <div class="stat-card__label">{{ m.label }}</div>
        <div class="stat-card__value">{{ fmtValue(m) }}<small v-if="unitSuffix(m)" class="wb-unit">{{ unitSuffix(m) }}</small></div>
        <div class="stat-card__hint">
          <template v-if="m.ratio !== null && m.ratio !== undefined">
            <span :class="ratioClass(m.ratio)">{{ ratioText(m.ratio) }}</span> 较上期
          </template>
          <template v-else-if="m.prevValue !== null && m.prevValue !== undefined">上期 0</template>
          <template v-else>{{ canJump(m) ? '点击进入' : '实时统计' }}</template>
        </div>
      </div>
    </div>

    <el-row :gutter="16">
      <!-- 待办事项 -->
      <el-col :xs="24" :lg="11" class="mb-4">
        <div v-hasPermi="['ts:workbench:todo']" class="ts-card table-card h-full">
          <div class="ts-card__title">
            待办事项
            <el-badge v-if="data?.todoTotal" :value="data.todoTotal" :max="99" class="ml-2" />
            <span class="flex-1" />
            <el-button v-if="(data?.todoTotal || 0) > (data?.todos.length || 0)" link type="primary" @click="moreTodo = true">查看更多</el-button>
          </div>
          <div v-if="!data?.todos.length" class="empty-tip">暂无待办</div>
          <!-- R8-C3 UA-04：待办列表限高内滚，避免把右侧入口卡撑出大块空白 -->
          <div v-else class="wb-todo-list">
            <div v-for="t in data?.todos" :key="t.todoId" class="wb-todo" :class="{ 'is-link': canEnter(t) }" @click="enterTodo(t)">
              <span class="wb-todo__dot" :class="`is-${(t.priority || 'MEDIUM').toLowerCase()}`" />
              <span class="ts-tag ts-tag--grey">{{ todoTypeLabel(t.todoType) }}</span>
              <span class="wb-todo__title">{{ t.title }}</span>
              <span class="wb-todo__time">{{ fmtTime(t.createTime) }}</span>
            </div>
          </div>
        </div>
      </el-col>
      <!-- 平台系统入口 -->
      <el-col :xs="24" :lg="13" class="mb-4">
        <div class="ts-card h-full">
          <div class="ts-card__title">平台系统入口</div>
          <div class="ts-quick-grid wb-entries" style="--ts-quick-cols: 2">
            <div v-for="q in entries" :key="q.path" class="ts-quick-card" @click="router.push(q.path)">
              <span class="ts-quick-card__icon" :style="{ color: q.color, background: q.bg }"><el-icon><component :is="q.icon" /></el-icon></span>
              <div>
                <div class="ts-quick-card__title">{{ q.title }}</div>
                <div class="ts-quick-card__desc">{{ q.desc }}</div>
              </div>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 核心指标 + 趋势 -->
    <div class="ts-card table-card">
      <div class="ts-card__title">
        本期核心指标
        <span class="flex-1" />
        <span class="ts-card__sub">数据来源：一期交易域 + 二期新域</span>
      </div>
      <el-row :gutter="24">
        <el-col :xs="24" :lg="10">
          <!-- R9 UA-05：左侧补同高小标题，与右侧图表标题顶对齐 -->
          <div class="ts-block-title">指标完成度<small>相对本期目标 / 上期</small></div>
          <div v-for="(m, i) in barMetrics" :key="m.key" class="wb-bar">
            <div class="wb-bar__head"><span>{{ /[（(]/.test(m.label) || !unitSuffix(m) ? m.label : `${m.label}（${unitSuffix(m)}）` }}</span><b>{{ fmtValue(m) }}</b></div>
            <el-progress :percentage="barPercent(m)" :show-text="false" :stroke-width="8" :color="BAR_COLORS[i % BAR_COLORS.length]" />
          </div>
        </el-col>
        <el-col :xs="24" :lg="14">
          <div class="ts-block-title">交易趋势<small>按天聚合：订单数（柱）/ 交易额（线）</small></div>
          <div ref="chartRef" style="height: 240px" />
        </el-col>
      </el-row>
    </div>

    <!-- 更多待办 -->
    <el-drawer v-model="moreTodo" title="全部待办" size="520px" class="ts-drawer ts-drawer--fit">
      <todo-list end-type="SPACE" :space-id="spaceStore.currentSpaceId" />
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import * as echarts from 'echarts';
import { Connection, DataAnalysis, Document, Monitor, Share } from '@element-plus/icons-vue';
import { getSpaceWorkbench } from '@sx2a/api/trustspace/workbench';
import type { MetricVo, SpaceWorkbenchVo, TsTodoVo, WorkbenchPeriod } from '@sx2a/api/trustspace/workbench/types';
import { industryOf, pillClass, todoTypeLabel } from '@sx2a/enums/trustspace';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';
import { ADMIN_ENDS, accessibleAdminEnds } from '@sx2a/utils/trustspace/adminEnd';
import TodoList from '@sx2a/components/TodoList.vue';
import { checkPermi } from '@sx2a/utils/permission';
import { useUserStore } from '@/store/modules/user';
import { fmtAmount, fmtTime, ratioClass, ratioText } from '@sx2a/utils/trustspace/format';

defineOptions({ name: 'SpaceWorkbench' });

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_space_status } = toRefs<any>(sx2aUseDict('ts_space_status'));
const dictLabel = (dict: any[], v?: string) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';

const router = useRouter();
const spaceStore = useSpaceStore();
const userStore = useUserStore();

const loading = ref(false);
const data = ref<SpaceWorkbenchVo>();
const period = ref<WorkbenchPeriod>('7D');
const range = ref<[string, string] | null>(null);
const moreTodo = ref(false);
const chartRef = ref<HTMLDivElement>();
let chart: echarts.ECharts | null = null;

const unitSuffix = (m: MetricVo) => (m.unit === 'AMOUNT' ? '元' : m.unit === 'PERCENT' ? '' : '');
const BAR_COLORS = ['var(--el-color-primary)', 'var(--el-color-success)', 'var(--el-color-warning)', '#722ed1'];
const barMetrics = computed(() => (data.value?.metrics || []).slice(0, 4));
const barPercent = (m: MetricVo) => {
  if (m.unit === 'PERCENT') return Math.min(100, Math.max(0, Number(m.value) || 0));
  const max = Math.max(1, ...barMetrics.value.filter((x) => x.unit === m.unit).map((x) => Number(x.value) || 0));
  return Math.round(((Number(m.value) || 0) / max) * 100);
};
/** 平台系统入口（墨刀 001 右侧四宫格，按菜单权限由路由守卫二次判定） */
const entries = [
  { title: '行业空间管理', desc: '子空间总览 / 创建申请 / 门户配置', path: '/sx2/industry-space/space/overview', icon: Monitor, color: 'var(--el-color-primary)', bg: 'var(--el-color-primary-light-9)' },
  { title: '运营资源库', desc: '资源 / 产品 / 解决方案目录', path: '/sx2/industry-space/reslib/resource', icon: Document, color: 'var(--el-color-success)', bg: 'var(--el-color-success-light-9)' },
  { title: '生态管理', desc: '入驻审核 / 伙伴 / 协同', path: '/sx2/industry-space/eco/entry', icon: Connection, color: 'var(--el-color-warning)', bg: 'var(--el-color-warning-light-9)' },
  { title: '经营分析', desc: '指挥舱 / 专题分析 / 规模增长', path: '/sx2/industry-space/analysis/cockpit', icon: DataAnalysis, color: '#722ed1', bg: '#f3eefc' },
  { title: '报告中心', desc: '日报 / 周报 / 月报', path: '/sx2/industry-space/analysis/report', icon: Share, color: 'var(--el-color-primary)', bg: 'var(--el-color-primary-light-9)' }
];
const otherEnds = computed(() => accessibleAdminEnds(userStore.permissions).filter((e) => e.code !== 'SPACE' && ADMIN_ENDS.includes(e)));

const load = async () => {
  if (!spaceStore.currentSpaceId) return;
  if (period.value === 'CUSTOM' && !range.value) return;
  loading.value = true;
  try {
    const res = await getSpaceWorkbench({
      period: period.value,
      start: period.value === 'CUSTOM' ? range.value?.[0] : undefined,
      end: period.value === 'CUSTOM' ? range.value?.[1] : undefined
    });
    data.value = res.data;
    await nextTick();
    renderChart();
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

const fmtValue = (m: MetricVo) => {
  if (m.unit === 'AMOUNT') return fmtAmount(m.value);
  if (m.unit === 'PERCENT') return `${m.value}%`;
  return String(m.value ?? 0);
};

const canJump = (m: MetricVo) => !!m.route && (!m.perms || checkPermi([m.perms]));
const jump = (m: MetricVo) => {
  if (canJump(m)) router.push(m.route as string);
};

const canEnter = (t: TsTodoVo) => !!t.routePath && (!t.perms || checkPermi([t.perms]));
const enterTodo = (t: TsTodoVo) => {
  if (canEnter(t)) router.push(t.routePath as string);
};

const renderChart = () => {
  if (!chartRef.value) return;
  if (!chart) chart = echarts.init(chartRef.value);
  const trend = data.value?.trend || [];
  const color = data.value?.themeColor || '#177FFF';
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 44, right: 52, top: 28, bottom: 28 },
    legend: { data: ['订单数', '交易额'], top: 0 },
    xAxis: { type: 'category', data: trend.map((p) => p.date.slice(5)), axisLine: { lineStyle: { color: '#e8e8e8' } }, axisLabel: { color: '#8c8c8c' } },
    yAxis: [
      { type: 'value', name: '订单数', minInterval: 1, splitLine: { lineStyle: { color: '#f0f0f0' } } },
      { type: 'value', name: '交易额(元)', splitLine: { show: false } }
    ],
    series: [
      { name: '订单数', type: 'bar', data: trend.map((p) => p.count), itemStyle: { color: color + '99', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 28 },
      { name: '交易额', type: 'line', yAxisIndex: 1, smooth: true, data: trend.map((p) => p.amount), itemStyle: { color }, areaStyle: { color: color + '14' } }
    ]
  });
};

const onResize = () => chart?.resize();

onMounted(async () => {
  await spaceStore.loadMySpaces();
  await load();
  window.addEventListener('resize', onResize);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
  chart?.dispose();
  chart = null;
});
</script>

<style lang="scss" scoped>
// 页面专属：待办行与核心指标进度（无同义积木，TODO(UI) 若第三处复用则上收 admin-page.scss）
.dotc { display: inline-block; width: 12px; height: 12px; border-radius: 50%; margin-right: 8px; vertical-align: -1px; }
.wb-unit { font-size: 13px; font-weight: 400; color: var(--el-text-color-secondary); margin-left: 4px; }
// R8-C3 UA-04：待办限高（约 7 行）内滚；入口为奇数个时末块通栏，避免 3+2 末行空缺
.wb-todo-list { max-height: 336px; overflow-y: auto; margin-right: -4px; padding-right: 4px; }
.wb-entries :deep(.ts-quick-card:nth-child(odd):last-child) { grid-column: 1 / -1; }
.wb-todo {
  display: flex; align-items: center; gap: 10px; padding: 11px 0; border-bottom: 1px solid var(--el-border-color-lighter);
  &:last-child { border-bottom: 0; }
  &.is-link { cursor: pointer; &:hover .wb-todo__title { color: var(--el-color-primary); } }
  &__dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; background: var(--el-color-info-light-3);
    &.is-high { background: var(--el-color-danger); } &.is-medium { background: var(--el-color-warning); } }
  &__title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; color: var(--el-text-color-primary); }
  &__time { font-size: 12px; color: var(--el-text-color-placeholder); flex-shrink: 0; }
}
.wb-bar { margin-bottom: 14px;
  &__head { display: flex; justify-content: space-between; font-size: 13px; color: var(--el-text-color-regular); margin-bottom: 6px; b { font-weight: 600; color: var(--el-text-color-primary); } }
}
</style>
