<!--
  标题：         authRole.vue
  功能：         用户分配角色页面
  说明：         展示用户基本信息与角色列表，勾选角色后提交授权
  当前版本：     1.1
  创建信息：     历史文件，创建信息不详
  修改记录：
  修改人：       沈鑫
    -  2026-11-09：分页器统一固定底部：根容器套用 fixed-pagination-page、角色信息卡片套用 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动，提交按钮区移出表格卡片
-->
<template>
  <!-- fixed-pagination-page：全局公共规范，页面纵向 flex，分页器固定底部 -->
  <div class="p-2 fixed-pagination-page">
    <BackBar @click="close()" />

    <div class="panel">
      <el-form :model="form" :inline="true">
        <el-row :gutter="10">
          <el-col :span="2.5">
            <el-form-item label="用户昵称" prop="nickName">
              <el-input v-model="form.nickName" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="2.5">
            <el-form-item label="登录账号" prop="userName">
              <el-input v-model="form.userName" disabled />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <!-- 表格卡片：与用户管理列表页一致，PageDataTable 封装（分页器固定卡片底部，表格内部滚动） -->
    <div class="botter">
      <div class="submit-row">
        <el-button type="primary" icon="Check" @click="submitForm()">提交</el-button>
      </div>

      <PageDataTable
        ref="pageTableRef"
        :data="pagedRoles"
        :columns="roleColumns"
        :total="total"
        row-key="roleId"
        :border="false"
        stripe
        :loading="loading"
        v-model:page="pageNum"
        v-model:limit="pageSize"
        @selection-change="handleSelectionChange"
      />
    </div>
  </div>
</template>

<script setup name="AuthRole" lang="ts">
import { RoleVO } from '@/api/system/role/types';
import { getAuthRole, updateAuthRole } from '@/api/system/user';
import { UserForm } from '@/api/system/user/types';
import { BackBar } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { parseTime } from '@/utils/ruoyi';

const route = useRoute();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const loading = ref(true);
const total = ref(0);
const pageNum = ref(1);
const pageSize = ref(10);
const roleIds = ref<Array<string | number>>([]);
const roles = ref<RoleVO[]>([]);
const form = ref<Partial<UserForm>>({
  nickName: undefined,
  userName: '',
  userId: undefined
});

/** PageDataTable 组件 ref（通过其暴露的 tableRef 操作勾选回显） */
const pageTableRef = ref();

/** 当前页角色数据（与原逻辑一致：前端分页 slice） */
const pagedRoles = computed(() => roles.value.slice((pageNum.value - 1) * pageSize.value, pageNum.value * pageSize.value));

/** 表格列配置（与原 el-table 列一一对应） */
const roleColumns = computed<PageTableColumn[]>(() => [
  { type: 'selection', label: '', width: 55, reserveSelection: true, selectable: checkSelectable },
  { label: '角色编号', prop: 'roleId', minWidth: 180, showOverflowTooltip: true },
  { label: '角色名称', prop: 'roleName', minWidth: 160, showOverflowTooltip: true },
  { label: '权限字符', prop: 'roleKey', minWidth: 160, showOverflowTooltip: true },
  { label: '创建时间', prop: 'createTime', width: 180, formatter: (value) => parseTime(value) }
]);

/** 多选框选中数据 */
const handleSelectionChange = (selection: Record<string, unknown>[]) => {
  roleIds.value = selection.map((item) => (item as unknown as RoleVO).roleId);
};
/** 检查角色状态 */
const checkSelectable = (row: Record<string, unknown>): boolean => {
  return (row as unknown as RoleVO).status === '0';
};
/** 关闭按钮 */
const close = () => {
  proxy?.$tab.closeOpenPage({ path: '/system/user' });
};
/** 提交按钮 */
const submitForm = async () => {
  const userId = form.value.userId;
  const rIds = roleIds.value.join(',');
  await updateAuthRole({ userId: userId as string, roleIds: rIds });
  proxy?.$modal.msgSuccess('授权成功');
  close();
};

const getList = async () => {
  const userId = route.params && route.params.userId;
  if (userId) {
    loading.value = true;
    const res = await getAuthRole(userId as string);
    Object.assign(form.value, res.data.user);
    Object.assign(roles.value, res.data.roles);
    total.value = roles.value.length;
    await nextTick(() => {
      roles.value.forEach((row) => {
        if (row?.flag) {
          pageTableRef.value?.tableRef?.toggleRowSelection(row, true);
        }
      });
    });
    loading.value = false;
  }
};
onMounted(() => {
  getList();
});
</script>

<style scoped lang="scss">
/* 返回栏不参与高度分配 */
.back-bar {
  flex-shrink: 0;
}

/* 上下容器：无边框阴影，纯白卡片 */
.panel {
  box-shadow: none;
  border: none;
}

/* 基本信息面板不参与高度分配（角色信息卡片为 fixed-pagination-card 拉伸，不受影响） */
.p-2 > .panel {
  flex-shrink: 0;
}

/* 提交按钮行：表格卡片内部顶部，左侧 16px 与表格对齐 */
.submit-row {
  flex-shrink: 0;
  padding: 0 16px 16px;
}

/* 表格卡片容器：纵向 flex，内边距由全局 .table-card > .el-card__body 16px 统一承担 */
.botter {
  background: white;
  flex: 1;
  min-height: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}
</style>
