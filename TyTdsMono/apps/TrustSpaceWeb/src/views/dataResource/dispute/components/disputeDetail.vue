<!--
  标题：      disputeDetail.vue
  功能：      异议明细列表弹窗
  说明：      展示某公示下的异议记录列表，支持批量处理、查看、处理操作
  当前版本：   1.4
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：   页面改为弹框
  修改人：        郭旭东
  修改时间：      2026-06-24
  修改内容：      批量处理已选数量样式调整，弹窗底部按钮顺序调整
  修改人：        郭旭东
  修改时间：      2026-07-20
  修改内容：      联调异议分页列表与 PUT /resource-publicity/objections/handle
                状态文案按字典 handleStatus 展示，并按设计稿配色
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      异议状态列改用字典 data_resource_publicity_objection_status 渲染（dict-tag），移除本地圆点配色
                按钮：批量处理：已选数量样式调整，弹窗底部按钮顺序调整
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <!-- 异议列表弹窗 -->
  <el-dialog v-model="dialogVisible" title="查看异议" width="1200px" destroy-on-close append-to-body>
    <!-- 批量处理入口 -->
    <div class="dialog-header-action">
      <el-button type="primary" :disabled="processableSelectedRows.length === 0" @click="handleBatchProcess"> 批量处理 </el-button>
    </div>

    <!-- 异议记录表格 -->
    <el-table :data="tableList" class="dispute-detail-table" row-key="objectionId" v-loading="loading" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="42" fixed="left" :selectable="isRowSelectable" />
      <el-table-column type="index" label="序号" width="55" fixed="left" />
      <el-table-column prop="objectorName" label="异议人" min-width="150" show-overflow-tooltip />
      <el-table-column prop="contactPhone" label="联系电话" min-width="130" />
      <el-table-column prop="submitTime" label="提交时间" width="170" />
      <el-table-column prop="objectionContent" label="异议说明" min-width="280" show-overflow-tooltip />
      <el-table-column prop="handleStatus" label="状态" width="160">
        <template #default="{ row }">
          <dict-tag :options="data_resource_publicity_objection_status" :value="row.handleStatus" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleView(row)">查看</el-button>
          <el-button v-if="canProcessObjection(row.handleStatus)" type="primary" link @click="handleProcess(row)"> 处理 </el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="changePage" />
  </el-dialog>

  <!-- 批量处理弹窗 -->
  <el-dialog v-model="batchDialogVisible" title="批量处理异议" width="560px" destroy-on-close append-to-body>
    <div class="batch-tips">
      已选择 <span class="batch-count">{{ processableSelectedRows.length }}</span> 条待处理异议，将统一处理
    </div>

    <el-form ref="batchFormRef" :model="batchForm" :rules="batchRules" label-position="top" class="batch-form">
      <el-form-item label="处理方式" prop="handleStatus">
        <el-radio-group v-model="batchForm.handleStatus" class="handle-type-group">
          <el-radio label="2" border>
            <div class="radio-title">审定为无效</div>
            <div class="radio-desc">审定异议无效后，原数据资源登记继续有效，异议申请将被驳回并通知申请人。</div>
          </el-radio>
          <el-radio label="1" border>
            <div class="radio-title">审定为有效</div>
            <div class="radio-desc">审定异议有效后，该数据资源登记将被撤销，异议申请将被认定为有效并通知申请人。</div>
          </el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="处理说明" prop="handleOpinion">
        <el-input v-model="batchForm.handleOpinion" type="textarea" :rows="4" maxlength="200" placeholder="请输入处理说明" show-word-limit />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="batchDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="batchSubmitting" @click="submitBatchProcess">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="DisputeDetailDialog">
import { ref, reactive, computed, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { handleResourcePublicityObjections, pageResourcePublicityObjection } from '@/api/dataResource/dispute';
import type {
  ResourcePublicityHandleBo,
  ResourcePublicityObjectionQuery,
  ResourcePublicityObjectionVO,
  ResourcePublicityVO
} from '@/api/dataResource/dispute/types';
import { canProcessObjection } from '@/api/dataResource/dispute/types';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_publicity_objection_status } = toRefs<any>(proxy?.useDict('data_resource_publicity_objection_status'));

// ========== 弹窗与列表状态 ==========
const loading = ref(false);
const batchSubmitting = ref(false);
const tableList = ref<ResourcePublicityObjectionVO[]>([]);
const total = ref(0);
const selectedRows = ref<ResourcePublicityObjectionVO[]>([]);
const dialogVisible = ref(false);
/** 当前公示ID */
const currentPublicityId = ref<string>();

/** 已选中的待处理异议（仅 handleStatus=0 可批量处理） */
const processableSelectedRows = computed(() => selectedRows.value.filter((row) => canProcessObjection(row.handleStatus)));

/** 表格行是否可选：仅待处理 */
const isRowSelectable = (row: ResourcePublicityObjectionVO) => canProcessObjection(row.handleStatus);

const queryParams = reactive<ResourcePublicityObjectionQuery>({
  pageNum: 1,
  pageSize: 10
});

// ========== 异议列表加载 ==========
/** 加载异议分页列表 */
const loadTableData = async () => {
  if (!currentPublicityId.value) {
    tableList.value = [];
    total.value = 0;
    return;
  }

  loading.value = true;
  try {
    const res = await pageResourcePublicityObjection({
      publicityId: currentPublicityId.value,
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    });
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (err) {
    console.error('异议列表加载失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// ========== 行内操作 ==========
/** 多选变化 */
const handleSelectionChange = (rows: ResourcePublicityObjectionVO[]) => {
  selectedRows.value = rows;
};

/** 查看异议详情 */
const handleView = (row: ResourcePublicityObjectionVO) => {
  router.push({ path: `/discpute/subtabledetail/${String(row.objectionId ?? '')}` });
};

/** 处理单条异议 */
const handleProcess = (row: ResourcePublicityObjectionVO) => {
  router.push({ path: '/discpute/subtableprocess', query: { objectionId: String(row.objectionId ?? '') } });
};

// ========== 批量处理 ==========
const batchDialogVisible = ref(false);
const batchFormRef = ref<FormInstance>();

const batchForm = reactive<Pick<ResourcePublicityHandleBo, 'handleStatus' | 'handleOpinion'>>({
  handleStatus: '2',
  handleOpinion: ''
});

const batchRules = reactive<FormRules>({
  handleStatus: [{ required: true, message: '请选择处理方式', trigger: 'change' }],
  handleOpinion: [{ required: true, message: '请输入处理说明', trigger: 'blur' }]
});

/** 打开批量处理弹框 */
const handleBatchProcess = () => {
  if (processableSelectedRows.value.length === 0) {
    ElMessage.warning('请选择待处理的异议记录');
    return;
  }
  batchForm.handleStatus = '2';
  batchForm.handleOpinion = '';
  batchDialogVisible.value = true;
};

/** 提交批量处理 */
const submitBatchProcess = async () => {
  if (!batchFormRef.value) return;
  const valid = await batchFormRef.value.validate().catch(() => false);
  if (!valid) return;

  const objectionIds = processableSelectedRows.value
    .map((row) => row.objectionId)
    .filter((id): id is string => id != null && id !== '')
    .map(String);

  if (!objectionIds.length) {
    ElMessage.warning('请选择待处理的异议记录');
    return;
  }

  batchSubmitting.value = true;
  try {
    await handleResourcePublicityObjections({
      objectionIds,
      handleStatus: batchForm.handleStatus,
      handleOpinion: batchForm.handleOpinion
    });
    ElMessage.success('处理成功');
    batchDialogVisible.value = false;
    selectedRows.value = [];
    loadTableData();
  } catch (err) {
    console.error('批量处理异议失败：', err);
  } finally {
    batchSubmitting.value = false;
  }
};

/** 分页切换 */
const changePage = () => {
  loadTableData();
};

/** 打开弹窗并加载指定公示的异议列表 */
const open = (row?: ResourcePublicityVO) => {
  currentPublicityId.value = row?.publicityId != null ? String(row.publicityId) : undefined;
  queryParams.pageNum = 1;
  selectedRows.value = [];
  dialogVisible.value = true;
  loadTableData();
};

// ========== 对外暴露 ==========
defineExpose({ open });
</script>

<style lang="scss" scoped>
.dialog-header-action {
  margin-bottom: 16px;
}

.dispute-detail-table {
  color: #334155;
  font-size: 13px;
}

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
