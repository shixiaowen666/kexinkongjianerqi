<!--
  标题：      UserAuthDetail.vue
  功能：      [用户认证管理详情页面]
  说明：      按个人/企业主体类型展示认证详情、身份附件信息和审核记录
  当前版本：  1.4
  开发信息：  Created by 李杰 2026-06-09
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-06-24
  修改内容：      审批底部按钮顺序调整
  修改人：        李杰
  修改时间：      2026-07-14
  修改内容：      对接真实后端接口
  修改人：        郭旭东
  修改时间：      2026-09-04
  修改内容：      证件/营业期限长期时展示「长期」
  修改人：        沈鑫
  修改时间：      2026-10-13
  修改内容：      基础信息中证件号码 / 手机号 / 法定代表人身份证号 / 法定代表人手机号 走 Desensitize 脱敏展示
  修改人：        姚磊
  修改时间：      2026-10-29
  修改内容：      服务商类型多值按逗号拆分后逐项字典匹配
  修改人：        沈鑫
  修改时间：      2026-11-09
  修改内容：      营业期限/身份证有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间，长期传文案原样展示）；删除本地 formatCertValidPeriod / formatBusinessTermPeriod
  修改人：        沈鑫
  修改时间：      2026-11-13
  修改内容：      审核通过判断（isAuditPassed）改为按原始码值 finish/approve 判断，移除本地判色函数
  修改时间：      2026-11-27
  修改内容：      嵌入模式下去除 detail-page-layout/detail-page-body/detail-card 布局类，修复嵌入后外部存证记录被顶出容器的问题；新增 fromLogEvidence 入参，从日志存证详情进入时隐藏审批记录卡片
-->
<template>
<!-- 嵌入时不再挂 detail-page-layout/detail-page-body/detail-card 布局类，避免 height:100% + 内部滚动把外部存证记录顶出容器（对齐 ResourceDetail 做法） -->
  <div v-loading="loading" :class="['user-auth-detail', { 'detail-page-layout': !embedded }]">
    <div :class="{ 'detail-page-body': !embedded }">
      <BackBar v-if="!embedded" @click="goBack" />

      <template v-if="detailRecord">
        <div :class="{ 'detail-card': !embedded }">
          <section class="detail-section">
            <div class="section-title">基础信息</div>
            <div class="info-panel">
              <div v-for="row in currentBasicRows" :key="getRowKey(row)" class="info-row">
                <div v-for="item in row" :key="item.label" class="info-item" :class="getItemClass(item)">
                  <span class="info-label">{{ item.label }}：</span>
                  <span class="info-value">
                    <template v-if="item.download || item.downloadOssId">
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
                      <el-button type="primary" link @click="previewFile(item.linkFile, item.linkText)">
                        {{ item.linkText || item.linkFile }}
                      </el-button>
                    </template>
                    <template v-else>{{ item.value || '无' }}</template>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section class="detail-section detail-section--spaced">
            <div class="section-title">身份证件信息</div>
            <div class="info-panel">
              <div v-for="row in currentCertificateRows" :key="getRowKey(row)" class="info-row">
                <div v-for="item in row" :key="item.label" class="info-item" :class="getItemClass(item)">
                  <span class="info-label">{{ item.label }}：</span>
                  <span class="info-value">
                    <span v-if="item.files?.length" class="file-list">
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
                    <el-button v-else-if="item.linkFile" type="primary" link @click="previewFile(item.linkFile, item.linkText)">
                      {{ item.linkText || item.linkFile }}
                    </el-button>
                    <template v-else>{{ item.value || '无' }}</template>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <!-- 业务身份认证内容 -->
          <section class="detail-section detail-section--spaced">
            <div class="section-title">业务身份认证</div>
            <div class="info-panel">
              <div v-if="businessIdentities && businessIdentities.length > 0">
                <div v-for="identity in businessIdentities" :key="identity.identityType || identity.identityName" class="info-row">
                  <div class="info-item">
                    <span class="info-label">业务身份：</span>
                    <span class="info-value">{{ identity.identityName || '无' }}</span>
                  </div>
                  <div v-if="identity.identityType === 'service'" class="info-item">
                    <span class="info-label">服务商类型：</span>
                    <span class="info-value">{{ formatServiceTypeLabels(identity.dtServiceType) }}</span>
                  </div>
                  <div class="info-item" :class="identity.identityType === 'service' ? '' : 'span-2'">
                    <span class="info-label">认证材料：</span>
                    <span class="info-value">
                      <span v-if="hasAuthMaterials(identity)" class="file-list file-list--stacked">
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
                      <span v-else>无</span>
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

          <!-- 审核记录；从日志存证详情进入时隐藏该卡片，仅展示存证记录 -->
          <template v-if="!fromLogEvidence">
            <div v-if="auditRecordsLoading" class="detail-section record-section">
              <div class="section-title">审核记录</div>
              <!-- 接口未返回前展示 Loading 组件占位，避免空白 -->
              <Loading visible text="审批记录加载中..." />
            </div>
            <AuditTimeline v-else :nodes="auditNodes" title="审核记录" empty-text="暂无审批记录" :force-first-initiate="false" />
          </template>
        </div>
      </template>

      <approval-auth-dialog ref="approvalAuthDialogRef" v-model="approvalAuthDialogVisible" @confirm="handleApprovalConfirm" />
    </div>

    <FileViewer v-model="previewVisible" :file-name="previewFileName" :oss-id="previewOssId" show-download />

    <div v-if="showApprovalActions" class="detail-page-footer">
      <el-button plain type="primary" @click="handleReject">驳回</el-button>
      <el-button type="primary" @click="handlePass">通过</el-button>
    </div>
  </div>
</template>

<script lang="ts" setup name="UserAuthDetail">
import { computed, onMounted, ref, getCurrentInstance, toRefs } from 'vue';
import { ElMessage } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import ApprovalAuthDialog from '@/views/identity/UserAuth/ApprovalAuthDialog.vue';
import type { ApprovalAuthForm } from '@/views/identity/UserAuth/ApprovalAuthDialog.vue';
import { selectDictLabel } from '@/utils/ruoyi';
import FileViewer from '@/components/FileViewer/index.vue';
import { AuditTimeline, BackBar, Desensitize, TimeRangeText } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
import {
  getUserAuthDetail,
  postUserAuthApprove,
  postUserAuthReject,
  type UserAuthDetailVo,
  type UserAuthHandleForm,
  type BusinessIdentityItem
} from '@/api/identity/userauth';
import { downloadUserCredential } from '@/api/identity/userinfo';
import FileSaver from 'file-saver';
import { useIndustryCategoryDisplay } from '@/utils/useIndustryCategoryQueryField';
import { flowHisTaskList } from '@/api/workflow/instance';
import Loading from '@/components/Loading/index.vue';

const props = withDefaults(
  defineProps<{
    /** 外部嵌入时使用关联业务主键查询详情。 */
    applyId?: string;
    /** 嵌入生命周期详情时隐藏自身返回栏。 */
    embedded?: boolean;
    /** 日志存证详情页嵌入时：隐藏审批记录卡片。 */
    fromLogEvidence?: boolean;
  }>(),
  { applyId: '', embedded: false, fromLogEvidence: false }
);

interface DetailField {
  label: string;
  value?: string;
  span?: 1 | 2 | 3;
  files?: string[];
  fileNames?: string[]; // 文件名称列表
  linkFile?: string;
  linkText?: string;
  /** 下载凭证时使用的 OSS ID，仅用于判断字段是否存在 */
  downloadOssId?: string;
  /** 强制使用下载按钮展示可信身份凭证 */
  download?: boolean;
  /**
   * 敏感信息脱敏类型
   * 命中时由组件 Desensitize 渲染：详情场景默认脱敏并允许点击查看明文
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
const detailRecord = ref<UserAuthDetailVo | null>(null);
const approvalAuthDialogVisible = ref(false);
const approvalAuthDialogRef = ref<InstanceType<typeof ApprovalAuthDialog>>();
const businessIdentities = ref<BusinessIdentityItem[]>([]); // 待开通的业务身份认证列表（pendingIdentities）

// 审批记录加载状态
const auditRecordsLoading = ref(true);
// 审批记录节点数据
const auditNodesData = ref<ApprovalProgressNode[]>([]);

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

// ========== 字典数据 ==========
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { dt_org_type, trade_certtype, wf_task_status, wf_business_status, dt_company_auth_method, dt_person_auth_method, dt_service_type } =
  toRefs<any>(
    proxy?.useDict(
      'dt_org_type',
      'trade_certtype',
      'wf_task_status',
      'wf_business_status',
      'dt_company_auth_method',
      'dt_person_auth_method',
      'dt_service_type'
    ) || {}
  );

// 行业分类显示
const { categoryRows, getDisplayValue: getIndustryDisplayValue } = useIndustryCategoryDisplay();
void categoryRows;

const formatDateOnly = (value?: string) => {
  if (!value) return '';
  return value.length >= 10 ? value.slice(0, 10) : value;
};

/** 是否长期有效（后端 0/1） */
const isLongTermFlag = (flag?: string | number | null) => String(flag ?? '') === '1';

// 字典翻译工具函数
const formatDictLabel = (dictOptions: any[] = [], value?: unknown) => {
  if (value == null || value === '') return '无';
  return selectDictLabel(dictOptions, String(value)) || String(value);
};

/** 服务商类型：按逗号拆分后逐项匹配字典，再逗号拼接 */
const formatServiceTypeLabels = (value?: unknown) => {
  if (value == null || value === '') return '无';
  const labels = String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => selectDictLabel(dt_service_type.value || [], item) || item);
  return labels.length ? labels.join(',') : '无';
};

const getAuditStatusValue = (value?: unknown) => (value == null || value === '' ? '' : String(value));

const getQueryValue = (key: string) => {
  const value = route.query[key];
  return String(Array.isArray(value) ? (value[0] ?? '') : (value ?? ''));
};

/** 审核状态码值是否为「通过」（finish/approve），逻辑判断只看原始码值，不依赖字典文案 */
const isApprovedAuditStatus = (value?: unknown) => ['finish', 'approve'].includes(getAuditStatusValue(value).toLowerCase());

/**
 * 获取流程状态显示文本（使用字典）
 */
const getFlowStatusText = (flowStatus: string) => {
  if (!wf_task_status?.value || !Array.isArray(wf_task_status.value)) return flowStatus || '';
  const valueStr = String(flowStatus);
  const item = wf_task_status.value.find((item: any) => item.value === valueStr);
  return item?.label || flowStatus || '';
};

/**
 * 流程历史节点归一化为 AuditTimeline 的审批节点结构
 */
const normalizeFlowTask = (item: Record<string, any>, index: number, list: Record<string, any>[]): ApprovalProgressNode => {
  // 列表已按创建时间降序排序，最后一个节点即为“发起申请”
  const isInitiator = index === list.length - 1;
  return {
    nodeCode: String(item.id || item.taskId || index),
    nodeName: item.nodeName || '',
    statusText: isInitiator ? '发起申请' : getFlowStatusText(item.flowStatus) || item.flowStatusName || '',
    finishTime: item.createTime,
    // 发起申请节点展示审批人姓名，其余节点展示节点名称
    approverText: isInitiator ? item.approveName : item.nodeName,
    message: item.message
  };
};

const getFlowTaskList = (data: Record<string, any> = {}) => {
  return data.list || [];
};

/**
 * 获取流程历史审批记录
 */
const shouldSkipFlowHistory = () => getQueryValue('identityOpen') === '1';

const getFlowHistory = async (businessId?: string | number) => {
  if (!businessId) {
    auditRecordsLoading.value = false;
    return;
  }
  auditRecordsLoading.value = true;
  try {
    const res = await flowHisTaskList(businessId);
    // 按创建时间降序排序，最新的节点显示在最上方
    const sortedRawList = getFlowTaskList(res.data || {})
      .slice()
      .sort((a: Record<string, any>, b: Record<string, any>) => {
        const at = a.createTime ? new Date(a.createTime).getTime() : 0;
        const bt = b.createTime ? new Date(b.createTime).getTime() : 0;
        return bt - at;
      });
    auditNodesData.value = sortedRawList.map(normalizeFlowTask);
  } catch (err) {
    console.error('获取审批记录失败:', err);
  } finally {
    auditRecordsLoading.value = false;
  }
};

const isApprovalMode = computed(() => {
  const mode = String(route.query.mode ?? '');
  return mode === 'approve' || mode === 'approval';
});
const showApprovalActions = computed(() => isApprovalMode.value);
const companyApply = computed(() => detailRecord.value?.companyApply || detailRecord.value?.companyApplyVo);

const buildPersonalBasicRows = (data: NonNullable<UserAuthDetailVo['personApply']>): DetailField[][] => {
  const fields: DetailField[] = [
    { label: '姓名', value: data.realName },
    { label: '证件类型', value: formatDictLabel(trade_certtype?.value, data.certType) },
    { label: '证件号码', value: data.certNo, desensitize: 'idCard' },
    { label: '手机号', value: data.phonenumber, desensitize: 'phone' },
    { label: '电子邮箱', value: data.email },
    { label: '联系地址', value: data.contactAddress },
    { label: '主体身份标识', value: data.identityId },
    { label: '可信身份凭证', download: true, downloadOssId: data.trustedCredentialOssId, linkText: '证书下载' },
    { label: '推荐人', value: data.referrerUserName }
  ];

  const visibleFields = filterIdentityFields(fields);
  const rows: DetailField[][] = [];
  for (let index = 0; index < visibleFields.length; index += 3) {
    rows.push(visibleFields.slice(index, index + 3));
  }
  return rows;
};

const buildEnterpriseBasicRows = (data: NonNullable<UserAuthDetailVo['companyApply']>): DetailField[][] => {
  const fields: DetailField[] = [
    { label: '企业名称', value: data.orgName },
    { label: '统一社会信用代码', value: data.creditCode },
    { label: '注册地址', value: data.registeredAddress },
    { label: '注册资本', value: data.registeredCapital ? `${data.registeredCapital} 万元` : '' },
    { label: '成立日期', value: formatDateOnly(data.establishDate) },
    { label: '行业类型', value: getIndustryDisplayValue(data.industryType) },
    // 营业期限范围展示：长期标识或无截止日期时 end 传「长期」，由 TimeRangeText 原样展示
    {
      label: '营业期限',
      timeRange: {
        start: data.businessTermStart ?? '',
        end: isLongTermFlag(data.businessTermLongTerm) || !data.businessTermEnd ? '长期' : data.businessTermEnd
      }
    },
    { label: '法人或其他组织类型', value: formatDictLabel(dt_org_type?.value, data.orgType) },
    { label: '法定代表人', value: data.legalRepName },
    { label: '法定代表人证件号', value: data.legalRepCertNo, desensitize: 'idCard' },
    { label: '法定代表人手机号', value: data.legalRepPhone, desensitize: 'phone' },
    { label: '法定代表人邮箱', value: data.legalRepEmail }
  ];

  fields.push({ label: '主体身份标识', value: data.identityId });
  fields.push({
    label: '可信身份凭证',
    download: true,
    downloadOssId: data.trustedCredentialOssId,
    linkText: '证书下载'
  });
  fields.push({ label: '推荐人', value: data.referrerUserName });
  fields.push({ label: '经营范围', value: data.businessScope, span: 3 });

  const visibleFields = filterIdentityFields(fields);
  const rows: DetailField[][] = [];
  for (let index = 0; index < visibleFields.length; index += 3) {
    rows.push(visibleFields.slice(index, index + 3));
  }
  return rows;
};

const buildPersonalCertificateRows = (data: NonNullable<UserAuthDetailVo['personApply']>): DetailField[][] => [
  [
    { label: '证件类型', value: formatDictLabel(trade_certtype?.value, data.certType) },
    // 身份证有效期范围展示：长期标识或无截止日期时 end 传「长期」，由 TimeRangeText 原样展示
    {
      label: '身份证有效期',
      timeRange: {
        start: data.certValidStart ?? '',
        end: isLongTermFlag(data.certValidLongTerm) || !data.certValidEnd ? '长期' : data.certValidEnd
      }
    },
    { label: '证件上传时间', value: data.basicSubmitTime }
  ],
  [
    {
      label: '证件扫描件节点/节点照片',
      files: [data.certFrontUrl, data.certBackUrl].filter(Boolean),
      fileNames: [data.certFrontUrlFileName || data.certFrontUrl, data.certBackUrlFileName || data.certBackUrl].filter(Boolean)
    },
    { label: '认证方式', value: formatDictLabel(dt_person_auth_method?.value, data.authMethod) }
  ]
];

const buildEnterpriseCertificateRows = (data: NonNullable<UserAuthDetailVo['companyApply']>): DetailField[][] => [
  [
    { label: '营业执照', linkFile: data.businessLicenseUrl, linkText: data.businessLicenseUrlFileName },
    {
      label: '法人证件照片',
      files: [data.legalRepCertFrontUrl, data.legalRepCertBackUrl].filter(Boolean),
      fileNames: [data.legalRepCertFrontUrlFileName || '法定代表人身份证人像面', data.legalRepCertBackUrlFileName || '法定代表人身份证国徽面'].filter(
        Boolean
      )
    },
    { label: '证件上传时间', value: data.basicSubmitTime }
  ],
  [{ label: '认证方式', value: formatDictLabel(dt_company_auth_method?.value, data.legalRepAuthMethod) }]
];

const loadDetail = async () => {
  loading.value = true;
  try {
    // applyId 是大整数,需要用字符串处理,避免精度丢失
    const applyIdStr = props.applyId || String(route.query.applyId || '');
    const subjectCategory = String(route.query.subjectCategory || '');

    if (!applyIdStr) {
      ElMessage.warning('缺少申请ID参数');
      auditRecordsLoading.value = false;
      return;
    }

    // 直接传字符串,避免数字精度问题
    const response = await getUserAuthDetail(applyIdStr, subjectCategory);
    // 响应拦截器返回 res.data,结构为 { code, msg, data: UserAuthDetailVo }
    const apiData = response.data;

    if (!apiData) {
      ElMessage.warning('未找到详情数据');
      auditRecordsLoading.value = false;
      return;
    }

    detailRecord.value = apiData;

    // 用户认证管理详情：审核完成展示已持有身份，否则展示待开通身份
    const identities = isAuditPassed.value ? apiData.heldIdentities : apiData.pendingIdentities;
    businessIdentities.value = Array.isArray(identities) ? identities : [];

    // 已开通身份时无需查询工作流审批记录
    if (shouldSkipFlowHistory()) {
      auditNodesData.value = [];
      auditRecordsLoading.value = false;
    } else {
      // 获取审批记录（使用 applyId 作为 businessId）
      await getFlowHistory(apiData.applyId || applyIdStr);
    }
  } catch (err) {
    console.error('详情数据请求失败：', err);
    auditNodesData.value = [];
    auditRecordsLoading.value = false;
    ElMessage.error('详情数据加载失败');
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadDetail();
});

const goBack = () => {
  router.back();
};

const isEnterprise = computed(() => {
  const subjectCategory = String(detailRecord.value?.subjectCategory ?? route.query.subjectCategory ?? '');
  if (subjectCategory) return subjectCategory === '1';
  const subjectType = String(route.query.subjectType || route.query.mainType || route.query.type || '');
  const lowerType = subjectType.toLowerCase();
  return subjectType.includes('企业') || subjectType.includes('法人') || lowerType === 'enterprise';
});

const isAuditPassed = computed(() => isApprovedAuditStatus(detailRecord.value?.authStatus) || shouldSkipFlowHistory());

const filterIdentityFields = (fields: DetailField[]) =>
  isAuditPassed.value ? fields : fields.filter((field) => !['主体身份标识', '可信身份凭证'].includes(field.label));

const currentBasicRows = computed(() => {
  if (!detailRecord.value) return [];
  if (isEnterprise.value && companyApply.value) {
    return buildEnterpriseBasicRows(companyApply.value);
  }
  if (detailRecord.value.personApply) {
    return buildPersonalBasicRows(detailRecord.value.personApply);
  }
  return [];
});

const currentCertificateRows = computed(() => {
  if (!detailRecord.value) return [];
  if (isEnterprise.value && companyApply.value) {
    return buildEnterpriseCertificateRows(companyApply.value);
  }
  if (detailRecord.value.personApply) {
    return buildPersonalCertificateRows(detailRecord.value.personApply);
  }
  return [];
});

const auditNodes = computed(() => {
  // 使用从 flowHisTaskList 接口获取的数据
  return auditNodesData.value;
});

const getItemClass = (item: DetailField) => ({
  'span-2': item.span === 2,
  'full-item': item.span === 3
});

const getRowKey = (row: DetailField[]) => row.map((item) => item.label).join('-');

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

// 下载用户身份凭证：与用户信息管理详情使用同一接口，下载 ZIP 文件
const downloadingCredential = ref(false);
const handleDownloadUserCredential = async () => {
  const userId = detailRecord.value?.personApply?.userId ?? companyApply.value?.userId;
  if (userId == null || userId === '') {
    ElMessage.warning('缺少用户ID');
    return;
  }
  if (downloadingCredential.value) return;

  downloadingCredential.value = true;
  try {
    const res = await downloadUserCredential(String(userId));
    const contentType = (res.headers['content-type'] || '') as string;
    if (contentType.includes('application/json')) {
      const text = await (res.data as Blob).text();
      const errorData = JSON.parse(text || '{}');
      ElMessage.error(errorData.msg || '身份凭证下载失败');
      return;
    }

    const fileName = decodeURIComponent(res.headers['download-filename'] || '') || `user_credential_${userId}.zip`;
    FileSaver.saveAs(new Blob([res.data]), fileName);
  } catch (error) {
    console.error('下载用户身份凭证失败:', error);
    ElMessage.error('身份凭证下载失败');
  } finally {
    downloadingCredential.value = false;
  }
};

// 判断业务身份是否有认证材料
const hasAuthMaterials = (identity: BusinessIdentityItem) => {
  return !!(identity.tradeUrl || identity.securityUrl || identity.capabilityUrl || identity.creditUrl || identity.otherUrl);
};

const handlePass = () => {
  approvalAuthDialogRef.value?.open('审批通过');
};

const handleReject = () => {
  approvalAuthDialogRef.value?.open('审批驳回');
};

const handleApprovalConfirm = async (form: ApprovalAuthForm) => {
  if (!detailRecord.value) return;

  try {
    // applyId是大整数,直接用字符串传递,避免精度丢失
    const applyIdStr = String(route.query.applyId || '');
    // subjectCategory从URL参数或详情数据中获取
    let subjectCategory = String(route.query.subjectCategory || '');

    // 如果URL没有subjectCategory,从详情数据推断(个人=0, 企业=1)
    if (!subjectCategory && detailRecord.value) {
      subjectCategory = detailRecord.value.subjectCategory;
    }

    if (!applyIdStr) {
      ElMessage.error('缺少申请ID参数');
      return;
    }

    if (!subjectCategory) {
      ElMessage.error('缺少主体类别参数');
      return;
    }

    const data: UserAuthHandleForm = {
      applyId: applyIdStr, // 直接传字符串
      subjectCategory: subjectCategory,
      message: form.opinion || '' // 修正:弹窗返回的字段是opinion,不是remark
    };

    // 如果详情数据中有currentTaskId,传递taskId参数
    if (detailRecord.value.currentTaskId) {
      data.taskId = String(detailRecord.value.currentTaskId); // 大整数用字符串传递
    }

    // 判断是通过还是驳回
    const isApprove = form.status === '审批通过' || form.status === 'approve';

    if (isApprove) {
      await postUserAuthApprove(data);
      ElMessage.success('审批通过');
    } else {
      // 驳回时message是必填的
      if (!data.message || data.message.trim() === '') {
        ElMessage.warning('驳回时必须填写驳回原因');
        return;
      }
      await postUserAuthReject(data);
      ElMessage.success('审批驳回');
    }

    approvalAuthDialogVisible.value = false;
    // 返回列表页
    router.back();
  } catch (err) {
    console.error('审批操作失败：', err);
    ElMessage.error('审批操作失败');
  }
};
</script>

<style lang="scss" scoped>
.full-item {
  grid-column: span 3;
}

.file-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

/* 业务身份认证材料：每个文件独占一行 */
.file-list--stacked {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

.record-section {
  min-height: 560px;
  background: transparent;
}

:deep(.el-button.is-link) {
  height: auto;
  padding: 0;
  font-size: 14px;
}
</style>
