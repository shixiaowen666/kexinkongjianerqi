<!--
  标题：         index.vue
  功能：         咨询管理列表（商户中心）
  说明：         Tab 按咨询类型筛选；查询/分页拉列表；按状态展示回复/详情；详情与回复走 components/EnquiryDetails 弹窗
  当前版本：     1.6
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：
         - 2026-07-21：姚磊 接口联调
  修改人：        郭旭东
         - 2026-08-14：查询区改用 PageQueryForm
         - 2026-09-17：查询区（Tab+表单）业务页统一整体内边距 16px，label-width 140px 避免标签截断（对齐合同模板，不改公共组件）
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
        label-width="95px"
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

    <!-- 列表区：直接绑定接口 VO 字段，不做字段重命名 -->
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <div class="table-card fixed-pagination-card">
      <el-table v-loading="loading" :data="tableList" class="data-table" row-key="id" height="100%">
        <el-table-column prop="no" label="咨询编号" min-width="150" fixed="left" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.no) }}</template>
        </el-table-column>
        <el-table-column label="关联订单" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.orderNo" class="link-text" @click="handleOrderDetail(row)">{{ row.orderNo }}</span>
          </template>
        </el-table-column>
        <!-- 咨询类型：枚举/数值转展示文案 -->
        <el-table-column label="咨询类型" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">
            {{ resolveConsultTypeLabel(row.type) }}
          </template>
        </el-table-column>
        <el-table-column prop="productName" label="数据资源/产品名称" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.productName) }}</template>
        </el-table-column>
        <el-table-column prop="content" label="问题描述" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.content) }}</template>
        </el-table-column>
        <!-- 咨询状态：字典 mer_consulting_service_status + 设计稿五色 -->
        <el-table-column label="咨询状态" min-width="100">
          <template #default="{ row }"><dict-tag :options="mer_consulting_service_status" :value="resolveStatusValue(row.status)" /></template>
        </el-table-column>
        <el-table-column prop="createUser" label="创建人" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.createUser) }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.createTime) }}</template>
        </el-table-column>
        <!-- 操作：待处理/处理中可回复；处理中/已处理可详情（按字典 value 判断） -->
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canReply(row)" type="primary" link @click="handleReply(row)">回复</el-button>
            <el-button v-if="canViewDetail(row)" type="primary" link @click="handleDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页：与 queryParams.pageNum / pageSize 双向绑定 -->
      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="changePage"
      />
    </div>

    <!-- 详情/回复弹窗；回复成功后刷新列表 -->
    <EnquiryDetails ref="enquiryDetailsRef" @replied="loadTableData" />
  </div>
</template>

<script setup lang="ts" name="ConsultingService">
import { getCurrentInstance, ref, reactive, onMounted, onUnmounted, toRefs, computed } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import EnquiryDetails from './components/EnquiryDetails.vue';
import { listConsult } from '@/api/dataManagement/consultingService';
import { CONSULT_STATUS, CONSULT_TYPE, resolveConsultTypeLabel, type ConsultVO, type QueryParam } from '@/api/dataManagement/consultingService/types';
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

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 咨询状态字典 mer_consulting_service_status（筛选项 + 表格回显） */
const { mer_consulting_service_status } = toRefs<any>(proxy?.useDict('mer_consulting_service_status'));

/**
 * 将行上的 status 归一成字典 value
 * 接口可能回 value（0/1/2）或 label（待处理/处理中/已处理），统一按字典解析
 */
const resolveStatusValue = (status?: string | number) => {
  if (status == null || status === '') return '';
  const raw = String(status);
  const options = mer_consulting_service_status.value || [];
  const byValue = options.find((item: DictDataOption) => String(item.value) === raw);
  if (byValue) return String(byValue.value);
  const byLabel = options.find((item: DictDataOption) => String(item.label) === raw);
  if (byLabel) return String(byLabel.value);
  return raw;
};

/** 顶部 Tab：全部 / 售前(1) / 售后(2)；切换时作为列表 type 入参 */
const tabList = [
  { label: '全部', value: '' as const },
  { label: '售前服务咨询', value: CONSULT_TYPE.PRE_SALE },
  { label: '售后服务咨询', value: CONSULT_TYPE.POST_SALE },
  { label: '数商入驻咨询', value: CONSULT_TYPE.MOVE_IN }
];

/** 当前 Tab：'' 表示全部，否则为 CONSULT_TYPE 枚举值 */
const activeTab = ref<'' | number>('');

/** 查询表单初始值（字段名与接口入参一致） */
const initQuery = (): QueryParam => ({
  no: '',
  productName: '',
  status: '',
  createUser: '',
  validTime: [],
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
/** 表格直接使用接口 VO，不做字段重命名 */
const tableList = ref<ConsultVO[]>([]);
const total = ref(0);
const loading = ref(false);
/** 详情/回复弹窗；open(id, mode) 打开 */
const enquiryDetailsRef = ref<InstanceType<typeof EnquiryDetails> | null>(null);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'no', label: '咨询编号', type: 'input', placeholder: '请输入咨询编号' },
  { prop: 'productName', label: '数据资源/产品名称', type: 'input', placeholder: '请输入数据资源/产品名称' },
  { prop: 'status', label: '咨询状态', type: 'select', options: mer_consulting_service_status.value, placeholder: '请选择咨询状态' },
  { prop: 'createUser', label: '创建人', type: 'input', placeholder: '请输入创建人员名称' },
  {
    prop: 'validTime',
    label: '有效期范围',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/**
 * 拉取咨询分页列表；rows 直接赋给表格
 * 兼容两种响应：{ rows, total } 或 { data: { rows, total } }
 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const { validTime, ...rest } = queryParams;
    const res = await listConsult({
      ...rest,
      type: activeTab.value === '' ? undefined : Number(activeTab.value),
      startDate: validTime?.[0] || undefined,
      endDate: validTime?.[1] || undefined
    });
    const data = (res as { data?: { rows?: ConsultVO[]; total?: number }; rows?: ConsultVO[]; total?: number })?.data || res;
    tableList.value = data?.rows ?? [];
    total.value = Number(data?.total ?? 0);
  } catch (err) {
    console.error('咨询列表请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 查询：重置到第一页后拉列表 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 重置：清空筛选项与 Tab，再拉列表 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  activeTab.value = '';
  loadTableData();
};

/**
 * Tab 切换：按咨询类型筛选
 * @param value '' | 1售前 | 2售后
 */
const handleTabChange = (value: string | number) => {
  activeTab.value = value === '' ? '' : Number(value);
  queryParams.pageNum = 1;
  loadTableData();
};

/** 分页变更回调 */
const changePage = () => {
  loadTableData();
};

/**
 * 打开详情/回复弹窗
 * @param mode reply 可回复；detail 仅查看
 */
const openDetail = (row: ConsultVO, mode: 'reply' | 'detail' = 'detail') => {
  enquiryDetailsRef.value?.open(row.id, mode);
};

/** 待处理 / 处理中：进入回复模式 */
const handleReply = (row: ConsultVO) => {
  openDetail(row, 'reply');
};

/** 处理中 / 已处理：进入详情模式 */
const handleDetail = (row: ConsultVO) => {
  openDetail(row, 'detail');
};

/**
 * 跳转卖方订单详情（OrderDetail.vue）
 * 详情页读取 route.query.id，请求 GET /data-trade/traderOrder/{orderId}?userType=1
 */
const handleOrderDetail = (row: ConsultVO) => {
  if (row.orderId == null || row.orderId === '') {
    ElMessage.warning('未找到关联订单');
    return;
  }
  router.push({ path: '/merOrderManage/merchantOrderDetail', query: { id: String(row.orderId) } });
};

/** 按字典 value 判断状态（先把行 status 归一成字典 value 再比） */
const isStatus = (row: ConsultVO, status: number) => resolveStatusValue(row.status) === String(status);

/** 操作栏：待处理/处理中可回复；处理中/已处理可详情 */
const canReply = (row: ConsultVO) => isStatus(row, CONSULT_STATUS.PENDING) || isStatus(row, CONSULT_STATUS.IN_HAND);
const canViewDetail = (row: ConsultVO) => isStatus(row, CONSULT_STATUS.IN_HAND) || isStatus(row, CONSULT_STATUS.PROCESSED);

onMounted(() => {
  loadTableData();
});

/** 离开页面时清空列表与查询条件，避免缓存脏数据 */
onUnmounted(() => {
  tableList.value = [];
  Object.assign(queryParams, initQuery());
});
</script>

<style lang="scss" scoped>
/*
 * 查询区（Tab + 表单）整体内边距 16px，仅本页覆盖，不改 PageQueryForm。
 * 对齐合同模板 / 平台方与买方咨询管理处理方式。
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
  border-radius: 4px;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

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

  &.is-disabled {
    cursor: not-allowed;
    opacity: 0.7;
  }
}

</style>
