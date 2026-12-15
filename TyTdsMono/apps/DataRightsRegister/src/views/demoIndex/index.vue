<!--
  标题：         demoIndex.vue
  功能：         [demo测试页面]
  说明：         数据资源/数据产品查询列表页，包含多条件筛选、表格展示、分页、状态标签、详情弹窗功能
  当前版本：     1.5
  创建信息：     Created by  曹奇虎 on 2026-06-08
  修改记录：
  修改人：        曹奇虎
    - 2026-06-08：重构布局，移除全屏固定高度，解决路由切换页面被覆盖/消失问题
    - 2026-06-08：强化组件销毁逻辑，彻底清空数据与引用，杜绝DOM残留
    - 2026-06-08：完整还原原有定制样式，保证视觉和旧版一致
    - 2026-06-09：改造逻辑，改为点击查询按钮才执行筛选+接口请求，移除实时computed筛选
    - 2026-08-20：查询区改用 PageQueryForm
 -->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="72px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <!-- 表格列表卡片 -->
    <el-card class="table-card" shadow="never">
      <el-table :data="tableList" class="order-table" row-key="id" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="42" fixed="left" />
        <el-table-column type="index" label="序号" width="55" fixed="left" />
        <el-table-column label="数据资源" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.dataSource || '无' }}</template>
        </el-table-column>
        <el-table-column label="数据产品" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ row.dataProduct || '无' }}</template>
        </el-table-column>
        <el-table-column prop="productSource" label="产品来源" min-width="140" show-overflow-tooltip>
          <template #header>
            <div class="table-header">
              <span>产品来源</span>
              <span class="sort-text">排序</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="行业分类名称" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">{{ row.industry || '无' }}</template>
        </el-table-column>
        <el-table-column show-overflow-tooltip label="数字合约标识" min-width="160">
          <template #default="{ row }">{{ row.digitalContractNo || '无' }}</template>
        </el-table-column>
        <el-table-column label="交付方式" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.paymentType || '无' }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            <template v-if="row.status != null && row.status !== ''">
              <span class="status-dot" :class="`status-dot-${row.status}`"></span>
              <span class="status-text" :class="`status-text-${row.status}`">
                {{ getStatusText(row.status) }}
              </span>
            </template>
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.createTime || '无' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="90" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="openDetail(row)">详情</el-button>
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

    <!-- 详情弹窗 -->
    <DetailDialog ref="detailRef" />
  </div>
</template>

<script lang="ts" setup name="DemoIndex">
import { computed, ref, reactive, onUnmounted } from 'vue';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import DetailDialog from './DetailDialog.vue';
import { listDemo } from '@/api/demoIndex';

interface TableRow {
  id: number;
  dataSource: string;
  dataProduct: string;
  productSource: string;
  industry: string;
  digitalContractNo: string;
  paymentType: string;
  status: 'pending' | 'signing' | 'opening' | 'opened';
  createTime: string;
}

interface QueryParam {
  dataSource: string;
  dataProduct: string;
  productSource: string;
  industry: string;
  paymentType: string;
  status: string;
  createTime: string[];
  params: {
    startTime: string;
    endTime: string;
  };
  pageNum: number;
  pageSize: number;
}

const industryOptions = ['农、林、牧、渔业', '制造业'];
const paymentOptions = ['API交付', '文件交付', '数据流交付', '其他'];
const statusOptions = [
  { label: '待审核', value: 'pending' },
  { label: '数字合约签署中', value: 'signing' },
  { label: '待开通', value: 'opening' },
  { label: '已开通', value: 'opened' }
];

/** 查询区字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'dataSource', label: '数据资源', type: 'input', placeholder: '请输入数据资源名称' },
  { prop: 'dataProduct', label: '数据产品', type: 'input', placeholder: '请输入数据产品名称' },
  { prop: 'productSource', label: '产品来源', type: 'input', placeholder: '请输入数据产品标识码' },
  { prop: 'industry', label: '行业分类', type: 'select', placeholder: '请选择行业分类', options: industryOptions },
  { prop: 'paymentType', label: '支付方式', type: 'select', placeholder: '请选择交付方式', options: paymentOptions },
  { prop: 'status', label: '订单状态', type: 'select', placeholder: '请选择订单状态', options: statusOptions },
  {
    prop: 'createTime',
    label: '创建时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

// 初始化查询参数
const initQuery = (): QueryParam => ({
  dataSource: '',
  dataProduct: '',
  productSource: '',
  industry: '',
  paymentType: '',
  status: '',
  createTime: [],
  params: {
    startTime: '',
    endTime: ''
  },
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
// 表格当前页数据、总条数、全量数据、选中行、加载状态
const tableList = ref<TableRow[]>([]);
const total = ref(0);
const allData = ref<TableRow[]>([]);
const selectedRows = ref<TableRow[]>([]);
const loading = ref(false);
const detailRef = ref<InstanceType<typeof DetailDialog>>();

// 模拟初始全量数据（仅本地测试，对接接口后可移除）
const initMockData = () => {
  allData.value = Array.from({ length: 12 }, (_, idx) => {
    const pay = paymentOptions[idx % paymentOptions.length];
    const stat = statusOptions[idx % statusOptions.length].value;
    const industry = industryOptions[idx % industryOptions.length];
    return {
      id: idx + 1,
      dataSource: `643454387f3769064a0610${String(idx + 1).padStart(2, '0')}...`,
      dataProduct: '产品名称4387f376906',
      productSource: 'XXXxxXxx公司连接器',
      industry,
      digitalContractNo: '8491440300708463333',
      paymentType: pay,
      status: stat,
      createTime: '2025-12-11 00:49:20'
    };
  });
};

/** 从日期范围推导起止时间（拼时分秒） */
const syncDateParams = () => {
  const val = queryParams.createTime;
  if (val && val.length === 2) {
    queryParams.params = {
      startTime: `${val[0]} 00:00:00`,
      endTime: `${val[1]} 23:59:59`
    };
    return;
  }
  queryParams.params = { startTime: '', endTime: '' };
};

// 本地筛选逻辑（纯前端模拟）
const filterLocalData = () => {
  syncDateParams();
  return allData.value.filter((item) => {
    let match = true;
    if (queryParams.dataSource && !item.dataSource.includes(queryParams.dataSource)) match = false;
    if (queryParams.dataProduct && !item.dataProduct.includes(queryParams.dataProduct)) match = false;
    if (queryParams.productSource && !item.productSource.includes(queryParams.productSource)) match = false;
    if (queryParams.industry && item.industry !== queryParams.industry) match = false;
    if (queryParams.paymentType && item.paymentType !== queryParams.paymentType) match = false;
    if (queryParams.status && item.status !== queryParams.status) match = false;

    if (queryParams.params.startTime && queryParams.params.endTime) {
      const rowTime = item.createTime;
      if (rowTime < queryParams.params.startTime || rowTime > queryParams.params.endTime) match = false;
    }
    return match;
  });
};

// 加载列表数据（区分 本地模拟 / 真实接口）
const loadTableData = async () => {
  loading.value = true;
  try {
    // ========== 方式1：对接真实后端接口（推荐） ==========
    // const res = await listDemo(queryParams);
    // tableList.value = res.records;
    // total.value = res.total;

    // ========== 方式2：纯前端模拟筛选（本地调试用） ==========
    const filterList = filterLocalData();
    total.value = filterList.length;
    const start = (queryParams.pageNum - 1) * queryParams.pageSize;
    const end = start + queryParams.pageSize;
    tableList.value = filterList.slice(start, end);
  } catch (err) {
    console.error('数据请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// 获取状态文本
const getStatusText = (val: string) => {
  const target = statusOptions.find((v) => v.value === val);
  return target ? target.label : val;
};

// 表格多选
const handleSelectionChange = (rows: TableRow[]) => {
  selectedRows.value = rows;
};

// 打开详情
const openDetail = (row: TableRow) => {
  detailRef.value?.open(row);
};

// 查询：重置页码 + 加载数据
const handleSearch = () => {
  queryParams.pageNum = 1;
  selectedRows.value = [];
  loadTableData();
};

// 重置条件 + 重新查询
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  selectedRows.value = [];
  loadTableData();
};

// 分页切换：重新加载当前页数据
const changePage = () => {
  selectedRows.value = [];
  loadTableData();
};

// 页面初始化加载默认数据
initMockData();
loadTableData();

// 组件卸载 彻底清空 解决路由残留
onUnmounted(() => {
  allData.value = [];
  tableList.value = [];
  selectedRows.value = [];
  Object.assign(queryParams, initQuery());
});
</script>

<style lang="scss" scoped>
.order-table {
  color: #334155;
  font-size: 14px;
  // :deep(.el-table__header-wrapper th) {
  //   height: 48px;
  //   color: #1f2937;
  //   font-weight: 600;
  //   background: #fbfcfe;
  // }
  // :deep(.el-table__row) {
  //   height: 52px;
  // }
  // :deep(.el-table__row:nth-child(even)) {
  //   background: #fafafa;
  // }
  // :deep(.el-table__cell) {
  //   border-bottom: 0;
  // }
}

/* 自定义表头 */
.table-header {
  display: flex;
  align-items: center;
  gap: 4px;
}
.sort-text {
  font-size: 12px;
  color: #909399;
}

/* 状态圆点 + 文字样式 */
.status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 8px;
  vertical-align: middle;
  border-radius: 50%;
}

.status-text {
  font-size: 14px;
  vertical-align: middle;
}
.status-dot-pending,
.status-dot-opening {
  background: #ffbf36;
}
.status-dot-signing {
  background: #2fc0a8;
}
.status-dot-opened {
  background: #177fff;
}

.status-text-pending,
.status-text-opening {
  color: #ffbf36;
}
.status-text-signing {
  color: #2fc0a8;
}
.status-text-opened {
  color: #177fff;
}
</style>
