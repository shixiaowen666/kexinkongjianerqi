<!--
  标题：      spaceAdmin/workbench/index.vue
  功能：      P01 行业空间端工作台：空间头 + 统计周期 + 7 指标卡（含环比/跳转）+ 交易趋势折线 + 待办 Top10 + 跨端入口
  说明：      数据来源 GET /trustspace/workbench/space（X-Space-Id 自动附加）；切换空间走 store/modules/space；
              指标卡点击按 route 跳转并由目标菜单权限二次判定；待办「去办理」按 perms 判可用。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-11
-->
<template>
  <div class="list-page p-4">
    <!-- 空间头 -->
    <div class="page-head">
      <div class="flex items-center gap-3">
        <span class="dotc" style="width: 14px; height: 14px" :style="{ background: data?.themeColor || industryOf(data?.industryCode)?.color }" />
        <div>
          <div class="page-head__title">
            {{ data?.spaceName || '工作台' }}
            <span v-if="data" class="text-xs text-gray-400 font-normal ml-2">{{ data.spaceCode }}</span>
            <span v-if="data" :class="pillClass(data.spaceStatus)" class="ml-2">{{ dictLabel(ts_space_status, data.spaceStatus) }}</span>
          </div>
          <div class="page-head__desc">统计周期 {{ data?.periodStart }} ~ {{ data?.periodEnd }}；订单与交易额取自一期，其余为本空间二期数据。</div>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <el-select v-if="spaceStore.mySpaces.length > 1" v-model="spaceStore.currentSpaceId" placeholder="切换空间" style="width: 200px" @change="load">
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
        <el-button icon="Refresh" circle :loading="loading" @click="load" />
      </div>
    </div>

    <!-- 指标卡 -->
    <el-row v-loading="loading && !data" :gutter="16" class="mb-4">
      <el-col v-for="m in data?.metrics || []" :key="m.key" :xs="12" :sm="8" :md="6" :lg="metricSpan" class="mb-3">
        <div class="stat-card" :class="{ 'stat-card--clickable': canJump(m) }" @click="jump(m)">
          <div class="stat-card__label">{{ m.label }}</div>
          <div class="stat-card__value">{{ fmtValue(m) }}</div>
          <div class="stat-card__hint">
            <template v-if="m.ratio !== null && m.ratio !== undefined">
              <span :class="ratioClass(m.ratio)">{{ ratioText(m.ratio) }}</span> 较上期
            </template>
            <template v-else-if="m.prevValue !== null && m.prevValue !== undefined">上期 0</template>
            <template v-else>{{ canJump(m) ? '点击进入' : '实时统计' }}</template>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <!-- 趋势图 -->
      <el-col :xs="24" :lg="15" class="mb-4">
        <el-card shadow="never" class="table-card h-full">
          <div class="table-toolbar"><b>交易趋势</b><span class="text-xs text-gray-400 ml-2">按天聚合：订单数（柱）/ 交易额（线，元）</span></div>
          <div ref="chartRef" style="height: 320px" />
        </el-card>
      </el-col>

      <!-- 待办 -->
      <el-col :xs="24" :lg="9" class="mb-4">
        <el-card v-hasPermi="['ts:workbench:todo']" shadow="never" class="table-card h-full">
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
            <el-button v-hasPermi="['ts:workbench:todoEnter']" link type="primary" :disabled="!canEnter(t)" @click="enterTodo(t)">去办理</el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 跨端入口 -->
    <el-card v-if="otherEnds.length" v-hasPermi="['ts:workbench:crossEnd']" shadow="never" class="table-card">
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

    <!-- 更多待办 -->
    <el-drawer v-model="moreTodo" title="全部待办" size="520px">
      <todo-list end-type="SPACE" :space-id="spaceStore.currentSpaceId" />
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts';
import { Switch } from '@element-plus/icons-vue';
import { getSpaceWorkbench } from '@/api/trustspace/workbench';
import type { MetricVo, SpaceWorkbenchVo, TsTodoVo, WorkbenchPeriod } from '@/api/trustspace/workbench/types';
import { industryOf, pillClass } from '@/enums/trustspace';
import { useSpaceStore } from '@/store/modules/space';
import { ADMIN_ENDS, accessibleAdminEnds } from '@/utils/trustspace/adminEnd';
import TodoList from '@/views/trustspace/common/TodoList.vue';
import { checkPermi } from '@/utils/permission';
import { useUserStore } from '@/store/modules/user';
import { fmtAmount, fmtTime, ratioClass, ratioText } from '@/utils/trustspace/format';

defineOptions({ name: 'SpaceWorkbench' });

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_space_status } = toRefs<any>(proxy?.useDict('ts_space_status'));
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

const metricSpan = computed(() => (data.value?.metrics.length === 7 ? 3 : 4));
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
    grid: { left: 48, right: 56, top: 32, bottom: 32 },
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
