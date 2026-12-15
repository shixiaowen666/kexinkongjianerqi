<!--
  标题：         dataResourceDetail.vue
  功能：         卖方数据资源详情（草稿详情）
  说明：         根据 draftId 查询草稿详情
  当前版本：     1.0
  创建人：       yaolei
  创建信息：     Created on 2026-12-02
-->
<template>
  <div v-loading="pageLoading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="handleBack" />

      <div class="detail-card">
        <div class="section-title">提供方</div>
        <div class="detail-section">
          <div class="info-panel info-panel--grid-4">
            <div class="info-item">
              <span class="info-label">连接器ID：</span>
              <span class="info-value">{{ displayText(detail.connectorId, detail.nodeId) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">连接器名称：</span>
              <span class="info-value">{{ displayText(detail.connectorName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提供方名称：</span>
              <span class="info-value">{{ displayText(detail.resourceOwner) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提供方主体类型：</span>
              <span class="info-value">{{ displayText(detail.identityTypeName, detail.identityType) }}</span>
            </div>
          </div>
        </div>

        <div class="section-title">基本信息</div>
        <div class="detail-section">
          <div class="info-panel info-panel--grid-4">
            <div class="info-item">
              <span class="info-label">资源名称：</span>
              <span class="info-value">{{ displayText(detail.resourceName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源英文名称：</span>
              <span class="info-value">{{ displayText(detail.resourceEnglishName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据资源标识码：</span>
              <span class="info-value">{{ displayText(detail.resourceNo) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源格式：</span>
              <span class="info-value">{{ displayText(detail.resourceFormat) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ industryText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源摘要：</span>
              <span class="info-value">{{ displayText(detail.resourceAbstract) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据资源规模：</span>
              <span class="info-value">{{ scaleText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源来源：</span>
              <span class="info-value">{{ displayText(detail.dataSourceName, getDictLabel(detail.dataSource, resource_source)) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据范围：</span>
              <span class="info-value">{{ displayText(detail.dataScopeName, detail.dataScope) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据类型：</span>
              <span class="info-value">{{ dataTypeText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ personalInformationText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据资源质量：</span>
              <span class="info-value">{{ displayText(detail.resourceQualityName, getDictLabel(detail.resourceQuality, resource_quality)) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据安全分级分类：</span>
              <span class="info-value">{{
                displayText(detail.dataSecurityLevelName, getDictLabel(detail.dataSecurityLevel, data_security_level))
              }}</span>
            </div>
          </div>
        </div>

        <div class="section-title">信息项</div>
        <div class="detail-section">
          <el-table :data="itemRows" border stripe class="data-table">
            <el-table-column label="字段名称" min-width="180" show-overflow-tooltip>
              <template #default="{ row }">{{ displayText(row.name) }}</template>
            </el-table-column>
            <el-table-column label="类型" min-width="160" show-overflow-tooltip>
              <template #default="{ row }">{{ displayText(row.type) }}</template>
            </el-table-column>
            <el-table-column label="描述" min-width="220" show-overflow-tooltip>
              <template #default="{ row }">{{ displayText(row.description) }}</template>
            </el-table-column>
          </el-table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="DataResourceDetail">
import { computed, getCurrentInstance, onMounted, ref, toRefs, watch, type ComponentInternalInstance } from 'vue';
import { BackBar } from '@trustspace/components';
import { getDictLabel } from '@/utils/dict';
import { listIndustryCategory } from '@/api/industryCategory';
import { getSellerDataResourceDraft } from '@/api/dataManagement/dataResources';
import type { DataResourceDraftDetailVo, DataResourceDraftItem } from '@/api/dataManagement/dataResources/types';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';

const EMPTY_PLACEHOLDER = '无';

const DATA_FORM_MAP: Record<string, string> = {
  DATASET: '数据集',
  FILE: '文件',
  IMAGE: '图像'
};

const props = defineProps<{
  draftId: number;
}>();

const emit = defineEmits<{
  back: [];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { resource_source, resource_scale_type, resource_quality, data_security_level } = toRefs<any>(
  proxy?.useDict('resource_source', 'resource_scale_type', 'resource_quality', 'data_security_level')
);

const pageLoading = ref(false);
const detail = ref<DataResourceDraftDetailVo>({});
const industryOptions = ref<IndustryCategoryOption[]>([]);

const displayText = (...values: unknown[]) => {
  for (const value of values) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return String(value);
    }
  }
  return EMPTY_PLACEHOLDER;
};

const industryText = computed(() => {
  const code = detail.value.industry;
  if (code === undefined || code === null || String(code).trim() === '') {
    return displayText(detail.value.industryName);
  }
  const matched = industryOptions.value.find((item) => String(item.value) === String(code));
  return displayText(matched?.label, detail.value.industryName, code);
});

const scaleText = computed(() => {
  const typeName = displayText(detail.value.resourceScaleTypeName, getDictLabel(detail.value.resourceScaleType, resource_scale_type.value));
  const amount = detail.value.resourceScale;
  const unit = detail.value.resourceScaleUnit || '';
  const hasType = typeName !== EMPTY_PLACEHOLDER;
  const hasAmount = amount !== undefined && amount !== null && String(amount) !== '';
  if (!hasType && !hasAmount) return EMPTY_PLACEHOLDER;
  return `${hasType ? typeName : ''}${hasAmount ? amount : ''}${unit}`;
});

const dataTypeText = computed(() => {
  const formCode = String(detail.value.dataForm || '');
  if (formCode === 'DATASET') return '结构化数据-数据集';
  if (formCode === 'FILE') return '非结构化数据-文件';
  if (formCode === 'IMAGE') return '非结构化数据-图像';
  const formLabel = DATA_FORM_MAP[formCode];
  if (formLabel) return formLabel;
  return displayText(formCode, detail.value.dataType);
});

const personalInformationText = computed(() => {
  if (detail.value.personalInformation === 1) return '是';
  if (detail.value.personalInformation === 0) return '否';
  return EMPTY_PLACEHOLDER;
});

const itemRows = computed<DataResourceDraftItem[]>(() => {
  const raw = detail.value.itemList ?? detail.value.itemListStr;
  if (Array.isArray(raw)) return raw as DataResourceDraftItem[];
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
});

const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

const loadDetail = async () => {
  pageLoading.value = true;
  try {
    const res: any = await getSellerDataResourceDraft(props.draftId);
    detail.value = (res?.data ?? res ?? {}) as DataResourceDraftDetailVo;
  } finally {
    pageLoading.value = false;
  }
};

const handleBack = () => emit('back');

onMounted(() => {
  loadIndustryOptions();
});

watch(
  () => props.draftId,
  () => {
    detail.value = {};
    loadDetail();
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.data-table {
  width: 100%;
  color: #334155;
  font-size: 13px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: #111827;
    font-weight: 600;
    background: #f0f0f0;
  }
}
</style>
