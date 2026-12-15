<!--
  标题：         OpenProviderIdentity.vue
  功能：         开通交易平台身份（提供方 / 使用方 / 服务商共用）
  当前版本：     1.3
  开发信息：     Created by  姚磊 on 2026-07-26
  修改记录：    7-27 姚磊 接口联调
               9-4 姚磊 UI优化修改
               2026-10-11：提供方、使用方证明材料增加其他文件（providerOtherUrl / consumerOtherUrl）
               2026-10-13：服务商类型改为多选，dtServiceType 逗号拼接提交 yaolei
               2026-11-09 沈鑫：经营期限起止合并为公共组件 TimeRangeText 范围展示（长期标识时 end 传「长期」原样展示，带时分秒 hover 显示完整时间）
-->
<template>
  <div class="detail-page-layout open-provider-page">
    <div v-loading="loading" class="detail-page-body">
      <BackBar @click="handleBack" />
      <div class="edit-card">
        <div class="section-title">
          <span class="title-bar" />
          <span class="title-text">基本信息</span>
        </div>

        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">企业名称：</span>
            <span class="info-value">{{ text(companyApply.orgName) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">法人或其他组织类型：</span>
            <span class="info-value">{{ dictLabel(dt_org_type, companyApply.orgType) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">统一社会信用代码：</span>
            <span class="info-value">{{ text(companyApply.creditCode) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">注册资本：</span>
            <span class="info-value">{{ registeredCapitalText(companyApply.registeredCapital) }}</span>
          </div>
          <!-- 经营期限范围走公共组件 TimeRangeText：长期标识时 end 传「长期」原样展示 -->
          <div class="info-item">
            <span class="info-label">经营期限：</span>
            <span class="info-value">
              <TimeRangeText
                :start="text(companyApply.businessTermStart) === EMPTY_PLACEHOLDER ? '' : String(companyApply.businessTermStart)"
                :end="businessTermEndValue"
              />
            </span>
          </div>
          <div class="info-item">
            <span class="info-label">实名认证方式：</span>
            <span class="info-value">{{ dictLabel(dt_company_auth_method, companyApply.legalRepAuthMethod) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">成立日期：</span>
            <span class="info-value">{{ text(companyApply.establishDate) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">法定代表人手机号：</span>
            <span class="info-value">{{ text(companyApply.legalRepPhone) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">法定代表人邮箱：</span>
            <span class="info-value">{{ text(companyApply.legalRepEmail) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">法定代表人证件号：</span>
            <span class="info-value">{{ text(companyApply.legalRepCertNo) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">可信身份凭证：</span>
            <span class="info-value link-text" @click="handleDownloadCredential">证书下载</span>
          </div>
          <div class="info-item">
            <span class="info-label">法定代表人：</span>
            <span class="info-value">{{ text(companyApply.legalRepName) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">行业类型：</span>
            <span class="info-value">{{ getIndustryTypeLabel(companyApply.industryTypeSmall || companyApply.industryType) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">主体身份标识：</span>
            <span class="info-value">{{ text(companyApply.identityId) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">住所：</span>
            <span class="info-value">{{ text(companyApply.registeredAddress) }}</span>
          </div>
          <div class="info-item info-item--docs">
            <span class="info-label">证件扫描件：</span>
            <span class="info-value info-value--docs">
              <template v-if="scanDocs.length">
                <a v-for="doc in scanDocs" :key="doc.url" class="doc-link" href="javascript:void(0)" @click.prevent="openDoc(doc.url)">{{
                  doc.label
                }}</a>
              </template>
              <template v-else>{{ EMPTY_PLACEHOLDER }}</template>
            </span>
          </div>
          <div class="info-item info-item--full">
            <span class="info-label">经营范围：</span>
            <span class="info-value info-value--wrap">{{ text(companyApply.businessScope) }}</span>
          </div>
        </div>

        <div class="section-title section-title--gap">
          <span class="title-bar" />
          <span class="title-text">证明材料</span>
        </div>

        <el-form ref="formRef" :model="formData" :rules="rules" label-position="left" label-width="180px" class="proof-form no-form-label-tooltip">
          <template v-if="isCommitmentProof">
            <el-form-item :label="commitmentLabels.tradeCommitment" prop="tradeCommitmentUrl" required>
              <CommitmentFileUpload v-model="formData.tradeCommitmentUrl" />
            </el-form-item>
            <el-form-item :label="commitmentLabels.securityCommitment" prop="securityCommitmentUrl" required>
              <CommitmentFileUpload v-model="formData.securityCommitmentUrl" />
            </el-form-item>
          </template>
          <template v-else>
            <el-form-item :label="serviceLabels.serviceType" prop="serviceType" required>
              <el-select
                v-model="formData.serviceType"
                placeholder="请选择服务商类型"
                clearable
                multiple
                collapse-tags
                collapse-tags-tooltip
                class="w-full"
              >
                <el-option v-for="item in dt_service_type" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item :label="serviceLabels.capabilityProof" prop="capabilityProofFile" required>
              <CommitmentFileUpload v-model="formData.capabilityProofFile" />
            </el-form-item>
            <el-form-item :label="serviceLabels.creditProof" prop="creditProofFile" required>
              <CommitmentFileUpload v-model="formData.creditProofFile" />
            </el-form-item>
          </template>
          <el-form-item :label="serviceLabels.otherFile" prop="otherFile">
            <CommitmentFileUpload v-model="formData.otherFile" />
          </el-form-item>
          <el-form-item class="template-download-item">
            <a class="template-download-link" href="javascript:void(0)" @click.prevent="downloadGuide">认证指南模板下载</a>
          </el-form-item>
        </el-form>
      </div>
    </div>

    <div class="detail-page-footer">
      <el-button type="primary" plain @click="handleBack">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">提交</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import { saveAs } from 'file-saver';
import { blobValidate } from '@/utils/ruoyi';
import { getDictLabelByValue } from '@/utils/dict';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryCodeCascaderOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, transformIndustryCategoryCodeCascaderOptions } from '@/components/IndustryCategorySidebar/utils';
import CommitmentFileUpload from '@/views/accountVerification/components/commitmentFileUpload.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';
import type { UploadedDocFileValue } from '@/api/accountVerification/sharedFormTypes';
import { createUploadedDocRule } from '@/utils/accountVerification/formRules';
import { handleTemplateDownload } from '@/utils/accountVerification/templateDownload';
import {
  downloadTrustedIdentityCredential,
  getCurrentUserIdentity,
  openConsumerIdentity,
  openProviderIdentity,
  openServiceIdentity
} from '@/api/userCenter/myIdentity';
import type { CompanyApplyVO } from '@/api/userCenter/myIdentity/types';
import { PLATFORM_OPEN_PROOF_COPY } from '@/api/userCenter/myIdentity/types';
import { resolveUploadedDocSubmitValue } from '@/utils/accountVerification/fileUpload';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { dt_org_type, dt_company_auth_method, dt_service_type } = toRefs<any>(
  proxy?.useDict('dt_org_type', 'dt_company_auth_method', 'dt_service_type')
);

/** 路由 meta.identityType：provider | consumer | service */
const identityType = computed(() => {
  const type = String(route.meta?.identityType || 'provider').toLowerCase();
  if (type === 'consumer' || type === 'service') return type;
  return 'provider';
});
const isCommitmentProof = computed(() => identityType.value === 'provider' || identityType.value === 'consumer');
const commitmentLabels = computed(() => (identityType.value === 'consumer' ? PLATFORM_OPEN_PROOF_COPY.consumer : PLATFORM_OPEN_PROOF_COPY.provider));
const serviceLabels = PLATFORM_OPEN_PROOF_COPY.service;

const formRef = ref<FormInstance>();
const loading = ref(false);
const submitting = ref(false);
const credentialDownloading = ref(false);
const companyApply = ref<CompanyApplyVO>({});
const industryCategoryOptions = ref<IndustryCategoryCodeCascaderOption[]>([]);

const formData = reactive({
  tradeCommitmentUrl: '' as UploadedDocFileValue,
  securityCommitmentUrl: '' as UploadedDocFileValue,
  /** 服务商类型多选（字典 dt_service_type）；提交时逗号拼接为 dtServiceType */
  serviceType: [] as string[],
  capabilityProofFile: '' as UploadedDocFileValue,
  creditProofFile: '' as UploadedDocFileValue,
  otherFile: '' as UploadedDocFileValue
});

/** 空值占位文本（基本信息字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 基本信息展示：null/undefined/空字符串统一展示为「无」 */
const text = (v?: string | number | null) => (v === undefined || v === null || v === '' ? EMPTY_PLACEHOLDER : String(v));
const dictLabel = (dict: any, v?: string) => getDictLabelByValue(dict || [], v, text(v));

/** 注册资本展示：参考企业注册认证页，有值时追加单位「万元」，空值展示占位 */
const registeredCapitalText = (v?: string | number | null) => {
  const label = text(v);
  return label === EMPTY_PLACEHOLDER ? label : `${label} 万元`;
};

/**
 * 经营期限截止取值：长期为「1」时传文案「长期」（TimeRangeText 对非日期文案原样展示），
 * 否则（'0' 或 null）取 businessTermEnd（空值走组件 placeholder）。
 */
const businessTermEndValue = computed(() => {
  if (companyApply.value.businessTermLongTerm === '1') {
    return '长期';
  }
  return companyApply.value.businessTermEnd ?? '';
});

/** 按行业分类 code 本地找 label（与我的身份首页一致） */
const getIndustryTypeLabel = (code?: string | null) => {
  if (!code) return EMPTY_PLACEHOLDER;
  const findLabel = (options: IndustryCategoryCodeCascaderOption[], targetCode: string): string | null => {
    for (const option of options) {
      if (String(option.value) === String(targetCode)) return option.label;
      if (option.children?.length) {
        const found = findLabel(option.children, targetCode);
        if (found) return found;
      }
    }
    return null;
  };
  return findLabel(industryCategoryOptions.value, code) || code;
};

const scanDocs = computed(() =>
  (
    [
      [companyApply.value.businessLicenseUrlFileUrl, companyApply.value.businessLicenseUrlFileName, '营业执照'],
      [companyApply.value.legalRepCertFrontUrlFileUrl, companyApply.value.legalRepCertFrontUrlFileName, '身份证人像面'],
      [companyApply.value.legalRepCertBackUrlFileUrl, companyApply.value.legalRepCertBackUrlFileName, '身份证国徽面']
    ] as const
  )
    .filter(([url]) => !!url)
    .map(([url, fileName, label]) => {
      // 展示名固定为业务名称 + 接口文件名的后缀（jpg/png 等），取不到后缀则不拼接
      const name = String(fileName || '');
      const ext = (name.match(/\.[a-z0-9]+$/i)?.[0] || '').toLowerCase();
      return { url: url as string, label: `${label}${ext}` };
    })
);

const rules = computed<FormRules>(() =>
  isCommitmentProof.value
    ? {
        tradeCommitmentUrl: [createUploadedDocRule('请上传数据交易承诺函')],
        securityCommitmentUrl: [createUploadedDocRule('请上传数据安全承诺书')]
      }
    : {
        serviceType: [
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
      }
);

const handleBack = () => router.push('/userMyIdentity');
const openDoc = (url: string) => window.open(url, '_blank');
const downloadGuide = () => {
  const guideType = identityType.value === 'service' ? 'service_provider' : identityType.value === 'consumer' ? 'consumer' : 'provider';
  handleTemplateDownload(guideType);
};

const handleDownloadCredential = async () => {
  if (credentialDownloading.value) return;
  credentialDownloading.value = true;
  try {
    const res = await downloadTrustedIdentityCredential();
    if (!blobValidate(res)) {
      const rsp = JSON.parse(await (res as unknown as Blob).text());
      ElMessage.error(rsp?.msg || '下载失败');
      return;
    }
    saveAs(new Blob([res as unknown as Blob], { type: 'application/zip' }), '可信身份凭证.zip');
  } catch {
    ElMessage.error('下载可信身份凭证失败');
  } finally {
    credentialDownloading.value = false;
  }
};

const loadIdentity = async () => {
  loading.value = true;
  try {
    const res = await getCurrentUserIdentity();
    companyApply.value = (res?.data ?? res)?.companyApply ?? {};
  } catch {
    /* interceptor */
  } finally {
    loading.value = false;
  }
};

const loadIndustryCategories = async () => {
  try {
    const res = await listIndustryCategory();
    industryCategoryOptions.value = transformIndustryCategoryCodeCascaderOptions(extractIndustryCategoryRows(res));
  } catch {
    industryCategoryOptions.value = [];
  }
};

const handleSubmit = async () => {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  const applyId = companyApply.value.applyId;
  if (applyId == null || applyId === '') {
    ElMessage.warning('未找到主体认证申请信息');
    return;
  }

  submitting.value = true;
  try {
    const otherFileUrl = resolveUploadedDocSubmitValue(formData.otherFile);
    if (identityType.value === 'consumer') {
      await openConsumerIdentity({
        applyId,
        consumerTradeUrl: resolveUploadedDocSubmitValue(formData.tradeCommitmentUrl),
        consumerSecurityUrl: resolveUploadedDocSubmitValue(formData.securityCommitmentUrl),
        ...(otherFileUrl ? { consumerOtherUrl: otherFileUrl } : {})
      });
    } else if (identityType.value === 'service') {
      await openServiceIdentity({
        applyId,
        dtServiceType: (formData.serviceType || []).filter(Boolean).join(','),
        serviceCapabilityUrl: resolveUploadedDocSubmitValue(formData.capabilityProofFile),
        serviceCreditUrl: resolveUploadedDocSubmitValue(formData.creditProofFile),
        ...(otherFileUrl ? { serviceOtherUrl: otherFileUrl } : {})
      });
    } else {
      await openProviderIdentity({
        applyId,
        providerTradeUrl: resolveUploadedDocSubmitValue(formData.tradeCommitmentUrl),
        providerSecurityUrl: resolveUploadedDocSubmitValue(formData.securityCommitmentUrl),
        ...(otherFileUrl ? { providerOtherUrl: otherFileUrl } : {})
      });
    }
    ElMessage.success('提交成功');
    handleBack();
  } catch {
    /* interceptor */
  } finally {
    submitting.value = false;
  }
};

onMounted(() => {
  loadIdentity();
  loadIndustryCategories();
});
</script>

<style scoped lang="scss">
.open-provider-page {
  .edit-card {
    background: #fff;
    border-radius: 8px;
    padding: 24px 32px;
  }
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 20px -16px;
  padding: 12px;
  background-color: #fbfafb;
  border-radius: 4px;

  &--gap {
    margin-top: 32px;
  }

  .title-bar {
    width: 3px;
    height: 16px;
    background-color: #177fff;
    border-radius: 2px;
  }

  .title-text {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }
}

.info-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 20px 0;
}

.info-item {
  flex: 0 0 25%;
  min-width: 220px;
  display: flex;
  align-items: flex-start;
  line-height: 22px;
  padding-right: 16px;
  box-sizing: border-box;

  &--full {
    flex: 0 0 100%;
    min-width: 0;
  }

  &--docs {
    flex: 0 0 50%;
  }
}

.info-label {
  font-size: 14px;
  color: #404040;
  white-space: nowrap;
  flex-shrink: 0;
}

.info-value {
  font-size: 14px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &--wrap {
    white-space: normal;
    word-break: break-all;
  }

  &--docs {
    display: flex;
    flex-wrap: nowrap;
    gap: 8px 16px;
    overflow: visible;
    white-space: nowrap;
  }

  &.link-text {
    color: #177fff;
    cursor: pointer;
  }
}

.doc-link {
  color: #177fff;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}

.w-full {
  width: 100%;
}

.proof-form {
  max-width: 640px;
  margin: 0 auto;

  :deep(.el-form-item) {
    align-items: flex-start;
    margin-bottom: 24px;
  }

  :deep(.el-form-item__label) {
    line-height: 22px;
  }
}

.template-download-item {
  margin-bottom: 0;

  :deep(.el-form-item__content) {
    line-height: 22px;
    justify-content: center;
  }
}

.template-download-link {
  display: block;
  width: 100%;
  font-size: 14px;
  color: #177fff;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}
</style>
