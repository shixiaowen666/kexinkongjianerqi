<!--
  标题：      foundationInfoStep.vue（企业）
  功能：      企业认证第 2 步 — 法人或组织基础信息
  说明：      营业执照、企业 Logo、企业工商信息、法人证件与实名等级；字段与 POST 企业认证 company 段对齐。
                 关键依赖：imageUploadField、listIndustryCategory 级联、字典 dt_org_type/dt_company_auth_method/dt_auth_level。
                 业务规则：图片字段存 ossId（含 logo）；行业类型仅存末级叶子 code 至 industryType；
                 legalPersonPhone 可从 userStore 回填；营业执照 OCR 校验暂注释未启用。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27；2026-08-07 增加企业 Logo
  修改记录：
  修改人：        郭旭东
    -  2026-08-14：文本输入框输入时即时去掉全部空格
    -  2026-08-18：营业期限拆为起止两个日期选择器，提交仍传 businessTermStart/End
    -  2026-08-18：法定代表人手机号与个人认证一致，禁用并回填登录手机号
    -  2026-09-02：统一社会信用代码、法定代表人证件号增加大陆通用正则校验 (修改人：郭旭东)
    -  2026-09-03：营业期限增加「长期」勾选（始终展示），勾选后清空并禁用结束日期，样式对齐个人认证身份证有效期
    -  2026-09-03：实名等级改回原位置下拉选择（字典 dt_auth_level）
    -  2026-09-09：法定代表人邮箱改用禁止汉字的邮箱校验规则
    -  2026-09-10：统一社会信用代码失焦且格式校验通过后，调用 checkCreditCode 校验主体是否已存在
    -  2026-09-14：统一社会信用代码失焦改为走含校验码的 isValidUnifiedSocialCreditCode
    -  2026-09-14：注册资本仅允许数字与小数点，后缀展示「万元」
    -  2026-09-14：注册资本单位改为 suffix 文案，去掉 append 边框样式
    -  2026-09-22：证件照片文案改为「法人证件照片」
    -  2026-09-22：组织名称/经营范围/住所/注册资本仅用 maxlength 限制（20/500/100/10），不做失焦字数校验
    -  2026-10-20：实名认证方式字典由 dt_auth_method 改为 dt_company_auth_method（企业认证专用字典）
    -  2026-10-20：实名认证方式字典就绪后，若未填则默认选中第一项（不覆盖草稿/回填值）
    -  2026-10-21：经营范围下移独占一行，输入控件改为 textarea
    -  2026-10-21：新增 skipCreditCodeExistCheck prop，企业信息补充模式跳过信用代码「主体已存在」远程校验
修改人：        沈鑫
  -  2026-11-23：新增 supplyAuthFiles prop，补充模式表单下方展示企业迁移历史附件（仅展示不上传）；预览统一走 FileViewer（图片全屏 viewer、PDF/Excel/Docx 弹窗），区块标题对齐认证模块蓝竖线风格；按评审取消卡片块与缩略图/类型文案，仅保留文件名链接列表
-->
<template>
  <div ref="stepRootRef" class="foundation-info-step form-label-full">
    <el-form ref="formRef" :model="formModel" :rules="rules" label-position="top" class="step-form">
      <div class="license-logo-row">
        <el-form-item label="营业执照" prop="businessLicenseFile" required class="license-form-item">
          <div class="license-upload-field">
            <ImageUploadField
              :model-value="formModel.businessLicenseFile"
              variant="license"
              preview-alt="营业执照"
              @update:model-value="(value) => updateImageField('businessLicenseFile', value)"
            />
            <div class="upload-tip">支持.png, .jpg等，大小为5MB以内</div>
          </div>
        </el-form-item>

        <el-form-item label="企业Logo" prop="logo" class="license-form-item">
          <div class="license-upload-field">
            <ImageUploadField
              :model-value="formModel.logo"
              variant="license"
              preview-alt="企业Logo"
              @update:model-value="(value) => updateImageField('logo', value)"
            />
            <div class="upload-tip">支持.png, .jpg等</div>
          </div>
        </el-form-item>
      </div>

      <div class="form-row form-row--three">
        <el-form-item label="法人或其他组织名称" prop="orgName" required>
          <el-input
            :model-value="formModel.orgName"
            placeholder="请输入法人或其他组织名称"
            maxlength="20"
            @update:model-value="(v) => setNoSpaceField('orgName', v)"
          />
        </el-form-item>
        <el-form-item label="统一社会信用代码" prop="creditCode" required>
          <el-input
            :model-value="formModel.creditCode"
            placeholder="请输入统一社会信用代码"
            maxlength="18"
            @update:model-value="(v) => setCodeField('creditCode', v)"
            @blur="handleCreditCodeBlur"
          />
        </el-form-item>
        <el-form-item label="法人或其他组织类型" prop="orgType" required>
          <el-select v-model="formModel.orgType" placeholder="请选择法人或其他组织类型" clearable class="form-field-full">
            <el-option v-for="item in dt_org_type" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </div>

      <div class="form-row form-row--two">
        <el-form-item label="营业期限" prop="businessTermStart" required>
          <div class="cert-valid-wrap">
            <div class="cert-valid-range">
              <el-date-picker
                :model-value="formModel.businessTermStart || ''"
                type="date"
                placeholder="起始时间"
                value-format="YYYY-MM-DD"
                class="cert-valid-date"
                :disabled-date="disableBusinessTermStartDate"
                @update:model-value="updateBusinessTermStart"
              />
              <span class="cert-valid-sep">-</span>
              <el-date-picker
                :model-value="isBusinessTermLongTerm ? '' : formModel.businessTermEnd || ''"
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
        <el-form-item label="住所" prop="address" class="span-two">
          <el-input
            :model-value="formModel.address"
            placeholder="请输入住所"
            maxlength="100"
            @update:model-value="(v) => setNoSpaceField('address', v)"
          />
        </el-form-item>
      </div>

      <el-form-item label="经营范围" prop="businessScope" class="business-scope-item">
        <el-input
          :model-value="formModel.businessScope"
          type="textarea"
          :rows="3"
          placeholder="请输入经营范围"
          maxlength="500"
          show-word-limit
          @update:model-value="(v) => setNoSpaceField('businessScope', v)"
        />
      </el-form-item>

      <div class="form-row form-row--three">
        <el-form-item label="行业类型" prop="industryType">
          <el-cascader
            v-model="industryTypePath"
            :options="industryTypeCascaderOptions"
            :props="industryCascaderProps"
            placeholder="请选择行业类型"
            clearable
            filterable
            :loading="industryTypeLoading"
            class="form-field-full"
          />
        </el-form-item>

        <el-form-item label="成立日期" prop="establishmentDate">
          <el-date-picker
            v-model="formModel.establishmentDate"
            type="date"
            placeholder="请选择成立日期"
            value-format="YYYY-MM-DD"
            class="form-field-full"
          />
        </el-form-item>
        <el-form-item label="注册资本" prop="registeredCapital">
          <el-input
            class="registered-capital-input"
            :model-value="formModel.registeredCapital"
            placeholder="请输入注册资本"
            maxlength="10"
            @update:model-value="setRegisteredCapital"
          >
            <template #suffix>
              <span class="registered-capital-unit">万元</span>
            </template>
          </el-input>
        </el-form-item>
      </div>

      <el-form-item label="法人证件照片" required class="id-photo-group">
        <div class="id-photo-uploads">
          <el-form-item prop="idFrontFile" class="id-photo-field">
            <ImageUploadField
              :model-value="formModel.idFrontFile"
              variant="id-front"
              preview-alt="证件人像面"
              @update:model-value="(value) => updateImageField('idFrontFile', value)"
            />
          </el-form-item>
          <el-form-item prop="idBackFile" class="id-photo-field">
            <ImageUploadField
              :model-value="formModel.idBackFile"
              variant="id-back"
              preview-alt="证件国徽面"
              @update:model-value="(value) => updateImageField('idBackFile', value)"
            />
          </el-form-item>
        </div>
      </el-form-item>

      <div class="form-row form-row--three">
        <el-form-item label="法定代表人或负责人姓名" prop="legalPersonName" required>
          <el-input
            :model-value="formModel.legalPersonName"
            placeholder="请输入法定代表人或负责人姓名"
            @update:model-value="(v) => setNoSpaceField('legalPersonName', v)"
          />
        </el-form-item>
        <el-form-item label="法定代表人或负责人证件号" prop="legalPersonIdNo" required>
          <el-input
            :model-value="formModel.legalPersonIdNo"
            placeholder="请输入法定代表人或负责人证件号"
            maxlength="18"
            @update:model-value="(v) => setCodeField('legalPersonIdNo', v)"
          />
        </el-form-item>
        <el-form-item label="法定代表人或者负责人手机号" prop="legalPersonPhone">
          <el-input
            :model-value="formModel.legalPersonPhone"
            placeholder="请输入法定代表人或者负责人手机号"
            maxlength="11"
            disabled
            @update:model-value="(v) => setNoSpaceField('legalPersonPhone', v)"
          />
        </el-form-item>
      </div>

      <div class="form-row form-row--three">
        <el-form-item label="法定代表人或者负责人邮箱" prop="legalPersonEmail">
          <el-input
            :model-value="formModel.legalPersonEmail"
            placeholder="请输入法定代表人或者负责人邮箱"
            @update:model-value="setLegalPersonEmail"
          />
        </el-form-item>
        <el-form-item label="实名认证方式" prop="verifyMethod" required>
          <el-select v-model="formModel.verifyMethod" placeholder="请选择实名认证方式" clearable class="form-field-full">
            <el-option v-for="item in dt_company_auth_method" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="法定代表人或负责人实名等级" prop="legalRepAuthLevel" required>
          <el-select v-model="formModel.legalRepAuthLevel" placeholder="请选择法定代表人或负责人实名等级" clearable class="form-field-full">
            <el-option v-for="item in dt_auth_level" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </div>

      <el-form-item label="企业简介" prop="companyText" class="company-text-item">
        <el-input
          :model-value="formModel.companyText"
          type="textarea"
          :rows="4"
          placeholder="请输入企业简介"
          maxlength="500"
          show-word-limit
          @update:model-value="(v) => setNoSpaceField('companyText', v)"
        />
      </el-form-item>
    </el-form>

    <!-- 企业信息补充模式（needSupply=true）：表单下方展示企业迁移历史附件，仅文件名链接预览、无需上传 -->
    <div v-if="supplyAuthFiles.length" class="supply-auth-files">
      <div class="supply-auth-files__title">历史附件</div>
      <div class="supply-auth-files__list">
        <!-- 文件名链接：参考审核详情页（IdentityVerificationDetails / productAuditDetail），统一走 FileViewer（图片全屏 viewer / PDF、Excel、Docx 等弹窗预览） -->
        <el-link
          v-for="(file, index) in supplyAuthFiles"
          :key="file.ossId ?? index"
          class="supply-auth-files__link"
          type="primary"
          underline="never"
          :title="resolveAuthFileName(file)"
          @click="openAuthFilePreview(file)"
        >
          {{ resolveAuthFileName(file) }}
        </el-link>
      </div>
    </div>

    <!-- 附件预览统一入口：图片走 el-image-viewer 全屏，其余走弹窗 -->
    <FileViewer v-model="authFilePreviewVisible" :file-url="authFilePreviewUrl" :file-name="authFilePreviewName" :oss-id="authFilePreviewOssId" />
  </div>
</template>

<script setup lang="ts">
import type { ComponentInternalInstance } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryCodeCascaderOption } from '@/components/IndustryCategorySidebar/types';
import {
  extractIndustryCategoryRows,
  findIndustryCategoryCodePath,
  transformIndustryCategoryCodeCascaderOptions
} from '@/components/IndustryCategorySidebar/utils';
import { useUserStore } from '@/store/modules/user';
import FileViewer from '@/components/FileViewer/index.vue';
import ImageUploadField from '@/views/accountVerification/components/imageUploadField.vue';
import { useStepFormValidation } from '@/views/accountVerification/composables/useStepFormValidation';
import { useFormLabelFull } from '@/views/accountVerification/composables/useFormLabelFull';
// 暂不在上传营业执照后校验，后续会调整后再启用
// import { checkBusinessLicenseAfterUpload } from '@/utils/accountVerification/businessLicenseVerify';
import type { VerificationStepExpose } from '@/api/accountVerification/sharedFormTypes';
import type { CompanyMigrationAuthFileVO } from '@/api/userCenter/myIdentity/types';
import type { EnterpriseFoundationInfoForm } from '@/api/accountVerification/enterpriseFormTypes';
import {
  CHINESE_CHAR_PATTERN,
  createMainlandIdCardRules,
  createOptionalEmailRules,
  createUnifiedSocialCreditCodeRules,
  isValidUnifiedSocialCreditCode
} from '@/utils/accountVerification/formRules';
import { ensureCreditCodeCanProceed } from '@/utils/accountVerification/creditCodeVerify';

const props = defineProps<{
  modelValue: EnterpriseFoundationInfoForm;
  /**
   * 企业信息补充模式：跳过统一社会信用代码「主体已存在」远程校验
   * （补充场景主体本就存在，checkCreditCode 会误拦截）
   */
  skipCreditCodeExistCheck?: boolean;
  /**
   * 企业迁移历史附件（needSupply=true 补充模式由父级传入，GET /companyMigration/authFiles/{identityId}）
   * 仅展示与预览，不参与上传与提交；正常模式为空数组不渲染
   */
  supplyAuthFiles?: CompanyMigrationAuthFileVO[];
}>();
const emit = defineEmits<{
  'update:modelValue': [value: EnterpriseFoundationInfoForm];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 组织类型、实名方式、实名等级 — 与后端字典 code 一致，提交 payload 直接用 value */
const { dt_org_type, dt_company_auth_method, dt_auth_level } = toRefs<any>(proxy?.useDict('dt_org_type', 'dt_company_auth_method', 'dt_auth_level'));
const userStore = useUserStore();

const formRef = ref<FormInstance>();
const stepRootRef = ref<HTMLElement>();
const industryTypeCascaderOptions = ref<IndustryCategoryCodeCascaderOption[]>([]);
const industryTypeLoading = ref(false);

const industryCascaderProps = {
  value: 'value',
  label: 'label',
  children: 'children',
  emitPath: true
} as const;

useFormLabelFull(stepRootRef);

const formModel = computed({
  get: () => props.modelValue,
  set: (value: EnterpriseFoundationInfoForm) => emit('update:modelValue', value)
});

/** 历史附件列表（空数组时整块不渲染） */
const supplyAuthFiles = computed<CompanyMigrationAuthFileVO[]>(() => props.supplyAuthFiles ?? []);

/** 文件展示名：originalName 优先，oldFileName 兜底 */
const resolveAuthFileName = (file: CompanyMigrationAuthFileVO) => String(file.originalName || file.oldFileName || '未命名附件');

/** FileViewer 预览状态：当前点击的附件（图片全屏 viewer、PDF/Excel/Docx 等走弹窗） */
const authFilePreviewVisible = ref(false);
const authFilePreviewUrl = ref('');
const authFilePreviewName = ref('');
const authFilePreviewOssId = ref<string | number>('');

/** 打开附件预览：统一走 FileViewer（与审核详情页 IdentityVerificationDetails / productAuditDetail 一致） */
const openAuthFilePreview = (file: CompanyMigrationAuthFileVO) => {
  authFilePreviewUrl.value = String(file.url || '');
  authFilePreviewName.value = resolveAuthFileName(file);
  authFilePreviewOssId.value = file.ossId ?? '';
  authFilePreviewVisible.value = true;
};

/** 字典加载完成后，实名认证方式未填则默认选中第一项（不覆盖草稿/回填值） */
watch(
  () => dt_company_auth_method.value,
  (dict) => {
    if (!props.modelValue.verifyMethod && Array.isArray(dict) && dict.length > 0) {
      emit('update:modelValue', { ...props.modelValue, verifyMethod: String(dict[0].value) });
    }
  },
  { immediate: true }
);

const { validate, revalidateFieldAfterUpload } = useStepFormValidation(formRef);

/** 信用代码远程校验：避免同值重复请求、并发请求 */
const creditCodeRemoteChecking = ref(false);
const lastRemoteCheckedCreditCode = ref('');

/** 输入时空格即时去掉 */
const setNoSpaceField = <K extends keyof EnterpriseFoundationInfoForm>(key: K, value: string) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [key]: String(value ?? '').replace(/\s/g, '')
  });
};

/**
 * 注册资本：仅保留数字与小数点（非法字符替换为空），最多保留一个小数点；总长度上限 10（与 maxlength 一致）
 */
const setRegisteredCapital = (value: string) => {
  let next = String(value ?? '').replace(/[^\d.]/g, '');
  const firstDotIndex = next.indexOf('.');
  if (firstDotIndex !== -1) {
    next = `${next.slice(0, firstDotIndex + 1)}${next.slice(firstDotIndex + 1).replace(/\./g, '')}`;
  }
  emit('update:modelValue', {
    ...props.modelValue,
    registeredCapital: next.slice(0, 10)
  });
};

/** 法定代表人邮箱：去空格，并过滤汉字（与个人认证邮箱规则一致） */
const setLegalPersonEmail = (value: string) => {
  emit('update:modelValue', {
    ...props.modelValue,
    legalPersonEmail: String(value ?? '')
      .replace(/\s/g, '')
      .replace(CHINESE_CHAR_PATTERN, '')
  });
};

/**
 * 信用代码 / 证件号输入规范化：
 * - 去空格、去汉字
 * - 统一社会信用代码转大写（标准为大写字母）
 * - 身份证号末位 x 转大写 X
 */
const setCodeField = <K extends 'creditCode' | 'legalPersonIdNo'>(key: K, value: string) => {
  let next = String(value ?? '')
    .replace(/\s/g, '')
    .replace(/[\u4e00-\u9fff]/g, '');

  if (key === 'creditCode') {
    next = next.toUpperCase();
    if (next !== lastRemoteCheckedCreditCode.value) {
      lastRemoteCheckedCreditCode.value = '';
    }
  } else if (key === 'legalPersonIdNo') {
    next = next.replace(/x$/i, 'X');
  }

  emit('update:modelValue', {
    ...props.modelValue,
    [key]: next
  });
};

/**
 * 统一社会信用代码失焦：大陆格式校验通过后再调 checkCreditCode，主体已存在则弹同一提示框
 */
const handleCreditCodeBlur = async () => {
  if (props.skipCreditCodeExistCheck) {
    return;
  }
  const creditCode = String(props.modelValue.creditCode || '').trim();
  if (!creditCode || !isValidUnifiedSocialCreditCode(creditCode)) {
    return;
  }
  if (creditCodeRemoteChecking.value || creditCode === lastRemoteCheckedCreditCode.value) {
    return;
  }

  if (formRef.value) {
    try {
      await formRef.value.validateField('creditCode');
    } catch {
      return;
    }
  }

  creditCodeRemoteChecking.value = true;
  try {
    const requestCode = creditCode;
    const canProceed = await ensureCreditCodeCanProceed(requestCode);
    if (String(props.modelValue.creditCode || '').trim() !== requestCode) {
      return;
    }
    lastRemoteCheckedCreditCode.value = requestCode;
    if (!canProceed) {
      return;
    }
  } finally {
    creditCodeRemoteChecking.value = false;
  }
};

/** 行业级联：model 仅存末级叶子 code → industryType */
const industryTypePath = computed({
  get(): string[] {
    if (!industryTypeCascaderOptions.value.length) {
      return [];
    }

    return findIndustryCategoryCodePath(industryTypeCascaderOptions.value, props.modelValue.industryType);
  },
  set(path: string[]) {
    emit('update:modelValue', {
      ...props.modelValue,
      industryType: path.length ? path[path.length - 1] : undefined
    });
  }
});

/** GET 行业分类树，转为 el-cascader options */
const fetchIndustryTypeOptions = async () => {
  industryTypeLoading.value = true;
  try {
    const res = await listIndustryCategory();
    industryTypeCascaderOptions.value = transformIndustryCategoryCodeCascaderOptions(extractIndustryCategoryRows(res));
  } finally {
    industryTypeLoading.value = false;
  }
};

/** 手机号优先沿用草稿/已填值，否则用 getInfo 返回的 phonenumber 回填 */
const fillLegalPersonPhoneFromUserInfo = async () => {
  if (props.modelValue.legalPersonPhone) {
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

  emit('update:modelValue', { ...props.modelValue, legalPersonPhone: phone });
};

onMounted(() => {
  fetchIndustryTypeOptions();
  fillLegalPersonPhoneFromUserInfo();
});

const rules: FormRules = {
  businessLicenseFile: [{ required: true, message: '请上传营业执照' }],
  orgName: [{ required: true, message: '请输入法人或其他组织名称', trigger: 'blur' }],
  creditCode: createUnifiedSocialCreditCodeRules(),
  orgType: [{ required: true, message: '请选择法人或其他组织类型', trigger: 'change' }],
  businessTermStart: [
    {
      required: true,
      validator: (_rule, _value, callback) => {
        if (!props.modelValue.businessTermStart) {
          callback(new Error('请选择起始时间'));
          return;
        }
        const longFlag = props.modelValue.businessTermLongTerm;
        const isLong = longFlag === '1' || String(longFlag) === '1';
        if (!isLong && !props.modelValue.businessTermEnd) {
          callback(new Error('请选择到期时间'));
          return;
        }
        callback();
      },
      trigger: 'change'
    }
  ],
  idFrontFile: [{ required: true, message: '请上传证件人像面' }],
  idBackFile: [{ required: true, message: '请上传证件国徽面' }],
  legalPersonName: [{ required: true, message: '请输入法定代表人或负责人姓名', trigger: 'blur' }],
  legalPersonIdNo: createMainlandIdCardRules(),
  legalPersonEmail: createOptionalEmailRules(),
  legalPersonPhone: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }],
  verifyMethod: [{ required: true, message: '请选择实名认证方式', trigger: 'change' }],
  legalRepAuthLevel: [{ required: true, message: '请选择实名等级', trigger: 'change' }]
};

/** 是否勾选营业期限长期（兼容 '1' / 1） */
const isBusinessTermLongTerm = computed(() => {
  const flag = props.modelValue.businessTermLongTerm as string | boolean | undefined;
  return flag === true || flag === '1' || String(flag) === '1';
});

const updateBusinessTermStart = (value: string | null) => {
  emit('update:modelValue', {
    ...props.modelValue,
    businessTermStart: value || ''
  });
};

const updateBusinessTermEnd = (value: string | null) => {
  if (isBusinessTermLongTerm.value) {
    return;
  }
  emit('update:modelValue', {
    ...props.modelValue,
    businessTermEnd: value || '',
    businessTermLongTerm: '0'
  });
};

/** 勾选长期：清空并禁用结束日期 */
const updateBusinessTermLongTerm = (checked: boolean | string | number) => {
  const isLongTerm = checked === true || checked === '1' || checked === 1;
  emit('update:modelValue', {
    ...props.modelValue,
    businessTermLongTerm: isLongTerm ? '1' : '0',
    businessTermEnd: isLongTerm ? '' : props.modelValue.businessTermEnd
  });
};

/** 开始日期不可晚于已选结束日期（长期时不限制） */
const disableBusinessTermStartDate = (date: Date) => {
  if (isBusinessTermLongTerm.value) return false;
  const end = formModel.value.businessTermEnd;
  if (!end) return false;
  return date.getTime() > new Date(`${end}T00:00:00`).getTime();
};

/** 结束日期不可早于已选开始日期 */
const disableBusinessTermEndDate = (date: Date) => {
  const start = formModel.value.businessTermStart;
  if (!start) return false;
  return date.getTime() < new Date(`${start}T00:00:00`).getTime();
};

const updateImageField = async (field: 'businessLicenseFile' | 'logo' | 'idFrontFile' | 'idBackFile', value: string) => {
  emit('update:modelValue', { ...props.modelValue, [field]: value });
  await revalidateFieldAfterUpload(field);

  // 目前不在上传营业执照之后校验，后续会调整后再启用
  // if (field === 'businessLicenseFile' && value) {
  //   await checkBusinessLicenseAfterUpload(value);
  // }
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

.form-field-full {
  width: 100%;

  :deep(.el-input) {
    width: 100%;
  }
}

.form-row--three {
  @include stepForm.verification-form-row-three;
}

.form-row--two {
  display: grid;
  /* 沿用三列栅格：营业期限占第 1 列与上方行对齐，住所跨 2 列 */
  grid-template-columns: repeat(3, minmax(0, 1fr));
  column-gap: 48px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;

  :deep(.el-form-item) {
    min-width: 0;
    margin-bottom: 20px;
  }

  :deep(.el-form-item__content),
  :deep(.el-input),
  :deep(.el-date-editor) {
    width: 100%;
  }
}

.form-row--two .span-two {
  grid-column: span 2;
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

.license-form-item {
  margin-bottom: 20px;
}

.license-logo-row {
  display: flex;
  flex-wrap: wrap;
  gap: 35px;
  width: 100%;
}

.license-upload-field {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.upload-tip {
  margin-top: 8px;
  color: #909399;
  font-size: 12px;
  line-height: 20px;
}

@include stepForm.verification-id-photo-group;

.company-text-item {
  :deep(.el-textarea) {
    width: 100%;
  }
}

.business-scope-item {
  :deep(.el-textarea) {
    width: 100%;
  }
}

/* 企业迁移历史附件展示区（补充模式专属）：不做卡片块，仅标题 + 文件名链接列表 */
.supply-auth-files {
  margin-top: 8px;
}

/* 区块标题：对齐认证模块材料标题风格（蓝竖线，参考 commitmentVerificationStep 的 .material-section-title） */
.supply-auth-files__title {
  position: relative;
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

.supply-auth-files__list {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

/* 文件名链接：超长省略，点击走 FileViewer 预览 */
.supply-auth-files__link {
  max-width: 100%;
  font-size: 13px;

  :deep(.el-link__inner) {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
