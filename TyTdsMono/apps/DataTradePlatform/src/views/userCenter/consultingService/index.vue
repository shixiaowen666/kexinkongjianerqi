<!--
  标题：         index.vue
  功能：         咨询管理页面
  当前版本：     1.3
  创建信息：     Created by  黄斌斌 on 2026-06-12
  修改记录：
                7-20 李杰 修改表格样式、功能
                7-20 姚磊 主列表等功能接口联调
  修改人：        郭旭东
    - 2026-08-14：查询区改用 PageQueryForm
    - 2026-09-17：查询区（Tab+表单）业务页统一整体内边距 16px（对齐合同模板，不改公共组件）
    - 2026-09-17：「创建咨询」按钮移入表格卡片内
  修改人：       沈鑫
    - 2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
 -->

<template>
  <div class="list-page">
    <div class="consulting-query">
      <PageQueryForm
        :model="queryParams"
        :fields="queryFields"
        :loading="loading"
        label-width="110px"
        input-background="#f7f8fa"
        reset-button-type="primary"
        :actions-inline="true"
        :reset-fields-on-reset="false"
        @search="handleSearch"
        @reset="handleReset"
      >
        <template #header>
          <el-tabs v-model="activeTab" @tab-change="handleTabChange">
            <el-tab-pane v-for="tab in tabList" :key="String(tab.value)" :label="tab.label" :name="tab.value" />
          </el-tabs>
        </template>
      </PageQueryForm>
    </div>

    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="table-card fixed-pagination-card" shadow="never">
      <div class="table-toolbar">
        <el-button type="primary" @click="createDialogVisible = true">
          <svg-icon icon-class="add" />
          创建咨询
        </el-button>
      </div>
      <el-table v-loading="loading" :data="tableList" class="data-table" row-key="id" height="100%">
        <el-table-column prop="consultCode" fixed="left" label="咨询编号" width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.consultCode) }}</template>
        </el-table-column>
        <el-table-column label="关联订单" width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.orderCode" class="link-text" @click="handleOrderClick(row)">{{ row.orderCode }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="consultType" label="咨询类型" width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.consultType) }}</template>
        </el-table-column>
        <el-table-column prop="productName" label="数据资源/产品名称" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.productName) }}</template>
        </el-table-column>
        <el-table-column prop="questionDesc" label="问题描述" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.questionDesc) }}</template>
        </el-table-column>
        <el-table-column prop="status" label="咨询状态" width="100">
          <template #default="{ row }"><dict-tag :options="mer_consulting_service_status" :value="resolveStatusValue(row.status)" /></template>
        </el-table-column>
        <el-table-column prop="creator" label="创建人" width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.creator) }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <template v-if="row.status === '待处理'">
              <el-button type="primary" link @click="handleReply(row)">回复</el-button>
              <el-button type="primary" link @click="handleClose(row)">关闭</el-button>
            </template>
            <template v-else-if="row.status === '处理中'">
              <el-button type="primary" link @click="handleReply(row)">回复</el-button>
              <el-button type="primary" link @click="handleClose(row)">关闭</el-button>
              <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
            </template>
            <template v-else-if="row.status === '已处理'">
              <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
            </template>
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

    <EnquiryDetails ref="enquiryDetailsRef" @replied="loadTableData" />
    <CreateConsultation v-model="createDialogVisible" @confirm="handleCreateConfirm" />
  </div>
</template>

<script setup lang="ts" name="ConsultingService">
import EnquiryDetails from './EnquiryDetails.vue';
import CreateConsultation from './CreateConsultation.vue';
import { closeConsult, createConsult, getConsultList } from '@/api/userCenter/consultingService';
import type { ConsultCreatePayload, ConsultVO } from '@/api/userCenter/consultingService/types';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

/** 空值占位文本（列表字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 单元格文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

interface TableRow {
  id: number | string;
  consultCode: string;
  orderCode: string;
  /** 关联订单 ID（跳转用） */
  orderId: string;
  consultType: string;
  productName: string;
  questionDesc: string;
  status: string;
  creator: string;
  createTime: string;
}

interface QueryParam {
  consultCode: string;
  productName: string;
  status: string | number;
  creator: string;
  validTime: string[];
  pageNum: number;
  pageSize: number;
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 咨询状态字典 mer_consulting_service_status（筛选项 + 表格回显，与数商侧咨询管理同源） */
const { mer_consulting_service_status } = toRefs<any>(proxy?.useDict('mer_consulting_service_status'));

/**
 * 将行上的 status 归一成字典 value
 * 接口可能回 value（0/1/2）或 label（待处理/处理中/已处理），统一按字典解析
 */
const resolveStatusValue = (status?: string | number) => {
  if (status == null || status === '') return '';
  const raw = String(status);
  const options = mer_consulting_service_status.value || [];
  const byValue = options.find((item: any) => String(item.value) === raw);
  if (byValue) return String(byValue.value);
  const byLabel = options.find((item: any) => String(item.label) === raw);
  if (byLabel) return String(byLabel.value);
  return raw;
};

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'consultCode', label: '咨询编号', type: 'input', placeholder: '请输入咨询编号' },
  {
    prop: 'status',
    label: '咨询状态',
    type: 'select',
    options: mer_consulting_service_status.value || [],
    placeholder: '请选择咨询状态'
  },
  { prop: 'creator', label: '创建人', type: 'input', placeholder: '请输入创建人' },
  {
    prop: 'validTime',
    label: '创建时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** Tab 咨询类型：传 type=1/2/3 */
const tabList = [
  { label: '全部', value: '' as const },
  { label: '售前服务咨询', value: 1 },
  { label: '售后服务咨询', value: 2 },
  { label: '数商入驻咨询', value: 3 }
];

const activeTab = ref<'' | number>('');

const initQuery = (): QueryParam => ({
  consultCode: '',
  productName: '',
  status: '',
  creator: '',
  validTime: [],
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
const tableList = ref<TableRow[]>([]);
const total = ref(0);
const loading = ref(false);
const enquiryDetailsRef = ref<InstanceType<typeof EnquiryDetails> | null>(null);
const createDialogVisible = ref(false);
const router = useRouter();

/** 接口行 → 页面表格字段 */
const mapRow = (item: ConsultVO): TableRow => ({
  id: item.id,
  consultCode: item.no ?? '',
  orderCode: item.orderNo ?? '',
  orderId: item.orderId != null && item.orderId !== '' ? String(item.orderId) : '',
  consultType: item.type ?? '',
  productName: item.productName ?? '',
  questionDesc: item.content ?? '',
  status: item.status ?? '',
  creator: item.createUser ?? '',
  createTime: item.createTime ?? ''
});

/** 页面查询 → Apifox 入参 */
const buildListQuery = () => {
  const [startDate, endDate] = queryParams.validTime?.length === 2 ? queryParams.validTime : ['', ''];
  const statusNum = queryParams.status === '' || queryParams.status == null ? NaN : Number(queryParams.status);
  return {
    no: queryParams.consultCode || undefined,
    productName: queryParams.productName || undefined,
    type: activeTab.value === '' ? undefined : activeTab.value,
    // 未选状态不传（避免 clear 后 Number(null/undefined) 变成 NaN）
    status: Number.isNaN(statusNum) ? undefined : statusNum,
    createUser: queryParams.creator || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

/** 查询列表 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await getConsultList(buildListQuery());
    const rows = res?.data?.rows ?? [];
    tableList.value = rows.map(mapRow);
    total.value = Number(res?.data?.total ?? 0);
  } catch (err) {
    console.error('咨询列表请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleTabChange = (tabName: string | number) => {
  activeTab.value = tabName === '' ? '' : Number(tabName);
  queryParams.pageNum = 1;
  loadTableData();
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  activeTab.value = '';
  loadTableData();
};

const changePage = () => {
  loadTableData();
};

const openDetail = (row: TableRow, mode: 'reply' | 'detail' = 'detail') => {
  enquiryDetailsRef.value?.open(row.id, mode);
};

/** 列表状态：接口可能回中文文案，按 statusOptions 或文案本身解析色阶 */

const handleReply = (row: TableRow) => {
  openDetail(row, 'reply');
};

const handleDetail = (row: TableRow) => {
  openDetail(row, 'detail');
};

/** 关闭咨询 */
const handleClose = (row: TableRow) => {
  ElMessageBox.confirm(`确定要关闭咨询编号为「${row.consultCode || row.id}」的记录吗？`, '关闭咨询', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        await closeConsult({ consultId: row.id });
        ElMessage.success('关闭成功');
        await loadTableData();
      } catch (err) {
        console.error('关闭咨询失败：', err);
      }
    })
    .catch(() => {});
};

const handleCreateConfirm = async (data: ConsultCreatePayload) => {
  try {
    await createConsult(data);
    ElMessage.success('创建成功');
    createDialogVisible.value = false;
    queryParams.pageNum = 1;
    await loadTableData();
  } catch (err) {
    console.error('创建咨询失败：', err);
  }
};

/** 关联订单 → 买方订单详情（传 orderId） */
const handleOrderClick = (row: TableRow) => {
  if (!row.orderId) return;
  router.push(`/orderManageDetail/${row.orderId}`);
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
/*
 * 查询区（Tab + 表单）整体内边距 16px，仅本页覆盖，不改 PageQueryForm。
 * 对齐合同模板 / 平台方咨询管理处理方式。
 */
.consulting-query {
  margin-bottom: 16px;

  :deep(.page-query-form.query-card.el-card) {
    padding: 0 !important;
    height: auto !important;
    overflow: visible !important;
    margin-bottom: 0 !important;
  }

  :deep(.page-query-form.query-card.el-card > .el-card__body) {
    padding: 16px !important;
    box-sizing: border-box;
    overflow: visible !important;
  }

  :deep(.query-form-header) {
    padding: 0 !important;
  }

  :deep(.query-form) {
    padding: 0 !important;
    overflow: visible !important;
  }

  :deep(.el-form-item__label) {
    overflow: visible;
    text-overflow: unset;
  }
}

.table-card {
  border: 0;
  border-radius: 2px;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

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
  color: #334155;
  font-size: 13px;
}

.link-text {
  color: #409eff;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

</style>
