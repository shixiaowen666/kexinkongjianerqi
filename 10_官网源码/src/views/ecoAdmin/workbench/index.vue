<!--
  标题：      ecoAdmin/workbench/index.vue
  功能：      P01 生态管理端工作台：业务核心指标（9 卡含环比）+ 线索/签约日趋势 + 待办 Top10 + 跨端入口
  说明：      数据来源 GET /trustspace/workbench/eco；数据范围（ALL/DEPT/SELF）由后端按角色收敛并回传 scope 用于页头提示；
              PRD 的「月 / 季 / 年」周期映射为 30D / 90D / YEAR，自定义跨度 ≤24 个月。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-11
-->
<template>
  <div class="list-page p-4">
    <div class="page-head">
      <div>
        <div class="page-head__title">
          生态管理工作台
          <el-tag size="small" effect="plain" class="ml-2">{{ scopeLabel }}</el-tag>
        </div>
        <div class="page-head__desc">统计周期 {{ data?.periodStart }} ~ {{ data?.periodEnd }}；金额单位元，比率保留一位小数，环比对照上一同长周期。</div>
      </div>
      <div class="flex items-center gap-2">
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
        <el-button icon="Refresh" circle :loading="loading" @click="load" />
      </div>
    </div>

    <el-row v-loading="loading && !data" :gutter="16" class="mb-4">
      <el-col v-for="m in data?.metrics || []" :key="m.key" :xs="12" :sm="8" :md="6" :lg="4" class="mb-3">
        <div class="stat-card" :class="{ 'stat-card--clickable': canJump(m) }" @click="jump(m)">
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
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <el-col :xs="24" :lg="15" class="mb-4">
        <el-card shadow="never" class="table-card h-full">
          <div class="table-toolbar"><b>线索与签约趋势</b><span class="text-xs text-gray-400 ml-2">按天：新增线索（柱）/ 签约额（线，元）</span></div>
          <div ref="chartRef" style="height: 320px" />
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="9" class="mb-4">
        <el-card v-hasPermi="['ts:ecoWorkbench:todo']" shadow="never" class="table-card h-full">
          <div class="table-toolbar">
            <b>待办事项</b>
            <el-badge v-if="data?.todoTotal" :value="data.todoTotal" :max="99" class="ml-2" />
            <span class="flex-1" />
            <el-button v-if="(data?.todoTotal || 0) > (data?.todos.length || 0)" link type="primary" @click="moreTodo = true">查看更多</el-button>
          </div>
          <div v-if="!data?.todos.length" class="empty-tip">暂无待办</div>
          <div v-for="t in data?.todos" :key="t.todoId" class="todo-item">
            <div class="todo-item__main">
              <div class="todo-item__title">{{ t.title }}</div>
              <div class="todo-item__meta">{{ t.bizNo }} · {{ fmtTime(t.createTime) }}</div>
            </div>
            <el-button v-hasPermi="['ts:ecoWorkbench:todoEnter']" link type="primary" :disabled="!canEnter(t)" @click="enterTodo(t)">去办理</el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card v-if="otherEnds.length" v-hasPermi="['ts:ecoWorkbench:crossEnd']" shadow="never" class="table-card">
      <div class="table-toolbar"><b>跨端入口</b></div>
      <div class="flex gap-3">
        <div v-for="e in otherEnds" :key="e.code" class="end-card" @click="router.push(e.workbenchPath)">
          <el-icon :size="22"><Switch /></el-icon>
          <div>
            <div class="font-semibold">{{ e.title }}</div>
            <div class="text-xs text-gray-400">进入{{ e.title }}工作台</div>
          </div>
        </div>
      </div>
    </el-card>

    <el-drawer v-model="moreTodo" title="全部待办" size="520px">
      <todo-list end-type="ECO" />
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts';
import { Switch } from '@element-plus/icons-vue';
import { getEcoWorkbench } from '@/api/trustspace/workbench';
import type { EcoWorkbenchVo, MetricVo, TsTodoVo, WorkbenchPeriod } from '@/api/trustspace/workbench/types';
import { accessibleAdminEnds } from '@/utils/trustspace/adminEnd';
import TodoList from '@/views/trustspace/common/TodoList.vue';
import { checkPermi } from '@/utils/permission';
import { useUserStore } from '@/store/modules/user';
import { fmtAmount, fmtTime, ratioClass, ratioText } from '@/utils/trustspace/format';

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
    grid: { left: 48, right: 56, top: 32, bottom: 32 },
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
.todo-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px dashed #f0f0f0;
  &:last-child { border-bottom: none; }
  &__main { flex: 1; min-width: 0; }
  &__title { font-size: 13px; color: #262626; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  &__meta { font-size: 12px; color: #bfbfbf; margin-top: 2px; }
}
.end-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  border: 1px solid #f0f0f0;
  border-radius: var(--app-radius-md, 8px);
  cursor: pointer;
  min-width: 220px;
  color: var(--el-color-primary);
  &:hover { border-color: var(--el-color-primary-light-5); background: var(--el-color-primary-light-9); }
}
</style>
