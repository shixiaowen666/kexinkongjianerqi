<!--
  标题：      ecoAdmin/workbench/index.vue
  功能：      P01 生态管理端工作台：页头（数据范围 / 周期 / 跨端入口）+ 指标卡 + 待办事项 + 平台系统入口 + 核心指标进度与线索签约趋势
  说明：      数据来源 GET /trustspace/workbench/eco；数据范围（ALL/DEPT/SELF）由后端按角色收敛并回传 scope 用于页头标签；
              版式按墨刀 eco/053_P01-工作台.png：ts-page / ts-stat-grid / ts-card / ts-quick-grid / 进度条核心指标；
              保留 .page-head__title（含 scope 文案）/ .stat-card / canvas 选择器（e2e_workbench.py）。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-11
  修改记录：   2026-12-13 v3.0 架构师 阶段 C：按墨刀 053 重做版式（积木化，跨端入口上移页头，新增系统入口与核心指标进度）
               - 2026-12-14：R10 UA-66：抽屉加 ts-drawer--fit（body 随内容，不再上半满下半空）
               - 2026-12-14：R9 UA-05：核心指标 label 单位去重（unitLabel）；左栏补 ts-block-title 与右图标题对齐
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div>
        <div class="ts-page-head__title page-head__title">
          生态管理工作台
          <span class="ts-tag ts-tag--grey ml-2">{{ scopeLabel }}</span>
        </div>
        <div class="ts-page-head__desc page-head__desc">
          欢迎回来，{{ userStore.nickname }}。今日有 <b>{{ data?.todoTotal || 0 }}</b> 项待办；统计周期 {{ data?.periodStart }} ~ {{ data?.periodEnd }}，金额单位元，环比对照上一同长周期。
        </div>
      </div>
      <div class="ts-page-head__extra flex items-center gap-2">
        <el-radio-group v-model="period" @change="onPeriodChange">
          <el-radio-button value="30D">近 30 天</el-radio-button>
          <el-radio-button value="90D">近 90 天</el-radio-button>
          <el-radio-button value="YEAR">本年</el-radio-button>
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
          <el-button v-for="e in otherEnds" :key="e.code" v-hasPermi="['ts:ecoWorkbench:crossEnd']" type="primary" @click="router.push(e.workbenchPath)">进入{{ e.title }} →</el-button>
        </template>
        <el-button icon="Refresh" circle :loading="loading" @click="load" />
      </div>
    </div>

    <div v-loading="loading && !data" class="ts-stat-grid ts-stat-grid--auto mb-4" style="--ts-stat-min: 200px">
      <div v-for="m in data?.metrics || []" :key="m.key" class="stat-card ts-stat-card" :class="{ 'stat-card--clickable': canJump(m) }" @click="jump(m)">
        <div class="stat-card__label">{{ m.label }}</div>
        <div class="stat-card__value" :style="{ fontSize: m.unit === 'AMOUNT' ? '22px' : undefined }">{{ fmtValue(m) }}</div>
        <div class="stat-card__hint">
          <template v-if="m.ratio !== null && m.ratio !== undefined">
            <span :class="ratioClass(m.ratio)">{{ ratioText(m.ratio) }}</span> 较上期
          </template>
          <template v-else-if="m.prevValue !== null && m.prevValue !== undefined">上期 0</template>
          <template v-else>{{ canJump(m) ? '点击进入' : '当前快照' }}</template>
        </div>
      </div>
    </div>

    <el-row :gutter="16">
      <el-col :xs="24" :lg="11" class="mb-4">
        <div v-hasPermi="['ts:ecoWorkbench:todo']" class="ts-card table-card h-full">
          <div class="ts-card__title">
            待办事项
            <el-badge v-if="data?.todoTotal" :value="data.todoTotal" :max="99" class="ml-2" />
            <span class="flex-1" />
            <el-button v-if="(data?.todoTotal || 0) > (data?.todos.length || 0)" link type="primary" @click="moreTodo = true">查看更多</el-button>
          </div>
          <div v-if="!data?.todos.length" class="empty-tip">暂无待办</div>
          <div v-for="t in data?.todos" :key="t.todoId" class="wb-todo" :class="{ 'is-link': canEnter(t) }" @click="enterTodo(t)">
            <span class="wb-todo__dot" :class="`is-${(t.priority || 'MEDIUM').toLowerCase()}`" />
            <span class="ts-tag ts-tag--grey">{{ todoTypeLabel(t.todoType) }}</span>
            <span class="wb-todo__title">{{ t.title }}</span>
            <span class="wb-todo__time">{{ fmtTime(t.createTime) }}</span>
          </div>
        </div>
      </el-col>
      <el-col :xs="24" :lg="13" class="mb-4">
        <div class="ts-card h-full">
          <div class="ts-card__title">平台系统入口</div>
          <div class="ts-quick-grid" style="--ts-quick-cols: 2">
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

    <div class="ts-card table-card">
      <div class="ts-card__title">
        本期业务核心指标
        <span class="flex-1" />
        <span class="ts-card__sub">数据来源：需求域 + 商机项目域</span>
      </div>
      <el-row :gutter="24">
        <el-col :xs="24" :lg="10">
          <!-- R9 UA-05：左侧补同高小标题，与右侧图表标题顶对齐 -->
          <div class="ts-block-title">指标完成度<small>相对本期目标 / 上期</small></div>
          <div v-for="(m, i) in barMetrics" :key="m.key" class="wb-bar">
            <div class="wb-bar__head"><span>{{ unitLabel(m) }}</span><b>{{ fmtValue(m) }}</b></div>
            <el-progress :percentage="barPercent(m)" :show-text="false" :stroke-width="8" :color="BAR_COLORS[i % BAR_COLORS.length]" />
          </div>
        </el-col>
        <el-col :xs="24" :lg="14">
          <div class="ts-block-title">线索与签约趋势<small>按天：新增线索（柱）/ 签约额（线，元）</small></div>
          <div ref="chartRef" style="height: 240px" />
        </el-col>
      </el-row>
    </div>

    <el-drawer v-model="moreTodo" title="全部待办" size="520px" class="ts-drawer ts-drawer--fit">
      <todo-list end-type="ECO" />
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { todoTypeLabel } from '@sx2a/enums/trustspace';
import * as echarts from 'echarts';
import { Briefcase, Collection, Document, Reading, ShoppingCart } from '@element-plus/icons-vue';
import { getEcoWorkbench } from '@sx2a/api/trustspace/workbench';
import type { EcoWorkbenchVo, MetricVo, TsTodoVo, WorkbenchPeriod } from '@sx2a/api/trustspace/workbench/types';
import { accessibleAdminEnds } from '@sx2a/utils/trustspace/adminEnd';
import TodoList from '@sx2a/components/TodoList.vue';
import { checkPermi } from '@sx2a/utils/permission';
import { useUserStore } from '@/store/modules/user';
import { fmtAmount, fmtTime, ratioClass, ratioText } from '@sx2a/utils/trustspace/format';

defineOptions({ name: 'EcoWorkbench' });

const router = useRouter();
const userStore = useUserStore();
const loading = ref(false);
const data = ref<EcoWorkbenchVo>();
const period = ref<WorkbenchPeriod>('30D');
const range = ref<[string, string] | null>(null);
const moreTodo = ref(false);
const chartRef = ref<HTMLDivElement>();
let chart: echarts.ECharts | null = null;

const SCOPE_LABEL: Record<string, string> = { ALL: '全量数据', DEPT: '本部门数据', SELF: '本人数据' };
const scopeLabel = computed(() => SCOPE_LABEL[data.value?.scope || ''] || '—');
const BAR_COLORS = ['var(--el-color-primary)', 'var(--el-color-success)', 'var(--el-color-warning)', 'var(--el-color-danger)'];
const barMetrics = computed(() => (data.value?.metrics || []).filter((m) => m.unit !== 'AMOUNT').slice(0, 4));
/** R9 UA-05：后端 label 已含单位（如「线索转化率（%）」）时不再二次拼接，避免「(%)(%)」 */
const unitLabel = (m: { label: string; unit?: string }) => {
  if (/[（(]/.test(m.label)) return m.label;
  return m.label + (m.unit === 'PERCENT' ? '（%）' : m.unit === 'AMOUNT' ? '（元）' : '');
};
const barPercent = (m: MetricVo) => {
  if (m.unit === 'PERCENT') return Math.min(100, Math.max(0, Number(m.value) || 0));
  const max = Math.max(1, ...barMetrics.value.filter((x) => x.unit === m.unit).map((x) => Number(x.value) || 0));
  return Math.round(((Number(m.value) || 0) / max) * 100);
};
/** 平台系统入口（墨刀 053 右侧四宫格 + 商机管理） */
const entries = [
  { title: '需求库', desc: '统一登记 / 渠道归集 / 跟进', path: '/sx2/eco-management/demand/library', icon: Document, color: 'var(--el-color-primary)', bg: 'var(--el-color-primary-light-9)' },
  { title: '需求超市', desc: '跨部门认领 / 匹配推荐', path: '/sx2/eco-management/demand/market', icon: ShoppingCart, color: 'var(--el-color-success)', bg: 'var(--el-color-success-light-9)' },
  { title: '知识体系', desc: '九类知识库 / 政策法规', path: '/sx2/eco-management/support/knowledge', icon: Reading, color: 'var(--el-color-warning)', bg: 'var(--el-color-warning-light-9)' },
  { title: '能力资源库', desc: '内部与生态能力一张表', path: '/sx2/eco-management/support/capability', icon: Collection, color: '#722ed1', bg: '#f3eefc' },
  { title: '商机管理', desc: '线索 → 商机 → 项目交付', path: '/sx2/eco-management/crm/clue', icon: Briefcase, color: 'var(--el-color-danger)', bg: 'var(--el-color-danger-light-9)' }
];
const otherEnds = computed(() => accessibleAdminEnds(userStore.permissions).filter((e) => e.code !== 'ECO'));

const load = async () => {
  if (period.value === 'CUSTOM' && !range.value) return;
  loading.value = true;
  try {
    const res = await getEcoWorkbench({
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

const fmtValue = (m: MetricVo) => (m.unit === 'AMOUNT' ? fmtAmount(m.value) : m.unit === 'PERCENT' ? `${m.value}%` : String(m.value ?? 0));
const canJump = (m: MetricVo) => !!m.route && (!m.perms || checkPermi([m.perms]));
const jump = (m: MetricVo) => canJump(m) && router.push(m.route as string);
const canEnter = (t: TsTodoVo) => !!t.routePath && (!t.perms || checkPermi([t.perms]));
const enterTodo = (t: TsTodoVo) => canEnter(t) && router.push(t.routePath as string);

const renderChart = () => {
  if (!chartRef.value) return;
  if (!chart) chart = echarts.init(chartRef.value);
  const trend = data.value?.trend || [];
  const color = '#177FFF';
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 44, right: 52, top: 28, bottom: 28 },
    legend: { data: ['新增线索', '签约额'], top: 0 },
    xAxis: { type: 'category', data: trend.map((p) => p.date.slice(5)), axisLine: { lineStyle: { color: '#e8e8e8' } }, axisLabel: { color: '#8c8c8c' } },
    yAxis: [
      { type: 'value', name: '线索数', minInterval: 1, splitLine: { lineStyle: { color: '#f0f0f0' } } },
      { type: 'value', name: '签约额(元)', splitLine: { show: false } }
    ],
    series: [
      { name: '新增线索', type: 'bar', data: trend.map((p) => p.count), itemStyle: { color: color + '99', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 28 },
      { name: '签约额', type: 'line', yAxisIndex: 1, smooth: true, data: trend.map((p) => p.amount), itemStyle: { color: '#52c41a' }, areaStyle: { color: '#52c41a14' } }
    ]
  });
};
const onResize = () => chart?.resize();

onMounted(async () => {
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
// 页面专属：待办行与核心指标进度（与 spaceAdmin/workbench 同款；TODO(UI) 第三处复用时上收 admin-page.scss）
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
