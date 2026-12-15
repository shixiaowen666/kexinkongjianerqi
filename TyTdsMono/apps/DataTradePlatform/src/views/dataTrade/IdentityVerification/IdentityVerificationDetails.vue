<!--
  标题：      IdentityVerificationDetails.vue
  功能：      身份审核详情
  说明：      展示主体基础信息、证件信息、业务身份认证与审核记录
  当前版本：  1.1
  修改记录：
    - 2026-09-22：修复审核记录标题与 AuditTimeline 标题重复展示（修改人：郭旭东）
    - 2026-10-11：身份证件信息移除审核人员、审核时间
    - 2026-10-13：证件号码、手机号、法定代表人证件号/手机号改用 @trustspace/components 的 Desensitize 组件脱敏（沈鑫）
    - 2026-10-29：服务商类型多值按逗号拆分后逐项字典匹配 -yaolei
    - 2026-11-09 沈鑫：营业期限/身份证有效期改用公共组件 TimeRangeText 统一展示（长期时 end 传「长期」原样展示，带时分秒 hover 显示完整时间）；删除本地 formatCertValidPeriod/formatBusinessTermPeriod
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 goBack） -->
      <BackBar @click="goBack" />

      <div class="detail-card">
        <!-- 基础信息 -->
        <div class="section-title">基础信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <!-- 个人 -->
            <template v-if="detail.identityType === 'personal'">
              <div class="info-row">
                <div class="info-item"><span class="info-label">姓名：</span>{{ detail.name || '无' }}</div>
                <div class="info-item">
                  <span class="info-label">证件类型：</span
                  >{{ getCertTypeText(detailData?.personApply?.certType || '') || detail.idCardType || '无' }}
                </div>
                <div class="info-item">
                  <span class="info-label">证件号码：</span>
                  <Desensitize :value="detail.idCardNo" type="idCard" scene="detail" empty-text="无" />
                </div>
              </div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">手机号：</span>
                  <Desensitize :value="detail.contactPhone" type="phone" scene="detail" empty-text="无" />
                </div>
                <div class="info-item"><span class="info-label">电子邮箱：</span>{{ detail.email || '无' }}</div>
                <div class="info-item"><span class="info-label">联系地址：</span>{{ detail.address || '无' }}</div>
              </div>
              <div class="info-row">
                <div v-if="isAuditFinished" class="info-item"><span class="info-label">主体身份标识：</span>{{ detail.identityCode || '无' }}</div>
                <div v-if="isAuditFinished" class="info-item link-item">
                  <span class="info-label">可信身份凭证：</span>
                  <el-link type="primary" underline="never" @click="handleViewCredential">证书下载</el-link>
                </div>
                <div class="info-item"><span class="info-label">推荐人：</span>{{ detail.referrerUserName || '无' }}</div>
              </div>
            </template>

            <!-- 企业 -->
            <template v-else>
              <div class="info-row">
                <div class="info-item"><span class="info-label">企业名称：</span>{{ detail.enterpriseName || '无' }}</div>
                <div class="info-item"><span class="info-label">统一社会信用代码：</span>{{ detail.creditCode || '无' }}</div>
                <div class="info-item"><span class="info-label">住所：</span>{{ detail.regAddress || '无' }}</div>
              </div>
              <div class="info-row">
                <div class="info-item"><span class="info-label">注册资本：</span>{{ detail.regCapital ? `${detail.regCapital} 万元` : '无' }}</div>
                <div class="info-item"><span class="info-label">成立日期：</span>{{ detail.regDate || '无' }}</div>
                <div class="info-item"><span class="info-label">行业类型：</span>{{ getIndustryTypeName(detail.industryType) }}</div>
              </div>
              <div class="info-row">
                <!-- 营业期限范围走公共组件 TimeRangeText：长期时 end 传「长期」，带时分秒时 hover 显示完整时间 -->
                <div class="info-item">
                  <span class="info-label">营业期限：</span>
                  <span class="info-value">
                    <TimeRangeText :start="detail.businessTermStart" :end="detail.businessTermEnd" placeholder="无" />
                  </span>
                </div>
                <div class="info-item"><span class="info-label">法人或其他类型：</span>{{ detail.orgTypeName || '无' }}</div>
                <div class="info-item"><span class="info-label">法定代表人：</span>{{ detail.legalPerson || '无' }}</div>
              </div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">法定代表人证件号：</span>
                  <Desensitize :value="detail.legalRepCertNo" type="idCard" scene="detail" empty-text="无" />
                </div>
                <div class="info-item">
                  <span class="info-label">法定代表人手机号：</span>
                  <Desensitize :value="detail.legalPersonPhone" type="phone" scene="detail" empty-text="无" />
                </div>
                <div class="info-item"><span class="info-label">法定代表人邮箱：</span>{{ detail.legalPersonEmail || '无' }}</div>
              </div>
              <div class="info-row">
                <div v-if="isAuditFinished" class="info-item"><span class="info-label">主体身份标识：</span>{{ detail.identityCode || '无' }}</div>
                <div v-if="isAuditFinished" class="info-item link-item">
                  <span class="info-label">可信身份凭证：</span>
                  <el-link type="primary" underline="never" @click="handleViewCredential">证书下载</el-link>
                </div>
                <div class="info-item"><span class="info-label">推荐人：</span>{{ detail.referrerUserName || '无' }}</div>
              </div>
              <div class="info-row business-scope-row">
                <div class="info-item business-scope-item">
                  <span class="info-label">经营范围：</span>
                  <span class="business-scope-text">{{ detail.businessScope || '无' }}</span>
                </div>
              </div>
            </template>
          </div>
        </div>

        <!-- 身份证件信息 -->
        <div class="section-title">身份证件信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <!-- 个人身份证件 -->
            <template v-if="detail.identityType === 'personal'">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">证件类型：</span>
                  <span class="info-value">{{ getCertTypeText(detailData?.personApply?.certType || '') || detail.idCardType || '无' }}</span>
                </div>
                <div class="info-item info-item--top">
                  <span class="info-label">证件照片：</span>
                  <span class="info-value file-link-list">
                    <template v-if="detail.idCardFiles?.length">
                      <el-link
                        v-for="(file, idx) in detail.idCardFiles"
                        :key="idx"
                        type="primary"
                        underline="never"
                        @click="handleDownload(file.ossId, file.name)"
                      >
                        {{ file.name || '无' }}
                      </el-link>
                    </template>
                    <span v-else>无</span>
                  </span>
                </div>
                <div class="info-item">
                  <span class="info-label">身份证有效期：</span>
                  <span class="info-value">
                    <TimeRangeText :start="detail.certValidStart" :end="detail.certValidEnd" placeholder="无" />
                  </span>
                </div>
              </div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">证件上传时间：</span>
                  <span class="info-value">{{ detailData?.personApply?.basicSubmitTime || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">认证方式：</span>
                  <span class="info-value">{{ authMethodLabel || '无' }}</span>
                </div>
              </div>
            </template>
            <!-- 企业身份证件 -->
            <template v-else>
              <div class="info-row">
                <div class="info-item info-item--top">
                  <span class="info-label">营业执照：</span>
                  <span class="info-value file-link-list">
                    <template v-if="detail.businessLicenseFiles?.length">
                      <el-link
                        v-for="(file, idx) in detail.businessLicenseFiles"
                        :key="idx"
                        type="primary"
                        underline="never"
                        @click="handleDownload(file.ossId, file.name)"
                      >
                        {{ file.name || '无' }}
                      </el-link>
                    </template>
                    <span v-else>无</span>
                  </span>
                </div>
                <div class="info-item info-item--top">
                  <span class="info-label">法人证件照片：</span>
                  <span class="info-value file-link-list">
                    <template v-if="detail.idCardFiles?.length">
                      <el-link
                        v-for="(file, idx) in detail.idCardFiles"
                        :key="idx"
                        type="primary"
                        underline="never"
                        @click="handleDownload(file.ossId, file.name)"
                      >
                        {{ file.name || '无' }}
                      </el-link>
                    </template>
                    <span v-else>无</span>
                  </span>
                </div>
                <div class="info-item">
                  <span class="info-label">证件上传时间：</span>
                  <span class="info-value">{{ detailData?.companyApply?.basicSubmitTime || '无' }}</span>
                </div>
              </div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">认证方式：</span>
                  <span class="info-value">{{ authMethodLabel || '无' }}</span>
                </div>
              </div>
            </template>
          </div>
        </div>

        <!-- 业务身份认证 -->
        <div class="section-title">业务身份认证</div>
        <div class="detail-section">
          <div class="info-panel">
            <template v-if="detail.businessIdentities && detail.businessIdentities.length > 0">
              <div v-for="(identity, index) in detail.businessIdentities" :key="index" class="info-row">
                <div class="info-item">
                  <span class="info-label">业务身份：</span>
                  <span class="info-value">{{ identity.identityName || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">服务商类型：</span>
                  <span class="info-value">
                    {{ identity.identityType === 'service' ? formatServiceTypeLabels(identity.dtServiceType) : '无' }}
                  </span>
                </div>
                <div class="info-item info-item--top">
                  <span class="info-label">认证材料：</span>
                  <span class="info-value file-link-list">
                    <template v-if="identity.files?.length">
                      <el-link
                        v-for="(file, idx) in identity.files"
                        :key="idx"
                        type="primary"
                        underline="never"
                        @click="handleDownload(file.ossId, file.name)"
                      >
                        {{ file.name || file.ossId }}
                      </el-link>
                    </template>
                    <span v-else>无</span>
                  </span>
                </div>
              </div>
            </template>
            <div v-else class="info-row">
              <div class="info-item">
                <span class="info-label">业务身份：</span>
                <span class="info-value">无</span>
              </div>
              <div class="info-item">
                <span class="info-label">服务商类型：</span>
                <span class="info-value">无</span>
              </div>
              <div class="info-item">
                <span class="info-label">认证材料：</span>
                <span class="info-value">无</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 审核记录：标题由 AuditTimeline 统一渲染，避免与页面 section-title 重复 -->
        <template v-if="auditRecordsLoading">
          <div class="section-title">审核记录</div>
          <div class="detail-section record-section">
            <Loading visible text="审批记录加载中..." />
          </div>
        </template>
        <AuditTimeline v-else :nodes="auditNodes" title="审核记录" empty-text="暂无审批记录" />
      </div>
    </div>
    <div v-if="showApprovalActions" class="detail-page-footer">
      <el-button class="reject-btn" type="primary" plain @click="handleReject">驳回</el-button>
      <el-button type="primary" @click="handlePass">通过</el-button>
    </div>
  </div>

  <ApprovalOpinionDialog v-model="auditDialogVisible" :type="auditType" :loading="submitting" @confirm="handleAuditConfirm" />

  <!-- 文件预览弹窗 -->
  <FileViewer v-model="previewVisible" :oss-id="previewOssId" :file-name="previewFileName" :show-download="true" />
</template>

<script lang="ts" setup name="IdentityVerificationDetails">
import { computed, reactive, ref, onMounted, getCurrentInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { getIdentityAuditDetail, completeIdentityAudit, rejectIdentityAudit, downloadTrustedCredential } from '@/api/dataTrade/identityAudit';
import { saveAs } from 'file-saver';
import { blobValidate } from '@/utils/ruoyi';
import type { AuthAuditDetailVo, AuthBusinessIdentityVo, DtCompanyAuthApplyVo } from '@/api/dataTrade/identityAudit/types';
import ApprovalOpinionDialog, { type ApprovalConfirmPayload, type ApprovalType } from './components/ApprovalOpinionDialog.vue';
import FileViewer from '@/components/FileViewer/index.vue';
import { AuditTimeline, BackBar, Desensitize, TimeRangeText } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
import type { ComponentInternalInstance } from 'vue';
import { toRefs } from 'vue';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryCodeCascaderOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, transformIndustryCategoryCodeCascaderOptions } from '@/components/IndustryCategorySidebar/utils';
import { flowHisTaskList } from '@/api/connector/auth';
import Loading from '@/components/Loading/index.vue';

// 获取字典数据
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status, dt_org_type, trade_certtype, wf_task_status, dt_person_auth_method, dt_company_auth_method, dt_service_type } =
  toRefs<any>(
    proxy?.useDict(
      'wf_business_status',
      'dt_org_type',
      'trade_certtype',
      'wf_task_status',
      'dt_person_auth_method',
      'dt_company_auth_method',
      'dt_service_type'
    )
  );

interface IdentityDetail {
  identityType: 'personal' | 'enterprise';
  // 个人
  name?: string;
  idCardType?: string;
  idCardNo?: string;
  contactPhone?: string;
  email?: string;
  address?: string;
  // 企业
  enterpriseName?: string;
  creditCode?: string;
  regAddress?: string;
  regCapital?: string;
  regDate?: string;
  industryType?: string;
  /** 营业期限原始起止值（供 TimeRangeText 渲染；长期标识时 businessTermEnd 传「长期」） */
  businessTermStart?: string;
  businessTermEnd?: string;
  /** 法人或其他组织类型（dt_org_type 字典 label） */
  orgTypeName?: string;
  businessScope?: string;
  legalPerson?: string;
  legalPersonPhone?: string;
  legalPersonEmail?: string;
  /** 法定代表人或证件号 */
  legalRepCertNo?: string;
  // 通用
  identityCode: string;
  identityCredential: string;
  certType?: string;
  certFiles: Array<{ ossId: string; name: string }>;
  /** 个人：证件照片文件；企业：法人证件照片文件 */
  idCardFiles?: Array<{ ossId: string; name: string }>;
  /** 企业：营业执照文件 */
  businessLicenseFiles?: Array<{ ossId: string; name: string }>;
  /** 认证方式原始值（个人走 dt_person_auth_method，企业走 dt_company_auth_method 字典，实际展示用 computed） */
  authMethodValue?: string;
  /** 身份证有效期原始起止值（供 TimeRangeText 渲染；长期标识时 certValidEnd 传「长期」） */
  certValidStart?: string;
  certValidEnd?: string;
  certUploadTime: string;
  auditStatus: string;
  auditOpinion: string;
  roleType: string;
  verificationMaterials: Array<{ ossId: string; name: string }>;
  /** 业务身份认证列表：每项对应一种业务身份及其认证材料 */
  businessIdentities: BusinessIdentityRow[];
  /** 推荐人姓名 */
  referrerUserName?: string;
}

/** 业务身份认证行：与基础支撑平台 UserAuthDetail 结构保持一致 */
interface BusinessIdentityRow {
  identityType: string; // consumer / provider / service
  identityName: string; // 使用方 / 提供方 / 服务商
  dtServiceType: string; // 服务商类型（字典 dt_service_type；仅服务商）
  files: Array<{ ossId: string; name: string; fileUrl?: string }>;
}

const route = useRoute();
const router = useRouter();

const loading = ref(false);
const detailData = ref<AuthAuditDetailVo | null>(null);

// 审核记录节点（使用公共组件类型）
const auditNodes = ref<ApprovalProgressNode[]>([]);

// 流程原始节点数据：用于提取当前办理人名称
const flowTaskRows = ref<Record<string, any>[]>([]);

// 审批记录加载状态：接口未返回前展示 Loading 组件
const auditRecordsLoading = ref(true);

// 行业分类级联选择器选项
const industryTypeCascaderOptions = ref<IndustryCategoryCodeCascaderOption[]>([]);

const isApprovalMode = computed(() => ['approve', 'approval'].includes(String(route.query.mode ?? '')));
const auditStatusFromRoute = computed(() => route.query.authStatus as string | undefined);

// 认证方式展示文案：字典异步加载，用 computed 才能在字典就绪后自动刷新
// 个人走 dt_person_auth_method，企业走 dt_company_auth_method
const authMethodLabel = computed(() => {
  const raw = detail.authMethodValue;
  if (raw === undefined || raw === null || raw === '') return '无';
  const dict = detail.identityType === 'personal' ? dt_person_auth_method?.value : dt_company_auth_method?.value;
  if (!Array.isArray(dict) || dict.length === 0) return '无';
  const valueStr = String(raw);
  const item = dict.find((d: any) => String(d.value) === valueStr);
  return item?.label || '无';
});

// 是否已完成（审核通过）：仅此状态下展示"可信身份凭证"
const isAuditFinished = computed(() => {
  const status = detailData.value?.authStatus ?? auditStatusFromRoute.value;
  const statusValue = String(status ?? '').toLowerCase();
  const dictLabel = String(
    (wf_business_status?.value || []).find((item: { value?: unknown; label?: unknown }) => String(item.value).toLowerCase() === statusValue)?.label ||
      ''
  );
  const statusText = `${statusValue} ${dictLabel}`;
  return ['finish', 'approve', 'passed', 'completed', '开通', '通过', '完成', '已完成'].some((keyword) => statusText.includes(keyword));
});

// 是否已进入已开通身份查看模式：与基础支撑平台一致，不再按审核中身份展示
const shouldShowHeldIdentities = computed(() => isAuditFinished.value || String(route.query.identityOpen ?? '') === '1');

// 判断是否显示审批按钮：审批模式 + 状态为审核中(waiting)
const showApprovalActions = computed(() => {
  if (!isApprovalMode.value) return false;

  // 优先使用API返回的状态数据
  if (detailData.value?.authStatus) {
    // 后端返回的可能是英文值(waiting)或中文值(审核中)，都要支持
    return detailData.value.authStatus === 'waiting' || detailData.value.authStatus === '审核中';
  }

  // 兼容：如果API数据未加载，使用路由参数判断
  const status = auditStatusFromRoute.value;
  return status === 'waiting' || status === '审核中';
});

/**
 * 加载身份审核详情数据
 */
const loadDetailData = async () => {
  // ⚠️ 注意：applyId是长整型,直接用字符串,不要转Number(会丢失精度)
  const applyIdStr = String(route.query.id || '');
  const subjectCategory = route.query.type === 'personal' ? '0' : '1';

  if (!applyIdStr) {
    ElMessage.error('缺少申请ID参数');
    return;
  }

  loading.value = true;
  try {
    const res = await getIdentityAuditDetail({
      applyId: applyIdStr, // ⚠️ 直接传字符串,后端会自动转换
      subjectCategory
    });

    if (res.code === 200 && res.data) {
      detailData.value = res.data;
      // 更新 detail 对象
      updateDetailFromApi(res.data);
      // 获取审批记录（使用 applyId 作为 businessId）
      await getFlowHistory(res.data?.applyId || applyIdStr);
    } else {
      ElMessage.error(res.msg || '获取详情失败');
    }
  } catch (err) {
    console.error('加载详情失败：', err);
    ElMessage.error('获取详情失败');
  } finally {
    loading.value = false;
  }
};

/**
 * 将API返回的数据转换为页面显示格式
 */
const updateDetailFromApi = (apiData: AuthAuditDetailVo) => {
  const isPersonal = apiData.subjectCategory === '0' || apiData.subjectCategory === 'person';

  // 更新基础信息
  detail.identityType = isPersonal ? 'personal' : 'enterprise';
  detail.auditStatus = getAuditStatusText(apiData.authStatus);

  if (isPersonal && apiData.personApply) {
    // 个人信息
    const person = apiData.personApply;
    detail.name = person.realName || '';
    detail.idCardType = getCertTypeText(person.certType || '');
    detail.idCardNo = person.certNo || '';
    detail.contactPhone = person.phonenumber || '';
    detail.email = person.email || '';
    detail.address = person.contactAddress || '';
    detail.identityCode = person.identityId || '';
    detail.referrerUserName = person.referrerUserName || '';
    detail.identityCredential = person.identityId || ''; // 可信身份凭证ossId
    // 使用ossId和文件名构建对象数组
    detail.certFiles = [
      { ossId: person.certFrontUrl || '', name: person.certFrontUrlFileName || '证件正面' },
      { ossId: person.certBackUrl || '', name: person.certBackUrlFileName || '证件反面' }
    ].filter((file) => Boolean(file.ossId));
    // 个人：证件照片
    detail.idCardFiles = detail.certFiles;
    // 个人认证方式（走 dt_person_auth_method 字典）
    detail.authMethodValue = (person as any).authMethod ?? '';
    // 身份证有效期：保留原始起止值；长期标识或无截止日期时 end 传「长期」，由 TimeRangeText 原样展示
    detail.certValidStart = person.certValidStart || '';
    detail.certValidEnd = String(person.certValidLongTerm || '') === '1' || !person.certValidEnd ? '长期' : person.certValidEnd;
    detail.certUploadTime = person.basicSubmitTime || '';
    detail.auditOpinion = person.approveRemark || '无';
    detail.roleType = getBusinessIdentityText(person.businessIdentity || '');
    detail.verificationMaterials = [
      { ossId: person.tradeCommitmentUrl || '', name: person.tradeCommitmentUrlFileName || '数据交易承诺函' },
      { ossId: person.securityCommitmentUrl || '', name: person.securityCommitmentUrlFileName || '数据安全承诺书' }
    ].filter((file) => Boolean(file.ossId));
    // 与基础支撑平台一致：审核完成/已开通展示已持有身份，否则展示待开通身份
    detail.businessIdentities = mapBusinessIdentities(shouldShowHeldIdentities.value ? apiData.heldIdentities : apiData.pendingIdentities);
  } else if (!isPersonal && apiData.companyApply) {
    // 企业信息
    const company = apiData.companyApply;
    detail.enterpriseName = company.orgName || '';
    detail.certType = getOrgTypeText(company.orgType || '');
    detail.creditCode = company.creditCode || '';
    detail.regAddress = company.registeredAddress || '';
    detail.regCapital = company.registeredCapital || '';
    detail.regDate = formatDateOnly(company.establishDate || '');
    detail.industryType = company.industryType || '';
    // 营业期限：保留原始起止值；businessTermLongTerm（1=长期）或无截止日期时 end 传「长期」，由 TimeRangeText 原样展示
    detail.businessTermStart = company.businessTermStart || '';
    detail.businessTermEnd = String(company.businessTermLongTerm || '') === '1' || !company.businessTermEnd ? '长期' : company.businessTermEnd;
    // 法人或其他组织类型：走 dt_org_type 字典
    detail.orgTypeName = getOrgTypeText((company as any).orgType || '');
    detail.businessScope = company.businessScope || '';
    detail.legalPerson = company.legalRepName || '';
    detail.legalPersonPhone = company.legalRepPhone || '';
    detail.legalPersonEmail = company.legalRepEmail || '';
    detail.legalRepCertNo = (company as any).legalRepCertNo || '';
    detail.identityCode = String(company.identityId || '');
    detail.referrerUserName = company.referrerUserName || '';
    detail.identityCredential = company.identityId || ''; // 可信身份凭证ossId
    // 使用ossId和文件名构建对象数组
    detail.certFiles = [
      { ossId: company.businessLicenseUrl || '', name: company.businessLicenseUrlFileName || '营业执照' },
      { ossId: company.legalRepCertFrontUrl || '', name: company.legalRepCertFrontUrlFileName || '法人身份证正面' },
      { ossId: company.legalRepCertBackUrl || '', name: company.legalRepCertBackUrlFileName || '法人身份证反面' }
    ].filter((file) => Boolean(file.ossId));
    // 企业：营业执照单独一列
    detail.businessLicenseFiles = [
      { ossId: company.businessLicenseUrl || '', name: (company as any).businessLicenseUrlFileName || '营业执照' }
    ].filter((file) => Boolean(file.ossId));
    // 企业：法人证件照片（人像面 + 国徽面）
    detail.idCardFiles = [
      { ossId: company.legalRepCertFrontUrl || '', name: (company as any).legalRepCertFrontUrlFileName || '身份证人像面' },
      { ossId: company.legalRepCertBackUrl || '', name: (company as any).legalRepCertBackUrlFileName || '身份证国徽面' }
    ].filter((file) => Boolean(file.ossId));
    // 企业认证方式（走 dt_company_auth_method 字典，法人 legalRepAuthMethod）
    detail.authMethodValue = (company as any).legalRepAuthMethod ?? '';
    detail.certUploadTime = company.basicSubmitTime || '';
    detail.auditStatus = getAuditStatusText(company.authStatus || '');
    detail.auditOpinion = company.remark || '无';
    detail.roleType = getCompanyRoleType(company);
    detail.verificationMaterials = [
      { ossId: company.consumerTradeUrl || '', name: company.consumerTradeUrlFileName || '使用方数据交易承诺函' },
      { ossId: company.consumerSecurityUrl || '', name: company.consumerSecurityUrlFileName || '使用方数据安全承诺书' },
      { ossId: company.providerTradeUrl || '', name: company.providerTradeUrlFileName || '提供方数据交易承诺函' },
      { ossId: company.providerSecurityUrl || '', name: company.providerSecurityUrlFileName || '提供方数据安全承诺书' },
      { ossId: company.serviceCapabilityUrl || '', name: company.serviceCapabilityUrlFileName || '服务能力证明' },
      { ossId: company.serviceCreditUrl || '', name: company.serviceCreditUrlFileName || '服务信用证明' },
      { ossId: company.serviceOtherUrl || '', name: company.serviceOtherUrlFileName || '其他文件' }
    ].filter((file) => Boolean(file.ossId));
    // 与基础支撑平台一致：审核完成/已开通展示已持有身份，否则展示待开通身份
    detail.businessIdentities = mapBusinessIdentities(shouldShowHeldIdentities.value ? apiData.heldIdentities : apiData.pendingIdentities);
  }

  // 注意：不再从API直接使用 auditRecords，改用 flowHisTaskList 接口获取
};

const formatDateOnly = (value: string) => {
  if (!value) return '无';
  const text = String(value).trim();
  return text ? text.slice(0, 10) : '无';
};

/**
 * 通用字典标签查找（兼容模板自动解包后的数组和ref对象）
 */
const getDictLabel = (dictRef: any, value: string) => {
  if (!value) return '';
  const dictData = Array.isArray(dictRef) ? dictRef : dictRef?.value || [];
  if (!Array.isArray(dictData)) return '';
  const valueStr = String(value);
  const item = dictData.find((item: any) => item.value === valueStr);
  return item?.label || '';
};

/** 服务商类型：按逗号拆分后逐项匹配字典，再逗号拼接 */
const formatServiceTypeLabels = (value?: string) => {
  if (value == null || value === '') return '无';
  const labels = String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => getDictLabel(dt_service_type, item) || item);
  return labels.length ? labels.join(',') : '无';
};

/**
 * 获取审核状态显示文本（使用字典）
 */
const getAuditStatusText = (status: string) => {
  if (!wf_business_status?.value || !Array.isArray(wf_business_status.value)) return status || '无';
  const valueStr = String(status);
  const item = wf_business_status.value.find((item: any) => item.value === valueStr);
  return item?.label || status || '无';
};

/**
 * 获取流程状态显示文本（使用字典）
 */
const getFlowStatusText = (flowStatus: string) => {
  if (!wf_task_status?.value || !Array.isArray(wf_task_status.value)) return flowStatus || '';
  const valueStr = String(flowStatus);
  const item = wf_task_status.value.find((item: any) => item.value === valueStr);
  return item?.label || flowStatus || '';
};

const isSubmitFlowTask = (item: Record<string, any>) => {
  const nodeCode = String(item.nodeCode || '').toLowerCase();
  const flowStatus = String(item.flowStatus || '').toLowerCase();
  const nodeName = String(item.nodeName || '');
  // 注意：customNode 表示业务自定义节点，不等同于发起节点，不能作为判定条件
  return nodeCode === 'start' || flowStatus === 'start' || nodeName.includes('发起') || nodeName.includes('提交');
};

/**
 * 计算审核记录办理人展示文案
 * - 发起申请节点：显示申请人/创建人名称
 * - 待办节点：显示等待办理人文案
 * - 已办节点：显示办理人昵称
 */
const resolveFlowApproverText = (item: Record<string, any>): string => {
  if (isSubmitFlowTask(item)) {
    return (
      item.createByName ||
      item.approveName ||
      item.approverName ||
      detailData.value?.personApply?.realName ||
      detailData.value?.companyApply?.orgName ||
      ''
    );
  }
  if (String(item.flowStatus || '').toLowerCase() === 'waiting') {
    return item.assigneeText || item.approveName || item.approverName || '';
  }
  return item.approveName || item.approverName || '';
};

const resolveFlowNodeName = (item: Record<string, any>) => {
  return item.nodeName || item.taskName || item.name || item.activityName || '';
};

/**
 * 流程历史节点归一化为 AuditTimeline 的审批节点结构
 */
const normalizeFlowTask = (item: Record<string, any>, index: number): ApprovalProgressNode => ({
  nodeCode: String(item.id || item.taskId || index),
  nodeName: resolveFlowNodeName(item),
  status: isSubmitFlowTask(item) ? 'submit' : item.flowStatus || '',
  statusText: getFlowStatusText(item.flowStatus) || item.flowStatusName || '',
  finishTime: item.createTime,
  approverText: resolveFlowApproverText(item),
  message: item.message
});

const getFlowTaskList = (data: Record<string, any> = {}) => {
  if (Array.isArray(data)) return data;
  return data.list || [];
};

/**
 * 获取流程历史审批记录
 */
const getFlowHistory = async (businessId?: string | number) => {
  if (!businessId) {
    auditRecordsLoading.value = false;
    return;
  }
  auditRecordsLoading.value = true;
  try {
    const res = await flowHisTaskList(businessId);
    // 保留 flowHisTaskList 返回的节点顺序，避免前端按时间字段重新排序导致流程顺序变化
    const flowTasks = getFlowTaskList(res.data || {});
    flowTaskRows.value = flowTasks;
    auditNodes.value = flowTasks.map(normalizeFlowTask);
  } catch (err) {
    console.error('获取审批记录失败:', err);
  } finally {
    auditRecordsLoading.value = false;
  }
};

/**
 * 获取证件类型显示文本（个人使用 trade_certtype 字典）
 */
const getCertTypeText = (certType: string) => {
  if (!certType) return '无';
  // 个人证件类型使用 trade_certtype 字典
  if (!trade_certtype?.value || !Array.isArray(trade_certtype.value)) {
    console.warn('trade_certtype字典未加载或格式不正确:', trade_certtype?.value);
    return certType;
  }
  // 确保值转换为字符串进行匹配
  const valueStr = String(certType);
  const item = trade_certtype.value.find((item: any) => String(item.value) === valueStr);
  return item?.label || certType;
};

/**
 * 获取组织类型显示文本（使用字典）
 */
const getOrgTypeText = (orgType: string) => {
  if (!orgType) return '无';
  if (!dt_org_type?.value || !Array.isArray(dt_org_type.value)) {
    console.warn('dt_org_type字典未加载或格式不正确:', dt_org_type?.value);
    return orgType;
  }
  // 确保值转换为字符串进行匹配
  const valueStr = String(orgType);
  const item = dt_org_type.value.find((item: any) => String(item.value) === valueStr);
  return item?.label || orgType;
};

/**
 * 获取业务身份显示文本
 */
const getBusinessIdentityText = (businessIdentity: string) => {
  if (!businessIdentity) return '无';
  const identityMap: Record<string, string> = {
    'consumer': '使用方',
    'provider': '提供方',
    'service': '服务商'
  };
  return identityMap[businessIdentity] || businessIdentity;
};

const mapBusinessIdentityFiles = (identity: AuthBusinessIdentityVo) => {
  const result: Array<{ ossId: string; name: string; fileUrl?: string }> = [];
  // 优先使用后端返回的 *UrlList 数组（含 fileName / fileUrl / ossId）
  const lists = [identity.tradeUrlList, identity.securityUrlList, identity.capabilityUrlList, identity.creditUrlList, identity.otherUrlList];
  for (const list of lists) {
    if (Array.isArray(list)) {
      for (const item of list) {
        if (item?.ossId) {
          result.push({ ossId: item.ossId, name: item.fileName || '', fileUrl: item.fileUrl });
        }
      }
    }
  }
  // fallback：如果 *UrlList 为空但有单值 URL，也用 ossId 展示（名称为空）
  if (result.length === 0) {
    const ossIds = [identity.tradeUrl, identity.securityUrl, identity.capabilityUrl, identity.creditUrl, identity.otherUrl];
    for (const ossId of ossIds) {
      if (ossId) result.push({ ossId, name: '' });
    }
  }
  return result;
};

const mapBusinessIdentities = (identities?: AuthBusinessIdentityVo[]) => {
  if (!Array.isArray(identities) || identities.length === 0) return [];
  return identities.map((identity) => ({
    identityType: identity.identityType || '',
    identityName: identity.identityName || getBusinessIdentityText(identity.identityType || ''),
    dtServiceType: identity.dtServiceType || '',
    files: mapBusinessIdentityFiles(identity)
  }));
};

const getCompanyRoleType = (company: DtCompanyAuthApplyVo) => {
  const identityNames = mapBusinessIdentities(shouldShowHeldIdentities.value ? detailData.value?.heldIdentities : detailData.value?.pendingIdentities)
    .map((identity) => identity.identityName)
    .filter(Boolean);
  if (identityNames.length) return identityNames.join('、');

  const roleTypes: string[] = [];
  if (company.consumerCertified === '1' || company.consumerSkip === '0') roleTypes.push('使用方');
  if (company.providerCertified === '1' || company.providerSkip === '0') roleTypes.push('提供方');
  if (company.serviceCertified === '1' || company.serviceSkip === '0') roleTypes.push('服务商');

  return roleTypes.length ? roleTypes.join('、') : '无';
};

// 详情对象：初始为空，等待接口数据填充
const detail = reactive<IdentityDetail>({
  identityType: (route.query.type as 'personal' | 'enterprise') || 'personal',
  name: '',
  idCardType: '',
  idCardNo: '',
  contactPhone: '',
  email: '',
  address: '',
  identityCode: '',
  identityCredential: '',
  referrerUserName: '',
  certType: '',
  certFiles: [],
  authMethodValue: '',
  certValidStart: '',
  certValidEnd: '',
  certUploadTime: '',
  auditStatus: '',
  auditOpinion: '',
  roleType: '',
  verificationMaterials: [],
  businessIdentities: []
});

const goBack = () => {
  router.back();
};

// 可信身份凭证下载中标记，防止重复点击
const credentialDownloading = ref(false);

const handleViewCredential = async () => {
  const identityId = detail.identityCredential;
  if (!identityId) {
    ElMessage.warning('暂无可信身份凭证');
    return;
  }
  if (credentialDownloading.value) return;
  credentialDownloading.value = true;
  try {
    const res = await downloadTrustedCredential(identityId);
    // 后端出错时会返回 JSON 错误体，用 blobValidate 判断
    if (!blobValidate(res)) {
      const text = await (res as unknown as Blob).text();
      try {
        const rsp = JSON.parse(text);
        ElMessage.error(rsp?.msg || '下载失败');
      } catch {
        ElMessage.error('下载失败');
      }
      return;
    }
    saveAs(new Blob([res as unknown as Blob], { type: 'application/zip' }), '可信身份凭证.zip');
  } catch (err) {
    console.error(err);
    ElMessage.error('下载可信身份凭证失败');
  } finally {
    credentialDownloading.value = false;
  }
};

const handleDownload = (ossId: string, fileName: string) => {
  if (!ossId) {
    ElMessage.warning('文件不存在');
    return;
  }

  // 使用预览而不是下载
  previewOssId.value = ossId;
  previewFileName.value = fileName;
  previewFileUrl.value = ''; // 通过ossId预览，不需要fileUrl
  previewVisible.value = true;
};

const auditDialogVisible = ref(false);
const auditType = ref<ApprovalType>('pass');
const submitting = ref(false);

// 文件预览相关状态
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewOssId = ref<string | number>('');
const previewFileName = ref('');

const handlePass = () => {
  auditType.value = 'pass';
  auditDialogVisible.value = true;
};

const handleReject = () => {
  auditType.value = 'reject';
  auditDialogVisible.value = true;
};

const handleAuditConfirm = async (payload: ApprovalConfirmPayload) => {
  if (!detailData.value) {
    ElMessage.error('缺少详情数据');
    return;
  }

  const applyId = detailData.value.applyId;
  // ⚠️ 后端要求传数字格式：'0'个人 / '1'企业（不是person/company）
  const subjectCategory = normalizeSubjectCategory(detailData.value.subjectCategory);

  if (!applyId || !subjectCategory) {
    ElMessage.error('缺少必要参数');
    return;
  }

  submitting.value = true;
  try {
    if (payload.type === 'reject') {
      // 审批驳回（不传taskId,后端自动解析）
      await rejectIdentityAudit({
        applyId,
        subjectCategory,
        message: payload.opinion
      });
      ElMessage.success('已驳回');
    } else {
      // 审批通过（不传taskId,后端自动解析）
      await completeIdentityAudit({
        applyId,
        subjectCategory,
        message: payload.opinion || undefined
      });
      ElMessage.success('已通过');
    }
    auditDialogVisible.value = false;

    // 返回身份审核列表页并刷新
    router.push({
      path: '/dataTradeAudit/dataTrade/IdentityVerification',
      query: { refresh: Date.now().toString() }
    });
  } catch (err) {
    console.error('审批失败:', err);
    ElMessage.error('审批失败');
  } finally {
    submitting.value = false;
  }
};

/**
 * 标准化主体类别为后端要求的格式
 * @param category 原始值（可能是 '0', '1', 'person', 'company'）
 * @returns 数字格式（'0' 个人 / '1' 企业）
 */
const normalizeSubjectCategory = (category: string): string => {
  switch (category) {
    case '0':
    case 'person':
    case '个人':
      return '0';
    case '1':
    case 'company':
    case '企业':
      return '1';
    default:
      return category;
  }
};

/**
 * 根据行业分类code查找名称
 * @param code 行业分类code
 * @returns 行业分类名称，找不到返回code本身或'无'
 */
const getIndustryTypeName = (code: string | null | undefined): string => {
  if (!code) {
    return '无';
  }

  // 递归查找行业分类名称
  const findLabel = (options: IndustryCategoryCodeCascaderOption[], targetCode: string): string | null => {
    for (const option of options) {
      if (option.value === targetCode) {
        return option.label;
      }
      if (option.children && option.children.length > 0) {
        const found = findLabel(option.children, targetCode);
        if (found) {
          return found;
        }
      }
    }
    return null;
  };

  const label = findLabel(industryTypeCascaderOptions.value, code);
  return label || code; // 找不到时返回code本身
};

/**
 * 加载行业分类选项
 */
const fetchIndustryTypeOptions = async () => {
  try {
    const res = await listIndustryCategory();
    const rows = extractIndustryCategoryRows(res);
    // 使用 transformIndustryCategoryCodeCascaderOptions，value为code而不是id
    industryTypeCascaderOptions.value = transformIndustryCategoryCodeCascaderOptions(rows);
  } catch (err) {
    console.error('加载行业分类失败：', err);
  }
};

// 页面加载时获取详情数据
onMounted(() => {
  fetchIndustryTypeOptions();
  loadDetailData();
});
</script>

<style lang="scss" scoped>
/* 详情字段 label / 值同一行垂直居中（附件列表、经营范围等仍顶对齐） */
.info-panel .info-item {
  align-items: center;

  &.business-scope-item,
  &.link-item,
  &.info-item--top {
    align-items: flex-start;
  }

  .info-label {
    line-height: 24px;
  }
}

.wide-item {
  grid-column: span 2;
}

.business-scope-row {
  .business-scope-item {
    grid-column: 1 / -1;
    display: block;
  }

  .business-scope-text {
    white-space: normal;
    overflow-wrap: anywhere;
    word-break: break-all;
  }
}

.link-item {
  display: flex;
  align-items: center;
  flex-wrap: wrap;

  :deep(.el-link + .el-link),
  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

// 审核记录时间轴（公共组件 AuditTimeline 自带标题与卡片样式）
.audit-timeline-wrapper {
  margin-top: 15px;
  margin-bottom: 24px;
}

.record-section {
  min-height: 560px;
  background: transparent;
}

:deep(.el-button.is-link),
:deep(.el-link) {
  height: auto;
  padding: 0;
  font-size: 14px;
}
</style>
