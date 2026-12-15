<!--
  标题：         index.vue
  功能：         订单管理页面
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-06-11
  修改记录：
  修改人：       李杰
    -  2026-07-16：对接卖方订单列表接口
    -  2026-07-18：集成卖方确认支付凭证功能
    -  2026-07-18：新增签署合同前确认合同信息弹框，优化合同签署流程
    -  2026-07-24：修复上传凭证弹框标题显示问题，支持待上传和重新上传的区分
    -  2026-07-31：修正数字合约签署逻辑，卖方无权限创建/编辑合约，改为提示通知买方操作
  修改人：       郭旭东
    -  2026-08-14：查询区改用 PageQueryForm
    -  2026-10-22：检索框与列表「数据产品」改为「产品名称」
  修改人：       沈鑫
    -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动，移除页内重复的卡片 flex 样式
 -->
<script setup lang="ts" name="MerchantOrderManagement">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import OrderReview from './components/OrderReview.vue';
import ConfirmPayment from './components/ConfirmPayment.vue';
import ConfirmContractDialog from './components/ConfirmContractDialog.vue';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { fetchSellerOrderList } from '@/api/merchantCenter/orderManage';
import type { TraderOrderQuery, TraderOrderVo } from '@/api/merchantCenter/orderManage/types';
import { openOrder, getContractSignGuide } from '@/api/dataManagement/orderManagement';
import { DIGITAL_CONTRACT_STATUS } from '@/api/dataManagement/orderManagement/types';
import { OrderStatus } from '@/enums/orderStatus';
import { useOrderDict } from '@/composables/useOrderDict';
import { oauthOutbound } from '@/api/oauth';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

interface QueryParam extends Omit<TraderOrderQuery, 'userType'> {
  productCode: string;
  shelfTime: string[];
}

// ==================== 字典数据（使用 composable）====================
const { delivery_type, order_status, order_type, payment_method, getDeliveryMethodText, getOrderTypeText, getPaymentMethodText } =
  useOrderDict();

const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();

const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};

const initQuery = (): QueryParam => ({
  orderNo: '',
  productKeyword: '',
  providerKeyword: '',
  productCode: '',
  deliveryMethod: '',
  orderType: '',
  paymentMethod: '',
  orderStatus: undefined,
  industryCatCodes: [],
  shelfTime: [],
  beginCreateTime: '',
  endCreateTime: '',
  orderByColumn: 'create_time',
  isAsc: 'desc',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
const tableList = ref<TraderOrderVo[]>([]);
const total = ref(0);
const loading = ref(false);
const orderReview = ref(null);
const confirmPayment = ref(null);
const router = useRouter();

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'orderNo', label: '订单编号', type: 'input', placeholder: '请输入订单编号' },
  { prop: 'productKeyword', label: '产品名称', type: 'input', placeholder: '请输入产品名称/标识' },
  { prop: 'providerKeyword', label: '使用方', type: 'input', placeholder: '请输入使用方名称/标识' },
  { prop: 'deliveryMethod', label: '交付方式', type: 'select', options: delivery_type.value, placeholder: '请选择交付方式' },
  { prop: 'orderType', label: '订单类型', type: 'select', options: order_type.value, placeholder: '请选择订单类型' },
  { prop: 'paymentMethod', label: '付款方式', type: 'select', options: payment_method.value, placeholder: '请选择付款方式' },
  { prop: 'orderStatus', label: '订单状态', type: 'select', options: order_status.value, placeholder: '请选择订单状态' },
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

// ==================== 确认合同信息弹框 ====================
const showConfirmContractDialog = ref(false);
const currentContractData = ref<any>({});

/**
 * 格式化金额显示
 * @param amount 金额数值（单位：元）
 * @returns 格式化后的金额字符串，如：¥1,234.56
 * @description 金额保留两位小数，千分位分隔，未传值时返回 '无'
 */
const formatAmount = (amount?: number) => {
  if (amount === undefined || amount === null) return '无';
  return `¥${amount.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

// 操作按钮配置（根据订单状态，使用枚举）
const getActions = (status: number, row: TraderOrderVo) => {
  const base = [{ label: '详情', action: 'detail' }];
  const isChargedExperienceOrder = String(row.orderType ?? '') === '2' && Number(row.totalAmount ?? 0) > 0;

  switch (status) {
    case OrderStatus.PendingReview: // 卖方审核中
      base.push({ label: '审核', action: 'audit' });
      break;
    case OrderStatus.SigningContract: // 数字合约签署中
      base.push({ label: '签署数字合约', action: 'sign_contract' });
      break;
    case OrderStatus.ContractSigning: // 合同签署中
      base.push({ label: '签署合同', action: 'sign_agreement' });
      break;
    case OrderStatus.WaitingVoucher: // 待上传凭证
      if (!isChargedExperienceOrder) {
        base.push({ label: '上传凭证', action: 'upload_voucher' });
      }
      break;
    case OrderStatus.VoucherRejected: // 凭证驳回（需要重新上传）
      if (!isChargedExperienceOrder) {
        base.push({ label: '上传凭证', action: 'upload_voucher' });
      }
      break;
    case OrderStatus.ConfirmingPayment: // 卖方确认凭证中
      base.push({ label: '确认凭证', action: 'confirm_voucher' });
      break;
    case OrderStatus.WaitingOpen: // 待开通
      base.push({ label: '开通', action: 'open' });
      break;
  }
  return base;
};

// 加载列表数据
const loadTableData = async () => {
  loading.value = true;
  try {
    // 构建请求参数
    const params: Omit<TraderOrderQuery, 'userType'> = {
      orderNo: queryParams.orderNo || undefined,
      productKeyword: queryParams.productKeyword || undefined,
      providerKeyword: queryParams.providerKeyword || undefined,
      deliveryMethod: queryParams.deliveryMethod || undefined,
      orderType: queryParams.orderType || undefined,
      paymentMethod: queryParams.paymentMethod || undefined,
      orderStatus: queryParams.orderStatus,
      industryCatCodes: selectedIndustries.value.length ? selectedIndustries.value : undefined,
      beginCreateTime: queryParams.shelfTime?.[0] ? `${queryParams.shelfTime[0]} 00:00:00` : undefined,
      endCreateTime: queryParams.shelfTime?.[1] ? `${queryParams.shelfTime[1]} 23:59:59` : undefined,
      orderByColumn: queryParams.orderByColumn,
      isAsc: queryParams.isAsc,
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    };

    const res = await fetchSellerOrderList(params);
    // 注意：使用any是因为API返回格式不统一，有时返回{data:{rows,total}}，有时直接返回{rows,total}
    // 待后端统一响应格式后应移除any，使用明确的类型定义
    const data = (res as any).data || res;
    tableList.value = data.rows || [];
    total.value = data.total || 0;
  } catch (err) {
    console.error('订单列表查询失败：', err);
    ElMessage.error('订单列表查询失败');
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/**
 * 执行订单列表查询
 * @description 点击查询按钮时触发，重置页码为第1页后发起请求
 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/**
 * 重置查询条件
 * @description 清空所有筛选条件、重置行业分类和日期范围，然后重新查询
 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  industrySidebarRef.value?.reset();
  loadTableData();
};

/**
 * 分页切换处理
 * @description 当用户切换页码或每页条数时触发
 */
const changePage = () => {
  loadTableData();
};

/**
 * 行业分类变化处理
 * @description 行业分类变更时，重置分页并重新查询订单列表
 */
const handleIndustryChange = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/**
 * 处理订单开通
 * @param row 订单数据对象
 * @description 卖方确认开通订单，需用户二次确认后执行
 */
const handleOpenOrder = async (row: TraderOrderVo) => {
  try {
    await ElMessageBox.confirm('温馨提示：点击确认，即可完成开通。', '订单开通', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    });

    // 调用订单开通接口
    await openOrder({
      orderId: row.orderId as number
    });

    ElMessage.success('开通成功');
    loadTableData();
  } catch (error) {
    // 用户取消或接口报错
    if (error !== 'cancel') {
      ElMessage.error(error?.msg || '开通失败');
    }
  }
};

/**
 * 处理签署数字合约
 * @param row 订单数据对象
 * @description 查询合约状态,根据状态决定后续操作
 */
const handleSignContract = async (row: TraderOrderVo) => {
  try {
    // 调用前置查询接口（传入卖方角色）
    const { data } = await getContractSignGuide(row.orderId, 'seller');

    // data为null表示合约不存在，卖方无权限创建，需通知买方
    if (data === null) {
      await ElMessageBox.confirm('数据合约由使用方创建，请通知使用方进行合约创建。', '信息提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      });
      return;
    }

    const { status } = data;

    // 草稿状态，卖方无权限编辑，需通知买方
    if (status === DIGITAL_CONTRACT_STATUS.DRAFT) {
      await ElMessageBox.confirm('当前合约处于草稿状态，请通知使用方完成合约创建。', '信息提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      });
      return;
    }

    // 协商中状态，使用 SSO 接口返回的 redirect_url 跳转
    if (status === DIGITAL_CONTRACT_STATUS.NEGOTIATING) {
      const redirectUrl = data.redirectUrl;
      if (redirectUrl) {
        await jumpToThirdPartyPlatform(redirectUrl);
      } else {
        ElMessage.error('获取协商页面地址失败');
      }
      return;
    }

    // 其他状态,提示用户
    const statusMap = {
      [DIGITAL_CONTRACT_STATUS.PENDING_BUYER_SIGN]: '待买方签署',
      [DIGITAL_CONTRACT_STATUS.FILED]: '已备案',
      [DIGITAL_CONTRACT_STATUS.PERFORMING]: '履行中',
      [DIGITAL_CONTRACT_STATUS.TERMINATED]: '已终止'
    };
    const statusText = statusMap[status] || status;
    ElMessage.info(`当前合约状态: ${statusText}`);
  } catch (error) {
    // 用户取消操作
    if (error === 'cancel') {
      return;
    }
    ElMessage.error(error?.msg || '操作失败');
  }
};

/**
 * 跳转到三方平台（使用 SSO 出站）
 * @param targetUrl 目标地址（协商页面地址等）
 * @description 调用 /system/oauth/outbound 接口，将 targetUrl 作为 redirect_uri 参数传入，获取 redirect_url 后跳转
 */
const jumpToThirdPartyPlatform = async (targetUrl: string) => {
  try {
    // 调用出站 SSO 接口
    const res = await oauthOutbound({
      client_code: 'jingdong_client_code', // 固定值：京东客户端编码
      redirect_uri: targetUrl // 目标地址
    });

    if (res?.data?.redirect_url) {
      // 使用返回的 redirect_url 进行跳转
      window.open(res.data.redirect_url, '_blank');
      ElMessage.success('正在跳转到签署平台...');
    } else {
      ElMessage.error('获取跳转地址失败');
    }
  } catch (error) {
    console.error('SSO 跳转失败:', error);
    ElMessage.error('跳转失败，请重试');
  }
};

/**
 * 查看数字合约详情
 * @param contractNo 合约标识
 * @description 跳转到数字合约详情页面
 */
const viewContractDetail = (contractNo: string) => {
  router.push(`/merOrderManage/digitalContractDetail/${contractNo}`);
};

/**
 * 行操作按钮点击处理
 * @param row 订单数据对象
 * @param action 操作类型：open-开通 | audit-审核 | sign_contract-签署数字合约 | sign_agreement-签署合同 | upload_voucher-上传凭证 | confirm_voucher-确认凭证 | detail-详情
 * @description 根据不同的操作类型执行相应的业务逻辑
 */
const handleAction = (row: TraderOrderVo, action: string) => {
  switch (action) {
    case 'open':
      handleOpenOrder(row);
      break;
    case 'audit':
      orderReview.value.open(row);
      break;
    case 'sign_contract':
      // 签署数字合约
      handleSignContract(row);
      break;
    case 'sign_agreement':
      // 签署合同 - 先打开确认合同信息弹框
      currentContractData.value = {
        orderId: row.orderId,
        orderNo: row.orderNo,
        productName: row.productName,
        contractNo: row.traderOrderAgreementVo?.contractNo || row.traderOrderContractVo?.contractNo,
        contractName: row.traderOrderAgreementVo?.contractName || row.traderOrderContractVo?.contractName,
        signType: row.signType || row.traderOrderAgreementVo?.signType,
        orderType: row.orderType, // 用于弹框内识别体验订单（=2 时付款方式仅允许全款）
        clientRole: 'MerchantUser' // 卖方
      };
      showConfirmContractDialog.value = true;
      break;
    case 'upload_voucher':
      // 上传凭证（服务费）- 跳转到上传支付凭证详情页
      router.push({
        path: `/merOrderManage/uploadPayment/${row.orderId}`,
        query: {
          reupload: row.orderStatus === OrderStatus.VoucherRejected ? 'true' : 'false'
        }
      });
      break;
    case 'confirm_voucher':
      // 确认凭证 - 需要传递审核单据信息（auditBills）
      // 从订单的auditBills中找到可以审核的凭证审核单据
      const voucherAuditBill = row.auditBills?.find((bill: any) => bill.canAudit === true && bill.isCurrent === '1');

      if (!voucherAuditBill) {
        ElMessage.warning('未找到可审核的凭证单据信息');
        console.warn('订单auditBills数据:', row.auditBills);
        break;
      }

      confirmPayment.value.open({
        orderId: String(row.orderId),
        orderNo: row.orderNo,
        productName: row.productName,
        buyer: row.buyerName,
        amount: formatAmount(row.totalAmount),
        remark: row.remark || '',
        uploadTime: row.updateTime,
        voucherName: '付款凭证.PDF',
        // 传递审核单据信息
        auditBillId: voucherAuditBill.id,
        auditBillTaskId: voucherAuditBill.currentTaskId
      });
      break;
    case 'detail':
      router.push({ path: '/merOrderManage/merchantOrderDetail', query: { id: row.orderId } });
      break;
    default:
      break;
  }
};

// 审核成功回调
const handleAuditSuccess = () => {
  loadTableData();
};

// 确认凭证成功回调
const handleConfirmSuccess = () => {
  loadTableData();
};

/**
 * 确认合同信息后跳转到签订合同详情页
 * @param formData 表单数据（包含合同金额、付款方式、合同有效期、签署方式）
 */
const handleContractConfirm = (formData: any) => {
  const signType = formData.signType;

  // 验证signType是否有效
  if (!signType || (signType !== '1' && signType !== '2')) {
    console.warn('signType未找到或无效:', signType, '原始数据:', formData);
    ElMessage.warning('合同签署方式未配置，请联系客服');
    return;
  }

  // signType: '1'-线上签署, '2'-线下签署
  const contractType = signType === '1' ? '线上合同' : '线下合同';

  // 解析合同有效期
  const periodMatch = formData.contractPeriod?.match(/(\d{4}-\d{2}-\d{2})\s*至\s*(\d{4}-\d{2}-\d{2})/);

  router.push({
    path: '/merOrderManage/SignContract',
    query: {
      orderId: String(formData.orderId || currentContractData.value.orderId),
      contractType: contractType,
      contractAmount: formData.contractAmount,
      paymentMethod: formData.paymentMethod,
      billingCycle: formData.billingCycle || '', // 传递出账周期，全款时为空
      contractPeriodStart: periodMatch ? periodMatch[1] : '',
      contractPeriodEnd: periodMatch ? periodMatch[2] : '',
      showTradeAgreement: '1'
    }
  });
};

// 页面初始化
onMounted(async () => {
  loadTableData();
});
</script>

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

      <!-- 表格列表卡片 -->
      <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
      <el-card class="table-card fixed-pagination-card" shadow="never">
        <el-table :data="tableList" class="data-table" row-key="orderId" height="100%">
          <el-table-column type="index" label="序号" width="55" align="center" fixed="left" />
          <el-table-column prop="orderNo" label="订单编号" min-width="140">
            <template #default="{ row }">
              <el-tooltip :content="row.orderNo" placement="top" :disabled="!row.orderNo">
                <span class="text-ellipsis">{{ row.orderNo || '无' }}</span>
              </el-tooltip>
            </template>
          </el-table-column>
          <el-table-column prop="productName" label="产品名称" min-width="210">
            <template #default="{ row }">
              <el-tooltip :content="row.productName" placement="top" :disabled="!row.productName">
                <span class="text-ellipsis">{{ row.productName || '无' }}</span>
              </el-tooltip>
            </template>
          </el-table-column>
          <el-table-column prop="industryCatName" label="行业分类" min-width="140">
            <template #default="{ row }">
              <el-tooltip :content="row.industryCatName" placement="top" :disabled="!row.industryCatName">
                <span class="text-ellipsis">{{ row.industryCatName || '无' }}</span>
              </el-tooltip>
            </template>
          </el-table-column>
          <el-table-column label="数字合约标识" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">
              <span v-if="!row.traderOrderContractVo?.contractNo">无</span>
              <el-link v-else type="primary" :underline="false" @click="viewContractDetail(row.traderOrderContractVo.contractNo)">
                {{ row.traderOrderContractVo.contractNo }}
              </el-link>
            </template>
          </el-table-column>
          <el-table-column prop="buyerName" label="使用方" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.buyerName || '无' }}</template>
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
          <el-table-column label="订单金额" min-width="110">
            <template #default="{ row }">
              {{
                row.totalAmount != null && row.totalAmount !== ''
                  ? `¥&nbsp;${Number(row.totalAmount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : '无'
              }}
            </template>
          </el-table-column>
          <el-table-column label="付款方式" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.paymentMethodLabel || getPaymentMethodText(row.paymentMethod) }}
            </template>
          </el-table-column>
          <el-table-column label="服务费金额" min-width="110">
            <template #default="{ row }">
              {{
                row.sellerFeeAmount != null && row.sellerFeeAmount !== ''
                  ? `¥&nbsp;${Number(row.sellerFeeAmount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : '无'
              }}
            </template>
          </el-table-column>
          <el-table-column label="状态" min-width="150">
            <template #default="{ row }">
              <dict-tag :options="order_status" :value="row.orderStatus" />
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="创建时间" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.createTime || '无' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="160" align="center" fixed="right">
            <template #default="{ row }">
              <span v-for="(action, idx) in getActions(row.orderStatus, row)" :key="action.action">
                <el-button type="primary" link @click="handleAction(row, action.action)">{{ action.label }}</el-button>
                <span v-if="idx < getActions(row.orderStatus, row).length - 1" class="action-sep"> </span>
              </span>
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
    </div>

    <OrderReview ref="orderReview" @success="handleAuditSuccess" />
    <ConfirmPayment ref="confirmPayment" @success="handleConfirmSuccess" />
    <!-- 确认合同信息弹窗 -->
    <ConfirmContractDialog v-model="showConfirmContractDialog" :contract-data="currentContractData" @confirm="handleContractConfirm" />
  </div>
</template>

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

/* 表格单元格内文本单行省略（订单编号、数据产品、行业分类等自定义 span 场景） */
.data-table :deep(.text-ellipsis) {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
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

.table-card {
  border: 0;
  border-radius: 4px;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

.data-table {
  color: #334155;
  font-size: 13px;
}

/* 负数状态 */
</style>

<style lang="scss">
/* 自定义消息框样式 - 修正按钮圆角 */
.custom-message-box {
  .el-message-box__btns {
    .el-button {
      border-radius: 4px !important;
    }
  }
}
</style>
