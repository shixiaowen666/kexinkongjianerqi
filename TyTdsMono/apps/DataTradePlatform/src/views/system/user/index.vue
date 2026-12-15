<!--
  标题：         用户管理
  功能：         查询并展示用户列表
  说明：         包含多条件筛选、列表分页、新增、详情
  当前版本：     1.4
  创建信息：     Created by 李刘超 on 2026-08-20
  修改记录：
  修改人：        李刘超
    - 2026-08-21：优化页面显示样式
  - 2026-08-31：样式对齐基础支撑平台系统管理（list-page + PageQueryForm）
  修改人：        郭旭东
    - 2026-09-03：重置密码 MessageBox 本页覆盖固定高度，避免底部按钮被裁切
    - 2026-09-14：PageDataTable 补充 row-key=userId，修复勾选一行变全选
    - 2026-09-15：重置时清空用户昵称等查询区字段（此前 resetQuery 未置空 nickName）
    - 2026-09-23：表头用户名称改为账号，用户昵称改为用户名称
    - 2026-10-16：去掉「更多」下拉，下载模板、导入数据、导出数据改为平铺按钮
    - 2026-10-16：部门侧栏行高、字号、卡片样式对齐行业分类侧栏
    - 2026-10-22：用户名称后新增角色列 - yaolei
    - 2026-10-22：新增编辑弹窗取消在左（蓝框），确定在右（实心） - yyl
    - 2026-10-23：隐藏删除按钮
  修改人：        沈鑫
    - 2026-11-09：分页器统一固定底部：核实 PageDataTable 父容器 list-page__main 为纵向 flex（组件 flex:1 生效），分页器固定卡片底部，无需结构改动
-->
<template>
  <div class="list-page user-list-page">
    <div class="list-page--split">
      <!-- 部门树 -->
      <el-card class="user-dept-panel" shadow="never">
        <el-input v-model="deptName" placeholder="请输入部门名称" prefix-icon="Search" clearable />
        <el-tree
          ref="deptTreeRef"
          class="mt-2"
          node-key="id"
          :data="deptOptions"
          :props="{ label: 'label', children: 'children' }"
          :expand-on-click-node="false"
          :filter-node-method="filterNode"
          highlight-current
          default-expand-all
          @node-click="handleNodeClick"
        />
      </el-card>

      <!-- 主区 -->
      <div class="list-page__main">
        <PageQueryForm
          v-show="showSearch"
          :model="queryParams"
          :fields="queryFields"
          :loading="loading"
          label-width="140px"
          actions-inline
          reset-button-type="primary"
          input-background="#f7f8fa"
          :reset-fields-on-reset="false"
          @search="handleQuery"
          @reset="resetQuery"
        />

        <PageDataTable
          :data="userList"
          :columns="tableColumns"
          :total="total"
          row-key="userId"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          @pagination="getList"
          @selection-change="handleSelectionChange"
        >
          <template #toolbar>
            <el-row :gutter="10">
              <el-col :span="1.5">
                <el-button v-has-permi="['system:user:add']" type="primary" class="export-btn" @click="handleAdd()">
                  <svg class="svg-icon" aria-hidden="true">
                    <use xlink:href="#icon-adda"></use>
                  </svg>
                  新增
                </el-button>
              </el-col>
              <!-- <el-col :span="1.5">
                <el-button
                  v-has-permi="['system:user:edit']"
                  class="export-btn"
                  type="primary"
                  plain
                  :disabled="single"
                  icon="Edit"
                  @click="handleUpdate()"
                >
                  修改
                </el-button>
              </el-col>
              <el-col :span="1.5">
                <el-button
                  v-has-permi="['system:user:remove']"
                  class="export-btn"
                  type="primary"
                  plain
                  :disabled="multiple"
                  icon="Delete"
                  @click="handleDelete()"
                >
                  删除
                </el-button>
              </el-col> -->
              <el-col :span="1.5">
                <el-button type="primary" class="export-btn" @click="importTemplate">
                  <svg class="svg-icon" aria-hidden="true">
                    <use xlink:href="#icon-download"></use>
                  </svg>
                  下载模板
                </el-button>
              </el-col>
              <el-col :span="1.5">
                <el-button v-has-permi="['system:user:import']" type="primary" class="export-btn" @click="handleImport">
                  <svg class="svg-icon" aria-hidden="true">
                    <use xlink:href="#icon-importation"></use>
                  </svg>
                  导入数据
                </el-button>
              </el-col>
              <el-col :span="1.5">
                <el-button v-has-permi="['system:user:export']" type="primary" class="export-btn" @click="handleExport">
                  <svg class="svg-icon" aria-hidden="true">
                    <use xlink:href="#icon-export"></use>
                  </svg>
                  导出数据
                </el-button>
              </el-col>
              <!-- <right-toolbar v-model:show-search="showSearch" @query-table="getList"></right-toolbar> -->
            </el-row>
          </template>

          <template #status="{ row }">
            <dict-tag :options="sys_normal_disable" :value="row.status" />
          </template>

          <template #createTime="{ row }">
            <span>{{ row.createTime || '无' }}</span>
          </template>

          <template #actions="{ row }">
            <div>
              <el-button v-if="row.userId !== 1" v-hasPermi="['system:user:edit']" type="primary" link @click="handleUpdate(row)">修改</el-button>
              <el-button v-if="row.userId !== 1" v-hasPermi="['system:user:resetPwd']" type="primary" link @click="handleResetPwd(row)">
                重置密码
              </el-button>
              <el-button v-if="row.userId !== 1" v-hasPermi="['system:user:edit']" type="primary" link @click="handleAuthRole(row)"
                >分配角色</el-button
              >
              <el-button v-if="row.userId !== 1 && row.status === '0'" type="primary" link @click="handleStatusChange(row, '1')">禁用</el-button>
              <el-button v-if="row.userId !== 1 && row.status === '1'" type="primary" link @click="handleStatusChange(row, '0')">启用</el-button>
            </div>
          </template>
        </PageDataTable>
      </div>
    </div>

    <!-- 添加或修改用户配置对话框 -->
    <el-dialog
      class="system-mgmt-dialog"
      ref="formDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      width="600px"
      append-to-body
      @close="closeDialog"
    >
      <el-form ref="userFormRef" :model="form" :rules="rules" label-width="80px">
        <el-row>
          <el-col :span="12">
            <el-form-item v-if="form.userId == undefined" label="账号" prop="userName">
              <el-input v-model="form.userName" placeholder="请输入账号" maxlength="30" />
            </el-form-item>
            <el-form-item v-else label="用户名称" prop="nickName">
              <el-input v-model="form.nickName" placeholder="请输入用户名称" maxlength="30" />
            </el-form-item>
          </el-col>
          <el-col :span="12" v-if="form.userId == null || form.userId != useUserStore().userId">
            <el-form-item label="归属部门" prop="deptId">
              <el-tree-select
                v-model="form.deptId"
                :data="enabledDeptOptions"
                :props="{ value: 'id', label: 'label', children: 'children' } as any"
                value-key="id"
                placeholder="请选择归属部门"
                check-strictly
                @change="handleDeptChange"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="手机号码" prop="phonenumber">
              <el-input v-model="form.phonenumber" placeholder="请输入手机号码" maxlength="11" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="form.email" placeholder="请输入邮箱" maxlength="50" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item v-if="form.userId == undefined" label="用户名称" prop="nickName">
              <el-input v-model="form.nickName" placeholder="请输入用户名称" maxlength="30" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item v-if="form.userId == undefined" label="用户密码" prop="password">
              <el-input v-model="form.password" placeholder="请输入用户密码" type="password" maxlength="20" show-password />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="用户性别">
              <el-select v-model="form.sex" placeholder="请选择用户性别">
                <el-option v-for="dict in sys_user_sex" :key="dict.value" :label="dict.label" :value="dict.value"></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态">
              <el-radio-group v-model="form.status">
                <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12" v-if="form.userId == null || form.userId != useUserStore().userId">
            <el-form-item label="岗位">
              <el-select v-model="form.postIds" multiple placeholder="请选择岗位">
                <el-option
                  v-for="item in postOptions"
                  :key="item.postId"
                  :label="item.postName"
                  :value="item.postId"
                  :disabled="item.status == '1'"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12" v-if="form.userId == null || form.userId != useUserStore().userId">
            <el-form-item label="角色" prop="roleIds">
              <el-select v-model="form.roleIds" filterable multiple placeholder="请选择角色">
                <el-option
                  v-for="item in roleOptions"
                  :key="item.roleId"
                  :label="item.roleName"
                  :value="item.roleId"
                  :disabled="item.status == '1'"
                ></el-option>
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="备注">
              <el-input v-model="form.remark" type="textarea" placeholder="请输入内容"></el-input>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="cancel()">取消</el-button>
          <el-button type="primary" @click="submitForm">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 用户导入对话框 -->
    <el-dialog class="system-mgmt-dialog" v-model="upload.open" :title="upload.title" width="400px" append-to-body>
      <el-upload
        ref="uploadRef"
        :limit="1"
        accept=".xlsx, .xls"
        :headers="upload.headers"
        :action="upload.url + '?updateSupport=' + upload.updateSupport"
        :disabled="upload.isUploading"
        :on-progress="handleFileUploadProgress"
        :on-success="handleFileSuccess"
        :auto-upload="false"
        drag
      >
        <el-icon class="el-icon--upload">
          <i-ep-upload-filled />
        </el-icon>
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        <template #tip>
          <div class="text-center el-upload__tip">
            <div class="el-upload__tip"><el-checkbox v-model="upload.updateSupport" />是否更新已经存在的用户数据</div>
            <span>仅允许导入xls、xlsx格式文件。</span>
            <el-link type="primary" :underline="false" style="font-size: 12px; vertical-align: baseline" @click="importTemplate">下载模板</el-link>
          </div>
        </template>
      </el-upload>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="upload.open = false">取消</el-button>
          <el-button type="primary" @click="submitFileForm">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="User" lang="ts">
import api from '@/api/system/user';
import { UserForm, UserQuery, UserVO } from '@/api/system/user/types';
import { DeptTreeVO, DeptVO } from '@/api/system/dept/types';
import { RoleVO } from '@/api/system/role/types';
import { PostVO } from '@/api/system/post/types';
import { globalHeaders } from '@/utils/request';
import { to } from 'await-to-js';
import { optionselect } from '@/api/system/post';
import { useUserStore } from '@/store/modules/user';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { PageQueryForm } from '@trustspace/components';
import { type PageQueryFieldConfig } from '@trustspace/components';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_normal_disable, sys_user_sex } = toRefs<any>(proxy?.useDict('sys_normal_disable', 'sys_user_sex'));
const userList = ref<Record<string, unknown>[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<number | string>>([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);
const dateRange = ref<[DateModelType, DateModelType]>(['', '']);
const deptName = ref('');
const deptOptions = ref<DeptTreeVO[]>([]);
const enabledDeptOptions = ref<DeptTreeVO[]>([]);
const initPassword = ref<string>('');
const postOptions = ref<PostVO[]>([]);
const roleOptions = ref<RoleVO[]>([]);
/*** 用户导入参数 */
const upload = reactive<ImportOption>({
  // 是否显示弹出层（用户导入）
  open: false,
  // 弹出层标题（用户导入）
  title: '',
  // 是否禁用上传
  isUploading: false,
  // 是否更新已经存在的用户数据
  updateSupport: 0,
  // 设置上传的请求头部
  headers: globalHeaders(),
  // 上传的地址
  url: import.meta.env.VITE_APP_BASE_API + '/system/user/importData'
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'userName', label: '用户名称', type: 'input', placeholder: '请输入用户名称' },
  { prop: 'nickName', label: '用户昵称', type: 'input', placeholder: '请输入用户昵称' },
  { prop: 'phonenumber', label: '手机号码', type: 'input', placeholder: '请输入手机号码' },
  { prop: 'status', label: '状态', type: 'select', placeholder: '请选择用户状态', options: sys_normal_disable.value },
  {
    prop: 'dateRange',
    label: '创建时间',
    type: 'daterange',
    placeholder: '请选择用户状态',
    dateType: 'daterange',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    format: 'YYYY-MM-DD HH:mm:ss'
  }
]);

const deptTreeRef = ref<ElTreeInstance>();
const userFormRef = ref<ElFormInstance>();
const uploadRef = ref<ElUploadInstance>();
const formDialogRef = ref<ElDialogInstance>();

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

const initFormData: UserForm = {
  userId: undefined,
  deptId: undefined,
  userName: '',
  nickName: undefined,
  password: '',
  phonenumber: undefined,
  email: undefined,
  sex: undefined,
  status: '0',
  remark: '',
  postIds: [],
  roleIds: []
};

const initData: PageData<UserForm, UserQuery> = {
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    userName: '',
    nickName: '',
    phonenumber: '',
    status: '',
    deptId: '',
    roleId: '',
    dateRange: undefined
  },
  rules: {
    userName: [
      { required: true, message: '账号不能为空', trigger: 'blur' },
      {
        min: 2,
        max: 20,
        message: '账号长度必须介于 2 和 20 之间',
        trigger: 'blur'
      }
    ],
    nickName: [{ required: true, message: '用户名称不能为空', trigger: 'blur' }],
    password: [
      { required: true, message: '用户密码不能为空', trigger: 'blur' },
      {
        min: 5,
        max: 20,
        message: '用户密码长度必须介于 5 和 20 之间',
        trigger: 'blur'
      },
      { pattern: /^[^<>"'|\\]+$/, message: '不能包含非法字符：< > " \' \\ |', trigger: 'blur' }
    ],
    email: [
      {
        type: 'email',
        message: '请输入正确的邮箱地址',
        trigger: ['blur', 'change']
      }
    ],
    phonenumber: [
      {
        pattern: /^1[3456789][0-9]\d{8}$/,
        message: '请输入正确的手机号码',
        trigger: 'blur'
      }
    ],
    roleIds: [{ required: true, message: '用户角色不能为空', trigger: 'blur' }]
  }
};
const data = reactive<PageData<UserForm, UserQuery>>(initData);

const { queryParams, form, rules } = toRefs<PageData<UserForm, UserQuery>>(data);

/** 单元格空值占位：无值时统一显示「无」 */
const emptyPlaceholder = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** 角色列：roles[].roleName 逗号拼接 */
const formatRoleNames = (value: unknown) => {
  if (!Array.isArray(value) || value.length === 0) return '无';
  const names = value.map((item) => (item as { roleName?: string })?.roleName).filter((name): name is string => !!name);
  return names.length ? names.join(',') : '无';
};

/** 表格列配置 */
const tableColumns = computed<PageTableColumn[]>(() => [
  { type: 'selection', label: '', width: 50, align: 'left', fixed: 'left' },
  { prop: 'userName', label: '账号', minWidth: 100, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'nickName', label: '用户名称', minWidth: 100, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'roles', label: '角色', minWidth: 160, align: 'left', showOverflowTooltip: true, formatter: formatRoleNames },
  { prop: 'deptName', label: '部门', minWidth: 100, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'phonenumber', label: '手机号码', minWidth: 120, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'status', label: '状态', minWidth: 90, align: 'left', slot: 'status' },
  { prop: 'createTime', label: '创建时间', minWidth: 180, align: 'left', slot: 'createTime' },
  { label: '操作', width: 300, fixed: 'right', className: 'action-column', slot: 'actions' }
]);

/** 通过条件过滤节点  */
const filterNode = (value: string, data: any) => {
  if (!value) return true;
  return data.label.indexOf(value) !== -1;
};
/** 根据名称筛选部门树 */
watchEffect(
  () => {
    deptTreeRef.value?.filter(deptName.value);
  },
  {
    flush: 'post' // watchEffect会在DOM挂载或者更新之前就会触发，此属性控制在DOM元素更新后运行
  }
);

/** 查询用户列表 */
const getList = async () => {
  loading.value = true;
  const dateRange = queryParams.value.dateRange;
  delete queryParams.value.dateRange;
  const temp = {
    ...queryParams.value
  };
  delete temp.dateRange;
  const res = await api.listUser(proxy?.addDateRange(temp, dateRange));
  loading.value = false;
  userList.value = res.rows as unknown as Record<string, unknown>[];
  total.value = res.total;
};

/** 查询部门下拉树结构 */
const getDeptTree = async () => {
  const res = await api.deptTreeSelect();
  deptOptions.value = res.data;
  enabledDeptOptions.value = filterDisabledDept(res.data);
};

/** 过滤禁用的部门 */
const filterDisabledDept = (deptList: DeptTreeVO[]) => {
  return deptList.filter((dept) => {
    if (dept.disabled) {
      return false;
    }
    if (dept.children && dept.children.length) {
      dept.children = filterDisabledDept(dept.children);
    }
    return true;
  });
};

/** 节点单击事件 */
const handleNodeClick = (data: DeptVO) => {
  queryParams.value.deptId = data.id;
  handleQuery();
};

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
/** 重置按钮操作 */
const resetQuery = () => {
  Object.assign(queryParams.value, {
    pageNum: 1,
    pageSize: 10,
    userName: '',
    nickName: '',
    phonenumber: '',
    status: '',
    deptId: '',
    roleId: '',
    dateRange: undefined
  });
  deptTreeRef.value?.setCurrentKey(undefined);
  handleQuery();
};

/** 删除按钮操作 */
const handleDelete = async (row?: UserVO) => {
  const userIds = row?.userId || ids.value;
  const [err] = await to(proxy?.$modal.confirm('是否确认删除用户编号为"' + userIds + '"的数据项？') as any);
  if (!err) {
    await api.delUser(userIds);
    await getList();
    proxy?.$modal.msgSuccess('删除成功');
  }
};

/** 用户状态修改  */
const handleStatusChange = async (row: UserVO, status: string) => {
  const text = status === '0' ? '启用' : '停用';
  try {
    await proxy?.$modal.confirm('确认要"' + text + '""' + row.userName + '"用户吗?');
    await api.changeUserStatus(row.userId, status);
    proxy?.$modal.msgSuccess(text + '成功');
    getList();
  } catch {}
};
/** 跳转角色分配 */
const handleAuthRole = (row: UserVO) => {
  const userId = row.userId;
  router.push('/system/user-auth/role/' + userId);
};

/** 重置密码按钮操作 */
const handleResetPwd = async (row: UserVO) => {
  const [err, res] = await to(
    ElMessageBox.prompt(`请输入“${row.userName}”的新密码`, '重置密码', {
      customClass: 'reset-password-message-box',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      closeOnClickModal: false,
      // inputType: 'password',
      inputPlaceholder: '请输入5-20位新密码',
      inputPattern: /^.{5,20}$/,
      inputErrorMessage: '用户密码长度必须介于 5 和 20 之间',
      inputValidator: (value) => {
        if (/<|>|"|'|\||\\/.test(value)) {
          return '不能包含非法字符：< > " \' \\ |';
        }
      }
    })
  );
  if (!err && res) {
    await api.resetUserPwd(row.userId, res.value);
    proxy?.$modal.msgSuccess('修改成功，新密码是：' + res.value);
  }
};

/** 选择条数  */
const handleSelectionChange = (selection: any[]) => {
  ids.value = selection.map((item: UserVO) => item.userId);
  single.value = selection.length != 1;
  multiple.value = !selection.length;
};

/** 导入按钮操作 */
const handleImport = () => {
  upload.title = '用户导入';
  upload.open = true;
};
/** 导出按钮操作 */
const handleExport = () => {
  proxy?.download(
    'system/user/export',
    {
      ...queryParams.value
    },
    `user_${new Date().getTime()}.xlsx`
  );
};
/** 下载模板操作 */
const importTemplate = () => {
  proxy?.download('system/user/importTemplate', {}, `user_template_${new Date().getTime()}.xlsx`);
};

/**文件上传中处理 */
const handleFileUploadProgress = () => {
  upload.isUploading = true;
};
/** 文件上传成功处理 */
const handleFileSuccess = (response: any, file: UploadFile) => {
  upload.open = false;
  upload.isUploading = false;
  uploadRef.value?.handleRemove(file);
  ElMessageBox.alert("<div style='overflow: auto;overflow-x: hidden;max-height: 70vh;padding: 10px 20px 0;'>" + response.msg + '</div>', '导入结果', {
    dangerouslyUseHTMLString: true
  });
  getList();
};

/** 提交上传文件 */
function submitFileForm() {
  uploadRef.value?.submit();
}

/** 重置操作表单 */
const reset = () => {
  form.value = { ...initFormData };
  userFormRef.value?.resetFields();
};
/** 取消按钮 */
const cancel = () => {
  dialog.visible = false;
  reset();
};

/** 新增按钮操作 */
const handleAdd = async () => {
  reset();
  const { data } = await api.getUser();
  dialog.visible = true;
  dialog.title = '新增用户';
  postOptions.value = data.posts;
  roleOptions.value = data.roles;
  form.value.password = initPassword.value.toString();
};

/** 修改按钮操作 */
const handleUpdate = async (row?: UserForm) => {
  reset();
  const userId = row?.userId || ids.value[0];
  const { data } = await api.getUser(userId);
  dialog.visible = true;
  dialog.title = '修改用户';
  Object.assign(form.value, data.user);
  postOptions.value = data.posts || [];
  roleOptions.value = data.roles || [];
  form.value.postIds = data.postIds || [];
  form.value.roleIds = data.roleIds || [];
  form.value.password = '';
};

/** 提交按钮 */
const submitForm = () => {
  userFormRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      if (form.value.userId) {
        // 自己编辑自己的情况下 不允许编辑角色部门岗位
        if (form.value.userId == useUserStore().userId) {
          form.value.roleIds = null;
          form.value.deptId = null;
          form.value.postIds = null;
        }
        await api.updateUser(form.value);
      } else {
        await api.addUser(form.value);
      }
      proxy?.$modal.msgSuccess('操作成功');
      dialog.visible = false;
      await getList();
    }
  });
};

/**
 * 关闭用户弹窗
 */
const closeDialog = () => {
  dialog.visible = false;
  resetForm();
};

/**
 * 重置表单
 */
const resetForm = () => {
  userFormRef.value?.resetFields();
  userFormRef.value?.clearValidate();

  form.value.id = undefined;
  form.value.status = '1';
};
onMounted(() => {
  getDeptTree(); // 初始化部门数据
  getList(); // 初始化列表数据
  proxy?.getConfigKey('sys.user.initPassword').then((response) => {
    initPassword.value = response.data;
  });
});

async function handleDeptChange(value: number | string) {
  const response = await optionselect(value);
  postOptions.value = response.data;
  form.value.postIds = [];
}
</script>

<style lang="scss" scoped>
.user-list-page {
  padding: 16px;
}

.user-dept-panel {
  width: 240px;
  height: 100%;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;

  :deep(.el-card__body) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding: 16px;

    .el-input {
      flex-shrink: 0;
      width: auto;
    }

    .el-tree {
      flex: 1;
      min-height: 0;
      overflow: auto;
      margin-top: 10px;
      padding: 4px 0 8px;
      background: transparent;
      color: #4b5563;
      font-size: 14px;
      --el-tree-node-content-height: 40px;
    }

    .el-tree-node__content {
      height: 40px;
    }

    .el-tree-node__label {
      font-size: 14px;
      line-height: 24px;
      color: #4b5563;
    }

    .el-tree-node__expand-icon {
      color: #a0a0a0;
      font-size: 12px;
    }

    .el-tree--highlight-current .el-tree-node.is-current > .el-tree-node__content {
      background: #f5f7fa;
    }
  }
}

:deep(.action-column .cell) {
  white-space: normal;
}

/* 本页局部布局：不改公共全局样式，仅本页生效 */
.user-list-page {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 16px;
  overflow: hidden;
}

.list-page--split {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: row;
  gap: 16px;
  overflow: hidden;
}

.list-page__main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

:deep(.query-card.el-card),
:deep(.table-card.el-card) {
  border: 0 !important;
  border-radius: 8px !important;
  box-shadow: none !important;
}

:deep(.user-dept-panel.el-card) {
  border: 0 !important;
  border-radius: 2px !important;
  box-shadow: 0 8px 22px rgba(20, 46, 92, 0.04) !important;
}

:deep(.page-data-table) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 下载模板/导入数据/导出数据按钮：对齐身份审核页导出按钮样式 */
.export-btn {
  /* 关键弹性布局，一键垂直居中 */
  display: inline-flex;
  align-items: center;
  gap: 8px; /* 图标和文字横向间距，6~10px可调 */
  background: #1677ff;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 10px 28px;
  font-size: 16px;
}

/* 修复SVG图标基线偏移 */
.export-btn svg {
  display: block; /* 消除svg行内空白基线偏移 */
  width: 16px;
  height: 16px;
  margin-right: 4px;
}
</style>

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
  max-height: calc(90vh - 120px);
  overflow-y: auto;
  overflow-x: hidden;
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

/* 双列 el-col 内表单项常为 last-child，需覆盖全局 dialog 内 last-child 清零；单包 el-row 时不可再对整行清零 */
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-form-item {
  margin-bottom: 20px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-form-item:last-child {
  margin-bottom: 20px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-row {
  margin-left: -10px !important;
  margin-right: -10px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-col {
  padding-left: 10px !important;
  padding-right: 10px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-form-item__label {
  color: #606266;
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

/* 重置密码 prompt：全局 message-box 固定 196px 会裁切输入框+按钮，本页 customClass 单独放开高度 */
.el-message-box.reset-password-message-box {
  height: auto;
  min-height: 160px;
  overflow: visible;

  .el-message-box__content {
    height: auto;
    max-height: none;
    overflow: visible;

    .el-message-box__message {
      height: auto;
      min-height: 22px;
    }
  }

  .el-message-box__input {
    padding-top: 12px;
  }

  .el-message-box__btns {
    padding-top: 16px;
  }
}
</style>
