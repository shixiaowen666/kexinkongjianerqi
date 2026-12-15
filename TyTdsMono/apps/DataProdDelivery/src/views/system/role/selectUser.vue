<template>
  <el-row>
    <el-dialog class="system-mgmt-dialog" v-model="visible" title="选择用户" width="1000px" top="5vh" append-to-body>
      <PageQueryForm
        ref="pageQueryRef"
        :model="queryParams"
        :fields="queryFields"
        :use-card="false"
        label-width="80"
        :enable-query-cache="false"
        actions-inline
        reset-button-type="primary"
        :loading="loading"
        @search="handleQuery"
        @reset="resetQuery"
      />
      <PageDataTable
        ref="pageTableRef"
        :data="userList"
        :columns="userColumns"
        :total="total"
        row-key="userId"
        border
        table-class="dialog-table"
        :loading="loading"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        @pagination="getList"
        @selection-change="handleSelectionChange"
      >
        <template #status="{ row }">
          <dict-tag :options="sys_normal_disable" :value="row.status" />
        </template>
        <template #createTime="{ row }">
          <span>{{ proxy.parseTime(row.createTime) }}</span>
        </template>
      </PageDataTable>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="visible = false">取消</el-button>
          <el-button type="primary" @click="handleSelectUser">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </el-row>
</template>

<script setup name="SelectUser" lang="ts">
import { authUserSelectAll, unallocatedUserList } from '@/api/system/role';
import { UserVO } from '@/api/system/user/types';
import { UserQuery } from '@/api/system/user/types';
import { PageQueryForm } from '@trustspace/components';
import { type PageQueryFieldConfig } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';

const props = defineProps({
  roleId: {
    type: [Number, String],
    required: true
  }
});

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_normal_disable } = toRefs<any>(proxy?.useDict('sys_normal_disable'));

const userList = ref<UserVO[]>([]);
const visible = ref(false);
const loading = ref(false);
const total = ref(0);
const userIds = ref<Array<string | number>>([]);

const queryParams = reactive<UserQuery>({
  pageNum: 1,
  pageSize: 10,
  roleId: undefined,
  userName: undefined,
  phonenumber: undefined
});

const pageTableRef = ref();
const pageQueryRef = ref();

/** 查询字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'userName', label: '用户名称', type: 'input', placeholder: '请输入用户名称' },
  { prop: 'phonenumber', label: '手机号码', type: 'input', placeholder: '请输入手机号码' }
]);

/** 表格列配置（状态、创建时间用插槽渲染） */
const userColumns = computed<PageTableColumn[]>(() => [
  { type: 'selection', label: '', width: 55 },
  { label: '用户名称', prop: 'userName', showOverflowTooltip: true },
  { label: '用户昵称', prop: 'nickName', showOverflowTooltip: true },
  { label: '邮箱', prop: 'email', showOverflowTooltip: true },
  { label: '手机', prop: 'phonenumber', showOverflowTooltip: true },
  { label: '状态', prop: 'status', slot: 'status', align: 'center' },
  { label: '创建时间', prop: 'createTime', slot: 'createTime', width: 180, align: 'center' }
]);

const show = () => {
  queryParams.roleId = props.roleId;
  getList();
  visible.value = true;
};

/** 多选框选中数据 */
const handleSelectionChange = (selection: Record<string, unknown>[]) => {
  userIds.value = selection.map((item) => (item as unknown as UserVO).userId);
};

/** 查询数据 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await unallocatedUserList(queryParams);
    userList.value = res.rows;
    total.value = res.total;
  } finally {
    loading.value = false;
  }
};
/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};
/** 重置按钮操作 */
const resetQuery = () => {
  pageQueryRef.value?.resetFields();
  getList();
};

const emit = defineEmits(['ok']);
/**选择授权用户操作 */
const handleSelectUser = async () => {
  const roleId = queryParams.roleId;
  const ids = userIds.value.join(',');
  if (ids == '') {
    proxy?.$modal.msgError('请选择要分配的用户');
    return;
  }
  await authUserSelectAll({ roleId, userIds: ids });
  proxy?.$modal.msgSuccess('分配成功');
  emit('ok');
  visible.value = false;
};
// 暴露
defineExpose({
  show
});
</script>

<style lang="scss">
/* system-mgmt-dialog：本页弹窗样式（append-to-body，仅本 class） */
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog {
  margin: 0 auto !important;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  padding: 0;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__header {
  min-height: 50px;
  height: auto;
  box-sizing: border-box;
  border-bottom: 1px solid #ebeef5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 24px;
  margin: 0;
  background-color: #fafafa;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__title {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: #000;
  line-height: 22px;
  display: inline-flex;
  align-items: center;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__title::before {
  content: '';
  display: inline-block;
  width: 2px;
  height: 16px;
  margin-right: 10px;
  background: #177fff;
  border-radius: 2px;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__headerbtn {
  position: static;
  width: 24px;
  height: 24px;
  margin: 0;
  top: auto;
  right: auto;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__headerbtn .el-dialog__close {
  font-size: 18px;
  color: #909399;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__headerbtn .el-dialog__close:hover {
  color: #177fff;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__body {
  padding: 16px 24px;
  height: calc(90vh - 120px);
  box-sizing: border-box;
  overflow-y: hidden;
  overflow-x: hidden;
  /* 分页器固定底部：body 纵向 flex，查询区/表格区/分页按列分配 */
  display: flex;
  flex-direction: column;
}

/* 查询表单（PageQueryForm 纯表单模式）不参与高度分配，自带 16px 内边距收窄为底部 16px */
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__body > .page-query-form-plain {
  flex-shrink: 0;
  width: 100%;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__body > .page-query-form-plain .query-form {
  padding: 0 0 16px !important;
}

/* 表格卡片去内边距：表格左右与上方查询表单边沿对齐 */
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .page-data-table .table-card.el-card > .el-card__body {
  padding: 0 !important;
}

/* 弹窗内表格区拉伸填满剩余高度：表格内部滚动，分页固定弹窗底部（右对齐由 pagination-container 全局 flex-end 保证） */
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__body > .page-data-table {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .page-data-table .table-card.el-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .page-data-table .table-card.el-card > .el-card__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .page-data-table .dialog-table {
  flex: 1;
  min-height: 0;
  height: 100% !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .page-data-table .pagination-container {
  flex-shrink: 0;
  margin-top: 0 !important;
  padding: 12px 16px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .page-data-table .el-table thead th.el-table__cell {
  height: 52px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__footer {
  padding: 12px 24px 20px;
  border-top: none;
  display: flex;
  justify-content: center;
  align-items: center;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .dialog-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  width: 100%;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .dialog-footer .el-button {
  margin-left: 0 !important;
  height: 32px;
  min-height: 32px;
  padding: 0 16px;
  border-radius: 4px;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-input__wrapper,
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-textarea__inner,
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-select__wrapper {
  background-color: #f7f8fa;
  box-shadow: 0 0 0 1px #e4e7ed inset;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-input__wrapper.is-focus,
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-select__wrapper.is-focused {
  box-shadow: 0 0 0 1px #177fff inset;
}
</style>
