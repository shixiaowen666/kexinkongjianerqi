<!--
  标题：      listingApproval/detail/index.vue
  功能：      数据资源上架审批详情/审批页
  说明：      通过路由 query.mode 区分查看(view)与审批(approval)
  当前版本：   1.3
  开发信息：   Created by 郭旭东 2026-06-16
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-06-24
  修改内容：      审核通过改为二次确认，驳回使用独立弹窗，审批/弹窗按钮顺序调整
  修改人：        anran
  修改时间：      2026-08-27
  修改内容：      基础信息新增产品标签、产品图片展示
  修改内容：      审核记录改用统一 AuditTimeline 组件展示
  修改时间：      2026-09-14
  修改内容：      产品图片改为缩略图展示，点击可预览
    -  2026-09-15：空值展示由“-”改为“无”
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      基础信息按设计稿四列平铺并调整字段顺序与内容
  修改内容：      详情取值与数据产品登记审核详情对齐（字典 product_type/product_label、
                 覆盖时间范围/授权使用复用登记审核取值规则）；基础信息字段直取后端实际字段，
                 不做字段映射；行业分类取 industryCategoryName 并按行业分类字典
                 （GET /basic-support/industry-category/list）回显名称
  修改人：        yaolei
  修改时间：      2026-09-21
  修改内容：      详情分区标题收进白卡片并加浅灰底
  修改时间：      2026-10-22
  修改内容：      基础信息「数据产品名称」改为「产品名称」；数据产品标识码改为普通文本不可点；附件去掉文件图标
  修改人：        沈鑫
  修改时间：      2026-11-09
  修改内容：      基础信息「产品描述」移位至末尾并独占一整行展示（basic-full 跨满所有列）；覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），删除本地 timeRangeText 拼接
  修改时间：      2026-11-10
  修改内容：      产品名称与产品图片合并为同一字段同行展示（缩略图前置、可预览），移除独立「产品图片」字段
  修改人：        yaolei
  修改时间：      2026-11-27
  修改内容：      审核通过与驳回拆分两个弹窗，样式对齐数据产品/资源登记审核
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="goBack" />

      <template v-if="detail">
        <div class="detail-card">
          <section class="detail-section">
            <div class="section-title">基础信息</div>
            <div class="info-panel basic-info-panel">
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
                  <span>{{ formatDisplayText(detail.productName) }}</span>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">数据产品标识码：</span>
                <span class="info-value">{{ formatDisplayText(detail.prodNo) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品类型：</span>
                <span class="info-value">{{ formatDictLabel(product_type, detail.productType) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">行业分类：</span>
                <span class="info-value">{{ industryDisplayText }}</span>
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
                <span class="info-value">{{ formatYesNoLabel(detail.hasPersonalInfo) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">授权使用：</span>
                <span class="info-value">{{ authorizationUseText }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">使用限制：</span>
                <span class="info-value">{{ formatDisplayText(detail.useLimit) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">地域分类：</span>
                <span class="info-value">{{ formatDisplayText(detail.productRegion) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">首次上架时间：</span>
                <span class="info-value">{{ formatDisplayText(detail.firstListTime) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">更新时间：</span>
                <span class="info-value">{{ formatDisplayText(detail.listUpdateTime) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品标签：</span>
                <span class="info-value">{{ formatDictLabel(product_label, detail.productLabel) }}</span>
              </div>
              <!-- 变更说明：仅下架/更新审批（有变更时）展示 -->
              <div v-if="changeDescriptionMeta" class="info-item">
                <span class="info-label">{{ changeDescriptionMeta.label }}：</span>
                <span class="info-value">{{ formatDisplayText(changeDescriptionMeta.value) }}</span>
              </div>
              <div class="info-item info-item--desc">
                <span class="info-label">产品描述：</span>
                <div class="desc-right">
                  <span class="info-value desc-text">{{ formatDisplayText(detail.productDescription) }}</span>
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
          </section>

          <section class="detail-section">
            <div class="section-title">计量信息</div>
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">计量方式：</span>
                  <span class="info-value">{{ pricingWayDisplayText }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">价格：</span>
                  <span class="info-value">{{ formatDisplayText(detail.pricingAmount) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">计量单位：</span>
                  <span class="info-value">{{ pricingUnitDisplayText }}</span>
                </div>
              </div>
            </div>
          </section>

          <section class="detail-section">
            <div class="section-title">附件材料</div>
            <div class="info-panel">
              <div class="info-row attachment-row">
                <div class="info-item full-item">
                  <div class="info-label">交付方式说明文件：</div>
                  <div v-if="attachmentFiles.length" class="info-value attachment-list">
                    <span v-for="(file, index) in attachmentFiles" :key="index" class="attachment-item">
                      <span class="attachment-name" :title="file.fileName">
                        <el-button type="primary" link class="attachment-file-link" @click="openFilePreview(file)">
                          {{ file.fileName || '未命名文件' }}
                        </el-button>
                      </span>
                    </span>
                  </div>
                  <div v-else class="info-value">无</div>
                </div>
              </div>
            </div>
          </section>

          <AuditTimeline :nodes="auditNodes" title="审核记录" empty-text="无" />
        </div>
      </template>
    </div>

    <div v-if="isApprovalMode" class="detail-page-footer">
      <el-button plain :disabled="submitLoading" @click="handleReject" type="primary">驳回</el-button>
      <el-button type="primary" :loading="submitLoading" @click="handlePass">通过</el-button>
    </div>

    <approval-pass-dialog
      ref="approvalPassDialogRef"
      v-model="approvalPassDialogVisible"
      :loading="submitLoading"
      @confirm="handlePassConfirm"
    />

    <approval-reject-dialog
      ref="approvalRejectDialogRef"
      v-model="approvalRejectDialogVisible"
      :loading="submitLoading"
      @confirm="handleRejectConfirm"
    />

    <FileViewer
      v-if="previewVisible"
      v-model="previewVisible"
      show-download
      :file-name="previewFileName"
      :file-url="previewFileUrl"
      :oss-id="previewOssId"
    />
  </div>
</template>

<script lang="ts" setup name="ListingApprovalDetail">
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import { approveListingApproval, getListingApprovalDetail, rejectListingApproval } from '@/api/dataResource/listingApproval';
import type { DataProductListingApprovalVo, ListingOssFileVo } from '@/api/dataResource/listingApproval/types';
import FileViewer from '@/components/FileViewer/index.vue';
import { formatAuthorizationUseLabel } from '@/api/dataResource/productApproval/types';
import { downloadOssImagesAsObjectUrls, parseOssIdList, revokeObjectUrls } from '@/utils/downloadOssImageUrls';
import { selectDictLabel } from '@/utils/ruoyi';
import { useIndustryCategoryDisplay } from '@/utils/useIndustryCategoryQueryField';
import { AuditTimeline, BackBar, TimeRangeText } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
import type { ApprovalPassForm } from '../components/ApprovalPassDialog.vue';
import ApprovalPassDialog from '../components/ApprovalPassDialog.vue';
import type { ApprovalRejectForm } from '../components/ApprovalRejectDialog.vue';
import ApprovalRejectDialog from '../components/ApprovalRejectDialog.vue';

interface ListingApprovalActionPayload {
  recordId: number;
}

interface DictOption {
  label: string;
  value: string;
}

const route = useRoute();
const router = useRouter();
const approvalPassDialogVisible = ref(false);
const approvalPassDialogRef = ref<InstanceType<typeof ApprovalPassDialog>>();
const approvalRejectDialogVisible = ref(false);
const approvalRejectDialogRef = ref<InstanceType<typeof ApprovalRejectDialog>>();
const loading = ref(false);
const submitLoading = ref(false);
const detail = ref<DataProductListingApprovalVo | null>(null);
const previewVisible = ref(false);
const previewFileName = ref('');
const previewFileUrl = ref('');
const previewOssId = ref<string | number>('');
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_label, product_type } = toRefs(
  proxy?.useDict('product_label', 'product_type') as {
    product_label: DictOption[];
    product_type: DictOption[];
  }
);
/**
 * 行业分类字典：GET /basic-support/industry-category/list（useIndustryCategoryDisplay 内部走该接口，带模块级缓存）
 */
const { getDisplayValue: getIndustryDisplayValue } = useIndustryCategoryDisplay();
const recordId = computed(() => {
  // 兼容历史路由参数 id，与列表页当前传递的 recordId 保持双读，避免入口切换导致详情打不开。
  const value = route.query.recordId ?? route.query.id;
  return value == null ? '' : String(value);
});

const isApprovalMode = computed(() => {
  // 兼容 view/approve 之外的旧值 approval，便于平滑承接老入口。
  const mode = String(route.query.mode ?? '');
  return mode === 'approve' || mode === 'approval';
});
// 统一空值兜底展示，避免详情页出现空白项。
const formatDisplayText = (value?: string | number | null) => {
  if (value == null || value === '') {
    return '无';
  }
  return String(value);
};
const pricingWayDisplayText = computed(() => formatDisplayText(detail.value?.pricingWayName));
const pricingUnitDisplayText = computed(() => formatDisplayText(detail.value?.pricingUnitName));
const changeDescriptionMeta = computed<{ label: string; value: string } | null>(() => {
  // approvalType 2-下架、3-更新，需在基础信息中展示对应说明，标签随类型不同。
  const approvalType = String(detail.value?.approvalType ?? '');
  if (approvalType !== '2' && approvalType !== '3') {
    return null;
  }
  return {
    label: approvalType === '2' ? '下架说明' : '更新说明',
    value: detail.value?.changeDescription ?? ''
  };
});
/** 字典枚举展示：与数据产品登记审核详情一致（selectDictLabel + 「无」兜底） */
const formatDictLabel = (dictOptions: DictOption[] = [], value?: unknown) => {
  if (value == null || value === '') {
    return '无';
  }
  return selectDictLabel(dictOptions, String(value));
};
/** 是否类字段统一展示：1/是 -> 是，0/否 -> 否（与数据产品登记审核详情一致） */
const formatYesNoLabel = (value?: string | number | null) => {
  if (value == null || value === '') {
    return '无';
  }
  const key = String(value);
  if (key === '1' || key === '是') return '是';
  if (key === '0' || key === '否') return '否';
  return key;
};
/** 行业分类：取后端 industryCategoryName，按行业分类字典（/basic-support/industry-category/list）回显名称 */
const industryDisplayText = computed(() => getIndustryDisplayValue(detail.value?.industryCategoryName));
// 覆盖时间范围改由模板中 TimeRangeText 直接渲染（detail.coverStartTime / detail.coverEndTime），空值统一展示「无」
/** 授权使用：沿用登记审核取值规则，空值按本页规范展示「无」 */
const authorizationUseText = computed(() => {
  const text = formatAuthorizationUseLabel(detail.value?.authorizationUse);
  return text === '-' ? '无' : text;
});
const attachmentFiles = computed<ListingOssFileVo[]>(() => {
  const files = detail.value?.listingOssIdsList ?? [];
  if (files.length) {
    return files;
  }

  const currentDetail = detail.value;
  const fallbackOssId = currentDetail?.deliveryFileOssIds?.[0];
  if (!currentDetail?.listingOssIdsFileName && !currentDetail?.listingOssIdsFileUrl && !fallbackOssId) {
    return [];
  }

  return [
    {
      ossId: fallbackOssId,
      fileName: currentDetail?.listingOssIdsFileName,
      fileUrl: currentDetail?.listingOssIdsFileUrl
    }
  ];
});

// 产品图片按 OSS ID 鉴权下载为缩略图地址，与产品审核详情保持一致。
const productImgPreviewUrls = ref<string[]>([]);
const productImgLoading = ref(false);

const clearProductImgPreviewUrls = () => {
  revokeObjectUrls(productImgPreviewUrls.value);
  productImgPreviewUrls.value = [];
};

const loadProductImgThumbnails = async () => {
  clearProductImgPreviewUrls();
  const rawOssIds = parseOssIdList(detail.value?.productImgOssId);
  const listOssIds = (detail.value?.productImgOssIdList ?? [])
    .map((item) => item.ossId)
    .filter((ossId): ossId is string | number => ossId != null && ossId !== '')
    .map(String);
  const ossIds = rawOssIds.length ? rawOssIds : listOssIds;
  if (!ossIds.length) return;

  productImgLoading.value = true;
  try {
    productImgPreviewUrls.value = await downloadOssImagesAsObjectUrls(ossIds);
  } finally {
    productImgLoading.value = false;
  }
};
/** FileViewer 只按地址后缀选预览器，这里判断地址是否已带可用后缀 */
const PREVIEW_SUFFIX_RE = /\.(pdf|xls|xlsx|doc|docx|jpe?g|png|gif|bmp|webp|svg)$/i;
const hasPreviewSuffix = (url: string) => PREVIEW_SUFFIX_RE.test(url.split('?')[0].split('#')[0]);

const buildActionPayload = (): ListingApprovalActionPayload | null => {
  // 审批通过/驳回共用同一套主键和流程任务号，统一组装避免两个动作漏字段。
  const currentDetail = detail.value;
  if (!currentDetail?.recordId) {
    ElMessage.warning('缺少审批记录ID');
    return null;
  }

  return {
    recordId: currentDetail.recordId
  };
};

const loadDetail = async () => {
  // recordId 缺失时直接短路，避免发起无效请求后再由后端兜底报错。
  if (!recordId.value) {
    detail.value = null;
    ElMessage.warning('缺少审批记录ID');
    return;
  }

  loading.value = true;
  try {
    const res = await getListingApprovalDetail({ recordId: String(recordId.value) });
    detail.value = res.data ?? null;
    await loadProductImgThumbnails();
  } catch (err) {
    console.error('详情数据请求失败：', err);
    detail.value = null;
    clearProductImgPreviewUrls();
    ElMessage.error('详情数据加载失败');
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadDetail();
});

onBeforeUnmount(() => {
  clearProductImgPreviewUrls();
});

const auditNodes = computed<ApprovalProgressNode[]>(() => detail.value?.approvalProgress?.nodes ?? []);

const goBack = () => {
  router.back();
};

/** 打开文件预览：下载优先走 ossId；地址无后缀时用文件名拼伪路径，供 FileViewer 识别类型 */
const openFilePreview = (file: ListingOssFileVo) => {
  const fileUrl = file.fileUrl || '';
  const ossId = file.ossId ?? '';
  if (!fileUrl && ossId === '') {
    ElMessage.info('暂无文件预览');
    return;
  }

  const fileName = file.fileName || '';
  previewFileName.value = fileName;
  previewOssId.value = ossId;
  previewFileUrl.value = ossId !== '' && fileName && !hasPreviewSuffix(fileUrl) ? `/${fileName}` : fileUrl;
  previewVisible.value = true;
};

const handlePass = () => {
  approvalPassDialogRef.value?.open();
};

const handlePassConfirm = async (form: ApprovalPassForm) => {
  const payload = buildActionPayload();
  if (!payload) {
    return;
  }

  try {
    await ElMessageBox.confirm('是否确认审核通过？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
  } catch {
    return;
  }

  submitLoading.value = true;
  try {
    const res = await approveListingApproval({
      ...payload,
      ...(form.message ? { message: form.message } : {})
    });
    approvalPassDialogRef.value?.close();
    ElMessage.success(res.msg || '审核通过');
    router.back();
  } catch {
    // 请求失败时保持弹窗打开
  } finally {
    submitLoading.value = false;
  }
};

const handleReject = () => {
  approvalRejectDialogRef.value?.open();
};

const handleRejectConfirm = async (form: ApprovalRejectForm) => {
  const payload = buildActionPayload();
  if (!payload) {
    return;
  }

  submitLoading.value = true;
  try {
    const res = await rejectListingApproval({
      ...payload,
      message: form.opinion
    });
    approvalRejectDialogRef.value?.close();
    ElMessage.success(res.msg || '审核驳回');
    router.back();
  } catch {
    // 请求失败时保持弹窗打开，方便继续处理
  } finally {
    submitLoading.value = false;
  }
};
</script>

<style lang="scss" scoped>
// 基础信息：按设计稿四列平铺（顺序由模板决定）
.basic-info-panel {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 22px;
  align-items: start;
}

.info-item.full-item {
  grid-column: span 3;
}

.info-item--desc {
  display: flex;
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

/* 产品名称 + 产品图片同行：图片在前、名称在后，与数据产品审核详情保持一致（本页 info-item 为块级，故用 inline-flex） */
.info-value.product-name-with-img {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  vertical-align: middle;
}

.product-img-list {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
  min-width: 28px;
  min-height: 28px;
  vertical-align: middle;
}

.product-img-thumb {
  width: 28px;
  height: 28px;
  overflow: hidden;
  cursor: pointer;
  background: #f5f7fa;
  border: 1px solid #e5e6eb;
  border-radius: 4px;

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
  color: #909399;
  font-size: 12px;
  background: #f5f7fa;
}
.attachment-row {
  align-items: start;

  .info-item {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.attachment-list {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 20px;
  max-width: 100%;
  overflow-x: auto;
}

.attachment-item {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  min-height: 24px;
}

.attachment-name {
  display: inline-flex;
  max-width: min(720px, 60vw);
  align-items: center;
  overflow: hidden;
  color: #374151;
  text-overflow: ellipsis;
  white-space: nowrap;
}
:deep(.el-button.is-link) {
  height: auto;
  padding: 0;
  font-size: 14px;
}
</style>
