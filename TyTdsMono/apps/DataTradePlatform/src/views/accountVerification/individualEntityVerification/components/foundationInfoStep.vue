<!--
  标题：      foundationInfoStep.vue（个人）
  功能：      个人认证第 2 步 — 个人身份基本信息
  说明：      证件、实名信息、联系方式、个人认证方式；字段与 POST /personAuthApply 的 person 段对齐。
                 关键依赖：imageUploadField（certFrontUrl/certBackUrl 存 ossId）、useFormLabelFull、userStore 手机号回填。
                 业务规则：certType 取字典 trade_certtype（0 公民身份证 / 1 护照 / 2 军官证）；
                 证件号码按证件类型分别校验大陆常用格式；
                 身份证有效期为起止日期；超过 46 岁显示「长期」，勾选仅禁用到期日（不清空）；
                 提交长期时不传 certValidEnd；authMethod 取字典 dt_person_auth_method。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27
  修改记录：
  修改人：        郭旭东
    -  2026-08-14：文本输入框输入时即时去掉全部空格
    -  2026-09-03：个人认证方式改用字典 dt_personauth_method
    -  2026-09-04：电子邮箱改为非必填，仅填写时校验格式
    -  2026-09-04：证件类型与下方三列输入框统一为 form-row--three，保证同列等宽
    -  2026-09-04：三列间距缩小以加宽输入框/选择框展示空间
    -  2026-09-09：姓名禁止数字/特殊字符；邮箱禁止汉字
    -  2026-09-10：证件号码失焦且格式校验通过后，调用 checkCreditCode 校验主体是否已存在（弹窗与企业信用代码一致）
    -  2026-09-15：证件号码按 trade_certtype 分类型校验（公民身份证/护照/军官证）
    -  2026-09-15：切换证件类型时，证件号码为空不触发必填校验
    -  2026-09-23：证件号重复校验改为 GET /user/checkCertNo
    -  2026-10-20：个人认证方式字典由 dt_personauth_method 改为 dt_person_auth_method（个人认证专用字典）
    -  2026-10-20：个人认证方式字典就绪后，若未填则默认选中第一项（不覆盖草稿/回填值）
-->
<template>
  <div ref="stepRootRef" class="foundation-info-step form-label-full">
    <el-form ref="formRef" :model="formModel" :rules="rules" label-position="top" class="step-form">
      <div class="form-row form-row--three">
        <el-form-item label="证件类型" prop="certType" required>
          <el-select v-model="formModel.certType" placeholder="请选择证件类型" clearable class="form-field-full" @change="handleCertTypeChange">
            <el-option v-for="item in trade_certtype" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </div>

      <el-form-item label="证件照片" required class="id-photo-group">
        <div class="id-photo-uploads">
          <el-form-item prop="certFrontUrl" class="id-photo-field">
            <ImageUploadField
              :model-value="formModel.certFrontUrl"
              variant="id-front"
              preview-alt="证件人像面"
              @update:model-value="(value) => updateImageField('certFrontUrl', value)"
            />
          </el-form-item>
          <el-form-item prop="certBackUrl" class="id-photo-field">
            <ImageUploadField
              :model-value="formModel.certBackUrl"
              variant="id-back"
              preview-alt="证件国徽面"
              @update:model-value="(value) => updateImageField('certBackUrl', value)"
            />
          </el-form-item>
        </div>
      </el-form-item>

      <div class="form-row form-row--three">
        <el-form-item label="姓名" prop="realName" required>
          <el-input :model-value="formModel.realName" placeholder="请输入姓名" @update:model-value="setRealName" />
        </el-form-item>
        <el-form-item label="证件号码" prop="certNo" required>
          <el-input
            :model-value="formModel.certNo"
            placeholder="请输入证件号码"
            :maxlength="certNoMaxLength"
            @update:model-value="setCertNo"
            @blur="handleCertNoBlur"
          />
        </el-form-item>
        <el-form-item label="手机号" prop="phonenumber" required>
          <el-input
            :model-value="formModel.phonenumber"
            placeholder="请输入手机号"
            maxlength="11"
            disabled
            @update:model-value="(v) => setNoSpaceField('phonenumber', v)"
          />
        </el-form-item>
      </div>

      <div class="form-row form-row--three">
        <el-form-item label="身份证有效期" prop="certValidStart" required>
          <div class="cert-valid-wrap">
            <div class="cert-valid-range">
              <el-date-picker
                :model-value="formModel.certValidStart || ''"
                type="date"
                placeholder="请选择起始时间"
                value-format="YYYY-MM-DD"
                class="cert-valid-date"
                @update:model-value="updateCertValidStart"
              />
              <span class="cert-valid-sep">~</span>
              <el-date-picker
                :model-value="isLongTermChecked ? '' : formModel.certValidEnd || ''"
                type="date"
                :placeholder="isLongTermChecked ? '长期' : '到期时间'"
                value-format="YYYY-MM-DD"
                class="cert-valid-date"
                :disabled="isLongTermChecked"
                @update:model-value="updateCertValidEnd"
              />
            </div>
            <el-checkbox v-if="isOverAge46" :model-value="isLongTermChecked" @update:model-value="updateCertValidLongTerm">长期</el-checkbox>
          </div>
        </el-form-item>
        <el-form-item label="联系地址" prop="contactAddress" required>
          <el-input
            :model-value="formModel.contactAddress"
            placeholder="请输入联系地址"
            @update:model-value="(v) => setNoSpaceField('contactAddress', v)"
          />
        </el-form-item>
        <el-form-item label="电子邮箱" prop="email" :required="false">
          <el-input :model-value="formModel.email" placeholder="请输入电子邮箱" @update:model-value="setEmail" />
        </el-form-item>
      </div>

      <div class="form-row form-row--three">
        <el-form-item label="个人认证方式" prop="authMethod" required>
          <el-select v-model="formModel.authMethod" placeholder="请选择个人认证方式" clearable class="form-field-full">
            <el-option v-for="item in dt_person_auth_method" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </div>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import type { ComponentInternalInstance } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { useUserStore } from '@/store/modules/user';
import ImageUploadField from '@/views/accountVerification/components/imageUploadField.vue';
import { useFormLabelFull } from '@/views/accountVerification/composables/useFormLabelFull';
import { useStepFormValidation } from '@/views/accountVerification/composables/useStepFormValidation';
import type { VerificationStepExpose } from '@/api/accountVerification/sharedFormTypes';
import type { IndividualFoundationInfoForm } from '@/api/accountVerification/individualFormTypes';
import {
  CERT_NO_MAX_LENGTH,
  CHINESE_CHAR_PATTERN,
  MAINLAND_ID_CARD_PATTERN,
  TRADE_CERT_TYPE,
  createOptionalEmailRules,
  createPersonCertNoRules,
  createPersonRealNameRules,
  isValidCertNoByType
} from '@/utils/accountVerification/formRules';
import { ensureCertNoCanProceed } from '@/utils/accountVerification/creditCodeVerify';

/** 姓名非法字符：数字、空白以外的特殊符号（保留中文、间隔号、英文字母） */
const REAL_NAME_INVALID_PATTERN = /[^\u4e00-\u9fff·•a-zA-Z]/g;

const props = defineProps<{
  modelValue: IndividualFoundationInfoForm;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: IndividualFoundationInfoForm];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 证件类型、个人认证方式 — 与后端字典 code 一致 */
const { trade_certtype, dt_person_auth_method } = toRefs<any>(proxy?.useDict('trade_certtype', 'dt_person_auth_method'));
const userStore = useUserStore();
const formRef = ref<FormInstance>();
const stepRootRef = ref<HTMLElement>();

const formModel = computed({
  get: () => props.modelValue,
  set: (value: IndividualFoundationInfoForm) => emit('update:modelValue', value)
});

/** 字典加载完成后，个人认证方式未填则默认选中第一项（不覆盖草稿/回填值） */
watch(
  () => dt_person_auth_method.value,
  (dict) => {
    if (!props.modelValue.authMethod && Array.isArray(dict) && dict.length > 0) {
      emit('update:modelValue', { ...props.modelValue, authMethod: String(dict[0].value) });
    }
  },
  { immediate: true }
);

/** 证件号码 maxlength：按证件类型切换 */
const certNoMaxLength = computed(() => {
  const type = String(props.modelValue.certType || '');
  return CERT_NO_MAX_LENGTH[type] ?? 18;
});

const { validate, revalidateFieldAfterUpload } = useStepFormValidation(formRef);

/** 证件号远程校验：避免同值重复请求、并发请求 */
const certNoRemoteChecking = ref(false);
const lastRemoteCheckedCertNo = ref('');

/** 输入时空格即时去掉 */
const setNoSpaceField = <K extends keyof IndividualFoundationInfoForm>(key: K, value: string) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [key]: String(value ?? '').replace(/\s/g, '')
  });
};

/**
 * 证件号码：去空格；身份证末位 x→X；护照字母转大写；变更后清空远程校验缓存
 */
const setCertNo = (value: string) => {
  const certType = String(props.modelValue.certType || '');
  let next = String(value ?? '').replace(/\s/g, '');
  if (certType === TRADE_CERT_TYPE.ID_CARD) {
    next = next.replace(/x$/i, 'X');
  } else if (certType === TRADE_CERT_TYPE.PASSPORT) {
    next = next.toUpperCase();
  }
  const maxLen = CERT_NO_MAX_LENGTH[certType] ?? 18;
  if (next.length > maxLen) {
    next = next.slice(0, maxLen);
  }
  if (next !== lastRemoteCheckedCertNo.value) {
    lastRemoteCheckedCertNo.value = '';
  }
  emit('update:modelValue', {
    ...props.modelValue,
    certNo: next
  });
};

/**
 * 切换证件类型：有号码时才按新规则复核格式；无号码不触发必填校验
 */
const handleCertTypeChange = async () => {
  lastRemoteCheckedCertNo.value = '';
  const certType = String(props.modelValue.certType || '');
  const maxLen = CERT_NO_MAX_LENGTH[certType] ?? 18;
  let certNo = String(props.modelValue.certNo || '');
  if (certType === TRADE_CERT_TYPE.PASSPORT) {
    certNo = certNo.toUpperCase();
  }
  if (certNo.length > maxLen) {
    certNo = certNo.slice(0, maxLen);
  }
  if (certNo !== props.modelValue.certNo) {
    emit('update:modelValue', { ...props.modelValue, certNo });
  }
  await nextTick();
  if (!certNo.trim()) {
    formRef.value?.clearValidate('certNo');
    return;
  }
  formRef.value?.validateField('certNo').catch(() => undefined);
};

/**
 * 证件号码失焦：仅公民身份证在本地规则通过后再调 checkCertNo
 */
const handleCertNoBlur = async () => {
  const certType = String(props.modelValue.certType || '');
  const certNo = String(props.modelValue.certNo || '').trim();
  if (certType !== TRADE_CERT_TYPE.ID_CARD) {
    return;
  }
  if (!certNo || !isValidCertNoByType(certType, certNo)) {
    return;
  }
  if (certNoRemoteChecking.value || certNo === lastRemoteCheckedCertNo.value) {
    return;
  }

  if (formRef.value) {
    try {
      await formRef.value.validateField('certNo');
    } catch {
      return;
    }
  }

  certNoRemoteChecking.value = true;
  try {
    const requestCertNo = certNo;
    const canProceed = await ensureCertNoCanProceed(requestCertNo);
    // 失焦后又改过号码，丢弃本次结果
    if (String(props.modelValue.certNo || '').trim() !== requestCertNo) {
      return;
    }
    // 无论占用与否都缓存，避免同一号码反复弹窗 / 打接口
    lastRemoteCheckedCertNo.value = requestCertNo;
    if (!canProceed) {
      return;
    }
  } finally {
    certNoRemoteChecking.value = false;
  }
};

/** 姓名：去空格，并过滤数字与特殊字符 */
const setRealName = (value: string) => {
  emit('update:modelValue', {
    ...props.modelValue,
    realName: String(value ?? '')
      .replace(/\s/g, '')
      .replace(REAL_NAME_INVALID_PATTERN, '')
  });
};

/** 邮箱：去空格，并过滤汉字 */
const setEmail = (value: string) => {
  emit('update:modelValue', {
    ...props.modelValue,
    email: String(value ?? '')
      .replace(/\s/g, '')
      .replace(CHINESE_CHAR_PATTERN, '')
  });
};

useFormLabelFull(stepRootRef);

/**
 * 从 18 位身份证号解析周岁年龄；号码无效时返回 null
 */
const getAgeFromCertNo = (certNo: string): number | null => {
  if (!MAINLAND_ID_CARD_PATTERN.test(certNo)) {
    return null;
  }
  const year = Number(certNo.slice(6, 10));
  const month = Number(certNo.slice(10, 12));
  const day = Number(certNo.slice(12, 14));
  const birth = new Date(year, month - 1, day);
  if (Number.isNaN(birth.getTime())) {
    return null;
  }

  const now = new Date();
  let age = now.getFullYear() - year;
  const monthDay = now.getMonth() * 100 + now.getDate();
  const birthMonthDay = (month - 1) * 100 + day;
  if (monthDay < birthMonthDay) {
    age -= 1;
  }
  return age;
};

/** 证件号对应年龄是否超过 46 岁（>46） */
const isOverAge46 = computed(() => {
  const age = getAgeFromCertNo(props.modelValue.certNo || '');
  return age != null && age > 46;
});

/** 是否勾选长期（仅超过 46 岁时可选；兼容 '1' / 1） */
const isLongTermChecked = computed(() => {
  if (!isOverAge46.value) {
    return false;
  }
  const flag = props.modelValue.certValidLongTerm as string | boolean | undefined;
  return flag === '1' || flag === true || String(flag) === '1';
});

/** 未超过 46 岁时清除长期标记 */
watch(isOverAge46, (overAge46) => {
  const flag = props.modelValue.certValidLongTerm;
  const isLong = flag === '1' || String(flag) === '1';
  if (!overAge46 && isLong) {
    emit('update:modelValue', {
      ...props.modelValue,
      certValidLongTerm: '0'
    });
  }
});

/** 手机号优先沿用草稿/已填值，否则用 getInfo 返回的 phonenumber 回填 */
const fillPhonenumberFromUserInfo = async () => {
  if (props.modelValue.phonenumber) {
    return;
  }

  let phone = userStore.phonenumber;
  if (!phone) {
    try {
      await userStore.getInfo();
      phone = userStore.phonenumber;
    } catch {
      return;
    }
  }

  if (!phone) {
    return;
  }

  emit('update:modelValue', { ...props.modelValue, phonenumber: phone });
};

onMounted(() => {
  fillPhonenumberFromUserInfo();
});

/** 勾选「长期」仅禁用到期日，不清空已选日期 */
const updateCertValidStart = (value: string | null) => {
  emit('update:modelValue', {
    ...props.modelValue,
    certValidStart: value || ''
  });
};

const updateCertValidEnd = (value: string | null) => {
  if (isLongTermChecked.value) {
    return;
  }
  emit('update:modelValue', {
    ...props.modelValue,
    certValidEnd: value || '',
    certValidLongTerm: '0'
  });
};

const updateCertValidLongTerm = (checked: boolean | string | number) => {
  const isLongTerm = checked === true || checked === '1' || checked === 1;
  emit('update:modelValue', {
    ...props.modelValue,
    certValidLongTerm: isLongTerm ? '1' : '0'
    // 不改动 certValidEnd：取消勾选后仍保留原到期日
  });
};

const rules: FormRules = {
  certType: [{ required: true, message: '请选择证件类型', trigger: 'change' }],
  certFrontUrl: [{ required: true, message: '请上传证件人像面' }],
  certBackUrl: [{ required: true, message: '请上传证件国徽面' }],
  realName: createPersonRealNameRules(),
  certNo: createPersonCertNoRules(() => props.modelValue.certType),
  phonenumber: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  certValidStart: [
    { required: true, message: '请选择起始时间', trigger: 'change' },
    {
      validator: (_rule, _value, callback) => {
        if (!props.modelValue.certValidStart) {
          callback(new Error('请选择起始时间'));
          return;
        }
        // 未勾选长期时，到期日必填
        const longFlag = props.modelValue.certValidLongTerm;
        const isLong = longFlag === '1' || String(longFlag) === '1';
        if (!isLong && !props.modelValue.certValidEnd) {
          callback(new Error('请选择到期时间'));
          return;
        }
        callback();
      },
      trigger: 'change'
    }
  ],
  contactAddress: [{ required: true, message: '请输入联系地址', trigger: 'blur' }],
  email: createOptionalEmailRules(),
  authMethod: [{ required: true, message: '请选择个人认证方式', trigger: 'change' }]
};

const updateImageField = async (field: 'certFrontUrl' | 'certBackUrl', value: string) => {
  emit('update:modelValue', { ...props.modelValue, [field]: value });
  await revalidateFieldAfterUpload(field);
};

defineExpose<VerificationStepExpose>({
  validate
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/accountVerification/step-form.scss' as stepForm;

.foundation-info-step {
  @include stepForm.verification-foundation-step;
}

.step-form {
  width: 100%;
  min-width: 0;

  :deep(.el-form-item) {
    margin-bottom: 20px;
  }
}

.form-field-sm {
  width: 280px;
}

.form-field-full {
  width: 100%;
}

.cert-valid-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.cert-valid-range {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.cert-valid-date {
  flex: 1;
  min-width: 0;
  width: 100%;
}

.cert-valid-sep {
  flex-shrink: 0;
  color: #909399;
}

.form-row--three {
  @include stepForm.verification-form-row-three;
}

@include stepForm.verification-id-photo-group;
</style>
