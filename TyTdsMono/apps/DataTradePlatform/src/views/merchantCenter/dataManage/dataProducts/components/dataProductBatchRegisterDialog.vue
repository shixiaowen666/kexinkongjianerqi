<!--
  标题：         dataProductBatchRegisterDialog.vue
  功能：         卖方数据产品批量登记弹窗
  说明：         仅产品清单 Excel 为本地 File 随 batch-submit 提交；数据样例/声明/图标先 OSS 上传，提交 ossId（同身份开通 DragFileUpload）
  当前版本：     1.1
  创建人：       yaolei
  创建信息：     Created on 2026-12-04
  修改记录：
  -  2026-12-11：模板下载改 public/templates ASCII 路径 + Blob 下载，避免测试环境中文静态路径命中 SPA 空白页
  -  2026-12-11：弹窗样式与数据资源批量登记对齐
  -  2026-12-11：补齐批量登记公共附件入参（数据样例/声明/产品图标）
  -  2026-12-11：弹窗加宽、表单项标签可换行，减轻紧凑感
  -  2026-12-11：Excel 删除后重建上传区，避免误报最多 1 个
  -  2026-12-15：合法合规、数据来源声明模板改 public/templates ASCII 静态下载
  -  2026-12-15：明确仅 Excel 不走 OSS；其余附件默认 auto-upload 上传后提交 ossId
-->
<template>
  <el-dialog
    v-model="visible"
    width="860px"
    class="batch-register-dialog"
    align-center
    :close-on-click-modal="false"
    destroy-on-close
    @closed="handleClosed"
  >
    <template #header>
      <div class="dialog-title">
        <span class="dialog-title__bar"></span>
        <span>数据产品 批量登记</span>
      </div>
    </template>

    <div class="batch-register-body">
      <div class="batch-register-tip">
        请先下载模板，按模板说明填写数据产品信息后上传。单次最多导入 30
        条数据，处理结果将通过系统消息通知您。以下附件与图标将应用于本次批量导入的全部产品。
      </div>

      <div class="template-download">
        <a class="template-download-link" href="javascript:void(0)" @click.prevent="handleDownloadTemplate">下载导入模板</a>
      </div>

      <!-- 仅批量导入清单：本地 File，确认时 multipart 的 file 字段；不走 OSS -->
      <div class="upload-area batch-excel-upload">
        <drag-file-upload
          :key="excelUploadKey"
          :auto-upload="false"
          :file-type="['xlsx']"
          :file-size="10"
          drag-text="点击或拖拽文件到此处上传"
          @file-change="handleFileChange"
          @removed="handleFileRemoved"
        />
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-width="140px" class="batch-register-form no-form-label-tooltip">
        <el-form-item label="数据样例" prop="dataSampleOssId" required>
          <drag-file-upload
            v-model="form.dataSampleOssId"
            :auto-upload="true"
            :file-type="declareFileTypes"
            :file-size="1"
            drag-text="点击或将文件拖拽到这里上传"
            @uploaded="() => formRef?.validateField('dataSampleOssId')"
            @removed="() => formRef?.validateField('dataSampleOssId')"
          />
        </el-form-item>

        <el-form-item label="合法合规声明" prop="complianceAndLegalStatementOssId" required>
          <div class="declare-field-block">
            <drag-file-upload
              v-model="form.complianceAndLegalStatementOssId"
              :auto-upload="true"
              :file-type="declareFileTypes"
              :file-size="1"
              drag-text="点击或将文件拖拽到这里上传"
              @uploaded="() => formRef?.validateField('complianceAndLegalStatementOssId')"
              @removed="() => formRef?.validateField('complianceAndLegalStatementOssId')"
            />
            <el-button class="declare-template-btn" link type="primary" @click.stop="handleDownloadDeclareTemplate('compliance')">下载模板</el-button>
          </div>
        </el-form-item>

        <el-form-item label="数据来源声明" prop="dataSourceStatementOssId" required>
          <div class="declare-field-block">
            <drag-file-upload
              v-model="form.dataSourceStatementOssId"
              :auto-upload="true"
              :file-type="declareFileTypes"
              :file-size="1"
              drag-text="点击或将文件拖拽到这里上传"
              @uploaded="() => formRef?.validateField('dataSourceStatementOssId')"
              @removed="() => formRef?.validateField('dataSourceStatementOssId')"
            />
            <el-button class="declare-template-btn" link type="primary" @click.stop="handleDownloadDeclareTemplate('dataSource')">下载模板</el-button>
          </div>
        </el-form-item>

        <!-- 产品图标：OSS 上传后收集 ossId 列表，与单条登记产品图标一致 -->
        <el-form-item label="产品图标" prop="productImgOssIds">
          <el-upload
            v-model:file-list="productIconFileList"
            class="product-icon-uploader"
            list-type="picture-card"
            :action="uploadImgUrl"
            :headers="uploadHeaders"
            accept="image/jpeg,image/jpg,image/png"
            multiple
            :limit="5"
            :before-upload="beforeProductIconUpload"
            :on-success="handleProductIconSuccess"
            :on-remove="handleProductIconRemove"
            :on-exceed="() => ElMessage.warning('产品图标最多上传 5 张')"
          >
            <div class="product-icon-trigger">
              <el-icon><Plus /></el-icon>
              <span>选择图片</span>
            </div>
          </el-upload>
          <p class="field-tip">支持 jpg/png/jpeg，大小不超过 20M，最多上传 5 张</p>
        </el-form-item>
      </el-form>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain :disabled="submitting" @click="visible = false">取消</el-button>
        <el-button
          :key="canSubmit ? 'submit-ready' : 'submit-wait'"
          type="primary"
          :disabled="!canSubmit"
          :loading="submitting"
          @click="handleConfirm"
        >
          确认
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="DataProductBatchRegisterDialog">
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { ElMessage, type FormInstance, type FormRules, type UploadProps, type UploadUserFile } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { importSellerDataProductBatch } from '@/api/dataManagement/dataProducts';
import {
  downloadSellerDataProductDeclareTemplate,
  type SellerDataProductDeclareTemplateKey
} from '@/constants/sellerDataProductDeclareTemplates';
import { globalHeaders } from '@/utils/request';
import { downloadPublicStaticFile } from '@/utils/downloadPublicStaticFile';

const emit = defineEmits<{
  success: [];
}>();

const visible = ref(false);
const submitting = ref(false);
const selectedFile = ref<File | null>(null);
const formRef = ref<FormInstance>();
const productIconFileList = ref<UploadUserFile[]>([]);

const uploadImgUrl = `${import.meta.env.VITE_APP_BASE_API}/resource/oss/upload`;
const uploadHeaders = ref(globalHeaders());

const declareFileTypes = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'rar', '7z'];

const form = reactive({
  dataSampleOssId: '',
  complianceAndLegalStatementOssId: '',
  dataSourceStatementOssId: '',
  productImgOssIds: [] as string[]
});

const rules: FormRules = {
  dataSampleOssId: [{ required: true, message: '请上传数据样例', trigger: 'change' }],
  complianceAndLegalStatementOssId: [{ required: true, message: '请上传合法合规声明', trigger: 'change' }],
  dataSourceStatementOssId: [{ required: true, message: '请上传数据来源声明', trigger: 'change' }],
  productImgOssIds: [{ type: 'array', required: true, min: 1, message: '请上传产品图标', trigger: 'change' }]
};

const TEMPLATE_ASSET_PATH = 'templates/seller-data-product-batch-import-template.xlsx';
const TEMPLATE_DOWNLOAD_NAME = '数据产品批量登记导入模板.xlsx';

const getIconOssId = (item: UploadUserFile) => {
  const row = item as UploadUserFile & { ossId?: string; response?: { data?: { ossId?: string | number } } };
  if (row.ossId) return String(row.ossId);
  const fromRes = row.response?.data?.ossId;
  return fromRes != null && fromRes !== '' ? String(fromRes) : '';
};

const syncProductImgOssIds = () => {
  form.productImgOssIds = productIconFileList.value.map(getIconOssId).filter(Boolean);
};

watch(
  productIconFileList,
  () => {
    syncProductImgOssIds();
  },
  { deep: true }
);

const canSubmit = computed(() => {
  const hasExcel = !!selectedFile.value;
  const hasSample = !!form.dataSampleOssId;
  const hasCompliance = !!form.complianceAndLegalStatementOssId;
  const hasSource = !!form.dataSourceStatementOssId;
  const hasIcons = productIconFileList.value.some((item) => !!getIconOssId(item));
  return hasExcel && hasSample && hasCompliance && hasSource && hasIcons;
});

const handleDownloadTemplate = async () => {
  try {
    await downloadPublicStaticFile(TEMPLATE_ASSET_PATH, TEMPLATE_DOWNLOAD_NAME);
  } catch {
    ElMessage.error('模板下载失败，请刷新后重试或联系管理员');
  }
};

/** 合法合规、数据来源声明模板：public/templates ASCII 路径下载，避免发版后中文路径返回 HTML 空白文件 */
const handleDownloadDeclareTemplate = async (key: SellerDataProductDeclareTemplateKey) => {
  try {
    await downloadSellerDataProductDeclareTemplate(key);
  } catch {
    ElMessage.error('模板下载失败，请确认模板文件已部署或联系管理员');
  }
};

const beforeProductIconUpload: UploadProps['beforeUpload'] = (file) => {
  const isImage = ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type);
  if (!isImage) {
    ElMessage.error('产品图标仅支持 jpg/png/jpeg');
    return false;
  }
  if (file.size / 1024 / 1024 > 20) {
    ElMessage.error('产品图标大小不能超过 20MB');
    return false;
  }
  return true;
};

const handleProductIconSuccess: UploadProps['onSuccess'] = (res, uploadFile) => {
  const payload = res as { code?: number; msg?: string; data?: { ossId?: string | number; url?: string } };
  if (payload.code !== 200) {
    ElMessage.error(payload.msg || '产品图标上传失败');
    productIconFileList.value = productIconFileList.value.filter((item) => item.uid !== uploadFile.uid);
    return;
  }
  const ossId = payload.data?.ossId != null ? String(payload.data.ossId) : '';
  const target = uploadFile as UploadUserFile & { ossId?: string };
  target.ossId = ossId;
  if (payload.data?.url) target.url = payload.data.url;
  const listItem = productIconFileList.value.find((item) => item.uid === uploadFile.uid) as (UploadUserFile & { ossId?: string }) | undefined;
  if (listItem) listItem.ossId = ossId;
  nextTick(() => {
    syncProductImgOssIds();
    formRef.value?.validateField('productImgOssIds');
  });
};

const handleProductIconRemove: UploadProps['onRemove'] = (uploadFile) => {
  productIconFileList.value = productIconFileList.value.filter((item) => item.uid !== uploadFile.uid);
  nextTick(() => {
    syncProductImgOssIds();
    formRef.value?.validateField('productImgOssIds');
  });
};

/** 删除 Excel 后重建上传区，避免内部仍占 1 个名额 */
const excelUploadKey = ref(0);

const resetForm = () => {
  selectedFile.value = null;
  excelUploadKey.value += 1;
  form.dataSampleOssId = '';
  form.complianceAndLegalStatementOssId = '';
  form.dataSourceStatementOssId = '';
  form.productImgOssIds = [];
  productIconFileList.value = [];
  formRef.value?.clearValidate();
};

const open = () => {
  resetForm();
  visible.value = true;
};

const handleFileChange = (file: File) => {
  selectedFile.value = file;
};

const handleFileRemoved = () => {
  selectedFile.value = null;
  excelUploadKey.value += 1;
};

const handleConfirm = async () => {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  if (!selectedFile.value) {
    ElMessage.warning('请先上传产品清单');
    return;
  }
  syncProductImgOssIds();
  const ossPayload = {
    dataSampleOssId: String(form.dataSampleOssId || '').trim(),
    complianceAndLegalStatementOssId: String(form.complianceAndLegalStatementOssId || '').trim(),
    dataSourceStatementOssId: String(form.dataSourceStatementOssId || '').trim(),
    productImgOssIds: form.productImgOssIds.map((id) => String(id).trim()).filter(Boolean)
  };
  if (!ossPayload.dataSampleOssId || !ossPayload.complianceAndLegalStatementOssId || !ossPayload.dataSourceStatementOssId) {
    ElMessage.warning('请等待附件上传完成后再提交');
    return;
  }
  if (!ossPayload.productImgOssIds.length) {
    ElMessage.warning('请上传产品图标');
    return;
  }
  submitting.value = true;
  try {
    await importSellerDataProductBatch({
      file: selectedFile.value,
      ...ossPayload
    });
    ElMessage.success('批量登记已提交，处理结果将通过系统消息通知您');
    visible.value = false;
    emit('success');
  } finally {
    submitting.value = false;
  }
};

const handleClosed = () => {
  resetForm();
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.dialog-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #111827;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}

.dialog-title__bar {
  flex-shrink: 0;
  width: 3px;
  height: 16px;
  background: var(--el-color-primary, #177fff);
  border-radius: 1px;
}

.batch-register-dialog {
  :deep(.el-dialog__body) {
    padding-left: 28px;
    padding-right: 28px;
  }
}

.batch-register-body {
  padding: 0 8px;
  max-height: min(62vh, 520px);
  overflow-y: auto;
}

.batch-register-tip {
  margin-bottom: 12px;
  font-size: 14px;
  line-height: 22px;
  color: #606266;
}

.template-download {
  display: flex;
  justify-content: center;
  margin-bottom: 16px;
}

.template-download-link {
  font-size: 14px;
  color: var(--el-color-primary, #177fff);
  text-decoration: none;
  cursor: pointer;
  margin-left: 80px;

  &:hover {
    opacity: 0.85;
  }
}

.batch-excel-upload {
  width: 100%;
  max-width: 630px;
  margin: 20px 0 20px 140px;
}

.batch-register-form {
  margin-top: 4px;

  :deep(.el-form-item) {
    margin-bottom: 20px;
  }

  :deep(.el-form-item__label) {
    align-items: flex-start;
    height: auto;
    padding-right: 12px;
    line-height: 22px;
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
  }
}

.declare-field-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
}

.declare-template-btn {
  margin-top: 8px;
  padding: 0;
  height: auto;
}

.upload-area {
  width: 100%;

  :deep(.drag-file-upload) {
    width: 100%;
    max-width: 100%;
  }
}

.field-tip {
  margin: 6px 0 0;
  font-size: 12px;
  line-height: 18px;
  color: #909399;
}

.product-icon-uploader {
  :deep(.el-upload--picture-card) {
    width: 88px;
    height: 88px;
  }

  :deep(.el-upload-list__item) {
    width: 88px;
    height: 88px;
  }
}

.product-icon-trigger {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 12px;
  color: #606266;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;

  :deep(.el-button) {
    min-width: 88px;
    height: 36px;
    margin-left: 0;
  }
}
</style>
