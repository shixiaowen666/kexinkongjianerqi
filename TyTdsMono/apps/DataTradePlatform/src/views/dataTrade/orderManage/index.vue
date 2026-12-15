<!--
  标题：      index.vue
  功能：      订单管理
  说明：      包含多条件筛选、列表分页、订单状态展示、详情操作
  当前版本：   1.2
  开发信息：   Created by 李杰 2026-06-11
  修改记录：
  修改人：        曹奇虎
    -  2026-06-11：参考连接器认证模块完成订单管理列表与 API 接入结构
  修改人：        郭旭东
    -  2026-06-29：按原型图调整搜索区域与表格展示项
  修改人：       周鹤松
    -  2026-07-01 列表筛选区域按大屏4列，小屏3列优化
  修改人：       李杰
    -  2026-07-18：根据OpenAPI文档修正字段映射，更新订单状态枚举，修复数组参数序列化
    -  2026-07-18：代码规范整改，移除Mock数据，优化错误处理
    -  2026-07-18：对接服务费调整接口
    -  2026-07-24：优化审核按钮显示逻辑，兼容isCurrent不同类型，临时移除权限检查
  修改人：        郭旭东
    -  2026-08-14：查询区改用 PageQueryForm
    -  2026-10-22：检索框与列表「数据产品」改为「产品名称」
  修改人：        沈鑫
    -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动，移除页内重复的卡片 flex 样式
-->
<template>
  <div class="list-page list-page--split" :class="{ 'is-sidebar-collapsed': sidebarCollapsed }">
    <IndustryCategorySidebar
      ref="industrySidebarRef"
      v-model="selectedIndustries"
      v-model:collapsed="sidebarCollapsed"
      auto-fetch
      variant="page"
      :expand-gutter="16"
      :max-level="1"
      @change="handleIndustryChange"
      @loaded="handleIndustryOptionsLoaded"
    />

    <div class="main-content">
      <PageQueryForm
        :model="queryParams"
        :fields="queryFields"
        :loading="loading"
        label-width="70px"
        input-background="#f7f8fa"
        reset-button-type="primary"
        :actions-inline="true"
        :reset-fields-on-reset="false"
        @search="handleSearch"
        @reset="handleReset"
      />

      <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
      <el-card class="table-card fixed-pagination-card" shadow="never">
        <el-table
          v-loading="loading"
          :data="tableList"
          border
          class="order-table"
          row-key="orderId"
          height="100%"
          @selection-change="handleSelectionChange"
        >
          <el-table-column prop="orderNo" label="订单编号" min-width="120" fixed="left" show-overflow-tooltip>
            <template #default="{ row }">{{ row.orderNo || '无' }}</template>
          </el-table-column>
          <el-table-column prop="productName" label="产品名称" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ row.productName || '无' }}</template>
          </el-table-column>
          <el-table-column prop="sellerCompanyName" label="提供方" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.sellerCompanyName || '无' }}</template>
          </el-table-column>
          <el-table-column prop="industryCatName" label="行业分类名称" min-width="130" show-overflow-tooltip>
            <template #default="{ row }">{{ row.industryCatName || '无' }}</template>
          </el-table-column>
          <el-table-column prop="digitalContractNo" label="数字合约标识" min-width="160" show-overflow-tooltip>
            <template #default="{ row }">
              <span v-if="!row.traderOrderContractVo?.contractNo">无</span>
              <el-link v-else type="primary" :underline="false" @click="viewContractDetail(row.traderOrderContractVo.contractNo)">
                {{ row.traderOrderContractVo.contractNo }}
              </el-link>
            </template>
          </el-table-column>
          <el-table-column label="交付方式" min-width="100" show-overflow-tooltip>
            <template #default="{ row }">
              {{ getDeliveryMethodText(row.deliveryMethod) }}
            </template>
          </el-table-column>
          <el-table-column label="订单类型" min-width="100" show-overflow-tooltip>
            <template #default="{ row }">
              {{ getOrderTypeText(row.orderType) }}
            </template>
          </el-table-column>
          <el-table-column prop="totalAmount" label="订单金额" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">{{ formatAmount(row.totalAmount) }}</template>
          </el-table-column>
          <el-table-column label="付款方式" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.paymentMethodLabel || getPaymentMethodText(row.paymentMethod) }}
            </template>
          </el-table-column>
          <el-table-column prop="sellerFeeAmount" label="提供方服务费" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">{{ formatAmount(row.sellerFeeAmount) }}</template>
          </el-table-column>
          <el-table-column prop="buyerFeeAmount" label="使用方服务费" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">{{ formatAmount(row.buyerFeeAmount) }}</template>
          </el-table-column>
          <el-table-column label="订单状态" min-width="140" align="center" show-overflow-tooltip>
            <template #default="{ row }">
              <dict-tag :options="order_status" :value="row.orderStatus" />
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="创建时间" width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.createTime || '无' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right" align="center">
            <template #default="{ row }">
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
              <el-button v-if="canConfigServiceFee(row)" type="primary" link @click="handleServiceFeeConfig(row)">服务费配置</el-button>
              <el-button v-if="canRevokeOrder(row)" type="primary" link @click="handleRevoke(row)">撤销</el-button>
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

      <ServiceFeeConfigDialog v-model="serviceFeeDialogVisible" :order="currentActionOrder" @submit="handleServiceFeeSubmit" />
    </div>
  </div>
</template>

<script lang="ts" setup name="DataTradeOrderManage">
import { reactive, ref, onMounted, h, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import { useUserStore } from '@/store/modules/user';
import { listDataTradeOrder, type TraderOrderVo } from '@/api/dataTrade/order';
import { adjustServiceFee, adjustBillServiceFee } from '@/api/dataTrade/orderAudit';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import ServiceFeeConfigDialog from './components/ServiceFeeConfigDialog.vue';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { OrderStatus } from '@/enums/orderStatus';
import { useOrderDict } from '@/composables/useOrderDict';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const router = useRouter();
const userStore = useUserStore();
const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();

const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};

// ==================== 字典数据（使用 composable）====================
const { delivery_type, order_status, order_type, payment_method, getDeliveryMethodText, getOrderTypeText, getPaymentMethodText } = useOrderDict();

// 交付方式选项
const deliveryMethodOptions = delivery_type;
// 订单状态选项
const statusOptions = order_status;
// 订单类型选项
const orderTypeOptions = order_type;
// 付款方式选项
const paymentMethodOptions = payment_method;

type OptionValue = number | '';

interface QueryParam {
  orderNo: string;
  providerKeyword: string;
  productKeyword: string;
  deliveryMethod: OptionValue;
  orderType: string | '';
  paymentMethod: string | '';
  shelfTime: string[];
  orderStatus: OptionValue;
  beginCreateTime: string;
  endCreateTime: string;
  pageNum: number;
  pageSize: number;
}

const initQuery = (): QueryParam => ({
  orderNo: '',
  providerKeyword: '',
  productKeyword: '',
  deliveryMethod: '',
  orderType: '',
  paymentMethod: '',
  shelfTime: [],
  orderStatus: '',
  beginCreateTime: '',
  endCreateTime: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'orderNo', label: '订单编号', type: 'input', placeholder: '请输入订单编号' },
  { prop: 'productKeyword', label: '产品名称', type: 'input', placeholder: '请输入产品名称/标识码' },
  { prop: 'providerKeyword', label: '提供方', type: 'input', placeholder: '请输入提供方名称/标识码' },
  { prop: 'deliveryMethod', label: '交付方式', type: 'select', options: deliveryMethodOptions.value, placeholder: '请选择交付方式' },
  { prop: 'orderType', label: '订单类型', type: 'select', options: orderTypeOptions.value, placeholder: '请选择订单类型' },
  { prop: 'paymentMethod', label: '付款方式', type: 'select', options: paymentMethodOptions.value, placeholder: '请选择付款方式' },
  { prop: 'orderStatus', label: '订单状态', type: 'select', options: statusOptions.value, placeholder: '请选择订单状态' },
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
]);
const tableList = ref<TraderOrderVo[]>([]);
const selectedRows = ref<TraderOrderVo[]>([]);
const total = ref(0);
const loading = ref(false);
const serviceFeeDialogVisible = ref(false);
const currentActionOrder = ref<TraderOrderVo | null>(null);

/**
 * 格式化金额显示
 * @param value 金额数值（单位：元）
 * @returns 格式化后的金额字符串，如：¥1,234.56
 * @description 金额保留两位小数，千分位分隔，未传值时返回 '无'
 */
const formatAmount = (value?: number | string) => {
  if (value === undefined || value === null || value === '') return '无';
  const num = Number(value);
  if (Number.isNaN(num)) return `¥ ${String(value)}`;
  return `¥ ${num.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

/**
 * 构建查询参数
 */
const buildQueryParams = () => {
  return {
    ...queryParams,
    industryCatCodes: selectedIndustries.value.length ? selectedIndustries.value : undefined
  };
};

/**
 * 加载订单列表数据
 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const params = buildQueryParams();
    const res = await listDataTradeOrder(params);

    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } catch (error) {
    console.error('订单列表查询失败:', error);
    ElMessage.error('订单列表查询失败');
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/**
 * 处理日期范围变化
 * @param val 日期范围数组 [开始日期, 结束日期]
 * @description 将日期范围转换为带时分秒的查询参数格式
 */
const handleDateChange = (val?: string[]) => {
  if (val && val.length === 2) {
    queryParams.beginCreateTime = `${val[0]} 00:00:00`;
    queryParams.endCreateTime = `${val[1]} 23:59:59`;
    return;
  }

  queryParams.beginCreateTime = '';
  queryParams.endCreateTime = '';
};

/**
 * 行业分类变化处理
 * @description 行业分类变更时，重置分页并重新查询订单列表
 */
const handleIndustryChange = () => {
  queryParams.pageNum = 1;
  selectedRows.value = [];
  loadTableData();
};

const handleSelectionChange = (rows: TraderOrderVo[]) => {
  selectedRows.value = rows;
};

/**
 * 查看订单详情
 * @param row 订单数据对象
 * @description 跳转到订单详情页面
 */
const openDetail = (row: TraderOrderVo) => {
  router.push(`/traOrderManage/orderDetail/${row.orderId}`);
};

/**
 * 查看数字合约详情
 * @param contractNo 合约标识
 * @description 跳转到数字合约详情页面
 */
const viewContractDetail = (contractNo: string) => {
  router.push(`/traOrderManage/digitalContractDetail/${contractNo}`);
};

/**
 * 判断是否可以配置服务费
 * @param row 订单数据对象
 * @returns 是否可以配置服务费
 * @description
 * 1. 优先判断 showAdjustServiceFee：如果为 true，直接显示按钮（预付款/按量计费）
 * 2. 如果 showAdjustServiceFee 为 false，再判断是否为全款订单（通过 billPaymentVoucherList）
 * 3. 全款订单：只看订单状态（签署合约中、合同签署中）
 */
const canConfigServiceFee = (row: TraderOrderVo) => {
  const hasCustomerManagerRole = userStore.roles.includes('khjl');
  if (!hasCustomerManagerRole) {
    return false;
  }

  const showAdjustServiceFee = (row as any).showAdjustServiceFee;
  const billList = (row as any).billPaymentVoucherList;
  const hasBillList = Array.isArray(billList);

  // 第1优先级：如果 showAdjustServiceFee 为 true，直接显示按钮（预付款/按量计费）
  if (showAdjustServiceFee === true) {
    return true;
  }

  // 第2优先级：showAdjustServiceFee 为 false，判断是否为全款订单
  // 后端文档：billPaymentVoucherList 仅预付款/按量计费返回，全款不返回
  if (!hasBillList) {
    // 没有 billPaymentVoucherList，说明是全款订单，看状态
    return row.orderStatus === OrderStatus.SigningContract || row.orderStatus === OrderStatus.ContractSigning;
  }

  // 有 billPaymentVoucherList 但 showAdjustServiceFee 为 false，说明是预付款/按量计费但不满足显示条件
  return false;
};

// 平台方可以对已发起服务费配置的订单进行撤销(有draftFeeId表示已发起)
const canRevokeOrder = (row: TraderOrderVo) => {
  // 注意：draftFeeId字段在TraderOrderVo类型定义中不存在，但后端实际会返回
  // 使用any临时处理类型问题，待后端API文档明确后应补充到类型定义中
  const isCorrectStatus = row.orderStatus === OrderStatus.SigningContract || row.orderStatus === OrderStatus.ContractSigning;
  const hasConfigured = !!(row as any).draftFeeId;
  return isCorrectStatus && hasConfigured;
};

/**
 * 打开服务费配置弹窗
 * @param row 订单数据对象
 * @description 显示服务费配置对话框，并判断订单类型
 */
const handleServiceFeeConfig = (row: TraderOrderVo) => {
  // 通过 showAdjustServiceFee 判断订单类型
  // showAdjustServiceFee=true 说明是预付款/按量计费订单（后端已判断）
  const showAdjustServiceFee = (row as any).showAdjustServiceFee;

  // 将订单类型信息附加到订单对象上，供子组件使用
  const orderWithType = {
    ...row,
    _isPeriodBasedOrder: showAdjustServiceFee === true // 标记：是否为预付款/按量计费订单
  };

  currentActionOrder.value = orderWithType as TraderOrderVo;
  serviceFeeDialogVisible.value = true;
};

const handleServiceFeeSubmit = async (payload: { order?: TraderOrderVo | null; form: Record<string, any> }) => {
  if (!payload.order) {
    ElMessage.error('订单信息不存在');
    return;
  }

  try {
    const { order, form } = payload;

    // 判断订单类型：预付款/按量计费 vs 全款
    const isPeriodBased = (order as any)._isPeriodBasedOrder === true;

    if (isPeriodBased) {
      // 预付款/按量计费：调用新接口
      if (!form.billingPeriodId) {
        ElMessage.error('请选择账期');
        return;
      }

      const params: any = {
        billId: Number(form.billingPeriodId),
        feeType: form.chargeType === 'rate' ? '1' : '2',
        buyerFeeAmount: Number(form.userFee),
        sellerFeeAmount: Number(form.providerFee),
        remark: form.remark || ''
      };

      // 按比例收取时，添加比例字段
      if (form.chargeType === 'rate') {
        params.buyerFeeProportion = Number(form.userFee);
        params.sellerFeeProportion = Number(form.providerFee);
      }

      await adjustBillServiceFee(params);
    } else {
      // 全款：调用旧接口
      const baseAmount = Number(order.totalAmount) || 0;

      const params: any = {
        orderId: String(order.orderId),
        feeType: form.chargeType === 'rate' ? '1' : '2',
        adjustExchangeRate: false,
        remark: form.remark || ''
      };

      // 按比例收取
      if (form.chargeType === 'rate') {
        const buyerProportion = Number(form.userFee);
        const sellerProportion = Number(form.providerFee);

        params.buyerFeeProportion = buyerProportion;
        params.sellerFeeProportion = sellerProportion;
        // 根据比例计算金额
        params.buyerFeeAmount = Math.round(baseAmount * (buyerProportion / 100));
        params.sellerFeeAmount = Math.round(baseAmount * (sellerProportion / 100));
      } else {
        // 自定义金额
        const buyerAmount = Number(form.userFee);
        const sellerAmount = Number(form.providerFee);

        params.buyerFeeAmount = buyerAmount;
        params.sellerFeeAmount = sellerAmount;
        // 根据金额计算比例
        params.buyerFeeProportion = baseAmount > 0 ? (buyerAmount / baseAmount) * 100 : 0;
        params.sellerFeeProportion = baseAmount > 0 ? (sellerAmount / baseAmount) * 100 : 0;
      }

      await adjustServiceFee(params);
    }

    ElMessage.success('服务费配置已提交');
    serviceFeeDialogVisible.value = false;
    loadTableData();
  } catch (error) {
    console.error('服务费配置失败:', error);
    // 后端已返回具体错误信息（如"该订单已有进行中的费率调整审批，请勿重复发起"），
    // 由全局拦截器统一提示，此处不再额外弹出"服务费配置失败"，避免重复提示
  }
};

const handleRevoke = async (row: TraderOrderVo) => {
  currentActionOrder.value = row;

  try {
    await ElMessageBox.confirm(
      h('div', { class: 'revoke-confirm-content' }, [h('div', { class: 'revoke-tip' }, '撤销后当前订单服务费配置流程将会终止，需重新提交。')]),
      '确定撤销服务费配置申请?',
      {
        customClass: 'revoke-confirm-message-box',
        confirmButtonText: '确认撤销',
        cancelButtonText: '取消',
        confirmButtonClass: 'revoke-submit-btn',
        cancelButtonClass: 'revoke-cancel-btn',
        showClose: true,
        closeOnClickModal: false,
        distinguishCancelAndClose: true,
        type: 'warning'
      }
    );

    // TODO: 接入撤销服务费配置申请接口后，在这里提交 currentActionOrder.value。
    ElMessage.success('撤销成功');
    loadTableData();
  } catch {
    currentActionOrder.value = null;
  }
};

/**
 * 执行订单列表查询
 * @description 点击查询按钮时触发，重置页码为第1页后发起请求
 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  selectedRows.value = [];
  handleDateChange(queryParams.shelfTime);
  loadTableData();
};

/**
 * 重置查询条件
 * @description 清空所有筛选条件、重置行业分类和日期范围，然后重新查询
 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  industrySidebarRef.value?.reset();
  handleDateChange(queryParams.shelfTime);
  selectedRows.value = [];
  loadTableData();
};

/**
 * 分页切换处理
 * @description 当用户切换页码或每页条数时触发
 */
const changePage = () => {
  selectedRows.value = [];
  loadTableData();
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.list-page.list-page--split {
  position: relative;

  &.is-sidebar-collapsed {
    gap: 0;
  }

  :deep(.industry-category-sidebar) {
    height: 100%;
  }
}

.main-content {
  /* 布局 */
  display: flex;
  flex-direction: column;

  /* 尺寸 */
  flex: 1;
  min-width: 0;
  min-height: 0;

  /* 样式 */
  overflow: hidden;
}

.query-card,
.table-card {
  border: 0;
  border-radius: 8px;
}

.query-card {
  flex-shrink: 0;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

.order-table {
  color: #334155;
  font-size: 13px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: #111827;
    font-weight: 600;
    background: #fbfcfe;
    white-space: nowrap;
  }

  :deep(.el-table__row) {
    height: 44px;
  }

  :deep(.el-table__body-wrapper td) {
    white-space: nowrap;
  }
}

/* 负数状态 */
:global(.revoke-confirm-message-box.el-message-box) {
  width: 420px;
  height: auto;
  padding: 26px 36px 28px;
  border-radius: 14px;
}

:global(.revoke-confirm-message-box .el-message-box__header) {
  padding: 0;
}

:global(.revoke-confirm-message-box .el-message-box__title) {
  justify-content: center;
}

:global(.revoke-confirm-message-box .el-message-box__title span) {
  color: #111827;
  font-size: 18px;
  font-weight: 700;
  line-height: 24px;
  display: flex;
  justify-content: center;
  align-items: center;
  text-align: center;
  margin-top: 30px;
}

:global(.revoke-confirm-message-box .el-message-box__title span::before) {
  display: none;
}

:global(.revoke-confirm-message-box .el-message-box__headerbtn) {
  top: 14px;
  right: 18px;
  width: 18px;
  height: 18px;
}

:global(.revoke-confirm-message-box .el-message-box__headerbtn .el-icon) {
  display: inline-flex;
  color: #c0c4cc;
  font-size: 14px;
}

:global(.revoke-confirm-message-box .el-message-box__content) {
  margin-top: 8px;
  padding: 0;
}

:global(.revoke-confirm-message-box .el-message-box__status) {
  display: none;
}

:global(.revoke-confirm-message-box .el-message-box__message) {
  width: 100%;
  height: auto;
  padding: 0;
}

:global(.revoke-confirm-message-box .el-message-box__message p) {
  padding-left: 0;
  text-align: center;
}

:global(.revoke-confirm-message-box .revoke-confirm-content) {
  text-align: center;
}

:global(.revoke-confirm-message-box .revoke-tip) {
  color: #c9302c;
  font-size: 14px;
  font-weight: 500;
  line-height: 18px;
}

:global(.revoke-confirm-message-box .el-message-box__btns) {
  display: flex;
  justify-content: center;
  gap: 46px;
  padding-top: 34px;
}

:global(.revoke-confirm-message-box .revoke-cancel-btn),
:global(.revoke-confirm-message-box .revoke-submit-btn) {
  width: 72px;
  height: 28px !important;
  min-height: 28px !important;
  padding: 0 !important;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
}

:global(.revoke-confirm-message-box .revoke-cancel-btn) {
  color: #3575e6;
  background: #f3f7ff;
  border-color: #f3f7ff;
}

:global(.revoke-confirm-message-box .revoke-cancel-btn span) {
  color: #3575e6 !important;
}

:global(.revoke-confirm-message-box .revoke-submit-btn) {
  background: #c9302c;
  border-color: transparent !important;
}
</style>
