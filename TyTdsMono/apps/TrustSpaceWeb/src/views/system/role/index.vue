<!--
  标题：         角色管理
  功能：         查询并展示角色列表
  说明：         包含多条件筛选、列表分页、新增、详情
  当前版本：     1.4
  创建信息：     Created by 李刘超 on 2026-08-20
  修改记录：
  修改人：        李刘超
    - 2026-08-21：优化页面显示样式
  修改人：        郭旭东
    - 2026-09-14：PageDataTable 补充 row-key=roleId，修复勾选一行变全选
  修改人：        曹奇虎
    - 2026-09-15：列表单元格无值时统一显示「无」
  修改人：        杨一良
    - 2026-10-11：买方、卖方、服务商隐藏「分配用户」
  - 2026-10-23：隐藏删除按钮
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      状态列改用字典渲染（dict-tag），移除本地状态圆点与色阶样式
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      移除 getList 中 status 码值转中文的映射（正常/禁用），恢复原始码值供字典匹配
-->

<template>
  <div class="list-page">
    <PageQueryForm
      v-show="showSearch"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="70px"
      actions-inline
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <PageDataTable
      :data="roleList"
      :columns="tableColumns"
      :total="total"
      row-key="roleId"
      toolbar-inside
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
      @selection-change="handleSelectionChange"
    >
      <template #toolbar>
        <el-row :gutter="10">
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:role:add']" type="primary" class="icon-btn" @click="handleAdd()">
              <svg class="svg-icon" aria-hidden="true">
                <use xlink:href="#icon-adda"></use>
              </svg>
              新增
            </el-button>
          </el-col>
          <!-- <el-col :span="1.5">
            <el-button
              v-hasPermi="['system:role:edit']"
              class="export-btn"
              type="primary"
              plain
              :disabled="single"
              icon="Edit"
              @click="handleUpdate()"
              >修改</el-button
            >
          </el-col>
          <el-col :span="1.5">
            <el-button
              v-hasPermi="['system:role:remove']"
              class="export-btn"
              type="primary"
              plain
              :disabled="ids.length === 0"
              @click="handleDelete()"
              >删除</el-button
            >
          </el-col> -->
          <el-col :span="1.5">
            <el-button type="primary" v-hasPermi="['system:role:export']" class="export-btn" @click="handleExport">
              <svg class="svg-icon" aria-hidden="true">
                <use xlink:href="#icon-downloadBtn"></use>
              </svg>
              导出
            </el-button>
          </el-col>
          <!-- <right-toolbar v-model:show-search="showSearch" @query-table="getList"></right-toolbar> -->
        </el-row>
      </template>

      <template #createTime="{ row }">
        <span>{{ proxy.parseTime(row.createTime) || '无' }}</span>
      </template>

      <template #status="{ row }">
        <dict-tag :options="sys_normal_disable" :value="row.status" />
      </template>

      <template #actions="{ row }">
        <div class="action-btns">
          <el-button v-if="row.roleId !== 1" v-hasPermi="['system:role:edit']" type="primary" link @click="handleUpdate(row)">修改</el-button>
          <el-button v-if="row.roleId !== 1" v-hasPermi="['system:role:edit']" type="primary" link @click="handleDataScope(row)">数据权限</el-button>
          <el-button
            v-if="row.roleId !== 1 && canAssignRoleUser(row)"
            v-hasPermi="['system:role:edit']"
            type="primary"
            link
            @click="handleAuthUser(row)"
            >分配用户</el-button
          >
        </div>
      </template>
    </PageDataTable>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="500px" append-to-body>
      <el-form ref="roleFormRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="角色名称" prop="roleName">
          <el-input v-model="form.roleName" placeholder="请输入角色名称" />
        </el-form-item>
        <el-form-item prop="roleKey">
          <template #label>
            <span>
              <el-tooltip content="控制器中定义的权限字符，如：@SaCheckRole('admin')" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              权限字符
            </span>
          </template>
          <el-input v-model="form.roleKey" placeholder="请输入权限字符" />
        </el-form-item>
        <el-form-item label="角色顺序" prop="roleSort">
          <el-input-number v-model="form.roleSort" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="菜单权限">
          <el-checkbox v-model="menuExpand" @change="handleCheckedTreeExpand($event, 'menu')">展开/折叠</el-checkbox>
          <el-checkbox v-model="menuNodeAll" @change="handleCheckedTreeNodeAll($event, 'menu')">全选/全不选</el-checkbox>
          <el-checkbox v-model="form.menuCheckStrictly" @change="handleCheckedTreeConnect($event, 'menu')">父子联动</el-checkbox>
          <el-tree
            ref="menuRef"
            class="tree-border menu-perm-tree"
            :data="menuOptions"
            show-checkbox
            node-key="id"
            :check-strictly="!form.menuCheckStrictly"
            empty-text="加载中，请稍候"
            :props="treeProps"
          >
            <template #default="{ data }">
              <span class="menu-tree-node">
                <span class="menu-tree-label">{{ data.label }}</span>
                <span v-if="data.desc" class="menu-tree-desc">{{ data.desc }}</span>
              </span>
            </template>
          </el-tree>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入内容"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="cancel">取消</el-button>
          <el-button type="primary" @click="submitForm">确定</el-button>
        </div>
      </template>
    </el-dialog>
    <!-- 分配角色数据权限对话框 -->
    <el-dialog v-model="openDataScope" :title="dialog.title" width="500px" append-to-body>
      <el-form ref="dataScopeRef" :model="form" label-width="80px">
        <el-form-item label="角色名称">
          <el-input v-model="form.roleName" :disabled="true" />
        </el-form-item>
        <el-form-item label="权限字符">
          <el-input v-model="form.roleKey" :disabled="true" />
        </el-form-item>
        <el-form-item label="权限范围">
          <el-select v-model="form.dataScope" @change="dataScopeSelectChange">
            <el-option v-for="item in dataScopeOptions" :key="item.value" :label="item.label" :value="item.value"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item v-show="form.dataScope === '2'" label="数据权限">
          <el-checkbox v-model="deptExpand" @change="handleCheckedTreeExpand($event, 'dept')">展开/折叠</el-checkbox>
          <el-checkbox v-model="deptNodeAll" @change="handleCheckedTreeNodeAll($event, 'dept')">全选/全不选</el-checkbox>
          <el-checkbox v-model="form.deptCheckStrictly" @change="handleCheckedTreeConnect($event, 'dept')">父子联动</el-checkbox>
          <el-tree
            ref="deptRef"
            class="tree-border"
            :data="deptOptions"
            show-checkbox
            default-expand-all
            node-key="id"
            :check-strictly="!form.deptCheckStrictly"
            empty-text="加载中，请稍候"
            :props="treeProps"
          ></el-tree>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="cancelDataScope">取消</el-button>
          <el-button type="primary" @click="submitDataScope">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="Role" lang="ts">
import { addRole, dataScope, delRole, getRole, listRole, updateRole, deptTreeSelect } from '@/api/system/role';
import { roleMenuTreeselect, treeselect as menuTreeselect } from '@/api/system/menu/index';
import { RoleVO, RoleForm, RoleQuery, DeptTreeOption } from '@/api/system/role/types';
import { MenuTreeOption, RoleMenuTree } from '@/api/system/menu/types';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageQueryFieldConfig } from '@trustspace/components';
import type { PageTableColumn } from '@/components/PageDataTable/types';

type RoleQueryEx = RoleQuery & { createTime?: [DateModelType, DateModelType] };

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_normal_disable } = toRefs<any>(proxy?.useDict('sys_normal_disable'));

const roleList = ref<Record<string, unknown>[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);
const menuOptions = ref<MenuTreeOption[]>([]);
const menuExpand = ref(false);
const menuNodeAll = ref(false);
const deptExpand = ref(true);
const deptNodeAll = ref(false);
const deptOptions = ref<DeptTreeOption[]>([]);
const openDataScope = ref(false);

/** el-tree 节点字段映射（模板中不支持 TS 断言，故提取为常量） */
const treeProps = { label: 'label', children: 'children' };

/** 数据范围选项*/
const dataScopeOptions = ref([
  { value: '1', label: '全部数据权限' },
  { value: '2', label: '自定数据权限' },
  { value: '3', label: '本部门数据权限' },
  { value: '4', label: '本部门及以下数据权限' },
  { value: '5', label: '仅本人数据权限' },
  { value: '6', label: '部门及以下或本人数据权限' }
]);

const roleFormRef = ref<ElFormInstance>();
const dataScopeRef = ref<ElFormInstance>();
const menuRef = ref<ElTreeInstance>();
const deptRef = ref<ElTreeInstance>();

const initForm: RoleForm = {
  roleId: undefined,
  roleSort: 1,
  status: '0',
  roleName: '',
  roleKey: '',
  menuCheckStrictly: true,
  deptCheckStrictly: true,
  remark: '',
  dataScope: '1',
  menuIds: [],
  deptIds: []
};

/** 初始化查询参数 */
const initQuery = (): RoleQueryEx => ({
  pageNum: 1,
  pageSize: 10,
  roleName: '',
  roleKey: '',
  status: '',
  createTime: ['', '']
});

const data = reactive<PageData<RoleForm, RoleQueryEx>>({
  form: { ...initForm },
  queryParams: initQuery(),
  rules: {
    roleName: [{ required: true, message: '角色名称不能为空', trigger: 'blur' }],
    roleKey: [{ required: true, message: '权限字符不能为空', trigger: 'blur' }],
    roleSort: [{ required: true, message: '角色顺序不能为空', trigger: 'blur' }]
  }
});
const { form, queryParams, rules } = toRefs(data);

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

/** 查询表单字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'roleName', label: '角色名称', type: 'input', placeholder: '请输入角色名称' },
  { prop: 'roleKey', label: '权限字符', type: 'input', placeholder: '请输入权限字符' },
  { prop: 'status', label: '状态', type: 'select', options: sys_normal_disable.value, placeholder: '请选择角色状态' },
  {
    prop: 'createTime',
    label: '创建时间',
    type: 'daterange',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期',
    componentProps: {
      defaultTime: [new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)]
    }
  }
]);
/** 单元格空值占位：无值时统一显示「无」 */
const emptyPlaceholder = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** 表格列配置 */
const tableColumns = computed<PageTableColumn[]>(() => [
  { type: 'selection', label: '', width: 55, align: 'left', fixed: 'left' },
  { prop: 'roleName', label: '角色名称', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'roleKey', label: '权限字符', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'roleSort', label: '显示顺序', formatter: emptyPlaceholder },
  { prop: 'status', label: '状态', align: 'center', slot: 'status' },
  {
    prop: 'createTime',
    label: '创建时间',
    minWidth: 180,
    align: 'left',
    showOverflowTooltip: true,
    className: 'create-time-column',
    slot: 'createTime'
  },
  { label: '操作', width: 260, fixed: 'right', className: 'action-column', slot: 'actions' }
]);

/**
 * 查询角色列表
 */
const getList = () => {
  loading.value = true;
  const params = { ...queryParams.value } as RoleQueryEx;
  delete params.createTime;
  listRole(proxy?.addDateRange(params, queryParams.value.createTime as any)).then((res) => {
    roleList.value = res.rows as unknown as Record<string, unknown>[];
    total.value = res.total;
    loading.value = false;
  });
};

/**
 * 搜索按钮操作
 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

/** 重置 */
const resetQuery = () => {
  Object.assign(queryParams.value, initQuery());
  handleQuery();
};
/**删除按钮操作 */
const handleDelete = async (row?: RoleVO) => {
  const roleids = row?.roleId || ids.value;
  await proxy?.$modal.confirm('是否确认删除角色编号为' + roleids + '数据项目');
  await delRole(roleids);
  getList();
  proxy?.$modal.msgSuccess('删除成功');
};

/** 导出按钮操作 */
const handleExport = () => {
  const params = { ...queryParams.value } as RoleQueryEx;
  delete params.createTime;
  proxy?.download('system/role/export', params, `role_${new Date().getTime()}.xlsx`);
};
/** 多选框选中数据 */
const handleSelectionChange = (selection: any[]) => {
  ids.value = selection.map((item: RoleVO) => item.roleId);
  single.value = selection.length != 1;
  multiple.value = !selection.length;
};

/** 身份角色由认证开通，管理员不能在此分配用户 */
const IDENTITY_ROLE_KEYS = ['BuyerUser', 'MerchantUser', 'Macilitator'];

/** 买方、卖方、服务商不展示「分配用户」 */
const canAssignRoleUser = (row: RoleVO) => !IDENTITY_ROLE_KEYS.includes(row.roleKey);

/** 分配用户 */
const handleAuthUser = (row: RoleVO) => {
  router.push('/system/role-auth/user/' + row.roleId);
};

/** 查询菜单树结构 */
const getMenuTreeselect = async () => {
  const res = await menuTreeselect();
  menuOptions.value = res.data;
};
/** 所有部门节点数据 */
const getDeptAllCheckedKeys = (): any => {
  // 目前被选中的部门节点
  const checkedKeys = deptRef.value?.getCheckedKeys();
  // 半选中的部门节点
  const halfCheckedKeys = deptRef.value?.getHalfCheckedKeys();
  if (halfCheckedKeys) {
    checkedKeys?.unshift(...halfCheckedKeys);
  }
  return checkedKeys;
};
/** 重置新增的表单以及其他数据  */
const reset = () => {
  menuRef.value?.setCheckedKeys([]);
  menuExpand.value = false;
  menuNodeAll.value = false;
  deptExpand.value = true;
  deptNodeAll.value = false;
  form.value = { ...initForm };
  roleFormRef.value?.resetFields();
};

/** 添加角色 */
const handleAdd = () => {
  reset();
  getMenuTreeselect();
  dialog.visible = true;
  dialog.title = '添加角色';
};
/** 修改角色 */
const handleUpdate = async (row?: RoleVO) => {
  reset();
  const roleId = row?.roleId || ids.value[0];
  const { data } = await getRole(roleId);
  Object.assign(form.value, data);
  form.value.roleSort = Number(form.value.roleSort);
  const res = await getRoleMenuTreeselect(roleId);
  dialog.title = '修改角色';
  dialog.visible = true;
  res.checkedKeys.forEach((v) => {
    nextTick(() => {
      menuRef.value?.setChecked(v, true, false);
    });
  });
};
/** 根据角色ID查询菜单树结构 */
const getRoleMenuTreeselect = (roleId: string | number) => {
  return roleMenuTreeselect(roleId).then((res): RoleMenuTree => {
    menuOptions.value = res.data.menus;
    return res.data;
  });
};
/** 根据角色ID查询部门树结构 */
const getRoleDeptTreeSelect = async (roleId: string | number) => {
  const res = await deptTreeSelect(roleId);
  deptOptions.value = res.data.depts;
  return res.data;
};
/** 树权限（展开/折叠）*/
const handleCheckedTreeExpand = (value: any, type: string) => {
  if (type == 'menu') {
    const treeList = menuOptions.value;
    for (let i = 0; i < treeList.length; i++) {
      if (menuRef.value) {
        menuRef.value.store.nodesMap[treeList[i].id].expanded = value;
      }
    }
  } else if (type == 'dept') {
    const treeList = deptOptions.value;
    for (let i = 0; i < treeList.length; i++) {
      if (deptRef.value) {
        deptRef.value.store.nodesMap[treeList[i].id].expanded = value;
      }
    }
  }
};
/** 树权限（全选/全不选） */
const handleCheckedTreeNodeAll = (value: any, type: string) => {
  if (type == 'menu') {
    menuRef.value?.setCheckedNodes(value ? (menuOptions.value as any) : []);
  } else if (type == 'dept') {
    deptRef.value?.setCheckedNodes(value ? (deptOptions.value as any) : []);
  }
};
/** 树权限（父子联动） */
const handleCheckedTreeConnect = (value: any, type: string) => {
  if (type == 'menu') {
    form.value.menuCheckStrictly = value;
  } else if (type == 'dept') {
    form.value.deptCheckStrictly = value;
  }
};
/** 所有菜单节点数据 */
const getMenuAllCheckedKeys = (): any => {
  // 目前被选中的菜单节点
  const checkedKeys = menuRef.value?.getCheckedKeys();
  // 半选中的菜单节点
  const halfCheckedKeys = menuRef.value?.getHalfCheckedKeys();
  if (halfCheckedKeys) {
    checkedKeys?.unshift(...halfCheckedKeys);
  }
  return checkedKeys;
};
/** 提交按钮 */
const submitForm = () => {
  roleFormRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      form.value.menuIds = getMenuAllCheckedKeys();
      form.value.roleId ? await updateRole(form.value) : await addRole(form.value);
      proxy?.$modal.msgSuccess('操作成功');
      dialog.visible = false;
      getList();
    }
  });
};
/** 取消按钮 */
const cancel = () => {
  reset();
  dialog.visible = false;
};
/** 选择角色权限范围触发 */
const dataScopeSelectChange = (value: string) => {
  if (value !== '2') {
    deptRef.value?.setCheckedKeys([]);
  }
};
/** 分配数据权限操作 */
const handleDataScope = async (row: RoleVO) => {
  const response = await getRole(row.roleId);
  Object.assign(form.value, response.data);
  const res = await getRoleDeptTreeSelect(row.roleId);
  openDataScope.value = true;
  dialog.title = '分配数据权限';
  await nextTick(() => {
    deptRef.value?.setCheckedKeys(res.checkedKeys);
  });
};
/** 提交按钮（数据权限） */
const submitDataScope = async () => {
  if (form.value.roleId) {
    form.value.deptIds = getDeptAllCheckedKeys();
    await dataScope(form.value);
    proxy?.$modal.msgSuccess('修改成功');
    openDataScope.value = false;
    getList();
  }
};
/** 取消按钮（数据权限）*/
const cancelDataScope = () => {
  dataScopeRef.value?.resetFields();
  form.value = { ...initForm };
  openDataScope.value = false;
};

onMounted(() => {
  getList();
});
</script>

<style scoped lang="scss">
.menu-perm-tree {
  :deep(.el-tree-node__content) {
    height: auto;
    min-height: 26px;
    padding-right: 8px;
  }
}

.menu-tree-node {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  overflow: hidden;
  padding-right: 4px;
}

.menu-tree-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-tree-desc {
  flex-shrink: 0;
  max-width: 55%;
  overflow: hidden;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:deep(.create-time-column .cell) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:deep(.action-column .cell) {
  white-space: nowrap;
}

.action-btns {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

:deep(.table-top-bar--inside) {
  margin: 0 0 16px 0px;
}

/* SVG 图标按钮：图标与文字垂直居中，基线修复 */
.icon-btn {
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
