<!--
  标题: objection.vue
  功能: 提异议页面（公示入口）
  说明: 对公示中的数据产权提出异议
  当前版本: 1.0
  开发信息: Created by 李春雷 2026-07-22
  修改记录：
  修改人：       沈鑫
  -  2026-12-15：浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
-->
<template>
  <div class="objection-page">
    <div class="objection-page__inner">
      <el-card class="form-card">
        <div class="section-title">提异议</div>
        <el-form ref="formRef" :model="form" :rules="rules" class="objection-form" label-width="112px">
          <el-form-item label="异议人" prop="objector">
            <el-input v-model="form.objector" maxlength="50" placeholder="请输入异议人" clearable />
          </el-form-item>
          <el-form-item label="联系电话" prop="phone">
            <el-input v-model="form.phone" maxlength="11" placeholder="请输入联系电话" clearable />
          </el-form-item>
          <el-form-item label="异议说明" prop="disputeDesc">
            <el-input
              v-model="form.disputeDesc"
              type="textarea"
              placeholder="请输入说明异议原因、诉求及相关依据"
              maxlength="500"
              show-word-limit
              class="dispute-desc-textarea"
            />
          </el-form-item>
          <el-form-item label="证明材料" prop="materials" class="upload-form-item">
            <DragFileUpload
              v-model="evidenceOssId"
              class="attachment-upload"
              :file-type="['doc', 'docx', 'pdf', 'rar', 'zip', 'jpg']"
              :file-size="10"
              drag-text="点击或将文件拖拽到这里上传"
              @uploaded="handleEvidenceUploaded"
              @removed="handleEvidenceRemoved"
            />
          </el-form-item>
          <div class="form-actions">
            <el-button type="primary" :loading="submitting" @click="handleSubmit">提交异议</el-button>
            <el-button class="cancel-btn" @click="handleCancel">取消</el-button>
          </div>
        </el-form>
      </el-card>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { reactive, ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { submitObjection } from '@/api/portal/publicity';
import DragFileUpload from '@/components/DragFileUpload/index.vue';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';

const router = useRouter();
const route = useRoute();
const formRef = ref<FormInstance>();
const submitting = ref(false);

const publicityId = (route.query.publicityId as string) || ''; // 公示ID
const objectionType = (route.query.type as string) === 'dataProduct' ? '2' : '1'; // 异议类型：2-数据产品异议，1-数据产权异议

/** 证明材料 ossId（DragFileUpload v-model，单文件） */
const evidenceOssId = ref('');

interface EvidenceFile {
  ossId: string;
  fileName: string;
  fileUrl: string;
}

const form = reactive({
  objector: '',
  phone: '',
  disputeDesc: '',
  fileList: [] as EvidenceFile[]
});

const rules = reactive<FormRules>({
  objector: [{ required: true, message: '请输入异议人', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1\d{10}$/, message: '请输入正确的手机号码', trigger: 'blur' }
  ],
  disputeDesc: [{ required: true, message: '请输入说明异议原因、诉求及相关依据', trigger: 'blur' }],
  materials: [
    {
      required: true,
      validator: (_rule, _value, callback) => {
        if (form.fileList.length === 0) {
          callback(new Error('请上传证明材料'));
          return;
        }
        callback();
      },
      trigger: 'change'
    }
  ]
});

// 证明材料上传成功：同步到 form.fileList，供提交使用
const handleEvidenceUploaded = (data: DragFileUploadResult) => {
  form.fileList = [
    {
      ossId: data.ossId,
      fileName: data.fileName,
      fileUrl: data.url
    }
  ];
  formRef.value?.validateField('materials');
};

// 证明材料删除
const handleEvidenceRemoved = () => {
  form.fileList = [];
  formRef.value?.validateField('materials');
};

// 取消操作
const handleCancel = () => {
  router.push('/publicity');
};

// 提交操作
const handleSubmit = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return;
    if (!publicityId) {
      ElMessage.warning('缺少公示信息，请从公示列表进入');
      return;
    }
    submitting.value = true;
    try {
      await submitObjection(publicityId, {
        objectionType,
        publicityId,
        objectorName: form.objector,
        contactPhone: form.phone,
        objectionContent: form.disputeDesc,
        evidenceOssIds: form.fileList.map((f) => f.ossId).join(',')
      });
      ElMessage.success('提交成功');
      router.push('/publicity');
    } catch {
      ElMessage.error('提交失败，请稍后重试');
    } finally {
      submitting.value = false;
    }
  });
};
</script>

<style lang="scss" scoped>
.objection-page {
  min-height: calc(100vh - 70px);
  box-sizing: border-box;
  padding: 24px;
  background: #f8f5fe;

  &__inner {
    width: 100%;
    max-width: 1550px;
    margin: 0 auto;
  }
}

.form-card {
  border: 0 !important;
  border-radius: 8px;
  box-shadow: none;

  :deep(.el-card__body) {
    padding: 32px 24px 40px;
  }
}

.section-title {
  position: relative;
  margin: 0 0 30px;
  padding-left: 12px;
  font-size: 20px;
  font-weight: 600;
  color: #262626;
  line-height: 1.4;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: 4px;
    height: 18px;
    border-radius: 2px;
    background: var(--el-color-primary);
    transform: translateY(-50%);
  }
}

// ==================== 表单 ====================
.objection-form {
  width: min(100%, 720px);
  margin: 0 auto;

  :deep(.el-form-item) {
    margin-bottom: 18px;
    align-items: flex-start;
  }

  :deep(.el-form-item__label) {
    min-height: 36px;
    padding-right: 16px;
    font-weight: 400;
    color: #262626;
    line-height: 36px;
  }

  :deep(.el-input),
  :deep(.el-textarea) {
    width: 100%;
  }

  :deep(.el-input__wrapper) {
    min-height: 36px;
    background-color: #f7f8fa;
    box-shadow: 0 0 0 1px #f8f5fe inset;

    &.is-focus {
      box-shadow: 0 0 0 1px var(--el-color-primary) inset;
    }
  }

  :deep(.el-input__inner) {
    text-align: left;
  }
}

.dispute-desc-textarea {
  :deep(.el-textarea__inner) {
    min-height: 116px !important;
    padding: 10px 12px;
    border: none;
    background-color: #f7f8fa;
    box-shadow: 0 0 0 1px #f8f5fe inset;
    resize: vertical;

    &:focus {
      box-shadow: 0 0 0 1px var(--el-color-primary) inset;
    }
  }
}

// ==================== 上传区域 ====================
.upload-form-item {
  :deep(.el-form-item__content) {
    display: block;
    min-width: 0;
    line-height: normal;
  }
}

.attachment-upload {
  width: 100%;
}

// ==================== 操作按钮 ====================
.form-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 28px;

  :deep(.el-button) {
    min-width: 104px;
    height: 38px;
    padding: 0 28px;
    border-radius: 6px;
  }
}

.cancel-btn {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);

  &:hover,
  &:focus {
    border-color: var(--el-color-primary);
    background: color-mix(in srgb, var(--el-color-primary) 8%, #fff);
    color: var(--el-color-primary);
  }
}

// ==================== 响应式 ====================
@media (max-width: 768px) {
  .objection-page {
    padding: 16px;
  }

  .form-card {
    :deep(.el-card__body) {
      padding: 24px 16px 30px;
    }
  }

  .objection-form {
    :deep(.el-form-item) {
      display: block;
    }

    :deep(.el-form-item__label) {
      justify-content: flex-start;
      width: 100% !important;
      padding-right: 0;
      margin-bottom: 6px;
    }

    :deep(.el-form-item__content) {
      margin-left: 0 !important;
    }
  }

  .form-actions {
    flex-direction: column;

    :deep(.el-button) {
      width: 100%;
      margin-left: 0;
    }
  }
}
</style>
