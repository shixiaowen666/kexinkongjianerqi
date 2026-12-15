<!--
  标题: index.vue
  功能: 数据产品列表页面
  说明: 包含多条件筛选、列表分页、详情跳转和推荐能力
  当前版本: 1.3
  开发信息: Created by 李春雷 2026-07-22
  修改记录:
  修改人: 李春雷
    - 2026-08-13：搜索区域对齐需求管理页（表单结构、占位文案、日期区间与查询样式）
  修改人: 郭旭东
    - 2026-08-14：查询区改用 PageQueryForm，收起/展开走组件逻辑
    - 2026-09-04：列表与筛选项增加产品标签（字典 product_label）
    - 2026-09-09：列表状态色改用 @/utils/statusTone + list-status-tone 全局样式
    - 2026-09-10：状态文字 14px，圆点 8px（对齐 list-status-tone 全局样式）
    - 2026-09-16：标识码空值展示「无」
    - 2026-09-16：列表空值（含上架时间）统一展示「无」
  修改人: 沈鑫
    - 2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动，移除页内重复的卡片 flex 样式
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
        label-width="90px"
        input-background="#f7f8fa"
        reset-button-type="primary"
        :actions-inline="true"
        :reset-fields-on-reset="false"
        @search="handleSearch"
        @reset="handleReset"
      />

      <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
      <el-card class="table-card fixed-pagination-card" shadow="never">
        <el-table v-loading="loading" :data="tableList" border class="product-table" row-key="prodId" height="100%">
          <el-table-column type="index" label="序号" width="55" align="center" fixed="left" />
          <el-table-column prop="prodNo" label="标识码" width="160" show-overflow-tooltip>
            <template #default="{ row }">{{ row.prodNo || '无' }}</template>
          </el-table-column>
          <el-table-column prop="productName" label="产品名称" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">{{ row.productName || '无' }}</template>
          </el-table-column>
          <el-table-column prop="productType" label="产品类型" width="100" show-overflow-tooltip>
            <template #default="{ row }">{{ row.productType || '无' }}</template>
          </el-table-column>
          <el-table-column prop="productLabel" label="产品标签" min-width="100" show-overflow-tooltip>
            <template #default="{ row }">{{ formatDictLabel(product_label, row.productLabel) }}</template>
          </el-table-column>
          <el-table-column prop="industry" label="行业分类名称" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ row.industry || '无' }}</template>
          </el-table-column>
          <el-table-column prop="deliveryMethod" label="交付方式" width="110" show-overflow-tooltip>
            <template #default="{ row }">{{ row.deliveryMethod || '无' }}</template>
          </el-table-column>
          <el-table-column label="上架状态" width="100" align="center" show-overflow-tooltip>
            <template #default="{ row }">
              <dict-tag :options="trade_seller_data_product_list_status" :value="row.listStatusCode" />
            </template>
          </el-table-column>
          <el-table-column prop="isEndorse" label="是否推荐" width="100" align="center" show-overflow-tooltip>
            <template #default="{ row }">
              <span>{{ row.isEndorse === '1' ? '是' : row.isEndorse === '0' ? '否' : '无' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="listTime" label="上架时间" width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.listTime || '无' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="140" fixed="right" align="center">
            <template #default="{ row }">
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
              <el-button v-if="row.listStatusCode === '2' && row.isEndorse === '0'" type="primary" link @click="handleToggleRecommend(row, true)">
                推荐
              </el-button>
              <el-button v-if="row.listStatusCode === '2' && row.isEndorse === '1'" type="warning" link @click="handleToggleRecommend(row, false)">
                取消推荐
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <pagination
          v-show="total > 0"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="getTableData"
        />
      </el-card>
    </div>
  </div>
</template>

<script lang="ts" setup name="DataTradeContractDataProduct">
import { onMounted, reactive, ref, computed, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import { getProductManageList, toggleRecommend } from '@/api/dataTrade/dataProduct';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import type { ProductManageListVo, ProductManageListQuery } from '@/api/dataTrade/dataProduct';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { selectDictLabel } from '@/utils/ruoyi';

type ProductQueryForm = ProductManageListQuery & { shelfTime?: string[] };

const isRecommendedOptions = [
  { label: '是', value: '1' },
  { label: '否', value: '0' }
];

const initQuery = (): ProductQueryForm => ({
  productName: '',
  productType: '',
  productLabel: '',
  prodNo: '',
  deliveryMethod: '',
  listStatus: '',
  isEndorse: '',
  shelfTime: [],
  pageNum: 1,
  pageSize: 10
});

const router = useRouter();
const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();
const queryParams = reactive<ProductQueryForm>(initQuery());
const tableList = ref<ProductManageListVo[]>([]);
const total = ref(0);
const loading = ref(false);

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, product_label, delivery_type, trade_seller_data_product_list_status } = toRefs<any>(
  proxy?.useDict('product_type', 'product_label', 'delivery_type', 'trade_seller_data_product_list_status')
);

/** 字典值转标签文案 */
const formatDictLabel = (dictOptions: DictDataOption[] = [], value?: unknown) => {
  if (value == null || value === '') return '无';
  return selectDictLabel(dictOptions, String(value)) || String(value);
};

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'productType', label: '产品类型', type: 'select', options: product_type.value, placeholder: '请选择产品类型' },
  { prop: 'productLabel', label: '产品标签', type: 'select', options: product_label.value, placeholder: '请选择产品标签' },
  { prop: 'prodNo', label: '数据产品标识码', type: 'input', placeholder: '请输入数据产品标识码' },
  { prop: 'deliveryMethod', label: '交付方式', type: 'select', options: delivery_type.value, placeholder: '请选择交付方式' },
  {
    prop: 'listStatus',
    label: '上架状态',
    type: 'select',
    options: trade_seller_data_product_list_status.value || [],
    placeholder: '请选择上架状态'
  },
  { prop: 'isEndorse', label: '是否推荐', type: 'select', options: isRecommendedOptions, placeholder: '请选择是否推荐' },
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

const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};

const formatDateRange = (dates: string[] | undefined): { beginTime?: string; endTime?: string } => {
  if (!dates || dates.length !== 2) return {};
  return {
    beginTime: `${dates[0]} 00:00:00`,
    endTime: `${dates[1]} 23:59:59`
  };
};

onMounted(() => {
  getTableData();
});

const getTableData = async () => {
  loading.value = true;
  try {
    const { shelfTime, ...rest } = queryParams;
    const { beginTime, endTime } = formatDateRange(shelfTime);
    const res: any = await getProductManageList({
      ...rest,
      industry: selectedIndustries.value.join(','),
      beginTime,
      endTime
    });
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

const handleIndustryChange = () => {
  queryParams.pageNum = 1;
  getTableData();
};

const openDetail = (row: ProductManageListVo) => {
  router.push(`/dataProductDetail/detail/${row.prodId}`);
};

const handleToggleRecommend = (row: ProductManageListVo, isRecommend: boolean) => {
  const action = isRecommend ? '推荐' : '取消推荐';
  const productName = row.productName;
  ElMessageBox.confirm(`确认${action}数据产品「${productName}」吗？`, `${action}确认`, {
    confirmButtonText: `确认${action}`,
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        await toggleRecommend({ prodId: row.prodId, isRecommend: isRecommend ? 1 : 0 });
        ElMessage.success(`已${action}产品：${productName}`);
        getTableData();
      } catch {
        // 错误由拦截器统一处理
      }
    })
    .catch(() => undefined);
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  getTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  industrySidebarRef.value?.reset();
  getTableData();
};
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
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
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

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

.product-table {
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
</style>
