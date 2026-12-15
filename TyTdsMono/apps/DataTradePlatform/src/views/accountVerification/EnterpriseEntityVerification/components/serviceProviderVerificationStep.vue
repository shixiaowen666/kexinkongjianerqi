<!--
  标题：      serviceProviderVerificationStep.vue（企业）
  功能：      企业认证服务商材料区（嵌入合并后的「身份认证」步）
  说明：      服务商类型（字典 dt_service_type）+ 能力/信用/其他证明文件；与承诺函步不同，无交易/安全双承诺函。
                 关键依赖：commitmentFileUpload、createUploadedDocRule、字典 dt_service_type。
                 业务规则：otherFile 非必填；企业合并身份步内可隐藏「注册业务身份」；grid 为类型单行 + 三列上传。
                 capabilityProofFile/creditProofFile 为 UploadedDocFileValue（ossId）。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27；2026-08-07 支持 grid 布局
  修改记录：   2026-10-12 服务商类型改为多选
-->
<template>
  <div ref="stepRootRef" class="service-provider-step form-label-full" :class="{ 'is-grid': isGridLayout }">
    <div v-if="materialTitle" class="material-section-title">{{ materialTitle }}</div>
    <el-form ref="formRef" :model="formModel" :rules="rules" label-position="top" class="step-form">
      <el-form-item v-if="showRegisteredIdentity" label="注册业务身份" prop="registeredBusinessIdentity" required class="commitment-form-item">
        <el-select v-model="formModel.registeredBusinessIdentity" disabled class="form-field-full">
          <el-option label="我是数据服务商" value="service_provider" />
        </el-select>
      </el-form-item>

      <el-form-item label="服务商类型" prop="dtServiceType" required class="commitment-form-item service-type-item">
        <el-select
          v-model="formModel.dtServiceType"
          placeholder="请选择服务商类型"
          clearable
          multiple
          collapse-tags
          collapse-tags-tooltip
          class="form-field-full"
        >
          <el-option v-for="item in dt_service_type" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>

      <div v-if="isGridLayout" class="fields-row fields-row--3">
        <el-form-item label="数据服务能力证明文件" prop="capabilityProofFile" required class="commitment-form-item upload-field-item">
          <CommitmentFileUpload
            :model-value="formModel.capabilityProofFile"
            :box-width="368"
            :drag-text="uploadDragText"
            @update:model-value="(value) => updateField('capabilityProofFile', value)"
          />
        </el-form-item>
        <el-form-item label="信用证明文件" prop="creditProofFile" required class="commitment-form-item upload-field-item">
          <CommitmentFileUpload
            :model-value="formModel.creditProofFile"
            :box-width="368"
            :drag-text="uploadDragText"
            @update:model-value="(value) => updateField('creditProofFile', value)"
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
          @click.prevent="handleTemplateDownload('service_provider')"
        >
          认证指南模板下载
        </a>
      </div>
      <template v-else>
        <el-form-item label="数据服务能力证明文件" prop="capabilityProofFile" required class="commitment-form-item">
          <CommitmentFileUpload
            :model-value="formModel.capabilityProofFile"
            :drag-text="uploadDragText"
            @update:model-value="(value) => updateField('capabilityProofFile', value)"
          />
        </el-form-item>

        <el-form-item label="信用证明文件" prop="creditProofFile" required class="commitment-form-item">
          <CommitmentFileUpload
            :model-value="formModel.creditProofFile"
            :drag-text="uploadDragText"
            @update:model-value="(value) => updateField('creditProofFile', value)"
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
          <a class="template-download-link" href="javascript:void(0)" @click.prevent="handleTemplateDownload('service_provider')">
            认证指南模板下载
          </a>
        </el-form-item>
      </template>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import type { ComponentInternalInstance } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import CommitmentFileUpload from '@/views/accountVerification/components/commitmentFileUpload.vue';
import { useFormLabelFull } from '@/views/accountVerification/composables/useFormLabelFull';
import { useStepFormValidation } from '@/views/accountVerification/composables/useStepFormValidation';
import type { UploadedDocFileValue, VerificationStepExpose } from '@/api/accountVerification/sharedFormTypes';
import { createUploadedDocRule } from '@/utils/accountVerification/formRules';
import { handleTemplateDownload } from '@/utils/accountVerification/templateDownload';
import type { EnterpriseServiceProviderVerificationForm } from '@/api/accountVerification/enterpriseFormTypes';

const props = withDefaults(
  defineProps<{
    modelValue: EnterpriseServiceProviderVerificationForm;
    /** 是否展示「注册业务身份」只读项 */
    showRegisteredIdentity?: boolean;
    /** 材料区块标题，如「服务商认证材料」 */
    materialTitle?: string;
    /** stack=单列；grid=类型单行 + 三列上传 */
    layoutMode?: 'stack' | 'grid';
  }>(),
  {
    showRegisteredIdentity: true,
    materialTitle: '',
    layoutMode: 'stack'
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: EnterpriseServiceProviderVerificationForm];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 服务商类型字典，提交字段 dtServiceType */
const { dt_service_type } = toRefs<any>(proxy?.useDict('dt_service_type'));

const formRef = ref<FormInstance>();
const stepRootRef = ref<HTMLElement>();
const { validate, revalidateFieldAfterUpload } = useStepFormValidation(formRef);

useFormLabelFull(stepRootRef);

const isGridLayout = computed(() => props.layoutMode === 'grid');
const uploadDragText = computed(() => (isGridLayout.value ? '点击添加文件' : '点击或将文件拖拽到这里上传'));

/** 固定注册身份为 service_provider，与后端身份枚举一致 */
onMounted(() => {
  if (props.modelValue.registeredBusinessIdentity !== 'service_provider') {
    emit('update:modelValue', {
      ...props.modelValue,
      registeredBusinessIdentity: 'service_provider'
    });
  }
});

const formModel = computed({
  get: () => props.modelValue,
  set: (value: EnterpriseServiceProviderVerificationForm) => emit('update:modelValue', value)
});

const updateField = async (field: 'capabilityProofFile' | 'creditProofFile' | 'otherFile', value: UploadedDocFileValue) => {
  emit('update:modelValue', { ...props.modelValue, [field]: value });
  await revalidateFieldAfterUpload(field);
};

const rules: FormRules = {
  registeredBusinessIdentity: [{ required: true, message: '请选择注册业务身份', trigger: 'change' }],
  dtServiceType: [
    {
      type: 'array',
      required: true,
      min: 1,
      message: '请选择服务商类型',
      trigger: 'change'
    }
  ],
  capabilityProofFile: [createUploadedDocRule('请上传数据服务能力证明文件')],
  creditProofFile: [createUploadedDocRule('请上传信用证明文件')]
};

defineExpose<VerificationStepExpose>({
  validate
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/accountVerification/step-form.scss' as stepForm;

.service-provider-step {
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

    .service-type-item {
      width: 368px;
      max-width: 100%;
      margin-bottom: 24px;

      :deep(.el-select__wrapper) {
        min-height: 36px;
        background-color: #f3f4f5;
      }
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

  &--3 {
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
