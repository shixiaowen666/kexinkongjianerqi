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
  修改人：        anran
  修改时间：      2026-09-08
  修改内容：      行业类型改为使用 /data-trade/industry-category/list 接口转译
  修改人：        anran
  修改时间：      2026-09-11
  修改内容：      业务身份补充数据服务商，多身份纵向展示并合并服务商认证材料
  修改人：        anran
  修改时间：      2026-09-12
  修改内容：      多业务身份时按身份逐行展示，每行右侧展示该身份对应的认证材料
  修改人：        沈鑫
  修改时间：      2026-10-13
  修改内容：      法定代表人手机号、法定代表人证件号改用 @trustspace/components 的 Desensitize 组件脱敏
  修改时间：      2026-10-16
  修改内容：      经营范围移到企业基本信息最后，排在推荐人之后
  修改人：        沈鑫
  修改时间：      2026-11-09
  修改内容：      注册资本展示追加单位「万元」
  -->
<template>
  <div class="basic-info-tab">
    <div class="info-panel info-panel--grid">
      <div class="info-item">
        <span class="info-label">企业名称：</span><span class="info-value">{{ formatValue(detail.displayName) }}</span>
      </div>
      <!-- <div class="info-item">
        <span class="info-label">证件类型：</span><span class="info-value">{{ getOrgTypeLabel(detail.companyApply?.orgType) }}</span>
      </div> -->
      <div class="info-item">
        <span class="info-label">统一社会信用代码：</span><span class="info-value">{{ formatValue(detail.companyApply?.creditCode) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">住所：</span><span class="info-value">{{ formatValue(detail.companyApply?.registeredAddress) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">注册资本：</span><span class="info-value">{{ formatCapital(detail.companyApply?.registeredCapital) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">成立日期：</span><span class="info-value">{{ formatValue(detail.companyApply?.establishDate) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">行业类型：</span><span class="info-value">{{ getIndustryTypeLabel(detail.companyApply?.industryType) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">营业期限：</span>
        <span class="info-value"
          >{{ formatValue(detail.companyApply?.businessTermStart) }} - {{ formatValue(detail.companyApply?.businessTermEnd) }}</span
        >
      </div>
      <div class="info-item">
        <span class="info-label">法人或其他组织类型：</span><span class="info-value">{{ getOrgTypeLabel(detail.companyApply?.orgType) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">法定代表人：</span><span class="info-value">{{ formatValue(detail.companyApply?.legalRepName) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">法定代表人手机号：</span>
        <span class="info-value">
          <Desensitize :value="detail.companyApply?.legalRepPhone" type="phone" scene="detail" empty-text="无" />
        </span>
      </div>
      <div class="info-item">
        <span class="info-label">法定代表人邮箱：</span><span class="info-value">{{ formatValue(detail.companyApply?.legalRepEmail) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">法定代表人证件号：</span>
        <span class="info-value">
          <Desensitize :value="detail.companyApply?.legalRepCertNo" type="idCard" scene="detail" empty-text="无" />
        </span>
      </div>
      <div class="info-item">
        <span class="info-label">主体身份标识：</span><span class="info-value">{{ formatValue(detail.identityId) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">可信身份凭证：</span>
        <el-link v-if="detail.companyApply?.userId" type="primary" underline="never" @click="handleDownloadTrusted(detail.companyApply.userId)"
          >证书下载</el-link
        >
        <span v-else class="info-value">无</span>
      </div>
      <div class="info-item">
        <span class="info-label">推荐人：</span><span class="info-value">{{ formatValue(detail.companyApply?.referrerUserName) }}</span>
      </div>
      <div class="info-item info-item-full">
        <span class="info-label">经营范围：</span><span class="info-value">{{ formatValue(detail.companyApply?.businessScope) }}</span>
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
            {{ formatValue(file.fileName) }}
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
            {{ formatValue(file.fileName) }}
          </el-link>
        </span>
        <span v-else class="info-value">无</span>
      </div>
      <div class="info-item">
        <span class="info-label">证件上传时间：</span><span class="info-value">{{ formatValue(detail.companyApply?.submitTime) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">认证方式：</span><span class="info-value">{{ getAuthMethodLabel(detail.companyApply?.legalRepAuthMethod) }}</span>
      </div>
    </div>

    <div class="section-title">业务身份认证</div>
    <div class="info-panel info-panel--grid">
      <!-- 单业务身份：业务身份与认证材料左右并排 -->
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
              {{ formatValue(file.fileName) }}
            </el-link>
          </span>
          <span v-else class="info-value">无</span>
        </div>
      </template>
      <!-- 多业务身份：按业务身份逐行展示，行内右侧为对应认证材料 -->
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
                {{ formatValue(file.fileName) }}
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
import { computed, getCurrentInstance, onMounted, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { downloadTenantTrusted, type TenantOperationDetailVo, type TenantOperationFileItem } from '@/api/dataTrade/tenantOperations';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryVO } from '@/api/industryCategory/types';
import { extractIndustryCategoryRows } from '@/components/IndustryCategorySidebar/utils';
import FileViewer from '@/components/FileViewer/index.vue';
import { selectDictLabel, blobValidate } from '@/utils/ruoyi';
import { ElMessage } from 'element-plus';
import { saveAs } from 'file-saver';
import { Desensitize } from '@trustspace/components';

const props = defineProps<{
  detail: TenantOperationDetailVo;
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { dt_org_type, dt_company_auth_method } = toRefs<any>(proxy?.useDict('dt_org_type', 'dt_company_auth_method'));

/** 基本信息统一处理接口空值。 */
const formatValue = (value: unknown) => {
  return value === undefined || value === null || value === '' ? '无' : value;
};

/** 注册资本：有值时追加单位「万元」，空值展示「无」 */
const formatCapital = (value?: string | number | null) => {
  if (value === undefined || value === null || String(value).trim() === '') return '无';
  return `${value} 万元`;
};

/** 企业证件类型字典转义 */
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

/** 行业分类接口全层级拍平后的 code → name 映射，industryType 存分类叶子 code。 */
const industryCategoryLabelMap = ref<Record<string, string>>({});

/**
 * 行业类型转义：按行业分类接口（/data-trade/industry-category/list）返回的名称展示，
 * 接口数据未就绪或未命中时回显原值。
 */
const getIndustryTypeLabel = (industryType?: string) => {
  if (!industryType) return '无';
  return industryCategoryLabelMap.value[industryType] || industryType;
};

/** GET 行业分类树并建立 code → name 映射，供模板转义使用。 */
const loadIndustryCategoryLabelMap = async () => {
  try {
    const res = await listIndustryCategory();
    const map: Record<string, string> = {};
    const walk = (nodes: IndustryCategoryVO[]) => {
      nodes.forEach((node) => {
        if (node?.code) {
          map[node.code] = node.name;
        }
        if (node?.children?.length) {
          walk(node.children);
        }
      });
    };
    walk(extractIndustryCategoryRows(res));
    industryCategoryLabelMap.value = map;
  } catch {
    // 拉取失败时保持 trade_industry_cat 字典/原值回显
  }
};

onMounted(loadIndustryCategoryLabelMap);

/** 业务身份分组：业务身份名称 + 该身份对应的认证材料，按使用方/提供方/数据服务商顺序排列 */
interface BusinessIdentityGroup {
  /** 身份标识，用于列表 key */
  key: string;
  /** 业务身份名称 */
  label: string;
  /** 该身份对应的认证材料 */
  files: TenantOperationFileItem[];
}

/** 企业业务身份根据使用方/提供方/数据服务商认证结果组合 */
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
      files: [...(company.serviceCapabilityUrlList || []), ...(company.serviceCreditUrlList || []), ...(company.serviceOtherUrlList || [])]
    });
  }
  return groups;
});

/** 是否多业务身份，多身份时按身份分行展示认证材料 */
const isMultiIdentity = computed(() => businessIdentityGroups.value.length > 1);

const legalRepCertFiles = computed<TenantOperationFileItem[]>(() => [
  ...(props.detail.companyApply?.legalRepCertFrontUrlList || []),
  ...(props.detail.companyApply?.legalRepCertBackUrlList || [])
]);

/** 企业认证材料：单身份时合并展示该身份下全部文件 */
const businessMaterialFiles = computed<TenantOperationFileItem[]>(() => businessIdentityGroups.value.flatMap((group) => group.files));

const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

/** 打开文件预览弹窗，并透传下载所需 OSS ID */
const handlePreview = (fileUrl?: string, fileName?: string, ossId?: string | number) => {
  previewFileUrl.value = fileUrl || '';
  previewFileName.value = fileName || '文件预览';
  previewOssId.value = ossId ?? '';
  previewVisible.value = true;
};

/** 下载企业可信身份凭证，参数只使用后端 userId */
const handleDownloadTrusted = async (userId?: number) => {
  if (!userId) {
    ElMessage.warning('缺少用户信息，无法下载证书');
    return;
  }

  try {
    const res = await downloadTenantTrusted(userId);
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
/* 公共样式给 .info-value 写了 flex:1，内容会被撑到格子另一侧；这里压回去，标签和内容紧挨 */
.basic-info-tab {
  :deep(.info-panel .info-item) {
    /* 盖过公共样式的 align-items: center，多行附件与标签第一行对齐 */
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
