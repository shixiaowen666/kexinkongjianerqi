<!--
  标题：         dataResourceBatchRegisterDialog.vue
  功能：         卖方数据资源批量登记弹窗（下载模板 + 上传 xlsx 导入）
  说明：         支持下载批量登记模板、拖拽/选择 xlsx 文件上传；
  当前版本：     1.0
  创建人：       yaolei
  创建信息：     Created on 2026-12-03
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
        <span>数据资源 批量登记</span>
      </div>
    </template>

    <div class="batch-register-body">
      <div class="batch-register-tip">请先下载模板，按模板说明填写数据资源信息后上传。单次最多导入 30 条数据，处理结果将通过系统消息通知您。</div>

      <!-- 下载导入模板（本窗口直接下载，不新开窗口） -->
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

<script setup lang="ts" name="DataResourceBatchRegisterDialog">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { importSellerDataResourceBatch } from '@/api/dataManagement/dataResources';

const emit = defineEmits<{
  success: [];
}>();

const visible = ref(false);
const submitting = ref(false);
const selectedFile = ref<File | null>(null);

/** 下载导入模板地址（public 静态文件，<a download> 本窗口直接下载） */
const templateUrl = `${import.meta.env.VITE_APP_CONTEXT_PATH}数据资源批量登记导入模板.xlsx`;

/** 打开弹窗 */
const open = () => {
  selectedFile.value = null;
  visible.value = true;
};

const handleFileChange = (file: File) => {
  selectedFile.value = file;
};

/** 移除文件：清空选中文件 */
const handleFileRemoved = () => {
  selectedFile.value = null;
};

/** 确认登记：以 FormData 文件二进制流提交，成功后关闭并回传 success */
const handleConfirm = async () => {
  if (!selectedFile.value) {
    ElMessage.warning('请先上传模板文件');
    return;
  }
  submitting.value = true;
  try {
    await importSellerDataResourceBatch(selectedFile.value);
    ElMessage.success('批量登记已提交，处理结果将通过系统消息通知您');
    visible.value = false;
    emit('success');
  } catch {
    // 错误提示由全局请求拦截器处理
  } finally {
    submitting.value = false;
  }
};

/** 弹窗关闭后重置状态 */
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
  color: #111827;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}

.dialog-title__bar {
  width: 3px;
  height: 16px;
  background: #177fff;
  border-radius: 1px;
}

.batch-register-body {
  padding: 0 4px;
}

.batch-register-tip {
  margin-bottom: 8px;
  font-size: 14px;
  color: #606266;
  line-height: 22px;
}

.template-download {
  display: flex;
  justify-content: center;
  margin-bottom: 16px;
}

.template-download-link {
  color: #177fff;
  font-size: 14px;
  text-decoration: none;
  cursor: pointer;

  &:hover {
    opacity: 0.85;
  }
}

.upload-area {
  width: 100%;

  :deep(.drag-file-upload) {
    max-width: 100%;
  }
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
