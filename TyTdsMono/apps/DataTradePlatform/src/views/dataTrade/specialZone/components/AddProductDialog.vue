<!--
  标题: AddProductDialog.vue
  功能: 添加数据产品页面
  说明: 支持行业分类筛选、多条件查询、跨页多选数据产品
  当前版本: 1.1
  开发信息: Created by 李春雷 2026-07-23
  修改记录:
  修改人: 沈鑫
    - 2026-11-09：分页器统一固定底部：根容器套用全局 fixed-pagination-page，卡片套用 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动，移除页内重复的卡片 flex 样式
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
      <el-card class="query-card" shadow="never">
        <el-form :model="queryParams" class="query-form" label-width="82px">
          <el-row :gutter="20">
            <el-col :span="8" :xl="6">
              <el-form-item label="产品名称">
                <el-input v-model="queryParams.productName" class="query-item-width" clearable placeholder="请输入产品名称" />
              </el-form-item>
            </el-col>
            <el-col :span="8" :xl="6">
              <el-form-item label="产品类型">
                <el-select v-model="queryParams.productType" class="query-item-width" clearable placeholder="请选择产品类型">
                  <el-option v-for="item in product_type" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="8" :xl="6">
              <el-form-item label="标识码">
                <el-input v-model="queryParams.productNo" class="query-item-width" clearable placeholder="请输入标识码" />
              </el-form-item>
            </el-col>
            <el-col :span="8" :xl="6">
              <el-form-item label="交付方式">
                <el-select v-model="queryParams.deliveryMode" class="query-item-width" clearable placeholder="请选择交付方式">
                  <el-option v-for="item in delivery_type" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="8" :xl="6">
              <el-form-item label="上架时间" class="collectTimeRange">
                <el-date-picker
                  v-model="queryParams.listTimeQuery"
                  type="daterange"
                  format="YYYY-MM-DD"
                  value-format="YYYY-MM-DD"
                  range-separator="-"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
                  class="query-date-picker"
                  clearable
                  style="width: 220px"
                />
              </el-form-item>
            </el-col>
            <el-col :span="8" :xl="6" class="page-actions-col page-actions-right">
              <el-form-item label-width="0" class="query-actions page-actions-right">
                <el-button type="primary" icon="Search" :loading="loading" @click="handleSearch">查询</el-button>
                <el-button type="primary" plain icon="Refresh" @click="handleReset">重置</el-button>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </el-card>

      <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
      <el-card class="table-card fixed-pagination-card" shadow="never">
        <div class="selected-summary">
          已选中：<span class="selected-count">{{ selectedRows.length }}</span> 个数据产品
        </div>

        <el-table
          ref="tableRef"
          v-loading="loading"
          :data="tableList"
          border
          class="product-table"
          row-key="prodId"
          height="100%"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="55" align="center" :reserve-selection="true" />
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
          <el-table-column prop="createByName" label="创建人" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.createByName) }}</template>
          </el-table-column>
          <el-table-column prop="listTime" label="上架时间" width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ formatCell(row.listTime) }}</template>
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

      <div class="detail-page-footer">
        <el-button plain type="primary" @click="handleBack">返回</el-button>
        <el-button type="primary" :disabled="selectedRows.length === 0" :loading="submitting" @click="handleSubmit">
          添加 {{ selectedRows.length }} 个 数据产品
        </el-button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, getCurrentInstance, reactive, ref, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, ElTable } from 'element-plus';
import Pagination from '@/components/Pagination/index.vue';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import { addZoneProduct, listCandidateProduct, type DtSpecialZoneProductVo } from '@/api/dataTrade/specialZone/geoSpatial';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, delivery_type } = toRefs<any>(proxy?.useDict('product_type', 'delivery_type'));

interface QueryParam {
  productName: string;
  productType: string;
  productNo: string;
  deliveryMode: string;
  listTimeQuery: string[];
  pageNum: number;
  pageSize: number;
}

const route = useRoute();
const router = useRouter();
const zoneId = computed(() => String(route.params.zoneId ?? ''));

const initQuery = (): QueryParam => ({
  productName: '',
  productType: '',
  productNo: '',
  deliveryMode: '',
  listTimeQuery: [],
  pageNum: 1,
  pageSize: 10
});

const sidebarCollapsed = ref(false); // 侧边栏是否折叠
const selectedIndustries = ref<string[]>([]); // 选中的行业分类
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>(); // 行业分类侧边栏实例
const queryParams = reactive<QueryParam>(initQuery()); // 查询参数
const tableList = ref<DtSpecialZoneProductVo[]>([]); // 表格数据
const selectedRows = ref<DtSpecialZoneProductVo[]>([]); // 选中的数据产品
const total = ref(0); // 总记录数
const loading = ref(false); // 表格数据正在加载中
const submitting = ref(false); // 提交表单是否正在加载
const tableRef = ref<InstanceType<typeof ElTable>>(); // 表格实例

/** 空值占位文本（列表字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 列表文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

// 格式化日期范围为查询字符串，结束日期补齐为 23:59:59
const formatDateRange = (dates: string[] | undefined): string | undefined => {
  if (!dates || dates.length !== 2) return undefined;
  return `${dates[0]} 00:00:00,${dates[1]} 23:59:59`;
};

// 构建查询参数
const buildListQuery = (): Record<string, any> => {
  const { listTimeQuery, ...rest } = queryParams;
  return {
    ...rest,
    zoneId: zoneId.value,
    industryCode: selectedIndustries.value.join(','),
    listTimeQuery: formatDateRange(listTimeQuery)
  };
};

// 重置当前页面状态
const resetState = () => {
  Object.assign(queryParams, initQuery());
  selectedIndustries.value = [];
  sidebarCollapsed.value = false;
  selectedRows.value = [];
  tableRef.value?.clearSelection();
  industrySidebarRef.value?.reset();
};

// 加载表格数据
const getTableData = async () => {
  if (!zoneId.value) return;
  loading.value = true;
  try {
    const res = await listCandidateProduct(buildListQuery());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

// 行业分类选择改变时触发
const handleIndustryChange = () => {
  queryParams.pageNum = 1;
  getTableData();
};

// 表格选择改变时触发
const handleSelectionChange = (rows: Record<string, unknown>[]) => {
  selectedRows.value = rows as unknown as DtSpecialZoneProductVo[];
};

// 搜索按钮点击时触发
const handleSearch = () => {
  queryParams.pageNum = 1;
  getTableData();
};

// 重置按钮点击时触发
const handleReset = () => {
  resetState();
  getTableData();
};

/** 透传专区名称，保持面包屑一致 */
const zoneTitleQuery = computed(() => String(route.query.zoneTitle || '').trim());

const pushZoneProductList = () => {
  if (!zoneId.value) {
    router.push('/specialZone');
    return;
  }
  router.push({
    path: `/geoSpatialDetail/${zoneId.value}`,
    query: { zoneTitle: zoneTitleQuery.value }
  });
};

// 返回专区数据产品管理页
const handleBack = () => {
  pushZoneProductList();
};

// 提交所选数据产品
const handleSubmit = async () => {
  if (!zoneId.value) {
    ElMessage.warning('缺少专区ID');
    return;
  }
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请至少选择一个数据产品');
    return;
  }

  submitting.value = true;
  try {
    await addZoneProduct({
      zoneId: zoneId.value,
      prodIds: selectedRows.value.map((p) => p.prodId)
    });
    ElMessage.success(`成功添加 ${selectedRows.value.length} 个数据产品`);
    pushZoneProductList();
  } catch {
    // 错误已在 request 拦截器中处理
  } finally {
    submitting.value = false;
  }
};

watch(
  () => zoneId.value,
  () => {
    resetState();
    getTableData();
  },
  { immediate: true }
);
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

.query-item-width {
  width: 220px !important;
}

.query-date-picker {
  --el-date-editor-width: 220px;
  --el-date-editor-daterange-width: 260px;
}

.query-form {
  :deep(.el-form-item) {
    margin-bottom: 14px;
  }

  :deep(.el-form-item__label) {
    color: #1f2d3d;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: 34px;
    border-radius: 2px;
    background: #fff;
    box-shadow: none;
  }
}

.collectTimeRange {
  :deep(.el-form-item__content) {
    flex-grow: 0;
  }
}

.query-actions {
  width: 100%;

  :deep(.el-form-item__content) {
    justify-content: flex-end;
  }
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

.selected-summary {
  flex-shrink: 0;
  margin-bottom: 10px;
  color: #409eff;
  font-size: 13px;

  .selected-count {
    font-weight: 600;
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

.page-actions-col {
  display: flex;
  align-items: center;
}

.page-actions-right {
  justify-content: flex-end;
}

.detail-page-footer {
  flex-shrink: 0;
  position: relative;
  z-index: 1;
  margin-top: -8px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  padding: 24px 24px 16px;
  background: #fff;
  box-shadow: 0 -4px 8px rgba(0, 0, 0, 0.08);
  border-radius: 8px 8px 0 0;
  overflow: hidden;

  .el-button {
    // width: 76px;
    // height: 36px;
    margin-left: 0;
    padding: 0;
    border-radius: 4px;
  }

  // 覆盖 element-ui 全局相邻按钮 margin-left，避免与 gap 叠加
  .el-button:not(.is-link):not(.is-text) + .el-button:not(.is-link):not(.is-text) {
    margin-left: 0;
  }
}
</style>
