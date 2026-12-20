<!--
  标题：         index.vue
  功能：         客户端管理列表页
  说明：         包含客户端查询、新增/修改、状态切换与分页列表
  当前版本：     1.3
  创建信息：     历史文件，创建信息不详
  修改记录：
  修改人：       沈鑫
    -  2026-11-09：分页器统一固定底部：根容器套用 fixed-pagination-page、表格卡片套用 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
  -  2026-11-21：弹窗按钮顺序调整为取消在前、确定在后，去除按钮文字中间空格
  修改人：        yaolei
    - 2026-12-17：写操作仅 superadmin 可见，其余角色仅查询
    - 2026-12-17：查询区改用 PageQueryForm，列表改用 PageDataTable；去掉 right-toolbar
-->
<template>
  <div class="list-page no-form-label-tooltip">
    <PageQueryForm
      v-show="showSearch"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="100px"
      actions-inline
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <PageDataTable
      :data="clientList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="id"
      toolbar-inside
      table-class="client-data-table"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
      @selection-change="handleSelectionChange"
    >
      <template v-if="isSuperAdmin" #toolbar>
        <el-row :gutter="10" class="mb8">
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:client:add']" type="primary" icon="Plus" @click="handleAdd">新增</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:client:edit']" type="primary" icon="Edit" :disabled="single" @click="handleUpdate()">修改</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:client:export']" class="export-btn" type="primary" @click="handleExport">
              <svg class="svg-icon" aria-hidden="true">
                <use xlink:href="#icon-downloadBtn"></use>
              </svg>
              导出
            </el-button>
          </el-col>
        </el-row>
      </template>

      <template #grantTypeList="{ row }">
        <dict-tag :options="sys_grant_type" :value="row.grantTypeList" />
      </template>
      <template #deviceType="{ row }">
        <dict-tag :options="sys_device_type" :value="row.deviceType" />
      </template>
      <template #status="{ row }">
        <el-switch
          v-if="isSuperAdmin"
          v-model="row.status"
          active-value="0"
          inactive-value="1"
          :before-change="() => beforeClientStatusChange(row as ClientVO)"
        />
        <dict-tag v-else :options="sys_normal_disable" :value="row.status" />
      </template>
      <template v-if="isSuperAdmin" #actions="{ row }">
        <el-button v-hasPermi="['system:client:edit']" link type="primary" @click="handleUpdate(row as ClientVO)">编辑</el-button>
      </template>
    </PageDataTable>
    <!-- 添加或修改客户端管理对话框 -->
    <el-dialog class="system-mgmt-dialog" v-model="dialog.visible" :title="dialog.title" width="500px" append-to-body>
      <el-form ref="clientFormRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="客户端key" prop="clientKey">
          <el-input v-model="form.clientKey" :disabled="form.id != null" placeholder="请输入客户端key" />
        </el-form-item>
        <el-form-item v-if="form.id == null" label="客户端秘钥" prop="clientSecret">
          <el-input v-model="form.clientSecret" placeholder="请输入客户端秘钥" />
        </el-form-item>
        <el-form-item label="授权类型" prop="grantTypeList">
          <el-select v-model="form.grantTypeList" multiple placeholder="请输入授权类型">
            <el-option v-for="dict in sys_grant_type" :key="dict.value" :label="dict.label" :value="dict.value"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="设备类型" prop="deviceType">
          <el-select v-model="form.deviceType" placeholder="请输入设备类型">
            <el-option v-for="dict in sys_device_type" :key="dict.value" :label="dict.label" :value="dict.value"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item prop="activeTimeout" label-width="auto">
          <template #label>
            <span>
              <el-tooltip content="指定时间无操作则过期（单位：秒），默认30分钟（1800秒）" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              Token活跃超时时间
            </span>
          </template>
          <el-input v-model="form.activeTimeout" placeholder="请输入Token活跃超时时间" />
        </el-form-item>
        <el-form-item prop="timeout" label-width="auto">
          <template #label>
            <span>
              <el-tooltip content="指定时间必定过期（单位：秒），默认七天（604800秒）" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              Token固定超时时间
            </span>
          </template>
          <el-input v-model="form.timeout" placeholder="请输入Token固定超时时间" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">
              {{ dict.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="cancel">取消</el-button>
          <el-button :loading="buttonLoading" type="primary" @click="submitForm">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="Client" lang="ts">
import { listClient, getClient, delClient, addClient, updateClient, changeStatus } from '@/api/system/client';
import { ClientVO, ClientQuery, ClientForm } from '@/api/system/client/types';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { PageQueryForm } from '@trustspace/components';
import { type PageQueryFieldConfig } from '@trustspace/components';
import { checkRole } from '@/utils/permission';
import { useUserStore } from '@/store/modules/user';

const userStore = useUserStore();
const isSuperAdmin = computed(() => {
  void userStore.roles;
  return checkRole(['superadmin']);
});

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_normal_disable } = toRefs<any>(proxy?.useDict('sys_normal_disable'));
const { sys_grant_type } = toRefs<any>(proxy?.useDict('sys_grant_type'));
const { sys_device_type } = toRefs<any>(proxy?.useDict('sys_device_type'));

const clientList = ref<Record<string, unknown>[]>([]);
const buttonLoading = ref(false);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);

const clientFormRef = ref<ElFormInstance>();

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

const initFormData: ClientForm = {
  id: undefined,
  clientId: undefined,
  clientKey: undefined,
  clientSecret: undefined,
  grantTypeList: undefined,
  deviceType: undefined,
  activeTimeout: undefined,
  timeout: undefined,
  status: undefined
};
const data = reactive<PageData<ClientForm, ClientQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    clientId: undefined,
    clientKey: undefined,
    clientSecret: undefined,
    grantType: undefined,
    deviceType: undefined,
    activeTimeout: undefined,
    timeout: undefined,
    status: undefined
  },
  rules: {
    id: [{ required: true, message: 'id不能为空', trigger: 'blur' }],
    clientId: [{ required: true, message: '客户端id不能为空', trigger: 'blur' }],
    clientKey: [{ required: true, message: '客户端key不能为空', trigger: 'blur' }],
    clientSecret: [{ required: true, message: '客户端秘钥不能为空', trigger: 'blur' }],
    grantTypeList: [{ required: true, message: '授权类型不能为空', trigger: 'change' }],
    deviceType: [{ required: true, message: '设备类型不能为空', trigger: 'change' }]
  }
});

const { queryParams, form, rules } = toRefs(data);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'clientKey', label: '客户端key', type: 'input', placeholder: '请输入客户端key' },
  { prop: 'clientSecret', label: '客户端秘钥', type: 'input', placeholder: '请输入客户端秘钥' },
  { prop: 'status', label: '状态', type: 'select', placeholder: '状态', options: sys_normal_disable.value, clearable: true }
]);

const emptyPlaceholder = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

const tableColumns = computed<PageTableColumn[]>(() => {
  const cols: PageTableColumn[] = [
    { prop: 'id', label: 'id', width: 72, align: 'center', showOverflowTooltip: true, formatter: emptyPlaceholder },
    { prop: 'clientId', label: '客户端id', minWidth: 180, align: 'center', showOverflowTooltip: true, formatter: emptyPlaceholder },
    { prop: 'clientKey', label: '客户端key', minWidth: 120, align: 'center', showOverflowTooltip: true, formatter: emptyPlaceholder },
    { prop: 'grantTypeList', label: '授权类型', minWidth: 200, align: 'center', slot: 'grantTypeList', className: 'client-grant-type-col' },
    { prop: 'deviceType', label: '设备类型', minWidth: 100, align: 'center', slot: 'deviceType' },
    { prop: 'activeTimeout', label: 'Token活跃超时时间', minWidth: 150, align: 'center', showOverflowTooltip: true, formatter: emptyPlaceholder },
    { prop: 'timeout', label: 'Token固定超时时间', minWidth: 150, align: 'center', showOverflowTooltip: true, formatter: emptyPlaceholder },
    { prop: 'status', label: '状态', width: 88, align: 'center', slot: 'status' }
  ];
  if (isSuperAdmin.value) {
    cols.unshift({ type: 'selection', label: 'selection', width: 55, align: 'center', fixed: 'left' });
    cols.push({ label: '操作', width: 100, fixed: 'right', align: 'center', slot: 'actions' });
  }
  return cols;
});

/** 将接口 status 规范为开关用的 0/1 字符串，避免加载时 el-switch 误触发 change */
const normalizeClientRow = (row: ClientVO): ClientVO => {
  const status = row.status === '0' || row.status === 0 ? '0' : '1';
  return { ...row, status };
};

/** 查询客户端管理列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await listClient(queryParams.value);
    clientList.value = (res.rows || []).map((row) => normalizeClientRow(row)) as unknown as Record<string, unknown>[];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

/** 取消按钮 */
const cancel = () => {
  reset();
  dialog.visible = false;
};

/** 表单重置 */
const reset = () => {
  form.value = { ...initFormData };
  clientFormRef.value?.resetFields();
};

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

/** 重置按钮操作 */
const resetQuery = () => {
  queryParams.value.clientKey = undefined;
  queryParams.value.clientSecret = undefined;
  queryParams.value.status = undefined;
  handleQuery();
};

/** 多选框选中数据 */
const handleSelectionChange = (selection: Record<string, unknown>[]) => {
  const rows = selection as unknown as ClientVO[];
  ids.value = rows.map((item) => item.id);
  single.value = selection.length != 1;
  multiple.value = !selection.length;
};

/** 新增按钮操作 */
const handleAdd = () => {
  reset();
  if (!rules.value.clientSecret?.length) {
    rules.value.clientSecret = [{ required: true, message: '客户端秘钥不能为空', trigger: 'blur' }];
  }
  dialog.visible = true;
  dialog.title = '添加客户端管理';
};

/** 修改按钮操作 */
const handleUpdate = async (row?: ClientVO) => {
  reset();
  const _id = row?.id || ids.value[0];
  const res = await getClient(_id);
  Object.assign(form.value, res.data);
  rules.value.clientSecret = [];
  dialog.visible = true;
  dialog.title = '修改客户端管理';
};

/** 提交按钮 */
const submitForm = () => {
  clientFormRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      buttonLoading.value = true;
      const isEdit = !!form.value.id;
      try {
        if (isEdit) {
          const { clientSecret: _clientSecret, ...updatePayload } = form.value;
          await updateClient(updatePayload);
        } else {
          await addClient(form.value);
        }
        proxy?.$modal.msgSuccess(isEdit ? '修改成功' : '新增成功');
        dialog.visible = false;
        await getList();
      } finally {
        buttonLoading.value = false;
      }
    }
  });
};

/** 删除按钮操作 */
const handleDelete = async (row?: ClientVO) => {
  const _ids = row?.id || ids.value;
  await proxy?.$modal.confirm('是否确认删除客户端管理编号为"' + _ids + '"的数据项？').finally(() => (loading.value = false));
  await delClient(_ids);
  proxy?.$modal.msgSuccess('删除成功');
  await getList();
};

/** 导出按钮操作 */
const handleExport = () => {
  proxy?.download(
    'system/client/export',
    {
      ...queryParams.value
    },
    `client_${new Date().getTime()}.xlsx`
  );
};

/** 状态开关：仅用户点击时确认并调接口 */
const beforeClientStatusChange = (row: ClientVO) => {
  const nextStatus = row.status === '0' ? '1' : '0';
  const text = nextStatus === '0' ? '启用' : '停用';
  return proxy?.$modal
    .confirm(`确认要${text}吗？`)
    .then(() => changeStatus(row.clientId, nextStatus))
    .then(() => {
      proxy?.$modal.msgSuccess(`${text}成功`);
      return true;
    })
    .catch(() => false);
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
:deep(.client-data-table .client-grant-type-col .cell) {
  flex-wrap: wrap;
  gap: 4px;
  row-gap: 4px;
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
</style>

