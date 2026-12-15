<!--
  标题：         index.vue
  功能：         卖方需求管理列表
  说明：         卖方响应过的需求列表，包含多条件检索、分页和详情/承接相关操作
  当前版本：     1.3
  创建信息：     Created by 黄斌斌 on 2026-06-24
  修改记录：
  修改人：        郭旭东
  -  2026-06-27：使用 IndustryCategorySidebar 公共组件替换 IndustryClassification
  修改人：        anran
  -  2026-07-16：切换至卖方响应需求真实接口 merchantList
  -  2026-09-10：详情跳转按响应子表传参（demandResNo + responseId），供详情页审核记录查询
  修改人：        郭旭东
  -  2026-08-14：查询区改用 PageQueryForm
  修改人：       沈鑫
  -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动，移除页内重复的卡片 flex 样式
 -->
<template>
  <div v-if="showType === 'list'" class="list-page">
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
        <el-button v-hasPermi="['trade:demand:merchantQuery']" type="primary" icon="Search" :loading="loading" @click="handleQuery">查询</el-button>
        <el-button type="primary" plain icon="Refresh" @click="resetQuery">重置</el-button>
      </template>
    </PageQueryForm>

    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="table-card fixed-pagination-card" shadow="never">
      <el-table v-loading="loading" :data="tableList" class="data-table" row-key="demandId" border stripe height="100%">
        <el-table-column prop="demandNo" label="需求编号" min-width="140" fixed="left" show-overflow-tooltip />
        <el-table-column label="关联订单" min-width="130">
          <template #default="{ row }">
            <span v-if="!row.orderNo">无</span>
            <el-link v-else type="primary" :underline="false" @click="viewOrder(row.orderId)">{{ row.orderNo }}</el-link>
          </template>
        </el-table-column>
        <el-table-column prop="demandTitle" label="需求标题" min-width="160" show-overflow-tooltip />
        <el-table-column prop="productType" label="产品类型" width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ getOptionLabel(row.productType, product_type) }}</template>
        </el-table-column>
        <el-table-column prop="industryCatId" label="行业分类" width="270" show-overflow-tooltip>
          <template #default="{ row }">{{ getIndustryLabel(row.industryCatId) }}</template>
        </el-table-column>
        <el-table-column prop="demandRequesterName" label="需求方" width="120" show-overflow-tooltip />
        <el-table-column prop="demandStatus" label="需求状态" min-width="180">
          <template #default="{ row }"><dict-tag :options="demand_status" :value="row.demandStatus" /></template>
        </el-table-column>
        <el-table-column prop="responseCount" label="需求响应数" width="110" align="center" show-overflow-tooltip />
        <el-table-column prop="createTime" label="创建时间" min-width="170" show-overflow-tooltip />
        <el-table-column label="操作" fixed="right" min-width="180">
          <template #default="{ row }">
            <el-button v-hasPermi="['trade:demand:detail']" link type="primary" @click="viewDetail(row)">详情</el-button>
            <el-button
              v-for="btn in getOperateBtns(row.demandStatus)"
              :key="btn.key"
              v-hasPermi="[getOperatePermi(btn.key)]"
              link
              type="primary"
              @click="handleOperate(btn.key, row)"
            >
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

  <SubmitSolution ref="submitSolution" @success="loadList" />
</template>

<script lang="ts" setup name="DemandManage">
import { computed, getCurrentInstance, reactive, ref, toRefs, useTemplateRef, type ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import SubmitSolution from './SubmitSolution.vue';
import { useRouter } from 'vue-router';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';
import { listIndustryCategory } from '@/api/industryCategory';
import {
  listMerchantDemand,
  type PlatformAdminDemandListItem,
  type PlatformAdminDemandListQuery,
  withdrawMerchantDemandPlan
} from '@/api/dataTrade/demandManage';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, demand_status } = toRefs<any>(proxy?.useDict('product_type', 'demand_status'));

const industryOptions = ref<IndustryCategoryOption[]>([]);

interface QueryParam {
  demandNo: string;
  demandTitle: string;
  productType: string;
  industryCatId: string[];
  demandStatus: string;
  demandRequesterName: string;
  createTimeRange: string[] | null;
  pageNum: number;
  pageSize: number;
}

const showType = ref<'list' | 'approve'>('list');
const submitSolutionRef = useTemplateRef('submitSolution');

const initQuery = (): QueryParam => ({
  demandNo: '',
  demandTitle: '',
  productType: '',
  industryCatId: [],
  demandStatus: '',
  demandRequesterName: '',
  createTimeRange: null,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
const tableList = ref<PlatformAdminDemandListItem[]>([]);
const total = ref(0);
const loading = ref(false);

// 根据选项值返回展示文案。
const getOptionLabel = (value?: string | number, options: Array<{ value: string | number; label: string }> = []) => {
  if (value === undefined || value === null || value === '') return '-';
  return options.find((item) => String(item.value) === String(value))?.label || String(value);
};

// 行业分类优先显示选项文案。
const getIndustryLabel = (value?: string | number) => {
  return getOptionLabel(value, industryOptions.value || []);
};

// 查询区可选的需求状态。
const demandStatusOptions = computed(() =>
  (demand_status.value || []).filter((item: { value: string | number; label: string }) => {
    const status = Number(item.value);
    return status >= 3 && status <= 11;
  })
);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'demandNo', label: '需求编号', type: 'input', placeholder: '请输入需求编号' },
  { prop: 'demandTitle', label: '需求标题', type: 'input', placeholder: '请输入需求标题' },
  { prop: 'productType', label: '产品类型', type: 'select', options: product_type.value, placeholder: '请选择产品类型' },
  {
    prop: 'industryCatId',
    label: '行业分类',
    type: 'select',
    options: industryOptions.value,
    placeholder: '请选择行业分类',
    componentProps: {
      multiple: true,
      collapseTags: true,
      collapseTagsTooltip: true,
      maxCollapseTags: 2
    }
  },
  { prop: 'demandStatus', label: '需求状态', type: 'select', options: demandStatusOptions.value, placeholder: '请选择需求状态' },
  { prop: 'demandRequesterName', label: '需求方', type: 'input', placeholder: '请输入需求方' },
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

// 需求状态文案。
const getDemandStatusLabel = (value?: string | number) => getOptionLabel(value, demand_status.value || []);

// 根据状态返回操作按钮。
const getOperateBtns = (status?: string | number): Array<{ key: string; label: string }> => {
  const label = getDemandStatusLabel(status);
  switch (label) {
    case '待数商承接':
      return [{ key: 'approve', label: '承接评估' }];
    case '已承接(待提交方案)':
      return [{ key: 'submit', label: '提交方案' }];
    case '已驳回':
      return [{ key: 'reSubmit', label: '重新提交' }];
    case '已承接(待评估方案)':
      return [{ key: 'withdraw', label: '撤回' }];
    case '已承接(待需方确认)':
    case '已完成':
    case '已下架':
      return [];
    default:
      return [];
  }
};

// 操作权限标识。
const getOperatePermi = (key: string) => {
  switch (key) {
    case 'approve':
      return 'trade:response:auditMatchSupplier';
    case 'submit':
    case 'reSubmit':
      return 'trade:response:submit';
    case 'withdraw':
      return 'trade:response:withdrawPlan';
    default:
      return '';
  }
};

// 将表单字段转换为接口查询参数。
const buildQueryParams = (): PlatformAdminDemandListQuery => ({
  demandNo: queryParams.demandNo,
  industryCatId: queryParams.industryCatId,
  demandTitle: queryParams.demandTitle,
  productType: queryParams.productType,
  demandStatus: queryParams.demandStatus,
  startTime: queryParams.createTimeRange?.[0] ? `${queryParams.createTimeRange[0]} 00:00:00` : '',
  endTime: queryParams.createTimeRange?.[1] ? `${queryParams.createTimeRange[1]} 23:59:59` : '',
  demandRequesterName: queryParams.demandRequesterName,
  pageSize: queryParams.pageSize,
  pageNum: queryParams.pageNum
});

const unwrapListResponse = (payload: {
  total?: number;
  rows?: PlatformAdminDemandListItem[];
  data?: { total?: number; rows?: PlatformAdminDemandListItem[] };
}) => {
  if (payload?.data && (Array.isArray(payload.data.rows) || typeof payload.data.total !== 'undefined')) {
    return payload.data;
  }
  return payload;
};

// 加载列表数据。
const loadList = async () => {
  loading.value = true;
  try {
    const res = await listMerchantDemand(buildQueryParams());
    const data = unwrapListResponse(res as any);
    tableList.value = data.rows || [];
    total.value = data.total || 0;
  } finally {
    loading.value = false;
  }
};

// 加载行业分类下拉选项；失败时不影响列表查询。
const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

// 执行查询。
const handleQuery = () => {
  queryParams.pageNum = 1;
  loadList();
};

// 重置查询条件。
const resetQuery = () => {
  Object.assign(queryParams, initQuery());
  loadList();
};

// 切换分页。
const changePage = () => {
  loadList();
};

// 查看订单。
const viewOrder = (orderId: string) => {
  router.push('/orderManageDetail/' + orderId);
};

// 查看详情。
const viewDetail = (row: PlatformAdminDemandListItem) => {
  router.push({
    path: '/merDemandManage/responseAuditDetail',
    query: {
      id: String(row.demandId),
      auditStatus: getDemandStatusLabel(row.demandStatus),
      // 响应子表详情：审核记录以响应编号 demandResNo 查询，responseId 作为额外参数
      responseId: String(row.responseId),
      flowTaskId: String(row.flowTaskId),
      demandResNo: String(row.demandResNo)
    }
  });
};

// 处理行内操作。
const handleOperate = async (key: string, row: PlatformAdminDemandListItem) => {
  switch (key) {
    case 'approve':
      router.push({
        path: '/merDemandManage/acceptEvaluation',
        query: { id: String(row.demandId || '') }
      });
      break;
    case 'submit':
    case 'reSubmit':
      submitSolutionRef.value?.open(row);
      break;
    case 'withdraw':
      if (!row.responseId) {
        ElMessage.error('缺少响应ID');
        return;
      }
      await proxy?.$modal.confirm('确认撤回已提交方案吗？');
      await withdrawMerchantDemandPlan(row.responseId);
      ElMessage.success('撤回成功');
      loadList();
      break;
  }
};

void loadIndustryOptions();
loadList();
</script>

<style lang="scss" scoped>
.table-card {
  border: 0;
  border-radius: 2px;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

.data-table {
  font-size: 14px;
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

/* 1-审核中 / 7-匹配中（青绿 #2fc0a8） */
/* 3-待数商承接（黄 #ffbf36） */
/* 4-已承接(待提交方案) / 5-已承接(待评估方案) / 6-已承接(待需方确认)（蓝 #177fff） */
/* 10-已完成 / 12-已订购（蓝 #177fff） */
/* 9-已驳回（红 #d83437） */
/* 8-已下架 / 11-已撤回（灰 #888888） */
</style>
