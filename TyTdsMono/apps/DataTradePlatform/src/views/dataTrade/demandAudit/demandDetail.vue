<!--
  标题：      demandDetail.vue
  功能：      需求审核详情/审核
  说明：      通过路由参数 id 查询详情，query.mode 控制页面模式
  当前版本：   1.1
  创建信息：   Created by anran on 2026-07-21
  修改记录：
  修改人：       anran
    - 2026-07-24：补充接口调用说明相关注释
    - 2026-09-10：新增审核记录时间轴，调用 /workflow/instance/flowHisTaskList/{businessId}
    - 2026-10-13：需求方联系电话改用 @trustspace/components 的 Desensitize 组件脱敏（沈鑫）
  修改人：       沈鑫
    -  2026-10-29：关联数字产品为空时接口返回 null，渲染抛 Cannot read properties of null；补充可选链 + “无”兜底
  -->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回顶部栏：公共 BackBar（统一样式，返回逻辑沿用 $router.back()） -->
      <BackBar @click="$router.back()" />
      <div class="detail-card">
        <div class="section-title">基础信息</div>
        <div class="info-card basic-section head-wrap">
          <div class="header-row">
            <div class="title-left">
              {{ detailData.demandTitle || '无' }}
            </div>
            <div class="auditStatus">{{ flowAuditStatusDisplay }}</div>
          </div>
          <div class="meta-line">
            <span>需求编号：{{ detailData.demandNo || '无' }}</span>
            <span class="meta-gap">需求方：{{ detailData.demandRequesterName || '无' }}</span>
            <span class="meta-gap">发布时间：{{ detailData.createTime || '无' }}</span>
          </div>
          <div class="demand-overview-title">需求概览</div>
          <div class="demand-overview-content">
            {{ detailData.demandOverview || '无' }}
          </div>
        </div>

        <div class="section-title">详细信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">需求类型：</span>
                <span class="info-value">{{ getOptionLabel(detailData.demandType, trade_demand_type || []) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品类型：</span>
                <span class="info-value">{{ getOptionLabel(detailData.productType, product_type || []) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">行业分类：</span>
                <span class="info-value">{{ getIndustryLabel(detailData.industryCatId, detailData.industryCatName) }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">需求优先级：</span>
                <span class="info-value">
                  <el-tag type="danger">{{ getOptionLabel(detailData.demandPriority, demand_priority || []) }}</el-tag>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">需求预算：</span>
                <span class="info-value">{{ formatBudget(detailData.demandBudgetMin, detailData.demandBudgetMax) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">需求截止时间：</span>
                <span class="info-value">{{ detailData.demandDeadline || '长期有效' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">交付方式：</span>
                <span class="info-value">{{ getOptionLabel(detailData.demandPrivateWay, delivery_type || []) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">更新周期：</span>
                <span class="info-value">{{ getOptionLabel(detailData.demandUpdatePeriod, update_period || []) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">数据时间范围：</span>
                <span class="info-value">{{ formatDataRange(detailData.demandDataStart, detailData.demandDataEnd) }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">是否涉及个人信息：</span>
                <span class="info-value">{{ getPrivacyLabel(detailData.demandPersonPrivacy) }}</span>
              </div>
              <div class="info-item info-item--top">
                <span class="info-label">补充材料：</span>
                <span class="info-value file-link-list">
                  <template v-if="!detailData.fileList?.length">无</template>
                  <span v-for="file in detailData.fileList || []" :key="file.fileId || file.ossId || file.fileName" class="file-link-wrap">
                    <el-icon><Document /></el-icon>
                    <el-link type="primary" :underline="false" @click="openFilePreview(file)">
                      {{ file.originalName || file.fileName || '无' }}
                    </el-link>
                  </span>
                </span>
              </div>
              <div class="info-item"></div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">其他：</span>
                <span class="info-value">{{ detailData.demandOther || '无' }}</span>
              </div>
              <div class="info-item"></div>
            </div>
            <div class="info-row">
              <div class="info-item info-item-full">
                <span class="info-label">需求背景：</span>
                <span class="info-value">{{ detailData.demandBackground || '无' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item info-item-full">
                <span class="info-label">需求描述：</span>
                <span class="info-value">{{ detailData.demandDescribe || '无' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item info-item-full">
                <span class="info-label">需求限制信息：</span>
                <span class="info-value">{{ detailData.demandLimitInto || '无' }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="section-title">需求方信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">需求方名称：</span>
                <span class="info-value">{{ detailData.demandRequesterName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系人：</span>
                <span class="info-value">{{ detailData.demandContactName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系电话：</span>
                <span class="info-value"><Desensitize :value="detailData.demandContactPhone" type="phone" scene="detail" empty-text="无" /></span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">邮箱：</span>
                <span class="info-value">{{ detailData.demandContactEmail || '无' }}</span>
              </div>
              <div class="info-item"></div>
              <div class="info-item"></div>
            </div>
          </div>
        </div>

        <template v-if="displayAcceptList.length">
          <div class="section-title">承接信息</div>
          <div class="accept-item-wrap" v-for="(item, index) in displayAcceptList" :key="item.responseId || index">
            <div class="accept-wrap">
              <div class="corner-badge">{{ String(index + 1) }}</div>
              <div v-if="item.responseStatusName" class="accept-status-tag" :class="getAcceptStatusToneClass(item.responseStatusName)">
                {{ item.responseStatusName }}
              </div>
              <div class="info-panel">
                <div class="info-row t18">
                  <div class="info-item">
                    <span class="info-label">承接方名称：</span>
                    <span class="info-value">
                      {{ item.companyName || '无' }}
                      <el-tag v-if="item.responseType == 1 || item.responseType == 2" size="small" type="success" class="tag-gap">
                        {{ item.responseType == 1 ? '主动响应' : '平台推送' }}
                      </el-tag>
                    </span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">承接时间：</span>
                    <span class="info-value">{{ item.createTime || '无' }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">承接评估：</span>
                    <span class="info-value">{{ item.acceptEvaluate || '无' }}</span>
                  </div>
                </div>
                <div class="sub-title">响应方案</div>
                <div class="plan-desc-rel-product">
                  <div class="plan-desc">
                    <div class="plan-desc-header">
                      <img src="@/assets/images/plan-desc-icon.png" alt="" class="plan-desc-header-icon" />
                      <div class="plan-desc-header-text">方案描述</div>
                    </div>
                    <div class="plan-desc-content">{{ item.solutionDesc || '无' }}</div>
                  </div>
                  <div class="rel-product">
                    <span class="rel-label">关联数字产品</span>
                    <div class="product-card">
                      <img src="@/assets/images/product-card-icon.png" alt="" class="icon" />
                      <div class="product">
                        <!-- 接口在“未关联产品”时会返回 null，必须可选链，否则渲染时抛 Cannot read properties of null -->
                        <div class="product-name">{{ item.associatedDigitalProduct?.productName || '无' }}</div>
                        <div class="product-desc">{{ item.associatedDigitalProduct?.productDesc || '无' }}</div>
                      </div>
                      <el-link v-if="item.productId" type="primary" :underline="false" @click="handleViewProduct(item.productId)"> 查看详情 </el-link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>

        <div class="audit-timeline-wrapper">
          <AuditTimeline :nodes="auditNodes" title="审核记录" />
        </div>
      </div>
    </div>
    <div v-if="isAuditMode" class="detail-page-footer">
      <el-button plain type="primary" @click="openAuditDialog('back')">驳回</el-button>
      <el-button type="primary" @click="openAuditDialog('pass')">通过</el-button>
    </div>

    <el-dialog v-model="auditDialogVisible" :title="auditDialogTitle" width="560px" class="approve-dialog" append-to-body destroy-on-close>
      <el-form ref="auditFormRef" :model="auditForm" :rules="auditRules" label-width="68px" label-position="top">
        <el-form-item label="审核意见" prop="opinion">
          <el-input
            v-model="auditForm.opinion"
            type="textarea"
            :rows="5"
            :maxlength="AUDIT_OPINION_MAX_LENGTH"
            show-word-limit
            placeholder="请输入审核意见"
            resize="none"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="approve-dialog__footer">
          <el-button type="primary" plain @click="handleCloseAuditDialog">取消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="handleConfirmAudit">确认</el-button>
        </div>
      </template>
    </el-dialog>

    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="DataTradeDemandAuditDetail">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs, type ComponentInternalInstance } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { Document } from '@element-plus/icons-vue';
import { AuditTimeline, BackBar, Desensitize } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
import { listIndustryCategory } from '@/api/industryCategory';
import { auditCommonDemand, auditDownDemand, auditResponsePlan, auditUpDemand } from '@/api/dataTrade/demandAudit';
import { getPlatformAdminDemandDetail, type DemandDetailFileVO, type PlatformAdminDemandDetailResponse } from '@/api/dataTrade/demandManage';
import { flowHisTaskList } from '@/api/connector/auth';
import { getDictLabelByValue } from '@/utils/dict';
import FileViewer from '@/components/FileViewer/index.vue';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, transformIndustryCategoryTopLevel } from '@/components/IndustryCategorySidebar/utils';

const router = useRouter();
const route = useRoute();
const isAuditMode = computed(() => route.query.mode === 'audit');
const emit = defineEmits(['back']);
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, demand_status, demand_priority, delivery_type, trade_demand_type, update_period, wf_task_status, wf_business_status } =
  toRefs<any>(
    proxy?.useDict(
      'product_type',
      'demand_status',
      'demand_priority',
      'delivery_type',
      'trade_demand_type',
      'update_period',
      'wf_task_status',
      'wf_business_status'
    )
  );
type AuditResultValue = 'pass' | 'back';
const AUDIT_OPINION_MAX_LENGTH = 200;

const loading = ref(false);
const submitLoading = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const auditDialogVisible = ref(false);
const auditFormRef = ref<FormInstance>();
const auditForm = reactive({ opinion: '' });
const pendingAuditResult = ref<AuditResultValue>('back');
const auditDialogTitle = computed(() => (pendingAuditResult.value === 'back' ? '审核驳回' : '审核通过'));
const auditRules = computed<FormRules>(() => ({
  opinion:
    pendingAuditResult.value === 'back'
      ? [
          { required: true, message: '请输入审核意见', trigger: 'blur' },
          { max: AUDIT_OPINION_MAX_LENGTH, message: '审核意见不能超过200个字', trigger: 'blur' }
        ]
      : [{ max: AUDIT_OPINION_MAX_LENGTH, message: '审核意见不能超过200个字', trigger: 'blur' }]
}));
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');
const detailData = reactive<PlatformAdminDemandDetailResponse>({
  fileList: [],
  responseList: []
});

// 审核记录节点（使用公共组件类型）。
const auditNodes = ref<ApprovalProgressNode[]>([]);

// 根据选项值返回展示文案，接口未返回时显示「无」。
const getOptionLabel = (value: string | number | undefined, options: Array<{ label: string; value: string | number }> = []) => {
  if (value === undefined || value === null || value === '') {
    return '无';
  }
  const matched = options.find((item) => String(item.value) === String(value));
  return matched?.label || String(value);
};

// 是否涉及个人信息文案。
const getPrivacyLabel = (value?: number) => {
  if (value === undefined || value === null) {
    return '无';
  }
  return value === 1 ? '是' : '否';
};

// 预算显示。
const formatBudget = (min?: number, max?: number) => {
  if (min == null && max == null) return '面议';
  if (min != null && max != null) return `¥${min} - ¥${max}`;
  if (min != null) return `¥${min}起`;
  return `不超过¥${max}`;
};

// 数据时间范围显示。
const formatDataRange = (start?: string, end?: string) => {
  if (!start && !end) return '无';
  return [start, end].filter(Boolean).join('—');
};

/** 页面头部审核状态文案：按 wf_business_status 字典转义（与需求审核列表同源），找不到时回显原值 */
const getFlowAuditStatusLabel = (value?: string) => {
  const matched = (wf_business_status.value || []).find((item: any) => String(item.value) === String(value || ''));
  return matched?.label || value || '无';
};

// 统一读取路由参数。
const getQueryString = (value: unknown) => {
  if (Array.isArray(value)) {
    return value[0] ? String(value[0]) : '';
  }
  return value ? String(value) : '';
};

// 是否响应方案审核：仅此时才展示承接信息。
const isResponsePlanAudit = computed(() => {
  const auditType = getQueryString(route.query.auditType);
  const auditTypeName = getQueryString(route.query.auditTypeName);
  return auditType === 'evaluate' || auditTypeName === '响应方案审核';
});

// 承接信息仅在响应方案审核时展示，并按响应ID过滤。
const displayAcceptList = computed(() => {
  if (!isResponsePlanAudit.value) {
    return [];
  }
  const responseId = getQueryString(route.query.responseId);
  if (!responseId) {
    return detailData.responseList || [];
  }
  return (detailData.responseList || []).filter((item) => item.responseId !== undefined && String(item.responseId) === responseId);
});

/** 承接状态角标色阶（按 responseStatusName） */
type AcceptStatusTone = 'blue' | 'red' | 'green' | 'gray' | 'yellow';

const ACCEPT_STATUS_TONE_BY_NAME: Record<string, AcceptStatusTone> = {
  已订购: 'blue',
  已完成: 'blue',
  '已承接(待提交方案)': 'blue',
  '已承接(待评估方案)': 'blue',
  '已承接(待需方确认)': 'blue',
  已下架: 'red',
  已驳回: 'red',
  匹配中: 'green',
  审核中: 'green',
  已撤回: 'gray',
  待数商承接: 'yellow'
};

const getAcceptStatusToneClass = (statusName?: string) => {
  const tone = ACCEPT_STATUS_TONE_BY_NAME[String(statusName || '').trim()] || 'blue';
  return `accept-status--${tone}`;
};

// 行业分类优先显示选项文案。
const getIndustryLabel = (value?: string | number, fallback?: string) => {
  if (value === undefined || value === null || value === '') {
    return fallback || '无';
  }
  const matched = industryOptions.value.find((item) => String(item.value) === String(value));
  return matched?.label || fallback || String(value);
};

const routeAuditType = computed(() => String(route.query.auditType || ''));

// 页面头部审核状态文案。
const flowAuditStatusDisplay = computed(() => {
  const flowAuditStatus = getQueryString(route.query.flowAuditStatus);
  return (
    getQueryString(route.query.flowAuditStatusName) ||
    (flowAuditStatus ? getFlowAuditStatusLabel(flowAuditStatus) : '') ||
    getOptionLabel(detailData.demandStatus, demand_status.value || [])
  );
});

// 兼容详情接口返回结构。
const unwrapDetailResponse = (payload: PlatformAdminDemandDetailResponse | { data?: PlatformAdminDemandDetailResponse }) => {
  if (payload && typeof payload === 'object' && 'data' in payload && payload.data) {
    return payload.data;
  }
  return payload as PlatformAdminDemandDetailResponse;
};

// 流程历史 → AuditTimeline 节点。
const mapFlowTaskToAuditNode = (item: Record<string, any>): ApprovalProgressNode => ({
  nodeCode: String(item.id),
  nodeName: item.nodeName,
  status: item.flowStatus,
  statusText: getDictLabelByValue(wf_task_status.value, item.flowStatus),
  finishTime: item.createTime,
  approverText: item.approveName,
  message: item.message
});

// 获取流程审核记录：businessId 为业务主键，responseId 为响应子表场景的额外参数。
const loadFlowHistory = async (businessId?: number | string, responseId?: number | string) => {
  if (!businessId) {
    auditNodes.value = [];
    return;
  }
  try {
    const res = await flowHisTaskList(businessId, responseId);
    auditNodes.value = (res.data.list as Record<string, any>[]).map(mapFlowTaskToAuditNode);
  } catch {
    auditNodes.value = [];
  }
};

// 加载详情数据。
const loadDetail = async () => {
  const demandId = route.params.id;
  if (!demandId) {
    ElMessage.error('缺少需求ID');
    return;
  }
  loading.value = true;
  auditNodes.value = [];
  try {
    const res = await getPlatformAdminDemandDetail(String(demandId));
    Object.assign(detailData, {
      fileList: [],
      responseList: [],
      ...unwrapDetailResponse(res as PlatformAdminDemandDetailResponse | { data?: PlatformAdminDemandDetailResponse })
    });
    // 流程业务主键取自列表页透传的 businessId；响应方案审核额外透传 responseId。
    await loadFlowHistory(getQueryString(route.query.businessId), isResponsePlanAudit.value ? getQueryString(route.query.responseId) : undefined);
  } finally {
    loading.value = false;
  }
};

// 加载行业分类选项。
const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = transformIndustryCategoryTopLevel(extractIndustryCategoryRows(res));
  } catch {
    industryOptions.value = [];
  }
};

// 打开审核弹窗。
const openAuditDialog = (auditResult: AuditResultValue) => {
  pendingAuditResult.value = auditResult;
  auditForm.opinion = '';
  auditDialogVisible.value = true;
  auditFormRef.value?.clearValidate();
};

// 关闭审核弹窗。
const handleCloseAuditDialog = () => {
  auditDialogVisible.value = false;
};

// 生成审核提交参数。
const buildDemandAuditPayload = () => ({
  auditResult: pendingAuditResult.value,
  remark: auditForm.opinion.trim() || undefined
});

// 按审核类型提交。
const submitDemandAuditByType = async () => {
  const demandId = route.params.id;
  if (!demandId) {
    throw new Error('缺少需求ID');
  }

  const payload = buildDemandAuditPayload();
  if (routeAuditType.value === 'common') {
    await auditCommonDemand(String(demandId), payload);
    return;
  }
  if (routeAuditType.value === 'down') {
    await auditDownDemand(String(demandId), payload);
    return;
  }
  if (routeAuditType.value === 'up') {
    await auditUpDemand(String(demandId), payload);
    return;
  }
  if (routeAuditType.value === 'evaluate') {
    const responseId = route.query.responseId;
    const flowTaskId = route.query.flowTaskId;
    if (!responseId || !flowTaskId) {
      throw new Error('缺少响应方案审核参数');
    }
    await auditResponsePlan({
      ...payload,
      responseId: String(responseId),
      flowTaskId: String(flowTaskId)
    });
    return;
  }
  throw new Error('不支持的审核类型');
};

// 确认提交审核。
const handleConfirmAudit = async () => {
  const valid = await auditFormRef.value?.validate().catch(() => false);
  if (!valid) return;

  try {
    submitLoading.value = true;
    await submitDemandAuditByType();
    ElMessage.success('审核提交成功');
    handleCloseAuditDialog();
    handleBack();
  } catch (error: any) {
    if (error?.message) {
      ElMessage.error(error.message);
    }
  } finally {
    submitLoading.value = false;
  }
};

// 查看关联产品详情。
const handleViewProduct = (productId: string | number | undefined) => {
  if (productId === undefined || productId === null || productId === '') {
    ElMessage.warning('暂无关联产品');
    return;
  }
  router.push(`/dataTradeAuditDetail/relatedProductDetail/${productId}`);
};

// 返回上一页。
const handleBack = () => {
  router.back();
  emit('back');
};

// 预览补充材料，下载由 FileViewer 弹窗统一处理。
const openFilePreview = (file: DemandDetailFileVO) => {
  const fileName = file.originalName || file.fileName || '';
  const ossId = file.ossId ?? file.fileId ?? '';

  if (!file.fileUrl && !ossId) {
    ElMessage.warning('附件地址不存在');
    return;
  }

  previewFileName.value = fileName;
  previewOssId.value = ossId;
  // 无直链时用文件名辅助 FileViewer 识别后缀，实际预览/下载仍优先走 ossId。
  previewFileUrl.value = file.fileUrl || (fileName ? `/${fileName}` : '');
  previewVisible.value = true;
};

onMounted(() => {
  loadIndustryOptions();
  loadDetail();
});
</script>

<style lang="scss" scoped>
.basic-section {
  padding-top: 24px;
}

.head-wrap {
  background: #fff;

  .auditStatus {
    box-sizing: border-box;
    width: fit-content;
    height: 24px;
    margin: 0;
    padding: 0 8px;
    background: rgba(253, 204, 9, 0.1);
    border-radius: 4px;
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: 600;
    font-size: 12px;
    color: #ca8a06;
    line-height: 24px;
    text-align: center;
  }

  .demand-overview-title {
    height: 24px;
    margin-top: 20px;
    font-size: 16px;
    color: #333333;
    line-height: 23px;
  }

  .demand-overview-content {
    margin-top: 6px;
    font-size: 14px;
    color: #404040;
  }
}

.detail-text-row {
  flex-direction: column;
}

.file-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tag-gap {
  margin-left: 8px;
}

.file-link-wrap {
  display: flex;
  align-items: center;
  gap: 4px;

  .el-icon {
    color: #177fff;
    font-size: 16px;
  }
}

.header-row {
  display: flex;
  align-items: center;

  .title-left {
    margin-right: 20px;
    font-size: 18px;
    color: #262626;
    line-height: 23px;
  }
}

.meta-line {
  font-size: 14px;
  color: #999999;

  .meta-gap {
    margin-left: 20px;
  }
}

.split-line {
  margin: 24px 0;
  border-top: 1px dashed #dcdfe6;
}

.sub-title {
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 8px;
  color: #1f2937;
}

.text-desc {
  line-height: 1.7;
  font-size: 14px;
  color: #333;
  text-align: justify;
}

.accept-wrap {
  position: relative;
  overflow: visible;
  box-sizing: border-box;
  padding: 24px 16px 32px;
  border-radius: 4px;
  background: #f6faff;

  .info-panel {
    background: transparent;
    padding-top: 16px;
  }

  .corner-badge {
    position: absolute;
    top: -13px;
    left: -8px;
    width: 60px;
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2;
    background: url('@/assets/images/corner-badge-bg.png') no-repeat;
    font-size: 16px;
    color: #ffffff;
  }

  .accept-status-tag {
    position: absolute;
    top: 14px;
    right: 14px;
    max-width: 160px;
    padding: 2px 10px;
    overflow: hidden;
    border-radius: 4px;
    font-size: 14px;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;

    &.accept-status--blue {
      color: #177fff;
      background: rgba(23, 127, 255, 0.1);
    }

    &.accept-status--red {
      color: #d83437;
      background: rgba(216, 52, 55, 0.1);
    }

    &.accept-status--green {
      color: #3bd92c;
      background: rgba(59, 217, 44, 0.1);
    }

    &.accept-status--gray {
      color: #888888;
      background: rgba(136, 136, 136, 0.1);
    }

    &.accept-status--yellow {
      color: #ffbf36;
      background: rgba(255, 191, 54, 0.1);
    }
  }
}

.t18 {
  margin-top: 18px;
}

.accept-item-wrap {
  margin-top: 12px;
  // 左缩进由 44px 收窄为 16px（与容器内边距对齐），右侧间距不变
  margin-left: 16px;

  & + .accept-item-wrap {
    margin-top: 44px;
  }
}

.audit-timeline-wrapper {
  margin-top: 18px;
  margin-bottom: 24px;
}

.plan-desc-rel-product {
  display: flex;
  align-items: stretch;
  margin-bottom: 4px;

  .plan-desc {
    // 方案描述与关联数字产品两块等宽均分
    flex: 1;
    min-width: 0;
    padding: 0 20px 20px;
    min-height: 114px;
    margin-right: 20px;
    background: #fff;
    border: none;
    border-radius: 6px;
  }

  .plan-desc-header {
    display: flex;
    align-items: center;
    margin: 20px 0 11px;
  }

  .plan-desc-header-icon {
    width: 22px;
    height: 22px;
    vertical-align: middle;
  }

  .plan-desc-header-text {
    font-size: 14px;
    line-height: 23px;
    color: #333333;
    vertical-align: middle;
  }

  .plan-desc-content {
    font-size: 14px;
    color: #404040;
    text-align: left;
  }

  .rel-product {
    // 与方案描述等宽均分
    flex: 1;
    min-width: 0;
    min-height: 114px;
    padding: 20px 20px 0;
    background: #fff;
    border: none;
    border-radius: 6px;

    .rel-label {
      font-size: 14px;
      line-height: 23px;
      color: #333333;
    }

    .product-card {
      display: flex;
      align-items: center;
      justify-content: space-between;

      .el-link {
        flex: 0 0 auto;
        margin-left: 12px;
        white-space: nowrap;
      }
    }

    .icon {
      width: 57px;
      height: 57px;
    }

    .product {
      flex: 1;
      min-width: 0;
      margin-left: 10px;
    }

    .product-name {
      font-size: 14px;
      color: #404040;
      text-align: left;
    }

    .product-desc {
      margin-top: 2px;
      overflow: hidden;
      color: #909399;
      font-size: 14px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}

.empty-response {
  color: #909399;
  text-align: center;
}

.audit-block {
  margin-top: 16px;
  padding: 16px;
  background: #fffcfc;
  border-radius: 6px;
  border: 1px solid #dddbdb;

  .audit-title {
    font-size: 14px;
    color: #262626;
    line-height: 23px;
  }

  .audit-tag-row {
    margin-bottom: 12px;
    display: flex;
    align-items: center;
    gap: 32px;
  }

  .audit-tag-item {
    display: flex;
    align-items: center;
  }

  .audit-input {
    width: 100%;
  }
}

.audit-plan-footer {
  justify-content: center;
  align-items: center;

  .audit-plan-footer__actions {
    display: flex;
    align-items: center;
    gap: 16px;

    :deep(.reject-btn) {
      border-color: #2f6eff;
      border-radius: 28px;
      color: #c83226;
      background-color: #fff;
    }

    :deep(.el-button:not(.is-link):not(.is-text) + .el-button:not(.is-link):not(.is-text)) {
      margin-left: 0;
    }
  }
}

:deep(.approve-dialog) {
  --el-dialog-padding-primary: 0;

  .el-dialog__header {
    margin-right: 0;
    padding: 28px 32px 20px;
    text-align: center;
    border-bottom: 1px solid #f0f2f5;
  }

  .el-dialog__title {
    font-size: 28px;
    font-weight: 500;
    color: #262626;
    line-height: 1;
  }

  .el-dialog__headerbtn {
    top: 24px;
    right: 24px;
  }

  .el-dialog__body {
    padding: 24px 40px 32px;
  }

  .el-dialog__footer {
    padding: 24px 40px 36px;
  }
}

.approve-dialog__body {
  .approve-dialog__label {
    margin-bottom: 14px;
    font-size: 14px;
    font-weight: 500;
    color: #262626;
    line-height: 22px;
  }

  :deep(.el-textarea__inner) {
    min-height: 116px !important;
    padding: 12px 14px;
  }
}

.approve-dialog__footer {
  display: flex;
  justify-content: center;

  :deep(.el-button) {
    min-width: 64px;
  }

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}
</style>
