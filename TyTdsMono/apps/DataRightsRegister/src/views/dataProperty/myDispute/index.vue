<!--
  标题：      index.vue
  功能：      我的异议
  说明：      包含异议查询、列表、编辑、详情、删除确认
  当前版本：   1.2
  开发信息：   Created by 杨一良 2026-06-12
  修改人：        周鹤松
    -  2026-07-03：数据产权登记系统筛选卡片筛选项改为自适应，大屏4列，小屏3列
  修改人：        杨一良
    -  2026-07-10：我的异议接口联调（列表/详情/编辑/删除）
    -  2026-07-22：编辑回显 / 详情改为调用 editInfo 接口
    -  2026-07-23：门户同步接口
    -  2026-07-28：异议状态 / 登记类型改为系统字典（objection_status / registration_type）
    -  2026-07-31：证明材料多文件上传按文件名去重
    -  2026-08-20：查询区改用 PageQueryForm
    -  2026-08-27：按 OSS 类型 data_property_objection 限制可上传文件格式
    -  2026-09-23：编辑异议已有证明材料时只展示文件列表，不再同时露出空拖拽区
    -  2026-09-23：异议说明、证明材料标题改为左侧对齐其它表单项
    -  2026-09-23：证明材料恢复必填校验与红色星号
    -  2026-09-23：编辑异议联系电话增加手机号/固话格式校验
    -  2026-09-23：编辑弹窗标签改为固定宽度左对齐，与输入框对齐
  修改人：       沈鑫
    -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
    -  2026-11-24：状态列改用字典 objection_status 渲染（dict-tag），移除圆点色阶样式与 objectionStatusLabel 文案函数
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="72px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <el-card class="table-card" shadow="never">
      <el-table v-loading="loading" :data="tableList" border row-key="objectionId">
        <el-table-column type="index" label="序号" width="88" fixed="left" />
        <el-table-column label="数据名称" min-width="190" show-overflow-tooltip>
          <template #default="{ row }">{{ row.dataName || '无' }}</template>
        </el-table-column>
        <el-table-column label="登记类型" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.registrationTypeText || registrationTypeLabel(row.registrationType) }}
          </template>
        </el-table-column>
        <el-table-column label="提交时间" min-width="190" show-overflow-tooltip>
          <template #default="{ row }">{{ row.createTime || '无' }}</template>
        </el-table-column>
        <el-table-column label="异议说明" min-width="260" show-overflow-tooltip>
          <template #default="{ row }">{{ row.objectionText || '无' }}</template>
        </el-table-column>
        <el-table-column label="状态" min-width="150" align="center" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag v-if="row.objectionStatus != null && row.objectionStatus !== ''" :options="objection_status" :value="row.objectionStatus" />
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right" align="center">
          <template #default="{ row }">
            <!-- 待处理（objection_status = 0）可编辑/删除 -->
            <template v-if="isPendingObjection(row.objectionStatus)">
              <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
              <el-button type="primary" link @click="handleDelete(row)">删除</el-button>
            </template>
            <el-button v-else type="primary" link @click="openDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="changePage"
      />
    </el-card>

    <el-dialog
      v-model="editDialogVisible"
      title="编辑异议"
      width="680px"
      append-to-body
      class="dispute-edit-dialog"
      :close-on-click-modal="false"
      @close="handleEditDialogClose"
    >
      <el-form ref="editFormRef" v-loading="editLoading" :model="editForm" :rules="editRules" class="edit-form" label-width="80px">
        <el-form-item label="异议人" prop="objector">
          <el-input v-model="editForm.objector" maxlength="50" placeholder="请输入异议人" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="editForm.phone" maxlength="20" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="异议说明" prop="disputeDesc">
          <el-input v-model="editForm.disputeDesc" type="textarea" placeholder="请输入异议说明" class="dispute-desc-textarea" />
        </el-form-item>
        <el-form-item label="证明材料" prop="materials" required class="upload-form-item">
          <div class="upload-wrapper">
            <FileUploadList :fileList="disputeFileList" @retry="handleFileRetry" @remove="handleFileRemove" />
            <el-upload
              v-show="disputeFileList.length < 6"
              ref="disputeUploadRef"
              v-model:file-list="editForm.materials"
              class="dispute-upload"
              :class="{ 'is-has-file': disputeFileList.length > 0 }"
              drag
              multiple
              :auto-upload="false"
              :limit="6"
              :show-file-list="false"
              :on-change="handleDisputeFileChange"
              :on-exceed="handleUploadExceed"
              :accept="objectionFileAccept"
            >
              <div v-if="disputeFileList.length === 0" class="upload-drag-content">
                <img src="@/assets/images/upload.png" class="upload-drag-icon" />
                <div class="upload-text">点击或将文件拖拽到这里上传</div>
                <div class="upload-tip">{{ objectionFileTip }}</div>
              </div>
              <div v-else class="reupload-text">继续上传</div>
            </el-upload>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="editDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting || editLoading" :disabled="editLoading" @click="submitDispute">提交异议</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup name="MyDisputeManage">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { ElMessage, FormInstance, FormRules, UploadUserFile, UploadFile, UploadRawFile } from 'element-plus';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import { warningConfirm } from '@/utils/warningConfirm';
import {
  deleteDataPropertyObjection,
  editDataPropertyObjection,
  getDataPropertyObjectionInfo,
  listMyObjection,
  type DataPropertyObjectionVo,
  type MyObjectionListResult,
  type ObjectionInfoResult
} from '@/api/dataProperty/myDispute';
import {
  uploadDataPropertyOssFile,
  resolveOssEchoFiles,
  hasDuplicateFileName,
  getDataPropertyOssFileAccept,
  getDataPropertyOssFileTypeTip,
  getDataPropertyOssFileTypeWarning,
  isAllowedDataPropertyOssFile
} from '@/api/dataProperty/oss';
import FileUploadList from '@/components/FileUploadList/index.vue';
import { isValidContactPhone } from '@/utils/validate';

const router = useRouter();
const { proxy } = getCurrentInstance() as any;
/** 字典：异议状态 / 登记类型（与登记模块共用 registration_type） */
const { objection_status, registration_type } = toRefs<any>(proxy?.useDict('objection_status', 'registration_type'));

/** 查询区字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'dataName', label: '数据名称', type: 'input', placeholder: '请输入数据名称' },
  { prop: 'status', label: '状态', type: 'select', placeholder: '全部状态', options: objection_status.value },
  { prop: 'registrationType', label: '登记类型', type: 'select', placeholder: '请选择登记类型', options: registration_type.value },
  {
    prop: 'submitTime',
    label: '提交时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 字典回显 */
const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const hit = (dict || []).find((item) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);

/** 待处理：objection_status = 0 */
const isPendingObjection = (status?: string | number) => String(status ?? '') === '0';

/** 初始化查询条件 */
const initQuery = () => ({
  dataName: '',
  registrationType: '',
  status: '',
  submitTime: [] as string[],
  params: {
    startTime: '',
    endTime: ''
  },
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive(initQuery());
const loading = ref(false);
const submitting = ref(false);
const editLoading = ref(false);
const tableList = ref<DataPropertyObjectionVo[]>([]);
const total = ref(0);
const editDialogVisible = ref(false);
const editFormRef = ref<FormInstance>();
const disputeUploadRef = ref();
const objectionFileAccept = getDataPropertyOssFileAccept('data_property_objection');
const objectionFileTip = getDataPropertyOssFileTypeTip('data_property_objection');
const currentRow = ref<DataPropertyObjectionVo | null>(null);

const editForm = reactive({
  id: undefined as number | string | undefined,
  objector: '',
  phone: '',
  disputeDesc: '',
  fileUrl: '',
  ossId: '',
  materials: [] as UploadUserFile[]
});

const disputeFileList = ref<any[]>([]);

/** 联系电话：必填 + 手机号/固话格式 */
const validateContactPhone = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  const phone = (value || '').trim();
  if (!phone) {
    callback(new Error('请输入联系电话'));
    return;
  }
  if (!isValidContactPhone(phone)) {
    callback(new Error('请输入正确的手机号或固话'));
    return;
  }
  callback();
};

const editRules = reactive<FormRules>({
  objector: [
    { required: true, message: '请输入异议人', trigger: 'blur' },
    { max: 200, message: '异议人姓名不能超过200个字符', trigger: 'blur' }
  ],
  phone: [{ required: true, validator: validateContactPhone, trigger: ['blur', 'change'] }],
  disputeDesc: [{ required: true, message: '请输入异议说明', trigger: 'blur' }],
  materials: [
    {
      required: true,
      validator: (_rule, value, callback) => {
        if (!value?.length && !editForm.ossId && !disputeFileList.value.length) {
          callback(new Error('请上传证明材料'));
          return;
        }
        const hasFail = disputeFileList.value.some((item) => item.status === 'fail');
        if (hasFail) {
          callback(new Error('存在上传失败的文件，请重试或移除'));
          return;
        }
        const hasUploading = disputeFileList.value.some((item) => item.status === 'uploading' || item.status === 'pending');
        if (hasUploading) {
          callback(new Error('请等待文件上传完成'));
          return;
        }
        if (!editForm.ossId) {
          callback(new Error('请上传证明材料'));
          return;
        }
        callback();
      },
      trigger: 'change'
    }
  ]
});

/** 从文件地址解析文件名 */
const getFileName = (url?: string) => {
  if (!url) return '证明材料';
  const segments = url.split('/');
  return segments[segments.length - 1] || '证明材料';
};

/** 用详情接口数据回填编辑表单 */
const fillEditFormFromVo = (vo: DataPropertyObjectionVo) => {
  editForm.id = vo.objectionId;
  editForm.objector = vo.objectionName || '';
  editForm.phone = vo.objectionPhone || '';
  editForm.disputeDesc = vo.objectionText || '';
  const echoes = resolveOssEchoFiles(vo);
  const first = echoes[0];
  editForm.fileUrl = first?.url || '';
  editForm.ossId = echoes
    .map((item) => item.ossId)
    .filter(Boolean)
    .join(',');
  editForm.materials = echoes.map((item, index) => ({
    name: item.name || getFileName(item.url),
    uid: index + 1
  }));
  disputeFileList.value = echoes.map((item, index) => ({
    uid: index + 1,
    name: item.name || getFileName(item.url),
    size: 0,
    status: 'success',
    percent: 100,
    url: item.url,
    ossId: item.ossId
  }));
};

/** 从日期范围推导起止时间（拼时分秒） */
const syncDateParams = () => {
  const val = queryParams.submitTime;
  if (val && val.length === 2) {
    queryParams.params = {
      startTime: `${val[0]} 00:00:00`,
      endTime: `${val[1]} 23:59:59`
    };
    return;
  }
  queryParams.params = { startTime: '', endTime: '' };
};

/** 加载我的异议列表 */
const loadTableData = async () => {
  loading.value = true;
  try {
    syncDateParams();
    const res = (await listMyObjection({
      dataName: queryParams.dataName || '',
      registrationType: queryParams.registrationType || '',
      objectionStatus: queryParams.status || '',
      startTime: queryParams.params.startTime || '',
      endTime: queryParams.params.endTime || '',
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    })) as unknown as MyObjectionListResult;
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (err) {
    console.error('异议列表请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 点击查询 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 重置查询 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

/** 分页变更 */
const changePage = () => {
  loadTableData();
};

/** 打开编辑弹窗（editInfo 接口回显） */
const handleEdit = async (row: DataPropertyObjectionVo) => {
  if (row.objectionId == null || row.objectionId === '') {
    ElMessage.error('缺少异议 ID，无法编辑');
    return;
  }

  currentRow.value = row;
  editDialogVisible.value = true;
  editLoading.value = true;
  try {
    const res = (await getDataPropertyObjectionInfo({
      objectionId: row.objectionId
    })) as unknown as ObjectionInfoResult;

    if (!res.data) {
      ElMessage.error('加载异议详情失败，请稍后重试');
      editDialogVisible.value = false;
      return;
    }
    fillEditFormFromVo(res.data);
  } catch (err) {
    console.error('加载异议详情失败：', err);
    editDialogVisible.value = false;
  } finally {
    editLoading.value = false;
  }
};

/** 提交编辑异议 */
const submitDispute = () => {
  editFormRef.value?.validate(async (valid) => {
    if (!valid || editForm.id == null) return;

    submitting.value = true;
    try {
      await editDataPropertyObjection({
        objectionId: editForm.id,
        objectionName: editForm.objector.trim(),
        objectionPhone: editForm.phone.trim(),
        objectionText: editForm.disputeDesc.trim(),
        ossId: editForm.ossId || undefined
      });
      ElMessage.success('提交成功');
      editDialogVisible.value = false;
      loadTableData();
    } catch (err) {
      console.error('编辑异议失败：', err);
    } finally {
      submitting.value = false;
    }
  });
};

/** 关闭编辑弹窗 */
const handleEditDialogClose = () => {
  editFormRef.value?.resetFields();
  editForm.id = undefined;
  editForm.fileUrl = '';
  editForm.ossId = '';
  editForm.materials = [];
  disputeFileList.value = [];
  currentRow.value = null;
};

/** 上传超出数量限制 */
const handleUploadExceed = () => {
  ElMessage.warning('最多上传6个文件');
};

/** 同步已成功上传文件的 ossId */
const syncOssId = () => {
  editForm.ossId = disputeFileList.value
    .filter((item) => item.status === 'success' && item.ossId)
    .map((item) => item.ossId as string)
    .join(',');
  editForm.fileUrl = disputeFileList.value
    .filter((item) => item.status === 'success' && item.url)
    .map((item) => item.url as string)
    .join(',');
};

/** 从 el-upload 列表中移除指定文件 */
const removeMaterialByUid = (uid?: number | string) => {
  const materialIndex = editForm.materials.findIndex((item) => item.uid === uid);
  if (materialIndex > -1) {
    editForm.materials.splice(materialIndex, 1);
  }
};

/** 异议证明文件变更（同名文件去重） */
const handleDisputeFileChange = (uploadFile: UploadFile) => {
  if (!isAllowedDataPropertyOssFile(uploadFile.name, 'data_property_objection')) {
    ElMessage.warning(getDataPropertyOssFileTypeWarning('data_property_objection'));
    removeMaterialByUid(uploadFile.uid);
    return;
  }

  if (
    hasDuplicateFileName(
      uploadFile.name,
      disputeFileList.value.map((item) => item.name)
    )
  ) {
    ElMessage.warning('不可上传文件名相同的文件');
    removeMaterialByUid(uploadFile.uid);
    return;
  }

  const file = uploadFile.raw as UploadRawFile;
  disputeFileList.value.push({
    uid: uploadFile.uid,
    name: uploadFile.name,
    size: uploadFile.size,
    percent: 0,
    status: 'uploading',
    raw: file
  });
  doUpload(uploadFile.uid as number);
  editFormRef.value?.validateField('materials');
};

/** 调用数据产权 OSS 上传 */
const doUpload = async (uid: number) => {
  const fileItem = disputeFileList.value.find((item) => item.uid === uid);
  if (!fileItem?.raw) return;

  fileItem.status = 'uploading';
  fileItem.percent = 0;

  try {
    const res = await uploadDataPropertyOssFile('data_property_objection', fileItem.raw, {
      onProgress: (percent) => {
        fileItem.percent = percent;
      }
    });
    fileItem.status = 'success';
    fileItem.percent = 100;
    fileItem.url = res.url;
    fileItem.ossId = res.ossId;
    syncOssId();
    editFormRef.value?.validateField('materials');
  } catch (err: any) {
    fileItem.status = 'fail';
    fileItem.percent = 0;
    syncOssId();
    ElMessage.error(err?.message || '上传失败');
    editFormRef.value?.validateField('materials');
  }
};

/** 文件重试上传 */
const handleFileRetry = (file: any) => {
  if (!file.raw) {
    ElMessage.warning('请重新选择文件后上传');
    return;
  }
  file.status = 'pending';
  file.percent = 0;
  doUpload(file.uid);
};

/** 移除已上传文件 */
const handleFileRemove = (file: any) => {
  const index = disputeFileList.value.findIndex((item) => item.uid === file.uid);
  if (index > -1) {
    disputeFileList.value.splice(index, 1);
  }
  removeMaterialByUid(file.uid);
  syncOssId();
  editFormRef.value?.validateField('materials');
};

/** 删除异议 */
const handleDelete = (row: DataPropertyObjectionVo) => {
  warningConfirm({ message: '确认要删除该异议吗？' })
    .then(async () => {
      await deleteDataPropertyObjection({ objectionId: row.objectionId as string | number });
      ElMessage.success('删除成功');
      loadTableData();
    })
    .catch(() => undefined);
};

/** 组装详情路由 */
const buildDetailRoute = (row: DataPropertyObjectionVo) => ({
  path: `/dataPropertyMyDisputeDetail/dataPropertyMyDisputeDetail/${row.objectionId}`
});

/** 查看异议详情 */
const openDetail = (row: DataPropertyObjectionVo) => {
  router.push(buildDetailRoute(row));
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>




:deep(.el-dialog__header) {
  background-color: #fafafa;
}

.edit-form {
  :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  :deep(.el-form-item__label) {
    text-align: left;
    justify-content: flex-start;
  }

  :deep(.el-input__inner) {
    text-align: left;
  }

  :deep(.el-input-number) {
    width: 100%;
  }

  :deep(.el-input-number__decrease),
  :deep(.el-input-number__increase) {
    border: none;
  }
}

.upload-form-item {
  :deep(.el-form-item__content) {
    line-height: normal;
    display: block;
  }
}

.dispute-desc-textarea {
  :deep(.el-textarea__inner) {
    height: 100px;
    background-color: #f7f8fa;
  }
}

.upload-wrapper {
  width: 100%;

  :deep(.upload-list) {
    margin-top: 0;
  }
}

.dispute-upload {
  width: 100%;

  :deep(.el-upload) {
    width: 100%;
  }

  :deep(.el-upload-dragger) {
    width: 100%;
    height: 162px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 1px dashed #d8d8d8;
    border-radius: var(--app-radius-lg);
    background-color: #fafafa;
  }

  :deep(.el-upload-dragger:hover) {
    background-color: color-mix(in srgb, var(--el-color-primary) 5%, transparent);
    border-color: var(--el-color-primary);
  }
}

.dispute-upload.is-has-file {
  margin-top: 12px;

  :deep(.el-upload-dragger) {
    box-sizing: border-box;
    height: 40px;
    padding: 0;
    border: 1px solid #d8d8d8;
  }
}

.reupload-text {
  color: #333;
  font-size: 14px;
  line-height: 20px;
}

.upload-drag-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.upload-drag-icon {
  width: 48px;
  height: 48px;
  margin-bottom: 12px;
  object-fit: contain;
}

.upload-text {
  color: #111;
  font-size: 16px;
  line-height: 22px;
}

.upload-tip {
  margin-top: 8px;
  color: #999;
  font-size: 12px;
  line-height: 1.4;
}

.upload-preview {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: var(--app-radius-lg);
}

:deep(.custom-confirm-box) {
  .el-message-box__header {
    padding: 24px 24px 0;
  }

  .el-message-box__title {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 18px;
    font-weight: 600;
    color: #303133;

    &::before {
      content: '';
      display: inline-block;
      width: 22px;
      height: 22px;
      background-color: #e6a23c;
      mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1024 1024'%3E%3Cpath fill='currentColor' d='M512 64a448 448 0 1 1 0 896 448 448 0 0 1 0-896zm0 192a58.432 58.432 0 0 0-58.24 63.744l23.36 256.384a35.072 35.072 0 0 0 69.76 0l23.296-256.384A58.432 58.432 0 0 0 512 256zm0 512a51.2 51.2 0 1 0 0-102.4 51.2 51.2 0 0 0 0 102.4z'/%3E%3C/svg%3E");
      mask-size: contain;
      mask-repeat: no-repeat;
      mask-position: center;
      -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1024 1024'%3E%3Cpath fill='currentColor' d='M512 64a448 448 0 1 1 0 896 448 448 0 0 1 0-896zm0 192a58.432 58.432 0 0 0-58.24 63.744l23.36 256.384a35.072 35.072 0 0 0 69.76 0l23.296-256.384A58.432 58.432 0 0 0 512 256zm0 512a51.2 51.2 0 1 0 0-102.4 51.2 51.2 0 0 0 0 102.4z'/%3E%3C/svg%3E");
      -webkit-mask-size: contain;
      -webkit-mask-repeat: no-repeat;
      -webkit-mask-position: center;
    }
  }

  .el-message-box__status {
    display: none;
  }

  .el-message-box__content {
    padding: 12px 24px 24px;
  }

  .el-message-box__message {
    p {
      font-size: 15px;
      color: #606266;
      line-height: 1.6;
    }
  }

  .el-message-box__btns {
    padding: 0 24px 24px;
    text-align: right;

    .el-button {
      min-width: 88px;
      height: 36px;
    }

    .el-button--primary {
      background-color: #2973ff;
      border-color: #2973ff;
    }
  }
}
</style>
