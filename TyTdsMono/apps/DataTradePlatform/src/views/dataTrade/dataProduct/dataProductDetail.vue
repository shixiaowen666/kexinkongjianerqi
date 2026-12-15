<!--
  标题: dataProductDetail.vue
  功能: 数据产品详情页
  说明: 展示数据产品完整信息，包含基础信息/持有方/声明信息/数据概览/计量信息
  当前版本: 1.8
  开发信息: Created by 李春雷 2026-07-22
  修改记录:
    - 2026-08-27：基础信息新增产品标签、产品图片字段
    - 2026-08-27：基础信息等区块改与数据资源登记审核一致的三列网格排布
    - 2026-09-10：详情内容字体统一为 14px（返回栏保持 16px）
    - 2026-09-13：声明信息改取各 *List 的 fileName 展示，预览强制按 ossId 鉴权下载（修改人：郭旭东）
    - 2026-09-13：产品图片对齐登记审核：按 productImgOssId 鉴权下载后 28px 缩略图预览（修改人：郭旭东）
    - 2026-09-16：详情空值展示由“-”改为“无”
    - 2026-09-17：按新闻中心详情样式改为白底容器 + 浅灰标题条（修改人：郭旭东）
    - 2026-09-23：「产品简介」改为「产品描述」；计量信息「单价」与「计量单位」互换位置（修改人：郭旭东）
    - 2026-09-23：更新频率单位直接展示后端 updateFrequencyUnit，不再前端映射（修改人：郭旭东）
    - 2026-09-24：支付方式说明文件预览补传 fileName + ossId，修复无后缀 URL 无法识别类型（修改人：郭旭东）
    - 2026-11-09：产品描述下方增加缩略图 yaolei
    - 2026-11-09：覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），删除本地 timeRangeText 拼接（修改人：沈鑫）
    - 2026-11-10：修复 label/value 垂直未对齐：.info-value 由 center 改为 flex-start，避免 min-height 24px 拉伸后内容垂直居中下移 1px；产品名称与产品图片合并为同一字段同行展示（缩略图前置、可预览），移除独立「产品图片」字段（修改人：沈鑫）
    - 2026-11-27：持有方信息在「持有方类型」后新增「持有方标识码」字段（detail.identityId），对齐卖方上架管理详情与数据产品审核详情（修改人：yaolei）
-->

<template>
  <div class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 goBack） -->
      <BackBar @click="goBack" />
      <div class="detail-card">
        <!-- 1. 基础信息（三列网格） -->
        <div class="section-title">基础信息</div>
        <div class="detail-section">
          <div class="info-panel info-panel--grid">
            <div class="info-item">
              <span class="info-label">数据产品名称：</span>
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
              <span class="info-value">{{ detail.productType || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品标签：</span>
              <span class="info-value">{{ productLabelText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ detail.industry || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ detail.personalInformation || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">授权使用：</span>
              <span class="info-value">{{ detail.authorize === 1 ? '是' : '否' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">覆盖时间范围：</span>
              <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
              <span class="info-value">
                <TimeRangeText :start="detail.timeRangeStart ?? ''" :end="detail.timeRangeEnd ?? ''" placeholder="无" />
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">使用限制：</span>
              <span class="info-value">{{ detail.limitations || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">地域分类：</span>
              <span class="info-value">{{ detail.productRegion || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">更新时间：</span>
              <span class="info-value">{{ detail.updateTime || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">首次上架时间：</span>
              <span class="info-value">{{ detail.listTime || '无' }}</span>
            </div>
            <div class="info-item info-item--desc">
              <span class="info-label">产品描述：</span>
              <div class="desc-right">
                <span class="info-value desc-text">{{ detail.description || '无' }}</span>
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

        <!-- 2. 持有方信息 -->
        <div class="section-title">持有方信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">产品持有方：</span>
                <span class="info-value">{{ detail.providerName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">持有方类型：</span>
                <span class="info-value">{{ detail.providerType || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">持有方标识码：</span>
                <span class="info-value">{{ detail.identityId || '无' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 4. 数据概览 -->
        <div class="section-title">数据概览</div>
        <div class="detail-section">
          <div class="info-panel info-panel--grid">
            <div class="info-item">
              <span class="info-label">数据主体：</span>
              <span class="info-value">{{ detail.dataSubject || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据规模：</span>
              <span class="info-value">{{ dataSizeText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">更新频率：</span>
              <span class="info-value">{{ updateFrequencyText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">交付方式：</span>
              <span class="info-value">{{ detail.deliveryMethod || '无' }}</span>
            </div>
          </div>
        </div>

        <!-- 5. 计量信息 -->
        <div class="section-title">计量信息</div>
        <div class="detail-section">
          <div class="info-panel info-panel--grid">
            <div class="info-item">
              <span class="info-label">计量方式：</span>
              <span class="info-value">{{ detail.pricingWay || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">单价：</span>
              <span class="info-value">{{ detail.pricingAmount ?? '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">计量单位：</span>
              <span class="info-value">{{ detail.pricingUnit || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">交付方式说明文件：</span>
              <span class="info-value">
                <el-link
                  v-if="detail.deliveryMethodFileFileName || detail.deliveryMethodFileFileUrl || detail.deliveryMethodFile"
                  type="primary"
                  :underline="false"
                  @click="openDeliveryMethodFilePreview"
                >
                  {{ detail.deliveryMethodFileFileName || '附件' }}
                </el-link>
                <span v-else>无</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 文件预览弹窗 -->
    <FileViewer v-model="fileViewerVisible" :file-url="currentFileUrl" :oss-id="currentOssId" :file-name="currentFileName" />
  </div>
</template>

<script lang="ts" setup name="DataProductDetail">
import { reactive, ref, computed, onMounted, onBeforeUnmount, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getProductManageDetail } from '@/api/dataTrade/dataProduct';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';
import type { FileAttachment, ProductManageDetailVo } from '@/api/dataTrade/dataProduct';
import { selectDictLabel } from '@/utils/ruoyi';
import { downloadOssImagesAsObjectUrls, parseOssIdList, revokeObjectUrls } from '@/utils/downloadOssImageUrls';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_label } = toRefs<any>(proxy?.useDict('product_label'));

// 文件预览
const fileViewerVisible = ref(false);
const currentFileUrl = ref<string>('');
const currentOssId = ref<string | number>('');
const currentFileName = ref('');

/** 通用附件预览（计量说明等）：可带 fileUrl / ossId / fileName */
function openFileViewer(fileOrUrl?: string | FileAttachment | null) {
  if (!fileOrUrl) return;
  if (typeof fileOrUrl === 'string') {
    currentFileUrl.value = fileOrUrl;
    currentOssId.value = '';
    currentFileName.value = '';
  } else {
    if (!fileOrUrl.fileUrl && (fileOrUrl.ossId == null || fileOrUrl.ossId === '')) return;
    currentFileUrl.value = fileOrUrl.fileUrl || (fileOrUrl.fileName ? `/${fileOrUrl.fileName}` : '');
    currentOssId.value = fileOrUrl.ossId || '';
    currentFileName.value = fileOrUrl.fileName || '';
  }
  fileViewerVisible.value = true;
}

/**
 * 支付方式说明文件预览
 * FileViewer 优先用 fileName 识别 pdf/docx 等类型；仅传无后缀的 oss 下载地址会落到「暂不支持预览」
 */
function openDeliveryMethodFilePreview() {
  const listFirst = (detail.deliveryMethodFileFileList || []).find((item) => item && (item.fileUrl || (item.ossId != null && item.ossId !== '')));
  if (listFirst) {
    openFileViewer(listFirst);
    return;
  }
  openFileViewer({
    ossId: detail.deliveryMethodFile,
    fileName: detail.deliveryMethodFileFileName,
    fileUrl: detail.deliveryMethodFileFileUrl
  });
}

/** 声明附件预览：展示 list.fileName，内容按 ossId 鉴权下载（不传外链） */
function openDeclareFilePreview(file?: FileAttachment | null) {
  if (file?.ossId == null || file.ossId === '') {
    ElMessage.warning('暂无可预览文件');
    return;
  }
  currentOssId.value = file.ossId;
  currentFileName.value = file.fileName || '';
  currentFileUrl.value = '';
  fileViewerVisible.value = true;
}

/** 产品标签字典回显 */
const productLabelText = computed(() => {
  const value = detail.productLabel;
  if (value == null || value === '') return '无';
  return selectDictLabel(product_label.value || [], String(value)) || String(value);
});

/** 产品图片缩略图：按 productImgOssId 走 /resource/oss/download 批量下载后的 blob URL */
const productImgPreviewUrls = ref<string[]>([]);
const productImgLoading = ref(false);

/** 释放产品图片 blob URL */
const clearProductImgPreviewUrls = () => {
  revokeObjectUrls(productImgPreviewUrls.value);
  productImgPreviewUrls.value = [];
};

/** 解析产品图片 OSS ID：优先 productImgOssId，其次 productImgOssIdList */
const resolveProductImgOssIds = (): string[] => {
  const isValidId = (id: string) => Boolean(id) && id.toLowerCase() !== 'null';
  const fromRaw = parseOssIdList(detail.productImgOssId).filter(isValidId);
  if (fromRaw.length) return fromRaw;
  return (detail.productImgOssIdList || []).map((item) => (item?.ossId != null ? String(item.ossId).trim() : '')).filter(isValidId);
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

// 覆盖时间范围改由模板中 TimeRangeText 直接渲染（detail.timeRangeStart / detail.timeRangeEnd）

/** 数据规模 */
const dataSizeText = computed(() => {
  if (detail.dataSize == null || detail.dataSize === ('' as unknown as number)) return '无';
  return `${detail.dataSize}${detail.dataSizeUnit || ''}`;
});

/** 更新频率：数值 + 后端已返回的单位文案（如 次/天） */
const updateFrequencyText = computed(() => {
  if (detail.updateFrequency == null || detail.updateFrequency === ('' as unknown as number)) return '无';
  return `${detail.updateFrequency}${detail.updateFrequencyUnit || ''}`;
});

// 详情数据
const detail = reactive<ProductManageDetailVo>({
  productName: '',
  prodNo: '',
  productType: '',
  productLabel: '',
  productImgOssId: '',
  productImgOssIdList: [],
  industry: '',
  timeRangeStart: '',
  timeRangeEnd: '',
  personalInformation: '',
  authorize: 0,
  limitations: '',
  productRegion: '',
  listTime: '',
  updateTime: '',
  description: '',
  imageIntroductionOssIdFileUrl: '',
  providerName: '',
  providerType: '',
  identityId: '',
  dataSample: '',
  dataSampleFileName: '',
  dataSampleFileUrl: '',
  dataSampleList: [],
  complianceStatement: '',
  complianceStatementFileName: '',
  complianceStatementFileUrl: '',
  complianceStatementList: [],
  dataSourceStatement: '',
  dataSourceStatementFileName: '',
  dataSourceStatementFileUrl: '',
  dataSourceStatementList: [],
  securityClassification: '',
  securityClassificationFileName: '',
  securityClassificationFileUrl: '',
  securityClassificationList: [],
  qualityAssessmentReport: '',
  qualityAssessmentReportFileName: '',
  qualityAssessmentReportFileUrl: '',
  qualityAssessmentReportList: [],
  relatedDataResource: '',
  dataResourceId: '',
  dataSubject: '',
  dataSize: 0,
  dataSizeUnit: '',
  updateFrequency: 0,
  updateFrequencyUnit: '',
  deliveryMethod: '',
  pricingWay: '',
  pricingUnit: '',
  pricingAmount: 0,
  deliveryMethodFile: '',
  deliveryMethodFileFileName: '',
  deliveryMethodFileFileUrl: '',
  deliveryMethodFileFileList: []
});

onMounted(() => {
  loadDetail();
});

onBeforeUnmount(() => {
  clearProductImgPreviewUrls();
});

const loadDetail = async () => {
  const prodId = route.params.id as string;
  if (!prodId) return;

  try {
    const res: any = await getProductManageDetail(prodId);
    if (res?.data) {
      Object.assign(detail, res.data);
    } else if (res?.code === 200 && res) {
      Object.assign(detail, res);
    }
    await loadProductImgThumbnails();
  } catch {
    // 错误由请求拦截器统一处理
  }
};

const goBack = () => {
  router.back();
};
</script>

<style lang="scss" scoped>
.detail-page-body {
  .info-item {
    align-items: flex-start;
    word-break: break-all;
  }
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

.info-value {
  display: flex;
  /* 顶部对齐：info-item 有 min-height 24px，此处若用 center 会把 22px 行高内容垂直居中，导致 value 比 label 低 1px */
  align-items: flex-start;
  min-width: 0;
  min-height: 24px;
  line-height: 24px;

  :deep(.time-range-text) {
    line-height: 24px;
  }
}

.info-item--desc .desc-text {
  display: block;
}

.info-value--ellipsis {
  min-width: 0;
  flex: 1;

  :deep(.el-tooltip__trigger) {
    display: block;
    max-width: 100%;
    overflow: hidden;
  }
}

.ellipsis-text {
  display: block;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  word-break: keep-all;
}

.file-wrap {
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;

  .file-link-item {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
  }

  .file-name-link {
    display: inline-block;
    max-width: 220px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: bottom;
  }
}

/* 产品名称 + 产品图片同行：图片在前、名称在后，与数据产品审核详情保持一致 */
.info-value.product-name-with-img {
  /* 顶部对齐：与 label 的 24px 行高同高，避免 center 导致名称低于 label */
  align-items: flex-start;
  gap: 8px;

  /* 图片容器 min-height 28px 高于 24px 行高，上下各 -2px 使图片与名称文字垂直居中 */
  .product-img-list {
    margin: -2px 0;
  }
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
</style>
