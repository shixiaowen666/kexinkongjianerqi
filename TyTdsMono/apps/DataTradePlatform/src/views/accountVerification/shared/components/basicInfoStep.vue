<!--
  标题：      basicInfoStep.vue（shared）
  功能：      认证向导第 1 步 — 基本信息（个人/企业共用实现）
  说明：      选择业务身份（个人/法人）与推荐人（客户经理，支持多选）。
                 对应步骤：个人第 1 步、企业第 1 步；各自主体目录下的 basicInfoStep 为薄包装传入 identityValue/Label。
                 关键依赖：GET /user/customerManagers、useStepFormValidation、individualFormTypes/enterpriseFormTypes 的 basicInfo 段。
                 业务规则：businessIdentity 由父包装写死 personal / legal_person；referrerUserId 必填多选（string[]，与选项 userId 一致），
                 提交时逗号拼接为字符串；选项来自接口 nickName/userName。
  开发信息：   Created by 郭旭东 2026-07-02；注释补充 2026-07-27；2026-08-07 推荐人改多选（userId 为 string）
  修改信息:
              2026-11-17 推荐人调整为非必填 -yaolei
-->
<template>
  <div class="basic-info-step">
    <el-form ref="formRef" :model="formModel" :rules="rules" label-position="top" class="step-form">
      <div class="basic-info-fields">
        <el-form-item label="业务身份" prop="businessIdentity" required class="basic-info-field">
          <el-radio-group v-model="formModel.businessIdentity" class="business-identity-group">
            <el-radio :label="identityValue">{{ identityLabel }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="推荐人" prop="referrerUserId" class="basic-info-field">
          <el-select
            v-model="formModel.referrerUserId"
            placeholder="请选择"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            :loading="recommenderLoading"
            class="form-field-sm"
          >
            <el-option
              v-for="item in recommenderOptions"
              :key="item.userId"
              :label="item.nickName?.trim() || item.userName?.trim() || `用户${item.userId}`"
              :value="item.userId"
            />
          </el-select>
        </el-form-item>
      </div>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { to as tos } from 'await-to-js';
import type { FormInstance, FormRules } from 'element-plus';
import { listRecommenderOptions } from '@/api/accountVerification';
import type { CustomerManagerVO } from '@/api/accountVerification/types';
import type { VerificationBasicInfoForm, VerificationStepExpose } from '@/api/accountVerification/sharedFormTypes';
import { useStepFormValidation } from '@/views/accountVerification/composables/useStepFormValidation';

const props = defineProps<{
  modelValue: VerificationBasicInfoForm;
  /** 写入 businessIdentity 的字典值，如 personal / legal_person */
  identityValue: string;
  /** 业务身份单选项展示文案，如「个人」「法人」 */
  identityLabel: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: VerificationBasicInfoForm];
}>();

const formRef = ref<FormInstance>();
const { validate } = useStepFormValidation(formRef);
/** 推荐人列表直接使用接口返回的客户经理字段 */
const recommenderOptions = ref<CustomerManagerVO[]>([]);
const recommenderLoading = ref(false);

const formModel = computed({
  get: () => props.modelValue,
  set: (value: VerificationBasicInfoForm) => emit('update:modelValue', value)
});

/** 加载推荐人下拉数据（GET /user/customerManagers） */
const fetchRecommenderOptions = async () => {
  recommenderLoading.value = true;
  const [err, res] = await tos(listRecommenderOptions());
  recommenderLoading.value = false;
  if (!err && Array.isArray(res?.data)) {
    recommenderOptions.value = res.data;
  }
};

onMounted(() => {
  fetchRecommenderOptions();
});

const rules: FormRules = {
  businessIdentity: [{ required: true, message: '请选择业务身份', trigger: 'change' }]
};

defineExpose<VerificationStepExpose>({
  validate // 供 individual/enterprise index 的 stepRef.validate() 调用
});
</script>

<style lang="scss" scoped>
.basic-info-step {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  width: 100%;
}

.step-form {
  width: 280px;

  :deep(.el-form-item__label) {
    padding-bottom: 8px;
    color: #606266;
    font-size: 14px;
    line-height: 22px;
  }

  :deep(.el-form-item) {
    margin-bottom: 0;
    width: 100%;
  }

  :deep(.el-form-item.is-required:not(.is-no-asterisk) > .el-form-item__label::before) {
    margin-right: 4px;
  }
}

.basic-info-fields {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 24px;
}

.basic-info-field {
  width: 100%;
}

.business-identity-group {
  display: flex;
  align-items: center;
  min-height: 32px;

  :deep(.el-radio) {
    height: 32px;
    margin-right: 0;
  }

  :deep(.el-radio__label) {
    color: #303133;
    font-size: 14px;
  }
}

.form-field-sm {
  width: 100%;

  :deep(.el-select__wrapper) {
    min-height: 32px;
  }
}
</style>
