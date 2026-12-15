<!--
  标题：         deliveryOrder/index.vue
  功能：         交付订单管理
  说明：         数据产品交付平台-交付订单管理列表页
  当前版本：     1.1
  创建信息：     Created by 郭旭东 on 2026-08-06
  修改记录：
  修改人：       沈鑫
    -  2026-11-21：当前节点列字典由 delivery_phase_status 改为 delivery_phase_status_zh
-->
<template>
  <div class="list-page">
    <!-- 查询条件区域 -->
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="120px"
      input-background="#f7f8fa"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    >
      <template #header>
        <!-- 顶部状态统计标签 -->
        <el-tabs v-model="activeStatus" class="status-tabs" @tab-change="switchStatusTab">
          <el-tab-pane v-for="item in statusTabList" :key="item.type" :name="item.type">
            <template #label>
              <span>{{ item.label }}</span>
              <span class="status-tab-count">{{ statusTotals[item.type] || 0 }}</span>
            </template>
          </el-tab-pane>
        </el-tabs>
      </template>
    </PageQueryForm>
    <!-- 表格区域 -->
    <el-card class="table-card" shadow="never">
      <el-table v-loading="loading" :data="tableData" border stripe style="width: 100%">
        <el-table-column type="index" label="序号" width="60" fixed="left" />
        <el-table-column prop="orderNo" label="订单编号" min-width="200" show-overflow-tooltip :formatter="tableFormatter" />
        <el-table-column prop="productName" label="数据产品名称" min-width="180" show-overflow-tooltip :formatter="tableFormatter" />
        <el-table-column prop="productNo" label="数据产品标识" min-width="150" show-overflow-tooltip :formatter="tableFormatter" />
        <el-table-column prop="sellerCompanyName" label="数据提供方" min-width="180" show-overflow-tooltip :formatter="tableFormatter" />
        <el-table-column prop="buyerName" label="数据需求方" min-width="160" show-overflow-tooltip :formatter="tableFormatter" />
        <el-table-column prop="contractNo" label="数字合约标识" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.contractNo" class="contract-no-text" @click="handleViewContract(row)">
              {{ row.contractNo }}
            </span>
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column prop="deliveryMethodName" label="交付方式" width="120" show-overflow-tooltip :formatter="tableFormatter" />
        <el-table-column label="当前节点" width="140" align="left" show-overflow-tooltip>
          <template #default="{ row }">
            <!-- 使用 delivery_phase_status_zh 字典展示交付阶段中文文案 -->
            <dict-tag :options="delivery_phase_status_zh" :value="row.deliveryPhaseName" />
          </template>
        </el-table-column>
        <el-table-column label="状态" width="160" align="left" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag :options="order_status" :value="row.orderStatus" />
          </template>
        </el-table-column>
        <el-table-column prop="updateTime" label="更新时间" min-width="160" show-overflow-tooltip :formatter="tableFormatter" />
        <el-table-column label="操作" width="180" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleDetail(row)">详情</el-button>
            <el-button link type="primary" @click="handleEndManage(row)">结算账单</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <pagination v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getTableData" />
    </el-card>

    <!-- 结算账单弹框 -->
    <SettlementBillDialog v-model="settlementBillDialogVisible" :order-id="currentOrderId" />
  </div>
</template>

<script lang="ts" setup name="DeliveryOrder">
import { reactive, ref, onMounted, computed, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import { listDeliveryOrder, getDeliveryOrderStatistics } from '@/api/deliveryOrder';
import type { DeliveryOrderQuery, DeliveryOrderVO } from '@/api/deliveryOrder/types';
import { useOrderDict } from '@/composables/useOrderDict';
import SettlementBillDialog from './components/SettlementBillDialog.vue';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;

// 字典数据
// delivery_phase_status：交付阶段字典（用于顶部状态 Tab）
// delivery_phase_status_zh：交付阶段中文文案字典（用于表格当前节点列）
const { delivery_phase_status } = toRefs<any>(proxy?.useDict('delivery_phase_status'));
const { delivery_phase_status_zh } = toRefs<any>(proxy?.useDict('delivery_phase_status_zh'));
const { order_status } = useOrderDict();

/** 表格列空值格式化 */
const tableFormatter = (_row: any, _column: any, cellValue: any) => {
  return cellValue == null || cellValue === '' ? '无' : String(cellValue);
};

// ==================== 顶部状态标签（从字典动态生成）====================
const statusTabList = computed(() => {
  if (!delivery_phase_status.value || delivery_phase_status.value.length === 0) {
    return [
      { type: 'all', label: '全部', total: 0, value: '0' },
      { type: 'pending', label: '交易中阶段', total: 0, value: '1' },
      { type: 'delivering', label: '交付中阶段', total: 0, value: '2' },
      { type: 'delivered', label: '交付完成', total: 0, value: '3' },
      { type: 'failed', label: '交付失败', total: 0, value: '4' }
    ];
  }

  return delivery_phase_status.value.map((item: any) => {
    let type = 'all';
    if (item.value === '1') type = 'pending';
    else if (item.value === '2') type = 'delivering';
    else if (item.value === '3') type = 'delivered';
    else if (item.value === '4') type = 'failed';

    return {
      type,
      label: item.label,
      total: 0,
      value: item.value
    };
  });
});

// 用于存储统计数据的响应式对象
const statusTotals = reactive({
  all: 0,
  pending: 0,
  delivering: 0,
  delivered: 0,
  failed: 0
});

const activeStatus = ref<string>('all');

// ==================== 查询参数（严格对应OpenAPI接口）====================
type DeliveryOrderQueryForm = DeliveryOrderQuery & { updateTimeRange?: [string, string] | null };

const initQueryParams = (): DeliveryOrderQueryForm => ({
  orderNo: undefined,
  productName: undefined,
  productNo: undefined,
  sellerCompanyName: undefined,
  deliveryMethod: undefined,
  contractNo: undefined,
  updateTimeStart: undefined,
  updateTimeEnd: undefined,
  updateTimeRange: null,
  orderStatus: undefined,
  phaseStatus: undefined,
  pageNum: 1,
  pageSize: 10
});
const queryParams = reactive<DeliveryOrderQueryForm>(initQueryParams());

// 查询字段配置（PageQueryForm）
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'orderNo', label: '订单编号', type: 'input', placeholder: '请输入订单编号' },
  { prop: 'productName', label: '数据产品名称', type: 'input', placeholder: '请输入数据产品名称' },
  { prop: 'productNo', label: '数据产品标识', type: 'input', placeholder: '请输入数据产品标识' },
  { prop: 'sellerCompanyName', label: '数据提供方', type: 'input', placeholder: '请输入数据提供方' },
  { prop: 'contractNo', label: '数字合约标识', type: 'input', placeholder: '请输入数字合约标识' },
  {
    prop: 'deliveryMethod',
    label: '交付方式',
    type: 'select',
    placeholder: '请选择交付方式',
    options: [
      { label: '文件传输', value: '01' },
      { label: '数据流传输', value: '02' },
      { label: 'API传输', value: '03' }
    ]
  },
  {
    prop: 'orderStatus',
    label: '状态',
    type: 'select',
    placeholder: '请选择状态',
    options: order_status?.value || []
  },
  {
    prop: 'updateTimeRange',
    label: '更新时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期'
  }
]);

/** 将 updateTimeRange 同步到 updateTimeStart / updateTimeEnd */
const syncUpdateTimeRange = () => {
  const range = queryParams.updateTimeRange;
  if (range && range.length === 2) {
    queryParams.updateTimeStart = range[0];
    queryParams.updateTimeEnd = range[1];
  } else {
    queryParams.updateTimeStart = undefined;
    queryParams.updateTimeEnd = undefined;
  }
};

const loading = ref(false);
const tableData = ref<DeliveryOrderVO[]>([]);
const total = ref(0);

// 结算账单弹框
const settlementBillDialogVisible = ref(false);
const currentOrderId = ref<string | number>('');

onMounted(() => {
  getTableData(true); // 初始加载时更新统计数据
});

// 获取数据列表
const getTableData = async (updateStats = false) => {
  loading.value = true;
  try {
    const params: Record<string, any> = { ...queryParams };
    // updateTimeRange 仅用于表单绑定，不透传接口
    delete params.updateTimeRange;
    // 移除空值（undefined、null、空字符串）
    Object.keys(params).forEach((key) => {
      if (params[key] === '' || params[key] === undefined || params[key] === null) {
        delete params[key];
      }
    });

    const res: any = await listDeliveryOrder(params);

    // 兼容两种返回结构：
    //   1) { rows, total }（拦截器已解包到最内层）
    //   2) { code, msg, data: { rows, total } }（外层还包了一层响应壳）
    const payload = res?.data && (res.data.rows !== undefined || res.data.total !== undefined) ? res.data : res;
    tableData.value = payload?.rows || [];
    total.value = payload?.total || 0;

    // 只在初始加载或重置时更新统计数量
    // 切换标签筛选时不更新统计数字，保持全量数据的统计
    if (updateStats) {
      await updateStatistics();
    }
  } catch {
    // 错误由拦截器统一处理
    tableData.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// 更新统计数据（调用独立的统计接口）
const updateStatistics = async () => {
  try {
    // 构建统计查询参数（排除 phaseStatus 和分页参数）
    const statsParams: Record<string, any> = {
      orderNo: queryParams.orderNo,
      productName: queryParams.productName,
      productNo: queryParams.productNo,
      sellerCompanyName: queryParams.sellerCompanyName,
      deliveryMethod: queryParams.deliveryMethod,
      contractNo: queryParams.contractNo,
      updateTimeStart: queryParams.updateTimeStart,
      updateTimeEnd: queryParams.updateTimeEnd,
      orderStatus: queryParams.orderStatus
      // 不传 phaseStatus，因为需要获取所有状态的统计
    };

    // 移除空值
    Object.keys(statsParams).forEach((key) => {
      if (statsParams[key] === '' || statsParams[key] === undefined || statsParams[key] === null) {
        delete statsParams[key];
      }
    });

    const statsRes: any = await getDeliveryOrderStatistics(statsParams);

    // axios拦截器已解包，数据在 statsRes.data 层级
    const data = statsRes.data || statsRes;

    // 更新 Tab 标签的统计数字
    // 注意：后端 totalCount 返回 string 类型，需转换为 number
    // 注意：交易中阶段使用 tradingCount 字段
    statusTotals.all = Number(data.totalCount) || 0;
    statusTotals.pending = data.tradingCount || 0; // 交易中阶段
    statusTotals.delivering = data.deliveringCount || 0;
    statusTotals.delivered = data.deliveredCount || 0;
    statusTotals.failed = data.failedCount || 0;
  } catch (error) {
    console.error('获取统计数据失败:', error);
    // 统计失败不影响主流程，只打印错误日志
  }
};

// 切换状态标签
const switchStatusTab = (type: string) => {
  activeStatus.value = type;

  // 清空之前的筛选条件
  queryParams.orderStatus = undefined;
  queryParams.phaseStatus = undefined;

  // 根据Tab类型设置对应的交付阶段筛选（从字典获取value）
  const currentTab = statusTabList.value.find((tab) => tab.type === type);
  if (currentTab && currentTab.value !== '0') {
    queryParams.phaseStatus = Number(currentTab.value);
  }
  // type === 'all' 时不设置筛选条件,显示全部

  queryParams.pageNum = 1;
  getTableData(false); // 切换标签时不更新统计数字
};

// 搜索
const handleSearch = () => {
  syncUpdateTimeRange();
  queryParams.pageNum = 1;
  getTableData(false); // 搜索时不更新统计数字
};

// 重置查询参数
const handleReset = () => {
  Object.assign(queryParams, initQueryParams());
  activeStatus.value = 'all';
  syncUpdateTimeRange();
  getTableData(true); // 重置时更新统计数字
};

// 查看详情
const handleDetail = (row: DeliveryOrderVO) => {
  router.push({
    path: `/deliveryOrderDetail/detail/${row.orderId}`,
    query: {
      deliveryPhase: row.deliveryPhase || '',
      deliveryPhaseName: row.deliveryPhaseName || ''
    }
  });
};

// 结算账单
const handleEndManage = (row: DeliveryOrderVO) => {
  currentOrderId.value = row.orderId;
  settlementBillDialogVisible.value = true;
};

// 查看合约（对齐交付存证：按 contractNo 跳转数字合约详情页）
const handleViewContract = (row: DeliveryOrderVO) => {
  const contractNo = String(row.contractNo || '').trim();
  if (!contractNo) {
    ElMessage.warning('未找到关联数字合约');
    return;
  }
  router.push({ path: `/digitalContractDetail/${contractNo}`, query: { from: 'deliveryOrderManage' } });
};
</script>

<style lang="scss" scoped>
// 顶部状态标签
.status-tabs {
  display: flex;
  gap: 8px;
  .el-button {
    padding: 4px 16px;
    .count-num {
      margin-left: 6px;
      font-weight: 600;
    }
  }
}

.table-card {
  border: 0;
  border-radius: 8px;
  height: calc(100vh - 270px);
}

.pagination-wrap {
  padding-top: 8px;
}

// 表格统一样式
::deep(.el-table__header th) {
  background-color: #fbfcfe;
  font-weight: 600;
  white-space: nowrap;
}
::deep(.el-table__row) {
  height: 42px;
}
::deep(.el-table__body-wrapper td) {
  white-space: nowrap;
}

.status-tab-count {
  margin-left: 6px;
  color: #404040;
  font-size: 14px;
  font-weight: normal;
}

::deep(.el-tabs__item.is-active) .status-tab-count,
::deep(.el-tabs__item:hover) .status-tab-count {
  color: inherit;
}

/* 数字合约标识文本样式 */
.contract-no-text {
  color: #409eff;
  cursor: pointer;
}

.contract-no-text:hover {
  color: #66b1ff;
}

.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #1677ff;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 10px 28px;
  font-size: 16px;
}

.export-btn svg {
  display: block;
  width: 16px;
  height: 16px;
  margin-right: 4px;
}
</style>
