<!--
  标题：         index.vue
  功能：         后台首页统计大盘（指标卡片+饼图+柱状图）
  说明：
  当前版本：     1.8
  创建信息：     Created by  纪计伟 on 2026-06-13
  修改记录：
    - 2026-09-14：移除首页底部三个平台跳转按钮 (修改人：郭旭东)
    - 2026-10-19：对接首页统计接口，替换写死的指标与图表数据 (修改人：杨一良)
    - 2026-10-19：分布图按 code / name / count 取值 (修改人：杨一良)
    - 2026-10-19：去掉首页 min-height:100vh，内容未占满时不再出现滚动条 (修改人：杨一良)
    - 2026-10-19：指标卡右侧补充四个图标 (修改人：杨一良)
    - 2026-10-19：登记状态柱状图柱顶展示数量 (修改人：杨一良)
    - 2026-10-19：登记类型图例移到右侧，展示名称、占比和数量 (修改人：杨一良)
    - 2026-10-19：登记状态柱状图颜色改为 #177FFF，顶部圆角 4px (修改人：杨一良)
  -->
<template>
  <div v-loading="loading" class="home-page p-4">
    <!-- 顶部统计指标卡片组 -->
    <div class="stat-card-row d-flex gap-4 mb-5">
      <div class="stat-card">
        <div class="card-main">
          <div class="card-label">用户总数</div>
          <div class="card-num">{{ userCountText }}</div>
        </div>
        <img class="card-icon" :src="userCountIcon" alt="" />
      </div>
      <div class="stat-card">
        <div class="card-main">
          <div class="card-label">数据资源总数</div>
          <div class="card-num">{{ resourceCountText }}</div>
        </div>
        <img class="card-icon" :src="resourceCountIcon" alt="" />
      </div>
      <div class="stat-card">
        <div class="card-main">
          <div class="card-label">数据产品总数</div>
          <div class="card-num">{{ productApprovedCountText }}</div>
        </div>
        <img class="card-icon" :src="productApprovedIcon" alt="" />
      </div>
      <div class="stat-card">
        <div class="card-main">
          <div class="card-label">数据产品上架总数</div>
          <div class="card-num">{{ productListedCountText }}</div>
        </div>
        <img class="card-icon" :src="productListedIcon" alt="" />
      </div>
    </div>

    <!-- 图表区域 左右两栏 -->
    <div class="chart-row d-flex gap-4">
      <div class="chart-col flex-1">
        <div class="chart-box">
          <div class="chart-title">登记类型分布</div>
          <div ref="pieChartRef" class="chart-inner"></div>
        </div>
      </div>
      <div class="chart-col flex-1">
        <div class="chart-box">
          <div class="chart-title">登记状态分布</div>
          <div ref="barChartRef" class="chart-inner"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import * as echarts from 'echarts';
import { getHomePageStatistics } from '@/api/home';
import type { HomePageDistributionVo, HomePageStatisticsVo } from '@/api/home/types';
import userCountIcon from '@/assets/images/home/userCountIcon.png';
import resourceCountIcon from '@/assets/images/home/resourceCountIcon.png';
import productApprovedIcon from '@/assets/images/home/productApprovedIcon.png';
import productListedIcon from '@/assets/images/home/productListedIcon.png';

defineOptions({ name: 'HomeDashboard' });

const loading = ref(false);
const statistics = ref<HomePageStatisticsVo>({});

const pieChartRef = ref<HTMLDivElement | null>(null);
const barChartRef = ref<HTMLDivElement | null>(null);
let pieChart: echarts.ECharts | null = null;
let barChart: echarts.ECharts | null = null;

/**
 * 数量展示。接口为 int64，空值按 0 显示。
 */
const formatCount = (value?: number | string) => {
  if (value === undefined || value === null || value === '') return '0';
  const numeric = Number(value);
  return Number.isFinite(numeric) ? String(numeric) : String(value);
};

const userCountText = computed(() => formatCount(statistics.value.userCount));
const resourceCountText = computed(() => formatCount(statistics.value.resourceCount));
const productApprovedCountText = computed(() => formatCount(statistics.value.productApprovedCount));
const productListedCountText = computed(() => formatCount(statistics.value.productListedCount));

/** 分布列表转为图表数据，数量取接口字段 count */
const toChartData = (list?: HomePageDistributionVo[]) =>
  (list ?? []).map((item) => ({
    name: item.name || item.code || '',
    value: Number(item.count) || 0
  }));

/** 饼图：登记类型分布，图例在右侧展示名称、占比、数量 */
const renderPieChart = () => {
  if (!pieChartRef.value) return;
  if (!pieChart) {
    pieChart = echarts.init(pieChartRef.value);
  }
  const pieData = toChartData(statistics.value.registerTypeDistribution);
  const total = pieData.reduce((sum, item) => sum + item.value, 0);
  pieChart.setOption(
    {
      tooltip: { trigger: 'item' },
      color: ['#3B82F6', '#34C759', '#60A5FA', '#F5C542', '#93C5FD', '#FDE68A'],
      legend: {
        orient: 'vertical',
        right: 24,
        top: 'middle',
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 18,
        formatter: (name: string) => {
          const current = pieData.find((item) => item.name === name);
          const value = current?.value ?? 0;
          const percent = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
          return `{name|${name}}{percent|${percent}%}{count|${value}}`;
        },
        textStyle: {
          rich: {
            name: { width: 72, fontSize: 14, color: '#606266' },
            percent: { width: 56, fontSize: 14, color: '#303133', align: 'right' },
            count: { width: 40, fontSize: 14, color: '#303133', align: 'right' }
          }
        }
      },
      series: [
        {
          name: '登记类型',
          type: 'pie',
          radius: ['46%', '72%'],
          center: ['32%', '50%'],
          avoidLabelOverlap: false,
          label: { show: false },
          labelLine: { show: false },
          data: pieData
        }
      ]
    },
    true
  );
};

/** 柱状图：登记状态分布 */
const renderBarChart = () => {
  if (!barChartRef.value) return;
  if (!barChart) {
    barChart = echarts.init(barChartRef.value);
  }
  const chartData = toChartData(statistics.value.registerStatusDistribution);
  barChart.setOption(
    {
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', top: 28, bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: chartData.map((item) => item.name),
        axisLabel: { interval: 0, hideOverlap: true }
      },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          name: '数量',
          type: 'bar',
          barWidth: '40%',
          itemStyle: {
            color: '#177FFF',
            borderRadius: [4, 4, 0, 0]
          },
          label: {
            show: true,
            position: 'top',
            color: '#303133',
            fontSize: 12
          },
          data: chartData.map((item) => item.value)
        }
      ]
    },
    true
  );
};

const handleResize = () => {
  pieChart?.resize();
  barChart?.resize();
};

/** 加载首页统计并刷新图表 */
const loadStatistics = async () => {
  loading.value = true;
  try {
    const res = await getHomePageStatistics();
    const raw = res as { data?: HomePageStatisticsVo } & HomePageStatisticsVo;
    statistics.value = raw?.data ?? raw ?? {};
  } catch {
    statistics.value = {};
  } finally {
    loading.value = false;
    await nextTick();
    renderPieChart();
    renderBarChart();
  }
};

onMounted(() => {
  window.addEventListener('resize', handleResize);
  loadStatistics();
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  pieChart?.dispose();
  barChart?.dispose();
  pieChart = null;
  barChart = null;
});
</script>

<style lang="scss" scoped>
.home-page {
  padding: 15px;
}
.page-title {
  margin: 0;
  font-size: 18px;
}
.mb-4 {
  margin-bottom: 15px;
}
.mb-5 {
  margin-bottom: 15px;
}
.gap-4 {
  gap: 15px;
}
.d-flex {
  display: flex;
}
.flex-1 {
  flex: 1;
}

// 顶部统计卡片
.stat-card-row {
  flex-wrap: wrap;
}
.stat-card {
  flex: 1;
  min-width: 200px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: #fff;
  border-radius: 12px;
  padding: 25px;
  .card-main {
    min-width: 0;
  }
  .card-label {
    font-size: 16px;
    color: #000000;
    line-height: 1;
    margin-bottom: 12px;
  }
  .card-num {
    font-size: 36px;
    font-weight: 600;
    color: #333333;
    line-height: 1;
  }
  .card-icon {
    width: 80px;
    height: 80px;
    flex-shrink: 0;
  }
}

// 图表容器：始终左右横向排列，高度保持原样
.chart-row {
  flex-wrap: nowrap;
}
.chart-col {
  flex: 1 1 0;
  min-width: 0;
}
.chart-box {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  height: 420px;
  display: flex;
  flex-direction: column;
  .chart-title {
    font-size: 16px;
    font-weight: 500;
    margin-bottom: 12px;
  }
  .chart-inner {
    flex: 1;
    width: 100%;
  }
}
</style>
