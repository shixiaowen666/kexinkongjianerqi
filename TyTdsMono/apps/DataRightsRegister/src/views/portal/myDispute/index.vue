<!--
  标题：      index.vue
  功能：      我的异议（门户端）
  说明：      异议列表，编辑/提异议跳转至 create.vue，查看跳转 detail.vue
  当前版本：   1.1
  修改记录：
  修改人：        杨一良
    -  2026-07-23：门户我的异议接口联调（mineList / delete）
    -  2026-07-24：列表样式对齐登记查询页
    -  2026-10-10：数据名称前增加登记单位（applicantName）
  修改人：        沈鑫
    -  2026-11-24：状态列改用字典 objection_status 渲染（dict-tag），移除圆点色阶样式与 objectionStatusLabel 文案函数
-->
<template>
  <PortalPageShell title="我的异议" desc="">
    <div class="table-wrapper">
      <div v-if="tableList.length === 0 && !loading" class="empty-container">
        <div class="empty-data">
          <div class="empty-data__icon"></div>
          <h2 class="empty-data__title">暂无异议</h2>
          <p class="empty-data__desc">当前还没有提交过异议记录</p>
        </div>
      </div>

      <el-table v-else v-loading="loading" :data="tableList" class="dispute-table" row-key="objectionId" border>
        <el-table-column type="index" label="序号" width="72" align="center" />
        <el-table-column label="登记单位" min-width="160" align="left" show-overflow-tooltip>
          <template #default="{ row }">{{ row.applicantName || '无' }}</template>
        </el-table-column>
        <el-table-column label="数据名称" min-width="180" align="left" show-overflow-tooltip>
          <template #default="{ row }">{{ row.dataName || '无' }}</template>
        </el-table-column>
        <el-table-column label="登记类型" min-width="120" align="left" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.registrationTypeText || registrationTypeLabel(row.registrationType) }}
          </template>
        </el-table-column>
        <el-table-column label="提交时间" min-width="180" align="left" show-overflow-tooltip>
          <template #default="{ row }">{{ row.createTime || '无' }}</template>
        </el-table-column>
        <el-table-column prop="objectionText" label="异议说明" width="240" align="left" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="dispute-desc-cell">{{ row.objectionText || '无' }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="objectionStatus" label="状态" width="150" align="left" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag v-if="row.objectionStatus != null && row.objectionStatus !== ''" :options="objection_status" :value="row.objectionStatus" />
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="left">
          <template #default="{ row }">
            <template v-if="isPendingObjection(row.objectionStatus)">
              <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
              <el-button type="primary" link @click="handleDelete(row)">删除</el-button>
            </template>
            <el-button v-else type="primary" link @click="openDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-show="total > 0"
        v-model:current-page="queryParams.pageNum"
        v-model:page-size="queryParams.pageSize"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        :background="true"
        layout="prev, pager, next, jumper, sizes"
        class="pagination"
        @size-change="handleSizeChange"
        @current-change="handlePageChange"
      />
    </div>
  </PortalPageShell>
</template>

<script lang="ts" setup name="PortalMyDispute">
import { getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import PortalPageShell from '../components/PortalPageShell.vue';
import { deleteDataPropertyObjection, listMyObjection, type DataPropertyObjectionVo, type MyObjectionListResult } from '@/api/dataProperty/myDispute';
import { warningConfirm } from '@/utils/warningConfirm';

const router = useRouter();
const { proxy } = getCurrentInstance() as any;
const { objection_status, registration_type } = toRefs<any>(proxy?.useDict('objection_status', 'registration_type'));

const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const hit = (dict || []).find((item) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);
const isPendingObjection = (status?: string | number) => String(status ?? '') === '0';

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
});
const loading = ref(false);
const tableList = ref<DataPropertyObjectionVo[]>([]);
const total = ref(0);

const loadTableData = async () => {
  loading.value = true;
  try {
    const res = (await listMyObjection({
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    })) as unknown as MyObjectionListResult;
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (err) {
    console.error('门户异议列表请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleSizeChange = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

const handlePageChange = () => {
  loadTableData();
};

const handleEdit = (row: DataPropertyObjectionVo) => {
  router.push(`/portal/myDispute/create?mode=edit&id=${row.objectionId}`);
};

const handleDelete = (row: DataPropertyObjectionVo) => {
  if (row.objectionId == null || row.objectionId === '') {
    ElMessage.error('缺少异议 ID，无法删除');
    return;
  }

  warningConfirm({ message: '确认要删除该异议吗？删除后无法恢复，请谨慎操作。' })
    .then(async () => {
      await deleteDataPropertyObjection({ objectionId: row.objectionId as string | number });
      ElMessage.success('删除成功');
      loadTableData();
    })
    .catch(() => undefined);
};

const openDetail = (row: DataPropertyObjectionVo) => {
  router.push(`/portal/myDispute/detail/${row.objectionId}`);
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.table-wrapper {
  width: 100%;
  background: transparent;
  display: flex;
  flex-direction: column;
  align-items: stretch;
}

.empty-container {
  width: 100%;
  min-height: 400px;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 0;
}

.empty-data {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 24px;
}

.empty-data__icon {
  width: 160px;
  height: 160px;
  background: url('@/assets/images/empty-status.png') no-repeat center center;
  background-size: contain;
  margin-bottom: 20px;
}

.empty-data__title {
  margin: 0 0 8px;
  font-family:
    'Alibaba PuHuiTi 3.0',
    -apple-system,
    BlinkMacSystemFont,
    sans-serif;
  font-size: 16px;
  font-weight: 500;
  color: #000000;
  line-height: 22px;
}

.empty-data__desc {
  margin: 0;
  font-family:
    'Alibaba PuHuiTi 3.0',
    -apple-system,
    BlinkMacSystemFont,
    sans-serif;
  font-size: 13px;
  color: #909399;
  line-height: 18px;
}

.dispute-desc-cell {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  text-overflow: ellipsis;
  word-break: break-all;
}

.dispute-table {
  width: 100% !important;
  max-width: 100% !important;

  :deep(.el-table__cell > .cell) {
    display: flex !important;
    justify-content: flex-start !important;
    align-items: center;
    text-align: left;
    padding: 0 12px !important;
  }

  :deep(td .el-button.is-link) {
    height: auto;
    min-height: 0;
    margin-left: 0 !important;
    padding: 0 !important;
  }

  :deep(.el-table__cell.is-center > .cell) {
    justify-content: center !important;
    text-align: center;
  }

  :deep(.el-table) {
    font-family:
      'Alibaba PuHuiTi 3.0',
      -apple-system,
      BlinkMacSystemFont,
      'Segoe UI',
      Roboto,
      sans-serif;
    background: transparent;
    width: 100% !important;
    max-width: 100% !important;

    &.el-table--border {
      border: 1px solid #e5e7eb;

      &::before,
      &::after {
        background-color: #e5e7eb;
      }
    }

    .el-table__border-left-patch {
      background-color: rgba(23, 127, 255, 0.1) !important;
    }
  }

  :deep(.el-table__header) {
    th {
      height: 50px !important;
      background: rgba(23, 127, 255, 0.1) !important;
      border-radius: 0 !important;
      padding: 0 !important;
    }
  }

  :deep(.el-table__body) {
    tr {
      background: #ffffff;

      &:nth-child(odd) {
        background: #f5f8fd;
      }

      &:hover > td {
        background: #f5fafe !important;
      }
    }

    td {
      color: #2b2b26;
      font-size: 16px;
      line-height: 20px;
      padding: 16px 0;
      border-color: #e5e7eb;

      .cell {
        padding: 0 12px;
        white-space: nowrap;
      }
    }
  }

  :deep(.el-table__empty-block) {
    min-height: 400px;
    background: #ffffff;
  }
}

.pagination {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  width: 100%;
  margin-top: 24px;
  padding: 0;
  background: transparent;
  border: none;

  :deep(.el-pagination) {
    font-family:
      'Alibaba PuHuiTi 3.0',
      -apple-system,
      BlinkMacSystemFont,
      'Segoe UI',
      Roboto,
      sans-serif;

    .el-pagination__total {
      color: #606266;
      font-size: 14px;
    }

    .el-pagination__sizes {
      .el-select .el-input__wrapper {
        background: #ffffff !important;
        box-shadow: 0 0 0 1px #dddbd8 inset;

        &:hover {
          box-shadow: 0 0 0 1px #177fff inset;
        }
      }
    }

    .btn-prev,
    .btn-next {
      background: #fff;
      border: 1px solid #dddbd8;
      color: #606266;
      min-width: 32px;
      height: 32px;
      border-radius: 4px;

      &:hover:not(:disabled) {
        color: #177fff;
        border-color: #177fff;
      }

      &:disabled {
        color: #999999;
        border-color: #dddbd8;
        background: #f5f7fb;
      }
    }

    .el-pager {
      li {
        background: #fff;
        border: 1px solid #dddbd8;
        color: #606266;
        min-width: 32px;
        height: 32px;
        line-height: 30px;
        border-radius: 4px;
        font-size: 14px;
        margin: 0 4px;

        &:hover {
          color: #177fff;
          border-color: #177fff;
        }

        &.is-active {
          background: #177fff;
          border-color: #177fff;
          color: #fff;
        }
      }
    }

    .el-pagination__jump {
      color: #606266;
      font-size: 14px;
      margin-left: 16px;

      .el-input__wrapper {
        width: 50px;
        background: #ffffff !important;
        box-shadow: 0 0 0 1px #dddbd8 inset;

        &:hover {
          box-shadow: 0 0 0 1px #177fff inset;
        }
      }
    }
  }
}
</style>
