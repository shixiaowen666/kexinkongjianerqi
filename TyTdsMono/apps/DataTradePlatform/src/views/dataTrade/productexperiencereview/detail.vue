<!--
  标题：      detail.vue
  功能：      体验产品评审详情
  说明：      展示体验产品审核接口返回的基础信息、体验配置；审核记录走公共流程接口 + AuditTimeline
  当前版本：   1.2
  开发信息：   Created by anran 2026-08-19
  修改记录：
  修改人：        anran
  修改时间：      2026-08-20
  修改内容：      对接接口
  修改人：        anran
  修改时间：      2026-08-31
  修改内容：      基础信息新增产品标签与产品图片预览
  修改人：        郭旭东
  修改时间：      2026-09-16
  修改内容：      审核记录改为调用 /workflow/instance/flowHisTaskList/{businessId}，使用公共 AuditTimeline
  修改人：        郭旭东
  修改时间：      2026-09-16
  修改内容：      产品图片改为与数据产品登记审核一致的缩略图预览（oss/download）
  -  2026-10-22：基础信息「数据产品名称」改为「产品名称」
  -  2026-11-10：产品名称与产品图片合并为同一字段同行展示（缩略图前置、可预览），移除独立「产品图片」字段（修改人：沈鑫）
-->
<template>
  <div class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 goBack） -->
      <BackBar @click="goBack" />
      <div class="detail-card">
        <div class="section-title">基础信息</div>
        <div class="detail-section">
          <div class="info-panel info-panel--grid">
            <div class="info-item">
              <span class="info-label">产品名称：</span>
              <span class="info-value product-name-with-img">
                <span v-if="productImgLoading || productImgPreviewUrls.length" v-loading="productImgLoading" class="product-img-list">
                  <el-image
                    v-for="(url, index) in productImgPreviewUrls"
                    :key="`${url}-${index}`"
                    :src="url"
                    fit="cover"
                    class="product-img-thumb"
                    :preview-src-list="productImgPreviewUrls"
                    :initial-index="index"
                    preview-teleported
                  >
                    <template #error>
                      <div class="product-img-error">加载失败</div>
                    </template>
                  </el-image>
                </span>
                <span>{{ detailData?.productName || '无' }}</span>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">数据产品标识码：</span>
              <span class="info-value">{{ detailData?.prodNo || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品标签：</span>
              <span class="info-value">{{ productLabelText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">上架业务名称：</span>
              <span class="info-value">{{ detailData?.listingNodeName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">上架业务节点ID：</span>
              <span class="info-value">{{ detailData?.listingNodeId || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">上架业务节点位置：</span>
              <span class="info-value">{{ detailData?.listingNodeLocation || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">审核类型：</span>
              <span class="info-value">{{ detailData?.approvalTypeName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ detailData?.submitTime || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">下架说明：</span>
              <span class="info-value">{{ detailData?.operationDescription || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">变更说明：</span>
              <span class="info-value">{{ detailData?.operationDescription || '无' }}</span>
            </div>
          </div>
        </div>

        <div class="section-title">体验产品配置</div>
        <div class="detail-section">
          <div class="info-panel info-panel--grid">
            <div class="info-item">
              <span class="info-label">体验次数：</span>
              <span class="info-value">{{ detailData?.experienceLimit ?? '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">体验是否收费：</span>
              <span class="info-value">{{ detailData?.chargeTypeName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">体验价格：</span>
              <span class="info-value">{{ detailData?.experiencePrice ?? '无' }}</span>
            </div>
          </div>
        </div>

        <!-- 审核记录：公共流程接口 + AuditTimeline（详情/审核模式均展示） -->
        <div class="audit-timeline-wrapper">
          <AuditTimeline :nodes="auditNodes" title="审核记录" empty-text="暂无审核记录" />
        </div>
      </div>
    </div>
    <div v-if="isAuditMode" class="detail-page-footer">
      <el-button plain type="primary" @click="openAuditDialog('reject')">驳回</el-button>
      <el-button type="primary" @click="openAuditDialog('approve')">通过</el-button>
    </div>
  </div>

  <el-dialog v-model="auditDialogVisible" :title="auditDialogTitle" width="560px" class="approve-dialog" append-to-body destroy-on-close>
    <el-form ref="auditFormRef" :model="auditForm" :rules="auditRules" label-position="top">
      <el-form-item label="审核意见" prop="message">
        <el-input
          v-model="auditForm.message"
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
</template>

<script lang="ts" setup name="ProductExperienceReviewDetail">
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { AuditTimeline, BackBar } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
import { useRoute, useRouter } from 'vue-router';
import { flowHisTaskList } from '@/api/connector/auth';
import { selectDictLabel } from '@/utils/ruoyi';
import { downloadOssImagesAsObjectUrls, parseOssIdList, revokeObjectUrls } from '@/utils/downloadOssImageUrls';
import {
  approveProductExperienceApproval,
  getProductExperienceApprovalDetail,
  rejectProductExperienceApproval,
  type DataProductExperienceApprovalDetailVo
} from '@/api/dataTrade/productExperienceReview';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_label, wf_task_status } = toRefs<any>(proxy?.useDict('product_label', 'wf_task_status'));
const isAuditMode = computed(() => String(route.query.mode || '') === 'audit');
const recordId = computed(() => String(route.params.id || ''));
const detailData = ref<DataProductExperienceApprovalDetailVo>();
/** 审核记录时间轴节点（公共 flowHisTaskList） */
const auditNodes = ref<ApprovalProgressNode[]>([]);
/** 产品图片缩略图：按 productImgOssId 走 /resource/oss/download 批量下载后的 blob URL */
const productImgPreviewUrls = ref<string[]>([]);
const productImgLoading = ref(false);
type AuditAction = 'approve' | 'reject';
const AUDIT_OPINION_MAX_LENGTH = 200;
const auditDialogVisible = ref(false);
const auditFormRef = ref<FormInstance>();
const auditForm = reactive({ message: '' });
const pendingAuditAction = ref<AuditAction>('reject');
const submitLoading = ref(false);
const auditDialogTitle = computed(() => (pendingAuditAction.value === 'reject' ? '审核驳回' : '审核通过'));
const auditRules = computed<FormRules>(() => ({
  message:
    pendingAuditAction.value === 'reject'
      ? [
          { required: true, message: '请输入审核意见', trigger: 'blur' },
          { max: AUDIT_OPINION_MAX_LENGTH, message: '审核意见不能超过200个字', trigger: 'blur' }
        ]
      : [{ max: AUDIT_OPINION_MAX_LENGTH, message: '审核意见不能超过200个字', trigger: 'blur' }]
}));

/** 产品标签字典回显 */
const productLabelText = computed(() => {
  const value = detailData.value?.productLabel;
  if (value == null || value === '') return '无';
  return product_label.value?.find((item: { label: string; value: string }) => item.value === String(value))?.label || String(value);
});

/**
 * 流程任务映射为 AuditTimeline 节点
 * nodes: { nodeCode, status, statusText, finishTime, approverText, message? }
 */
const mapFlowTaskToAuditNode = (item: Record<string, any>, index: number): ApprovalProgressNode => ({
  nodeCode: String(item.id ?? item.taskId ?? index),
  nodeName: item.nodeName || '',
  status: item.flowStatus,
  statusText: selectDictLabel(wf_task_status.value || [], item.flowStatus) || undefined,
  finishTime: item.createTime,
  approverText: item.approveName || item.nodeName || '',
  message: item.message
});

/** 拉取流程审核记录（businessId = 审批记录 recordId） */
const loadFlowHistory = async (businessId?: string | number) => {
  if (!businessId) {
    auditNodes.value = [];
    return;
  }
  try {
    const res = await flowHisTaskList(businessId);
    const list = (res.data?.list || []) as Record<string, any>[];
    auditNodes.value = list.map(mapFlowTaskToAuditNode);
  } catch {
    auditNodes.value = [];
  }
};

/** 释放产品图片 blob URL */
const clearProductImgPreviewUrls = () => {
  revokeObjectUrls(productImgPreviewUrls.value);
  productImgPreviewUrls.value = [];
};

/**
 * 解析产品图片 OSS ID：优先 productImgOssId，其次 productImgOssIdList
 */
const resolveProductImgOssIds = (): string[] => {
  const fromRaw = parseOssIdList(detailData.value?.productImgOssId);
  if (fromRaw.length) return fromRaw;
  return (detailData.value?.productImgOssIdList || [])
    .map((item) => (item?.ossId != null && item.ossId !== '' ? String(item.ossId) : ''))
    .filter(Boolean);
};

/** 按 ossId 批量鉴权下载后生成缩略图地址 */
const loadProductImgThumbnails = async () => {
  clearProductImgPreviewUrls();
  const ossIds = resolveProductImgOssIds();
  if (!ossIds.length) return;

  productImgLoading.value = true;
  try {
    productImgPreviewUrls.value = await downloadOssImagesAsObjectUrls(ossIds);
  } finally {
    productImgLoading.value = false;
  }
};

/** 加载详情、审核记录与产品图片缩略图 */
const loadDetail = async () => {
  if (!recordId.value) return;
  const res = await getProductExperienceApprovalDetail(recordId.value);
  detailData.value = res.data;
  await Promise.all([loadFlowHistory(recordId.value), loadProductImgThumbnails()]);
};

/** 打开审核弹窗 */
const openAuditDialog = (action: AuditAction) => {
  pendingAuditAction.value = action;
  auditForm.message = '';
  auditDialogVisible.value = true;
  auditFormRef.value?.clearValidate();
};

/** 关闭审核弹窗 */
const handleCloseAuditDialog = () => {
  auditDialogVisible.value = false;
};

/** 确认通过/驳回 */
const handleConfirmAudit = async () => {
  if (!recordId.value) return;
  const valid = await auditFormRef.value?.validate().catch(() => false);
  if (!valid) return;

  try {
    submitLoading.value = true;
    const payload = { recordId: recordId.value, message: auditForm.message.trim() || undefined };
    if (pendingAuditAction.value === 'reject') {
      await rejectProductExperienceApproval(payload);
      ElMessage.success('审批驳回');
    } else {
      await approveProductExperienceApproval(payload);
      ElMessage.success('审批通过');
    }
    handleCloseAuditDialog();
    goBack();
  } finally {
    submitLoading.value = false;
  }
};

/** 返回上一页 */
const goBack = () => router.back();
onMounted(loadDetail);
onBeforeUnmount(clearProductImgPreviewUrls);
</script>

<style lang="scss" scoped>
.product-img-list {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
  min-height: 28px;
  min-width: 28px;
}

.product-img-thumb {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  border: 1px solid #e5e6eb;
  background: #f5f7fa;
  cursor: pointer;
  overflow: hidden;

  :deep(.el-image__inner) {
    transition: transform 0.2s ease;
  }

  &:hover :deep(.el-image__inner) {
    transform: scale(1.06);
  }
}

.product-img-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  font-size: 12px;
  color: #909399;
  background: #f5f7fa;
}

.notice {
  margin-left: 4px;
  color: #f56c6c;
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
    color: #262626;
    font-size: 28px;
    font-weight: 500;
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

  .el-textarea__inner {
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
