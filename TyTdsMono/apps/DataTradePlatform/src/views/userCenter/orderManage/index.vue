<!--
  标题：      orderManage.vue
  功能：      订单管理列表页（左侧行业分类+右侧检索表格分页）
  说明：      左侧行业分类、多条件检索、订单表格、分页、行内动态操作按钮
  当前版本：   1.4
  开发信息：   Created by 李杰 2026-06-11
  修改记录：
  修改人：        郭旭东
  -  2026-06-27：使用 IndustryCategorySidebar 公共组件替换 el-tree 行业分类
  -  2026-08-14：查询区改用 PageQueryForm
  修改人：        李杰
  -  2026-07-01: 调整表格的列宽
  -  2026-07-15: 对接真实订单列表接口，更新数据映射逻辑
  -  2026-07-18: 修复订单状态颜色不显示问题，使用数字状态码生成样式类
  -  2026-07-18: 支持重新上传凭证功能，显示驳回原因
  -  2026-07-18: 新增签署合同前确认合同信息弹框，优化合同签署流程
  -  2026-07-24: 修复上传凭证判断逻辑，只根据订单状态判断是否重新上传
  -  2026-10-22：检索框与列表「数据产品」改为「产品名称」
-->
<template>
  <div v-if="showType === 'list'" class="list-page list-page--split" :class="{ 'is-sidebar-collapsed': sidebarCollapsed }">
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

    <!-- 右侧主内容区域 -->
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
        @search="handleQuery"
        @reset="resetQuery"
      />

      <!-- 表格列表卡片 -->
      <el-card class="table-card" shadow="never">
        <el-table v-loading="loading" :data="tableList" class="data-table" row-key="orderId" border stripe height="100%">
          <el-table-column type="index" label="序号" width="60" fixed="left" />
          <el-table-column prop="orderNo" label="订单编号" width="150" show-overflow-tooltip>
            <template #default="{ row }">{{ row.orderNo || '无' }}</template>
          </el-table-column>
          <el-table-column prop="productName" label="产品名称" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ row.productName || '无' }}</template>
          </el-table-column>
          <el-table-column prop="sellerCompanyName" label="提供方" width="160" show-overflow-tooltip>
            <template #default="{ row }">{{ row.sellerCompanyName || '无' }}</template>
          </el-table-column>
          <el-table-column prop="industryCatName" label="行业分类" width="140" show-overflow-tooltip>
            <template #default="{ row }">{{ row.industryCatName || '无' }}</template>
          </el-table-column>
          <el-table-column label="数字合约标识" width="220" show-overflow-tooltip>
            <template #default="{ row }">
              <span v-if="!row.traderOrderContractVo?.contractNo">无</span>
              <el-link v-else type="primary" @click="contractPreview(row.traderOrderContractVo.contractNo)">
                {{ row.traderOrderContractVo.contractNo }}
              </el-link>
            </template>
          </el-table-column>
          <el-table-column label="交付方式" width="100" show-overflow-tooltip>
            <template #default="{ row }">
              {{ getDeliveryMethodText(row.deliveryMethod) }}
            </template>
          </el-table-column>
          <el-table-column label="订单类型" width="100" show-overflow-tooltip>
            <template #default="{ row }">
              {{ getOrderTypeText(row.orderType) }}
            </template>
          </el-table-column>
          <el-table-column label="订单金额" width="120" show-overflow-tooltip>
            <template #default="{ row }">
              {{
                row.totalAmount != null && row.totalAmount !== ''
                  ? `¥${Number(row.totalAmount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : '无'
              }}
            </template>
          </el-table-column>
          <el-table-column label="付款方式" width="110" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.paymentMethodLabel || getPaymentMethodText(row.paymentMethod) }}
            </template>
          </el-table-column>
          <el-table-column label="服务费金额" width="120" show-overflow-tooltip>
            <template #default="{ row }">
              {{
                row.buyerFeeAmount != null && row.buyerFeeAmount !== ''
                  ? `¥${Number(row.buyerFeeAmount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : '无'
              }}
            </template>
          </el-table-column>
          <el-table-column label="状态" width="160" show-overflow-tooltip>
            <template #default="{ row }">
              <dict-tag :options="order_status" :value="row.orderStatus" />
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="创建时间" width="160" show-overflow-tooltip>
            <template #default="{ row }">{{ row.createTime || '无' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="viewDetail(row)">详情</el-button>
              <el-button v-for="btn in getOperateBtns(row.orderStatus, row)" :key="btn.key" link type="primary" @click="handleOperate(btn.key, row)">
                {{ btn.label }}
              </el-button>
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
  </div>
  <DetailForm v-else-if="showType === 'detail'" @back="showType = 'list'" />
  <ContractPreview v-else-if="showType === 'preview'" @back="showType = 'list'" />
  <ContractSign v-else-if="showType === 'sign'" @back="showType = 'list'" />
  <!-- 评价弹窗组件 -->
  <EvaluateDialog v-model="evaluateDialogVisible" :order-info="currentOrderForEvaluate" @success="handleEvaluateSubmit" />
  <!-- 确认合同信息弹窗 -->
  <ConfirmContractDialog v-model="showConfirmContractDialog" :contract-data="currentContractData" @confirm="handleContractConfirm" />
</template>

<script lang="ts" setup name="OrderList">
import { reactive, ref, onMounted, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import DetailForm from './components/OrderDetail.vue';
import ContractPreview from './components/ContractPreview.vue';
import ContractSign from './components/ContractSign.vue';
import EvaluateDialog from './components/EvaluateDialog.vue';
import ConfirmContractDialog from './components/ConfirmContractDialog.vue';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import { fetchTraderOrderList } from '@/api/userCenter/orderManage';
import type { TraderOrderVo, TraderOrderQuery } from '@/api/userCenter/orderManage/types';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { getContractSignGuide, createDigitalContract } from '@/api/dataManagement/orderManagement';
import { cancelTraderOrder } from '@/api/userCenter/orderManage';
import { DIGITAL_CONTRACT_STATUS } from '@/api/dataManagement/orderManagement/types';
import { OrderStatus } from '@/enums/orderStatus';
import { useOrderDict } from '@/composables/useOrderDict';
import { oauthOutbound } from '@/api/oauth';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

// ==================== 类型定义 ====================
interface QueryParam {
  orderNo: string;
  dataProduct: string;
  productSource: string;
  deliveryType: string;
  orderType: string;
  paymentMethod: string;
  orderStatus: string;
  createTimeRange: string[] | null;
  pageNum: number;
  pageSize: number;
}

const router = useRouter();
const loading = ref(false);
const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();

const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};

// ==================== 字典数据（使用 composable）====================
const { delivery_type, order_status, order_type, payment_method, getDeliveryMethodText, getOrderTypeText, getPaymentMethodText } =
  useOrderDict();

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'orderNo', label: '订单编号', type: 'input', placeholder: '请输入订单编号' },
  { prop: 'dataProduct', label: '产品名称', type: 'input', placeholder: '请输入产品名称/标识' },
  { prop: 'productSource', label: '提供方', type: 'input', placeholder: '请输入提供方/标识' },
  { prop: 'deliveryType', label: '交付方式', type: 'select', options: delivery_type.value, placeholder: '请选择交付方式' },
  { prop: 'orderType', label: '订单类型', type: 'select', options: order_type.value, placeholder: '请选择订单类型' },
  { prop: 'paymentMethod', label: '付款方式', type: 'select', options: payment_method.value, placeholder: '请选择付款方式' },
  { prop: 'orderStatus', label: '订单状态', type: 'select', options: order_status.value, placeholder: '请选择订单状态' },
  {
    prop: 'createTimeRange',
    label: '创建时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

const evaluateDialogVisible = ref(false);
const currentOrderForEvaluate = ref<TraderOrderVo>({} as TraderOrderVo);
const showType = ref<'list' | 'detail' | 'preview' | 'sign'>('list');

/**
 * 查看数字合约详情
 * @param contractNo 合约标识
 * @description 跳转到数字合约详情页面
 */
const contractPreview = (contractNo: string) => {
  router.push(`/digitalContractDetail/${contractNo}`);
};

// ==================== 基础选项数据 ====================

/** 根据订单状态返回行操作按钮（使用枚举） */
const getOperateBtns = (statusCode: number, row: TraderOrderVo): Array<{ key: string; label: string }> => {
  switch (statusCode) {
    case OrderStatus.PendingReview: // 提供方待审核
      // 体验订单和正式订单在待审核状态下均允许买方主动取消
      return [{ key: 'cancel', label: '取消' }];
    case OrderStatus.SigningContract: // 签署合约中
      return [{ key: 'signContract', label: '签署数字合约' }];
    case OrderStatus.ContractSigning: // 合同签署中
      return [{ key: 'signAgreement', label: '签署合同' }];
    case OrderStatus.WaitingVoucher: // 待上传凭证
      return [{ key: 'uploadVoucher', label: '上传凭证' }];
    case OrderStatus.VoucherRejected: // 凭证驳回（需要重新上传）
      return [{ key: 'uploadVoucher', label: '上传凭证' }];
    case OrderStatus.Opened: // 已开通
      // 判断是否已评价，已评价则不显示评价按钮
      // isComment: false-未评价，true-已评价（布尔类型）
      return row.isComment ? [] : [{ key: 'evaluate', label: '评价' }];
    default:
      return [];
  }
};

// 评价成功回调
const handleEvaluateSubmit = () => {
  fetchOrderList(); // 刷新列表
};

// ==================== 确认合同信息弹框 ====================
const showConfirmContractDialog = ref(false);
const currentContractData = ref<any>({});

/**
 * 确认合同信息后跳转到签订合同详情页
 * @param formData 表单数据（包含合同金额、付款方式、合同有效期、签署方式）
 */
const handleContractConfirm = (formData: any) => {
  const id = formData.orderId || currentContractData.value.orderId;
  const signType = formData.signType;

  // 验证signType是否有效
  if (!signType || (signType !== '1' && signType !== '2')) {
    console.warn('signType未找到或无效:', signType, '原始数据:', formData);
    ElMessage.warning('合同签署方式未配置，请联系客服');
    return;
  }

  // 解析合同有效期
  const periodMatch = formData.contractPeriod?.match(/(\d{4}-\d{2}-\d{2})\s*至\s*(\d{4}-\d{2}-\d{2})/);
  const queryParams: any = {
    contractAmount: formData.contractAmount,
    paymentMethod: formData.paymentMethod,
    billingCycle: formData.billingCycle || '' // 传递出账周期，全款时为空
  };

  if (periodMatch) {
    queryParams.contractPeriodStart = periodMatch[1];
    queryParams.contractPeriodEnd = periodMatch[2];
  }

  // signType: '1'-线上签署, '2'-线下签署
  if (signType === '1') {
    // 线上电子合同
    router.push({
      path: `/orderElectronicContract/${id}`,
      query: { ...queryParams, showTradeAgreement: '1' }
    });
  } else {
    // 线下合同 (signType === '2')
    router.push({
      path: `/orderContractSign/${id}`,
      query: { ...queryParams, showTradeAgreement: '1' }
    });
  }
};

// ==================== 表格数据（API 驱动） ====================
const tableList = ref<TraderOrderVo[]>([]);
const total = ref(0);

/** 请求订单列表 */
/**
 * 构建查询参数
 * 将表单参数转换为 API 所需的查询参数格式
 */
const buildQueryParams = (): TraderOrderQuery => {
  const params: TraderOrderQuery = {
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize,
    orderByColumn: 'create_time',
    isAsc: 'desc'
  };

  // 订单编号
  if (queryParams.orderNo) {
    params.orderNo = queryParams.orderNo;
  }

  // 产品名称/标识
  if (queryParams.dataProduct) {
    params.productKeyword = queryParams.dataProduct;
  }

  // 提供方/标识
  if (queryParams.productSource) {
    params.providerKeyword = queryParams.productSource;
  }

  // 交付方式
  if (queryParams.deliveryType) {
    params.deliveryMethod = queryParams.deliveryType;
  }

  // 订单类型
  if (queryParams.orderType) {
    params.orderType = queryParams.orderType;
  }

  // 付款方式
  if (queryParams.paymentMethod) {
    params.paymentMethod = queryParams.paymentMethod;
  }

  // 订单状态
  if (queryParams.orderStatus) {
    params.orderStatus = Number(queryParams.orderStatus);
  }

  // 行业分类（数组格式）
  if (selectedIndustries.value.length) {
    params.industryCatCodes = selectedIndustries.value;
  }

  // 创建时间范围
  if (queryParams.createTimeRange?.length === 2) {
    params.beginCreateTime = queryParams.createTimeRange[0] + ' 00:00:00';
    params.endCreateTime = queryParams.createTimeRange[1] + ' 23:59:59';
  }

  return params;
};

/**
 * 请求订单列表
 * @description 根据查询参数获取订单列表数据，包含分页和筛选条件
 */
const fetchOrderList = async () => {
  loading.value = true;
  try {
    const params = buildQueryParams();
    const res = await fetchTraderOrderList(params);
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (error) {
    console.error('获取订单列表失败:', error);
    ElMessage.error('获取订单列表失败');
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// ==================== 响应式查询参数 ====================
const initQuery = (): QueryParam => ({
  orderNo: '',
  dataProduct: '',
  productSource: '',
  deliveryType: '',
  orderType: '',
  paymentMethod: '',
  orderStatus: '',
  createTimeRange: null,
  pageNum: 1,
  pageSize: 10
});
const queryParams = reactive<QueryParam>(initQuery());

// ==================== 事件方法（命名、结构完全对齐参考页面） ====================
/**
 * 处理行业分类变化
 * @description 当用户选择不同的行业分类时触发，重置页码到第一页并重新查询订单列表
 */
const handleIndustryChange = () => {
  queryParams.pageNum = 1;
  fetchOrderList();
};

/**
 * 执行订单列表查询
 * @description 点击查询按钮时触发，重置页码为第1页后发起请求
 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  fetchOrderList();
};

/**
 * 重置查询条件
 * @description 点击重置按钮时触发，清空所有筛选条件并重置行业分类，然后重新查询
 */
const resetQuery = () => {
  Object.assign(queryParams, initQuery());
  industrySidebarRef.value?.reset();
  fetchOrderList();
};

/**
 * 分页切换处理
 * @description 当用户切换页码或每页条数时触发，重新获取对应页的数据
 */
const changePage = () => {
  fetchOrderList();
};

/**
 * 查看订单详情
 * @param row 订单数据对象
 * @description 跳转到订单详情页面
 */
const viewDetail = (row: TraderOrderVo) => {
  router.push('/orderManageDetail/' + row.orderId);
};

/**
 * 处理签署数字合约
 * @param row 订单数据对象
 * @description 查询合约状态,根据状态决定后续操作
 */
const handleSignContract = async (row: TraderOrderVo) => {
  try {
    // 第一步：调用前置查询接口，获取合约状态（传入买方角色）
    const { data } = await getContractSignGuide(row.orderId, 'buyer');

    // data为null表示合约不存在,需要创建
    // 草稿状态也需要通过接口获取 editUrl
    if (data === null || data.status === DIGITAL_CONTRACT_STATUS.DRAFT) {
      // 体验订单在草稿/未创建阶段，先弹提示：
      // - 有金额：二次确认预留有效期
      // - 免费（totalAmount<=0）：需手动输入"我已阅读并确认"作为二次确认
      if (String(row.orderType ?? '') === '2') {
        const amount = Number((row as any).totalAmount);
        const isFreeExperience = !amount || Number.isNaN(amount) || amount <= 0;

        if (isFreeExperience) {
          const CONFIRM_WORD = '我已阅读并确认';
          try {
            await ElMessageBox.prompt(`当前订单为 免费体验订单，请手动输入"${CONFIRM_WORD}"。`, '提示', {
              confirmButtonText: '确认',
              cancelButtonText: '取消',
              inputPlaceholder: `请输入"${CONFIRM_WORD}"`,
              inputValidator: (val: string) => (val ?? '').trim() === CONFIRM_WORD,
              inputErrorMessage: `请输入"${CONFIRM_WORD}"`,
              type: 'warning',
              customClass: 'experience-order-msgbox experience-order-msgbox--prompt'
            });
          } catch {
            // 用户点击"取消"或关闭弹窗，不进入创建合约流程
            return;
          }
        } else {
          try {
            await ElMessageBox.confirm('订单流程较长，建议在合约签署时预留足够的"使用有效期"。', '提示', {
              confirmButtonText: '确认',
              cancelButtonText: '取消',
              type: 'warning',
              customClass: 'experience-order-msgbox'
            });
          } catch {
            return;
          }
        }
      }

      // 第二步：调用创建/获取合约接口，传递完整订单信息
      const createRes = await createDigitalContract({
        orderId: row.orderId as number,
        orderNo: row.orderNo || '',
        buyerName: row.buyerName || '',
        buyerConnNo: row.buyerConnNo || '',
        productName: row.productName || '',
        sellerCompanyName: row.sellerCompanyName || '',
        sellerConnNo: row.sellerConnNo || ''
      });

      if (createRes?.data?.editUrl) {
        // 第三步：使用 SSO 跳转到签署平台
        await jumpToThirdPartyPlatform(createRes.data.editUrl);
      } else {
        ElMessage.error('获取合约编辑地址失败');
      }
      return;
    }

    const { status } = data;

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
    ElMessage.error(error?.msg || '操作失败');
  }
};

/**
 * 跳转到三方平台（使用 SSO 出站）
 * @param editUrl 三方平台回调地址（从 createDigitalContract 返回的 editUrl）
 * @description
 * 第三步：调用 /system/oauth/outbound 接口，将 editUrl 作为 redirect_uri 参数传入
 * 第四步：获取返回的 redirect_url 后，使用 window.open 进行跳转
 */
const jumpToThirdPartyPlatform = async (editUrl: string) => {
  try {
    // 调用出站 SSO 接口
    const res = await oauthOutbound({
      client_code: 'jingdong_client_code', // 固定值：京东客户端编码
      redirect_uri: editUrl // 从 createDigitalContract 接口返回的 editUrl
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
 * 行操作按钮分发处理
 * @param key 操作类型键值
 * @param row 订单数据对象
 * @description 根据不同的操作类型执行相应的业务逻辑：
 * - signContract: 签署数字合约
 * - signAgreement: 签署合同（线上/线下）
 * - uploadVoucher: 上传支付凭证
 * - evaluate: 评价订单
 */
const handleOperate = (key: string, row: TraderOrderVo) => {
  switch (key) {
    case 'signContract':
      // 签署数字合约
      handleSignContract(row);
      break;
    case 'signAgreement':
      // 签署合同 - 先打开确认合同信息弹框
      currentContractData.value = {
        orderId: row.orderId,
        orderNo: row.orderNo,
        productName: row.productName,
        contractNo: row.traderOrderAgreementVo?.contractNo || row.traderOrderContractVo?.contractNo,
        contractName: row.traderOrderAgreementVo?.contractName || row.traderOrderContractVo?.contractName,
        signType: row.signType || row.traderOrderAgreementVo?.signType,
        orderType: row.orderType, // 用于弹框内识别体验订单（=2 时付款方式仅允许全款）
        clientRole: 'BuyerUser' // 买方
      };
      showConfirmContractDialog.value = true;
      break;
    case 'uploadVoucher':
      // 上传凭证 - 跳转到上传支付凭证详情页
      router.push({
        path: `/orderUploadPayment/${row.orderId}`,
        query: {
          reupload: row.orderStatus === OrderStatus.VoucherRejected ? 'true' : 'false'
        }
      });
      break;
    case 'evaluate':
      // 评价订单
      currentOrderForEvaluate.value = row;
      evaluateDialogVisible.value = true;
      break;
    case 'cancel':
      // 取消订单（体验订单和正式订单在待审核状态下）
      handleCancelOrder(row);
      break;
    default:
      break;
  }
};

/**
 * 取消订单
 * @param row 订单数据对象
 * @description 体验订单和正式订单在"提供方待审核"状态下均允许取消
 */
const handleCancelOrder = (row: TraderOrderVo) => {
  ElMessageBox.confirm('确认要取消该订单吗？此操作不可撤销！', '取消订单', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        await cancelTraderOrder({ orderId: row.orderId, orderNo: row.orderNo });
        ElMessage.success('订单已取消');
        fetchOrderList();
      } catch (err: any) {
        console.error('取消订单失败:', err);
        ElMessage.error(err?.msg || '取消订单失败');
      }
    })
    .catch(() => {
      // 用户取消操作
    });
};

onMounted(() => {
  fetchOrderList();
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
  border-radius: 2px;
}

.query-card {
  flex-shrink: 0;
}

.table-card {
  flex: 1;
  min-height: 0;
  overflow: hidden;

  :deep(.el-card__body) {
    height: 100%;
    display: flex;
    flex-direction: column;
    min-height: 0;
    box-sizing: border-box;
  }

  :deep(.el-table) {
    flex: 1;
    min-height: 0;
  }

  :deep(.pagination-container) {
    flex-shrink: 0;
  }
}

.data-table {
  font-size: 13px;
  color: #334155;

  :deep(.el-table__header-wrapper th) {
    height: 48px;
    color: #1f2937;
    font-weight: 600;
    background: #fbfcfe;
  }

  :deep(.el-table__row) {
    height: 58px;
  }

  :deep(.el-table__row:nth-child(even)) {
    background: #fafafa;
  }
}

/* 负数状态 */
</style>

<style lang="scss">
/* 体验订单相关 MessageBox 弹框：加宽（挂在 body 下，需非 scoped） */
/* 体验订单相关 MessageBox 通用：仅加宽 */
.el-message-box.experience-order-msgbox {
  width: 480px;
  max-width: 90vw;
}

/* 免费体验订单 prompt 弹框：需要输入框，额外加高防止按钮被裁 */
.el-message-box.experience-order-msgbox--prompt {
  min-height: 260px;
  overflow: visible !important;
  padding-bottom: 20px;

  .el-message-box__content {
    max-height: none;
    overflow: visible;
  }

  .el-message-box__input {
    padding-top: 12px;
    padding-bottom: 8px;
  }

  .el-message-box__btns {
    padding-top: 16px;
  }
}
</style>
