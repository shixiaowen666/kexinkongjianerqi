<!--
  标题：         index.vue
  功能：         账单管理页面（买方中心）
  当前版本：     1.2
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：     6-23 郭旭东 修改查询条件卡片样式
                6-23 郭旭东 修改表格样式、功能
                6-23 郭旭东 抽取 mock 数据并通过模拟接口加载
                7-20 李杰 修改表格样式、功能
                7-21 移除数据资源；客户名称改为提供方；列表增加支付状态与操作栏
                7-28,29 姚磊 接口联调
                8-5 姚磊 支付凭证相关接口联调
                8-13 姚磊 数字合约标识跳转
  修改人：        郭旭东
  -  2026-08-14：查询区改用 PageQueryForm
  -  2026-10-22：检索框与列表「数据产品」改为「产品名称」
  -  2026-10-23：链接列超长时显示省略号，并保留 tooltip
  修改人：       沈鑫
  -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
  修改人：       yaolei
  -  2026-12-01：列表新增「付款方式」列（paymentMethodLabel），置于「账期金额」前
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
    <div class="table-card fixed-pagination-card">
      <el-table v-loading="loading" :data="tableList" class="data-table" :row-key="rowKey" stripe height="100%">
        <el-table-column prop="billPeriod" label="账单账期" width="150" fixed="left" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.billPeriod) }}</template>
        </el-table-column>
        <el-table-column prop="orderNo" label="订单编号" width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.orderNo" class="link-text" @click="handleOrderClick(row)">{{ row.orderNo }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="productName" label="产品名称" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.productName" class="link-text" @click="handleProductClick(row)">{{ row.productName }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="buyerName" label="使用方" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.buyerName" class="link-text" @click="handleBuyerClick(row)">{{ row.buyerName }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="contractNo" label="数字合约标识" min-width="240" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.contractNo" class="link-text" @click="handleContractClick(row.contractNo)">{{ row.contractNo }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="totalUsage" label="用量" width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.totalUsage) }}</template>
        </el-table-column>
        <el-table-column prop="paymentMethodLabel" label="付款方式" width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.paymentMethodLabel) }}</template>
        </el-table-column>
        <el-table-column prop="billAmount" label="账期金额" width="140" show-overflow-tooltip>
          <template #default="{ row }">
            <span :class="{ 'amount-blue': hasAmountValue(row.billAmount) }">
              {{ formatAmountCell(row.billAmount) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="账单状态" width="140">
          <template #default="{ row }">
            <dict-tag :options="billing_payment_status" :value="row.paymentStatus" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleDetail(row)">明细</el-button>
            <el-button v-if="canShowPayServiceFee(row)" type="primary" link @click="handlePayServiceFee(row)"> 支付服务费 </el-button>
            <el-button v-if="canShowConfirmVoucher(row)" type="primary" link @click="handleConfirmVoucher(row)"> 确认支付凭证 </el-button>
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
    </div>

    <ProviderInfoDialog ref="providerInfoRef" />
    <SellerPayVoucherDialog ref="sellerPayVoucherRef" @success="loadTableData" />
    <SellerConfirmVoucherDialog ref="sellerConfirmVoucherRef" @success="loadTableData" />
  </div>
</template>

<script setup lang="ts" name="BillManage">
import { ref, reactive, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { getBillList } from '@/api/dataManagement/billManage';
import type { BillListQuery, BillListVo } from '@/api/dataManagement/billManage/types';
import ProviderInfoDialog from './components/ProviderInfoDialog.vue';
import SellerPayVoucherDialog from './components/SellerPayVoucherDialog.vue';
import SellerConfirmVoucherDialog from './components/SellerConfirmVoucherDialog.vue';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { billing_payment_status } = toRefs<any>(proxy?.useDict('billing_payment_status'));

const router = useRouter();

/** 空值占位文本（列表字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 单元格文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

/** 金额展示：带 ¥ 前缀 + 千分位两位小数（与上传支付凭证弹窗一致），空值展示「无」 */
const formatAmountCell = (value?: string | number | null) => {
  if (value === undefined || value === null || String(value).trim() === '') return EMPTY_PLACEHOLDER;
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return `¥ ${num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/** 金额是否有值（决定是否应用蓝色样式，「无」占位不加色） */
const hasAmountValue = (value?: string | number | null) => value != null && String(value).trim() !== '';

/** 查询参数 */
const initQuery = (): BillListQuery => ({
  billPeriod: '',
  orderNo: '',
  productName: '',
  buyerName: '',
  contractNo: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<BillListQuery>(initQuery());
const tableList = ref<BillListVo[]>([]);
const total = ref(0);
const loading = ref(false);

const queryFields: PageQueryFieldConfig[] = [
  {
    prop: 'billPeriod',
    label: '账单账期',
    type: 'date',
    format: 'YYYY-MM',
    valueFormat: 'YYYY-MM',
    placeholder: '请选择账单账期',
    componentProps: { type: 'month' }
  },
  { prop: 'orderNo', label: '订单编号', type: 'input', placeholder: '请输入订单编号' },
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'buyerName', label: '使用方', type: 'input', placeholder: '请输入使用方名称' },
  { prop: 'contractNo', label: '数字合约', type: 'input', placeholder: '请输入数字合约' }
];

const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await getBillList(queryParams);
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch {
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

const rowKey = (row: BillListVo) => `${row.orderId ?? ''}-${row.billPeriod ?? ''}-${row.orderNo ?? ''}`;

/** 待支付(0)、凭证驳回(-3)：支付服务费 */
const canShowPayServiceFee = (row: BillListVo) => {
  const code = String(row.paymentStatus ?? '');
  return code === '0' || code === '-3';
};

/** 卖方确认中(5)：确认支付凭证 */
const canShowConfirmVoucher = (row: BillListVo) => {
  return String(row.paymentStatus ?? '') === '5';
};

const handleDetail = (row: BillListVo) => {
  router.push({
    path: '/merBillManage/detail',
    query: {
      orderId: row.orderId != null ? String(row.orderId) : '',
      billPeriod: row.billPeriod || '',
      buyerId: row.buyerId != null ? String(row.buyerId) : ''
    }
  });
};

/** 跳转卖方订单详情：高亮卖方订单管理菜单 */
const handleOrderClick = (row: BillListVo) => {
  if (row.orderId == null || row.orderId === '') return;
  router.push({ path: '/merOrderManage/merchantOrderDetail', query: { id: String(row.orderId) } });
};

/** 跳转上架产品详情：高亮卖方上架管理菜单 */
const handleProductClick = (row: BillListVo) => {
  if (row.productId == null || row.productId === '') return;
  router.push({ name: 'listingdetail', params: { id: String(row.productId) } });
};

/** 跳转数字合约详情（卖方订单路由，高亮订单管理） */
const handleContractClick = (contractNo: string) => {
  if (!contractNo) return;
  router.push(`/merOrderManage/digitalContractDetail/${contractNo}`);
};

/** 支付服务费（待支付/凭证驳回） */
const handlePayServiceFee = (row: BillListVo) => {
  if (row.billId == null || row.billId === '') {
    ElMessage.warning('缺少账单ID，无法支付服务费');
    return;
  }
  sellerPayVoucherRef.value?.open({
    billId: row.billId,
    paymentStatus: row.paymentStatus
  });
};

/** 确认支付凭证（卖方确认中；上方信息走 sellerPayInfo，确认/驳回暂不对接） */
const handleConfirmVoucher = (row: BillListVo) => {
  if (row.billId == null || row.billId === '') {
    ElMessage.warning('缺少账单ID，无法确认支付凭证');
    return;
  }
  sellerConfirmVoucherRef.value?.open({
    billId: row.billId
  });
};

const providerInfoRef = ref<{ open: (payload?: { buyerId?: number | string; sellerCompanyNo?: number | string }) => void }>();
const sellerPayVoucherRef = ref<{ open: (payload: { billId?: number | string; paymentStatus?: string | number }) => void }>();
const sellerConfirmVoucherRef = ref<{ open: (payload: { billId?: number | string }) => void }>();

/** 使用方：弹窗传 buyerId（与 sellerCompanyNo 二选一） */
const handleBuyerClick = (row: BillListVo) => {
  providerInfoRef.value?.open({
    buyerId: row.buyerId
  });
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.table-card {
  border: 0;
  border-radius: 4px;
  background-color: #fff;
  padding: 16px 16px 0 16px;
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

  :deep(.el-table__cell) {
    padding-top: 10px;
    padding-bottom: 10px;
  }

  /* 全局表格对带子节点的单元格用 flex，text-overflow 不生效，链接文字会被裁切 */
  :deep(td.el-table__cell > .cell:has(> .link-text:only-child)) {
    display: block;
    overflow: hidden;
    color: #409eff;
    text-overflow: ellipsis;
    white-space: nowrap;
    line-height: 58px;
  }
}

.link-text {
  color: #409eff;
  cursor: pointer;
}

/* 账期金额：有值时主题蓝加粗，与弹窗/明细页一致 */
.amount-blue {
  color: #177fff;
  font-weight: 600;
}

.text-ellipsis-inline {
  display: inline-block;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
}
</style>
