<!--
  标题：         WarningAnalysisPanel.vue
  功能：         异常预警统计分析面板
  说明：         展示预警概览、趋势、分页明细和详情
  当前版本：     1.0
  创建信息：     Created by anran on 2026-08-10
  修改记录：
  修改人：       anran
    - 2026-08-10：补充组件注释
-->
<template>
  <div class="warning-tab-panel">
    <DeliverySummaryCards :alarm-overview="alarmOverview" />

    <WarningCompareBarChart title="预警数量对比" :data="alarmTrendList" :chart-height="220" />

    <el-card class="table-card" shadow="never">
      <div class="section-title section-title-inside">
        <span class="section-title-mark"></span>
        <span>预警明细列表</span>
      </div>

      <div class="table-scroll">
        <el-table :data="alarmItemList" class="warning-table" row-key="alarmId" border stripe height="100%">
          <el-table-column prop="alarmId" label="预警ID" min-width="120" align="center" :formatter="emptyCellFormatter" />
          <el-table-column prop="alarmType" label="异常类型" min-width="160" align="center" :formatter="emptyCellFormatter" />
          <el-table-column prop="riskLevel" label="风险等级" min-width="88" align="center">
            <template #default="{ row }">
              <span :class="['risk-level', `risk-level-${getRiskLevelClass(row.riskLevel)}`]">
                {{ row.riskLevel || '无' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="relateOrderNo" label="关联订单" min-width="220" align="center" :formatter="emptyCellFormatter" />
          <el-table-column label="操作" width="72" align="center">
            <template #default="{ row }">
              <el-button type="primary" link @click="handleDetail(row.alarmId)">详情</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="changePage"
      />
    </el-card>

    <el-dialog v-model="detailVisible" title="预警详情" width="480px" append-to-body>
      <el-descriptions v-loading="detailLoading" :column="1" border>
        <el-descriptions-item label="预警ID">{{ alarmDetail?.alarmId ?? '无' }}</el-descriptions-item>
        <el-descriptions-item label="异常类型">{{ alarmDetail?.alarmType ?? '无' }}</el-descriptions-item>
        <el-descriptions-item label="风险等级">{{ alarmDetail?.riskLevel ?? '无' }}</el-descriptions-item>
        <el-descriptions-item label="关联订单">{{ alarmDetail?.relateOrderNo ?? '无' }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { reactive, ref, watch } from 'vue';
import { getAlarmDetail, getAlarmOverview, getAlarmPageList, getAlarmTrend } from '@/api/statisticsIndex';
import type { AlarmItemVO, AlarmOverviewVO, AlarmPageQuery, AlarmStatisticsQuery, AlarmTrendVO } from '@/api/statisticsIndex/types';
import DeliverySummaryCards from './DeliverySummaryCards.vue';
import WarningCompareBarChart from './WarningCompareBarChart.vue';

/** 父页面传入的时间筛选参数 */
const props = defineProps<{
  /** 开始时间 */
  startTime?: string;
  /** 结束时间 */
  endTime?: string;
}>();

/** 预警概览数据 */
const alarmOverview = ref<AlarmOverviewVO>();
/** 预警趋势数据 */
const alarmTrendList = ref<AlarmTrendVO[]>([]);
/** 预警分页明细 */
const alarmItemList = ref<AlarmItemVO[]>([]);
/** 预警明细总数 */
const total = ref(0);
/** 预警详情弹窗状态 */
const detailVisible = ref(false);
/** 预警详情请求状态 */
const detailLoading = ref(false);
/** 当前查看的预警详情 */
const alarmDetail = ref<AlarmItemVO>();
/** 预警分页查询参数 */
const queryParams = reactive<AlarmPageQuery>({
  pageNum: 1,
  pageSize: 10
});

/** 根据父页面筛选条件生成预警查询参数 */
const getAlarmQuery = (): AlarmStatisticsQuery => ({
  startTime: props.startTime,
  endTime: props.endTime
});

/** 获取预警概览 */
const loadAlarmOverview = async () => {
  const res = await getAlarmOverview(getAlarmQuery());
  alarmOverview.value = res.data;
};

/** 获取预警趋势 */
const loadAlarmTrend = async () => {
  const res = await getAlarmTrend(getAlarmQuery());
  alarmTrendList.value = res.data ?? [];
};

/** 获取预警明细分页列表 */
const loadAlarmPageList = async () => {
  Object.assign(queryParams, getAlarmQuery());
  const res = await getAlarmPageList(queryParams);
  alarmItemList.value = res.rows ?? [];
  total.value = res.total ?? 0;
};

/** 刷新预警概览、趋势和明细 */
const refreshAlarmData = async () => {
  await Promise.all([loadAlarmOverview(), loadAlarmTrend(), loadAlarmPageList()]);
};

/** 切换预警明细分页 */
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  void loadAlarmPageList();
};

/** 单元格空值占位：接口未返回值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

/** 根据风险等级返回展示样式名称 */
const getRiskLevelClass = (riskLevel?: string) => {
  if (riskLevel === '高风险') return 'high';
  if (riskLevel === '中风险') return 'medium';
  return 'low';
};

/** 查询并展示预警详情 */
const handleDetail = async (alarmId?: string) => {
  if (!alarmId) return;
  detailVisible.value = true;
  detailLoading.value = true;
  try {
    const res = await getAlarmDetail(alarmId);
    alarmDetail.value = res.data;
  } finally {
    detailLoading.value = false;
  }
};

/** 时间筛选变化时刷新预警数据 */
watch(
  () => [props.startTime, props.endTime],
  () => {
    queryParams.pageNum = 1;
    void refreshAlarmData();
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.warning-tab-panel {
  display: flex;
  flex-direction: column;
  height: auto;
  min-height: auto;
}

.section-title {
  display: flex;
  align-items: center;
  height: 28px;
  gap: 8px;
  margin: 0 0 8px;
  color: #303133;
  font-size: 13px;
  white-space: nowrap;
}

.section-title-inside {
  height: 20px;
  font-size: 12px;
}

.section-title-mark {
  width: 3px;
  height: 14px;
  background: #2f80ed;
}

.table-card {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  min-height: auto;
  border: 0;
  border-radius: 8px;
}

.table-scroll {
  flex: 0 0 480px;
  height: 480px;
  min-height: 480px;
  overflow: hidden;
}

.warning-table {
  flex: 1;
  min-height: 0;
  width: 100%;
  color: #20252b;
  font-size: 12px;

  :deep(.el-table__header-wrapper th.el-table__cell) {
    height: 30px !important;
    padding: 0 !important;
    color: #253246;
    font-size: 10px;
    font-weight: 500;
    background: #f5f8fb;
  }

  :deep(.el-table__header-wrapper tr) {
    height: 30px !important;
  }

  :deep(.el-table__body-wrapper tr) {
    height: 32px !important;
  }

  :deep(.el-table__body-wrapper td.el-table__cell) {
    height: 32px !important;
    padding: 0 !important;
    border-bottom-color: #edf0f3;
  }

  :deep(.el-table__cell .cell) {
    height: 45px;
    padding: 0 12px;
    line-height: 16px;
    word-break: break-all;
  }
}

.risk-level-high {
  color: #d23c30;
}

.risk-level-medium {
  color: #f0a600;
}

.risk-level-low {
  color: #82bb37;
}

:deep(.table-card .el-card__body) {
  display: flex;
  flex-direction: column;
  flex: 0 0 auto;
  min-height: auto;
  padding: 0;
  gap: 0;
}

:deep(.warning-table .el-table__inner-wrapper) {
  height: 100%;
}
</style>
