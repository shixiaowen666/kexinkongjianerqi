<!--
  标题：      UserInfoDetail.vue
  功能：      [用户信息管理详情页面]
  说明：      按个人/企业主体类型动态展示基础信息、身份证件信息和更新记录
  当前版本：  1.2
  开发信息：  Created by 李杰 2026-06-09
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-09-04
  修改内容：      证件/经营期限长期时截止展示「长期」
  修改人：        沈鑫
  修改时间：      2026-10-13
  修改内容：      基础信息中证件号码 / 联系电话 / 法定代表人身份证号 / 法定代表人手机号 走 Desensitize 脱敏展示
  修改人：        沈鑫
  修改时间：      2026-11-09
  修改内容：      经营期限/证件有效期改用公共组件 TimeRangeText 统一展示（起始/截止合并为范围字段，带时分秒 hover 显示完整时间，长期传文案原样展示）；删除本地 formatValidEndDate
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="goBack" />
      <template v-if="detailRecord">
        <div class="detail-card">
          <section class="detail-section">
            <div class="section-title">基础信息</div>
            <div class="info-panel">
              <div v-for="row in currentBasicRows" :key="getRowKey(row)" class="info-row">
                <div v-for="item in row" :key="item.label" class="info-item" :class="getItemClass(item)">
                  <span class="info-label">{{ item.label }}：</span>
                  <span class="info-value">
                    <template v-if="isEditMode && isEditableBasicField(item.label)">
                      <el-select
                        v-if="item.label === '推荐人'"
                        v-model="enterpriseForm.recommender"
                        class="edit-input"
                        clearable
                        placeholder="请选择推荐人"
                        :loading="recommenderLoading"
                        :teleported="false"
                        @change="handleRecommenderChange"
                      >
                        <template #label>
                          {{ recommenderSelectedLabel || enterpriseForm.recommender }}
                        </template>
                        <el-option
                          v-for="option in recommenderOptions"
                          :key="String(option.userId)"
                          :label="option.nickName || option.userName"
                          :value="String(option.userId)"
                        />
                      </el-select>
                      <el-input
                        v-else-if="isEnterprise"
                        v-model="enterpriseForm[getEnterpriseEditKey(item.label)]"
                        class="edit-input"
                        clearable
                        :placeholder="`请输入${item.label}`"
                        @input="handleFieldInput(item.label, $event)"
                      />
                      <el-input
                        v-else
                        v-model="personalForm[getPersonalEditKey(item.label)]"
                        class="edit-input"
                        clearable
                        :placeholder="`请输入${item.label}`"
                        @input="handleFieldInput(item.label, $event)"
                      />
                    </template>
                    <template v-else-if="item.download || item.downloadOssId">
                      <el-button type="primary" link :loading="downloadingCredential" @click="handleDownloadUserCredential">
                        {{ item.linkText || '下载' }}
                      </el-button>
                    </template>
                    <template v-else-if="item.desensitize">
                      <Desensitize :value="item.value" :type="item.desensitize" scene="detail" empty-text="无" />
                    </template>
                    <!-- 时间范围字段：走公共组件 TimeRangeText 统一格式与 tooltip -->
                    <template v-else-if="item.timeRange">
                      <TimeRangeText :start="item.timeRange.start" :end="item.timeRange.end" placeholder="无" />
                    </template>
                    <template v-else-if="item.linkFile">
                      <el-button type="primary" link @click="previewFile(item.linkFile)">{{ item.linkText || '点击查看' }}</el-button>
                    </template>
                    <template v-else>{{ item.value || '无' }}</template>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section class="detail-section">
            <div class="section-title">身份证件信息</div>
            <div class="info-panel">
              <div v-for="row in currentCertificateRows" :key="getRowKey(row)" class="info-row">
                <div v-for="item in row" :key="item.label" class="info-item" :class="getItemClass(item)">
                  <span class="info-label">{{ item.label }}：</span>
                  <span class="info-value">
                    <template v-if="item.files?.length">
                      <span class="file-list">
                        <el-button
                          v-for="(file, index) in item.files"
                          :key="file"
                          type="primary"
                          link
                          @click="previewFile(file, item.fileNames?.[index])"
                        >
                          {{ item.fileNames?.[index] || file }}
                        </el-button>
                      </span>
                    </template>
                    <template v-else-if="item.linkFile">
                      <el-button type="primary" link @click="previewFile(item.linkFile, item.linkText)">{{
                        item.linkText || item.linkFile
                      }}</el-button>
                    </template>
                    <!-- 证件有效期等时间范围字段：走公共组件 TimeRangeText 统一格式与 tooltip -->
                    <template v-else-if="item.timeRange">
                      <TimeRangeText :start="item.timeRange.start" :end="item.timeRange.end" placeholder="无" />
                    </template>
                    <template v-else>{{ item.value || '无' }}</template>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <!-- 业务身份认证内容 -->
          <section class="detail-section">
            <div class="section-title">业务身份认证内容</div>
            <div class="info-panel">
              <div v-if="businessIdentities && businessIdentities.length > 0">
                <div v-for="identity in businessIdentities" :key="identity.identityType || identity.identityName" class="info-row">
                  <div class="info-item">
                    <span class="info-label">业务身份：</span>
                    <span class="info-value">{{ identity.identityName || '无' }}</span>
                  </div>
                  <div v-if="identity.identityType === 'service'" class="info-item">
                    <span class="info-label">服务商类型：</span>
                    <span class="info-value">{{ formatDictLabel(dt_service_type, identity.dtServiceType) || '无' }}</span>
                  </div>
                  <div class="info-item" :class="identity.identityType === 'service' ? '' : 'span-2'">
                    <span class="info-label">认证材料：</span>
                    <span class="info-value">
                      <span v-if="hasAuthMaterials(identity)" class="file-list">
                        <el-button
                          v-if="identity.tradeUrl"
                          type="primary"
                          link
                          @click="previewFile(identity.tradeUrl, identity.tradeUrlFileName || '数据交易承诺函')"
                        >
                          {{ identity.tradeUrlFileName || '数据交易承诺函.docx' }}
                        </el-button>
                        <el-button
                          v-if="identity.securityUrl"
                          type="primary"
                          link
                          @click="previewFile(identity.securityUrl, identity.securityUrlFileName || '数据安全承诺书')"
                        >
                          {{ identity.securityUrlFileName || '数据安全承诺书.docx' }}
                        </el-button>
                        <el-button
                          v-if="identity.capabilityUrl"
                          type="primary"
                          link
                          @click="previewFile(identity.capabilityUrl, identity.capabilityUrlFileName || '数据服务能力证明文件')"
                        >
                          {{ identity.capabilityUrlFileName || '数据服务能力证明文件.docx' }}
                        </el-button>
                        <el-button
                          v-if="identity.creditUrl"
                          type="primary"
                          link
                          @click="previewFile(identity.creditUrl, identity.creditUrlFileName || '信用证明文件')"
                        >
                          {{ identity.creditUrlFileName || '信用证明文件.docx' }}
                        </el-button>
                        <el-button
                          v-if="identity.otherUrl"
                          type="primary"
                          link
                          @click="previewFile(identity.otherUrl, identity.otherUrlFileName || '其他文件')"
                        >
                          {{ identity.otherUrlFileName || '其他文件.docx' }}
                        </el-button>
                      </span>
                      <span v-else>-</span>
                    </span>
                  </div>
                </div>
              </div>
              <div v-else class="info-row">
                <div class="info-item">
                  <span class="info-label">业务身份：</span>
                  <span class="info-value">-</span>
                </div>
                <div class="info-item span-2">
                  <span class="info-label">认证材料：</span>
                  <span class="info-value">-</span>
                </div>
              </div>
            </div>
          </section>

          <!-- 经办企业信息（仅经办人时显示） -->
          <section v-if="agentCompanyList && agentCompanyList.length > 0" class="detail-section">
            <div class="section-title">经办企业信息</div>
            <div class="info-panel">
              <div
                v-for="company in agentCompanyList"
                :key="company.agentId || company.companyIdentityId || company.companyName"
                class="agent-company-item"
              >
                <div class="info-row info-row--4col">
                  <div class="info-item">
                    <span class="info-label">经办企业名称：</span>
                    <span class="info-value">{{ company.companyName || '无' }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">经办企业标识：</span>
                    <span class="info-value">{{ company.companyIdentityId || '无' }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">经办时间：</span>
                    <span class="info-value">{{ company.agentTime || '无' }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">经办人凭证：</span>
                    <span class="info-value">
                      <el-button
                        v-if="company.agentId"
                        type="primary"
                        link
                        :loading="downloadingAgentIds.has(String(company.agentId))"
                        @click="handleDownloadAgentCredential(company.agentId!)"
                      >
                        下载
                      </el-button>
                      <template v-else>-</template>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <AuditTimeline :nodes="updateRecordsNodes" title="更新记录" empty-text="暂无更新记录" />
        </div>
      </template>
    </div>

    <FileViewer v-model="previewVisible" :file-name="previewFileName" :oss-id="previewOssId" show-download />

    <div v-if="isEditMode" class="detail-page-footer">
      <el-button plain @click="handleCancel">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="handleConfirm">确认</el-button>
    </div>
  </div>
</template>

<script lang="ts" setup name="UserInfoDetail">
import { computed, onMounted, reactive, ref, getCurrentInstance, toRefs } from 'vue';
import { ElMessage } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import {
  getUserInfoDetail,
  getCustomerManagers,
  postUserInfoEdit,
  downloadAgentCredential,
  downloadUserCredential,
  type TradeUserManageDetailVo,
  type BusinessIdentityItem,
  type CustomerManagerVo
} from '@/api/identity/userinfo';
import FileSaver from 'file-saver';
import FileViewer from '@/components/FileViewer/index.vue';
import { selectDictLabel } from '@/utils/ruoyi';
import { useIndustryCategoryDisplay } from '@/utils/useIndustryCategoryQueryField';
import { AuditTimeline, BackBar, Desensitize, TimeRangeText } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';

interface DetailField {
  label: string;
  value?: string;
  span?: 1 | 2 | 3;
  files?: string[];
  fileNames?: string[]; // 文件名称列表
  linkFile?: string;
  linkText?: string;
  /** 下载 ossId：命中时以下载按钮渲染，不走预览 */
  downloadOssId?: string;
  /** 强制以下载按钮渲染（即使 ossId 暂缺，点击时会给出提示） */
  download?: boolean;
  /**
   * 敏感信息脱敏类型
   * 命中时由组件 Desensitize 渲染：查看模式默认脱敏并允许点击查看明文；
   * 编辑模式下若该字段同时支持编辑（isEditableBasicField）则仍走 input，仅不可编辑字段保持脱敏
   */
  desensitize?: 'phone' | 'idCard';
  /**
   * 时间范围展示
   * 命中时由公共组件 TimeRangeText 渲染：固定 YYYY-MM-DD ~ YYYY-MM-DD，
   * 原始值带时分秒时 hover 显示完整时间；end 传「长期」等文案时原样展示
   */
  timeRange?: { start: string; end: string };
}

const route = useRoute();
const router = useRouter();
const loading = ref(false);
const detailRecord = ref<TradeUserManageDetailVo | null>(null);
const agentCompanyList = ref<TradeUserManageDetailVo['agentCompanyList']>([]); // 经办企业信息列表
const businessIdentities = ref<BusinessIdentityItem[]>([]); // 已持有的业务身份认证列表（heldIdentities）

// ========== 字典数据 ==========
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { trade_certtype, dt_org_type, dt_company_auth_method, dt_service_type } = toRefs<any>(
  proxy?.useDict('trade_certtype', 'dt_org_type', 'dt_company_auth_method', 'dt_service_type')
);

// 行业分类显示
const { categoryRows, getDisplayValue: getIndustryDisplayValue } = useIndustryCategoryDisplay();
void categoryRows;

// 字典翻译工具函数
const formatDictLabel = (dictOptions: any[] = [], value?: unknown) => {
  if (value == null || value === '') return '无';
  return selectDictLabel(dictOptions, String(value)) || String(value);
};

// ========== 文件预览相关 ==========
const previewVisible = ref(false);
const previewOssId = ref<string | number>('');
const previewFileName = ref('');

const openFilePreview = (ossId?: string | number | null, fileName?: string | null) => {
  if (ossId == null || ossId === '') {
    ElMessage.warning('暂无可预览文件');
    return;
  }
  previewOssId.value = ossId;
  previewFileName.value = fileName || '';
  previewVisible.value = true;
};

const isEditMode = computed(() => route.query.mode === 'edit');
const submitLoading = ref(false);

const recommenderOptions = ref<CustomerManagerVo[]>([]);
const recommenderLoading = ref(false);
const recommenderSelectedLabel = ref('');

const getRecommenderLabel = (userId?: number | string | null) => {
  if (userId == null || userId === '') return '';
  const matched = recommenderOptions.value.find((item) => String(item.userId) === String(userId));
  return matched ? matched.nickName || matched.userName : '';
};

const loadCustomerManagers = async () => {
  recommenderLoading.value = true;
  try {
    const response = await getCustomerManagers();
    recommenderOptions.value = response.data || [];
    if (isEnterprise.value && detailRecord.value?.companyApply?.referrerUserId != null) {
      recommenderSelectedLabel.value = getRecommenderLabel(detailRecord.value.companyApply.referrerUserId);
    }
  } catch (err) {
    console.error('推荐人列表请求失败：', err);
  } finally {
    recommenderLoading.value = false;
  }
};

const handleRecommenderChange = (value: string) => {
  recommenderSelectedLabel.value = getRecommenderLabel(value);
};

const personalForm = reactive({
  phone: '',
  email: '',
  address: ''
});

const enterpriseForm = reactive({
  legalPersonPhone: '',
  legalPersonEmail: '',
  recommender: ''
});

const shouldShowIdentityFields = computed(() => String(detailRecord.value?.status ?? '') === '0');

const filterIdentityFields = (fields: DetailField[]) =>
  shouldShowIdentityFields.value ? fields : fields.filter((field) => !['主体身份标识', '可信身份凭证'].includes(field.label));

const buildEnterpriseBasicFields = (data: NonNullable<TradeUserManageDetailVo['companyApply']>): DetailField[] => [
  { label: '法人或其他组织名称', value: data.orgName },
  { label: '法人或其他组织类型', value: formatDictLabel(dt_org_type.value, data.orgType) },
  { label: '统一社会信用代码', value: data.creditCode },
  // 经营期限合并为范围展示：长期标识或无截止日期时 end 传「长期」，由 TimeRangeText 原样展示
  {
    label: '经营期限',
    timeRange: {
      start: data.businessTermStart ?? '',
      end: isLongTermFlag(data.businessTermLongTerm) || !data.businessTermEnd ? '长期' : data.businessTermEnd
    }
  },
  { label: '实名认证方式', value: formatDictLabel(dt_company_auth_method.value, data.legalRepAuthMethod) },
  { label: '注册地址', value: data.registeredAddress },
  { label: '注册金额', value: data.registeredCapital ? `${data.registeredCapital} 万元` : '' },
  { label: '注册日期', value: data.establishDate },
  { label: '行业类型', value: getIndustryDisplayValue(data.industryType) },
  { label: '法定代表人', value: data.legalRepName },
  { label: '法定代表人证件号', value: data.legalRepCertNo, desensitize: 'idCard' },
  { label: '法定代表人手机号', value: data.legalRepPhone, desensitize: 'phone' },
  { label: '法定代表人邮箱', value: data.legalRepEmail },
  { label: '主体身份标识', value: detailRecord.value?.identityId },
  { label: '可信身份凭证', download: true, downloadOssId: data.trustedCredentialOssId, linkText: '证书下载' },
  { label: '推荐人', value: data.referrerUserName },
  { label: '经营范围', value: data.businessScope, span: 3 }
];

const buildPersonalBasicFields = (data: NonNullable<TradeUserManageDetailVo['personApply']>): DetailField[] => [
  { label: '姓名', value: data.realName },
  { label: '证件类型', value: formatDictLabel(trade_certtype.value, data.certType) },
  { label: '证件号码', value: data.certNo, desensitize: 'idCard' },
  { label: '联系电话', value: detailRecord.value?.phonenumber, desensitize: 'phone' },
  { label: '电子邮箱', value: data.email },
  { label: '联系地址', value: data.contactAddress },
  { label: '主体身份标识', value: detailRecord.value?.identityId },
  { label: '可信身份凭证', download: true, downloadOssId: data.trustedCredentialOssId, linkText: '证书下载' },
  { label: '推荐人', value: data.referrerUserName }
];

const buildEnterpriseCertificateFields = (data: NonNullable<TradeUserManageDetailVo['companyApply']>): DetailField[] => [
  {
    label: '证件扫描件节点/节点照片',
    files: [data.businessLicenseUrl, data.legalRepCertFrontUrl, data.legalRepCertBackUrl].filter(Boolean),
    fileNames: [
      data.businessLicenseUrlFileName || data.businessLicenseUrl,
      data.legalRepCertFrontUrlFileName || data.legalRepCertFrontUrl,
      data.legalRepCertBackUrlFileName || data.legalRepCertBackUrl
    ].filter(Boolean),
    span: 2
  },
  { label: '证件上传时间', value: data.basicSubmitTime }
];

const buildPersonalCertificateFields = (data: NonNullable<TradeUserManageDetailVo['personApply']>): DetailField[] => [
  { label: '证件正面', linkFile: data.certFrontUrl, linkText: data.certFrontUrlFileName },
  { label: '证件反面', linkFile: data.certBackUrl, linkText: data.certBackUrlFileName },
  // 证件有效期合并为范围展示：长期标识或无截止日期时 end 传「长期」，由 TimeRangeText 原样展示
  {
    label: '证件有效期',
    timeRange: {
      start: data.certValidStart ?? '',
      end: isLongTermFlag(data.certValidLongTerm) || !data.certValidEnd ? '长期' : data.certValidEnd
    }
  },
  { label: '证件上传时间', value: data.basicSubmitTime }
];

const initFormsFromDetail = (record: TradeUserManageDetailVo) => {
  if (record.companyApply) {
    enterpriseForm.legalPersonPhone = record.companyApply.legalRepPhone;
    enterpriseForm.legalPersonEmail = record.companyApply.legalRepEmail;
    enterpriseForm.recommender = record.companyApply.referrerUserId != null ? String(record.companyApply.referrerUserId) : '';
  }
  if (record.personApply) {
    personalForm.phone = record.phonenumber;
    personalForm.email = record.personApply.email;
    personalForm.address = record.personApply.contactAddress;
  }
};

/** 是否长期有效（后端 0/1） */
const isLongTermFlag = (flag?: string | number | null) => String(flag ?? '') === '1';

const loadDetail = async () => {
  loading.value = true;
  try {
    // userId用字符串传递,避免大整数精度丢失
    const userId = String(route.query.userId || '');
    if (!userId) {
      ElMessage.warning('缺少用户ID参数');
      return;
    }

    const response = await getUserInfoDetail(userId);
    // 响应拦截器返回 res.data,结构为 { code, msg, data: TradeUserManageDetailVo }
    const apiData = response.data;

    if (!apiData) {
      ElMessage.warning('未找到详情数据');
      return;
    }

    detailRecord.value = apiData;
    initFormsFromDetail(apiData);

    agentCompanyList.value = apiData.agentCompanyList || [];
    // 用户信息管理详情：显示已持有的业务身份认证材料（businessIdentities）
    businessIdentities.value = apiData.businessIdentities || [];
  } catch (err) {
    console.error('详情数据请求失败：', err);
    ElMessage.error('详情数据加载失败');
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadDetail();
  loadCustomerManagers();
});

const goBack = () => {
  router.back();
};

const handleCancel = () => {
  router.push('/identity/userInfo');
};

const handleConfirm = async () => {
  if (!detailRecord.value) return;

  submitLoading.value = true;
  try {
    // 构建编辑请求参数
    const editData: TradeUserEditBo = {
      userId: String(detailRecord.value.userId), // 大整数用字符串传递
      subjectCategory: detailRecord.value.subjectCategory
    };

    // 根据主体类型添加可编辑字段
    if (isEnterprise.value) {
      // 企业可修改:法定代表人手机号、法定代表人邮箱
      Object.assign(editData, {
        phonenumber: enterpriseForm.legalPersonPhone,
        legalRepEmail: enterpriseForm.legalPersonEmail
      });
    } else {
      // 个人可修改:手机号、邮箱
      Object.assign(editData, {
        phonenumber: personalForm.phone,
        email: personalForm.email,
        contactAddress: personalForm.address
      });
    }

    // 调用编辑接口
    await postUserInfoEdit(editData);
    ElMessage.success('保存成功');
    router.push('/identity/userInfo');
  } catch (err) {
    console.error('保存失败:', err);
    ElMessage.error('保存失败,请重试');
  } finally {
    submitLoading.value = false;
  }
};

const isEnterprise = computed(() => {
  const subjectCategory = String(detailRecord.value?.subjectCategory ?? route.query.subjectCategory ?? '');
  if (subjectCategory) return subjectCategory === '1';
  const subjectType = String(route.query.subjectType || route.query.type || '');
  return subjectType.includes('企业') || subjectType.includes('法人') || subjectType.toLowerCase() === 'enterprise';
});

const currentBasicFields = computed(() => {
  if (!detailRecord.value) return [];
  if (isEnterprise.value && detailRecord.value.companyApply) {
    return filterIdentityFields(buildEnterpriseBasicFields(detailRecord.value.companyApply));
  }
  if (detailRecord.value.personApply) {
    return filterIdentityFields(buildPersonalBasicFields(detailRecord.value.personApply));
  }
  return [];
});

const currentCertificateFields = computed(() => {
  if (!detailRecord.value) return [];
  if (isEnterprise.value && detailRecord.value.companyApply) {
    return buildEnterpriseCertificateFields(detailRecord.value.companyApply);
  }
  if (detailRecord.value.personApply) {
    return buildPersonalCertificateFields(detailRecord.value.personApply);
  }
  return [];
});

const currentRecords = computed(() => detailRecord.value?.updateRecordList || []);

const isCreateRecord = (updateDetails?: string[]) => updateDetails?.includes('创建') ?? false;
const getUpdateRecordContent = (updateDetails?: string[]) => updateDetails?.filter((detail) => detail !== '创建').join('；') || null;

// 更新记录按 AuditTimeline 展示模型渲染，不修改接口原始详情对象
const updateRecordsNodes = computed<ApprovalProgressNode[]>(() => {
  return currentRecords.value.map((record, index) => {
    const isCreate = isCreateRecord(record.updateDetails);
    return {
      nodeCode: String(index),
      nodeName: isCreate ? '创建账号' : '信息更新',
      statusText: isCreate ? '创建' : '更新',
      status: isCreate ? 'initiate' : 'pass',
      finishTime: record.updateTime,
      approverText: isCreate ? '创建账号' : '信息更新',
      message: getUpdateRecordContent(record.updateDetails)
    };
  });
});

const buildRows = (fields: DetailField[]) => {
  const rows: DetailField[][] = [];
  let row: DetailField[] = [];
  let usedSpan = 0;

  fields.forEach((field) => {
    const span = field.span || 1;
    if (usedSpan + span > 3) {
      rows.push(row);
      row = [];
      usedSpan = 0;
    }
    row.push(field);
    usedSpan += span;
    if (usedSpan === 3) {
      rows.push(row);
      row = [];
      usedSpan = 0;
    }
  });

  if (row.length) rows.push(row);
  return rows;
};

const currentBasicRows = computed(() => buildRows(currentBasicFields.value));
const currentCertificateRows = computed(() => buildRows(currentCertificateFields.value));

const getItemClass = (item: DetailField) => ({
  'span-2': item.span === 2,
  'full-item': item.span === 3
});

const getRowKey = (row: DetailField[]) => row.map((item) => item.label).join('-');

const personalEditKeyMap: Record<string, 'phone' | 'email' | 'address'> = {
  联系电话: 'phone',
  电子邮箱: 'email',
  联系地址: 'address'
};

const enterpriseEditKeyMap: Record<string, 'legalPersonPhone' | 'legalPersonEmail'> = {
  法定代表人手机号: 'legalPersonPhone',
  法定代表人邮箱: 'legalPersonEmail'
};

const isEditableBasicField = (label: string) => {
  if (!isEditMode.value) return false;
  if (isEnterprise.value) {
    return label in enterpriseEditKeyMap;
  }
  return label in personalEditKeyMap;
};

const getPersonalEditKey = (label: string) => personalEditKeyMap[label];

const getEnterpriseEditKey = (label: string) => enterpriseEditKeyMap[label];

const handleFieldInput = (label: string, value: string) => {
  const sanitizedValue = ['联系电话', '法定代表人手机号'].includes(label)
    ? value.replace(/\D/g, '')
    : ['电子邮箱', '法定代表人邮箱'].includes(label)
      ? value.replace(/[\u4e00-\u9fff]/g, '')
      : value;

  if (isEnterprise.value) {
    enterpriseForm[getEnterpriseEditKey(label)] = sanitizedValue;
  } else {
    personalForm[getPersonalEditKey(label)] = sanitizedValue;
  }
};

// 下载用户身份凭证：调 /basic-support/user/downloadCredential，得到 ZIP 后本地保存
// 裸 axios + blob 绕过统一拦截器业务码校验；若后端返回 JSON 错误体需先识别
const downloadingCredential = ref(false);
const handleDownloadUserCredential = async () => {
  const userId = detailRecord.value?.userId != null ? String(detailRecord.value.userId) : '';
  if (!userId) {
    ElMessage.warning('缺少用户ID');
    return;
  }
  if (downloadingCredential.value) return;
  downloadingCredential.value = true;
  try {
    const res = await downloadUserCredential(userId);
    const contentType = (res.headers['content-type'] || '') as string;
    if (contentType.includes('application/json')) {
      const text = await (res.data as Blob).text();
      const err = JSON.parse(text || '{}');
      ElMessage.error(err.msg || '身份凭证下载失败');
      return;
    }
    const fileName = decodeURIComponent(res.headers['download-filename'] || '') || `user_credential_${userId}.zip`;
    FileSaver.saveAs(new Blob([res.data]), fileName);
  } catch (e) {
    console.error('下载用户身份凭证失败:', e);
    ElMessage.error('身份凭证下载失败');
  } finally {
    downloadingCredential.value = false;
  }
};

const previewFile = (fileUrl: string, fileName?: string) => {
  // fileUrl 可能是完整URL或ossId
  // 如果是完整URL，需要提取ossId
  let ossId = fileUrl;
  if (fileUrl.includes('/resource/oss/preview/local/')) {
    ossId = fileUrl.split('/resource/oss/preview/local/')[1];
  } else if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
    // 如果是其他格式的URL，尝试从URL中提取文件路径
    try {
      const url = new URL(fileUrl);
      ossId = url.pathname.split('/').pop() || fileUrl;
    } catch {
      ossId = fileUrl;
    }
  }
  openFilePreview(ossId, fileName || ossId);
};

// 判断业务身份是否有认证材料
const hasAuthMaterials = (identity: BusinessIdentityItem) => {
  return !!(identity.tradeUrl || identity.securityUrl || identity.capabilityUrl || identity.creditUrl || identity.otherUrl);
};

// 经办人凭证下载：支持多经办人各自 loading，且能正确处理错误 JSON
const downloadingAgentIds = ref<Set<string>>(new Set());
const handleDownloadAgentCredential = async (agentId: number | string) => {
  const key = String(agentId);
  if (!key || downloadingAgentIds.value.has(key)) return;
  downloadingAgentIds.value.add(key);
  try {
    const res = await downloadAgentCredential(key);
    // 裸 axios + blob 绕过统一拦截器业务码校验，若后端返回 JSON 错误体需先识别
    const contentType = (res.headers['content-type'] || '') as string;
    if (contentType.includes('application/json')) {
      const text = await (res.data as Blob).text();
      const err = JSON.parse(text || '{}');
      ElMessage.error(err.msg || '经办人凭证下载失败');
      return;
    }
    const fileName = decodeURIComponent(res.headers['download-filename'] || '') || `agent_credential_${key}.zip`;
    FileSaver.saveAs(new Blob([res.data]), fileName);
  } catch (e) {
    console.error('下载经办人凭证失败:', e);
    ElMessage.error('经办人凭证下载失败');
  } finally {
    downloadingAgentIds.value.delete(key);
  }
};
</script>

<style lang="scss" scoped>
.full-item {
  grid-column: span 3;
}

.file-list {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 20px;

  .el-button {
    padding: 0;
  }
  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

.agent-company-item {
  &:not(:last-child) {
    margin-bottom: 24px;
    padding-bottom: 24px;
    border-bottom: 1px solid #f0f0f0;
  }
}

:deep(.el-button.is-link) {
  height: auto;
  padding: 0;
  font-size: 14px;
}

.edit-input {
  width: 100%;
  max-width: 280px;
}
</style>
