<!--
  标题：         index.vue
  功能：         上架管理页面
  当前版本：     1.2
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：
  修改人：        郭旭东
  -  2026-06-27：使用 IndustryCategorySidebar 公共组件替换 IndustryClassification
  -  2026-08-14：查询区改用 PageQueryForm
  -  2026-08-14：本页覆盖查询操作区宽度，避免侧栏布局下「展开」被裁切
  -  2026-09-04：列表与筛选项增加产品标签（字典 product_label，单选）
  -  2026-10-12：列表新增多选 + 批量上架入口，未上架数据可被选中
  -  2026-10-13：批量上架接入 batch_listing_submit 接口
  修改人：       沈鑫
  -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动，移除页内重复的卡片 flex 样式
-->
<script setup lang="ts" name="OrderManagement">
import { QueryParam, TableRow } from '@/api/dataManagement/listingManagement/types';
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import PublishProductDialog from './PublishProductDialog.vue';
import BatchPublishProductDialog from './BatchPublishProductDialog.vue';
import OfflineProductDialog from './OfflineProductDialog.vue';
import { getListingApprovalsPage, cancelProductListing } from '@/api/dataManagement/listingManagement';
import { getDictLabel } from '@/utils/dict';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 上架状态
const { trade_seller_data_product_list_status } = toRefs<any>(proxy?.useDict('trade_seller_data_product_list_status'));
// 交付方式
const { delivery_type } = toRefs<any>(proxy?.useDict('delivery_type'));
// 产品类型
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
// 产品标签
const { product_label } = toRefs<any>(proxy?.useDict('product_label'));

type ListingQueryForm = QueryParam & { shelfTime: string[] };

// 初始化查询参数
const initQuery = (): ListingQueryForm => ({
  productName: '',
  dataSourceStatus: '',
  prodNo: '',
  deliveryMethod: '',
  listStatus: '',
  beginListTime: '',
  endListTime: '',
  productType: '',
  productLabel: '',
  pageNum: 1,
  pageSize: 10,
  industryIds: [],
  shelfTime: []
});

/** 单元格空值占位：无值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

const queryParams = reactive<ListingQueryForm>(initQuery());
const tableList = ref<TableRow[]>([]);
const total = ref(0);
const loading = ref(false);
const router = useRouter();
const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();
const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};
const publishDialogRef = ref<InstanceType<typeof PublishProductDialog>>();
const batchPublishDialogRef = ref<InstanceType<typeof BatchPublishProductDialog>>();
const offlineDialogRef = ref<InstanceType<typeof OfflineProductDialog>>();
/** 表格多选选中的行（仅包含未上架数据） */
const selectedRows = ref<TableRow[]>([]);
/** 未上架状态值（用于限制多选范围） */
const UNLISTED_STATUS = '0';
/** 表格实例引用：用于重置勾选状态 */
const tableRef = ref();

/** 限制仅未上架（listStatus === '0'）数据可被勾选 */
const isRowSelectable = (row: TableRow) => String(row.listStatus) === UNLISTED_STATUS;

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'prodNo', label: '数据产品标识码', type: 'input', placeholder: '请输入数据产品标识码' },
  { prop: 'productType', label: '产品类型', type: 'select', options: product_type.value, placeholder: '请选择产品类型' },
  { prop: 'productLabel', label: '产品标签', type: 'select', options: product_label.value, placeholder: '请选择产品标签' },
  { prop: 'deliveryMethod', label: '交付方式', type: 'select', options: delivery_type.value, placeholder: '请选择交付方式' },
  { prop: 'listStatus', label: '上架状态', type: 'select', options: trade_seller_data_product_list_status.value, placeholder: '请选择上架状态' },
  {
    prop: 'shelfTime',
    label: '上架时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

// 重置时跳过侧栏 change 触发的列表请求，避免与 handleSearch 重复
let isResetting = false;

// 查询
const handleSearch = () => {
  queryParams.pageNum = 1;
  getListData();
};

// 重置
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  isResetting = true;
  industrySidebarRef.value?.reset();
  isResetting = false;
  handleSearch();
};

const handleIndustryChange = (value: string[]) => {
  queryParams.industryIds = value;
  queryParams.pageNum = 1;
  if (isResetting) return;
  getListData();
};

// 操作点击
const handleAction = (row: TableRow, action: string) => {
  switch (action) {
    case 'detail':
      router.push({ name: 'listingdetail', params: { id: row.prodId } });
      break;
    case 'publish':
      handlePublish(row);
      break;
    case 'offline':
      handleOffline(row);
      break;
    case 'update':
      handleUpdate(row);
      break;
    case 'cancel':
      ElMessageBox.confirm(
        '确定撤销产品申请？<br /><div style="color: #CC0E0E; line-height: 22px;">撤销后产品流程将会终止，需重新提交</div>',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
          dangerouslyUseHTMLString: true
        }
      )
        .then(async () => {
          await cancelProductListing({ prodId: row.prodId });
          ElMessage.success('撤销成功');
          getListData();
        })
        .catch(() => {});
      break;
    default:
      break;
  }
};

/**
 * 上架：打开弹窗
 */
const handlePublish = (row: TableRow) => {
  publishDialogRef.value?.open(row, 'publish');
};

// 上架提交成功
const handlePublishSubmit = () => {
  selectedRows.value = [];
  getListData();
};

/**
 * 表格多选变化：仅保留「未上架」数据，其他状态不进入选中集合
 * （el-table 的 selectable 已限制可选范围，这里再兜底一次，防止外部触发异常值）
 */
const handleSelectionChange = (rows: TableRow[]) => {
  selectedRows.value = rows.filter((row) => String(row.listStatus) === UNLISTED_STATUS);
};

/** 批量上架：打开弹窗 */
const handleBatchPublish = () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先选择要上架的数据产品');
    return;
  }
  batchPublishDialogRef.value?.open(selectedRows.value);
};

// 批量上架提交成功
const handleBatchPublishSubmit = () => {
  selectedRows.value = [];
  getListData();
};

/**
 * 下架操作
 */
const handleOffline = (row: TableRow) => {
  offlineDialogRef.value?.open(row);
};

// 下架提交成功
const handleOfflineSubmit = () => {
  getListData();
};

/**
 * 更新操作
 */
const handleUpdate = (row: TableRow) => {
  publishDialogRef.value?.open(row, 'update');
};

// 获取列表数据
const getListData = async () => {
  loading.value = true;
  const { shelfTime, ...rest } = queryParams;
  const params = {
    ...rest,
    beginListTime: shelfTime?.length > 0 ? shelfTime[0] + ' 00:00:00' : '',
    endListTime: shelfTime?.length > 0 ? shelfTime[1] + ' 23:59:59' : ''
  };
  const res = await getListingApprovalsPage(params);
  tableList.value = res.rows;
  total.value = res.total;
  // 切换查询条件/翻页后清空已选项，避免跨页状态串扰
  selectedRows.value = [];
  tableRef.value?.clearSelection?.();
  loading.value = false;
};

// 页面初始化
onMounted(async () => {
  getListData();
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
      <div class="listing-query-form">
        <PageQueryForm
          :model="queryParams"
          :fields="queryFields"
          :loading="loading"
          label-width="90px"
          input-background="#f7f8fa"
          reset-button-type="primary"
          :actions-inline="true"
          :reset-fields-on-reset="false"
          @search="handleSearch"
          @reset="handleReset"
        />
      </div>

      <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
      <el-card class="table-card fixed-pagination-card" shadow="never">
        <div class="table-card__header">
          <el-button type="primary" :disabled="selectedRows.length === 0" @click="handleBatchPublish">
            <el-icon><Top /></el-icon>
            <span>批量上架</span>
          </el-button>
          <span class="table-card__selected" v-if="selectedRows.length > 0">
            已选 <em>{{ selectedRows.length }}</em> 项
          </span>
          <span class="table-card__hint">仅「未上架」状态的产品可勾选批量上架</span>
        </div>
        <el-table
          ref="tableRef"
          :data="tableList"
          class="data-table"
          row-key="prodId"
          height="100%"
          v-loading="loading"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="48" align="center" fixed="left" :selectable="isRowSelectable" />
          <el-table-column type="index" label="序号" width="60" align="center" fixed="left" />
          <el-table-column prop="prodNo" label="数据产品标识码" min-width="160" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column prop="productName" label="产品名称" min-width="140" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column prop="productType" label="产品类型" min-width="90" show-overflow-tooltip>
            <template #default="{ row }">
              {{ getDictLabel(row.productType, product_type) || '无' }}
            </template>
          </el-table-column>
          <el-table-column prop="productLabel" label="产品标签" min-width="100" show-overflow-tooltip>
            <template #default="{ row }">
              {{ getDictLabel(row.productLabel, product_label) || '无' }}
            </template>
          </el-table-column>
          <el-table-column label="行业分类名称" min-width="150" show-overflow-tooltip>
            <template #default="{ row }">
              {{ industryOptions.find((item) => item.value === row.industry)?.label || '无' }}
            </template>
          </el-table-column>
          <el-table-column prop="deliveryMethod" label="交付方式" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">
              {{ getDictLabel(row.deliveryMethod, delivery_type) || '无' }}
            </template>
          </el-table-column>
          <el-table-column prop="listStatus" label="上架状态" min-width="100">
            <template #default="{ row }">
              <dict-tag :options="trade_seller_data_product_list_status" :value="row.listStatus" />
            </template>
          </el-table-column>
          <el-table-column prop="listTime" label="上架时间" min-width="190" :formatter="emptyCellFormatter" />
          <el-table-column label="操作" width="180" align="center" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link @click="handleAction(row, 'detail')">详情</el-button>
              <el-button type="primary" link @click="handleAction(row, 'update')" v-if="row.canUpdate">更新</el-button>
              <el-button type="primary" link @click="handleAction(row, 'publish')" v-if="row.canListing">上架</el-button>
              <el-button type="primary" link @click="handleAction(row, 'offline')" v-if="row.canDelist">下架</el-button>
              <el-button type="primary" link @click="handleAction(row, 'cancel')" v-if="row.canWithdraw">撤销</el-button>
            </template>
          </el-table-column>
        </el-table>

        <pagination
          v-show="total > 0"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="getListData"
        />
      </el-card>
    </div>
    <!-- 上架弹窗 -->
    <PublishProductDialog ref="publishDialogRef" @submit="handlePublishSubmit" />
    <!-- 批量上架弹窗 -->
    <BatchPublishProductDialog ref="batchPublishDialogRef" @submit="handleBatchPublishSubmit" />
    <!-- 下架弹窗 -->
    <OfflineProductDialog ref="offlineDialogRef" @submit="handleOfflineSubmit" />
  </div>
</template>

<style scoped lang="scss">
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
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

/*
 * 侧栏场景下全局 .page-actions { width:100% } 会把操作区撑满整行并溢出裁切。
 * 仅本页强制操作区按内容宽度收缩，并保证查询表单右侧内边距。
 */
.listing-query-form {
  flex-shrink: 0;

  :deep(.query-card.el-card .query-form) {
    padding: 16px !important;
    box-sizing: border-box;
    overflow-x: hidden !important;
  }

  :deep(.query-form-body.is-actions-first-row .page-actions-wrap) {
    flex: 0 0 auto !important;
    width: fit-content !important;
    min-width: 0 !important;
    max-width: none !important;
  }

  :deep(.query-form-body.is-actions-first-row .page-actions.el-form-item) {
    width: fit-content !important;
  }

  :deep(.query-form-body.is-actions-first-row .page-actions .el-form-item__content) {
    width: fit-content !important;
    flex: none !important;
    margin-left: 0 !important;
  }
}

.table-card {
  border: 0;
  border-radius: 4px;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

.data-table {
  font-size: 13px;
  color: #334155;
}

/* 表格卡片头部操作区：批量上架按钮靠左，已选数量紧跟其后 */
.table-card__header {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 12px;
  padding: 0 0 12px;
  flex-shrink: 0;
  min-height: 32px;
}

.table-card__selected {
  color: #606266;
  font-size: 14px;

  em {
    color: #177fff;
    font-style: normal;
    font-weight: 600;
    margin: 0 2px;
  }
}

.table-card__hint {
  margin-left: 4px;
  color: #909399;
  font-size: 12px;
  line-height: 20px;
}

/* 状态圆点 + 文字样式 */
</style>
