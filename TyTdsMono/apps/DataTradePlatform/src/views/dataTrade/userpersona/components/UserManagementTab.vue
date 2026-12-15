<!--
  标题：      UserManagementTab.vue
  功能：      租户详情-用户管理
  说明：      展示租户用户列表，提供筛选、分页和编辑入口
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-04
  修改记录：
  修改人：        anran
  修改时间：      2026-08-04
  修改内容：      从租户详情页拆分用户管理 Tab
  修改人：        沈鑫
  修改时间：      2026-11-09
  修改内容：      分页器固定底部改造：根容器套 fixed-pagination-page、表格卡片套 fixed-pagination-card，表格 height=100% 内部滚动
-->
<template>
  <div class="user-management-tab fixed-pagination-page">
    <PageQueryForm
      ref="userQueryFormRef"
      :model="userQuery"
      :fields="userQueryFields"
      label-width="80px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleUserQuery"
      @reset="resetUserQuery"
    />

    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="user-table-card fixed-pagination-card" shadow="never">
      <el-table :data="userTableList" class="user-table" row-key="userId" border stripe height="100%" v-loading="loading">
        <el-table-column prop="userId" label="用户ID" min-width="60" :formatter="emptyCellFormatter" />
        <el-table-column prop="displayName" label="用户名" min-width="60" show-overflow-tooltip :formatter="emptyCellFormatter" />
        <el-table-column prop="phonenumber" label="手机号" min-width="100" :formatter="emptyCellFormatter" />
        <el-table-column prop="email" label="邮箱" min-width="80" show-overflow-tooltip :formatter="emptyCellFormatter" />
        <el-table-column label="角色" min-width="80">
          <template #default>法人</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <dict-tag :options="tenant_user_status" :value="row.status" />
          </template>
        </el-table-column>
        <!-- <el-table-column label="是否为运营用户" min-width="120">
          <template #default>否</template>
        </el-table-column> -->
        <el-table-column prop="createTime" label="创建时间" min-width="150" :formatter="emptyCellFormatter" />
        <el-table-column label="操作" width="130" fixed="right">
          <template #default="{ row }">
            <el-button v-hasPermi="['tenant:operation:info']" type="primary" link @click="openEditDialog(row)">编辑</el-button>
            <el-button v-if="row.status === '0'" v-hasPermi="['tenant:operation:info']" type="primary" link @click="handleUserAction(row)">
              禁用
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="userTotal > 0"
        v-model:page="userQuery.pageNum"
        v-model:limit="userQuery.pageSize"
        :total="userTotal"
        @pagination="changeUserPage"
      />
    </el-card>

    <EditUserDialog v-model="editDialogVisible" :user="editingUser" @saved="handleEditSaved" />
  </div>
</template>

<script lang="ts" setup name="UserManagementTab">
import { computed, getCurrentInstance, reactive, ref, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import {
  changeUserPersonaUserStatus,
  editUserPersonaUser,
  getUserPersonaUserList,
  type TenantUserEditDto,
  type TenantUserListQuery,
  type TenantUserListVo
} from '@/api/dataTrade/userPersona';
import EditUserDialog from './EditUserDialog.vue';

interface TenantUserQuery extends Omit<TenantUserListQuery, 'identityId'> {
  identityId: string;
  userName: string;
  roleType: string;
  status: string;
  pageNum: number;
  pageSize: number;
}

/** 单元格空值占位：无值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 租户用户状态字典（0 启用 / 1 停用 / 2 注销） */
const { tenant_user_status } = toRefs<any>(proxy?.useDict('tenant_user_status'));

/** 角色筛选项 */
// const roleOptions = [
//   { label: '全部', value: '' },
//   { label: '法人', value: '法人' },
//   { label: '管理员', value: '管理员' },
//   { label: '经办人', value: '经办人' }
// ];

/** 用户状态筛选项（字典 + 全部） */
const userStatusOptions = computed(() => [{ label: '全部', value: '' }, ...(tenant_user_status.value || [])]);

// 用户管理查询区字段配置。
const userQueryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'userName', label: '用户名称', type: 'input', placeholder: '请输入用户名称' },
  // { prop: 'roleType', label: '角色', type: 'select', options: roleOptions, placeholder: '请选择角色' },
  { prop: 'status', label: '状态', type: 'select', options: userStatusOptions.value, placeholder: '请选择状态' }
]);

const props = defineProps<{
  identityId: string;
}>();

const userQueryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const userQuery = reactive<TenantUserQuery>({
  identityId: props.identityId,
  userName: '',
  roleType: '',
  status: '',
  pageNum: 1,
  pageSize: 10
});
const userTableList = ref<TenantUserListVo[]>([]);
const userTotal = ref(0);
const loading = ref(false);
const editingUser = ref<TenantUserListVo | null>(null);
const editDialogVisible = ref(false);

/** 根据主体身份 ID 获取用户分页列表 */
const getUserList = async () => {
  if (!userQuery.identityId) {
    userTableList.value = [];
    userTotal.value = 0;
    return;
  }

  loading.value = true;
  try {
    const response = await getUserPersonaUserList({ ...userQuery });
    userTableList.value = response.rows;
    userTotal.value = response.total;
  } finally {
    loading.value = false;
  }
};

/** 查询用户列表并重置到第一页 */
const handleUserQuery = () => {
  userQuery.pageNum = 1;
  getUserList();
};

/** 重置用户筛选条件 */
const resetUserQuery = () => {
  userQueryFormRef.value?.resetFields();
  Object.assign(userQuery, { userName: '', roleType: '', status: '', pageNum: 1, pageSize: 10 });
  getUserList();
};

/** 用户列表分页切换 */
const changeUserPage = ({ page, limit }: { page: number; limit: number }) => {
  userQuery.pageNum = page;
  userQuery.pageSize = limit;
  getUserList();
};

/** 打开编辑弹窗并带入当前行数据 */
const openEditDialog = (row: TenantUserListVo) => {
  editingUser.value = row;
  editDialogVisible.value = true;
};

/** 保存编辑结果后刷新列表 */
const handleEditSaved = async (value: TenantUserEditDto) => {
  await editUserPersonaUser(value);
  ElMessage.success('用户信息修改成功');
  await getUserList();
};

/** 调用禁用接口后刷新列表 */
const handleUserAction = async (row: TenantUserListVo) => {
  try {
    await ElMessageBox.confirm(`确认禁用用户 "${row.displayName || row.userId}" 吗？`, '警告', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    });
    await changeUserPersonaUserStatus({ userId: row.userId });
    ElMessage.success('用户已禁用');
    await getUserList();
  } catch {
    // 用户取消或关闭弹窗时不执行禁用操作。
  }
};

watch(
  () => props.identityId,
  (identityId) => {
    userQuery.identityId = identityId;
    userQuery.pageNum = 1;
    getUserList();
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */
.user-table-card {
  margin-top: 14px;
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

:deep(.user-table .el-table__header th) {
  height: 48px;
  color: #333;
  font-weight: 500;
  background: #fafafa;
}

:deep(.user-table .el-table__row td) {
  height: 56px;
}
</style>
