<!--
  标题：      ObjectionForm.vue
  功能：      公示大厅 - 提异议表单
  修改记录：
  修改人：        杨一良
    -  2026-07-23：提交对接新增异议 add 接口
    -  2026-07-31：证明材料多文件上传按文件名去重
    -  2026-08-27：按 OSS 类型 data_property_objection 限制可上传文件格式
    -  2026-09-13：联系电话增加手机号/固话格式校验
    -  2026-09-13：上传失败后刷新校验，避免仍提示「请等待文件上传完成」
    -  2026-10-10：证明材料上传成功后可点击预览，对齐首次登记 DragFileUpload
-->
<template>
  <div class="objection-form">
    <div class="objection-form__card">
      <div class="objection-form__title">
        <span class="objection-form__title-bar" />
        <span>提异议</span>
      </div>

      <div class="objection-form__inner">
        <el-form ref="formRef" :model="form" :rules="rules" class="objection-form__body" label-width="100px" label-position="right">
          <el-form-item label="提议人：" prop="objector" required>
            <el-input v-model="form.objector" maxlength="50" placeholder="请输入姓名或单位" />
          </el-form-item>

          <el-form-item label="联系电话：" prop="phone" required>
            <el-input v-model="form.phone" maxlength="20" placeholder="手机号或固话，如 138xxxx 或 010-xxxxxxxx" />
          </el-form-item>

          <el-form-item label="异议说明：" prop="disputeDesc" required class="objection-form__item-top">
            <el-input v-model="form.disputeDesc" type="textarea" placeholder="请输入异议说明" class="objection-form__textarea" />
          </el-form-item>

          <el-form-item label="证明材料：" prop="materials" required class="objection-form__item-top">
            <el-upload
              ref="uploadRef"
              v-model:file-list="form.materials"
              class="objection-form__upload"
              drag
              multiple
              :auto-upload="false"
              :limit="6"
              :show-file-list="false"
              :on-change="handleFileChange"
              :on-exceed="handleUploadExceed"
              :accept="objectionFileAccept"
            >
              <div class="objection-form__upload-content">
                <img src="@/assets/images/upload.png" class="objection-form__upload-icon" alt="" />
                <div class="objection-form__upload-text">点击或将文件拖拽到这里上传文件</div>
                <div class="objection-form__upload-tip">{{ objectionFileTip }}</div>
              </div>
            </el-upload>
            <FileUploadList :file-list="fileList" @retry="handleFileRetry" @remove="handleFileRemove" />
          </el-form-item>
        </el-form>

        <div class="objection-form__footer">
          <el-button class="objection-form__btn-cancel" @click="handleCancel">取消</el-button>
          <el-button type="primary" class="objection-form__btn-submit" :loading="submitting" @click="handleSubmit"> 提交异议 </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="ObjectionForm">
import { reactive, ref } from 'vue';
import { ElMessage, FormInstance, FormRules, UploadFile, UploadInstance, UploadRawFile, UploadUserFile } from 'element-plus';
import FileUploadList, { type FileListItem } from '@/components/FileUploadList/index.vue';
import { addDataPropertyObjection } from '@/api/dataProperty/myDispute';
import {
  uploadDataPropertyOssFile,
  hasDuplicateFileName,
  getDataPropertyOssFileAccept,
  getDataPropertyOssFileTypeTip,
  getDataPropertyOssFileTypeWarning,
  isAllowedDataPropertyOssFile
} from '@/api/dataProperty/oss';
import type { PublicHallItem } from '@/api/dataProperty/publicHall';
import { isValidContactPhone } from '@/utils/validate';

const props = defineProps<{
  target?: PublicHallItem | null;
}>();

const emit = defineEmits<{
  cancel: [];
  submit: [];
}>();

const formRef = ref<FormInstance>();
const uploadRef = ref<UploadInstance>();
const submitting = ref(false);
const fileList = ref<FileListItem[]>([]);
const objectionFileAccept = getDataPropertyOssFileAccept('data_property_objection');
const objectionFileTip = getDataPropertyOssFileTypeTip('data_property_objection');

const form = reactive({
  objector: '',
  phone: '',
  disputeDesc: '',
  fileUrl: '',
  ossId: '',
  materials: [] as UploadUserFile[]
});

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

const rules = reactive<FormRules>({
  objector: [{ required: true, message: '请输入提议人', trigger: 'blur' }],
  phone: [{ required: true, validator: validateContactPhone, trigger: ['blur', 'change'] }],
  disputeDesc: [{ required: true, message: '请输入异议说明', trigger: 'blur' }],
  materials: [
    {
      validator: (_rule, value, callback) => {
        if (!value?.length && !fileList.value.length) {
          callback(new Error('请上传证明材料'));
          return;
        }
        // 失败优先于上传中，避免失败后仍展示「请等待文件上传完成」
        const hasFail = fileList.value.some((item) => item.status === 'fail');
        if (hasFail) {
          callback(new Error('存在上传失败的文件，请重试或移除'));
          return;
        }
        const hasUploading = fileList.value.some((item) => item.status === 'uploading' || item.status === 'pending');
        if (hasUploading) {
          callback(new Error('请等待文件上传完成'));
          return;
        }
        if (!form.ossId) {
          callback(new Error('请上传证明材料'));
          return;
        }
        callback();
      },
      trigger: 'change'
    }
  ]
});

/** 上传超出数量限制 */
const handleUploadExceed = () => {
  ElMessage.warning('最多上传6个文件');
};

/** 从 el-upload 列表中移除指定文件 */
const removeMaterialByUid = (uid?: number | string) => {
  const materialIndex = form.materials.findIndex((item) => item.uid === uid);
  if (materialIndex > -1) {
    form.materials.splice(materialIndex, 1);
  }
};

/** 异议证明文件变更（同名文件去重） */
const handleFileChange = (uploadFile: UploadFile) => {
  if (!isAllowedDataPropertyOssFile(uploadFile.name, 'data_property_objection')) {
    ElMessage.warning(getDataPropertyOssFileTypeWarning('data_property_objection'));
    removeMaterialByUid(uploadFile.uid);
    return;
  }

  if (
    hasDuplicateFileName(
      uploadFile.name,
      fileList.value.map((item) => item.name)
    )
  ) {
    ElMessage.warning('不可上传文件名相同的文件');
    removeMaterialByUid(uploadFile.uid);
    return;
  }

  const file = uploadFile.raw as UploadRawFile;
  fileList.value.push({
    uid: uploadFile.uid as number,
    name: uploadFile.name,
    size: uploadFile.size,
    percent: 0,
    status: 'pending',
    raw: file
  });
  doUpload(uploadFile.uid as number);
  formRef.value?.validateField('materials');
};

/** 同步已成功上传文件的 ossId */
const syncOssId = () => {
  form.ossId = fileList.value
    .filter((item) => item.status === 'success' && item.ossId)
    .map((item) => item.ossId as string)
    .join(',');
  form.fileUrl = fileList.value
    .filter((item) => item.status === 'success' && item.url)
    .map((item) => item.url as string)
    .join(',');
};

/** 调用数据产权 OSS 上传 */
const doUpload = async (uid: number) => {
  const fileItem = fileList.value.find((item) => item.uid === uid);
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
    formRef.value?.validateField('materials');
  } catch (err: any) {
    fileItem.status = 'fail';
    fileItem.percent = 0;
    ElMessage.error(err?.message || '上传失败');
    formRef.value?.validateField('materials');
  }
};

/** 文件重试上传 */
const handleFileRetry = (file: FileListItem) => {
  if (!file.raw) {
    ElMessage.warning('请重新选择文件后上传');
    return;
  }
  file.status = 'pending';
  file.percent = 0;
  doUpload(file.uid);
};

/** 移除已上传文件 */
const handleFileRemove = (file: FileListItem) => {
  const index = fileList.value.findIndex((item) => item.uid === file.uid);
  if (index > -1) {
    fileList.value.splice(index, 1);
  }
  removeMaterialByUid(file.uid);
  syncOssId();
  formRef.value?.validateField('materials');
};

/** 重置表单 */
const resetForm = () => {
  formRef.value?.resetFields();
  form.fileUrl = '';
  form.ossId = '';
  form.materials = [];
  fileList.value = [];
  uploadRef.value?.clearFiles();
};

/** 取消提异议 */
const handleCancel = () => {
  resetForm();
  emit('cancel');
};

/** 提交新增异议（add） */
const handleSubmit = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return;

    const publicityId = props.target?.publicityId;
    const propertyId = props.target?.propertyId;
    if (publicityId == null || propertyId == null) {
      ElMessage.error('缺少公示或产权信息，无法提交异议');
      return;
    }

    submitting.value = true;
    try {
      await addDataPropertyObjection({
        publicityId,
        propertyId,
        ossId: form.ossId || undefined,
        objectionText: form.disputeDesc.trim(),
        objectionName: form.objector.trim(),
        objectionPhone: form.phone.trim()
      });
      ElMessage.success('提交成功');
      resetForm();
      emit('submit');
    } catch (err) {
      console.error('新增异议失败：', err);
    } finally {
      submitting.value = false;
    }
  });
};
</script>

<style lang="scss" scoped>
.objection-form {
  box-sizing: border-box;
  width: 100%;
  padding: 20px 0;
  background: #f5f8fd;
}

.objection-form__card {
  box-sizing: border-box;
  width: 1550px;
  max-width: calc(100% - 48px);
  min-height: 944px;
  margin: 0 auto;
  padding: 25px;
  border-radius: 12px;
  background: #ffffff;
}

.objection-form__inner {
  width: fit-content;
  max-width: 100%;
  margin: 0 auto;
}

.objection-form__title {
  display: flex;
  gap: 8px;
  width: 100%;
  margin: 0 0 32px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-size: 20px;
  font-weight: 500;
  color: #000000;
  line-height: 27px;
}

.objection-form__title-bar {
  flex-shrink: 0;
  width: 3px;
  height: 22px;
  border-radius: 0;
  background: #177fff;
}

.objection-form__body {
  :deep(.el-form-item) {
    margin-bottom: 24px;
    align-items: center;
  }

  :deep(.el-form-item__label) {
    font-size: 14px;
    color: #262626;
    line-height: 23px;
    text-align: right;
    font-style: normal;
    justify-content: flex-end !important;
  }

  :deep(.objection-form__item-top) {
    align-items: flex-start;
    .el-form-item__label {
      height: auto;
      line-height: 22px;
      padding-top: 12px;
    }
  }

  :deep(.el-form-item__content) {
    flex: none;
    width: 580px;
    max-width: 100%;
    line-height: normal;
  }

  :deep(.el-input),
  :deep(.el-textarea),
  .objection-form__upload,
  :deep(.upload-list) {
    width: 100%;
  }

  :deep(.el-input__wrapper) {
    min-height: 44px;
    border-radius: 8px;
    background: #f7f8fa;
    box-shadow: none;
  }

  :deep(.el-input__inner) {
    font-size: 14px;
  }
}

.objection-form__textarea {
  :deep(.el-textarea__inner) {
    height: 120px;
    padding: 12px 16px;
    font-size: 14px;
    border-radius: 8px;
    background: #f7f8fa;
    box-shadow: none;
    resize: none;
  }
}

.objection-form__upload {
  :deep(.el-upload) {
    width: 100%;
  }

  :deep(.el-upload-dragger) {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 162px;
    border: 1px dashed #d8d8d8;
    border-radius: 8px;
    background: #fafafa;

    &:hover {
      border-color: #177fff;
      background: rgba(23, 127, 255, 0.05);
    }
  }
}

.objection-form__upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.objection-form__upload-icon {
  width: 48px;
  height: 48px;
  margin-bottom: 12px;
  object-fit: contain;
}

.objection-form__upload-text {
  color: #262626;
  font-size: 16px;
  line-height: 22px;
}

.objection-form__upload-tip {
  margin-top: 8px;
  color: #999999;
  font-size: 12px;
  line-height: 1.4;
}

.objection-form__footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
  margin-top: 48px;
}

.objection-form__btn-cancel,
.objection-form__btn-submit {
  min-width: 140px;
  height: 44px;
  font-size: 16px;
  border-radius: 8px;
}

.objection-form__btn-cancel {
  color: #177fff;
  border-color: #177fff;
  background: #ffffff;
}
</style>
