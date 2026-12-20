<!--
  标题：         index.vue
  功能：         客户端授权管理列表页（查询、新增、修改、删除）
  当前版本：     1.3
  创建人：       原作者未标注
  创建信息：     Created on 未知
  修改记录：
  修改人：       沈鑫
    -  2026-11-17：创建文件头信息块；弹窗 footer 按钮取消在前、确定在后，去除文字中间空格
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
  -  2026-12-10：弹窗表单 no-form-label-tooltip；编辑隐藏客户端秘钥且不提交该字段
  修改人：        yaolei
    - 2026-12-14：查询区 PageQueryForm，列表本页 el-table（不用 PageDataTable）；隐藏操作按钮；状态开关 before-change
    - 2026-12-15：列表用 client-table-card 铺满高度与宽度（不复用 table-card 类名）
    - 2026-12-17：写操作仅超管可见；列表去掉客户端秘钥列；非超管状态只读展示
    - 2026-12-17：工具栏按钮对齐系统管理统一主色样式（与参数配置一致）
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

    <div class="page-data-table">
      <el-card class="client-table-card" shadow="never">
        <template v-if="isSuperAdmin" #header>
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

        <el-table
          ref="clientTableRef"
          v-loading="loading"
          :data="clientList"
          border
          row-key="id"
          style="width: 100%"
          @selection-change="handleSelectionChange"
        >
          <el-table-column v-if="isSuperAdmin" type="selection" width="55" align="center" />
          <el-table-column label="id" align="center" prop="id" width="72" show-overflow-tooltip />
          <el-table-column label="客户端id" align="center" prop="clientId" min-width="180" show-overflow-tooltip />
          <el-table-column label="客户端key" align="center" prop="clientKey" min-width="120" show-overflow-tooltip />
          <el-table-column label="授权类型" align="center" min-width="200" class-name="client-grant-type-col" show-overflow-tooltip>
            <template #default="scope">
              <dict-tag :options="sys_grant_type" :value="scope.row.grantTypeList" />
            </template>
          </el-table-column>
          <el-table-column label="设备类型" align="center" min-width="100">
            <template #default="scope">
              <dict-tag :options="sys_device_type" :value="scope.row.deviceType" />
            </template>
          </el-table-column>
          <el-table-column label="Token活跃超时时间" align="center" prop="activeTimeout" min-width="150" show-overflow-tooltip />
          <el-table-column label="Token固定超时时间" align="center" prop="timeout" min-width="150" show-overflow-tooltip />
          <el-table-column label="状态" align="center" width="88">
            <template #default="scope">
              <el-switch
                v-if="isSuperAdmin"
                v-model="scope.row.status"
                active-value="0"
                inactive-value="1"
                :before-change="() => beforeClientStatusChange(scope.row)"
              />
              <dict-tag v-else :options="sys_normal_disable" :value="scope.row.status" />
            </template>
          </el-table-column>
          <el-table-column v-if="isSuperAdmin" label="操作" align="center" class-name="small-padding fixed-width">
            <template #default="scope">
              <el-button v-hasPermi="['system:client:edit']" link type="primary" @click="handleUpdate(scope.row)">编辑</el-button>
            </template>
          </el-table-column>
        </el-table>

        <pagination
          v-show="total > 0"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="getList"
        />
      </el-card>
    </div>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="500px" append-to-body>
      <el-form ref="clientFormRef" :model="form" :rules="rules" label-width="100px" class="no-form-label-tooltip">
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

const clientList = ref<ClientVO[]>([]);
const buttonLoading = ref(false);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);

const clientFormRef = ref<ElFormInstance>();
const clientTableRef = ref<ElTableInstance>();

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

/** 将接口 status 规范为开关用的 0/1 字符串，避免加载时 el-switch 误触发 change */
const normalizeClientRow = (row: ClientVO): ClientVO => {
  const status = row.status === '0' || row.status === 0 ? '0' : '1';
  return { ...row, status };
};

const layoutClientTable = () => {
  nextTick(() => clientTableRef.value?.doLayout());
};

/** 查询客户端管理列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await listClient(queryParams.value);
    clientList.value = (res.rows || []).map((row) => normalizeClientRow(row));
    total.value = res.total || 0;
  } finally {
    loading.value = false;
    layoutClientTable();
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
const handleSelectionChange = (selection: ClientVO[]) => {
  ids.value = selection.map((item) => item.id);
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
const handleUpdate = async (row?: Partial<ClientVO>) => {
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
  await proxy?.$modal.confirm('是否确认删除客户端管理编号为「' + _ids + '」的数据项？').finally(() => (loading.value = false));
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
  window.addEventListener('resize', layoutClientTable);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', layoutClientTable);
});
</script>

<style scoped lang="scss">
/* 与 list-page 里 .table-card 同套纵向撑满，类名独立以免牵动其它页表格对齐 */
.page-data-table {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  width: 100%;
}

.client-table-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  width: 100%;
  border: 0 !important;
  border-radius: 8px !important;

  :deep(.el-card__body) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    width: 100%;
    padding: 16px 16px 0 !important;
  }

  :deep(.el-table) {
    flex: 1;
    min-height: 0;
    width: 100% !important;
    height: calc(100% - 56px) !important;
    overflow: hidden;

    .el-table__inner-wrapper {
      max-height: 100%;
      display: flex;
      flex-direction: column;
    }

    .el-table__body-wrapper {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
    }
  }

  :deep(.pagination-container) {
    flex-shrink: 0;
    margin-top: 16px !important;
    padding: 0 0 16px !important;
  }

  :deep(.el-table thead th.el-table__cell > .cell) {
    white-space: nowrap;
  }

  :deep(.el-table th.el-table__cell.is-center > .cell),
  :deep(.el-table td.el-table__cell.is-center > .cell) {
    justify-content: center;
  }

  :deep(.client-grant-type-col .cell) {
    flex-wrap: wrap;
    gap: 4px;
    row-gap: 4px;
  }
}
</style>
