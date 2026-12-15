<!--
  标题：         demoIndex.vue
  功能：         [demo测试页面]
  说明：         数据资源/数据产品查询列表页，包含多条件筛选、表格展示、分页、状态标签、详情弹窗功能
  当前版本：     1.6
  创建信息：     Created by  曹奇虎 on 2026-06-08
  修改记录：
  修改人：        曹奇虎
    - 2026-06-08：重构布局，移除全屏固定高度，解决路由切换页面被覆盖/消失问题
    - 2026-06-08：强化组件销毁逻辑，彻底清空数据与引用，杜绝DOM残留
    - 2026-06-08：完整还原原有定制样式，保证视觉和旧版一致
    - 2026-06-09：改造逻辑，改为点击查询按钮才执行筛选+接口请求，移除实时computed筛选
  修改人：        沈鑫
    - 2026-11-09：分页器统一固定底部：根容器套用 fixed-pagination-page、卡片套用 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
 -->
<template>
  <!-- fixed-pagination-page：全局公共规范，页面纵向 flex，分页器固定底部 -->
  <div class="p-2 fixed-pagination-page">
    <!-- 查询条件卡片 -->
    <el-card class="query-card" shadow="never">
      <el-form :model="queryParams" class="query-form" label-width="72px" data-page-query-form>
        <el-row :gutter="20">
          <el-col :span="6">
            <el-form-item label="数据资源">
              <el-input v-model="queryParams.dataSource" class="query-item-width" clearable placeholder="请输入数据资源名称" />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="数据产品">
              <el-input v-model="queryParams.dataProduct" class="query-item-width" clearable placeholder="请输入数据产品名称" />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="提供方">
              <el-input v-model="queryParams.productSource" class="query-item-width" clearable placeholder="请输入数据产品标识码" />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="行业分类">
              <el-select v-model="queryParams.industry" class="query-item-width" clearable placeholder="请选择行业分类">
                <el-option v-for="item in industryOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20" class="second-row">
          <el-col :span="6">
            <el-form-item label="支付方式">
              <el-select v-model="queryParams.paymentType" class="query-item-width" clearable placeholder="请选择交付方式">
                <el-option v-for="item in paymentOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="订单状态">
              <el-select v-model="queryParams.status" class="query-item-width" clearable placeholder="请选择订单状态">
                <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="4">
            <el-form-item label="创建时间">
              <el-date-picker
                v-model="queryParams.createTime"
                class="query-date-picker"
                type="daterange"
                format="YYYY-MM-DD"
                value-format="YYYY-MM-DD"
                start-placeholder="开始时间"
                end-placeholder="结束时间"
                range-separator="-"
                clearable
                @change="handleDateChange"
              />
            </el-form-item>
          </el-col>
          <el-col :span="2"> </el-col>
          <el-col :span="6" class="page-actions-col page-actions-right">
            <el-form-item label-width="0" class="page-actions query-actions page-actions-right">
              <el-button type="primary" icon="Search" :loading="loading" @click="handleSearch">查询</el-button>
              <el-button type="primary" plain icon="Refresh" @click="handleReset">重置</el-button>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <!-- 表格列表卡片 -->
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="table-card fixed-pagination-card" shadow="never">
      <!-- height=100%：启用表格内部滚动，配合 flex:1 占满卡片剩余空间 -->
      <el-table :data="tableList" class="order-table" row-key="id" height="100%" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="42" fixed="left" />
        <el-table-column type="index" label="序号" width="55" fixed="left" />
        <el-table-column prop="dataSource" label="数据资源" min-width="160" show-overflow-tooltip />
        <el-table-column prop="dataProduct" label="数据产品" min-width="140" show-overflow-tooltip />
        <el-table-column prop="productSource" label="提供方" min-width="140" show-overflow-tooltip>
          <template #header>
            <div class="table-header">
              <span>提供方</span>
              <span class="sort-text">排序</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="industry" label="行业分类名称" min-width="130" />
        <el-table-column prop="digitalContractNo" show-overflow-tooltip label="数字合约标识" min-width="160" />
        <el-table-column prop="paymentType" label="交付方式" min-width="110" />
        <el-table-column prop="status" label="状态" min-width="130">
          <template #default="{ row }">
            <span class="status-dot" :class="`status-dot-${row.status}`"></span>
            <span class="status-text" :class="`status-text-${row.status}`">
              {{ getStatusText(row.status) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="160" />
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
import { ref, reactive, onUnmounted } from 'vue';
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
  // allData.value = Array.from({ length: 12 }, (_, idx) => {
  //   const pay = paymentOptions[idx % paymentOptions.length];
  //   const stat = statusOptions[idx % statusOptions.length].value;
  //   const industry = industryOptions[idx % industryOptions.length];
  //   return {
  //     id: idx + 1,
  //     dataSource: `643454387f3769064a0610${String(idx + 1).padStart(2, '0')}...`,
  //     dataProduct: '产品名称4387f376906',
  //     productSource: 'XXXxxXxx公司连接器',
  //     industry,
  //     digitalContractNo: '8491440300708463333',
  //     paymentType: pay,
  //     status: stat,
  //     createTime: '2025-12-11 00:49:20'
  //   };
  // });
};

// 本地筛选逻辑（纯前端模拟）
const filterLocalData = () => {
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

// 日期变化：转换为接口需要的开始/结束时间
const handleDateChange = (val?: string[]) => {
  if (val && val.length === 2) {
    queryParams.params = {
      startTime: `${val[0]} 00:00:00`,
      endTime: `${val[1]} 23:59:59`
    };
    return;
  }

  queryParams.params = {
    startTime: '',
    endTime: ''
  };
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
  handleDateChange(queryParams.createTime);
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
/* page-query-card-fix: 消除查询卡竖向滚动条（不改公共样式） */
:deep(.query-card.el-card),
.query-card.el-card {
  padding: 0 !important;
  height: auto !important;
  overflow: visible !important;
}

:deep(.query-card > .el-card__body) {
  overflow: visible !important;
}

/* 纯 div 查询容器：仅去掉 overflow-x 引发的竖向滚动条，保留全局 16px 内边距 */
div.query-card:not(.el-card) {
  overflow: visible !important;
}

/* el-card 去掉误加的根 padding 后，由 form 承担 16px 内边距 */
:deep(.query-card.el-card .query-form),
.query-card.el-card .query-form {
  padding: 16px;
  box-sizing: border-box;
  overflow: visible !important;
}

:deep(.query-card .el-form-item__label),
.query-card :deep(.el-form-item__label) {
  height: 34px !important;
  line-height: 34px !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}


/* 外层容器：自适应高度，不遮挡其他页面，保留原有内边距 */
.container {
  padding: 24px;
  background: #fff;
  width: 100%;
  box-sizing: border-box;
}

/* 输入/选择器统一宽度 */
.query-item-width {
  width: 220px !important;
}

/* 卡片基础样式 */
.query-card,
.table-card {
  border: 0;
  border-radius: 8px;
  // box-shadow: 0 8px 22px rgba(20, 46, 92, 0.04);
}

/* 日期选择器样式 */
.query-date-picker {
  width: 220px !important;
  --el-date-editor-width: 220px;
  --el-date-editor-daterange-width: 220px;
  --el-date-editor-datetimerange-width: 220px;
}

/* 表格卡片内边距 */
.table-card {
  :deep(.el-card__body) {
    padding: 0;
  }
}

/* 表格全套样式还原 */
.order-table {
  color: #334155;
  font-size: 13px;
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
  width: 6px;
  height: 6px;
  margin-right: 8px;
  vertical-align: middle;
  border-radius: 50%;
}
.status-dot-pending,
.status-dot-opening {
  background: #1f78a5;
}
.status-dot-signing {
  background: #0c9da9;
}
.status-dot-opened {
  background: #2f6f87;
}

.status-text-pending,
.status-text-opening {
  color: #1d5f82;
}
.status-text-signing {
  color: #0c9da9;
}
.status-text-opened {
  color: #2f6f87;
}
</style>
