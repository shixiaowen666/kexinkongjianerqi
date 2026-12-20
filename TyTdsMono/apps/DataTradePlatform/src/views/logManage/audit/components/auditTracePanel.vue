<!--
  标题：      auditTracePanel.vue
  功能：      操作追溯面板
  说明：      按账号/IP 追溯操作轨迹并展示时间线；筛选区同告警列表；支持 query-header 插槽
  当前版本：  1.8
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：    杨一良
    -  2026-08-05：query-card 支持 query-header 插槽，供 Tab 与表单同盒
    -  2026-08-13：按原型调整结果标题条、概览切片图标与轨迹卡片样式
    -  2026-08-13：对齐原型：异常仅标红、概览数字不标红、轨迹卡片布局
    -  2026-08-13：操作轨迹改用 @trustspace/components AuditTimeline
    -  2026-08-14：联调 /operLog/traceability，账号/IP 映射 operName/operIp
    -  2026-08-14：汇总卡仅用接口返回字段，禁止用分页列表推算全量
    -  2026-08-14：轨迹列表触底懒加载分页追加
    -  2026-08-14：IP 数量对齐接口 distinctIpCount；每次响应直接赋值汇总
    -  2026-08-17：查询区改用 PageQueryForm
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口前缀适配 /data-trade；按目标平台规范格式化并补充 lint 兼容注释；面板容器改为 display:contents，使查询卡与结果卡与日志查询页一致分离；修复追溯维度常量 readonly 数组与 PageQueryForm options 的 TS 类型不兼容
-->
<template>
  <div class="panel">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="72px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      search-text="开始追溯"
      :loading="loading"
      @search="handleTrace"
      @reset="handleReset"
    >
      <template v-if="$slots['query-header']" #header>
        <slot name="query-header" />
      </template>
    </PageQueryForm>

    <el-card class="table-card trace-card" shadow="never" v-loading="loading">
      <template v-if="hasResult">
        <div class="trace-title">
          <span class="trace-title__bar"></span>
          <span class="trace-title__text">追溯结果：{{ summary.resultTitle }}</span>
        </div>

        <div v-if="visibleSummaryCards.length" class="summary-panel">
          <div v-for="item in visibleSummaryCards" :key="item.key" class="summary-card">
            <div class="summary-card__info">
              <div class="summary-card__value">{{ summary[item.key] }}</div>
              <div class="summary-card__label">{{ item.label }}</div>
            </div>
            <img :src="item.icon" class="summary-card__icon" :alt="item.label" />
          </div>
        </div>

        <div ref="traceScrollRef" class="trace-scroll" @scroll="handleTraceScroll">
          <div class="trace-timeline">
            <AuditTimeline :nodes="traceNodes" empty-text="暂无操作轨迹" />
          </div>
          <div class="trace-load-status">
            <span v-if="loadingMore">加载中...</span>
            <span v-else-if="!hasMore && timeline.length">已加载全部</span>
          </div>
        </div>
      </template>
      <el-empty v-else description="请输入追溯目标后点击开始追溯" />
    </el-card>
  </div>
</template>

<script setup lang="ts" name="AuditTracePanel">
import { computed, getCurrentInstance, nextTick, reactive, ref } from 'vue';
import { AuditTimeline, PageQueryForm, type ApprovalProgressNode, type PageQueryFieldConfig } from '@trustspace/components';
import { traceAuditLog, type AuditLogVo, type AuditTraceItemVo, type AuditTraceSummaryVo } from '@/api/logManage/audit';
import iconTotal from '@/assets/images/auditTrace/auditTraceTotal.png';
import iconIp from '@/assets/images/auditTrace/auditTraceIp.png';
import iconAbnormal from '@/assets/images/auditTrace/auditTraceAbnormal.png';
import { TRACE_DIMENSION_OPTIONS, isOperateFailed } from '../constants';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// PageQueryForm.options 要求可变数组，复制常量以消除 readonly 元组类型不兼容
const dimensionOptions = [...TRACE_DIMENSION_OPTIONS];
const defaultTimeRange: [Date, Date] = [new Date(2000, 0, 1, 0, 0, 0), new Date(2000, 0, 1, 23, 59, 59)];
const SCROLL_LOAD_THRESHOLD = 80;

/** 概览卡片元数据 */
const SUMMARY_CARD_META = [
  { key: 'totalCount', label: '总操作次数', icon: iconTotal },
  { key: 'ipCount', label: '使用IP数量', icon: iconIp },
  { key: 'abnormalCount', label: '异常操作', icon: iconAbnormal }
] as const;

type SummaryMetricKey = (typeof SUMMARY_CARD_META)[number]['key'];

const loading = ref(false);
const loadingMore = ref(false);
const hasResult = ref(false);
const hasMore = ref(false);
const timeline = ref<AuditTraceItemVo[]>([]);
const summaryMetricKeys = ref<SummaryMetricKey[]>([]);
const traceScrollRef = ref<HTMLElement>();
/** 接口返回的全量总数（用于判断是否还有下一页） */
const traceTotal = ref(0);
/** 请求序号，避免懒加载/重复查询的过期响应覆盖汇总 */
let fetchSeq = 0;

const summary = reactive<AuditTraceSummaryVo>({
  totalCount: 0,
  ipCount: 0,
  abnormalCount: 0,
  resultTitle: ''
});

/** 仅展示接口明确返回的汇总指标 */
const visibleSummaryCards = computed(() => SUMMARY_CARD_META.filter((item) => summaryMetricKeys.value.includes(item.key)));

const queryParams = reactive({
  dimension: 'account',
  target: '',
  dateRange: [] as string[],
  pageNum: 1,
  pageSize: 100
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  {
    prop: 'dimension',
    label: '追溯维度',
    type: 'select',
    placeholder: '请选择追溯维度',
    clearable: false,
    options: dimensionOptions
  },
  { prop: 'target', label: '追溯目标', type: 'input', placeholder: '请输入追溯目标' },
  {
    prop: 'dateRange',
    label: '时间范围',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间',
    componentProps: { defaultTime: defaultTimeRange }
  }
]);

/** 去掉标题中已有的异常标记 */
const getTitleText = (title: string) => title.replace(/\s*[\[(（]异常[\])）]\s*$/u, '');

/**
 * 轨迹数据映射为 AuditTimeline 节点
 * 异常 -> reject（红色）；正常 -> done（蓝色）
 */
const traceNodes = computed<ApprovalProgressNode[]>(() =>
  timeline.value.map((item, index) => {
    const title = getTitleText(item.title);
    return {
      nodeCode: String(item.itemId ?? index),
      status: item.isAbnormal ? 'reject' : 'done',
      statusText: item.isAbnormal ? '异常' : '正常',
      finishTime: item.operateTime,
      approverText: title,
      message: `IP:${item.ip}\n${item.detail}`
    };
  })
);

/** 将接口日志行映射为轨迹项 */
const mapLogToTraceItem = (row: AuditLogVo, index: number): AuditTraceItemVo => ({
  itemId: row.operId ?? index,
  title: row.title || row.content || '操作记录',
  operateTime: row.operTime || '无',
  ip: row.operIp || '无',
  detail: row.content || row.errorMsg || row.title || '无',
  isAbnormal: isOperateFailed(row.status)
});

const hasOwnField = (data: Record<string, any>, key: string) => Object.prototype.hasOwnProperty.call(data, key);

const pickNumberField = (data: Record<string, any>, keys: string[]) => {
  for (const key of keys) {
    if (hasOwnField(data, key) && data[key] != null && data[key] !== '') {
      return Number(data[key]) || 0;
    }
  }
  return undefined;
};

/**
 * 规范化追溯响应
 * 汇总指标只认接口字段；禁止用当前页列表推算全量 IP/异常数
 */
const normalizeTraceResult = (raw: any, dimension: string, target: string) => {
  const data = (raw?.data ?? raw ?? {}) as Record<string, any>;
  const rows: AuditLogVo[] = data.rows || data.list || data.timeline || (Array.isArray(data) ? data : []);
  const mappedTimeline = Array.isArray(rows)
    ? rows.map((item: any, index: number) => {
        if (item?.operateTime || item?.isAbnormal != null) {
          return {
            itemId: item.itemId ?? item.operId ?? index,
            title: item.title || item.content || '操作记录',
            operateTime: item.operateTime || item.operTime || '无',
            ip: item.ip || item.operIp || '无',
            detail: item.detail || item.content || item.errorMsg || '无',
            isAbnormal: Boolean(item.isAbnormal ?? isOperateFailed(item.status))
          } as AuditTraceItemVo;
        }
        return mapLogToTraceItem(item as AuditLogVo, index);
      })
    : [];

  const metricKeys: SummaryMetricKey[] = [];
  const nextSummary: AuditTraceSummaryVo = {
    totalCount: 0,
    ipCount: 0,
    abnormalCount: 0,
    resultTitle: data.resultTitle || (dimension === 'ip' ? `IP${target}的操作轨迹` : `账号${target}的操作轨迹`)
  };

  const totalCount = pickNumberField(data, ['totalCount', 'total']);
  if (totalCount != null) {
    nextSummary.totalCount = totalCount;
    metricKeys.push('totalCount');
  }

  const ipCount = pickNumberField(data, ['ipCount', 'distinctIpCount']);
  if (ipCount != null) {
    nextSummary.ipCount = ipCount;
    metricKeys.push('ipCount');
  }

  const abnormalCount = pickNumberField(data, ['abnormalCount']);
  if (abnormalCount != null) {
    nextSummary.abnormalCount = abnormalCount;
    metricKeys.push('abnormalCount');
  }

  return {
    summary: nextSummary,
    metricKeys,
    timeline: mappedTimeline,
    total: totalCount
  };
};

/** 根据已加载条数与接口 total 判断是否还有下一页 */
const updateHasMore = (pageRows: number) => {
  if (traceTotal.value > 0) {
    hasMore.value = timeline.value.length < traceTotal.value;
    return;
  }
  hasMore.value = pageRows >= queryParams.pageSize;
};

const buildTraceQuery = () => {
  const target = queryParams.target.trim();
  const baseQuery: Record<string, any> = {
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
  if (queryParams.dimension === 'ip') {
    baseQuery.operIp = target;
  } else {
    baseQuery.operName = target;
  }
  return proxy?.addDateRange(baseQuery, queryParams.dateRange) || baseQuery;
};

/**
 * 拉取追溯分页
 * @param reset 是否重新查询（重置为第 1 页）
 */
const fetchTracePage = async (reset: boolean) => {
  const target = queryParams.target.trim();
  if (!target) {
    proxy?.$modal.msgWarning('请输入追溯目标');
    return;
  }
  if (reset) {
    queryParams.pageNum = 1;
    loading.value = true;
    fetchSeq += 1;
  } else {
    loadingMore.value = true;
  }
  const currentSeq = fetchSeq;

  try {
    const res = await traceAuditLog(buildTraceQuery());
    if (currentSeq !== fetchSeq) return;

    const normalized = normalizeTraceResult(res, queryParams.dimension, target);

    // 每次接口返回都赋值汇总字段
    if (normalized.metricKeys.includes('totalCount')) {
      summary.totalCount = normalized.summary.totalCount;
    }
    if (normalized.metricKeys.includes('ipCount')) {
      summary.ipCount = normalized.summary.ipCount;
    }
    if (normalized.metricKeys.includes('abnormalCount')) {
      summary.abnormalCount = normalized.summary.abnormalCount;
    }

    if (reset) {
      summaryMetricKeys.value = [...normalized.metricKeys];
      summary.resultTitle = normalized.summary.resultTitle;
      timeline.value = normalized.timeline;
      traceTotal.value = normalized.total ?? 0;
      hasResult.value = true;
    } else {
      if (normalized.metricKeys.length) {
        summaryMetricKeys.value = Array.from(new Set([...summaryMetricKeys.value, ...normalized.metricKeys]));
      }
      timeline.value = timeline.value.concat(normalized.timeline);
      if (normalized.total != null) {
        traceTotal.value = normalized.total;
      }
    }

    updateHasMore(normalized.timeline.length);

    if (hasMore.value) {
      await nextTick();
      if (currentSeq !== fetchSeq) return;
      const el = traceScrollRef.value;
      if (el && el.scrollHeight <= el.clientHeight + SCROLL_LOAD_THRESHOLD) {
        handleLoadMore();
      }
    }
  } finally {
    if (currentSeq === fetchSeq) {
      loading.value = false;
      loadingMore.value = false;
    }
  }
};

/** 开始追溯（重置分页） */
const handleTrace = () => fetchTracePage(true);

/** 触底加载下一页 */
const handleLoadMore = async () => {
  if (loading.value || loadingMore.value || !hasMore.value) return;
  queryParams.pageNum += 1;
  await fetchTracePage(false);
};

/** 轨迹区域滚动触底 */
const handleTraceScroll = (event: Event) => {
  const el = event.target as HTMLElement | null;
  if (!el) return;
  if (el.scrollTop + el.clientHeight >= el.scrollHeight - SCROLL_LOAD_THRESHOLD) {
    handleLoadMore();
  }
};

const handleReset = () => {
  queryParams.dimension = 'account';
  queryParams.target = '';
  queryParams.pageNum = 1;
  queryParams.pageSize = 100;
  queryParams.dateRange = [];
  hasResult.value = false;
  hasMore.value = false;
  timeline.value = [];
  summaryMetricKeys.value = [];
  traceTotal.value = 0;
  Object.assign(summary, { totalCount: 0, ipCount: 0, abnormalCount: 0, resultTitle: '' });
};

defineExpose({
  getList: handleTrace
});
</script>

<style scoped lang="scss">
// 不生成独立布局盒：让查询卡与结果卡直接成为 .list-page 的子项，与日志查询页结构一致
.panel {
  display: contents;
}

.trace-card {
  flex: 1;
  min-height: 0;

  :deep(.el-card__body) {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    overflow: hidden !important;
    padding-bottom: 16px !important;
  }
}

.trace-title {
  flex-shrink: 0;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 57px;
  margin-bottom: 8px;
  padding: 0 16px;
  background: #fafafa;
  border-radius: 8px;

  &__bar {
    flex-shrink: 0;
    width: 3px;
    height: 19px;
    background: #177fff;
  }

  &__text {
    color: #262626;
    font-size: 14px;
    font-weight: 500;
    line-height: 22px;
  }
}

.summary-panel {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  margin-bottom: 24px;
  padding: 8px 0 16px;
}

.summary-card {
  display: flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  gap: 24px;
  min-width: 0;
  padding: 0 24px;

  &__info {
    min-width: 0;
    overflow: hidden;
  }

  &__value {
    overflow: hidden;
    color: #262626;
    font-size: 32px;
    font-weight: 600;
    line-height: 40px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__label {
    margin-top: 4px;
    color: #8c8c8c;
    font-size: 14px;
    line-height: 22px;
  }

  &__icon {
    flex-shrink: 0;
    display: block;
    width: 80px;
    height: 80px;
    object-fit: contain;
  }
}

.trace-scroll {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
}

.trace-timeline {
  /* 上方已有「追溯结果」标题，隐藏组件自带标题，用法同 ListingDetail 仅传 nodes */
  :deep(.card-title) {
    display: none;
  }

  :deep(.audit-timeline-card) {
    margin-bottom: 0;
    padding: 0;
  }
}

.trace-load-status {
  padding: 12px 0 4px;
  color: #8c8c8c;
  font-size: 12px;
  line-height: 20px;
  text-align: center;
}
</style>
