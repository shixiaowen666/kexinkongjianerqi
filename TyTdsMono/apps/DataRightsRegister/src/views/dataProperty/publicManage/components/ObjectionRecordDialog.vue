<!--
  标题：      ObjectionRecordDialog.vue
  功能：      异议记录弹窗
  说明：      展示公示项下的异议列表，支持单条处理和批量处理
  当前版本：   1.1
  开发信息：   Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-06-12：初版
    -  2026-07-21：公示管理接口联调（公示列表等）
    -  2026-07-23：异议记录分页接口联调（publicityList）；批量处理接口联调（batchHandle）
    -  2026-10-10：异议人改用 nickName，异议说明使用 objectionText
  修改人：        沈鑫
    -  2026-11-24：状态列改用字典 objection_status 渲染（dict-tag），移除圆点色阶样式与 objectionStatusLabel 文案函数
-->
<template>
  <el-dialog v-model="visible" title="异议记录" width="1200px" append-to-body destroy-on-close class="objection-record-dialog">
    <div class="objection-dialog-body">
      <div class="dialog-toolbar">
        <el-button type="primary" :disabled="!selectedRows.length" @click="handleBatchProcess">批量处理</el-button>
      </div>

      <el-table
        ref="tableRef"
        v-loading="loading"
        :data="tableList"
        border
        row-key="objectionId"
        class="objection-table"
        max-height="calc(90vh - 300px)"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="48" align="center" :selectable="isRowSelectable" />
        <el-table-column label="序号" width="55" align="center" fixed="left">
          <template #default="{ $index }">
            {{ (queryParams.pageNum - 1) * queryParams.pageSize + $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column label="异议人" min-width="160" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ row.nickName || row.objectionName || '无' }}</template>
        </el-table-column>
        <el-table-column label="手机号" width="130" show-overflow-tooltip align="center">
          <template #default="{ row }">{{ row.objectionPhone || '无' }}</template>
        </el-table-column>
        <el-table-column label="提交时间" width="170" show-overflow-tooltip align="center">
          <template #default="{ row }">{{ row.createTime || '无' }}</template>
        </el-table-column>
        <el-table-column prop="objectionText" label="异议说明" min-width="220" align="center" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="objection-desc-cell">{{ formatObjectionDesc(row) }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="objectionStatus" label="状态" width="130" align="center" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag v-if="row.objectionStatus != null && row.objectionStatus !== ''" :options="objection_status" :value="row.objectionStatus" />
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center" fixed="right">
          <template #default="{ row }">
            <el-button v-if="isPendingObjection(row.objectionStatus)" type="primary" link @click="handleProcess(row)">处理</el-button>
            <el-button v-else type="primary" link @click="handleView(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        class="dialog-pagination"
        :total="total"
        @pagination="loadTableData"
      />
    </div>

    <template #footer>
      <el-button type="primary" @click="handleClose">关闭</el-button>
    </template>

    <BatchProcessObjectionDialog ref="batchProcessDialogRef" @processed="handleBatchProcessed" />
  </el-dialog>
</template>

<script setup lang="ts" name="ObjectionRecordDialog">
import { getCurrentInstance, reactive, ref, toRefs } from 'vue';
import {
  formatObjectionDesc,
  listPublicityObjection,
  type PublicityListVo,
  type PublicityObjectionListResult,
  type PublicityObjectionPageVo
} from '@/api/dataProperty/publicManage';
import BatchProcessObjectionDialog from './BatchProcessObjectionDialog.vue';

const emit = defineEmits<{
  refreshed: [];
}>();

const router = useRouter();
const { proxy } = getCurrentInstance() as any;
const { objection_status } = toRefs<any>(proxy?.useDict('objection_status'));
const visible = ref(false);
const loading = ref(false);
const currentRow = ref<PublicityListVo>();
const batchProcessDialogRef = ref<InstanceType<typeof BatchProcessObjectionDialog>>();
const tableRef = ref();
const tableList = ref<PublicityObjectionPageVo[]>([]);
const selectedRows = ref<PublicityObjectionPageVo[]>([]);
const total = ref(0);

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
});

/** 待处理：objection_status = 0 */
const isPendingObjection = (status?: string | number) => String(status ?? '') === '0';

/** 仅待处理可选中，用于批量处理 */
const isRowSelectable = (row: PublicityObjectionPageVo) => isPendingObjection(row.objectionStatus);

/** 加载当前产权下的异议分页列表 */
const loadTableData = async () => {
  const propertyId = currentRow.value?.propertyId;
  if (!propertyId) {
    tableList.value = [];
    total.value = 0;
    return;
  }

  loading.value = true;
  try {
    const res = (await listPublicityObjection({
      propertyId,
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    })) as unknown as PublicityObjectionListResult;
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (err) {
    console.error('异议记录请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 打开弹窗并加载异议列表 */
const open = (row: PublicityListVo) => {
  currentRow.value = row;
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
  selectedRows.value = [];
  visible.value = true;
  loadTableData();
};

/** 关闭弹窗 */
const handleClose = () => {
  visible.value = false;
};

/** 表格多选变更 */
const handleSelectionChange = (rows: PublicityObjectionPageVo[]) => {
  selectedRows.value = rows;
};

/** 打开批量处理弹窗 */
const handleBatchProcess = () => {
  if (!selectedRows.value.length) return;
  batchProcessDialogRef.value?.open(
    selectedRows.value.map((row) => row.objectionId!).filter((id) => id !== undefined && id !== null && id !== '')
  );
};

/** 批量处理成功后刷新列表并通知父组件 */
const handleBatchProcessed = () => {
  selectedRows.value = [];
  tableRef.value?.clearSelection();
  loadTableData();
  emit('refreshed');
};

/** 组装异议详情路由（process=处理 / view=查看） */
const buildObjectionRoute = (row: PublicityObjectionPageVo, mode: 'process' | 'view') => ({
  path: `/dataPropertyObjectionDetail/dataPropertyObjectionDetail/${row.objectionId}`,
  query: {
    propertyId: String(currentRow.value!.propertyId ?? row.propertyId ?? ''),
    mode
  }
});

/** 跳转处理异议详情 */
const handleProcess = (row: PublicityObjectionPageVo) => {
  if (!currentRow.value) return;
  visible.value = false;
  router.push(buildObjectionRoute(row, 'process'));
};

/** 跳转查看异议详情 */
const handleView = (row: PublicityObjectionPageVo) => {
  if (!currentRow.value) return;
  visible.value = false;
  router.push(buildObjectionRoute(row, 'view'));
};

defineExpose({
  open
});
</script>

<style lang="scss">
.objection-record-dialog.el-dialog {
  display: flex;
  flex-direction: column;
  max-height: 90vh;
  margin-top: 5vh !important;
  margin-bottom: 5vh !important;
  overflow: hidden;

  .el-dialog__header {
    flex-shrink: 0;
  }

  .el-dialog__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    padding-bottom: 8px;
  }

  .el-dialog__footer {
    flex-shrink: 0;
  }
}
</style>

<style scoped lang="scss">
.objection-dialog-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.dialog-toolbar {
  flex-shrink: 0;
  margin-bottom: 12px;
}

.dialog-pagination {
  flex-shrink: 0;

  :deep(.pagination-container) {
    padding-top: 16px;
    margin-bottom: 0;
  }
}

.objection-table {
  :deep(.el-table__row td) {
    vertical-align: middle;
  }
}

.objection-desc-cell {
  padding: 8px 0;
  line-height: 22px;
  text-align: center;
  white-space: normal;
  word-break: break-all;
}

</style>
