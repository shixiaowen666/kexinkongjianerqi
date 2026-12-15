<!--
  标题：      BasicInfoCompany.vue
  功能：      租户详情-企业基本信息
  说明：      展示企业主体、企业证件及企业业务身份认证信息
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-04
  修改记录：
  修改人：        anran
  修改时间：      2026-08-04
  修改内容：      从基本信息总组件中拆分企业模板
  修改人：        沈鑫
  修改时间：      2026-10-13
  修改内容：      法定代表人手机号、法定代表人证件号改用 @trustspace/components 的 Desensitize 组件脱敏
  修改人：        沈鑫
  修改时间：      2026-11-09
  修改内容：      注册资本展示追加单位「万元」
-->
<template>
  <div class="basic-info-tab">
    <div class="info-panel info-panel--grid">
      <div class="info-item">
        <span class="info-label">企业名称：</span><span class="info-value">{{ detail.displayName || '无' }}</span>
      </div>
      <div class="info-item"><span class="info-label">证件类型：</span><span class="info-value">统一社会信用代码证</span></div>
      <div class="info-item">
        <span class="info-label">统一社会信用代码：</span><span class="info-value">{{ detail.companyApply?.creditCode || '无' }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">住所：</span><span class="info-value">{{ detail.companyApply?.registeredAddress || '无' }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">注册资本：</span><span class="info-value">{{ formatCapital(detail.companyApply?.registeredCapital) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">成立日期：</span><span class="info-value">{{ detail.companyApply?.establishDate || '无' }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">行业类型：</span><span class="info-value">{{ getIndustryTypeLabel(detail.companyApply?.industryType) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">营业期限：</span>
        <span class="info-value">{{ detail.companyApply?.businessTermStart || '无' }} - {{ detail.companyApply?.businessTermEnd || '无' }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">法人或其他组织类型：</span><span class="info-value">{{ getOrgTypeLabel(detail.companyApply?.orgType) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">法定代表人：</span><span class="info-value">{{ detail.companyApply?.legalRepName || '无' }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">法定代表人手机号：</span>
        <span class="info-value">
          <Desensitize :value="detail.companyApply?.legalRepPhone" type="phone" scene="detail" empty-text="无" />
        </span>
      </div>
      <div class="info-item">
        <span class="info-label">法定代表人邮箱：</span><span class="info-value">{{ detail.companyApply?.legalRepEmail || '无' }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">法定代表人证件号：</span>
        <span class="info-value">
          <Desensitize :value="detail.companyApply?.legalRepCertNo" type="idCard" scene="detail" empty-text="无" />
        </span>
      </div>
      <div class="info-item">
        <span class="info-label">主体身份标识：</span><span class="info-value">{{ detail.identityId || '无' }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">可信身份凭证：</span>
        <el-link v-if="detail.companyApply?.userId" type="primary" underline="never" @click="handleDownloadTrusted(detail.companyApply.userId)"
          >详情</el-link
        >
        <span v-else class="info-value">无</span>
      </div>
      <div class="info-item">
        <span class="info-label">推荐人：</span><span class="info-value">{{ detail.companyApply?.referrerUserName || '无' }}</span>
      </div>
      <div class="info-item info-item-full">
        <span class="info-label">经营范围：</span><span class="info-value">{{ detail.companyApply?.businessScope || '无' }}</span>
      </div>
    </div>

    <div class="section-title">身份证件信息</div>
    <div class="info-panel info-panel--grid">
      <div class="info-item">
        <span class="info-label">营业执照：</span>
        <span v-if="detail.companyApply?.businessLicenseUrlList?.length" class="info-value link-text file-list">
          <el-link
            v-for="file in detail.companyApply?.businessLicenseUrlList || []"
            :key="`license-${file.ossId}`"
            type="primary"
            underline="never"
            @click="handlePreview(file.fileUrl, file.fileName, file.ossId)"
          >
            {{ file.fileName }}
          </el-link>
        </span>
        <span v-else class="info-value">无</span>
      </div>
      <div class="info-item">
        <span class="info-label">法定代表人身份证：</span>
        <span v-if="legalRepCertFiles.length" class="info-value link-text file-list">
          <el-link
            v-for="file in legalRepCertFiles"
            :key="`legal-cert-${file.ossId}`"
            type="primary"
            underline="never"
            @click="handlePreview(file.fileUrl, file.fileName, file.ossId)"
          >
            {{ file.fileName }}
          </el-link>
        </span>
        <span v-else class="info-value">无</span>
      </div>
      <div class="info-item">
        <span class="info-label">证件上传时间：</span><span class="info-value">{{ detail.companyApply?.submitTime || '无' }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">认证方式：</span>        <span class="info-value">{{ getAuthMethodLabel(detail.companyApply?.legalRepAuthMethod) }}</span>
      </div>
    </div>

    <div class="section-title">业务身份认证</div>
    <div class="info-panel info-panel--grid">
      <template v-if="!isMultiIdentity">
        <div class="info-item">
          <span class="info-label">业务身份：</span>
          <span v-if="businessIdentityGroups.length" class="info-value identity-list">
            <span v-for="group in businessIdentityGroups" :key="group.key">{{ group.label }}</span>
          </span>
          <span v-else class="info-value">无</span>
        </div>
        <div class="info-item">
          <span class="info-label">认证材料：</span>
          <span v-if="businessMaterialFiles.length" class="info-value link-text file-list">
            <el-link
              v-for="file in businessMaterialFiles"
              :key="`business-material-${file.ossId}`"
              type="primary"
              underline="never"
              @click="handlePreview(file.fileUrl, file.fileName, file.ossId)"
            >
              {{ file.fileName }}
            </el-link>
          </span>
          <span v-else class="info-value">无</span>
        </div>
      </template>
      <template v-else>
        <div v-for="group in businessIdentityGroups" :key="group.key" class="info-item identity-row">
          <div class="identity-cell">
            <span class="info-label">业务身份：</span><span class="info-value">{{ group.label }}</span>
          </div>
          <div class="identity-cell">
            <span class="info-label">认证材料：</span>
            <span v-if="group.files.length" class="info-value link-text file-list">
              <el-link
                v-for="file in group.files"
                :key="`business-material-${group.key}-${file.ossId}`"
                type="primary"
                underline="never"
                @click="handlePreview(file.fileUrl, file.fileName, file.ossId)"
              >
                {{ file.fileName }}
              </el-link>
            </span>
            <span v-else class="info-value">无</span>
          </div>
        </div>
      </template>
    </div>

    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="BasicInfoCompany">
import { computed, getCurrentInstance, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { downloadUserPersonaTrusted, type TenantOperationDetailVo, type TenantOperationFileItem } from '@/api/dataTrade/userPersona';
import FileViewer from '@/components/FileViewer/index.vue';
import { selectDictLabel, blobValidate } from '@/utils/ruoyi';
import { ElMessage } from 'element-plus';
import { saveAs } from 'file-saver';
import { Desensitize } from '@trustspace/components';

const props = defineProps<{
  detail: TenantOperationDetailVo;
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { dt_org_type, dt_company_auth_method, trade_industry_cat } = toRefs<any>(
  proxy?.useDict('dt_org_type', 'dt_company_auth_method', 'trade_industry_cat')
);

/** 注册资本：有值时追加单位「万元」，空值展示「无」 */
const formatCapital = (value?: string | number | null) => {
  if (value === undefined || value === null || String(value).trim() === '') return '无';
  return `${value} 万元`;
};

/** 企业组织类型字典转义 */
const getOrgTypeLabel = (orgType?: string) => {
  if (!orgType) return '无';
  if (!dt_org_type?.value || !Array.isArray(dt_org_type.value)) return orgType;
  return selectDictLabel(dt_org_type.value, orgType) || orgType;
};

const getAuthMethodLabel = (authMethod?: string) => {
  if (!authMethod) return '无';
  if (!dt_company_auth_method?.value || !Array.isArray(dt_company_auth_method.value)) return authMethod;
  return selectDictLabel(dt_company_auth_method.value, authMethod) || authMethod;
};

/** 行业类型按 trade_industry_cat 字典转义 */
const getIndustryTypeLabel = (industryType?: string) => {
  if (!industryType) return '无';
  if (!trade_industry_cat?.value || !Array.isArray(trade_industry_cat.value)) return industryType;
  return selectDictLabel(trade_industry_cat.value, industryType) || industryType;
};

/** 将服务商单文件地址转为可预览项 */
const toServiceFile = (url: string | undefined, fileName: string, ossId: string): TenantOperationFileItem | null => {
  if (!url) return null;
  return { ossId, fileUrl: url, fileName };
};

interface BusinessIdentityGroup {
  key: string;
  label: string;
  files: TenantOperationFileItem[];
}

/** 企业业务身份按使用方 / 提供方 / 数据服务商分行，材料跟在对应身份后面 */
const businessIdentityGroups = computed<BusinessIdentityGroup[]>(() => {
  const company = props.detail.companyApply;
  const groups: BusinessIdentityGroup[] = [];
  if (company?.consumerCertified === '1') {
    groups.push({
      key: 'consumer',
      label: '使用方',
      files: [...(company.consumerTradeUrlList || []), ...(company.consumerSecurityUrlList || [])]
    });
  }
  if (company?.providerCertified === '1') {
    groups.push({
      key: 'provider',
      label: '提供方',
      files: [...(company.providerTradeUrlList || []), ...(company.providerSecurityUrlList || [])]
    });
  }
  if (company?.serviceCertified === '1') {
    groups.push({
      key: 'service',
      label: '数据服务商',
      files: [
        toServiceFile(company.serviceCapabilityUrl, '数据服务能力证明文件.docx', 'service-capability'),
        toServiceFile(company.serviceCreditUrl, '信用证明文件.docx', 'service-credit'),
        toServiceFile(company.serviceOtherUrl, '其他文件.docx', 'service-other')
      ].filter(Boolean) as TenantOperationFileItem[]
    });
  }
  return groups;
});

const isMultiIdentity = computed(() => businessIdentityGroups.value.length > 1);

const legalRepCertFiles = computed<TenantOperationFileItem[]>(() => [
  ...(props.detail.companyApply?.legalRepCertFrontUrlList || []),
  ...(props.detail.companyApply?.legalRepCertBackUrlList || [])
]);

/** 单身份时合并展示该身份下全部认证材料 */
const businessMaterialFiles = computed<TenantOperationFileItem[]>(() => businessIdentityGroups.value.flatMap((group) => group.files));

const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

/** 打开文件预览弹窗 */
const handlePreview = (fileUrl?: string, fileName?: string, ossId?: string | number) => {
  previewFileUrl.value = fileUrl || '';
  previewFileName.value = fileName || '文件预览';
  previewOssId.value = ossId ?? '';
  previewVisible.value = true;
};

/** 下载企业可信身份凭证 */
const handleDownloadTrusted = async (userId?: number) => {
  if (!userId) {
    ElMessage.warning('缺少用户信息，无法下载证书');
    return;
  }

  try {
    const res = await downloadUserPersonaTrusted(userId);
    if (!blobValidate(res)) {
      const rsp = JSON.parse(await res.text());
      ElMessage.error(rsp?.msg || '下载失败');
      return;
    }
    saveAs(new Blob([res], { type: 'application/octet-stream' }), '可信身份凭证.zip');
  } catch {
    ElMessage.error('下载可信身份凭证失败');
  }
};
</script>

<style lang="scss" scoped>
.basic-info-tab {
  :deep(.info-panel .info-item) {
    align-items: flex-start !important;
    justify-content: flex-start;
  }

  :deep(.info-panel .info-item .info-value) {
    flex: 0 1 auto !important;
    width: auto;
    max-width: 100%;
    justify-content: flex-start;
  }
}

.identity-row .identity-cell {
  display: flex;
  align-items: flex-start;
  min-width: 0;

  :deep(.info-value) {
    flex: 1 1 auto;
    min-width: 0;
    max-width: 100%;
  }
}

.link-text {
  color: #177fff;
}

.file-list {
  display: flex !important;
  flex: 1 1 auto !important;
  flex-direction: column !important;
  align-items: flex-start !important;
  min-width: 0;
  max-width: 100% !important;
  gap: 8px;

  :deep(.el-link),
  :deep(.el-link__inner) {
    display: inline-flex;
    align-items: flex-start;
    justify-content: flex-start;
    max-width: 100%;
    height: auto;
    margin: 0;
    padding: 0;
    line-height: 24px;
    white-space: normal;
    word-break: break-all;
  }
}

.identity-list {
  flex-direction: column;
  align-items: flex-start;
}

.identity-row {
  display: grid !important;
  grid-column: 1 / -1;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  column-gap: 22px;
  align-items: flex-start;
}

.identity-cell {
  display: flex;
  align-items: flex-start;
}
</style>
