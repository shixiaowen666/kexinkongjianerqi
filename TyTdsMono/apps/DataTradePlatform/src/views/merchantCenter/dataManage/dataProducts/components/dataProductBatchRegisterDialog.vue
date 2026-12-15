<!--
  标题：         dataProductBatchRegisterDialog.vue
  功能：         卖方数据产品批量登记弹窗
  说明：         上传 xlsx 至 data-trade/data-product/manage/batch-submit
  当前版本：     1.0
  创建人：       yaolei
  创建信息：     Created on 2026-12-04
-->
<template>
  <el-dialog
    v-model="visible"
    width="640px"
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
      <div class="batch-register-tip">请先下载模板，按模板说明填写数据产品信息后上传。处理结果将通过系统消息通知您。</div>

      <div class="template-download">
        <a class="template-download-link" :href="templateUrl" download>下载导入模板</a>
      </div>

      <div class="upload-area">
        <drag-file-upload
          :auto-upload="false"
          :file-type="['xlsx']"
          :file-size="10"
          drag-text="点击或拖拽文件到此处上传"
          @file-change="handleFileChange"
          @removed="handleFileRemoved"
        />
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain :disabled="submitting" @click="visible = false">取消</el-button>
        <el-button type="primary" :disabled="!selectedFile" :loading="submitting" @click="handleConfirm">确认登记</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="DataProductBatchRegisterDialog">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { importSellerDataProductBatch } from '@/api/dataManagement/dataProducts';

const emit = defineEmits<{
  success: [];
}>();

const visible = ref(false);
const submitting = ref(false);
const selectedFile = ref<File | null>(null);

const templateUrl = `${import.meta.env.VITE_APP_CONTEXT_PATH}数据产品批量登记导入模板.xlsx`;

const open = () => {
  selectedFile.value = null;
  visible.value = true;
};

const handleFileChange = (file: File) => {
  selectedFile.value = file;
};

const handleFileRemoved = () => {
  selectedFile.value = null;
};

const handleConfirm = async () => {
  if (!selectedFile.value) {
    ElMessage.warning('请先上传模板文件');
    return;
  }
  submitting.value = true;
  try {
    await importSellerDataProductBatch(selectedFile.value);
    ElMessage.success('批量登记已提交，处理结果将通过系统消息通知您');
    visible.value = false;
    emit('success');
  } finally {
    submitting.value = false;
  }
};

const handleClosed = () => {
  selectedFile.value = null;
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.dialog-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;

  &__bar {
    width: 3px;
    height: 16px;
    background: var(--el-color-primary);
    border-radius: 2px;
  }
}

.batch-register-tip {
  margin-bottom: 16px;
  font-size: 14px;
  line-height: 22px;
  color: #606266;
}

.template-download {
  margin-bottom: 16px;
}

.template-download-link {
  color: var(--el-color-primary);
  cursor: pointer;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

.upload-area {
  :deep(.drag-file-upload) {
    width: 100%;
  }
}
</style>