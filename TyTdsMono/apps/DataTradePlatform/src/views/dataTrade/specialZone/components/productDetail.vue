<!--
  标题：      productDetail.vue
  功能：      地理时空专区数据产品管理
  说明：      包含行业分类筛选、多条件查询、数据产品列表及推荐/移除操作
  当前版本：   1.1
  开发信息：   Created by 郭旭东 2026-06-18
  修改记录：   2026-06-24 郭旭东 使用 PageQueryForm、PageDataTable 组件优化
  修改人：     沈鑫
  修改时间：   2026-11-09
  修改内容：   分页器统一固定底部：根容器套用全局 fixed-pagination-page，卡片套用 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
  接口对接人：  李春雷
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
    />

    <div class="main-content">
      <PageQueryForm
        :model="queryParams"
        :fields="queryFields"
        :loading="loading"
        label-width="82px"
        input-background="#f7f8fa"
        reset-button-type="primary"
        :actions-inline="true"
        :reset-fields-on-reset="false"
        @search="handleSearch"
        @reset="handleReset"
      />

      <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
      <el-card class="table-card fixed-pagination-card" shadow="never">
        <div class="table-toolbar">
          <el-button type="primary" icon="Plus" @click="handleAddProduct">添加数据产品</el-button>
        </div>
        <el-table v-loading="loading" :data="tableList" border class="product-table" row-key="prodId" height="100%">
          <el-table-column type="index" label="序号" width="55" align="center" fixed="left" />
          <el-table-column prop="productNo" label="标识码" width="160" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.productNo) }}</template>
          </el-table-column>
          <el-table-column prop="productName" label="产品名称" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.productName) }}</template>
          </el-table-column>
          <el-table-column prop="productTypeName" label="产品类型" width="100" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.productTypeName) }}</template>
          </el-table-column>
          <el-table-column prop="industryName" label="行业分类名称" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.industryName) }}</template>
          </el-table-column>
          <el-table-column prop="deliveryModeName" label="交付方式" width="110" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.deliveryModeName) }}</template>
          </el-table-column>
          <el-table-column label="是否推荐" width="100" align="center" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.isRecommend === '1' ? '是' : '否' }}
            </template>
          </el-table-column>
          <el-table-column prop="createByName" label="创建人" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.createByName) }}</template>
          </el-table-column>
          <el-table-column prop="listTime" label="上架时间" width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.listTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="180" fixed="right" align="center">
            <template #default="{ row }">
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
              <el-button type="primary" link @click="handleToggleRecommend(row)">
                {{ row.isRecommend === '1' ? '取消推荐' : '推荐' }}
              </el-button>
              <el-button type="primary" link @click="handleRemove(row)">移除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <Pagination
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

<script lang="ts" setup name="GeoSpatialProductDetail">
import { reactive, ref, computed, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import Pagination from '@/components/Pagination/index.vue';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import {
  listZoneProduct,
  changeRecommend,
  removeZoneProduct,
  getSpecialZone,
  type DtSpecialZoneProductVo
} from '@/api/dataTrade/specialZone/geoSpatial';

interface QueryParam {
  productName: string;
  productType: string;
  productNo: string;
  deliveryMode: string;
  isRecommend: string;
  listTimeQuery: string[];
  pageNum: number;
  pageSize: number;
}

const route = useRoute();
const router = useRouter();
const zoneId = route.params.id as string;
/** 当前专区名称（供面包屑与下级页透传） */
const zoneTitleQuery = computed(() => String(route.query.zoneTitle || '').trim());

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, delivery_type } = toRefs<any>(proxy?.useDict('product_type', 'delivery_type'));

const recommendOptions = [
  { label: '是', value: '1' },
  { label: '否', value: '0' }
];

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'productType', label: '产品类型', type: 'select', options: product_type.value, placeholder: '请选择产品类型' },
  { prop: 'productNo', label: '标识码', type: 'input', placeholder: '请输入标识码' },
  { prop: 'deliveryMode', label: '交付方式', type: 'select', options: delivery_type.value, placeholder: '请选择交付方式' },
  { prop: 'isRecommend', label: '是否推荐', type: 'select', options: recommendOptions, placeholder: '全部' },
  {
    prop: 'listTimeQuery',
    label: '上架时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

const initQuery = (): QueryParam => ({
  productName: '',
  productType: '',
  productNo: '',
  deliveryMode: '',
  isRecommend: '',
  listTimeQuery: [],
  pageNum: 1,
  pageSize: 10
});

/** 选中的行业分类 */
const selectedIndustries = ref<string[]>([]);

/** 侧边栏是否折叠 */
const sidebarCollapsed = ref(false);

/** 行业分类侧边栏实例 */
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();

/** 查询参数 */
const queryParams = reactive<QueryParam>(initQuery());

/** 表格数据 */
const tableList = ref<DtSpecialZoneProductVo[]>([]);

/** 总记录数 */
const total = ref(0);

/** 加载状态 */
const loading = ref(false);

/** 无专区名称时补齐 query，供面包屑展示 */
const ensureZoneTitleQuery = async () => {
  if (zoneTitleQuery.value || !zoneId) return;
  try {
    const res = await getSpecialZone(zoneId);
    const title = (res as any)?.data?.zoneTitle || (res as any)?.zoneTitle || '';
    if (!title) return;
    await router.replace({
      path: route.path,
      query: { ...route.query, zoneTitle: title }
    });
  } catch {
    // 忽略，面包屑回退展示「专区详情」
  }
};

onMounted(() => {
  ensureZoneTitleQuery();
  getTableData();
});

/** 搜索数据产品 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  getTableData();
};

/** 重置查询参数 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  industrySidebarRef.value?.reset();
  getTableData();
};

/** 空值占位文本（列表字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 列表文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

/** 格式化日期范围为查询字符串，结束日期补齐为 23:59:59 */
const formatDateRange = (dates: string[] | undefined): string | undefined => {
  if (!dates || dates.length !== 2) return undefined;
  return `${dates[0]} 00:00:00,${dates[1]} 23:59:59`;
};

/** 加载表格数据 */
const getTableData = async () => {
  loading.value = true;
  try {
    const { listTimeQuery, ...rest } = queryParams;
    const res = await listZoneProduct({
      ...rest,
      zoneId,
      industryCode: selectedIndustries.value.join(',') || undefined,
      listTimeQuery: formatDateRange(listTimeQuery)
    });
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

/** 行业分类改变时触发 */
const handleIndustryChange = () => {
  queryParams.pageNum = 1;
  getTableData();
};

/** 添加数据产品 */
const handleAddProduct = () => {
  router.push({
    path: `/addProductDialog/${zoneId}`,
    query: { zoneTitle: zoneTitleQuery.value }
  });
};

/** 打开数据产品详情页 */
const openDetail = (row: DtSpecialZoneProductVo) => {
  router.push({
    path: `/specialZoneDataProductDetail/${row.prodId}`,
    query: {
      zoneId,
      zoneTitle: zoneTitleQuery.value
    }
  });
};

/** 切换推荐状态 */
const handleToggleRecommend = async (row: DtSpecialZoneProductVo) => {
  const isCancel = row.isRecommend === '1';
  const message = isCancel
    ? `确认取消推荐数据产品「${row.productName}」吗？取消后该产品将不再在专区推荐展示。`
    : `确认推荐数据产品「${row.productName}」吗？推荐后该产品将在专区推荐展示。`;
  const title = isCancel ? '取消推荐确认' : '推荐确认';
  const confirmButtonText = isCancel ? '确认取消' : '确认推荐';

  try {
    await ElMessageBox.confirm(message, title, {
      confirmButtonText,
      cancelButtonText: '取消',
      type: 'warning'
    });
    await changeRecommend({ id: row.id, zoneId, isRecommend: isCancel ? '0' : '1' });
    ElMessage.success(isCancel ? `已取消推荐：${row.productName}` : `已推荐产品：${row.productName}`);
    getTableData();
  } catch {
    // 用户取消
  }
};

/** 移除数据产品 */
const handleRemove = async (row: DtSpecialZoneProductVo) => {
  try {
    await ElMessageBox.confirm(`确认移除数据产品「${row.productName}」吗？移除后该产品将不再展示在当前专区。`, '移除确认', {
      confirmButtonText: '确认移除',
      cancelButtonText: '取消',
      type: 'warning'
    });
    await removeZoneProduct([row.id]);
    ElMessage.success(`已移除产品：${row.productName}`);
    getTableData();
  } catch {
    // 用户取消
  }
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

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */
.table-card {
  border: 0;
  border-radius: 2px;
}

.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 16px;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}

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
