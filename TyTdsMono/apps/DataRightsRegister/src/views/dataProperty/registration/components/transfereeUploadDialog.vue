<!--
  标题：         transfereeUploadDialog.vue
  功能：         受让方上传转让登记申请表及其他文件
  当前版本：     1.1
  创建信息：     Created by 杨一良 on 2026-08-19
  修改记录：
  修改人：        杨一良
    -  2026-08-19：对接受让方更新文件记录接口 transferee/updateFile
    -  2026-08-27：按 OSS 类型 data_property 限制可上传文件格式
    -  2026-08-27：文件上传改为 DragFileUpload，展示上传进度
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <el-dialog
    v-model="visible"
    title="上传"
    width="640px"
    append-to-body
    class="registration-dialog transferee-upload-dialog"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <el-form ref="formRef" v-loading="loadingDetail" :model="formData" :rules="rules" label-width="140px">
      <el-form-item label="转让登记申请表" prop="ossId" required>
        <div class="upload-field">
          <drag-file-upload
            v-model="formData.ossId"
            :file-type="proofFileTypes"
            :file-size="10"
            :file-name="applicationFileName"
            :file-url="applicationFileUrl"
            tip="支持.rar .zip .doc .docx .pdf，单个不超过10MB"
            :http-request="handleOssUpload"
            @uploaded="handleApplicationUploaded"
            @removed="handleApplicationRemoved"
          />
          <el-link type="primary" :underline="false" class="template-link" @click="handleDownloadTemplate">下载模板</el-link>
        </div>
      </el-form-item>

      <el-form-item label="其他文件" prop="otherOssId" class="upload-form-item">
        <drag-file-upload
          v-model="formData.otherOssId"
          :file-type="proofFileTypes"
          :file-size="10"
          :file-name="otherFileName"
          :file-url="otherFileUrl"
          tip="支持.rar .zip .doc .docx .pdf，单个不超过10MB"
          :http-request="handleOssUpload"
          @uploaded="handleOtherUploaded"
          @removed="handleOtherRemoved"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="TransfereeUploadDialog">
import { getCurrentInstance, reactive, ref } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { getDataPropertyInfo, resolveDataPropertyTransVo, updateTransfereeFile, type DataPropertyTransVo } from '@/api/dataProperty/registration';
import { resolveOssEchoFile, uploadDataPropertyOssFile, DATA_PROPERTY_OSS_FILE_TYPES } from '@/api/dataProperty/oss';
import type { DragFileUploadHttpRequest, DragFileUploadResult } from '@/components/DragFileUpload/types';

/** 转让登记申请表模板 OSS ID（系统参数） */
const TRANSFER_APPLICATION_TEMPLATE_CONFIG_KEY = 'data.property.transfer.application.template.ossId';

const proofFileTypes = [...DATA_PROPERTY_OSS_FILE_TYPES.data_property];
const applicationFileName = ref('');
const applicationFileUrl = ref('');
const otherFileName = ref('');
const otherFileUrl = ref('');

interface FormData {
  ossId: string;
  otherOssId: string;
}

const emit = defineEmits<{
  success: [];
}>();

const { proxy } = getCurrentInstance() as any;

const visible = ref(false);
const loadingDetail = ref(false);
const submitLoading = ref(false);
const propertyId = ref<number | string>();
const templateOssId = ref('');
const formRef = ref<FormInstance>();

const getInitialFormData = (): FormData => ({
  ossId: '',
  otherOssId: ''
});

const formData = reactive<FormData>(getInitialFormData());

const rules: FormRules = {
  ossId: [{ required: true, message: '请上传转让登记申请表', trigger: 'change' }]
};

/** 业务 OSS 上传 */
const handleOssUpload: DragFileUploadHttpRequest = async ({ file, onProgress }) => {
  const res = await uploadDataPropertyOssFile('data_property', file, { onProgress });
  return {
    ossId: res.ossId,
    fileName: res.originalName || res.name || file.name,
    url: res.url
  };
};

const handleApplicationUploaded = (data: DragFileUploadResult) => {
  applicationFileName.value = data.fileName || '';
  applicationFileUrl.value = data.url || '';
  formRef.value?.validateField('ossId');
};

const handleApplicationRemoved = () => {
  applicationFileName.value = '';
  applicationFileUrl.value = '';
  formRef.value?.validateField('ossId');
};

const handleOtherUploaded = (data: DragFileUploadResult) => {
  otherFileName.value = data.fileName || '';
  otherFileUrl.value = data.url || '';
};

const handleOtherRemoved = () => {
  otherFileName.value = '';
  otherFileUrl.value = '';
};

/** 加载已有文件回显 */
const loadExistingFiles = async () => {
  if (!propertyId.value) return;

  loadingDetail.value = true;
  try {
    const res = (await getDataPropertyInfo({
      propertyId: propertyId.value,
      registrationType: '1'
    })) as unknown as { data?: { dataPropertyTransVo?: DataPropertyTransVo | DataPropertyTransVo[] } };

    const transVo = resolveDataPropertyTransVo(res.data?.dataPropertyTransVo);
    formData.ossId = transVo.ossId ? String(transVo.ossId) : '';
    formData.otherOssId = transVo.otherOssId ? String(transVo.otherOssId) : '';

    const appEcho = resolveOssEchoFile({ ossId: formData.ossId, fileJson: transVo.fileJson });
    applicationFileName.value = appEcho.name || '';
    applicationFileUrl.value = appEcho.url || '';

    const otherEcho = resolveOssEchoFile({ ossId: formData.otherOssId, fileJson: transVo.otherFileJson });
    otherFileName.value = otherEcho.name || '';
    otherFileUrl.value = otherEcho.url || '';
  } catch (err) {
    console.error('加载受让方文件失败：', err);
    ElMessage.error('加载文件信息失败，请稍后重试');
  } finally {
    loadingDetail.value = false;
  }
};

/** 加载模板 OSS ID */
const loadTemplateOssId = async () => {
  try {
    const res = await proxy?.getConfigKey(TRANSFER_APPLICATION_TEMPLATE_CONFIG_KEY);
    templateOssId.value = String(res?.data ?? res?.msg ?? res ?? '').trim();
  } catch {
    templateOssId.value = '';
  }
};

/** 下载转让登记申请表模板 */
const handleDownloadTemplate = () => {
  if (!templateOssId.value) {
    ElMessage.warning('模板暂未配置，请联系管理员');
    return;
  }
  proxy?.$download.oss(templateOssId.value);
};

/** 重置表单 */
const resetForm = () => {
  Object.assign(formData, getInitialFormData());
  applicationFileName.value = '';
  applicationFileUrl.value = '';
  otherFileName.value = '';
  otherFileUrl.value = '';
  formRef.value?.clearValidate();
};

/** 打开上传弹窗 */
const open = async (row?: Record<string, unknown>) => {
  visible.value = true;
  submitLoading.value = false;
  propertyId.value = (row?.propertyId as number | string | undefined) ?? (row?.id as number | string | undefined);
  resetForm();
  await Promise.all([loadTemplateOssId(), loadExistingFiles()]);
};

/** 关闭弹窗 */
const handleClose = () => {
  visible.value = false;
  submitLoading.value = false;
  loadingDetail.value = false;
  propertyId.value = undefined;
  resetForm();
};

/** 提交受让方文件更新 */
const handleSubmit = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

  if (!propertyId.value) {
    ElMessage.error('缺少产权 ID，无法上传');
    return;
  }

  submitLoading.value = true;
  try {
    await updateTransfereeFile({
      propertyId: propertyId.value,
      ossId: formData.ossId,
      otherOssId: formData.otherOssId || undefined
    });
    ElMessage.success('上传成功');
    emit('success');
    handleClose();
  } catch (err) {
    console.error('受让方文件更新失败：', err);
  } finally {
    submitLoading.value = false;
  }
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.transferee-upload-dialog {
  :deep(.el-dialog__header) {
    background-color: #fafafa;
  }
}

.upload-field {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  width: 100%;

  :deep(.drag-file-upload) {
    width: 100%;
    max-width: 100%;
  }
}

.upload-form-item {
  :deep(.drag-file-upload) {
    max-width: 100%;
  }
}

.template-link {
  font-size: 13px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
