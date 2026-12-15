<!--
  标题：      index.vue
  功能：      日志存证管理
  说明：      存证操作日志查询及明细展示
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-03
  修改内容：      按生命周期管理页样式完成日志查询、列表及分页
  修改人：        anran
  修改时间：      2026-08-19
  修改内容：      对齐日志字典、查询参数及详情跳转参数
  修改人：        anran
  修改时间：      2026-08-19
  修改内容：      补充入口页变量及函数维护注释
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      列表空单元格、空表格占位与字典占位统一展示「无」
  修改人：        沈鑫
  修改时间：      2026-11-16
  修改内容：      存证状态列改用字典 ev_cert_status_zh 渲染（dict-tag），移除本地圆点配色样式
-->
<template>
  <div class="list-page logmanagement-page">
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <div class="table-section">
      <el-card class="table-card" shadow="never">
        <el-table :data="tableList" class="evidence-table" row-key="evLogId" border stripe v-loading="loading">
          <el-table-column type="index" label="序号" width="60" fixed="left" />
          <el-table-column prop="businessId" label="业务主ID" min-width="200" show-overflow-tooltip :formatter="emptyTextFormatter" />
          <el-table-column prop="businessName" label="关联对象" min-width="150" show-overflow-tooltip :formatter="emptyTextFormatter" />
          <el-table-column label="对象类型" min-width="90" align="left" show-overflow-tooltip>
            <template #default="{ row }">{{ getEvObjectTypeLabel(row.evObjectType) }}</template>
          </el-table-column>
          <el-table-column label="操作类型" min-width="90" align="left" show-overflow-tooltip>
            <template #default="{ row }">{{ getEvCertTypeLabel(row.evCertType) }}</template>
          </el-table-column>
          <el-table-column prop="operator" label="操作人" width="90" align="left" :formatter="emptyTextFormatter" />
          <el-table-column label="操作时间" width="180">
            <template #default="{ row }">{{ row.createTime || '无' }}</template>
          </el-table-column>
          <el-table-column prop="evCertStatus" label="存证状态" width="100" align="left">
            <template #default="{ row }">
              <dict-tag :options="ev_cert_status_zh" :value="row.evCertStatus" />
            </template>
          </el-table-column>
          <el-table-column prop="chainHash" label="存证哈希值" min-width="270" show-overflow-tooltip :formatter="emptyTextFormatter" />
          <el-table-column label="存证时间" width="170">
            <template #default="{ row }">{{ row.chainTime || '无' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="80" fixed="right" align="left">
            <template #default="{ row }">
              <el-button link type="primary" @click="openDetail(row)">详情</el-button>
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

<script lang="ts" setup name="EvidenceLogManagement">
import { computed, getCurrentInstance, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import { listEvDepositBizLog } from '@/api/evidence/logmanagement';
import type { EvDepositBizLogPageQuery, EvDepositBizLogVo } from '@/api/evidence/logmanagement';

interface LogQuery {
  /** 业务主ID文本筛选条件。 */
  businessId: string;
  /** 关联对象文本筛选条件。 */
  businessName: string;
  /** 对象类型精确筛选条件，空值代表全部。 */
  evObjectType: string;
  /** 存证类型精确筛选条件，空值代表全部。 */
  evCertType: string;
  /** 操作人文本筛选条件。 */
  operator: string;
  /** 操作时间范围。 */
  createTime: string[];
  /** 当前页码。 */
  pageNum: number;
  /** 当前每页显示条数。 */
  pageSize: number;
}

/** 列表加载状态，供查询表单与表格统一展示加载反馈。 */
const loading = ref(false);
/** 路由实例，用于跳转业务对象详情页。 */
const router = useRouter();
/** 查询表单实例，用于重置组件内部状态。 */
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
/** 当前组件实例，用于调用全局字典加载方法。 */
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 对象类型、操作类型及存证状态字典。 */
const { ev_cert_status_zh, ev_object_type, ev_cert_type } = toRefs<any>(proxy?.useDict('ev_cert_status_zh', 'ev_object_type', 'ev_cert_type'));

/** 当前筛选条件与分页参数，字段名与业务操作日志列表接口保持一致。 */
const queryParams = reactive<LogQuery>({
  businessId: '',
  businessName: '',
  evObjectType: '',
  evCertType: '',
  operator: '',
  createTime: [],
  pageNum: 1,
  pageSize: 10
});

/** 查询表单使用的对象类型下拉选项。 */
const evObjectTypeOptions = computed(() => [{ label: '全部', value: '' }, ...(ev_object_type.value || [])]);
/** 查询表单使用的操作类型下拉选项。 */
const evCertTypeOptions = computed(() => [{ label: '全部', value: '' }, ...(ev_cert_type.value || [])]);

/** 查询表单字段配置，固定为两行并由组件定位操作区。 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'businessId', label: '业务主ID', type: 'input', placeholder: '请输入业务主ID', row: 1, span: 6 },
  { prop: 'businessName', label: '关联对象', type: 'input', placeholder: '请输入关联对象', row: 1, span: 6 },
  { prop: 'evObjectType', label: '对象类型', type: 'select', options: evObjectTypeOptions.value, placeholder: '请选择对象类型', row: 1, span: 6 },
  {
    prop: 'evCertType',
    label: '操作类型',
    type: 'select',
    options: evCertTypeOptions.value,
    placeholder: '请选择操作类型',
    row: 1,
    span: 6
  },
  { prop: 'operator', label: '操作人', type: 'input', placeholder: '请输入操作人', row: 2, span: 6 },
  {
    prop: 'createTime',
    label: '操作时间',
    type: 'daterange',
    row: 2,
    span: 6,
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间',
    componentProps: { style: 'width: 220px' }
  }
]);

/** 当前页的业务操作日志存证记录。 */
const tableList = ref<EvDepositBizLogVo[]>([]);
/** 列表接口返回的总记录数。 */
const total = ref(0);

/** 将表单时间范围拆分为接口所需的起止时间，并构造查询参数。 */
const buildListQuery = (): EvDepositBizLogPageQuery => {
  const [beginCreateTime, endCreateTime] = queryParams.createTime;
  return {
    businessId: queryParams.businessId || undefined,
    businessName: queryParams.businessName || undefined,
    evObjectType: queryParams.evObjectType || undefined,
    evCertType: queryParams.evCertType || undefined,
    operator: queryParams.operator || undefined,
    beginCreateTime: beginCreateTime || undefined,
    endCreateTime: endCreateTime || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

/** 查询并同步服务端分页数据；失败时清空列表以避免展示旧数据。 */
const loadListData = async () => {
  loading.value = true;
  try {
    const res = await listEvDepositBizLog(buildListQuery());
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (error) {
    console.error('业务操作日志存证列表加载失败：', error);
    tableList.value = [];
    total.value = 0;
    ElMessage.error('数据加载失败');
  } finally {
    loading.value = false;
  }
};

/** 按当前筛选条件查询，并回到第一页避免结果页码越界。 */
const handleQuery = async () => {
  queryParams.pageNum = 1;
  await loadListData();
};

/** 重置查询表单和分页参数后重新加载列表。 */
const resetQuery = async () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, {
    businessId: '',
    businessName: '',
    evObjectType: '',
    evCertType: '',
    operator: '',
    createTime: [],
    pageNum: 1,
    pageSize: 10
  });
  await loadListData();
};

/** 返回字典标签；接口暂无对应值时展示「无」，避免展示空白单元格。 */
const getDictLabel = (options: any[], value?: string) => {
  if (value === undefined || value === null || value === '') return '无';
  return options?.find((item) => String(item.value) === String(value))?.label ?? value;
};

/** 单元格空值统一展示为「无」；0 属于有效数值，不能当作空值处理。 */
const emptyTextFormatter = (_row: unknown, _column: unknown, cellValue: unknown) => {
  if (cellValue === null || cellValue === undefined || cellValue === '') {
    return '无';
  }
  return String(cellValue);
};

/** 获取对象类型的展示标签。 */
const getEvObjectTypeLabel = (value?: string) => getDictLabel(ev_object_type.value || [], value);
/** 获取存证操作类型的展示标签。 */
const getEvCertTypeLabel = (value?: string) => getDictLabel(ev_cert_type.value || [], value);

/** 跳转业务对象详情页，详情组件通过业务主键、对象类型和存证日志主键加载数据。 */
const openDetail = (row: EvDepositBizLogVo) => {
  if (!row.evLogId) {
    ElMessage.error('存证日志主键不能为空');
    return;
  }
  if (!row.businessId) {
    ElMessage.error('关联业务主键不能为空');
    return;
  }
  router.push({
    path: '/evidenceLogManagementDetail',
    query: {
      evLogId: row.evLogId ?? '',
      businessId: row.businessId ?? '',
      evObjectType: row.evObjectType ?? ''
    }
  });
};

/** 接收分页组件事件并刷新对应页数据。 */
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  loadListData();
};

/** 页面初始化时加载第一页数据。 */
loadListData();
</script>

<style lang="scss" scoped>
.logmanagement-page {
  position: relative;
}

.table-section {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  position: relative;
  overflow: hidden;
}

.table-card {
  border: 0;
  border-radius: 2px;
}

:deep(.query-card .query-form .el-form-item:not(.page-actions) .el-form-item__content) {
  flex: 1 1 auto;
  min-width: 0;
}

:deep(.query-card .query-form .query-item-width),
:deep(.query-card .query-form .query-item-width.el-input),
:deep(.query-card .query-form .query-item-width.el-select) {
  width: min(220px, 100%) !important;
  max-width: 100%;
}

:deep(.query-card .query-form .el-date-editor.query-date-picker) {
  width: 220px !important;
  max-width: 220px;
  flex-shrink: 0;
  -el-date-editor-width: 220px;
  -el-date-editor-daterange-width: 220px;
}

:deep(.evidence-table .el-table__header th) {
  height: 48px;
  color: #333;
  font-weight: 500;
  background: #fafafa;
}

:deep(.evidence-table th .cell),
:deep(.evidence-table td .cell) {
  white-space: nowrap;
}

:deep(.evidence-table .el-table__row td) {
  height: 56px;
}

:deep(.evidence-table .el-table__body-wrapper),
:deep(.evidence-table .el-scrollbar__wrap) {
  overflow: auto;
}
</style>
