<!--
  标题：         dataProductDetail.vue
  功能：         卖方数据产品详情（草稿/正式产品只读展示）
  说明：         根据 draftId 查询草稿详情，展示基本信息与声明信息
  当前版本：     1.0
  创建人：       yaolei
  创建信息：     Created on 2026-12-08
-->
<template>
  <div v-loading="pageLoading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="handleBack" />

      <div class="detail-card">
        <!-- 1. 基本信息（四列网格） -->
        <div class="section-title">基本信息</div>
        <div class="detail-section">
          <div class="info-panel info-panel--grid">
            <div class="info-item info-item--top">
              <span class="info-label">产品图标：</span>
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
                <span v-if="!productImgPreviewUrls.length && !productImgLoading">无</span>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">产品名称：</span>
              <span class="info-value">{{ displayText(detail.productName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品英文名称：</span>
              <span class="info-value">{{ displayText(detail.productEnglishName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品标签：</span>
              <span class="info-value">{{ displayText(getDictLabel(detail.productLabel, product_label)) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品类型：</span>
              <span class="info-value">{{ displayText(getDictLabel(detail.productType, product_type)) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">覆盖时间范围：</span>
              <span class="info-value">{{ displayText(detail.timeRange) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">地域分类：</span>
              <span class="info-value">{{ regionText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ industryText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品来源：</span>
              <span class="info-value">{{ displayText(detail.productSource) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">关联数据资源：</span>
              <span class="info-value">{{ resourceText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据主体：</span>
              <span class="info-value">{{ displayText(getDictLabel(detail.dataSubject, data_subject)) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据安全分级分类：</span>
              <span class="info-value">{{ displayText(getDictLabel(detail.dataSecurityLevel, data_security_level)) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据规模：</span>
              <span class="info-value">{{ scaleText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">更新频率：</span>
              <span class="info-value">{{ frequencyText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">交付方式：</span>
              <span class="info-value">{{ displayText(getDictLabel(detail.deliveryMethod, delivery_type)) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">使用限制：</span>
              <span class="info-value">{{ displayText(detail.limitations) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">授权使用：</span>
              <span class="info-value">{{ yesNoText(detail.authorize) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">是否允许二次加工：</span>
              <span class="info-value">{{ yesNoText(detail.secondaryProcessing) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ yesNoText(detail.personalInformation) }}</span>
            </div>
            <div class="info-item info-item-full info-item--top">
              <span class="info-label">产品简介：</span>
              <span class="info-value">
                <span class="intro-block">
                  <span class="intro-text">{{ displayText(detail.description) }}</span>
                  <span v-if="introImgLoading || introImgPreviewUrls.length" v-loading="introImgLoading" class="product-img-list">
                    <el-image
                      v-for="(url, index) in introImgPreviewUrls"
                      :key="`${url}-${index}`"
                      :src="url"
                      fit="cover"
                      class="product-img-thumb"
                      :preview-src-list="introImgPreviewUrls"
                      :initial-index="index"
                      preview-teleported
                    >
                      <template #error>
                        <div class="product-img-error">加载失败</div>
                      </template>
                    </el-image>
                  </span>
                </span>
              </span>
            </div>
          </div>
        </div>

        <!-- 2. 声明信息（附件链接列表） -->
        <div class="section-title">声明信息</div>
        <div class="detail-section">
          <div class="info-panel info-panel--grid">
            <div v-for="section in declareSections" :key="section.label" class="info-item info-item--top">
              <span class="info-label">{{ section.label }}：</span>
              <span class="info-value file-link-list">
                <template v-if="section.files.length">
                  <el-link v-for="file in section.files" :key="file.ossId" type="primary" :underline="false" @click="openFilePreview(file)">
                    {{ file.fileName || '附件' }}
                  </el-link>
                </template>
                <span v-else>无</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 声明附件预览：展示 fileName，内容按 ossId 鉴权下载 -->
    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" :show-download="true" />
  </div>
</template>

<script setup lang="ts" name="DataProductDetail">
import { computed, getCurrentInstance, onMounted, ref, toRefs, watch, type ComponentInternalInstance } from 'vue';
import { BackBar } from '@trustspace/components';
import FileViewer from '@/components/FileViewer/index.vue';
import { getDictLabel } from '@/utils/dict';
import request from '@/utils/request';
import { listIndustryCategory } from '@/api/industryCategory';
import { getSellerDataProductDraft, listSellerDataProductResourceOptions } from '@/api/dataManagement/dataProducts';
import type { DataProductAttachmentVo, DataProductDraftDetailVo } from '@/api/dataManagement/dataProducts/types';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';
import { downloadOssImagesAsObjectUrls, parseOssIdList, revokeObjectUrls } from '@/utils/downloadOssImageUrls';

interface AreaTreeNode {
  value: string;
  label: string;
  children?: AreaTreeNode[];
}

/** 声明信息附件项 */
interface DeclareFileItem {
  ossId: string;
  fileName: string;
}

/** 声明信息区块（标签 + 文件列表） */
interface DeclareSection {
  label: string;
  files: DeclareFileItem[];
}

const props = defineProps<{
  draftId: number;
}>();

const emit = defineEmits<{
  back: [];
}>();

const EMPTY_PLACEHOLDER = '无';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_label, product_type, delivery_type, data_subject, data_security_level, data_size_unit, update_frequency_unit } = toRefs<any>(
  proxy?.useDict('product_label', 'product_type', 'delivery_type', 'data_subject', 'data_security_level', 'data_size_unit', 'update_frequency_unit')
);

const pageLoading = ref(false);
const detail = ref<DataProductDraftDetailVo>({});
const industryOptions = ref<IndustryCategoryOption[]>([]);
const resourceOptions = ref<{ label: string; value: string }[]>([]);
const areaTree = ref<AreaTreeNode[]>([]);

const productImgLoading = ref(false);
const productImgPreviewUrls = ref<string[]>([]);
const introImgLoading = ref(false);
const introImgPreviewUrls = ref<string[]>([]);

const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

/** 取第一个非空值，否则返回「无」 */
const displayText = (...values: unknown[]) => {
  for (const value of values) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return String(value);
    }
  }
  return EMPTY_PLACEHOLDER;
};

/** 0/1（兼容字符串）→ 是/否，其它（含空）→ 无 */
const yesNoText = (value?: number | string | null) => {
  if (value === 1 || value === '1') return '是';
  if (value === 0 || value === '0') return '否';
  return EMPTY_PLACEHOLDER;
};

const industryText = computed(() => {
  const code = detail.value.industry;
  if (code === undefined || code === null || String(code).trim() === '') {
    return displayText(detail.value.industryCategoryName);
  }
  const matched = industryOptions.value.find((item) => String(item.value) === String(code));
  return displayText(detail.value.industryCategoryName, matched?.label, code);
});

const scaleText = computed(() => {
  const amount = detail.value.dataSize;
  const unit = getDictLabel(detail.value.dataSizeUnit, data_size_unit.value);
  const hasAmount = amount !== undefined && amount !== null && String(amount).trim() !== '';
  const hasUnit = unit !== undefined && unit !== null && String(unit).trim() !== '';
  if (!hasAmount && !hasUnit) return EMPTY_PLACEHOLDER;
  return `${hasAmount ? amount : ''}${hasUnit ? unit : ''}`;
});

const frequencyText = computed(() => {
  const amount = detail.value.updateFrequency;
  const unit = getDictLabel(detail.value.updateFrequencyUnit, update_frequency_unit.value);
  const hasAmount = amount !== undefined && amount !== null && String(amount).trim() !== '';
  const hasUnit = unit !== undefined && unit !== null && String(unit).trim() !== '';
  if (!hasAmount && !hasUnit) return EMPTY_PLACEHOLDER;
  return `${hasAmount ? amount : ''}${hasUnit ? unit : ''}`;
});

const normalizeAreaNodes = (list: unknown): AreaTreeNode[] => {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      const node = item as Record<string, unknown>;
      const children = node.children ?? node.childList;
      const value = node.value ?? node.code ?? node.id;
      const label = node.label ?? node.name;
      if (value == null || label == null) return null;
      const normalized: AreaTreeNode = { value: String(value), label: String(label) };
      const childNodes = normalizeAreaNodes(children);
      if (childNodes.length) normalized.children = childNodes;
      return normalized;
    })
    .filter((item): item is AreaTreeNode => item !== null);
};

const findAreaPathByCode = (code: string, nodes: AreaTreeNode[], trail: string[] = []): string[] | null => {
  for (const node of nodes) {
    const next = [...trail, node.value];
    if (node.value === code) return next;
    if (node.children?.length) {
      const found = findAreaPathByCode(code, node.children, next);
      if (found) return found;
    }
  }
  return null;
};

/** 地域分类：按 area 树把末级 code 还原为完整路径标签 */
const regionText = computed(() => {
  const code = detail.value.productRegion;
  if (!code || !areaTree.value.length) return displayText(code);
  const path = findAreaPathByCode(String(code), areaTree.value);
  if (!path) return displayText(code);
  const labels = path.map((v) => {
    const node = areaTree.value.find((n) => n.value === v);
    return node?.label || v;
  });
  return displayText(labels.join(' / '));
});

const resourceText = computed(() => {
  const raw = detail.value.resourceId;
  const ids = Array.isArray(raw)
    ? raw.map((item) => (item != null && typeof item === 'object' ? (item as { resourceId?: string | number }).resourceId : item))
    : parseOssIdList(String(raw ?? ''));
  const names = ids.map((id) => resourceOptions.value.find((opt) => opt.value === String(id))?.label).filter((label): label is string => !!label);
  return names.length ? names.join('、') : displayText(ids.join('、'));
});

/** 声明信息附件（详情接口按「入参字段名 + List」返回，如 otherAttachment → otherAttachmentList），取 ossId 与 fileName */
const buildDeclareFiles = (list: unknown, multiple = false): DeclareFileItem[] => {
  const rows = (Array.isArray(list) ? list : list ? [list] : []) as DataProductAttachmentVo[];
  return (multiple ? rows : rows.slice(0, 1))
    .filter((item) => item?.ossId != null && item.ossId !== '')
    .map((item) => ({ ossId: String(item.ossId), fileName: item.fileName || '' }));
};

/** 声明信息区块：单个附件的取列表第一项；「其他」支持多传，遍历整个列表 */
const declareSections = computed<DeclareSection[]>(() => {
  const source = detail.value;
  return [
    { label: '数据样例', files: buildDeclareFiles(source.dataSampleList) },
    { label: '合法合规声明', files: buildDeclareFiles(source.complianceAndLegalStatementList) },
    { label: '安全分级分类', files: buildDeclareFiles(source.safeLevelList) },
    { label: '数据来源声明', files: buildDeclareFiles(source.dataSourceStatementList) },
    { label: '数据质量产品价值评估报告', files: buildDeclareFiles(source.evaluationReportList) },
    { label: '合规自查手册', files: buildDeclareFiles(source.complianceSelfCheckManualList) },
    { label: '其他', files: buildDeclareFiles(source.otherAttachmentList, true) }
  ];
});

const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

const loadResourceOptions = async () => {
  try {
    const res: any = await listSellerDataProductResourceOptions();
    const rows = (Array.isArray(res) ? res : res.data || res.rows || []) as Array<{
      resourceId?: string | number;
      resourceName?: string;
    }>;
    resourceOptions.value = rows
      .filter((row) => row.resourceId != null && row.resourceName)
      .map((row) => ({ label: String(row.resourceName), value: String(row.resourceId) }));
  } catch {
    resourceOptions.value = [];
  }
};

const loadAreaTree = async () => {
  try {
    const res: any = await request({ url: '/system/system/area/tree', method: 'get' });
    areaTree.value = normalizeAreaNodes(res.data);
  } catch {
    areaTree.value = [];
  }
};

/** 产品图标：按 productImg ossId 列表鉴权下载为 blob 缩略图 */
const loadProductImgs = async () => {
  const raw = detail.value.productImg ?? detail.value.productImgList;
  const ids = Array.isArray(raw)
    ? raw
        .map((item) => (item != null && typeof item === 'object' ? (item as { ossId?: string }).ossId : item))
        .filter(Boolean)
        .map(String)
    : parseOssIdList(raw as string | number | null);
  revokeObjectUrls(productImgPreviewUrls.value);
  productImgPreviewUrls.value = [];
  if (!ids.length) return;
  productImgLoading.value = true;
  try {
    productImgPreviewUrls.value = await downloadOssImagesAsObjectUrls(ids);
  } finally {
    productImgLoading.value = false;
  }
};

/** 产品简介配图：imageIntroduction 单个 ossId 鉴权下载为缩略图 */
const loadIntroImg = async () => {
  const ids = parseOssIdList(detail.value.imageIntroduction as string | number | null);
  revokeObjectUrls(introImgPreviewUrls.value);
  introImgPreviewUrls.value = [];
  if (!ids.length) return;
  introImgLoading.value = true;
  try {
    introImgPreviewUrls.value = await downloadOssImagesAsObjectUrls(ids);
  } finally {
    introImgLoading.value = false;
  }
};

const loadDetail = async () => {
  pageLoading.value = true;
  try {
    const res: any = await getSellerDataProductDraft(props.draftId);
    detail.value = (res?.data ?? res ?? {}) as DataProductDraftDetailVo;
    await Promise.all([loadProductImgs(), loadIntroImg()]);
  } finally {
    pageLoading.value = false;
  }
};

/** 打开声明附件预览 */
const openFilePreview = (file?: DeclareFileItem) => {
  if (!file?.ossId) return;
  previewFileName.value = file.fileName || '';
  previewFileUrl.value = '';
  previewOssId.value = file.ossId;
  previewVisible.value = true;
};

const handleBack = () => emit('back');

onMounted(() => {
  loadIndustryOptions();
  loadResourceOptions();
  loadAreaTree();
});

watch(
  () => props.draftId,
  () => {
    detail.value = {};
    revokeObjectUrls(productImgPreviewUrls.value);
    productImgPreviewUrls.value = [];
    revokeObjectUrls(introImgPreviewUrls.value);
    introImgPreviewUrls.value = [];
    loadDetail();
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.product-img-list {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.intro-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
}

.intro-text {
  line-height: 24px;
}

.product-img-thumb {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  object-fit: cover;
  cursor: pointer;
}

.product-img-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 4px;
  background: #f0f0f0;
  color: #999;
  font-size: 10px;
}
</style>
