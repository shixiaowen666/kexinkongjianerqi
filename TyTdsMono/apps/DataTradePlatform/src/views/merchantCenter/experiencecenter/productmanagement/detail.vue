<!--
  标题：      detail.vue
  功能：      体验产品详情
  说明：      数商管理中心体验产品详情，展示产品信息、体验策略、审核状态和审核记录
  当前版本：   1.7
  开发信息：   Created by anran 2026-08-21
  修改记录：
  修改人：        anran
  - 2026-08-21：产品 ID 改为字符串透传，避免长整型精度丢失
  - 2026-08-21：名称后增加审核状态，审核记录改用共享 AuditTimeline 组件
  - 2026-09-01：基础信息新增产品标签和产品图片预览
  - 2026-09-13：交付方式说明文件改用 deliveryMethodFileList，支持多文件预览
  - 2026-09-13：声明信息附件改用 *List 字段，统一按文件列表渲染
  - 2026-09-14：声明信息只取 *List 字段，列表为空/[] 时显示 -（去掉单文件字段回退，避免显示“附件”）
  - 2026-09-16：审核记录改用上架详情私有 auditTimeline 组件
  - 2026-09-17：整页白底容器 + #FAFAFA 标题条，字段去独立白卡片
  - 2026-09-23：更新频率直接拼接 updateFrequency + updateFrequencyUnit，不再用 / 拼接（修改人：郭旭东）
  - 2026-09-23：详情空值统一展示「无」（修改人：郭旭东）
  - 2026-10-21：产品图片改为缩略图 + 点击大图预览，渲染方式对齐上架详情 ListingDetail.vue
  - 2026-10-22：附件文件名去掉文档小图标
  - 2026-11-09：产品描述下方增加缩略图 yaolei
  修改人：        沈鑫
  - 2026-11-09：基础信息「产品描述」移位至末尾并整行（wide）展示；覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），InformationItem 新增 range 渲染分支
  - 2026-11-10：产品名称与产品图片合并为同一字段同行展示（缩略图前置、可预览），移除独立「产品图片」字段；InformationItem 的 product-images 类型改为 product-name（修改人：沈鑫）
    -  2026-11-16：修复字段 label 与 value 垂直未对齐：`.info-item span` 后代选择器收窄为 `> span:first-child`，避免污染 value 内的 span；产品名称/产品描述/附件链接/时间范围行盒统一 24px，缩略图 -2px 微调垂直居中（label 宽度仍按内容自适应，value 起点不做强制对齐）；声明信息/交付方式说明文件列表选择器提升为 `.info-item strong.file-link-list`，修复被 `.info-item strong` 的 align-items: center 覆盖导致文件名居中不靠左的问题
  -->
<template>
  <div class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="goBack" />

      <div class="detail-card">
        <section v-for="section in informationSections" :key="section.title" class="info-section">
          <div class="section-title">{{ section.title }}</div>
          <div class="detail-section">
            <div class="info-panel info-panel--grid">
              <div
                v-for="item in section.items"
                :key="item.label"
                class="info-item"
                :class="{
                  'info-item--desc': item.wide || item.type === 'product-desc',
                  'info-item--top': item.type === 'file-list'
                }"
              >
                <span class="info-label">{{ item.label }}：</span>
                <!-- 产品名称：与产品图片同行展示（对齐数据产品审核详情 productAuditDetail.vue） -->
                <template v-if="item.type === 'product-name'">
                  <span class="info-value product-name-with-img">
                    <span v-if="productImgLoading || productImgPreviewList.length" v-loading="productImgLoading" class="product-img-list">
                      <el-image
                        v-for="(url, index) in productImgPreviewList"
                        :key="`${url}-${index}`"
                        :src="url"
                        fit="cover"
                        class="product-img-thumb"
                        :preview-src-list="productImgPreviewList"
                        :initial-index="index"
                        preview-teleported
                      >
                        <template #error>
                          <div class="product-img-error">加载失败</div>
                        </template>
                      </el-image>
                    </span>
                    <span class="product-name-text">{{ emptyText(item.value) }}</span>
                    <el-tag v-if="item.showApprovalStatus && approvalStatusText" :type="approvalStatusTagType" effect="light" size="small">
                      {{ approvalStatusText }}
                    </el-tag>
                  </span>
                </template>
                <template v-else-if="item.type === 'product-desc'">
                  <div class="desc-right">
                    <span class="info-value desc-text">{{ emptyText(item.value) }}</span>
                    <el-image
                      v-if="item.imageUrl"
                      :src="item.imageUrl"
                      fit="cover"
                      class="product-img-thumb"
                      :preview-src-list="[item.imageUrl]"
                      preview-teleported
                    />
                  </div>
                </template>
                <template v-else-if="item.type === 'file-list'">
                  <span class="info-value file-link-list file-link-list--plain">
                    <template v-if="getItemFileList(item).length">
                      <span v-for="(file, index) in getItemFileList(item)" :key="`${file.ossId || file.fileUrl}-${index}`" class="file-link-group">
                        <el-button type="primary" link class="file-link-btn" @click="openFilePreview(file)">
                          {{ file.fileName || '附件' }}
                        </el-button>
                      </span>
                    </template>
                    <span v-else>无</span>
                  </span>
                </template>
                <template v-else-if="item.range">
                  <span class="info-value">
                    <TimeRangeText :start="item.range.start" :end="item.range.end" placeholder="无" />
                  </span>
                </template>
                <template v-else>
                  <span class="info-value" :class="{ link: item.link }">{{ emptyText(item.value) }}</span>
                  <el-tag v-if="item.showApprovalStatus && approvalStatusText" :type="approvalStatusTagType" effect="light" size="small">
                    {{ approvalStatusText }}
                  </el-tag>
                </template>
              </div>
            </div>
          </div>
        </section>

        <div class="section-title">审核记录</div>
        <div class="detail-section audit-timeline-wrapper">
          <AuditTimeline :nodes="auditNodes" title="" empty-text="暂无审核记录" />
        </div>
      </div>

      <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" :show-download="true" />
    </div>
  </div>
</template>

<script lang="ts" setup name="ExperienceProductDetail">
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import {
  getProductExperienceDetail,
  type DataProductExperienceOssFileVo,
  type DataProductExperienceVo
} from '@/api/merchantCenter/productExperience';
import { getDictLabel } from '@/utils/dict';
import { downloadOssImagesAsObjectUrls, revokeObjectUrls } from '@/utils/downloadOssImageUrls';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';
import AuditTimeline from '../../listingManagement/components/auditTimeline/index.vue';
import type { ApprovalProgressNode } from '../../listingManagement/components/auditTimeline/types';

interface InformationItem {
  label: string;
  value?: string | number;
  /** 时间范围：命中时由公共组件 TimeRangeText 渲染（带时分秒 hover 显示完整时间） */
  range?: { start: string; end: string };
  /** product-name：名称与产品图片同行展示；product-desc：描述+配图；file-list：附件列表 */
  type?: 'product-name' | 'product-desc' | 'file-list';
  files?: DataProductExperienceOssFileVo[];
  /** 产品描述配图直链 */
  imageUrl?: string;
  link?: boolean;
  wide?: boolean;
  showApprovalStatus?: boolean;
}

interface InformationSection {
  title: string;
  items: InformationItem[];
}

const route = useRoute();
const router = useRouter();

const product = ref<DataProductExperienceVo>({});
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, product_label, data_product_experience_status } = toRefs<any>(
  proxy?.useDict('product_type', 'product_label', 'data_product_experience_status')
);

const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

const productImgList = computed(() => {
  return (product.value.declarationInfo?.productImgOssIdList || []).filter((item) =>
    Boolean(item?.fileUrl || (item?.ossId != null && item.ossId !== ''))
  );
});

/** 产品图片缩略图地址：有 fileUrl 直接用；仅有 ossId 时鉴权下载后转 blob URL */
const productImgSources = ref<string[]>([]);
const productImgLoading = ref(false);

/** 释放产品图片 blob URL，避免内存泄漏 */
const clearProductImgSources = () => {
  revokeObjectUrls(productImgSources.value);
  productImgSources.value = [];
};

/** 解析单张产品图片地址；失败时返回空串，由模板展示「无」 */
const resolveProductImgSrc = async (item: DataProductExperienceOssFileVo) => {
  if (item?.fileUrl) return item.fileUrl;
  if (item?.ossId == null || item.ossId === '') return '';
  const [url] = await downloadOssImagesAsObjectUrls([String(item.ossId)]);
  return url || '';
};

/** 生成产品图片缩略图地址列表（顺序与 productImgList 一致） */
const loadProductImgSources = async () => {
  clearProductImgSources();
  const list = productImgList.value;
  if (!list.length) return;

  productImgLoading.value = true;
  try {
    productImgSources.value = await Promise.all(list.map(resolveProductImgSrc));
  } finally {
    productImgLoading.value = false;
  }
};

/** el-image 预览使用的地址列表：过滤不可用项，保证 initial-index 与缩略图对齐 */
const productImgPreviewList = computed(() => productImgSources.value.filter(Boolean));

/** 交付方式说明文件列表，取接口返回的 deliveryMethodFileList。 */
const deliveryMethodFileList = computed(() => {
  return (product.value.deliveryMethodFileList || []).filter((item) => Boolean(item?.fileUrl || (item?.ossId != null && item.ossId !== '')));
});

/** 解析声明材料文件列表：只取接口返回的 *List 字段，列表为空时由模板显示「无」。 */
const resolveDeclarationFiles = (list?: DataProductExperienceOssFileVo[]): DataProductExperienceOssFileVo[] => {
  return (list || []).filter((file) => Boolean(file?.fileUrl || (file?.ossId != null && file.ossId !== '')));
};

/** 声明信息文件列表：只取 *List 字段，支持多文件预览。 */
const declarationFiles = computed(() => {
  const info = product.value.declarationInfo;
  return {
    dataSample: resolveDeclarationFiles(info?.dataSampleList),
    complianceStatement: resolveDeclarationFiles(info?.complianceStatementList),
    dataSourceStatement: resolveDeclarationFiles(info?.dataSourceStatementList),
    securityClassification: resolveDeclarationFiles(info?.securityClassificationList),
    qualityAssessmentReport: resolveDeclarationFiles(info?.qualityAssessmentReportList)
  };
});

/** 返回配置项绑定的文件列表。 */
const getItemFileList = (item: InformationItem) => item.files ?? [];

/** 文本空值占位：undefined / null / 空字符串统一显示「无」，数值 0 正常展示 */
const emptyText = (value?: string | number) => (value === undefined || value === null || value === '' ? '无' : value);

const openFilePreview = (file: DataProductExperienceOssFileVo) => {
  if (!file.fileUrl && (file.ossId == null || file.ossId === '')) {
    ElMessage.warning('暂无可预览文件');
    return;
  }
  previewFileUrl.value = file.fileUrl || (file.fileName ? `/${file.fileName}` : '');
  previewFileName.value = file.fileName || '';
  previewOssId.value = file.ossId ?? '';
  previewVisible.value = true;
};

/** 产品当前审核状态，优先显示工作流返回的状态文案。 */
const approvalStatusText = computed(() => {
  if (product.value.approvalProgress?.flowText) return product.value.approvalProgress.flowText;
  return product.value.experienceStatus ? getDictLabel(product.value.experienceStatus, data_product_experience_status.value) : '';
});
/** 审核状态标签颜色，与工作流状态保持一致。 */
const approvalStatusTagType = computed(() => {
  const status = String(product.value.approvalProgress?.flowStatus || product.value.experienceStatus || '').toLowerCase();
  if (['finish', 'done', 'pass', 'online', '已上架'].includes(status)) return 'success';
  if (['back', 'reject', 'offline', '已下架'].includes(status)) return 'danger';
  if (['waiting', 'pending', 'processing'].includes(status)) return 'warning';
  return 'info';
});

/** 更新频率：数值 + 后端已返回的单位文案（如 次/天） */
const formatUpdateFrequency = (frequency?: number | string | null, unit?: string | null) => {
  const hasFrequency = frequency !== undefined && frequency !== null && frequency !== '';
  const unitText = unit != null ? String(unit).trim() : '';
  if (!hasFrequency && !unitText) return '无';
  return `${hasFrequency ? frequency : ''}${unitText}` || '无';
};

const informationSections = computed<InformationSection[]>(() => [
  {
    title: '基础信息',
    items: [
      { label: '数据产品名称', type: 'product-name', value: product.value.productName, showApprovalStatus: true },
      { label: '数据产品标识码', value: product.value.prodNo },
      { label: '产品类型', value: getDictLabel(product.value.productType, product_type.value) },
      { label: '行业分类', value: product.value.industry },
      {
        label: '覆盖时间范围',
        value: [product.value.timeRangeStart, product.value.timeRangeEnd].filter(Boolean).join(' ~ ') || '无',
        range: { start: product.value.timeRangeStart ?? '', end: product.value.timeRangeEnd ?? '' }
      },
      { label: '是否涉及个人信息', value: product.value.personalInformation },
      { label: '授权使用', value: product.value.authorize === 1 ? '是' : product.value.authorize === 0 ? '否' : '无' },
      { label: '使用限制', value: product.value.limitations },
      { label: '地域分类', value: product.value.productRegion },
      { label: '首次上架时间', value: product.value.listTime },
      { label: '更新时间', value: product.value.updateTime },
      { label: '产品标签', value: getDictLabel(product.value.productLabel, product_label.value) },
      {
        label: '产品描述',
        type: 'product-desc',
        value: product.value.description,
        imageUrl: product.value.imageIntroductionOssIdFileUrl,
        wide: true
      }
    ]
  },
  {
    title: '持有方类型',
    items: [
      { label: '产品持有方', value: product.value.providerName },
      { label: '持有方类型', value: product.value.providerType },
      { label: '持有方标识码', value: product.value.identityId }
    ]
  },
  {
    title: '声明信息',
    items: [
      { label: '数据样例', type: 'file-list', files: declarationFiles.value.dataSample },
      { label: '合规性声明', type: 'file-list', files: declarationFiles.value.complianceStatement },
      { label: '数据来源声明', type: 'file-list', files: declarationFiles.value.dataSourceStatement },
      { label: '安全分级分类', type: 'file-list', files: declarationFiles.value.securityClassification },
      { label: '数据质量、产品价值评估', type: 'file-list', files: declarationFiles.value.qualityAssessmentReport, wide: true }
    ]
  },
  {
    title: '数据概览',
    items: [
      { label: '选择关联数据集', value: product.value.relatedDataResource },
      { label: '数据资源标识码', value: product.value.dataResourceId },
      { label: '数据主体', value: product.value.dataSubject },
      { label: '数据规模', value: [product.value.dataSize, product.value.dataSizeUnit].filter(Boolean).join(' ') || '无' },
      { label: '更新频率', value: formatUpdateFrequency(product.value.updateFrequency, product.value.updateFrequencyUnit) },
      { label: '交付方式', value: product.value.deliveryMethod }
    ]
  },
  {
    title: '计量信息',
    items: [
      { label: '计量方式', value: product.value.pricingWay },
      { label: '单价', value: product.value.pricingAmount },
      { label: '计量单位', value: product.value.pricingUnit },
      { label: '交付方式说明文件', type: 'file-list', files: deliveryMethodFileList.value }
    ]
  },
  {
    title: '体验产品策略配置',
    items: [
      { label: '体验次数', value: product.value.experienceLimit == null ? '无' : `${product.value.experienceLimit}次` },
      {
        label: '体验是否收费',
        value: product.value.chargeTypeName || (product.value.chargeType === 'PAID' ? '收费' : product.value.chargeType === 'FREE' ? '免费' : '无')
      },
      { label: '体验价格', value: product.value.experiencePrice == null ? '无' : `￥${product.value.experiencePrice}` }
    ]
  }
]);

/** 审核记录统一转换为共享时间线组件的节点结构。 */
const auditNodes = computed<ApprovalProgressNode[]>(() => {
  const records = product.value.approvalRecords?.flatMap((record) => record.nodes ?? []) ?? [];
  return records.length ? records : (product.value.approvalProgress?.nodes ?? []);
});

const goBack = () => {
  const activeMenu =
    typeof route.query.activeMenu === 'string'
      ? route.query.activeMenu
      : typeof route.meta.activeMenu === 'string'
        ? route.meta.activeMenu
        : '/experienceProductManagement';
  router.push(activeMenu);
};

const getDetail = async () => {
  const prodId = route.params.prodId;
  if (typeof prodId !== 'string' || !prodId) return;
  const response = await getProductExperienceDetail(prodId);
  product.value = response.data ?? {};
  await loadProductImgSources();
};

onMounted(getDetail);
watch(() => route.params.prodId, getDetail);
onBeforeUnmount(clearProductImgSources);
</script>

<style lang="scss" scoped>
.product-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 108px;
  margin-bottom: 12px;
  padding: 12px 20px;
  background: #fff;
  border-radius: 8px;
}
.product-title {
  margin: 0;
  color: #111827;
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
}
.product-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.product-title-row :deep(.el-tag) {
  flex: none;
  --el-tag-bg-color: #eaf4ff;
  --el-tag-border-color: transparent;
  --el-tag-text-color: #2382f3;
}
.product-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 6px;
  color: #666;
  font-size: 12px;
  line-height: 18px;
}
.product-hero small {
  display: block;
  margin: 4px 0 0;
  color: #687385;
  font-size: 11px;
  line-height: 16px;
}
.product-hero small {
  margin-top: 4px;
  color: #4e5969;
}
.price {
  color: #30343b;
  font-size: 20px;
}
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin: 0 0 12px;
}
.summary-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 76px;
  padding: 0 30px;
  background: #fff;
  border-radius: 8px;
}
.summary-card strong {
  display: block;
  color: #303238;
  font-size: 22px;
  line-height: 28px;
}
.summary-card span:not(.summary-icon) {
  display: block;
  margin-top: 5px;
  color: #4f5967;
  font-size: 10px;
}
.summary-icon {
  width: 46px;
  height: 46px;
  object-fit: contain;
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

.product-name-text {
  min-width: 0;
  word-break: break-word;
}

.info-value.product-name-with-img {
  align-items: flex-start;
  flex-wrap: wrap;

  .product-img-list {
    flex: none;
    margin: -2px 0;
  }

  :deep(.el-tag) {
    flex: none;
    margin-left: 0;
  }
}

.file-link-list--plain {
  gap: 4px;
}
.file-link-group {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
}
/* 链接按钮压成 24px 行盒：Element Plus link 按钮默认 height:auto + line-height:1，裸行盒仅约 14px，会比 label 偏上 */
.file-link-list--plain :deep(.file-link-btn) {
  min-width: 0;
  height: 24px;
  padding: 0;
  color: #177fff;
  line-height: 24px;
}
.file-link-list--plain :deep(.file-link-btn:hover),
.file-link-list--plain :deep(.file-link-btn:focus) {
  color: #177fff;
}
.file-link-list--plain :deep(.file-link-btn > span) {
  display: inline-block;
  max-width: 100%;
  flex-shrink: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.file-link-wrap {
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  align-items: center;
  gap: 4px;
}

/* 产品图片缩略图列表：与上架详情（listingManagement/ListingDetail.vue）样式保持一致 */
/* 产品名称 + 产品图片同行：图片在前、名称在后，与数据产品审核详情保持一致 */
.product-name-with-img {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  line-height: 24px;
}
.product-img-list {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
  min-height: 28px;
  min-width: 28px;
  /* 28px 缩略图比 24px 行盒高 4px，上移 2px 使图片中线与文字中线一致 */
  margin-top: -2px;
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
  color: #909399;
  font-size: 12px;
  background: #f5f7fa;
}
.file-name-link {
  display: inline-block;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
.file-name-link :deep(.el-link__inner) {
  display: inline-block;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.info-item .link {
  color: #1677ff;
}
.info-item :deep(.el-tag) {
  flex: none;
  margin: 2px 0 0 8px;
}
/* TimeRangeText 组件内行高 22px、颜色 #404040，这里覆盖为与其它 value 一致的 24px / #262626 */
.info-item :deep(.time-range-text) {
  color: #262626;
  line-height: 24px;
}
@media (max-width: 900px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
