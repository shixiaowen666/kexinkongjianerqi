<!--
  标题：         authUser.vue
  功能：         角色授权用户列表页面
  说明：         查询已授权用户、添加/取消授权，包含分页列表
  当前版本：     1.1
  创建信息：     历史文件，创建信息不详
  修改记录：
  修改人：       沈鑫
    -  2026-11-09：分页器统一固定底部：根容器套用 fixed-pagination-page、表格卡片套用 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
  修改人：       yaolei
    -  2026-11-18：布局对齐分配角色页：顶部 BackBar 返回栏（删除「关闭」按钮与 right-toolbar）、查询区换 PageQueryForm、按钮行移入表格卡内顶部且「添加用户/批量取消授权」改实心蓝、表格去边框改斑马纹
-->
<template>
  <!-- fixed-pagination-page：全局公共规范，页面纵向 flex，分页器固定底部 -->
  <div class="p-2 fixed-pagination-page">
    <BackBar @click="handleClose" />

    <transition>
      <PageQueryForm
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
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="table-card fixed-pagination-card" shadow="never">
      <div class="table-toolbar">
        <el-row :gutter="10">
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:role:add']" type="primary" class="toolbar-btn" @click="openSelectUser">
              <svg class="svg-icon" aria-hidden="true">
                <use xlink:href="#icon-adda"></use>
              </svg>
              添加用户
            </el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:role:remove']" type="primary" class="toolbar-btn" :disabled="multiple" @click="cancelAuthUserAll">
              <svg class="svg-icon" aria-hidden="true">
                <use xlink:href="#icon-deletea"></use>
              </svg>
              批量取消授权
            </el-button>
          </el-col>
        </el-row>
      </div>
      <!-- height=100%：启用表格内部滚动，配合 flex:1 占满卡片剩余空间 -->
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
            <el-button v-hasPermi="['system:role:remove']" link type="primary" @click="cancelAuthUser(scope.row)">取消授权</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
      <select-user ref="selectRef" :role-id="queryParams.roleId" @ok="handleQuery" />
    </el-card>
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
/* 表格上方按钮行与表格之间留间距 */
.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 16px;
}

/* SVG 图标按钮：图标与文字垂直居中，基线修复 */
.toolbar-btn {
  display: inline-flex;
  align-items: center;

  svg {
    display: block;
    width: 16px;
    height: 16px;
    margin-right: 4px;
  }
}
</style>
