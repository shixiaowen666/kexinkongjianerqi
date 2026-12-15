<!--
  标题: index.vue
  功能: 产品管理列表页面
  说明: 顶部多条件检索、产品数据表格、操作按钮、关联订单链接
  当前版本: 1.3
  开发信息: Created by 李春雷 2026-07-23
  修改记录:
  修改人: 郭旭东
    - 2026-08-14：查询区改用 PageQueryForm
    - 2026-09-09：业务状态改用 @/utils/statusTone + list-status-tone
  修改人: 李春雷
    - 2026-08-14：关联订单跳转订单详情；订单号/产品标识改为无下划线主题色文字
  修改人: 沈鑫
    - 2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
-->
<template>
  <div class="list-page" v-if="showType === 'list'">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      input-background="#f7f8fa"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <!-- 表格列表卡片 -->
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="table-card fixed-pagination-card" shadow="never">
      <el-table v-loading="loading" :data="tableList" class="data-table" row-key="prodId" border stripe style="width: 100%" height="100%">
        <el-table-column type="index" label="编号" width="70" fixed="left" />
        <el-table-column label="产品名称" prop="productName" width="300" show-overflow-tooltip />
        <el-table-column label="关联订单" width="300" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.orderNo" class="link-text" @click="linkOrder(row)">{{ row.orderNo }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="产品标识" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.prodNo" class="link-text" @click="linkProduct(row.prodId)">{{ row.prodNo }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="产品类型" prop="productType" min-width="160" show-overflow-tooltip />
        <el-table-column label="交付方式" prop="deliveryMethod" min-width="160" show-overflow-tooltip />
        <el-table-column label="业务状态" prop="businessStatus" min-width="130" show-overflow-tooltip>
          <template #default="{ row }"><dict-tag :options="businessStatusOptions" :value="row.businessStatus" /></template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="linkProduct(row.prodId)">详情</el-button>
            <!-- <el-button link type="primary" @click="openPdfPreview">PDF预览</el-button> -->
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
  <PdfPreviewDialog v-model="pdfPreviewVisible" />
</template>

<script lang="ts" setup name="ProductEvaluateList">
import { ref, reactive, onMounted, getCurrentInstance, toRefs, computed } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import router from '@/router/index.js';
import PdfPreviewDialog from './PdfPreviewDialog.vue';
import { getUserProductManageList } from '@/api/dataTrade/dataProduct';
import type { ProductManageListVo, ProductManageListQuery } from '@/api/dataTrade/dataProduct';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const { product_type, delivery_type } = toRefs<any>(proxy?.useDict('product_type', 'delivery_type'));

const businessStatusOptions = [
  { label: '服务中', value: '服务中', elTagType: 'primary' },
  { label: '已完成', value: '已完成', elTagType: 'success' }
];

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'productType', label: '产品类型', type: 'select', options: product_type.value, placeholder: '请选择产品类型' },
  { prop: 'deliveryMethod', label: '交付方式', type: 'select', options: delivery_type.value, placeholder: '请选择交付方式' },
  { prop: 'businessStatus', label: '业务状态', type: 'select', options: businessStatusOptions, placeholder: '请选择业务状态' }
]);

const showType = ref<'list' | 'evaluate'>('list'); // 列表或评价弹窗

const pdfPreviewVisible = ref(false); // PDF 预览弹窗是否可见

const initQuery = (): ProductManageListQuery => ({
  productName: '',
  productType: '',
  deliveryMethod: '',
  businessStatus: '',
  pageNum: 1,
  pageSize: 10
});
const queryParams = reactive<ProductManageListQuery>(initQuery());

const tableList = ref<ProductManageListVo[]>([]); // 产品列表

const total = ref(0); // 总记录数

const loading = ref(false); // 加载状态

onMounted(() => {
  getTableData();
});

const getTableData = async () => {
  loading.value = true;
  try {
    const res: any = await getUserProductManageList(queryParams);
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } catch {
    // 错误由请求拦截器统一处理
  } finally {
    loading.value = false;
  }
};

// 查询
const handleQuery = () => {
  queryParams.pageNum = 1;
  getTableData();
};

// 重置
const resetQuery = () => {
  Object.assign(queryParams, initQuery());
  getTableData();
};

// 分页切换
const changePage = () => {
  getTableData();
};

// 跳转关联订单详情（使用方订单管理）
const linkOrder = (row: ProductManageListVo) => {
  if (row.orderId === undefined || row.orderId === null || row.orderId === '') {
    return;
  }
  router.push(`/orderManageDetail/${row.orderId}`);
};

// 跳转产品详情
const linkProduct = (prodId?: number) => {
  if (prodId || prodId === 0) {
    router.push('/productManageDetail/' + prodId);
  }
};
</script>

<style lang="scss" scoped>
.product-evaluate-list {
  padding: 8px;
  background: #f5f7fa;
  min-height: 100vh;
  box-sizing: border-box;
}
.mt-4 {
  margin-top: 16px;
}

.query-card,
.table-card {
  border: 0;
  border-radius: 2px;
}

.query-card {
  flex-shrink: 0;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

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

/* 可点击编号：保留主题色，无下划线 */
.data-table .link-text {
  color: #177fff;
  cursor: pointer;
  text-decoration: none;

  &:hover {
    opacity: 0.8;
    text-decoration: none;
  }
}
</style>
