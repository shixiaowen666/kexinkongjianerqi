<!--
  标题：         index.vue
  功能：         评价管理页面
  说明：         包含多条件筛选、表格展示、分页、详情弹窗功能，支持删除评价
  当前版本：     1.2
  创建信息：     Created by  黄斌斌 on 2026-06-10
  修改记录：     2026-06-10  黄斌斌  创建文件
  修改记录：     2026-07-10  姚磊  接口联调
  修改人：        郭旭东
    - 2026-08-14：查询区改用 PageQueryForm
  修改人：       沈鑫
    - 2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
 -->

<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      input-background="#f7f8fa"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="table-card fixed-pagination-card" shadow="never">
      <el-table v-loading="loading" :data="tableList" class="data-table" row-key="id" height="100%">
        <el-table-column type="index" label="编号" width="80">
          <template #default="{ $index }">
            <span class="serial-num">{{ String($index + 1).padStart(2, '0') }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="productNo" label="关联订单" min-width="150" align="left" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.productNo) }}</template>
        </el-table-column>
        <el-table-column prop="productName" label="产品名称" min-width="270" align="left" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.productName) }}</template>
        </el-table-column>
        <el-table-column prop="dataProvider" label="提供方名称" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.dataProvider) }}</template>
        </el-table-column>
        <el-table-column label="评分" width="240">
          <template #default="{ row }">
            <div class="score-tag" :class="getScoreClass(row.score)">
              <el-rate v-model="row.score" disabled :colors="['#FF9900', '#FF9900', '#FF9900']" void-color="#C0C4CC" :max="5" />
              <span class="score-text">{{ row.score }} 分</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="评价内容" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.content) }}</template>
        </el-table-column>
        <el-table-column prop="commentTime" label="评价时间" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.commentTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="changePage"
      />
    </el-card>

    <ReviewDetails ref="reviewDetailsRef" />
  </div>
</template>

<script setup lang="ts" name="EvaluateManage">
import { ref, reactive, onMounted, onUnmounted } from 'vue';
import ReviewDetails from './ReviewDetails.vue';
import { listComment } from '@/api/userCenter/evaluateManage';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

/** 空值占位文本（列表字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 单元格文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

interface TableRow {
  id: number | string;
  productNo: string;
  productName: string;
  dataProvider: string;
  score: number;
  content: string;
  commentTime: string;
}

interface QueryParam {
  productName: string;
  dataProvider: string;
  gradeLevel: number | undefined;
  startDate: string;
  endDate: string;
  pageNum: number;
  pageSize: number;
  shelfTime: string[];
}

const evaluateTypeOptions = [
  { label: '差评（1-2星）', value: 1 },
  { label: '中评（3星）', value: 2 },
  { label: '好评（4-5星）', value: 3 }
];

const queryFields: PageQueryFieldConfig[] = [
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'dataProvider', label: '提供方', type: 'input', placeholder: '请输入提供方' },
  { prop: 'gradeLevel', label: '评价类型', type: 'select', options: evaluateTypeOptions, placeholder: '请选择评价类型' },
  {
    prop: 'shelfTime',
    label: '创建时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
];

const initQuery = (): QueryParam => ({
  productName: '',
  dataProvider: '',
  gradeLevel: undefined,
  startDate: '',
  endDate: '',
  pageNum: 1,
  pageSize: 10,
  shelfTime: []
});

const queryParams = reactive<QueryParam>(initQuery());
const tableList = ref<TableRow[]>([]);
const total = ref(0);
const loading = ref(false);
const reviewDetailsRef = ref<InstanceType<typeof ReviewDetails> | null>(null);

const mapRow = (item: Record<string, any>): TableRow => ({
  id: item.id ?? item.commentId,
  productNo: item.productNo ?? '',
  productName: item.productName ?? '',
  dataProvider: item.dataProvider ?? '',
  score: Number(item.score ?? item.grade ?? 0),
  content: item.content ?? item.commentContent ?? '',
  commentTime: item.commentTime ?? item.evaluateTime ?? item.createTime ?? ''
});

const buildListQuery = () => {
  const [startDate, endDate] = queryParams.shelfTime?.length === 2 ? queryParams.shelfTime : ['', ''];
  return {
    productName: queryParams.productName || undefined,
    dataProvider: queryParams.dataProvider || undefined,
    gradeLevel: queryParams.gradeLevel || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listComment(buildListQuery(), 'BuyerUser');
    tableList.value = (res.rows || []).map(mapRow);
    total.value = res.total ?? 0;
  } catch (err) {
    console.error('数据请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

const changePage = () => {
  loadTableData();
};

const handleDetail = (row: TableRow) => {
  reviewDetailsRef.value?.open(row);
};

const getScoreClass = (score: number) => {
  if (score >= 5) return 'score-excellent';
  if (score >= 4) return 'score-good';
  if (score >= 3) return 'score-average';
  return 'score-poor';
};

onMounted(() => {
  loadTableData();
});

onUnmounted(() => {
  tableList.value = [];
  Object.assign(queryParams, initQuery());
});
</script>

<style lang="scss" scoped>
.table-card {
  border: 0;
  border-radius: 2px;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

.data-table {
  color: #334155;
  font-size: 13px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: #111827;
    font-weight: 600;
    background: #fbfcfe;
  }

  :deep(.el-table__row) {
    height: 58px;
  }
}

.serial-num {
  font-size: 13px;
  color: #606266;
}

.score-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;

  :deep(.el-rate__icon) {
    font-size: 16px;
    margin-right: 2px;
  }

  .score-text {
    font-size: 13px;
    font-weight: 500;
  }

  &.score-excellent .score-text,
  &.score-good .score-text {
    color: #67c23a;
  }

  &.score-average .score-text {
    color: #e6a23c;
  }

  &.score-poor .score-text {
    color: #f56c6c;
  }
}
</style>
