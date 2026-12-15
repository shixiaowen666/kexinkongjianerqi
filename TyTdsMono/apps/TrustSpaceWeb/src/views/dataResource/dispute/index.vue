<!--
  标题：         index.vue
  功能：         数据资源公示（数据资源公示分页）
  当前版本：     1.5
  创建信息：     Created by  黄斌斌 on 2026-06-10
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-07-14
  修改内容：      接入 /basic-support/resource-publicity/list 接口，字段对齐后端定义
  修改人：        郭旭东
  修改时间：      2026-07-14
  修改内容：      使用 PageQueryForm、PageDataTable 组件重构查询与表格区域
  修改人：        郭旭东
  修改时间：      2026-07-20
  修改内容：      联调切换为 /basic-support/resource-publicity/page，类型对齐 DataResourcePublicityVo
  修改人：        郭旭东
  修改时间：      2026-09-07
  修改内容：      状态列样式与产品公示管理保持一致
  修改人：        郭旭东
  修改时间：      2026-09-14
  修改内容：      操作列新增结束公示（canEndPublicity 控制显隐）
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-22：列表文本列空值统一展示「无」（含资源标识码）
    -  2026-11-13：状态列改用字典 data_resource_publicity_status 渲染（dict-tag），移除 statusTone 五色体系 (修改人：沈鑫)
-->
<template>
  <div class="list-page">
    <!-- 查询表单 -->
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="false"
      label-width="110px"
      actions-inline
      :actions-col-span="12"
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <!-- 公示列表表格 -->
    <PageDataTable
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="publicityId"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      stripe
      table-class="dispute-table"
      @pagination="changePage"
    >
      <template #status="{ row }">
        <dict-tag :options="data_resource_publicity_status" :value="row.status" />
      </template>
      <template #actions="{ row }">
        <el-button type="primary" link @click="openDisputeList(row as TableRow)">查看异议</el-button>
        <el-button type="primary" link @click="openDetail(row as TableRow)">详情</el-button>
        <el-button v-if="canShowEndPublicity(row as TableRow)" type="primary" link @click="handleEndPublicity(row as TableRow)"> 结束公示 </el-button>
      </template>
    </PageDataTable>

    <!-- 异议明细弹窗 -->
    <DisputeDetailDialog ref="disputeDetailRef" />
  </div>
</template>

<script lang="ts" setup name="ResourceDispute">
import { ref, reactive, computed, onMounted, onUnmounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { pageResourcePublicity, endResourcePublicity } from '@/api/dataResource/dispute';
import type { ResourcePublicityQuery, ResourcePublicityVO } from '@/api/dataResource/dispute/types';
import type { PageQueryFieldConfig } from '@trustspace/components';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import DisputeDetailDialog from './components/disputeDetail.vue';
import { displayText } from '@/utils/formatter';

type TableRow = ResourcePublicityVO;

// ========== 路由与字典 ==========
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_publicity_status } = toRefs<any>(proxy?.useDict('data_resource_publicity_status'));
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const disputeDetailRef = ref<InstanceType<typeof DisputeDetailDialog> | null>(null);

/**
 * 是否展示「结束公示」：以后端 canEndPublicity === true 为准
 */
const canShowEndPublicity = (row: TableRow) => row.canEndPublicity === true;

// ========== 查询与表格配置 ==========
// 查询项：字段名与后端 query 参数一致；状态用字典 data_resource_publicity_status
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'resourceName', label: '资源名称', type: 'input', placeholder: '请输入资源名称', row: 1 },
  { prop: 'resourceNo', label: '资源标识码', type: 'input', placeholder: '请输入资源标识码', row: 1 },
  { prop: 'resourceOwner', label: '资源持有方', type: 'input', placeholder: '请输入资源持有方', row: 1 },
  {
    prop: 'status',
    label: '状态',
    type: 'select',
    options: data_resource_publicity_status.value,
    placeholder: '请选择状态',
    row: 1
  }
]);

// 表格列：prop 直接使用 DataResourcePublicityVo 字段；空值统一展示「无」
const tableColumns: PageTableColumn[] = [
  { type: 'index', label: '序号', width: 70, fixed: 'left' },
  { prop: 'resourceName', label: '资源名称', minWidth: 160, showOverflowTooltip: true, formatter: displayText },
  { prop: 'resourceNo', label: '资源标识码', minWidth: 160, showOverflowTooltip: true, formatter: displayText },
  { prop: 'resourceOwner', label: '资源持有方', minWidth: 160, showOverflowTooltip: true, formatter: displayText },
  { prop: 'objectionCount', label: '异议数', minWidth: 80, formatter: displayText },
  { prop: 'unhandledCount', label: '待处理', minWidth: 80, formatter: displayText },
  { prop: 'status', label: '状态', minWidth: 120, slot: 'status' },
  { label: '操作', width: 240, fixed: 'right', slot: 'actions' }
];

const initQuery = (): ResourcePublicityQuery => ({
  resourceName: '',
  resourceNo: '',
  resourceOwner: '',
  status: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<ResourcePublicityQuery>(initQuery());
const tableList = ref<TableRow[]>([]);
const total = ref(0);
const loading = ref(false);

// ========== 列表加载与操作 ==========
/** 组装列表查询参数（空字符串不传） */
const buildListQuery = (): ResourcePublicityQuery => {
  return {
    resourceName: queryParams.resourceName || undefined,
    resourceNo: queryParams.resourceNo || undefined,
    resourceOwner: queryParams.resourceOwner || undefined,
    status: queryParams.status || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

/** 加载公示分页列表 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await pageResourcePublicity(buildListQuery());
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (err) {
    console.error('资源异议列表加载失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 打开异议明细弹窗 */
const openDisputeList = (row: TableRow) => {
  const dialog = disputeDetailRef.value as unknown as { open: (data?: TableRow) => void } | null;
  dialog?.open(row);
};

/** 跳转公示主表详情 */
const openDetail = (row: TableRow) => {
  router.push(`/discpute/maindetail/${String(row.publicityId ?? '')}`);
};

/**
 * 结束公示：二次确认后调用接口并下发资源证书
 */
const handleEndPublicity = async (row: TableRow) => {
  const publicityId = row.publicityId;
  if (publicityId == null || publicityId === '') {
    ElMessage.warning('公示信息不存在');
    return;
  }
  try {
    await ElMessageBox.confirm('是否确认结束公示，提前结束将直接下发证书', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
  } catch {
    return;
  }

  try {
    await endResourcePublicity(publicityId);
    ElMessage.success('已结束公示并下发证书');
    await loadTableData();
  } catch (err) {
    console.error('结束资源公示失败：', err);
  }
};

/** 查询 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 重置 */
const handleReset = () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, initQuery());
  loadTableData();
};

/** 分页变更 */
const changePage = () => {
  loadTableData();
};

// ========== 生命周期 ==========
onMounted(() => {
  loadTableData();
});

onUnmounted(() => {
  tableList.value = [];
  Object.assign(queryParams, initQuery());
});
</script>

<style lang="scss" scoped></style>
