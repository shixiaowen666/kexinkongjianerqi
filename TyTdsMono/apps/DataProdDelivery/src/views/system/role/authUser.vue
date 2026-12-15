<template>
  <div class="p-2 list-page auth-user-page">
    <BackBar @click="handleClose" />

    <transition>
      <PageQueryForm
        ref="pageQueryRef"
        v-show="showSearch"
        :model="queryParams"
        :fields="queryFields"
        :loading="loading"
        :enable-query-cache="false"
        actions-inline
        reset-button-type="primary"
        @search="handleQuery"
        @reset="resetQuery"
      />
    </transition>

    <!-- 表格白卡：按钮行在卡片内顶部 -->
    <el-card class="table-card" shadow="never">
      <div class="table-toolbar">
        <el-row :gutter="10">
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:role:add']" type="primary" icon="Plus" @click="openSelectUser">添加用户</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:role:remove']" type="primary" icon="CircleClose" :disabled="multiple" @click="cancelAuthUserAll">
              批量取消授权
            </el-button>
          </el-col>
        </el-row>
      </div>

      <el-table v-loading="loading" stripe height="100%" :data="userList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="账号" prop="userName" :show-overflow-tooltip="true" />
        <el-table-column label="用户名称" prop="nickName" :show-overflow-tooltip="true" />
        <el-table-column label="邮箱" prop="email" :show-overflow-tooltip="true" />
        <el-table-column label="手机" prop="phonenumber" :show-overflow-tooltip="true" />
        <el-table-column label="状态" align="center" prop="status">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="创建时间" align="center" prop="createTime" width="180">
          <template #default="scope">
            <span>{{ scope.row.createTime }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
          <template #default="scope">
            <el-button v-hasPermi="['system:role:remove']" type="primary" link @click="cancelAuthUser(scope.row)">取消授权</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <select-user ref="selectRef" :role-id="queryParams.roleId" @ok="handleQuery" />
  </div>
</template>

<script setup name="AuthUser" lang="ts">
import { allocatedUserList, authUserCancel, authUserCancelAll } from '@/api/system/role';
import { UserQuery } from '@/api/system/user/types';
import { UserVO } from '@/api/system/user/types';
import SelectUser from './selectUser.vue';
import { BackBar, PageQueryForm } from '@trustspace/components';
import { type PageQueryFieldConfig } from '@trustspace/components';

const route = useRoute();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_normal_disable } = toRefs<any>(proxy?.useDict('sys_normal_disable'));

const userList = ref<UserVO[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const multiple = ref(true);
const total = ref(0);
const userIds = ref<Array<string | number>>([]);

const pageQueryRef = ref();
const selectRef = ref<InstanceType<typeof SelectUser>>();

const queryParams = reactive<UserQuery>({
  pageNum: 1,
  pageSize: 10,
  roleId: route.params.roleId as string,
  userName: undefined,
  phonenumber: undefined
});

/** 查询字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'userName', label: '用户名称', type: 'input', placeholder: '请输入用户名称' },
  { prop: 'phonenumber', label: '手机号码', type: 'input', placeholder: '请输入手机号码' }
]);

/** 查询授权用户列表 */
const getList = async () => {
  loading.value = true;
  const res = await allocatedUserList(queryParams);
  userList.value = res.rows;
  total.value = res.total;
  loading.value = false;
};
// 返回按钮
const handleClose = () => {
  proxy?.$tab.closeOpenPage({ path: '/system/role' });
};
/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};
/** 重置按钮操作 */
const resetQuery = () => {
  pageQueryRef.value?.resetFields();
  handleQuery();
};
// 多选框选中数据
const handleSelectionChange = (selection: UserVO[]) => {
  userIds.value = selection.map((item) => item.userId);
  multiple.value = !selection.length;
};
/** 打开授权用户表弹窗 */
const openSelectUser = () => {
  selectRef.value?.show();
};
/** 取消授权按钮操作 */
const cancelAuthUser = async (row: UserVO) => {
  await proxy?.$modal.confirm('确认要取消该用户"' + row.userName + '"角色吗？');
  await authUserCancel({ userId: row.userId, roleId: queryParams.roleId });
  await getList();
  proxy?.$modal.msgSuccess('取消授权成功');
};
/** 批量取消授权按钮操作 */
const cancelAuthUserAll = async () => {
  const roleId = queryParams.roleId;
  const uIds = userIds.value.join(',');
  await proxy?.$modal.confirm('是否取消选中用户授权数据项?');
  await authUserCancelAll({ roleId: roleId, userIds: uIds });
  await getList();
  proxy?.$modal.msgSuccess('取消授权成功');
};

onMounted(() => {
  getList();
});
</script>

<style scoped lang="scss">
/* 返回栏、查询区不参与高度分配 */
:deep(.back-bar) {
  flex-shrink: 0;
}

/* 表格卡片内容纵向 flex：按钮行固定顶部，表格撑满剩余高度内部滚动，分页常驻底部 */
:deep(.el-card__body) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 12px;
}

:deep(.el-table) {
  flex: 1;
  min-height: 0;
}

:deep(.pagination-container) {
  flex-shrink: 0;
}
</style>
