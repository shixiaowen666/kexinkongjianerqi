<!--
  标题：         CompanyBasicInfoEdit.vue
  功能：         企业身份基础信息编辑
  当前版本：     1.0
  开发信息：     Created by  姚磊 on 2026-07-25
  修改记录：    7-26 姚磊 企业编辑接口联调
  修改人：       郭旭东
  修改时间：     2026-09-04
  修改内容：     营业期限对齐企业认证：起止日期 + 「长期」勾选
  修改人：       姚磊
  修改时间：     2026-09-22
  修改内容：     组织名称、经营范围、住所、注册资本增加输入字数上限
  修改时间：     2026-10-20
  修改内容：     提交前增加企业四要素核验，核验不通过不调用更新接口
  修改时间：     2026-10-21
  修改内容：     经营范围下移独占一行改为 textarea；营业期限占 1/3、住所占 2/3
修改人：       沈鑫
修改时间：     2026-12-16
修改内容：     可编辑表单控件背景恢复为白色（禁用项统一社会信用代码保持原底色）；可编辑控件增加灰色边框；修正禁用项统一社会信用代码被误覆盖为白底的问题
-->

<template>
  <div class="detail-page-layout company-basic-edit">
    <div v-loading="loading" class="detail-page-body">
      <div class="edit-card">
        <div class="card-title">企业身份基础信息</div>
        <el-form ref="formRef" :model="formData" :rules="rules" label-position="top" class="edit-form no-form-label-tooltip">
          <el-form-item label="营业执照" prop="businessLicenseUrl">
            <div class="license-upload">
              <ImageUploadField
                :model-value="formData.businessLicenseUrl"
                variant="license"
                preview-alt="营业执照"
                @update:model-value="updateImageField('businessLicenseUrl', $event)"
              />
              <div class="upload-tip">支持.png, .jpg等，大小为5MB以内</div>
            </div>
          </el-form-item>

          <div class="form-row">
            <el-form-item label="法人或其他组织名称" prop="orgName" required>
              <el-input v-model="formData.orgName" placeholder="请输入法人或其他组织名称" maxlength="20" />
            </el-form-item>
            <el-form-item label="统一社会信用代码" prop="creditCode" required>
              <el-input v-model="formData.creditCode" placeholder="请输入统一社会信用代码" maxlength="18" disabled class="credit-code-input" />
            </el-form-item>
            <el-form-item label="法人或其他组织类型" prop="orgType" required>
              <el-select v-model="formData.orgType" placeholder="请选择法人或其他组织类型" clearable class="w-full">
                <el-option v-for="item in dt_org_type" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </div>

          <div class="form-row form-row--two">
            <el-form-item label="营业期限" prop="businessTermStart" required>
              <div class="cert-valid-wrap">
                <div class="cert-valid-range">
                  <el-date-picker
                    :model-value="formData.businessTermStart || ''"
                    type="date"
                    placeholder="起始时间"
                    value-format="YYYY-MM-DD"
                    class="cert-valid-date"
                    :disabled-date="disableBusinessTermStartDate"
                    @update:model-value="updateBusinessTermStart"
                  />
                  <span class="cert-valid-sep">-</span>
                  <el-date-picker
                    :model-value="isBusinessTermLongTerm ? '' : formData.businessTermEnd || ''"
                    type="date"
                    :placeholder="isBusinessTermLongTerm ? '长期' : '到期时间'"
                    value-format="YYYY-MM-DD"
                    class="cert-valid-date"
                    :disabled="isBusinessTermLongTerm"
                    :disabled-date="disableBusinessTermEndDate"
                    @update:model-value="updateBusinessTermEnd"
                  />
                </div>
                <el-checkbox :model-value="isBusinessTermLongTerm" @update:model-value="updateBusinessTermLongTerm">长期</el-checkbox>
              </div>
            </el-form-item>
            <el-form-item label="住所" prop="registeredAddress" class="span-two">
              <el-input v-model="formData.registeredAddress" placeholder="请输入住所" maxlength="100" />
            </el-form-item>
          </div>

          <el-form-item label="经营范围" prop="businessScope">
            <el-input v-model="formData.businessScope" type="textarea" :rows="3" placeholder="请输入经营范围" maxlength="500" show-word-limit />
          </el-form-item>

          <div class="form-row">
            <el-form-item label="注册资本" prop="registeredCapital">
              <el-input v-model="formData.registeredCapital" placeholder="请输入注册资本" maxlength="10">
                <template #suffix>万元</template>
              </el-input>
            </el-form-item>
            <el-form-item label="成立日期" prop="establishDate">
              <el-date-picker v-model="formData.establishDate" type="date" placeholder="请选择成立日期" value-format="YYYY-MM-DD" class="w-full" />
            </el-form-item>
            <el-form-item label="行业类型" prop="industryTypeSmall">
              <el-cascader
                v-model="industryTypePath"
                :options="industryTypeCascaderOptions"
                :props="industryCascaderProps"
                placeholder="请选择行业类型"
                clearable
                filterable
                :loading="industryTypeLoading"
                class="w-full"
              />
            </el-form-item>
          </div>

          <el-form-item label="企业介绍" prop="companyText">
            <el-input v-model="formData.companyText" type="textarea" :rows="4" placeholder="请输入企业介绍" maxlength="500" show-word-limit />
          </el-form-item>

          <el-form-item label="法人证件照片">
            <div class="id-photo-uploads">
              <el-form-item prop="legalRepCertFrontUrl" class="id-photo-field">
                <ImageUploadField
                  :model-value="formData.legalRepCertFrontUrl"
                  variant="id-front"
                  preview-alt="证件人像面"
                  @update:model-value="updateImageField('legalRepCertFrontUrl', $event)"
                />
              </el-form-item>
              <el-form-item prop="legalRepCertBackUrl" class="id-photo-field">
                <ImageUploadField
                  :model-value="formData.legalRepCertBackUrl"
                  variant="id-back"
                  preview-alt="证件国徽面"
                  @update:model-value="updateImageField('legalRepCertBackUrl', $event)"
                />
              </el-form-item>
            </div>
          </el-form-item>

          <div class="form-row">
            <el-form-item label="法定代表人或负责人姓名" prop="legalRepName" required>
              <el-input v-model="formData.legalRepName" placeholder="请输入法定代表人或负责人姓名" />
            </el-form-item>
            <el-form-item label="法定代表人或负责人证件号" prop="legalRepCertNo" required>
              <el-input v-model="formData.legalRepCertNo" placeholder="请输入法定代表人或负责人证件号" maxlength="18" />
            </el-form-item>
            <el-form-item label="法定代表人或者负责人手机号" prop="legalRepPhone">
              <el-input v-model="formData.legalRepPhone" placeholder="请输入法定代表人或者负责人手机号" maxlength="11" />
            </el-form-item>
          </div>

          <div class="form-row">
            <el-form-item label="法定代表人或者负责人邮箱" prop="legalRepEmail">
              <el-input v-model="formData.legalRepEmail" placeholder="请输入法定代表人或者负责人邮箱" />
            </el-form-item>
            <el-form-item label="实名认证方式" prop="legalRepAuthMethod" required>
              <el-select v-model="formData.legalRepAuthMethod" placeholder="请选择实名认证方式" clearable class="w-full">
                <el-option v-for="item in dt_company_auth_method" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="法定代表人或负责人实名等级" prop="legalRepAuthLevel" required>
              <el-radio-group v-model="formData.legalRepAuthLevel" class="auth-level-group">
                <el-radio v-for="item in dt_auth_level" :key="item.value" :label="item.value">
                  {{ item.label }}
                </el-radio>
              </el-radio-group>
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
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryCodeCascaderOption } from '@/components/IndustryCategorySidebar/types';
import {
  extractIndustryCategoryRows,
  findIndustryCategoryCodePath,
  transformIndustryCategoryCodeCascaderOptions
} from '@/components/IndustryCategorySidebar/utils';
import ImageUploadField from '@/views/accountVerification/components/imageUploadField.vue';
import { isPreviewableFileUrl, resolveOssPreviewUrl } from '@/utils/accountVerification/fileUpload';
import { getCurrentUserIdentity, updateCompanyBasicInfo } from '@/api/userCenter/myIdentity';
import type { CompanyBasicInfoUpdatePayload } from '@/api/userCenter/myIdentity/types';
import { createOptionalEmailRules } from '@/utils/accountVerification/formRules';
import { ensureCompanyIdentityVerified } from '@/utils/accountVerification/identityVerify';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { dt_org_type, dt_company_auth_method, dt_auth_level } = toRefs<any>(proxy?.useDict('dt_org_type', 'dt_company_auth_method', 'dt_auth_level'));

const formRef = ref<FormInstance>();
const loading = ref(false);
const submitting = ref(false);
/** 身份核验中（企业四要素核验） */
const verifying = ref(false);
const industryTypeCascaderOptions = ref<IndustryCategoryCodeCascaderOption[]>([]);
const industryTypeLoading = ref(false);

const industryCascaderProps = {
  value: 'value',
  label: 'label',
  children: 'children',
  emitPath: true
} as const;

const formData = reactive({
  applyId: '' as string | number,
  businessLicenseUrl: '',
  orgName: '',
  creditCode: '',
  orgType: '',
  businessTermStart: '',
  businessTermEnd: '',
  businessTermLongTerm: '0',
  businessScope: '',
  registeredAddress: '',
  registeredCapital: '',
  establishDate: '',
  industryType: '',
  industryTypeSmall: '',
  companyText: '',
  legalRepCertFrontUrl: '',
  legalRepCertBackUrl: '',
  legalRepName: '',
  legalRepCertNo: '',
  legalRepPhone: '',
  legalRepEmail: '',
  legalRepAuthMethod: '',
  legalRepAuthLevel: ''
});

/** 是否勾选营业期限长期 */
const isBusinessTermLongTerm = computed(() => {
  return formData.businessTermLongTerm === '1' || String(formData.businessTermLongTerm) === '1';
});

const updateBusinessTermStart = (value: string | null) => {
  formData.businessTermStart = value || '';
  formRef.value?.validateField('businessTermStart');
};

const updateBusinessTermEnd = (value: string | null) => {
  if (isBusinessTermLongTerm.value) {
    return;
  }
  formData.businessTermEnd = value || '';
  formData.businessTermLongTerm = '0';
  formRef.value?.validateField('businessTermStart');
};

/** 勾选长期：清空并禁用结束日期 */
const updateBusinessTermLongTerm = (checked: boolean | string | number) => {
  const isLongTerm = checked === true || checked === '1' || checked === 1;
  formData.businessTermLongTerm = isLongTerm ? '1' : '0';
  if (isLongTerm) {
    formData.businessTermEnd = '';
  }
  formRef.value?.validateField('businessTermStart');
};

const disableBusinessTermStartDate = (date: Date) => {
  if (isBusinessTermLongTerm.value) return false;
  const end = formData.businessTermEnd;
  if (!end) return false;
  return date.getTime() > new Date(`${end}T00:00:00`).getTime();
};

const disableBusinessTermEndDate = (date: Date) => {
  const start = formData.businessTermStart;
  if (!start) return false;
  return date.getTime() < new Date(`${start}T00:00:00`).getTime();
};

/** 回显长期标记 */
const resolveBusinessTermLongTermFlag = (apply: {
  businessTermLongTerm?: string | number | boolean | null;
  businessTermStart?: string | null;
  businessTermEnd?: string | null;
}): '1' | '0' => {
  const flag = apply.businessTermLongTerm;
  if (flag === '1' || flag === 1 || flag === true || String(flag) === '1') {
    return '1';
  }
  const start = String(apply.businessTermStart ?? '').trim();
  const end = String(apply.businessTermEnd ?? '').trim();
  if (start && (!end || end.startsWith('9999') || end.includes('长期'))) {
    return '1';
  }
  return '0';
};

/** 级联路径：存一级/末级行业 code */
const industryTypePath = computed({
  get(): string[] {
    if (!industryTypeCascaderOptions.value.length) return [];
    const leafCode = formData.industryTypeSmall || formData.industryType;
    return findIndustryCategoryCodePath(industryTypeCascaderOptions.value, leafCode);
  },
  set(path: string[]) {
    if (!path.length) {
      formData.industryType = '';
      formData.industryTypeSmall = '';
      return;
    }
    formData.industryType = path[0];
    formData.industryTypeSmall = path[path.length - 1];
  }
});

const rules: FormRules = {
  orgName: [{ required: true, message: '请输入法人或其他组织名称', trigger: 'blur' }],
  creditCode: [{ required: true, message: '请输入统一社会信用代码', trigger: 'blur' }],
  orgType: [{ required: true, message: '请选择法人或其他组织类型', trigger: 'change' }],
  businessTermStart: [
    {
      required: true,
      validator: (_rule, _value, callback) => {
        if (!formData.businessTermStart) {
          callback(new Error('请选择起始时间'));
          return;
        }
        const isLong = formData.businessTermLongTerm === '1' || String(formData.businessTermLongTerm) === '1';
        if (!isLong && !formData.businessTermEnd) {
          callback(new Error('请选择到期时间'));
          return;
        }
        callback();
      },
      trigger: 'change'
    }
  ],
  legalRepName: [{ required: true, message: '请输入法定代表人或负责人姓名', trigger: 'blur' }],
  legalRepCertNo: [{ required: true, message: '请输入法定代表人或负责人证件号', trigger: 'blur' }],
  legalRepPhone: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }],
  legalRepEmail: createOptionalEmailRules(),
  legalRepAuthMethod: [{ required: true, message: '请选择实名认证方式', trigger: 'change' }],
  legalRepAuthLevel: [{ required: true, message: '请选择实名等级', trigger: 'change' }]
};

type ImageField = 'businessLicenseUrl' | 'legalRepCertFrontUrl' | 'legalRepCertBackUrl';

const updateImageField = (field: ImageField, value: string) => {
  formData[field] = value ?? '';
  formRef.value?.validateField(field);
};

/** 能预览则回填原值，否则置空（显示上传口，避免裂图） */
const toUploadValue = async (v?: string | null) => {
  if (!v) return '';
  const url = isPreviewableFileUrl(v) ? v : await resolveOssPreviewUrl(v).catch(() => '');
  if (!url) return '';
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(v);
    img.onerror = () => resolve('');
    img.src = url;
  });
};

const loadIndustryTypes = async () => {
  industryTypeLoading.value = true;
  try {
    const res = await listIndustryCategory();
    industryTypeCascaderOptions.value = transformIndustryCategoryCodeCascaderOptions(extractIndustryCategoryRows(res));
  } catch {
    industryTypeCascaderOptions.value = [];
  } finally {
    industryTypeLoading.value = false;
  }
};

const loadDetail = async () => {
  loading.value = true;
  try {
    const res = await getCurrentUserIdentity();
    const identity = res?.data ?? res;
    const c = identity?.companyApply || {};
    formData.applyId = c.applyId ?? '';
    const [license, front, back] = await Promise.all([
      toUploadValue(c.businessLicenseUrl),
      toUploadValue(c.legalRepCertFrontUrl),
      toUploadValue(c.legalRepCertBackUrl)
    ]);
    formData.businessLicenseUrl = license;
    formData.orgName = c.orgName ?? '';
    formData.creditCode = c.creditCode ?? '';
    formData.orgType = c.orgType ?? '';
    formData.businessTermStart = c.businessTermStart ? String(c.businessTermStart).slice(0, 10) : '';
    formData.businessTermEnd = c.businessTermEnd ? String(c.businessTermEnd).slice(0, 10) : '';
    formData.businessTermLongTerm = resolveBusinessTermLongTermFlag(c);
    if (formData.businessTermLongTerm === '1') {
      formData.businessTermEnd = '';
    }
    formData.businessScope = c.businessScope ?? '';
    formData.registeredAddress = c.registeredAddress ?? '';
    formData.registeredCapital = c.registeredCapital ?? '';
    formData.establishDate = c.establishDate ?? '';
    formData.industryType = c.industryType != null ? String(c.industryType) : '';
    formData.industryTypeSmall = c.industryTypeSmall != null ? String(c.industryTypeSmall) : '';
    formData.companyText = c.companyText ?? '';
    formData.legalRepCertFrontUrl = front;
    formData.legalRepCertBackUrl = back;
    formData.legalRepName = c.legalRepName ?? '';
    formData.legalRepCertNo = c.legalRepCertNo ?? '';
    formData.legalRepPhone = c.legalRepPhone ?? '';
    formData.legalRepEmail = c.legalRepEmail ?? '';
    formData.legalRepAuthMethod = c.legalRepAuthMethod ?? '';
    formData.legalRepAuthLevel = c.legalRepAuthLevel ?? '';
  } catch {
    ElMessage.warning('加载失败');
  } finally {
    loading.value = false;
  }
};

const handleBack = () => router.push('/userMyIdentity');

/** 构造 POST /companyAuthApply/updateBasicInfo 入参（CompanyBasicInfoUpdateBo） */
const buildUpdatePayload = (): CompanyBasicInfoUpdatePayload => ({
  applyId: formData.applyId,
  businessLicenseUrl: formData.businessLicenseUrl || undefined,
  orgName: formData.orgName,
  creditCode: formData.creditCode,
  orgType: formData.orgType,
  businessTermStart: formData.businessTermStart,
  businessTermEnd: formData.businessTermLongTerm === '1' ? '' : formData.businessTermEnd,
  businessTermLongTerm: formData.businessTermLongTerm === '1' ? '1' : '0',
  businessScope: formData.businessScope || undefined,
  registeredAddress: formData.registeredAddress || undefined,
  registeredCapital: formData.registeredCapital || undefined,
  establishDate: formData.establishDate || undefined,
  industryType: formData.industryType || undefined,
  industryTypeSmall: formData.industryTypeSmall || undefined,
  companyText: formData.companyText || undefined,
  legalRepCertFrontUrl: formData.legalRepCertFrontUrl || undefined,
  legalRepCertBackUrl: formData.legalRepCertBackUrl || undefined,
  legalRepName: formData.legalRepName,
  legalRepCertNo: formData.legalRepCertNo,
  legalRepPhone: formData.legalRepPhone || undefined,
  legalRepEmail: formData.legalRepEmail || undefined,
  legalRepAuthMethod: formData.legalRepAuthMethod,
  legalRepAuthLevel: formData.legalRepAuthLevel || undefined
});

const handleSubmit = async () => {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  if (formData.applyId === '' || formData.applyId == null) {
    ElMessage.warning('缺少申请主键');
    return;
  }
  if (!formData.businessTermStart) {
    ElMessage.warning('请选择营业期限');
    return;
  }
  if (formData.businessTermLongTerm !== '1' && !formData.businessTermEnd) {
    ElMessage.warning('请选择营业期限');
    return;
  }

  // 提交前先做企业名称、信用代码、法人姓名、法人身份证号四要素核验，不通过不更新
  verifying.value = true;
  let verified = false;
  try {
    verified = await ensureCompanyIdentityVerified({
      orgName: formData.orgName,
      creditCode: formData.creditCode,
      legalRepName: formData.legalRepName,
      legalRepCertNo: formData.legalRepCertNo
    });
  } finally {
    verifying.value = false;
  }
  if (!verified) {
    return;
  }

  const payload = buildUpdatePayload();
  submitting.value = true;
  try {
    await updateCompanyBasicInfo(payload);
    ElMessage.success('提交成功');
    handleBack();
  } finally {
    submitting.value = false;
  }
};

onMounted(async () => {
  await loadIndustryTypes();
  await loadDetail();
});
</script>

<style scoped lang="scss">
.company-basic-edit {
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
/* 营业期限占第 1 列（与上方三列行对齐），住所跨 2 列 */
.form-row--two {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.span-two {
  grid-column: span 2;
}
.license-upload {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.upload-tip {
  font-size: 12px;
  color: #909399;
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
.auth-level-group {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
}
/* 全局 element-ui.scss 将所有输入框置为 #f7f8fa 且去掉边框；本页仅可编辑控件覆盖为白底灰边，禁用项（统一社会信用代码）保留原样 */
.edit-form :deep(.el-input__wrapper:not(.is-disabled)),
.edit-form :deep(.el-select__wrapper:not(.is-disabled)),
.edit-form :deep(.el-textarea:not(.is-disabled) .el-textarea__inner) {
  background: #fff !important;
  border: 1px solid #dcdfe6 !important;
}
/* 统一社会信用代码为禁用项：Element Plus 的 is-disabled 挂在 el-input 根节点而非 wrapper，需显式恢复全局灰底无边框 */
.edit-form :deep(.credit-code-input.el-input .el-input__wrapper) {
  background: #f7f8fa !important;
  border: none !important;
}
</style>
