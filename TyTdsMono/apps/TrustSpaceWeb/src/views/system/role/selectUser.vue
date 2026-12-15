<template>
  <el-row>
    <el-dialog class="select-user-dialog" v-model="visible" title="选择用户" width="1000px" top="5vh" append-to-body>
      <PageQueryForm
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
        :loading="loading"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        @pagination="getList"
        @selection-change="handleSelectionChange"
      >
        <template #column-status="scope">
          <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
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
import { parseTime } from '@/utils/ruoyi';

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

/** 表格列配置（状态列用插槽渲染 dict-tag，创建时间用 parseTime 格式化） */
const userColumns = computed<PageTableColumn[]>(() => [
  { type: 'selection', label: '', width: 55 },
  { label: '用户名称', prop: 'userName', showOverflowTooltip: true },
  { label: '用户昵称', prop: 'nickName', showOverflowTooltip: true },
  { label: '邮箱', prop: 'email', showOverflowTooltip: true },
  { label: '手机', prop: 'phonenumber', showOverflowTooltip: true },
  { label: '状态', prop: 'status', slot: 'column-status', align: 'center' },
  { label: '创建时间', prop: 'createTime', width: 180, align: 'center', formatter: (row, column, value) => parseTime(value) }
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
.select-user-dialog .el-dialog__body {
  height: calc(90vh - 120px);
  box-sizing: border-box;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* 查询区（PageQueryForm 纯表单模式）不参与高度分配，与表格保留 16px 间距 */
.select-user-dialog .page-query-form-plain {
  flex-shrink: 0;
  width: 100%;
}

.select-user-dialog .page-query-form-plain .query-form {
  padding: 0 0 16px !important;
}

/* PageDataTable：根节点 flex:1 撑满剩余高度，卡片 body 纵向 flex */
.select-user-dialog .page-data-table {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.select-user-dialog .page-data-table .table-card.el-card > .el-card__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  /* 去掉卡片内边距：表格左右与上方查询表单边沿对齐 */
  padding: 0 !important;
}

/* 表格 flex:1 + height=100%：固定表头、body 内部滚动（同全局 .table-card .el-table 规范的实现方式） */
.select-user-dialog .page-data-table .el-table {
  flex: 1;
  min-height: 0;
  height: 100%;

  .el-table__inner-wrapper {
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .el-table__body-wrapper {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
}

/* 分页器固定弹窗底部 */
.select-user-dialog .page-data-table .pagination-container {
  flex-shrink: 0;
  margin-top: 16px !important;
  padding: 0 0 16px !important;
}
</style>
