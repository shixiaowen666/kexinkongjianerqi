<!--
  标题：      DemandManage.vue
  功能：      需求管理列表页（左侧行业分类+检索表格+新增需求按钮）
  说明：      左侧行业分类、多条件检索、动态操作按钮、分页、完整复刻截图布局
  当前版本：   1.2
  创建信息：   Created by jiwei on 2026-06-11
  修改记录：
  修改人：        郭旭东
    - 2026-06-27：使用 IndustryCategorySidebar 公共组件替换 el-tree 行业分类
    - 2026-08-14：查询区改用 PageQueryForm
    - 2026-09-17：「创建需求」按钮移入表格卡片内
  修改人：        李杰
    - 2026-07-20：修改表格样式、功能
  修改人：        anran
    - 2026-07-24：补充页面与关联组件接口调用说明
-->
<template>
  <!--
    列表主视图：左侧为行业分类筛选，右侧为查询区 + 父表。
    当 showType 切换为 approve 时，当前列表页隐藏，改为展示响应详情页组件。
  -->
  <div v-if="showType === 'list'" class="list-page list-page--split" :class="{ 'is-sidebar-collapsed': sidebarCollapsed }">
    <!-- 公共行业分类侧栏：选中项通过 v-model 同步到 selectedIndustries -->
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
      >
        <template #actions>
          <el-button v-hasPermi="['trade:demand:buyerQuery']" type="primary" icon="Search" :loading="loading" @click="handleQuery">查询</el-button>
          <el-button type="primary" plain icon="Refresh" @click="resetQuery">重置</el-button>
        </template>
      </PageQueryForm>
      <!-- 表格卡片：工具栏 + 父表展示需求列表，展开行展示当前需求携带的 responseList 子表 -->
      <el-card class="table-card" shadow="never">
        <div class="table-toolbar">
          <el-button v-hasPermi="['trade:demand:buyerSave']" type="primary" icon="Plus" @click="openAddDemand">创建需求</el-button>
        </div>
        <el-table
          :data="tableList"
          v-loading="loading"
          class="data-table"
          row-key="demandId"
          :expand-row-keys="expandedDemandIds"
          border
          stripe
          height="100%"
          :row-class-name="getTableRowClassName"
        >
          <!-- 展开列：子表数据直接取父行 row.responseList，不再额外请求详情接口 -->
          <el-table-column type="expand" width="56" fixed="left">
            <template #default="{ row }">
              <div class="response-subtable">
                <div class="response-subtable__header">
                  <span>响应数商状</span>
                  <!-- <el-icon class="response-subtable__title-icon"><Paperclip /></el-icon> -->
                  <span class="response-subtable__count">{{ row.responseList?.length || row.responseCount || 0 }}</span>
                </div>
                <el-table :data="row.responseList || []" class="response-table" row-key="demandResNo" border>
                  <el-table-column prop="demandResNo" label="响应编号" min-width="120" align="left" show-overflow-tooltip />
                  <el-table-column label="关联订单" min-width="120" align="left" show-overflow-tooltip>
                    <template #default="{ row }">
                      <span v-if="!row.orderNo">无</span>
                      <el-link v-else type="primary" @click="viewOrder(row.orderId)">{{ row.orderNo }}</el-link>
                    </template>
                  </el-table-column>
                  <el-table-column prop="companyName" label="承接方名称" min-width="110" align="left" show-overflow-tooltip />
                  <el-table-column prop="createTime" label="承接时间" min-width="150" align="left" show-overflow-tooltip />
                  <el-table-column label="状态" width="160" align="left">
                    <template #default="{ row: childRow }">
                      <dict-tag :options="demand_status" :value="getResponseStatusValue(childRow)" />
                    </template>
                  </el-table-column>
                  <el-table-column prop="updateTime" label="更新时间" width="180" align="left" show-overflow-tooltip />
                  <el-table-column label="操作" width="140" fixed="right" align="left">
                    <template #default="{ row: childRow }">
                      <el-button v-hasPermi="['trade:demand:detail']" link type="primary" @click="openResponseDetail(row, childRow)">详情</el-button>
                      <el-button
                        v-if="getResponseStatusValue(childRow) == '6'"
                        v-hasPermi="['trade:demand:buyerConfirmResponse']"
                        link
                        type="primary"
                        @click="openConfirmPlan(row, childRow)"
                      >
                        确认方案
                      </el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="demandNo" label="需求编号" width="150" fixed="left" align="left" show-overflow-tooltip />

          <el-table-column prop="demandTitle" label="需求标题" min-width="160" align="left" show-overflow-tooltip />
          <el-table-column prop="productType" label="产品类型" width="100" align="left" show-overflow-tooltip>
            <template #default="{ row }">{{ getOptionLabel(row.productType, product_type) }}</template>
          </el-table-column>
          <el-table-column prop="industryCatId" label="行业分类" width="260" align="left" show-overflow-tooltip>
            <template #default="{ row }">{{ getIndustryLabel(row.industryCatId, row.industryCatName) }}</template>
          </el-table-column>
          <el-table-column label="需求状态" width="160" align="left" show-overflow-tooltip>
            <template #default="{ row }"><dict-tag :options="demand_status" :value="row.demandStatus" /></template>
          </el-table-column>
          <el-table-column prop="responseCount" label="需求响应数" width="100" align="left" show-overflow-tooltip />
          <el-table-column prop="createTime" label="创建时间" width="170" align="left" show-overflow-tooltip />
          <el-table-column label="操作" fixed="right" width="220" align="left" show-overflow-tooltip>
            <template #default="{ row }">
              <el-button v-hasPermi="['trade:demand:detail']" link type="primary" @click="viewDetail(row)">详情</el-button>
              <el-button
                v-for="btn in getOperateBtns(row)"
                :key="btn.key"
                v-hasPermi="[getOperatePermi(btn.key)]"
                link
                type="primary"
                @click="handleOperate(btn.key, row)"
              >
                {{ btn.key === 'productOrder' ? `${btn.label}(${row.finishResponseNum || 0})` : btn.label }}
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
    <DemandForm v-if="showDemandForm" ref="demandForm" @close="closeDemandForm" />
  </div>
  <ResponseAuditDetail v-else @back="showType = 'list'"></ResponseAuditDetail>
</template>

<script lang="ts" setup name="DemandManage">
import { computed, reactive, ref, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessageBox, ElMessage } from 'element-plus';
import DemandForm from './demandForm.vue';
import ResponseAuditDetail from './responseAuditDetail.vue';
import { useRouter } from 'vue-router';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
/**
 * 接口调用说明：
 * 1. fetchDemandList：买方需求分页列表
 * 2. listOrderableResponses：待订购响应方案列表
 * 3. withdrawDemand / upDemand / downDemand：需求状态操作
 * 4. demandForm -> fetchDemandDetail / saveOrUpdateDemand：需求新增编辑
 * 5. responseAuditDetail -> fetchDemandDetail / buyerConfirmResponse：响应方案确认与驳回
 */
import { fetchDemandList, listOrderableResponses, withdrawDemand, upDemand, downDemand } from '@/api/userCenter/demandManage';
import type { DemandOrderableResponseVO, DemandRow, DemandResponse } from '@/api/userCenter/demandManage/types';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

interface QueryParam {
  demandNo: string;
  demandTitle: string;
  productType: string;
  demandStatus: string;
  createTimeRange: string[] | null;
  pageNum: number;
  pageSize: number;
}

const showType = ref<'list' | 'approve'>('list');
const showDemandForm = ref(false);

const router = useRouter();
const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, demand_status } = toRefs<any>(proxy?.useDict('product_type', 'demand_status'));

// 需求状态值和文案映射。
const demandStatusLabelMap = computed(() => {
  const map: Record<string, string> = {};
  (demand_status.value || []).forEach((item: any) => {
    map[item.value] = item.label;
  });
  return map;
});

// 查询区可选的需求状态。
const demandStatusOptions = computed(() => {
  const allowedStatus = new Set(['1', '7', '8', '9', '11', '12']);
  return (demand_status.value || []).filter((item: any) => allowedStatus.has(String(item.value))).map((item: any) => item.label);
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'demandNo', label: '需求编号', type: 'input', placeholder: '请输入需求编号' },
  { prop: 'demandTitle', label: '需求标题', type: 'input', placeholder: '请输入需求标题' },
  { prop: 'productType', label: '产品类型', type: 'select', options: product_type.value, placeholder: '请选择产品类型' },
  { prop: 'demandStatus', label: '需求状态', type: 'select', options: demandStatusOptions.value, placeholder: '请选择需求状态' },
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

// 缓存行业分类选项。
const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};

// 关闭需求表单弹窗。
function closeDemandForm() {
  showDemandForm.value = false;
}

// ==================== 状态映射 ====================

// 根据选项值返回展示文案。
const getOptionLabel = (value?: string | number, options: Array<{ value: string | number; label: string }> = []) => {
  if (value === undefined || value === null || value === '') return '无';
  return options.find((item) => String(item.value) === String(value))?.label || String(value);
};

// 行业分类优先显示选项文案，没有时回退接口名称。
const getIndustryLabel = (value?: string | number, fallback?: string) => {
  if (value === undefined || value === null || value === '') {
    return fallback || '无';
  }
  const matched = industryOptions.value.find((item) => String(item.value) === String(value));
  return matched?.label || fallback || String(value);
};

/** 根据需求状态及接口操作权限获取操作按钮 */
const getOperateBtns = (row: DemandRow): Array<{ key: string; label: string }> => {
  const statusLabel = getDemandStatusLabel(row.demandStatus);
  let buttons: Array<{ key: string; label: string }> = [];
  switch (statusLabel) {
    case '审核中':
      buttons = [{ key: 'withdraw', label: '撤回' }];
      break;
    case '匹配中':
      buttons = row.downStatus === 1 ? [{ key: 'offline', label: '下架' }] : [];
      break;
    case '已下架':
      if (row.upStatus === 1) {
        buttons.push({ key: 'reOnline', label: '重新上架' });
      }
      break;
    case '已驳回':
      buttons = [{ key: 'edit', label: '重新提交' }];
      break;
    case '已撤回':
      buttons = [{ key: 'edit', label: '编辑' }];
      break;
    default:
      buttons = [];
  }

  if ((row.finishResponseNum || 0) > 0) {
    buttons.push({ key: 'productOrder', label: '订购' });
  }

  return buttons;
};

const getOperatePermi = (key: string) => {
  switch (key) {
    case 'withdraw':
      return 'trade:demand:withdrawDemand';
    case 'offline':
    case 'reOnline':
      return 'trade:demand:upDown';
    case 'edit':
      return 'trade:demand:buyerSave';
    case 'productOrder':
      return 'trade:demand:orderDemand';
    default:
      return '';
  }
};

/** 格式化日期范围为起止查询参数，结束日期补齐为 23:59:59 */
const formatDateRange = (dates: string[] | null): { startTime: string; endTime: string } | undefined => {
  if (!dates || dates.length !== 2) return undefined;
  return {
    startTime: `${dates[0]} 00:00:00`,
    endTime: `${dates[1]} 23:59:59`
  };
};

// 子表状态优先取 responseSatatus，没有则回退 responseStatus。
const getResponseStatusValue = (row: DemandResponse) => String((row as any).responseSatatus || (row as any).responseStatus || '');

// 需求状态文案。
const getDemandStatusLabel = (value?: string | number) => demandStatusLabelMap.value[String(value)] || String(value ?? '无');

// 判断是否存在子表。
const hasResponseList = (row: DemandRow) => (row.responseList || []).length > 0;

// 无子表时隐藏展开图标。
const getTableRowClassName = ({ row }: { row: DemandRow }) => {
  return hasResponseList(row) ? '' : 'row--no-response';
};

// ==================== 表格数据（API 驱动） ====================
const tableList = ref<DemandRow[]>([]);
const expandedDemandIds = ref<number[]>([]);
const total = ref(0);
const loading = ref(false);

// ==================== 查询参数初始化 ====================
const initQuery = (): QueryParam => ({
  demandNo: '',
  demandTitle: '',
  productType: '',
  demandStatus: '',
  createTimeRange: null,
  pageNum: 1,
  pageSize: 10
});
const queryParams = reactive<QueryParam>(initQuery());

// 加载列表数据。
const fetchData = async () => {
  loading.value = true;
  try {
    const params: Record<string, any> = {
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    };
    if (queryParams.demandNo) params.demandNo = queryParams.demandNo;
    if (queryParams.demandTitle) params.demandTitle = queryParams.demandTitle;
    if (queryParams.productType) params.productType = queryParams.productType;
    if (queryParams.demandStatus) {
      // 中文 label → 字典 code
      const statusItem = (demand_status.value || []).find((item: any) => item.label === queryParams.demandStatus);
      if (statusItem) params.demandStatus = statusItem.value;
    }
    if (selectedIndustries.value.length) {
      params.industryCatId = selectedIndustries.value.join(',');
    }
    if (queryParams.createTimeRange?.length === 2) {
      const timeRange = formatDateRange(queryParams.createTimeRange);
      if (timeRange) Object.assign(params, timeRange);
    }

    const res = await fetchDemandList(params);
    const data = res as any;
    tableList.value = data.rows ?? [];
    expandedDemandIds.value = tableList.value.filter(hasResponseList).map((row) => row.demandId);
    total.value = data.total ?? 0;
  } catch {
    tableList.value = [];
    expandedDemandIds.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// ==================== 页面事件方法 ====================
// 切换行业筛选。
const handleIndustryChange = () => {
  queryParams.pageNum = 1;
  fetchData();
};

// 查询
const handleQuery = () => {
  queryParams.pageNum = 1;
  fetchData();
};

// 重置
const resetQuery = () => {
  Object.assign(queryParams, initQuery());
  industrySidebarRef.value?.reset();
  fetchData();
};

// 分页切换
const changePage = () => {
  fetchData();
};

// 创建需求
const openAddDemand = () => {
  // showDemandForm.value = true;
  router.push('/userAddDemandForm');
};

// 查看订单
const viewOrder = (orderId) => {
  router.push('/orderManageDetail/' + orderId);
};

// 查看详情
const viewDetail = (row: DemandRow) => {
  router.push({
    path: `/responseAuditDetail/${row.demandId}`,
    // 主表详情：审核记录以需求编号 demandNo 查询
    query: { demandNo: String(row.demandNo) }
  });
};

// 查看响应方案详情。
const openResponseDetail = (row: DemandRow, childRow: DemandResponse & { responseId?: number | string; flowTaskId?: number | string }) => {
  router.push({
    path: `/responseAuditDetail/${row.demandId}`,
    query: {
      responseId: String(childRow.responseId),
      flowTaskId: String(childRow.flowTaskId),
      // 响应子表详情：审核记录以响应编号 demandResNo 查询
      demandNo: String(row.demandNo),
      demandResNo: String(childRow.demandResNo)
    }
  });
};

// 打开确认方案页。
const openConfirmPlan = (row: DemandRow, childRow: DemandResponse & { responseId?: number | string; flowTaskId?: number | string }) => {
  router.push({
    path: `/responseAuditDetail/${row.demandId}`,
    query: {
      mode: 'audit',
      responseId: String(childRow.responseId),
      flowTaskId: String(childRow.flowTaskId),
      demandNo: String(row.demandNo),
      demandResNo: String(childRow.demandResNo)
    }
  });
};

// 打开订购页。
const openProductOrder = async (row: DemandRow) => {
  const res = await listOrderableResponses(row.demandId);
  const orderableList = (res.data || []) as DemandOrderableResponseVO[];
  if (!orderableList.length) {
    ElMessage.warning('暂无可订购响应方案');
    return;
  }
  router.push({
    path: `/demandProductOrder/${row.demandId}`,
    query: {
      orderableList: encodeURIComponent(JSON.stringify(orderableList))
    }
  });
};

// 行内操作分发
const handleOperate = async (key: string, row: DemandRow) => {
  switch (key) {
    case 'edit':
      router.push({
        path: '/userEditDemandForm/' + row.demandId,
        query: getDemandStatusLabel(row.demandStatus) === '已驳回' ? { resubmit: 'true' } : undefined
      });
      break;
    case 'withdraw':
      ElMessageBox.confirm('确定要撤回这条需求吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(async () => {
          await withdrawDemand(row.demandId);
          ElMessage.success('撤回成功');
          fetchData();
        })
        .catch(() => {});
      break;
    case 'offline':
      ElMessageBox.confirm('下架后数据无法恢复，确定要下架这条数据吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(async () => {
          await downDemand(row.demandId);
          ElMessage.success('下架成功');
          fetchData();
        })
        .catch(() => {});
      break;
    case 'productOrder':
      await openProductOrder(row);
      break;
    case 'auditPlan':
      showType.value = 'approve';
      break;
    case 'reOnline':
      ElMessageBox.confirm('确定要重新上架这条数据吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(async () => {
          await upDemand(row.demandId);
          ElMessage.success('上架成功');
          fetchData();
        })
        .catch(() => {});
      break;
    case 'del':
      ElMessageBox.confirm('确定要删除这条数据吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(() => {
          // 点击确定后的逻辑
          ElMessage.success('删除成功');
        })
        .catch(() => {});
      break;
  }
};

onMounted(() => {
  fetchData();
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
    margin-top: 16px;
  }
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

.data-table {
  font-size: 14px;
  color: #334155;

  :deep(.row--no-response .el-table__expand-icon) {
    visibility: hidden;
    pointer-events: none;
  }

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
  :deep(.el-table__expanded-cell) {
    padding: 12px 16px 16px;
    background: #f8fbff;
  }
  :deep(.el-table__cell .cell) {
    white-space: nowrap;
  }
}

.response-subtable {
  width: calc(100% - 50px);
  margin: 0 auto;
  padding: 12px 16px 16px;
  box-sizing: border-box;
  border: 1px solid #bdd2ee;
  border-radius: 10px;
  overflow: hidden;
  background: #fff;
}

.response-subtable__header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 0 10px;
  color: #365172;
  font-size: 14px;
  font-weight: 600;
}

.response-subtable__title-icon {
  order: -1;
  color: #e64242;
  font-size: 15px;
  transform: rotate(-45deg);
}

.response-subtable__count {
  min-width: 20px;
  height: 16px;
  padding: 0 5px;
  border-radius: 8px;
  color: #3b82f6;
  font-size: 11px;
  font-weight: 500;
  line-height: 16px;
  text-align: center;
  background: #eaf2ff;
}

.response-table {
  --el-table-border-color: transparent;
  --el-table-row-hover-bg-color: #f5f8fc;
  overflow: hidden;
  border-radius: 8px;

  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }

  :deep(.el-table__header-wrapper th.el-table__cell) {
    height: 32px;
    padding: 0;
    color: #111827;
    font-size: 14px;
    font-weight: 600;
    background: #aec4e0;
    border-bottom: 0;
  }

  :deep(.el-table__header-wrapper th:first-child) {
    border-radius: 8px 0 0 8px;
  }

  :deep(.el-table__header-wrapper th:last-child) {
    border-radius: 0 8px 8px 0;
  }

  :deep(.el-table__body) {
    border-collapse: separate;
    border-spacing: 0 7px;
  }

  :deep(.el-table__body-wrapper) {
    margin-top: -7px;
  }

  :deep(.el-table__body tr) {
    height: 31px;
  }

  :deep(.el-table__body td.el-table__cell) {
    padding: 0;
    color: #365172;
    font-size: 14px;
    background: #f4f7fb;
    border-bottom: 0;
  }

  :deep(.el-table__cell .cell) {
    white-space: nowrap;
  }

  :deep(.el-table__body td:first-child) {
    border-radius: 8px 0 0 8px;
  }

  :deep(.el-table__body td:last-child) {
    border-radius: 0 8px 8px 0;
  }

  :deep(.el-table__body .el-button) {
    padding: 0;
    font-size: 14px;
  }

  :deep(.el-table__body .el-tag) {
    height: auto;
    padding: 0;
    color: #365172;
    line-height: inherit;
    background: transparent;
    border: 0;
  }

  :deep(.el-table__empty-block) {
    min-height: 120px;
  }
}

/* 3-待数商承接（黄 #ffbf36） */
/* 1-审核中 / 7-匹配中（青绿 #2fc0a8） */
/* 4-已承接(待提交方案) / 5-已承接(待评估方案) / 6-已承接(待需方确认)（蓝 #177fff） */
/* 10-已完成 / 12-已订购（蓝 #177fff） */
/* 9-已驳回（红 #d83437） */
/* 8-已下架 / 11-已撤回（灰 #888888） */
</style>
