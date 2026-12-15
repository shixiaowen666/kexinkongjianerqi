<!--
  标题：      DisputeDetailDialog.vue
  功能：      异议明细列表弹窗
  说明：      展示某资源下的异议记录列表，支持批量处理、查看、处理操作
  当前版本：   1.1
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：
  修改人：        郭旭东
    - 2026-06-24：页面改为弹框，批量处理已选数量样式调整，弹窗底部按钮顺序调整
  修改人：        anran
    - 2026-07-22：接入异议列表接口、单条详情预取与批量处理接口
    - 2026-09-16：列表无数据处统一展示「无」（空表格占位与空单元格）
    - 2026-11-13：异议状态列改用字典 objection_handle_status 渲染，移除本地状态选项与色阶样式 (修改人：沈鑫)
-->
<template>
  <el-dialog v-model="dialogVisible" title="异议处理" width="1200px" destroy-on-close append-to-body>
    <!-- 批量处理按钮 -->
    <div class="dialog-header-action">
      <el-button type="primary" :disabled="selectedRows.length === 0" @click="handleBatchProcess">批量处理</el-button>
    </div>

    <!-- 异议明细表格 -->
    <el-table :data="tableList" class="dispute-detail-table" row-key="objectionId" v-loading="loading" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="42" fixed="left" />
      <el-table-column type="index" label="序号" width="55" fixed="left" />
      <el-table-column prop="objectorName" label="异议人" min-width="150" show-overflow-tooltip :formatter="emptyTextFormatter" />
      <el-table-column prop="contactPhone" label="手机号" min-width="130" :formatter="emptyTextFormatter" />
      <el-table-column prop="submitTime" label="提交时间" width="170" :formatter="emptyTextFormatter" />
      <el-table-column prop="objectionContent" label="异议说明" min-width="280" show-overflow-tooltip :formatter="emptyTextFormatter" />
      <el-table-column prop="handleStatus" label="状态" width="120">
      <template #default="{ row }">
        <dict-tag :options="objection_handle_status" :value="row.handleStatus" />
      </template>
      </el-table-column>
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button v-if="row.handleStatus === 'SUBMITTED'" type="primary" link @click="handleProcess(row)">处理</el-button>
          <el-button v-else type="primary" link @click="handleView(row)">查看</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="changePage" />
  </el-dialog>

  <!-- 批量处理弹框 -->
  <el-dialog v-model="batchDialogVisible" title="批量处理异议" width="560px" destroy-on-close append-to-body>
    <div class="batch-tips">
      已选择 <span class="batch-count">{{ selectedRows.length }}</span> 条异议，将统一处理
    </div>

    <el-form ref="batchFormRef" :model="batchForm" :rules="batchRules" label-position="top" class="batch-form">
      <el-form-item label="处理方式" prop="handleType">
        <el-radio-group v-model="batchForm.handleType" class="handle-type-group">
          <el-radio label="invalid" border>
            <div class="radio-title">审定为无效</div>
            <div class="radio-desc">审定异议无效后，原数据资源登记继续有效，异议申请将被驳回并通知申请人。</div>
          </el-radio>
          <el-radio label="valid" border>
            <div class="radio-title">审定为有效</div>
            <div class="radio-desc">审定异议有效后，该数据资源登记将被撤销，异议申请将被认定为有效并通知申请人。</div>
          </el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="处理说明" prop="remark">
        <el-input v-model="batchForm.remark" type="textarea" :rows="4" placeholder="请输入处理说明" maxlength="200" show-word-limit />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="batchDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="submitBatchProcess">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="DisputeDetailDialog">
import { ElMessage } from 'element-plus';
import { getCurrentInstance, ref, reactive, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import type { FormInstance, FormRules } from 'element-plus';
import {
  getProductPublicityObjectionDetail,
  handleProductPublicityObjection,
  listProductPublicityObjection
} from '@/api/dataResource/productDispute';
import type { ProductPublicityHandleBody, ProductPublicityListVo, ProductPublicityObjectionVo } from '@/api/dataResource/productDispute/types';

type DetailRow = ProductPublicityObjectionVo;
const PROCESS_DETAIL_CACHE_KEY = 'product-publicity-objection-process-detail';

interface DetailQueryParam {
  pageNum: number;
  pageSize: number;
}

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 异议处理状态字典 objection_handle_status（SUBMITTED 待处理 / VALID 已审定（有效） / INVALID 已审定（无效） / WITHDRAWN 已撤回）
const { objection_handle_status } = toRefs<any>(proxy?.useDict('objection_handle_status'));
const loading = ref(false);
const tableList = ref<DetailRow[]>([]);
const total = ref(0);
const selectedRows = ref<DetailRow[]>([]);
const dialogVisible = ref(false);
const currentPublicityId = ref<number | string>('');

const queryParams = reactive<DetailQueryParam>({
  pageNum: 1,
  pageSize: 10
});

/**
 * 加载异议列表
 * 弹窗只负责当前公示下的异议处理，因此入口必须先传 publicityId。
 */
const loadTableData = async () => {
  if (!currentPublicityId.value) {
    tableList.value = [];
    total.value = 0;
    return;
  }
  loading.value = true;
  try {
    const res = await listProductPublicityObjection({ publicityId: currentPublicityId.value });
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

/**
 * 空值统一展示为「无」
 * 0 属于有效数值，不能当作空值处理。
 */
const emptyTextFormatter = (_row: unknown, _column: unknown, cellValue: unknown) => {
  if (cellValue === null || cellValue === undefined || cellValue === '') {
    return '无';
  }
  return String(cellValue);
};

// 多选变化
const handleSelectionChange = (rows: DetailRow[]) => {
  selectedRows.value = rows;
};

// 查看
const handleView = (row: DetailRow) => {
  router.push({ path: `/productDispute/subtabledetail/${row.objectionId}` });
};

// 处理
const handleProcess = async (row: DetailRow) => {
  if (!row.objectionId) {
    return;
  }
  const res = await getProductPublicityObjectionDetail({ objectionId: row.objectionId });
  sessionStorage.setItem(
    PROCESS_DETAIL_CACHE_KEY,
    JSON.stringify({
      objectionId: String(row.objectionId),
      data: res.data || {}
    })
  );
  router.push({ path: `/productDispute/subtableprocess`, query: { objectionId: String(row.objectionId) } });
};

// ====== 批量处理弹框 ======
const batchDialogVisible = ref(false);
const batchFormRef = ref<FormInstance>();
const submitLoading = ref(false);

interface BatchForm {
  handleType: string;
  remark: string;
}

const batchForm = reactive<BatchForm>({
  handleType: 'invalid',
  remark: ''
});

const batchRules = reactive<FormRules<BatchForm>>({
  handleType: [{ required: true, message: '请选择处理方式', trigger: 'change' }],
  remark: [{ required: true, message: '请输入处理说明', trigger: 'blur' }]
});

// 打开批量处理弹框
const handleBatchProcess = () => {
  if (selectedRows.value.length === 0) return;
  batchForm.handleType = 'invalid';
  batchForm.remark = '';
  batchDialogVisible.value = true;
};

// 提交批量处理
const submitBatchProcess = async () => {
  if (!batchFormRef.value) return;
  const valid = await batchFormRef.value.validate().catch(() => false);
  if (!valid) return;
  submitLoading.value = true;
  try {
    const data: ProductPublicityHandleBody = {
      objectionIds: selectedRows.value.map((item) => item.objectionId!).filter((item) => item != null && item !== ''),
      handleStatus: batchForm.handleType === 'valid' ? 'VALID' : 'INVALID',
      handleOpinion: batchForm.remark
    };
    await handleProductPublicityObjection(data);
    ElMessage.success('处理成功');
    batchDialogVisible.value = false;
    selectedRows.value = [];
    await loadTableData();
  } finally {
    submitLoading.value = false;
  }
};

// 分页切换
const changePage = () => {
  loadTableData();
};

const open = (row?: ProductPublicityListVo) => {
  currentPublicityId.value = row?.publicityId || '';
  queryParams.pageNum = 1;
  selectedRows.value = [];
  dialogVisible.value = true;
  loadTableData();
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.dialog-header-action {
  margin-bottom: 16px;
}

.dispute-detail-table {
  color: #334155;
  font-size: 14px;
}

/* 批量处理弹框 */
.batch-tips {
  font-size: 12px;
  color: #e33c64;
  margin-bottom: 20px;
  font-weight: 600;

  .batch-count {
    font-weight: 600;
    font-size: 12px;
    color: #e33c64;
  }
}

.batch-form {
  .el-form-item__label {
    font-weight: 600;
    color: #1f2937;
  }

  .handle-type-group {
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 100%;

    .el-radio {
      height: auto;
      padding: 12px 16px;
      margin-right: 0;
      width: 100%;

      .el-radio__input {
        margin-top: 4px;
      }

      .el-radio__label {
        padding-left: 8px;
        white-space: normal;
      }
    }

    .radio-title {
      font-size: 14px;
      font-weight: 600;
      color: #1f2937;
      margin-bottom: 4px;
    }

    .radio-desc {
      font-size: 12px;
      color: #909399;
      line-height: 1.5;
    }
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

:deep(.el-dialog__footer) {
  border-top: none !important;
}
</style>
