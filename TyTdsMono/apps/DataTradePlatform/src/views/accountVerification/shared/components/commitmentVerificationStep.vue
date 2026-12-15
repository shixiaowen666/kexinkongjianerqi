<!--
  标题：      commitmentVerificationStep.vue（shared）
  功能：      身份承诺函认证步（使用方 / 提供方）
  说明：      注册业务身份（只读）+ 数据交易承诺函 + 数据安全承诺书上传。
                 对应步骤：个人第 3 步（使用方，单列）；企业合并身份认证步（grid 两列上传）。
                 关键依赖：commitmentFileUpload、createUploadedDocRule、templateDownload（认证指南模版）。
                 业务规则：registeredBusinessIdentity 挂载时与 identityOption 对齐；文件字段为 UploadedDocFileValue（ossId）；
                 企业合并身份认证步内可隐藏「注册业务身份」，仅展示材料上传。
  开发信息：   Created by 郭旭东 2026-07-02；注释补充 2026-07-27；2026-08-07 支持 grid 布局
-->
<template>
  <div ref="stepRootRef" class="commitment-verification-step form-label-full" :class="{ 'is-grid': isGridLayout }">
    <div v-if="materialTitle" class="material-section-title">{{ materialTitle }}</div>
    <el-form ref="formRef" :model="formModel" :rules="rules" label-position="top" class="step-form">
      <el-form-item v-if="showRegisteredIdentity" label="注册业务身份" prop="registeredBusinessIdentity" required class="commitment-form-item">
        <el-select v-model="formModel.registeredBusinessIdentity" disabled class="form-field-full">
          <el-option :label="identityOption.label" :value="identityOption.value" />
        </el-select>
      </el-form-item>

      <div v-if="isGridLayout" class="fields-row fields-row--2">
        <el-form-item :label="`数据交易承诺函-${commitmentSuffix}`" prop="tradeCommitmentUrl" required class="commitment-form-item upload-field-item">
          <CommitmentFileUpload
            :model-value="formModel.tradeCommitmentUrl"
            :box-width="368"
            :drag-text="uploadDragText"
            @update:model-value="(value) => updateField('tradeCommitmentUrl', value)"
          />
        </el-form-item>
        <el-form-item
          :label="`数据安全承诺书-${commitmentSuffix}`"
          prop="securityCommitmentUrl"
          required
          class="commitment-form-item upload-field-item"
        >
          <CommitmentFileUpload
            :model-value="formModel.securityCommitmentUrl"
            :box-width="368"
            :drag-text="uploadDragText"
            @update:model-value="(value) => updateField('securityCommitmentUrl', value)"
          />
        </el-form-item>
        <el-form-item label="其他文件" prop="otherFile" class="commitment-form-item upload-field-item">
          <CommitmentFileUpload
            :model-value="formModel.otherFile"
            :box-width="368"
            :drag-text="uploadDragText"
            @update:model-value="(value) => updateField('otherFile', value)"
          />
        </el-form-item>
        <a
          class="template-download-link template-download-link--inline"
          href="javascript:void(0)"
          @click.prevent="handleTemplateDownload(guideTemplate)"
        >
          认证指南模板下载
        </a>
      </div>
      <template v-else>
        <el-form-item :label="`数据交易承诺函-${commitmentSuffix}`" prop="tradeCommitmentUrl" required class="commitment-form-item">
          <CommitmentFileUpload
            :model-value="formModel.tradeCommitmentUrl"
            :drag-text="uploadDragText"
            @update:model-value="(value) => updateField('tradeCommitmentUrl', value)"
          />
        </el-form-item>
        <el-form-item :label="`数据安全承诺书-${commitmentSuffix}`" prop="securityCommitmentUrl" required class="commitment-form-item">
          <CommitmentFileUpload
            :model-value="formModel.securityCommitmentUrl"
            :drag-text="uploadDragText"
            @update:model-value="(value) => updateField('securityCommitmentUrl', value)"
          />
        </el-form-item>
        <el-form-item label="其他文件" prop="otherFile" class="commitment-form-item">
          <CommitmentFileUpload
            :model-value="formModel.otherFile"
            :drag-text="uploadDragText"
            @update:model-value="(value) => updateField('otherFile', value)"
          />
        </el-form-item>
        <el-form-item class="template-download-item">
          <a class="template-download-link" href="javascript:void(0)" @click.prevent="handleTemplateDownload(guideTemplate)"> 认证指南模板下载 </a>
        </el-form-item>
      </template>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';
import CommitmentFileUpload from '@/views/accountVerification/components/commitmentFileUpload.vue';
import { useFormLabelFull } from '@/views/accountVerification/composables/useFormLabelFull';
import { useStepFormValidation } from '@/views/accountVerification/composables/useStepFormValidation';
import type { CommitmentVerificationForm, UploadedDocFileValue, VerificationStepExpose } from '@/api/accountVerification/sharedFormTypes';
import { createUploadedDocRule } from '@/utils/accountVerification/formRules';
import { handleTemplateDownload, type VerificationGuideTemplateType } from '@/utils/accountVerification/templateDownload';

const props = withDefaults(
  defineProps<{
    modelValue: CommitmentVerificationForm;
    identityOption: { label: string; value: string };
    /** 承诺函 label 后缀，如「使用方」「提供方」 */
    commitmentSuffix: string;
    /** 认证指南模版类型 */
    guideTemplate: VerificationGuideTemplateType;
    /** 是否展示「注册业务身份」只读项（个人认证保留，企业合并步隐藏） */
    showRegisteredIdentity?: boolean;
    /** 材料区块标题，如「使用方认证材料」 */
    materialTitle?: string;
    /** stack=个人单列居中；grid=企业两列上传 */
    layoutMode?: 'stack' | 'grid';
  }>(),
  {
    showRegisteredIdentity: true,
    materialTitle: '',
    layoutMode: 'stack'
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: CommitmentVerificationForm];
}>();

const formRef = ref<FormInstance>();
const stepRootRef = ref<HTMLElement>();
const { validate, revalidateFieldAfterUpload } = useStepFormValidation(formRef);

useFormLabelFull(stepRootRef);

const isGridLayout = computed(() => props.layoutMode === 'grid');
const uploadDragText = computed(() => (isGridLayout.value ? '点击添加文件' : '点击或将文件拖拽到这里上传'));

/** 保证注册业务身份与当前步（使用方 user / 提供方 provider）一致，避免草稿或切换步后字段错位 */
onMounted(() => {
  if (props.modelValue.registeredBusinessIdentity !== props.identityOption.value) {
    emit('update:modelValue', {
      ...props.modelValue,
      registeredBusinessIdentity: props.identityOption.value
    });
  }
});

const formModel = computed({
  get: () => props.modelValue,
  set: (value: CommitmentVerificationForm) => emit('update:modelValue', value)
});

const updateField = async (field: 'tradeCommitmentUrl' | 'securityCommitmentUrl' | 'otherFile', value: UploadedDocFileValue) => {
  emit('update:modelValue', { ...props.modelValue, [field]: value });
  await revalidateFieldAfterUpload(field);
};

/** createUploadedDocRule 校验已上传对象含有效 ossId，而非空字符串 */
const rules: FormRules = {
  registeredBusinessIdentity: [{ required: true, message: '请选择注册业务身份', trigger: 'change' }],
  tradeCommitmentUrl: [createUploadedDocRule('请上传数据交易承诺函')],
  securityCommitmentUrl: [createUploadedDocRule('请上传数据安全承诺书')]
};

defineExpose<VerificationStepExpose>({
  validate
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/accountVerification/step-form.scss' as stepForm;

.commitment-verification-step {
  @include stepForm.verification-commitment-step;
  flex-direction: column;
  align-items: center;

  &.is-grid {
    align-items: stretch;

    .step-form {
      width: 100%;
      max-width: none;
    }

    :deep(.el-form-item__label) {
      padding-bottom: 8px;
      color: #262626;
      font-size: 14px;
      font-weight: 400;
      line-height: 22px;
      white-space: nowrap;
    }

    .commitment-form-item {
      margin-bottom: 8px;
    }

    .upload-field-item {
      width: 368px;
      max-width: 100%;
      margin-bottom: 8px;
    }

    :deep(.commitment-upload-field) {
      width: 368px;
      max-width: 100%;
    }

    /* 仅空态拖拽区按蓝湖尺寸；已上传后的「重新上传」条保持公共组件原样式 */
    :deep(.file-upload:not(.is-uploaded) .el-upload-dragger) {
      height: 164px;
      border-radius: 4px;
      border-color: #e5e6eb;
      background-color: #f7f8fa;
    }

    :deep(.file-upload:not(.is-uploaded) .upload-drag-icon) {
      width: 28px;
      height: 23px;
      margin-bottom: 8px;
    }

    :deep(.file-upload:not(.is-uploaded) .upload-text) {
      color: #262626;
      font-size: 14px;
      line-height: 22px;
    }

    :deep(.file-upload:not(.is-uploaded) .upload-tip) {
      margin-top: 4px;
      color: #999;
      font-size: 12px;
      line-height: 18px;
    }

    .fields-row {
      align-items: flex-end;
      margin-bottom: 24px;

      .upload-field-item {
        margin-bottom: 0;
      }
    }

    .template-download-link--inline {
      flex-shrink: 0;
      margin-bottom: 0;
      color: #177fff;
      font-size: 14px;
      font-weight: 600;
      line-height: 24px;
      white-space: nowrap;
      text-decoration: none;
    }
  }

  &:not(.is-grid) .step-form {
    @include stepForm.verification-commitment-form;
  }
}

.material-section-title {
  position: relative;
  width: 100%;
  margin: 0 0 12px;
  padding-left: 10px;
  color: #333;
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;

  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 3px;
    height: 18px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

.step-form {
  width: 100%;
}

.fields-row {
  width: 100%;

  &--2 {
    display: flex;
    flex-wrap: wrap;
    gap: 24px;
  }
}

.commitment-form-item {
  margin-bottom: 24px;

  :deep(.el-form-item__content) {
    width: 100%;
  }
}

.form-field-full {
  width: 100%;

  :deep(.el-select__wrapper) {
    min-height: 32px;
  }

  @include stepForm.verification-disabled-select;
}

@include stepForm.verification-template-download;
</style>
