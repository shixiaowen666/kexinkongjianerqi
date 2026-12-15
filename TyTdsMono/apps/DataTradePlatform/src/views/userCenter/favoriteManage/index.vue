<!--
  标题：      CollectManage.vue
  功能：      收藏管理列表页面
  说明：      左侧行业分类、多条件检索、收藏产品表格、取消收藏操作
  当前版本：   1.3
  开发信息：   Created by jiwei 2026-06-11
  修改记录：
  修改人：        郭旭东
  -  2026-06-27：李杰 使用 IndustryCategorySidebar 公共组件替换 el-tree 行业分类
  -  2026-08-14：查询区改用 PageQueryForm
                 
  -  2026-07-01: 姚磊 调整表格的列宽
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
        @search="handleSearch"
        @reset="handleReset"
      />

      <!-- 表格卡片 -->
      <el-card class="table-card" shadow="never">
        <el-table v-loading="loading" :data="tableList" border class="collect-table" row-key="id" height="100%">
          <el-table-column type="index" label="编号" width="60" fixed="left" show-overflow-tooltip />
          <el-table-column prop="productName" label="产品名称" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.productName) }}</template>
          </el-table-column>
          <el-table-column prop="productType" label="产品类型" width="110" show-overflow-tooltip>
            <template #default="{ row }">
              {{ productTypeLabel(row.productType) }}
            </template>
          </el-table-column>
          <el-table-column prop="industry" label="行业分类" width="140" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.industry) }}</template>
          </el-table-column>
          <el-table-column prop="deliveryType" label="交付方式" width="120" show-overflow-tooltip>
            <template #default="{ row }">
              {{ deliveryTypeLabel(row.deliveryType) }}
            </template>
          </el-table-column>
          <el-table-column prop="price" label="价格" width="120" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.price) }}</template>
          </el-table-column>
          <el-table-column prop="supplierName" label="提供方名称" min-width="240" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.supplierName) }}</template>
          </el-table-column>
          <el-table-column prop="collectTime" label="收藏时间" width="160" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.collectTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="180" fixed="right" align="center">
            <template #default="{ row }">
              <el-button type="primary" link @click="cancelCollect(row)">取消收藏</el-button>
              <el-button type="primary" link @click="orderNow(row)">立即订购</el-button>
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
</template>

<script lang="ts" setup name="CollectManage">
import { getCurrentInstance, onMounted, reactive, ref, toRefs, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { getCollectList, deleteCollect } from '@/api/userCenter/favoriteManage';
import type { CollectRow } from '@/api/userCenter/favoriteManage/types';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const { proxy } = getCurrentInstance() as any;
const { product_type, delivery_type } = toRefs<any>(proxy?.useDict('product_type', 'delivery_type'));

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'productType', label: '产品类型', type: 'select', options: product_type.value, placeholder: '请选择产品类型' },
  { prop: 'deliveryType', label: '交付方式', type: 'select', options: delivery_type.value, placeholder: '请选择交付方式' },
  { prop: 'supplierName', label: '供应方', type: 'input', placeholder: '请输入供应方' },
  {
    prop: 'collectTimeRange',
    label: '收藏时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

const router = useRouter();

/** 空值占位文本（列表字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 单元格文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};
const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();

const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};

interface QueryParam {
  productName: string;
  productType: string;
  deliveryType: string;
  supplierName: string;
  collectTimeRange: string[] | null;
  pageNum: number;
  pageSize: number;
}

const initQuery = (): QueryParam => ({
  productName: '',
  productType: '',
  deliveryType: '',
  supplierName: '',
  collectTimeRange: null,
  pageNum: 1,
  pageSize: 10
});
const queryParams = reactive(initQuery());

const tableList = ref<CollectRow[]>([]);
const total = ref(0);
const loading = ref(false);

/** 字典回显 */
const dictLabel = (dict: any[], value: string | number) => {
  const hit = (dict || []).find((item: any) => String(item.value) === String(value));
  return hit?.label ?? value ?? '';
};

/** 产品类型字典回显 */
const productTypeLabel = (value: string | number) => dictLabel(product_type.value, value);

/** 交付方式字典回显 */
const deliveryTypeLabel = (value: string | number) => dictLabel(delivery_type.value, value);

/** 后端字段映射为页面字段 */
const mapRow = (item: Record<string, any>): CollectRow => ({
  id: item.id,
  productName: item.productName ?? '',
  productId: item.productId ?? '',
  productType: item.productType ?? '',
  industry: item.industryName ?? item.industry ?? '',
  deliveryType: item.deliveryMethod ?? item.deliveryType ?? '',
  price: item.price ?? '',
  supplierName: item.dataProvider ?? item.supplierName ?? '',
  supplierCode: item.dataProviderIdentifier ?? item.supplierCode ?? '',
  collectTime: item.collectTime ?? ''
});

/** 组装列表查询参数 */
const buildListQuery = () => {
  const range = queryParams.collectTimeRange;
  return {
    productName: queryParams.productName || undefined,
    productType: queryParams.productType || undefined,
    industryCodes: selectedIndustries.value.length ? selectedIndustries.value : undefined,
    deliveryMethod: queryParams.deliveryType || undefined,
    dataProvider: queryParams.supplierName || undefined,
    startDate: range?.[0] || undefined,
    endDate: range?.[1] || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

const handleIndustryChange = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 加载收藏列表 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await getCollectList(buildListQuery());
    tableList.value = (res.rows || []).map(mapRow);
    total.value = res.total ?? 0;
  } catch (err) {
    console.error('收藏列表请求失败：', err);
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
  industrySidebarRef.value?.reset();
  selectedIndustries.value = [];
  loadTableData();
};

const changePage = () => {
  loadTableData();
};

/** 取消收藏 */
const cancelCollect = (row: CollectRow) => {
  if (row.id === undefined || row.id === null || row.id === '') {
    ElMessage.warning('缺少收藏ID，无法取消收藏');
    return;
  }
  ElMessageBox.confirm(`确定要取消收藏「${row.productName}」吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      await deleteCollect(row.id);
      ElMessage.success('已取消收藏');
      loadTableData();
    })
    .catch(() => {});
};

/** 立即订购：跳转需求订购页，仅按 productId 拉展示 */
const orderNow = (row: CollectRow) => {
  ElMessageBox.confirm(`确定立即订购「${row.productName}」吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(() => {
      router.push({
        path: '/demandProductOrder/favorite',
        query: {
          source: 'favorite',
          productId: row.productId ?? ''
        }
      });
    })
    .catch(() => {});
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
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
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

.collect-table {
  color: #334155;
  font-size: 13px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: #111827;
    font-weight: 600;
    background: #fbfcfe;
  }

  :deep(.el-table__row) {
    height: 58px;
  }
}
</style>
