<!--
  标题：         config.vue
  功能：         对象存储配置管理列表页
  说明：         包含配置查询、新增/修改、默认配置切换与分页列表
  当前版本：     1.3
  创建信息：     历史文件，创建信息不详
  修改记录：
  修改人：       沈鑫
    -  2026-11-09：分页器统一固定底部：根容器套用 fixed-pagination-page、表格卡片套用 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
  -  2026-11-21：弹窗按钮顺序调整为取消在前、确定在后，去除按钮文字中间空格
  修改人：        yaolei
    - 2026-12-17：写操作仅 superadmin 可见（归属文件管理）
-->
<template>
  <!-- fixed-pagination-page：全局公共规范，页面纵向 flex，分页器固定底部 -->
  <div class="p-2 fixed-pagination-page">
    <transition>
      <!-- search-card：查询区不参与高度分配（fixed-pagination-page 公共规范） -->
      <div v-show="showSearch" class="mb-[10px] search-card">
        <el-card shadow="hover">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true">
            <el-form-item label="配置key" prop="configKey">
              <el-input v-model="queryParams.configKey" placeholder="配置key" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="桶名称" prop="bucketName">
              <el-input v-model="queryParams.bucketName" placeholder="请输入桶名称" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="是否默认" prop="status">
              <el-select v-model="queryParams.status" placeholder="请选择状态" clearable>
                <el-option key="0" label="是" value="0" />
                <el-option key="1" label="否" value="1" />
              </el-select>
            </el-form-item>
            <el-form-item class="query-actions page-actions-right">
              <el-button type="primary" icon="search" @click="handleQuery">搜索</el-button>
              <el-button plain icon="Refresh" @click="resetQuery">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </div>
    </transition>

    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="table-card fixed-pagination-card" shadow="hover">
      <template #header>
        <el-row :gutter="10" class="mb8">
          <template v-if="isSuperAdmin">
            <el-col :span="1.5">
              <el-button v-hasPermi="['system:ossConfig:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
            </el-col>
            <el-col :span="1.5">
              <el-button v-hasPermi="['system:ossConfig:edit']" type="success" plain icon="Edit" :disabled="single" @click="handleUpdate()"
                >修改</el-button
              >
            </el-col>
          </template>
          <right-toolbar v-model:show-search="showSearch" @query-table="getList"></right-toolbar>
        </el-row>
      </template>

      <!-- height=100%：启用表格内部滚动，配合 flex:1 占满卡片剩余空间 -->
      <el-table v-loading="loading" border height="100%" :data="ossConfigList" @selection-change="handleSelectionChange">
        <el-table-column v-if="isSuperAdmin" type="selection" width="55" align="center" />
        <el-table-column v-if="columns[0].visible" label="主建" align="center" prop="ossConfigId" />
        <el-table-column v-if="columns[1].visible" label="配置key" align="center" prop="configKey" />
        <el-table-column v-if="columns[2].visible" label="访问站点" align="center" prop="endpoint" width="200" />
        <el-table-column v-if="columns[3].visible" label="自定义域名" align="center" prop="domain" width="200" />
        <el-table-column v-if="columns[4].visible" label="桶名称" align="center" prop="bucketName" />
        <el-table-column v-if="columns[5].visible" label="前缀" align="center" prop="prefix" />
        <el-table-column v-if="columns[6].visible" label="域" align="center" prop="region" />
        <el-table-column v-if="columns[7].visible" label="桶权限类型" align="center" prop="accessPolicy">
          <template #default="scope">
            <el-tag v-if="scope.row.accessPolicy === '0'" type="warning">private</el-tag>
            <el-tag v-if="scope.row.accessPolicy === '1'" type="success">public</el-tag>
            <el-tag v-if="scope.row.accessPolicy === '2'" type="info">custom</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[8].visible" label="是否默认" align="center" prop="status">
          <template #default="scope">
            <el-switch
              v-if="isSuperAdmin"
              v-model="scope.row.status"
              active-value="0"
              inactive-value="1"
              @change="handleStatusChange(scope.row)"
            ></el-switch>
            <el-tag v-else :type="scope.row.status === '0' ? 'success' : 'info'">{{ scope.row.status === '0' ? '是' : '否' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="isSuperAdmin" label="操作" fixed="right" align="center" width="150" class-name="small-padding">
          <template #default="scope">
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['system:ossConfig:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>
    <!-- 添加或修改对象存储配置对话框 -->
    <el-dialog class="system-mgmt-dialog" v-model="dialog.visible" :title="dialog.title" width="800px" append-to-body>
      <el-form ref="ossConfigFormRef" :model="form" :rules="rules" label-width="120px">
        <el-form-item label="配置key" prop="configKey">
          <el-input v-model="form.configKey" placeholder="请输入配置key" />
        </el-form-item>
        <el-form-item label="访问站点" prop="endpoint">
          <el-input v-model="form.endpoint" placeholder="请输入访问站点">
            <template #prefix>
              <span style="color: #999">{{ protocol }}</span>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="自定义域名" prop="domain">
          <el-input v-model="form.domain" placeholder="请输入自定义域名">
            <template #prefix>
              <span style="color: #999">{{ protocol }}</span>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="accessKey" prop="accessKey">
          <el-input v-model="form.accessKey" placeholder="请输入accessKey" />
        </el-form-item>
        <el-form-item label="secretKey" prop="secretKey">
          <el-input v-model="form.secretKey" placeholder="请输入秘钥" show-password />
        </el-form-item>
        <el-form-item label="桶名称" prop="bucketName">
          <el-input v-model="form.bucketName" placeholder="请输入桶名称" />
        </el-form-item>
        <el-form-item label="前缀" prop="prefix">
          <el-input v-model="form.prefix" placeholder="请输入前缀" />
        </el-form-item>
        <el-form-item label="是否HTTPS">
          <el-radio-group v-model="form.isHttps">
            <el-radio v-for="dict in sys_yes_no" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="桶权限类型">
          <el-radio-group v-model="form.accessPolicy">
            <el-radio value="0">private</el-radio>
            <el-radio value="1">public</el-radio>
            <el-radio value="2">custom</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="域" prop="region">
          <el-input v-model="form.region" placeholder="请输入域" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" />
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

<script setup name="OssConfig" lang="ts">
import { listOssConfig, getOssConfig, delOssConfig, addOssConfig, updateOssConfig, changeOssConfigStatus } from '@/api/system/ossConfig';
import { OssConfigForm, OssConfigQuery, OssConfigVO } from '@/api/system/ossConfig/types';
import { checkRole } from '@/utils/permission';
import { useUserStore } from '@/store/modules/user';

const userStore = useUserStore();
const isSuperAdmin = computed(() => {
  void userStore.roles;
  return checkRole(['superadmin']);
});

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_yes_no } = toRefs<any>(proxy?.useDict('sys_yes_no'));

const ossConfigList = ref<OssConfigVO[]>([]);
const buttonLoading = ref(false);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<number | string>>([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);

const queryFormRef = ref<ElFormInstance>();
const ossConfigFormRef = ref<ElFormInstance>();

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

// 列显隐信息
const columns = ref<FieldOption[]>([
  { key: 0, label: `主建`, visible: false },
  { key: 1, label: `配置key`, visible: true },
  { key: 2, label: `访问站点`, visible: true },
  { key: 3, label: `自定义域名`, visible: true },
  { key: 4, label: `桶名称`, visible: true },
  { key: 5, label: `前缀`, visible: true },
  { key: 6, label: `域`, visible: true },
  { key: 7, label: `桶权限类型`, visible: true },
  { key: 8, label: `状态`, visible: true }
]);

const initFormData: OssConfigForm = {
  ossConfigId: undefined,
  configKey: '',
  accessKey: '',
  secretKey: '',
  bucketName: '',
  prefix: '',
  endpoint: '',
  domain: '',
  isHttps: 'N',
  accessPolicy: '1',
  region: '',
  status: '1',
  remark: ''
};
const data = reactive<PageData<OssConfigForm, OssConfigQuery>>({
  form: { ...initFormData },
  // 查询参数
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    configKey: '',
    bucketName: '',
    status: ''
  },
  rules: {
    configKey: [{ required: true, message: 'configKey不能为空', trigger: 'blur' }],
    accessKey: [
      { required: true, message: 'accessKey不能为空', trigger: 'blur' },
      {
        min: 2,
        max: 200,
        message: 'accessKey长度必须介于 2 和 100 之间',
        trigger: 'blur'
      }
    ],
    secretKey: [
      { required: true, message: 'secretKey不能为空', trigger: 'blur' },
      {
        min: 2,
        max: 100,
        message: 'secretKey长度必须介于 2 和 100 之间',
        trigger: 'blur'
      }
    ],
    bucketName: [
      { required: true, message: 'bucketName不能为空', trigger: 'blur' },
      {
        min: 2,
        max: 100,
        message: 'bucketName长度必须介于 2 和 100 之间',
        trigger: 'blur'
      }
    ],
    endpoint: [
      { required: true, message: 'endpoint不能为空', trigger: 'blur' },
      {
        min: 2,
        max: 100,
        message: 'endpoint名称长度必须介于 2 和 100 之间',
        trigger: 'blur'
      }
    ],
    accessPolicy: [{ required: true, message: 'accessPolicy不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs(data);

const protocol = computed(() => (form.value.isHttps === 'Y' ? 'https://' : 'http://'));

/** 查询对象存储配置列表 */
const getList = async () => {
  loading.value = true;
  const res = await listOssConfig(queryParams.value);
  ossConfigList.value = res.rows;
  total.value = res.total;
  loading.value = false;
};
/** 取消按钮 */
const cancel = () => {
  dialog.visible = false;
  reset();
};
/** 表单重置 */
const reset = () => {
  form.value = { ...initFormData };
  ossConfigFormRef.value?.resetFields();
};
/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  handleQuery();
};
/** 选择条数  */
const handleSelectionChange = (selection: OssConfigVO[]) => {
  ids.value = selection.map((item) => item.ossConfigId);
  single.value = selection.length != 1;
  multiple.value = !selection.length;
};
/** 新增按钮操作 */
const handleAdd = () => {
  reset();
  dialog.visible = true;
  dialog.title = '添加对象存储配置';
};
/** 修改按钮操作 */
const handleUpdate = async (row?: OssConfigVO) => {
  reset();
  const ossConfigId = row?.ossConfigId || ids.value[0];
  const res = await getOssConfig(ossConfigId);
  Object.assign(form.value, res.data);
  dialog.visible = true;
  dialog.title = '修改对象存储配置';
};
/** 提交按钮 */
const submitForm = () => {
  ossConfigFormRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      buttonLoading.value = true;
      if (form.value.ossConfigId) {
        await updateOssConfig(form.value).finally(() => (buttonLoading.value = false));
      } else {
        await addOssConfig(form.value).finally(() => (buttonLoading.value = false));
      }
      proxy?.$modal.msgSuccess('新增成功');
      dialog.visible = false;
      await getList();
    }
  });
};
/** 状态修改  */
const handleStatusChange = async (row: OssConfigVO) => {
  const text = row.status === '0' ? '启用' : '停用';
  try {
    await proxy?.$modal.confirm('确认要"' + text + '""' + row.configKey + '"配置吗?');
    await changeOssConfigStatus(row.ossConfigId, row.status, row.configKey);
    await getList();
    proxy?.$modal.msgSuccess(text + '成功');
  } catch {
    return;
  } finally {
    row.status = row.status === '0' ? '1' : '0';
  }
};
/** 删除按钮操作 */
const handleDelete = async (row?: OssConfigVO) => {
  const ossConfigIds = row?.ossConfigId || ids.value;
  await proxy?.$modal.confirm('是否确认删除OSS配置编号为"' + ossConfigIds + '"的数据项?');
  loading.value = true;
  await delOssConfig(ossConfigIds).finally(() => (loading.value = false));
  await getList();
  proxy?.$modal.msgSuccess('删除成功');
};

onMounted(() => {
  getList();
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

