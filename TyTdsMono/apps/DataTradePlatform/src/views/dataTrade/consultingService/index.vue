<!--
  标题：         index.vue
  功能：         咨询管理页面
  当前版本：     1.2
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：
         - 2026-07-21：姚磊 接口联调
  修改人：        郭旭东
    - 2026-08-14：查询区改用 PageQueryForm
    - 2026-09-17：查询区（Tab+表单）业务页统一整体内边距 16px（对齐合同模板，不改公共组件）
    - 2026-10-16：筛选标签左对齐改由 PageQueryForm 统一处理
  修改人：        沈鑫
    - 2026-11-09：分页器统一固定底部：表格卡片（div.table-card）套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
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

    <!-- 表格列表卡片 -->
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <div class="table-card fixed-pagination-card">
      <el-table :data="tableList" class="data-table" v-loading="loading" height="100%">
        <el-table-column prop="no" label="咨询编号" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.no) }}</template>
        </el-table-column>
        <el-table-column prop="orderNo" label="关联订单" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.orderNo" class="link-text" @click="handleOrderClick(row)">{{ row.orderNo }}</span>
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="咨询类型" min-width="90">
          <template #default="{ row }">{{ formatCell(row.type) }}</template>
        </el-table-column>
        <el-table-column prop="productName" label="数据资源/产品名称" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.productName) }}</template>
        </el-table-column>
        <el-table-column prop="content" label="问题描述" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.content) }}</template>
        </el-table-column>
        <el-table-column prop="status" label="咨询状态" min-width="100">
          <template #default="{ row }"><dict-tag :options="mer_consulting_service_status" :value="resolveStatusValue(row.status)" /></template>
        </el-table-column>
        <el-table-column prop="createUser" label="创建人" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.createUser) }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" min-width="160">
          <template #default="{ row }">{{ formatCell(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleReply(row)" v-if="row.status === '处理中' || row.status === '待处理'">回复</el-button>
            <el-button type="primary" link @click="handleClose(row)" v-if="row.status === '处理中' || row.status === '待处理'">关闭咨询</el-button>
            <el-button type="primary" link @click="handleDetail(row)" v-if="row.status === '已处理'">详情</el-button>
            <el-button type="primary" link @click="handleDelete(row)" v-if="row.status === '已处理'">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </div>

    <!-- 咨询详情弹框；回复成功后刷新列表 -->
    <EnquiryDetails ref="enquiryDetailsRef" @replied="getList" />
  </div>
</template>

<script setup lang="ts" name="ConsultingService">
import { QueryParam, TableRow } from '@/api/dataTrade/consultingService/types.js';
import EnquiryDetails from './EnquiryDetails.vue';
import { closeConsultingService, getConsultingServiceList, deleteConsultingService } from '@/api/dataTrade/consultingService';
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

type ConsultingQueryForm = QueryParam & { createTime: string[] };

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
  { prop: 'no', label: '咨询编号', type: 'input', placeholder: '请输入咨询编号' },
  {
    prop: 'status',
    label: '咨询状态',
    type: 'select',
    options: mer_consulting_service_status.value || [],
    placeholder: '请选择咨询状态'
  },
  { prop: 'createUser', label: '创建人', type: 'input', placeholder: '请输入创建人' },
  {
    prop: 'createTime',
    label: '创建时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

const tabList = [
  { label: '全部', value: '' as const },
  { label: '售前服务咨询', value: 1 },
  { label: '售后服务咨询', value: 2 },
  { label: '数商入驻咨询', value: 3 },
  { label: '问题反馈', value: 4 }
];

// 初始查询参数
const initQuery = (): ConsultingQueryForm => ({
  no: '',
  createUser: '',
  status: '',
  pageNum: 1,
  pageSize: 10,
  startDate: '',
  endDate: '',
  type: '',
  createTime: []
});

const queryParams = reactive<ConsultingQueryForm>(initQuery());
const tableList = ref<TableRow[]>([]);
const total = ref(0);
const loading = ref(false);
const enquiryDetailsRef = ref<any>(null);
const activeTab = ref<string | number>('');
const router = useRouter();

// 查询
const handleSearch = () => {
  if (queryParams.createTime?.length > 0) {
    queryParams.startDate = queryParams.createTime[0];
    queryParams.endDate = queryParams.createTime[1];
  } else {
    queryParams.startDate = '';
    queryParams.endDate = '';
  }
  queryParams.pageNum = 1;
  getList();
};

// 重置
const handleReset = () => {
  const type = queryParams.type;
  Object.assign(queryParams, initQuery());
  queryParams.type = type;
  handleSearch();
};

// 打开详情弹框
const openDetail = (row: TableRow) => {
  enquiryDetailsRef.value?.open(row);
};

// 回复
const handleReply = (row: TableRow) => {
  openDetail(row);
};

// 详情
const handleDetail = (row: TableRow) => {
  openDetail(row);
};

// 删除
const handleDelete = (row: TableRow) => {
  ElMessageBox.confirm(`确定要删除咨询编号为 "${row.no}" 的记录吗？`, '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    deleteConsultingService(row.id).then(() => {
      ElMessage.success('删除成功');
      // 刷新列表数据
      getList();
    });
  });
};

// 关闭咨询
const handleClose = async (row: TableRow) => {
  ElMessageBox.confirm(`确定要关闭咨询编号为 "${row.no}" 的记录吗？`, '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    closeConsultingService({ consultId: row.id }).then(() => {
      ElMessage.success('关闭成功');
      // 刷新列表数据
      getList();
    });
  });
};

const handleTabChange = (value: string | number) => {
  activeTab.value = value;
  queryParams.pageNum = 1;
  queryParams.type = value === '' ? '' : String(value);
  getList();
};

/** 关联订单 → 平台方订单详情（传 orderId） */
const handleOrderClick = (row: TableRow) => {
  if (row.orderId == null || row.orderId === '') return;
  router.push(`/traOrderManage/orderDetail/${String(row.orderId)}`);
};

// 获取咨询列表
const getList = async () => {
  loading.value = true;
  // 剔除仅用于日期控件的字段，不传给接口
  const params: Partial<ConsultingQueryForm> = { ...queryParams };
  delete params.createTime;
  const res = await getConsultingServiceList(params);
  tableList.value = res.data.rows;
  total.value = res.data.total;
  loading.value = false;
};

// 页面初始化
onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
/*
 * 查询区（Tab + 表单）整体内边距 16px，仅本页覆盖，不改 PageQueryForm。
 * 对齐合同模板页处理方式。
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

/* 卡片基础样式 */
.table-card {
  border: 0;
  border-radius: 4px;
}

/* 表格样式 */
.data-table {
  color: #334155;
  font-size: 13px;
}

/* 蓝色链接文字 */
.link-text {
  display: block;
  overflow: hidden;
  color: #409eff;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

/* 状态圆点 + 文字样式 */
</style>
