<!--
  标题：         PersonBasicInfoEdit.vue
  功能：         个人身份基础信息编辑
  当前版本：     1.0
  创建信息：     Created by  姚磊 on 2026-07-25
  修改记录：     7-25 姚磊 新增个人身份基础信息编辑页面
  修改人：       郭旭东
  修改时间：     2026-09-04
  修改内容：     身份证有效期对齐个人认证：起止日期 + 超 46 岁可勾选「长期」
  修改时间：     2026-09-15
  修改内容：     证件号码按 trade_certtype 分类型校验（公民身份证/护照/军官证）
  修改时间：     2026-10-20
  修改内容：     提交前增加身份证二要素核验，核验不通过不调用更新接口
 -->

<template>
  <div class="detail-page-layout person-basic-edit">
    <div v-loading="loading" class="detail-page-body">
      <div class="edit-card">
        <div class="card-title">个人身份基础信息</div>
        <el-form ref="formRef" :model="formData" :rules="rules" label-position="top" class="edit-form no-form-label-tooltip">
          <el-row :gutter="24">
            <el-col :span="8">
              <el-form-item label="证件类型" prop="certType" required>
                <el-select
                  v-model="formData.certType"
                  placeholder="请选择证件类型"
                  clearable
                  class="w-full"
                  :disabled="certTypeDisabled"
                  @change="handleCertTypeChange"
                >
                  <el-option v-for="item in trade_certtype" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="证件照片" required>
            <div class="id-photo-uploads">
              <el-form-item prop="certFrontUrl" class="id-photo-field">
                <ImageUploadField
                  :model-value="formData.certFrontUrl"
                  variant="id-front"
                  preview-alt="证件人像面"
                  @update:model-value="updateImageField('certFrontUrl', $event)"
                />
              </el-form-item>
              <el-form-item prop="certBackUrl" class="id-photo-field">
                <ImageUploadField
                  :model-value="formData.certBackUrl"
                  variant="id-back"
                  preview-alt="证件国徽面"
                  @update:model-value="updateImageField('certBackUrl', $event)"
                />
              </el-form-item>
            </div>
          </el-form-item>

          <div class="form-row">
            <el-form-item label="姓名" prop="realName" required>
              <el-input v-model="formData.realName" placeholder="请输入姓名" />
            </el-form-item>
            <el-form-item label="证件号码" prop="certNo" required>
              <el-input v-model="formData.certNo" v-no-chinese placeholder="请输入证件号码" maxlength="18" :disabled="!certNoEditable" />
            </el-form-item>
            <el-form-item label="手机号" prop="phonenumber" required>
              <el-input v-model="formData.phonenumber" placeholder="请输入手机号" maxlength="11" />
            </el-form-item>
          </div>

          <div class="form-row">
            <el-form-item label="身份证有效期" prop="certValidStart" required>
              <div class="cert-valid-wrap">
                <div class="cert-valid-range">
                  <el-date-picker
                    :model-value="formData.certValidStart || ''"
                    type="date"
                    placeholder="请选择起始时间"
                    value-format="YYYY-MM-DD"
                    class="cert-valid-date"
                    @update:model-value="updateCertValidStart"
                  />
                  <span class="cert-valid-sep">~</span>
                  <el-date-picker
                    :model-value="isLongTermChecked ? '' : formData.certValidEnd || ''"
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
            <el-form-item label="联系地址" prop="contactAddress">
              <el-input v-model="formData.contactAddress" placeholder="请输入联系地址" />
            </el-form-item>
            <el-form-item label="电子邮箱" prop="email">
              <el-input v-model="formData.email" placeholder="请输入电子邮箱" />
            </el-form-item>
          </div>

          <div class="form-row">
            <el-form-item label="个人认证方式" prop="authMethod" required>
              <el-select v-model="formData.authMethod" placeholder="请选择个人认证方式" clearable class="w-full">
                <el-option v-for="item in dt_person_auth_method" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </div>
        </el-form>
      </div>
    </div>
    <div class="detail-page-footer">
      <el-button type="primary" plain @click="handleBack">取消</el-button>
      <el-button type="primary" :loading="submitting || verifying" @click="handleSubmit">提交</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import ImageUploadField from '@/views/accountVerification/components/imageUploadField.vue';
import { getCurrentUserIdentity, updatePersonBasicInfo } from '@/api/userCenter/myIdentity';
import type { PersonBasicInfoUpdatePayload } from '@/api/userCenter/myIdentity/types';
import { createOptionalEmailRules, createPersonRealNameRules, MAINLAND_ID_CARD_PATTERN } from '@/utils/accountVerification/formRules';
import { ensurePersonIdentityVerified } from '@/utils/accountVerification/identityVerify';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { trade_certtype, dt_person_auth_method } = toRefs<any>(proxy?.useDict('trade_certtype', 'dt_person_auth_method'));

const formRef = ref<FormInstance>();
const loading = ref(false);
const submitting = ref(false);
/** 身份核验中（二要素核验） */
const verifying = ref(false);
/** 切换证件类型后才可改证件号码 */
const certNoEditable = ref(false);
/** 回显时的原始证件类型 / 证件号码 */
const initialCertType = ref('');
const initialCertNo = ref('');
/** 个人身份：已存在证件类型时不允许更改 */
const certTypeDisabled = computed(() => Boolean(initialCertType.value));

const formData = reactive({
  applyId: '' as string | number,
  certType: '',
  certFrontUrl: '',
  certBackUrl: '',
  realName: '',
  certNo: '',
  phonenumber: '',
  certValidStart: '',
  certValidEnd: '',
  certValidLongTerm: '0',
  contactAddress: '',
  email: '',
  authMethod: ''
});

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
  const age = getAgeFromCertNo(formData.certNo || '');
  return age != null && age > 46;
});

/** 是否勾选长期（仅超过 46 岁时可选；兼容 '1' / 1） */
const isLongTermChecked = computed(() => {
  if (!isOverAge46.value) {
    return false;
  }
  return formData.certValidLongTerm === '1' || String(formData.certValidLongTerm) === '1';
});

/** 未超过 46 岁时清除长期标记 */
watch(isOverAge46, (overAge46) => {
  if (!overAge46 && formData.certValidLongTerm === '1') {
    formData.certValidLongTerm = '0';
  }
});

/** 回显长期标记：兼容 flag / 空结束日 / 9999 哨兵 */
const resolveCertValidLongTermFlag = (apply: {
  certValidLongTerm?: string | number | boolean | null;
  certValidStart?: string | null;
  certValidEnd?: string | null;
}): '1' | '0' => {
  const flag = apply.certValidLongTerm;
  if (flag === '1' || flag === 1 || flag === true || String(flag) === '1') {
    return '1';
  }
  const start = String(apply.certValidStart ?? '').trim();
  const end = String(apply.certValidEnd ?? '').trim();
  if (start && (!end || end.startsWith('9999') || end.includes('长期'))) {
    return '1';
  }
  return '0';
};

const updateCertValidStart = (value: string | null) => {
  formData.certValidStart = value || '';
  formRef.value?.validateField('certValidStart');
};

const updateCertValidEnd = (value: string | null) => {
  if (isLongTermChecked.value) {
    return;
  }
  formData.certValidEnd = value || '';
  formData.certValidLongTerm = '0';
  formRef.value?.validateField('certValidStart');
};

/** 勾选「长期」仅禁用到期日，不清空已选日期 */
const updateCertValidLongTerm = (checked: boolean | string | number) => {
  const isLongTerm = checked === true || checked === '1' || checked === 1;
  formData.certValidLongTerm = isLongTerm ? '1' : '0';
  formRef.value?.validateField('certValidStart');
};

/** 证件类型切换：清空证件号码并允许重新输入；切回原类型则恢复 */
const handleCertTypeChange = (value: string | number | null) => {
  if (String(value ?? '') === String(initialCertType.value)) {
    formData.certNo = initialCertNo.value;
    certNoEditable.value = false;
    formRef.value?.clearValidate('certNo');
    return;
  }
  formData.certNo = '';
  certNoEditable.value = true;
  formRef.value?.clearValidate('certNo');
};

const rules: FormRules = {
  certType: [{ required: true, message: '请选择证件类型', trigger: 'change' }],
  certFrontUrl: [{ required: true, message: '请上传证件人像面', trigger: 'change' }],
  certBackUrl: [{ required: true, message: '请上传证件国徽面', trigger: 'change' }],
  realName: createPersonRealNameRules(),
  certNo: [{ required: true, message: '请输入证件号码', trigger: 'blur' }],
  phonenumber: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  certValidStart: [
    { required: true, message: '请选择起始时间', trigger: 'change' },
    {
      validator: (_rule, _value, callback) => {
        if (!formData.certValidStart) {
          callback(new Error('请选择起始时间'));
          return;
        }
        const isLong = formData.certValidLongTerm === '1' || String(formData.certValidLongTerm) === '1';
        if (!isLong && !formData.certValidEnd) {
          callback(new Error('请选择到期时间'));
          return;
        }
        callback();
      },
      trigger: 'change'
    }
  ],
  email: createOptionalEmailRules(),
  authMethod: [{ required: true, message: '请选择个人认证方式', trigger: 'change' }]
};

const updateImageField = (field: 'certFrontUrl' | 'certBackUrl', value: string) => {
  formData[field] = value ?? '';
  formRef.value?.validateField(field);
};

const loadDetail = async () => {
  loading.value = true;
  try {
    const res = await getCurrentUserIdentity();
    const identity = res?.data ?? res;
    const p = identity?.personApply || {};
    formData.applyId = p.applyId ?? '';
    formData.certType = p.certType ?? '';
    formData.certFrontUrl = p.certFrontUrl ?? '';
    formData.certBackUrl = p.certBackUrl ?? '';
    formData.realName = p.realName ?? '';
    formData.certNo = p.certNo ?? '';
    formData.phonenumber = p.phonenumber ?? '';
    formData.certValidStart = p.certValidStart ? String(p.certValidStart).slice(0, 10) : '';
    formData.certValidEnd = p.certValidEnd ? String(p.certValidEnd).slice(0, 10) : '';
    formData.certValidLongTerm = resolveCertValidLongTermFlag(p);
    formData.contactAddress = p.contactAddress ?? '';
    formData.email = p.email ?? '';
    formData.authMethod = p.authMethod ?? '';
    initialCertType.value = formData.certType;
    initialCertNo.value = formData.certNo;
    certNoEditable.value = false;
  } catch {
    ElMessage.warning('加载失败');
  } finally {
    loading.value = false;
  }
};

const handleBack = () => router.push('/userMyIdentity');

const handleSubmit = async () => {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  if (!formData.certFrontUrl || !formData.certBackUrl) {
    ElMessage.warning('请上传证件人像面和国徽面');
    return;
  }
  if (formData.applyId === '' || formData.applyId == null) {
    ElMessage.warning('缺少申请主键');
    return;
  }
  // 提交前先做姓名 + 证件号码二要素核验，不通过不更新
  verifying.value = true;
  let verified = false;
  try {
    verified = await ensurePersonIdentityVerified({
      name: formData.realName,
      idCard: formData.certNo,
      certType: formData.certType
    });
  } finally {
    verifying.value = false;
  }
  if (!verified) {
    return;
  }

  const isLong = formData.certValidLongTerm === '1';
  const payload: PersonBasicInfoUpdatePayload = {
    applyId: formData.applyId,
    certType: formData.certType,
    certFrontUrl: formData.certFrontUrl,
    certBackUrl: formData.certBackUrl,
    realName: formData.realName,
    certNo: formData.certNo,
    phonenumber: formData.phonenumber,
    certValidStart: formData.certValidStart,
    certValidEnd: isLong ? '' : formData.certValidEnd,
    certValidLongTerm: isLong ? '1' : '0',
    contactAddress: formData.contactAddress,
    email: formData.email,
    authMethod: formData.authMethod
  };
  submitting.value = true;
  try {
    await updatePersonBasicInfo(payload);
    ElMessage.success('提交成功');
    handleBack();
  } finally {
    submitting.value = false;
  }
};

onMounted(loadDetail);
</script>

<style scoped lang="scss">
.person-basic-edit {
  .edit-card {
    background: #fff;
    border-radius: 8px;
    padding: 24px 32px;
  }
}
.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 20px;
}
.edit-form :deep(.el-form-item) {
  margin-bottom: 20px;
}
.w-full {
  width: 100%;
}
.form-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  column-gap: 40px;
}
.id-photo-uploads {
  display: flex;
  gap: 35px;
}
.id-photo-field {
  margin-bottom: 0;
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
</style>
