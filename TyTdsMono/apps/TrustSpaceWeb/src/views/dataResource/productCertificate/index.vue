<!--
  标题：      index.vue
  功能：      产品证书管理
  说明：
  当前版本：   1.1
  开发信息：   Created by 纪计伟 2026-06-09
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-06-24
  修改内容：      注销证书弹窗底部按钮顺序调整
  修改人：        anran
  修改时间：      2026-07-21
  修改内容：      接入证书列表/详情/注销接口
    -  2026-09-15：空值展示由“-”改为“无”
  -  2026-09-16：证书列表空单元格与空表格占位统一展示「无」
  -  2026-10-22：检索框与列表「数据产品名称」改为「产品名称」
  -  2026-11-13：状态列改用字典 data_resource_certificate 渲染（dict-tag），移除 statusTone 五色体系 (修改人：沈鑫)
-->
<template>
  <div class="list-page">
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      label-width="108px"
      actions-inline
      :actions-col-span="8"
      :actions-row="1"
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <!-- 表格列表卡片 -->
    <el-card class="table-card" shadow="never">
      <el-table :data="tableList" v-loading="loading" class="order-table" row-key="certificateId" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="40" />
        <el-table-column type="index" label="序号" width="60" fixed="left" />
        <el-table-column prop="certificateNo" label="证书编号" min-width="150" show-overflow-tooltip :formatter="emptyTextFormatter" />
        <el-table-column prop="productName" label="产品名称" min-width="240" show-overflow-tooltip :formatter="emptyTextFormatter" />
        <el-table-column prop="providerName" label="产品持有方" min-width="150" show-overflow-tooltip :formatter="emptyTextFormatter" />
        <el-table-column prop="certificateTime" label="颁证日期" min-width="180" show-overflow-tooltip :formatter="emptyTextFormatter" />
        <el-table-column prop="expireDate" label="有效期至" min-width="180" show-overflow-tooltip :formatter="emptyTextFormatter" />
        <el-table-column prop="certificateStatus" label="状态" min-width="90">
          <template #default="{ row }">
            <dict-tag :options="data_resource_certificate" :value="row.certificateStatus" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
            <el-button v-if="canCancelCertificate(row.certificateStatus)" link type="primary" class="ml-1" @click="markRevoke(row)">注销</el-button>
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

    <!-- 详情弹窗 -->

    <el-dialog
      v-model="revokeVisible"
      width="720px"
      append-to-body
      destroy-on-close
      class="revoke-cert-dialog"
      header-class="revoke-cert-dialog__header"
      :close-on-click-modal="false"
      @close="handleClose"
    >
      <template #header>
        <div class="revoke-dialog-header">
          <span class="revoke-dialog-title">注销证书</span>
          <span class="revoke-dialog-warning">注销之后证书将立即失效</span>
        </div>
      </template>

      <div class="revoke-content">
        <el-form :model="revokeForm" :rules="revokeRules" ref="revokeFormRef" label-position="top" class="revoke-form">
          <el-form-item label="注销原因" prop="reason" required>
            <el-input v-model="revokeForm.reason" type="textarea" :rows="4" resize="none" placeholder="请输入注销原因" maxlength="200" />
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <div class="dialog-footer-center">
          <el-button type="primary" plain @click="handleCancel">取消</el-button>
          <el-button type="primary" @click="handleConfirm" :loading="submitLoading">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup name="DemoIndex">
import { ElMessage } from 'element-plus';
import { getCurrentInstance, ref, reactive, computed, onMounted, onUnmounted, toRefs, useTemplateRef } from 'vue';
import { useRouter } from 'vue-router';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import { cancelProductCertificate, listProductCertificate } from '@/api/dataResource/productCertificate';
import type {
  DataProductCertificateListVo,
  ProductCertificateCancelBody,
  ProductCertificateFormQuery
} from '@/api/dataResource/productCertificate/types';

type TableRow = DataProductCertificateListVo;
interface DictOption {
  label: string;
  value: string;
}

const { proxy } = getCurrentInstance() as any;
const { data_resource_certificate } = toRefs(proxy?.useDict('data_resource_certificate') as { data_resource_certificate: DictOption[] });

/**
 * 单元格空值统一展示为「无」
 * 0 属于有效数值，不能当作空值处理。
 */
const emptyTextFormatter = (_row: unknown, _column: unknown, cellValue: unknown) => {
  if (cellValue === null || cellValue === undefined || cellValue === '') {
    return '无';
  }
  return String(cellValue);
};

/** 有效证书码值：运行时从字典按 label 反查，业务逻辑不再直接依赖字典中文文案 */
const validCertificateStatusValue = computed(() => data_resource_certificate.value?.find((item) => String(item.label) === '有效')?.value ?? '');

const canCancelCertificate = (status?: string) =>
  status != null && String(status) !== '' && String(validCertificateStatusValue.value) === String(status);
// 查询项与状态下拉共用字典，后续若后端调整状态码，只需要同步字典即可。
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'certificateNo', label: '证书编号', type: 'input', placeholder: '请输入证书编号', row: 1, span: 8 },
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称', row: 1, span: 8 },
  { prop: 'providerName', label: '产品持有方', type: 'input', placeholder: '请输入产品持有方', row: 1, span: 8 },
  {
    prop: 'issueDate',
    label: '颁证日期',
    type: 'daterange',
    row: 1,
    span: 8,
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  },
  {
    prop: 'certificateStatus',
    label: '状态',
    type: 'select',
    options: data_resource_certificate.value ?? [],
    placeholder: '请选择状态',
    row: 1,
    span: 8
  }
]);

const initQuery = (): ProductCertificateFormQuery => ({
  certificateNo: '',
  productName: '',
  providerName: '',
  issueDate: null,
  certificateStatus: '',
  pageNum: 1,
  pageSize: 10
});

const queryFormRef = useTemplateRef('queryFormRef');

const loading = ref(false);
const queryParams = reactive<ProductCertificateFormQuery>(initQuery());
const allData = ref<TableRow[]>([]);
const router = useRouter();
const selectedRows = ref<TableRow[]>([]);
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, initQuery());
  handleQuery();
};

// 日期范围在表单内以数组收值，但接口仍要求开始/结束两个独立字段。
const buildQueryParams = () => {
  const query = {
    certificateNo: queryParams.certificateNo,
    productName: queryParams.productName,
    providerName: queryParams.providerName,
    certificateStatus: queryParams.certificateStatus,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };

  if (queryParams.issueDate?.length === 2) {
    return {
      ...query,
      beginTime: queryParams.issueDate[0],
      endTime: queryParams.issueDate[1]
    };
  }

  return query;
};

const handleQuery = async () => {
  queryParams.pageNum = 1;
  await loadListData();
};

// 列表页的数据源统一收敛在这里，便于后续补充导出、排序或额外筛选参数。
const loadListData = async () => {
  loading.value = true;
  try {
    const res = await listProductCertificate(buildQueryParams());
    allData.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

const tableList = computed(() => allData.value);
const total = ref(0);

// 表格多选
const handleSelectionChange = (rows: TableRow[]) => {
  selectedRows.value = rows;
};

// 打开详情
const openDetail = (row: TableRow) => {
  // detailRef.value?.open(row);
  router.push('/productCertificateDetail/' + row.certificateId);
};

// 标记吊销
// 控制对话框显示
const revokeVisible = ref(false);
const currentCertificateId = ref<number>();

// 表单数据
const revokeForm = ref({
  reason: ''
});

// 表单引用
const revokeFormRef = ref(null);

// 提交加载状态
const submitLoading = ref(false);

// 表单校验规则
const revokeRules = {
  reason: [
    { required: true, message: '请输入注销原因', trigger: 'blur' },
    { min: 2, max: 200, message: '原因长度在2到200个字符之间', trigger: 'blur' }
  ]
};

// 监听对话框关闭，重置表单
const handleClose = () => {
  resetForm();
};

// 取消操作
const handleCancel = () => {
  revokeVisible.value = false;
  resetForm();
};

// 重置表单
const resetForm = () => {
  revokeForm.value.reason = '';
  currentCertificateId.value = undefined;
  revokeFormRef.value?.resetFields();
};

// 当前行证书 ID 由点击"注销"时缓存，确认时只提交必要字段并刷新列表状态。
const handleConfirm = async () => {
  if (!revokeFormRef.value || !currentCertificateId.value) return;

  try {
    // 表单校验
    await revokeFormRef.value.validate();

    submitLoading.value = true;
    const payload: ProductCertificateCancelBody = {
      certificateId: currentCertificateId.value,
      cancelReason: revokeForm.value.reason
    };
    await cancelProductCertificate(payload);

    ElMessage.success('证书已成功注销');
    revokeVisible.value = false;
    resetForm();
    await loadListData();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('注销失败:', error);
      ElMessage.error('注销失败，请稍后重试');
    }
  } finally {
    submitLoading.value = false;
  }
};
const markRevoke = (row: TableRow) => {
  if (!row.certificateId) return;
  currentCertificateId.value = row.certificateId;
  revokeVisible.value = true;
};

// 分页切换
const changePage = async () => {
  selectedRows.value = [];
  await loadListData();
};

// 组件卸载 彻底清空 解决路由残留
onUnmounted(() => {
  allData.value = [];
  selectedRows.value = [];
  Object.assign(queryParams, initQuery());
});

onMounted(() => {
  loadListData();
});
</script>

<style lang="scss" scoped>
.ml-1 {
  margin-left: 4px;
}

.table-card {
  border: 0;
  border-radius: 2px;
}

.el-button {
  margin-left: 0;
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
  --el-date-editor-width: 220px;
  --el-date-editor-daterange-width: 220px;
  --el-date-editor-datetimerange-width: 220px;
}

/* 表格卡片内边距 */
.table-card {
  height: auto;
  :deep(.el-card__body) {
    padding: 0;
  }
}

/* 表格全套样式还原 */
.order-table {
  color: #334155;
  font-size: 14px;
  :deep(.el-table__header-wrapper th) {
    height: 48px;
    color: #1f2937;
    font-weight: 600;
    background: #fbfcfe;
  }
  :deep(.el-table__row) {
    height: 52px;
  }
  :deep(.el-table__row:nth-child(even)) {
    background: #fafafa;
  }
  :deep(.el-table__cell) {
    border-bottom: 0;
  }
  :deep(.el-table__cell .cell) {
    white-space: nowrap;
  }
}

/* 自定义表头 */
.table-header {
  display: flex;
  align-items: center;
  gap: 4px;
}
.sort-text {
  font-size: 12px;
  color: #909399;
}

.revoke-content {
  padding: 0 8px;
}

.revoke-form {
  :deep(.el-form-item__label) {
    color: #3d3d3d;
    font-size: 16px;
    font-weight: 600;
  }

  :deep(.el-textarea__inner) {
    background: #fafafa;
  }
}
</style>

<!-- append-to-body 弹窗脱离组件 DOM，header 插槽样式需用非 scoped 保证生效 -->
<style lang="scss">
.el-dialog.revoke-cert-dialog {
  .revoke-cert-dialog__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-sizing: border-box;
  }

  .revoke-dialog-header {
    display: flex;
    align-items: center;
    gap: 16px;
    flex: 1;
    min-width: 0;
  }

  .revoke-dialog-title {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    color: #000;
    font-size: 16px;
    font-weight: 800;
    line-height: 22px;

    &::before {
      content: '';
      display: inline-block;
      width: 2px;
      height: 16px;
      margin-right: 10px;
      background: #177fff;
      border-radius: 2px;
    }
  }

  .revoke-dialog-warning {
    color: #e33c64;
    font-size: 14px;
    line-height: 22px;
    white-space: nowrap;
  }
}
</style>
