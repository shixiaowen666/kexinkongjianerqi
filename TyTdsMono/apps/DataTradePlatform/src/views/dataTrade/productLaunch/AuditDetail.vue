<!--
  标题：         数据产品上架审核详情
  功能：         查询并展示数据产品上架审核详情
  说明：         包含审核记录、驳回和审核通过功能
  当前版本：     1.3
  创建信息：     Created by 李杰 on 2026-06-12
  修改记录：
  修改人：        李杰
    -  2026-06-24：去除审批记录区域灰色背景，优化详情页布局样式，统一审核弹框样式
    -  2026-07-16：使用recordId作为路由参数,展示审批进度信息
    -  2026-07-16：更新审批接口参数,使用recordId作为主要参数
    -  2026-07-27：对接附件材料字段（listingOssIdsList），支持附件列表展示和下载
  修改人：        姚磊
    -  2026-06-11：完成数据产品上架审核详情页面
  修改人：        anran
    -  2026-08-31：基础信息新增产品标签和产品图片预览
    -  2026-09-15：空值展示由“-”改为“无”
  修改人：        郭旭东
    -  2026-09-22：产品图标改为与登记审核一致的 28px 缩略图预览（oss/download）
    -  2026-10-22：交付方式说明文件去掉回形针小图标
    -  2026-10-22：基础信息「数据产品名称」改为「产品名称」
    -  2026-11-09：产品描述放下方增加缩略图 yaolei
  修改人：        沈鑫
    -  2026-11-09：基础信息「产品描述」移位至末尾并独占一整行展示；覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），删除本地 coverTimeRangeText 拼接
    -  2026-11-10：产品名称与产品图片合并为同一字段同行展示（缩略图前置、可预览），移除独立「产品图片」字段（修改人：沈鑫）
-->
<template>
  <div class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 handleBack） -->
      <BackBar @click="handleBack" />
      <div class="detail-card">
        <div class="section-title">基础信息</div>
        <div v-loading="loading" class="detail-section basic-section">
          <div class="info-panel info-panel--grid">
            <div class="info-item">
              <span class="info-label">产品名称：</span>
              <!-- 产品名称与产品图片同行展示，交互与样式对齐数据产品审核详情（productAuditDetail.vue） -->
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
                <span>{{ detail.productName || '无' }}</span>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">数据产品标识码：</span>
              <span class="info-value">{{ detail.prodNo || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品类型：</span>
              <span class="info-value">{{ productTypeText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ detail.industryCategoryName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">覆盖时间范围：</span>
              <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
              <span class="info-value">
                <TimeRangeText :start="detail.coverStartTime ?? ''" :end="detail.coverEndTime ?? ''" placeholder="无" />
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ hasPersonalInfoText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">授权使用：</span>
              <span class="info-value">{{ authorizationUseText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">使用限制：</span>
              <span class="info-value">{{ detail.useLimit || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">地域分类：</span>
              <span class="info-value">{{ detail.productRegion || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">首次上架时间：</span>
              <span class="info-value">{{ detail.firstListTime || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">更新时间：</span>
              <span class="info-value">{{ detail.listUpdateTime || '无' }}</span>
            </div>

            <div class="info-item">
              <span class="info-label">产品标签：</span>
              <span class="info-value">{{ productLabelText }}</span>
            </div>
            <div v-if="showChangeDescription" class="info-item">
              <span class="info-label">变更说明：</span>
              <span class="info-value">{{ detail.changeDescription || '无' }}</span>
            </div>
            <div class="info-item info-item--desc">
              <span class="info-label">产品描述：</span>
              <div class="desc-right">
                <span class="info-value desc-text">{{ detail.productDescription || '无' }}</span>
                <el-image
                  v-if="detail.imageIntroductionOssIdFileUrl"
                  :src="detail.imageIntroductionOssIdFileUrl"
                  fit="cover"
                  class="product-img-thumb"
                  :preview-src-list="[detail.imageIntroductionOssIdFileUrl]"
                  preview-teleported
                />
              </div>
            </div>
          </div>
        </div>

        <div class="section-title">计量信息</div>
        <div v-loading="loading" class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">计量方式：</span>
                <span class="info-value">{{ detail.pricingWayName || detail.pricingWay || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">价格：</span>
                <span class="info-value">{{ detail.pricingAmount || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">计量单位：</span>
                <span class="info-value">{{ detail.pricingUnitName || detail.pricingUnit || '无' }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="section-title">附件材料</div>
        <div v-loading="loading" class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item info-item--top info-item-full">
                <span class="info-label">交付方式说明文件：</span>
                <span v-if="detail.listingOssIdsList && detail.listingOssIdsList.length > 0" class="info-value file-link-list">
                  <div class="file-list">
                    <div v-for="(file, index) in detail.listingOssIdsList" :key="index" class="file-item-link">
                      <el-link type="primary" :underline="false" class="file-link-wrap" @click="handleDownloadFile(file)">
                        <span>{{ file.fileName || file.listingOssIdsFileName || `附件${index + 1}` }}</span>
                      </el-link>
                    </div>
                  </div>
                </span>
                <span v-else class="info-value">无</span>
              </div>
            </div>
          </div>
        </div>

        <div class="audit-timeline-wrapper">
          <AuditTimeline :nodes="auditNodes" title="审核记录" />
        </div>
      </div>
    </div>
    <div v-if="isAuditMode" class="detail-page-footer">
      <el-button plain type="primary" @click="handleReject">驳回</el-button>
      <el-button type="primary" @click="handleApprove">通过</el-button>
    </div>
    <!-- 审批意见弹窗 -->
    <el-dialog
      v-model="auditDialogVisible"
      :title="auditType === 'reject' ? '审核驳回' : '审核通过'"
      width="560px"
      class="audit-dialog"
      append-to-body
      destroy-on-close
    >
      <el-form ref="auditFormRef" :model="auditForm" :rules="auditRules" label-width="68px" label-position="top">
        <el-form-item label="审批意见" prop="opinion">
          <el-input v-model="auditForm.opinion" type="textarea" :rows="5" placeholder="请输入审批意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer-center">
          <el-button plain type="primary" @click="auditDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="handleDialogConfirm">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 文件预览弹窗 -->
    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :oss-id="previewOssId" :file-name="previewFileName" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="ProductLaunchAuditDetail">
import { computed, getCurrentInstance, onBeforeUnmount, reactive, ref, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { getDictLabel } from '@/utils/dict';
import { downloadOssImagesAsObjectUrls, parseOssIdList, revokeObjectUrls } from '@/utils/downloadOssImageUrls';
import { getProductListingDetail, approveProductListing, rejectProductListing } from '@/api/dataTrade/productLaunch';
import { flowHisTaskList } from '@/api/connector/auth';
import type { ProductListingApprovalVo } from '@/api/dataTrade/productLaunch/types';
import { ListingApprovalType } from '@/api/dataTrade/productLaunch/types';
import { useLoading } from '@/composables/useLoading';
import FileViewer from '@/components/FileViewer/index.vue';
import { AuditTimeline, BackBar, TimeRangeText } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';

const props = defineProps<{
  recordId?: number;
  mode?: 'audit' | 'view';
}>();

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_label, product_type, wf_task_status } = toRefs<any>(proxy?.useDict('product_label', 'product_type', 'wf_task_status'));
const { loading, withLoading } = useLoading();

// 文件预览相关状态
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewOssId = ref<string | number>('');
const previewFileName = ref('');

// 从路由获取 id 和判断模式
const recordId = computed(() => String(route.params.id) || String(props.recordId || ''));
const isAuditMode = computed(() => {
  // 如果是 /productLaunchAuditPage 路径,则为审批模式
  if (route.path.includes('AuditPage')) {
    return true;
  }
  // 如果是 /productLaunchDetail 路径,则为查看模式
  if (route.path.includes('Detail')) {
    return false;
  }
  // 否则使用 props.mode
  return props.mode === 'audit';
});
const submitting = ref(false);
const auditDialogVisible = ref(false);
const auditType = ref<'approve' | 'reject'>('approve');
const auditFormRef = ref<FormInstance>();
const auditForm = reactive({
  opinion: ''
});

const auditRules = computed<FormRules>(() => ({
  opinion: auditType.value === 'reject' ? [{ required: true, message: '请输入审批意见', trigger: 'blur' }] : []
}));

const listingApprovalTypeValue = computed(() => detail.value.listingApprovalType || detail.value.approvalType || '');

const isProductUpdateApproval = computed(() => String(listingApprovalTypeValue.value) === ListingApprovalType.UPDATE);

const showChangeDescription = computed(() => isProductUpdateApproval.value);

/** 产品类型文本 */
const productTypeText = computed(() => {
  const value = detail.value.productType;
  if (value == null || value === '') return '无';
  return getDictLabel(String(value), product_type.value) || String(value);
});

// 覆盖时间范围改由模板中 TimeRangeText 直接渲染（detail.coverStartTime / detail.coverEndTime）

/** 是否涉及个人信息文本 */
const hasPersonalInfoText = computed(() => {
  const val = detail.value.hasPersonalInfo;
  if (val == null || val === '') return '无';
  if (String(val) === '1') return '是';
  if (String(val) === '0') return '否';
  return String(val);
});

/** 授权使用文本 */
const authorizationUseText = computed(() => {
  const val = detail.value.authorizationUse;
  if (val == null || val === '') return '无';
  if (String(val) === '1') return '是';
  if (String(val) === '0') return '否';
  return String(val);
});

const productLabelText = computed(() => {
  const value = detail.value.productLabel;
  if (value == null || value === '') return '无';
  return product_label.value?.find((item: any) => String(item.value) === String(value))?.label || String(value);
});

/** 产品图标缩略图：按 productImgOssId 走 /resource/oss/download 批量下载后的 blob URL */
const productImgPreviewUrls = ref<string[]>([]);
const productImgLoading = ref(false);

/** 释放产品图标 blob URL */
const clearProductImgPreviewUrls = () => {
  revokeObjectUrls(productImgPreviewUrls.value);
  productImgPreviewUrls.value = [];
};

/** 解析产品图标 OSS ID：优先 productImgOssId，其次 productImgOssIdList */
const resolveProductImgOssIds = (): string[] => {
  const isValidId = (id: string) => Boolean(id) && id.toLowerCase() !== 'null';
  const fromRaw = parseOssIdList(detail.value.productImgOssId).filter(isValidId);
  if (fromRaw.length) return fromRaw;
  return (detail.value.productImgOssIdList || []).map((item) => (item?.ossId != null ? String(item.ossId).trim() : '')).filter(isValidId);
};

/** 批量鉴权下载后生成缩略图地址（对齐数据产品登记审核） */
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

const detail = ref<ProductListingApprovalVo>({
  recordId: 0,
  prodId: 0,
  productName: '',
  prodNo: '',
  listingBusinessName: '',
  listingNodeName: '',
  listingNodeId: '',
  listingNodeLocation: '',
  productLabel: '',
  productImgOssId: '',
  productImgOssIdList: [],
  listingApprovalType: '',
  submitTime: '',
  pricingWay: '',
  pricingUnit: '',
  pricingAmount: 0,
  listApprovalStatus: '',
  canAudit: false,
  approvalProgress: undefined
});

// 审核记录节点（使用公共组件类型）
const auditNodes = ref<ApprovalProgressNode[]>([]);

const getFlowTaskList = (data: Record<string, any> = {}) => {
  if (Array.isArray(data)) return data;
  return data.list || [];
};

const getFlowStatusText = (item: Record<string, any>) => {
  const value = String(item.flowStatus || item.flowStatusName || '');
  const dictLabel = (wf_task_status.value || []).find((dictItem: any) => String(dictItem.value) === value || String(dictItem.label) === value)?.label;
  return dictLabel || item.flowStatusName || value || '';
};

const resolveFlowApproverText = (item: Record<string, any>) => {
  const isSubmitNode = Boolean(item.customNode) || String(item.nodeCode || '').toLowerCase() === 'start';
  if (isSubmitNode) {
    return item.createByName || item.approveName || item.nodeName || '';
  }
  if (String(item.flowStatus || '').toLowerCase() === 'waiting') {
    return item.assigneeText || item.nodeName || '';
  }
  return item.approveName || item.createByName || item.nodeName || '';
};

const normalizeFlowTask = (item: Record<string, any>, index: number): ApprovalProgressNode => ({
  nodeCode: String(item.id || item.taskId || index),
  nodeName: item.nodeName || '',
  status: item.flowStatus || '',
  statusText: getFlowStatusText(item),
  finishTime: item.createTime || item.updateTime || '',
  approverText: resolveFlowApproverText(item),
  message: item.message || ''
});

const loadFlowHistory = async (businessId?: string | number) => {
  if (!businessId) {
    auditNodes.value = [];
    return;
  }

  try {
    const res = await flowHisTaskList(businessId);
    const flowTasks = getFlowTaskList(res.data || {});
    auditNodes.value = flowTasks.map(normalizeFlowTask).sort((a: ApprovalProgressNode, b: ApprovalProgressNode) => {
      if (!a.finishTime) return 1;
      if (!b.finishTime) return -1;
      return new Date(a.finishTime).getTime() - new Date(b.finishTime).getTime();
    });
  } catch (err) {
    console.error('获取审批记录失败:', err);
    auditNodes.value = [];
  }
};

const loadDetail = async () => {
  if (!recordId.value) return;

  await withLoading(async () => {
    const res = await getProductListingDetail(recordId.value);
    detail.value = res.data;

    await Promise.all([loadFlowHistory(res.data?.recordId || recordId.value), loadProductImgThumbnails()]);
  }, '加载数据产品上架详情...').catch((err) => {
    console.error('加载数据产品上架详情失败:', err);
    clearProductImgPreviewUrls();
    ElMessage.error('加载详情失败');
  });
};

const handleBack = () => {
  router.push('/dataTradeAudit/productLaunch');
};

const openAuditDialog = (type: 'approve' | 'reject') => {
  auditType.value = type;
  auditForm.opinion = '';
  auditDialogVisible.value = true;
  auditFormRef.value?.clearValidate();
};

const handleReject = () => openAuditDialog('reject');

const handleApprove = () => openAuditDialog('approve');

const handleDialogConfirm = () => {
  auditFormRef.value?.validate(async (valid) => {
    if (!valid) return;

    if (!detail.value.recordId) {
      ElMessage.error('记录ID不存在,无法提交审批');
      return;
    }

    submitting.value = true;
    try {
      const params = {
        recordId: detail.value.recordId, // 必填:记录ID
        prodId: detail.value.prodId || undefined, // 可选:产品ID
        taskId: detail.value.currentTaskId || undefined, // 可选:不传时后端自动查询
        message: auditForm.opinion || undefined
      };

      if (auditType.value === 'approve') {
        // 审批通过 - 使用专用接口
        await approveProductListing(params);
        ElMessage.success('审批成功');
      } else {
        // 审批驳回 - 使用专用接口
        await rejectProductListing({
          ...params,
          message: auditForm.opinion // 驳回时message必填
        });
        ElMessage.success('审批成功');
      }

      auditDialogVisible.value = false;
      // 返回列表页并刷新数据
      router.push({
        path: '/dataTradeAudit/productLaunch',
        query: { refresh: Date.now().toString() } // 添加刷新标识
      });
    } catch (err) {
      console.error('提交审批失败:', err);
      ElMessage.error('提交失败');
    } finally {
      submitting.value = false;
    }
  });
};

/**
 * 下载附件文件
 * @param file 文件对象
 */
const handleDownloadFile = (file: any) => {
  const ossId = file.ossId || file.listingOssIdsFileUrl;
  const fileName = file.fileName || file.listingOssIdsFileName || '附件';

  if (!ossId) {
    ElMessage.warning('文件不存在');
    return;
  }

  // 使用预览而不是下载
  previewFileUrl.value = file.fileUrl || file.listingOssIdsFileUrl || '';
  previewOssId.value = ossId;
  previewFileName.value = fileName;
  previewVisible.value = true;
};

watch(
  () => recordId.value,
  () => {
    loadDetail();
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  clearProductImgPreviewUrls();
});
</script>

<style lang="scss" scoped>
.detail-card {
  background: #ffffff;
  border-radius: 4px;
  padding: 16px;
  box-sizing: border-box;
  flex: 1;
}

.card-title {
  position: relative;
  margin: 0;
  padding: 16px 20px 16px 30px;
  color: #333333;
  font-size: 18px;
  font-weight: 600;
  line-height: 24px;
  background: #fafafa;

  &::before {
    position: absolute;
    top: 50%;
    left: 16px;
    width: 3px;
    height: 16px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

.card-title-gap {
  margin-top: 0;
}

.info-card {
  padding: 24px 16px 32px;
  box-sizing: border-box;
}

/* 产品名称 + 产品图片同行：图片在前、名称在后，与数据产品审核详情保持一致 */
.info-value.product-name-with-img {
  align-items: center;
  gap: 8px;
}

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

.info-item--desc {
  grid-column: 1 / -1;
  align-items: flex-start;

  .info-label,
  .desc-text {
    line-height: 22px;
  }
}

.desc-right {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.desc-text {
  display: block;
  white-space: normal;
  word-break: break-all;
}

.info-item--desc .desc-text {
  display: block;
}

.file-link-wrap {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;

  &:hover {
    opacity: 0.8;
  }
}

.file-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.file-item-link {
  display: flex;
  align-items: center;
}

// 审核记录时间轴（公共组件 AuditTimeline 自带标题与卡片样式）
.audit-timeline-wrapper {
  margin-top: 15px;
  margin-bottom: 24px;
}

// 弹窗样式
:deep(.audit-dialog) {
  --el-dialog-padding-primary: 0;
}

:deep(.audit-dialog .el-dialog__header) {
  position: relative;
  height: 40px;
  padding: 0;
  margin-right: 0;
  text-align: center;
  border-bottom: 1px solid #ebeef5;
}

:deep(.audit-dialog .el-dialog__title) {
  color: #111827;
  font-size: 16px;
  font-weight: 600;
  line-height: 40px;
}

:deep(.audit-dialog .el-dialog__headerbtn) {
  top: 0;
  width: 40px;
  height: 40px;
}

:deep(.audit-dialog .el-dialog__body) {
  padding: 16px 44px 18px;
}

:deep(.audit-dialog .el-dialog__footer) {
  padding: 0;
}

:deep(.audit-dialog .el-form-item__label) {
  color: #303133;
  font-size: 14px;
  font-weight: 600;
}

:deep(.audit-dialog .el-textarea__inner) {
  height: 74px;
  min-height: 74px !important;
  border-radius: 2px;
}

// .dialog-footer-center {
//   display: flex;
//   justify-content: center;
//   gap: 72px;
//   padding-bottom: 28px;

//   .el-button {
//     min-width: 64px;
//     height: 30px;
//   }
// }
</style>
