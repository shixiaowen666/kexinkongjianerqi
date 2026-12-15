<!--
  标题：      index.vue
  功能：      生态管理-需求库列表
  说明：      需求检索、列表分页、录入需求入口及详情/跟进/编辑/删除/发布到超市操作（列表态）
  当前版本：   1.0
  创建信息：   Created by yaolei on 2026-12-07
-->
<template>
  <div class="list-page">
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

    <el-card class="table-card fixed-pagination-card" shadow="never">
      <div class="table-toolbar">
        <el-button type="primary" icon="Plus" @click="handleEntry">录入需求</el-button>
      </div>

      <el-table v-loading="loading" :data="tableList" class="data-table" row-key="id" border stripe height="100%">
        <el-table-column prop="requirementNo" label="需求编号" min-width="140" fixed="left" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.requirementNo) }}</template>
        </el-table-column>
        <el-table-column prop="demandName" label="需求名称" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <el-button type="primary" link @click="handleDetail(row)">{{ formatCell(row.demandName) }}</el-button>
          </template>
        </el-table-column>
        <el-table-column prop="industryType" label="行业" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag v-if="row.industryType" :options="dt_industry_type" :value="row.industryType" />
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column prop="proposerName" label="提出方" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.proposerName) }}</template>
        </el-table-column>
        <el-table-column prop="urgency" label="紧急程度" width="100" align="center">
          <template #default="{ row }">
            <span class="urgency-tag">{{ getUrgencyLabel(row.urgency) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="requirementType" label="类型" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.requirementType) }}</template>
        </el-table-column>
        <el-table-column prop="entryTime" label="录入时间" width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.entryTime) }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" min-width="120">
          <template #default="{ row }"><dict-tag :options="EcoDemandStatus" :value="String(row.status ?? '')" /></template>
        </el-table-column>
        <el-table-column prop="responsibleDept" label="认领/负责部门" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.responsibleDept) }}</template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.remark) }}</template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" min-width="240">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
            <el-button type="primary" link @click="handleFollow(row)">跟进</el-button>
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="primary" link @click="handleDelete(row)">删除</el-button>
            <el-button type="primary" link @click="handlePublishToMarket(row)">发布到超市</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="loadList" />
    </el-card>
  </div>
</template>

<script lang="ts" setup name="RequirementPool">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs, type ComponentInternalInstance } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { listRequirementPoolPage } from '@/api/dataTrade/ecosystem/requirementPool';
import type { RequirementPoolListItem, RequirementPoolListQuery, RequirementUrgencyLevel } from '@/api/dataTrade/ecosystem/requirementPool/types';

/** 页面查询条件：四个筛选项 + 分页 */
type QueryParam = RequirementPoolListQuery;

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// EcoDemandStatus：需求状态；dt_industry_type：行业类型；demand_priority：紧急程度回显兜底
const { EcoDemandStatus, dt_industry_type, demand_priority } = toRefs<any>(proxy?.useDict('EcoDemandStatus', 'dt_industry_type', 'demand_priority'));

const initQuery = (): QueryParam => ({
  demandName: '',
  industryType: '',
  urgency: '',
  status: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
const tableList = ref<RequirementPoolListItem[]>([]);
const total = ref(0);
const loading = ref(false);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'demandName', label: '需求名称', type: 'input', placeholder: '请输入需求名称' },
  { prop: 'industryType', label: '行业', type: 'select', options: dt_industry_type.value || [], placeholder: '请选择行业', clearable: true },
  { prop: 'urgency', label: '紧急程度', type: 'select', options: demand_priority.value || [], placeholder: '请选择紧急程度', clearable: true },
  { prop: 'status', label: '状态', type: 'select', options: EcoDemandStatus.value || [], placeholder: '请选择状态', clearable: true }
]);

const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null || value === '') return '无';
  return String(value);
};

/** 紧急程度回显：按字典 demand_priority 匹配，匹配不到原样展示 */
const getUrgencyLabel = (level?: RequirementUrgencyLevel) => {
  const fromDict = (demand_priority.value || []).find((item: { value: string }) => String(item.value) === String(level ?? ''));
  return fromDict?.label || formatCell(level);
};

/** 组装列表查询参数（空值不传） */
const buildListQuery = (): RequirementPoolListQuery => ({
  demandName: queryParams.demandName || undefined,
  industryType: queryParams.industryType || undefined,
  urgency: queryParams.urgency || undefined,
  status: queryParams.status || undefined,
  pageNum: queryParams.pageNum,
  pageSize: queryParams.pageSize
});

/** 查询列表：GET /eco/demand/list，兼容分页数据在顶层或 data 下两种返回结构 */
const loadList = async () => {
  loading.value = true;
  try {
    const res: any = await listRequirementPoolPage(buildListQuery());
    const data = Array.isArray(res?.rows) ? res : res?.data || {};
    tableList.value = data.rows || [];
    total.value = data.total ?? 0;
  } catch {
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  loadList();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  handleSearch();
};

const handleEntry = () => {
  ElMessage.info('录入需求表单开发中，敬请期待');
};

// 以下详情/跟进/编辑/发布到超市为占位实现，待对应接口与页面就绪后替换
const handleDetail = (row: RequirementPoolListItem) => {
  ElMessage.info(`需求「${row.demandName || ''}」详情页开发中`);
};

const handleFollow = (row: RequirementPoolListItem) => {
  ElMessage.info(`需求「${row.demandName || ''}」跟进功能开发中`);
};

const handleEdit = (row: RequirementPoolListItem) => {
  ElMessage.info(`需求「${row.demandName || ''}」编辑功能开发中`);
};

const handlePublishToMarket = async (row: RequirementPoolListItem) => {
  try {
    await ElMessageBox.confirm(`确认将需求「${row.demandName || ''}」发布到超市？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    ElMessage.success('发布成功（演示）');
    loadList();
  } catch {
    /** 用户取消 */
  }
};

const handleDelete = async (row: RequirementPoolListItem) => {
  try {
    await ElMessageBox.confirm(`确认删除需求「${row.demandName || ''}」？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    ElMessage.success('删除成功（演示）');
    loadList();
  } catch {
    /** 用户取消 */
  }
};

onMounted(() => {
  loadList();
});
</script>

<style lang="scss" scoped>
.urgency-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 500;
  color: #fff;
  line-height: 1;
  background: #4080ff;
}
</style>
