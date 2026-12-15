<!--
  标题：         activityTopTable.vue
  功能：         参与主体活跃度 TOP10 表格
  说明：         参与主体分析-活跃度排名；右侧日期范围选择，默认最近 3 个月
  当前版本：     1.2
  创建信息：     Created by 郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      按蓝湖稿细化表头灰底、斑马纹、交易规模￥格式，一屏铺满
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      增加日期范围选择，默认最近 30 天
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      按蓝湖 1920 稿对齐卡片内边距、标题行高与表头 50/行高 58
-->
<template>
  <el-card class="chart-card" shadow="never">
    <template #header>
      <div class="chart-header">
        <div class="chart-title">参与主体活跃度TOP10</div>
        <AnalysisDateRangePicker @change="handleRangeChange" />
      </div>
    </template>
    <div class="table-wrap">
      <el-table :data="data" stripe class="activity-table" height="100%">
        <el-table-column prop="rank" label="排名" width="80" align="center" />
        <el-table-column prop="entityName" label="主体名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="entityType" label="主体类型" min-width="120" show-overflow-tooltip />
        <el-table-column prop="industry" label="行业领域" min-width="160" show-overflow-tooltip />
        <el-table-column prop="activityScore" label="活跃度" min-width="100" align="right" />
        <el-table-column label="数据交易规模（万元）" min-width="180" align="right">
          <template #default="{ row }">
            <span class="trade-scale-value">{{ formatTradeScale(row.tradeScale) }}</span>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </el-card>
</template>

<script lang="ts" setup name="ActivityTopTable">
import type { ParticipantActivityRankVO } from '@/api/dataAnalysis/participant/types';
import AnalysisDateRangePicker, { type AnalysisDateRangeValue } from './analysisDateRangePicker.vue';

/** 活跃度 TOP10 榜单 */
withDefaults(defineProps<{ data?: ParticipantActivityRankVO[] }>(), {
  data: () => []
});

const emit = defineEmits<{
  /** 时间范围变更，父组件据此重新请求活跃度接口 */
  (e: 'range-change', value: AnalysisDateRangeValue): void;
}>();

/** 交易规模格式化为 ￥xxx（对齐设计稿） */
const formatTradeScale = (value: number | string | undefined) => {
  if (value === null || value === undefined || value === '') return '-';
  return `￥${value}`;
};

const handleRangeChange = (value: AnalysisDateRangeValue) => {
  emit('range-change', value);
};
</script>

<style lang="scss" scoped>
.chart-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  border: none;
  border-radius: 4px;
  background: #fff;

  :deep(.el-card__header) {
    flex-shrink: 0;
    padding: 16px 16px 8px;
    border-bottom: none;
  }

  :deep(.el-card__body) {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding: 0 16px 16px;
  }
}

.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 32px;
}

.chart-title {
  flex-shrink: 0;
  color: #000;
  font-size: 16px;
  font-weight: 400;
  line-height: 28px;
}

.table-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.activity-table {
  width: 100%;

  :deep(.el-table__header-wrapper th.el-table__cell) {
    height: 50px;
    padding: 0;
    color: #262626;
    font-size: 14px;
    font-weight: 400;
    background: #f0f0f0;
    border-bottom: none;
  }

  :deep(.el-table__body-wrapper td.el-table__cell) {
    height: 58px;
    padding: 0;
    color: #404040;
    font-size: 14px;
    border-bottom: none;
  }

  :deep(.el-table__row--striped td.el-table__cell) {
    background: #fafafa;
  }

  :deep(.el-table__inner-wrapper::before),
  :deep(.el-table__border-left-patch),
  :deep(.el-table__border) {
    display: none;
  }

  :deep(.el-table--border .el-table__cell),
  :deep(.el-table th.el-table__cell.is-leaf),
  :deep(.el-table td.el-table__cell) {
    border-right: none;
  }
}

/* 数据交易规模列数值高亮 */
.trade-scale-value {
  color: #177fff;
}
</style>
