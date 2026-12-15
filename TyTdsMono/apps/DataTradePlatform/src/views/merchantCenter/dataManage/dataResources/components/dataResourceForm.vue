<!--
  标题：         dataResourceForm.vue
  功能：         数据资源新增登记 / 登记更新（同一表单，resourceId 有值为编辑）
  说明：         支持草稿回填、暂存、提交登记、变更更新详情回填已联调
  当前版本：     1.3
  创建人：       yaolei
  创建信息：     Created on 2026-12-02
-->
<template>
  <div class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="handleBack" />

      <div class="detail-card">
        <div class="section-title">资源描述</div>
        <div class="detail-section form-section">
          <el-form ref="formRef" :model="formData" :rules="rules" label-position="top" class="resource-form form-grid-3 no-form-label-tooltip">
            <el-form-item label="资源名称" prop="resourceName" required>
              <el-input v-model="formData.resourceName" placeholder="请输入资源名称" maxlength="15" show-word-limit />
            </el-form-item>
            <el-form-item label="资源英文名称" prop="resourceEnglishName">
              <el-input v-model="formData.resourceEnglishName" placeholder="请输入资源英文名称" maxlength="15" show-word-limit />
            </el-form-item>
            <el-form-item label="资源格式" prop="resourceFormat" required>
              <el-input v-model="formData.resourceFormat" placeholder="请输入资源格式" maxlength="24" show-word-limit />
            </el-form-item>
            <el-form-item label="行业分类" prop="industry" required>
              <el-select v-model="formData.industry" placeholder="请选择行业分类" filterable>
                <el-option v-for="item in industryOptions" :key="item.value" :label="item.label" :value="String(item.value)" />
              </el-select>
            </el-form-item>
            <el-form-item label="资源摘要" prop="resourceAbstract" required>
              <el-input v-model="formData.resourceAbstract" placeholder="请输入资源摘要" />
            </el-form-item>
            <el-form-item label="资源来源" prop="resourceSource" required>
              <el-select v-model="formData.resourceSource" placeholder="请选择资源来源" filterable>
                <el-option v-for="item in resource_source" :key="item.value" :label="item.label" :value="String(item.value)" />
              </el-select>
            </el-form-item>
            <el-form-item class="scale-form-item" prop="scaleType">
              <template #label>
                <span class="label-with-tip">
                  数据资源规模
                  <el-tooltip content="选择规模类型后填写数值或单位" placement="top">
                    <el-icon class="help-icon"><QuestionFilled /></el-icon>
                  </el-tooltip>
                </span>
              </template>
              <div class="scale-row">
                <el-select v-model="formData.scaleType" placeholder="请选择" clearable class="scale-type" @change="handleScaleTypeChange">
                  <el-option v-for="item in resource_scale_type" :key="item.value" :label="item.label" :value="String(item.value)" />
                </el-select>
                <el-input v-model="formData.scaleValue" class="scale-value" placeholder="请输入" @blur="handleScaleFieldChange">
                  <template v-if="scaleMode === 'count'" #suffix>条</template>
                </el-input>
                <el-select
                  v-if="scaleMode === 'storage'"
                  v-model="formData.scaleUnit"
                  placeholder="单位"
                  class="scale-unit"
                  @change="handleScaleFieldChange"
                >
                  <el-option v-for="item in storageUnitOptions" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </div>
            </el-form-item>

            <el-form-item label="数据类型" prop="dataTypeCategory" class="data-type-form-item">
              <div class="data-type-row">
                <el-select
                  v-model="formData.dataTypeCategory"
                  placeholder="请选择"
                  clearable
                  class="data-type-category"
                  @change="handleCategoryChange"
                >
                  <el-option v-for="item in dataTypeCategoryOptions" :key="item.value" :label="item.label" :value="String(item.value)" />
                </el-select>
                <el-select
                  v-model="formData.dataTypeSub"
                  placeholder="请选择"
                  clearable
                  class="data-type-sub"
                  :disabled="!formData.dataTypeCategory"
                  @change="handleDataTypeSubChange"
                >
                  <el-option v-for="item in dataTypeSubOptions" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </div>
            </el-form-item>

            <el-form-item label="数据资源质量" prop="resourceQuality">
              <el-select v-model="formData.resourceQuality" placeholder="请选择数据质量" clearable filterable>
                <el-option v-for="item in resource_quality" :key="item.value" :label="item.label" :value="String(item.value)" />
              </el-select>
            </el-form-item>

            <el-form-item label="数据安全分级分类" prop="dataSecurityLevel">
              <el-select v-model="formData.dataSecurityLevel" placeholder="请选择安全分级分类" clearable filterable>
                <el-option v-for="item in data_security_level" :key="item.value" :label="item.label" :value="String(item.value)" />
              </el-select>
            </el-form-item>
            <el-form-item label="是否涉及个人信息" prop="personalInformation" required>
              <el-radio-group v-model="formData.personalInformation">
                <el-radio :label="1">是</el-radio>
                <el-radio :label="0">否</el-radio>
              </el-radio-group>
            </el-form-item>
            <!-- 变更说明：登记更新必填，其他场景不展示 -->
            <el-form-item v-if="isRegisterUpdate" label="变更说明" prop="operationDesc" required>
              <el-input v-model="formData.operationDesc" placeholder="请输入变更说明" />
            </el-form-item>
          </el-form>
        </div>

        <template v-if="showInfoItemsSection">
          <div class="section-title">信息项</div>
          <div class="detail-section info-items-section">
            <div class="info-items-toolbar">
              <el-button type="primary" @click="handleQuickImport">快捷导入</el-button>
              <el-tooltip content="复制粘贴：英文逗号分隔字段名，类型为 STRING；文件导入：上传 .json" placement="top">
                <el-icon class="help-icon"><QuestionFilled /></el-icon>
              </el-tooltip>
            </div>
            <el-table :data="formData.infoItems" border stripe class="data-table">
              <el-table-column label="字段名称" min-width="200">
                <template #default="{ row }">
                  <el-input v-model="row.fieldName" placeholder="请输入字段名称" maxlength="15" show-word-limit />
                </template>
              </el-table-column>
              <el-table-column label="类型" min-width="160">
                <template #default="{ row }">
                  <el-select v-model="row.fieldType" placeholder="请选择类型" filterable>
                    <el-option v-for="item in fieldTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column label="描述" min-width="220">
                <template #default="{ row }">
                  <el-input v-model="row.description" placeholder="请输入描述" maxlength="200" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="88" align="center">
                <template #default="{ $index }">
                  <el-button type="danger" link @click="handleRemoveInfoItem($index)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
            <el-button class="add-row-btn" @click="handleAddInfoItem">继续添加</el-button>
          </div>
        </template>
      </div>
    </div>

    <div class="detail-page-footer">
      <!-- 登记更新（正式资源编辑）无暂存，仅登记 -->
      <el-button v-if="!isRegisterUpdate" type="primary" plain :loading="draftLoading" @click="handleDraft">暂存</el-button>
      <el-button type="primary" :loading="submitLoading" @click="handleSubmit">{{ submitButtonText }}</el-button>
    </div>

    <DataResourceInfoItemsQuickImportDialog ref="quickImportRef" @confirm="handleQuickImportConfirm" />
  </div>
</template>

<script setup lang="ts" name="DataResourceForm">
import { computed, getCurrentInstance, nextTick, onMounted, reactive, ref, toRefs, watch, type ComponentInternalInstance } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { QuestionFilled } from '@element-plus/icons-vue';
import { BackBar } from '@trustspace/components';
import { getDictLabel } from '@/utils/dict';
import { listIndustryCategory } from '@/api/industryCategory';
import {
  getSellerDataResourceDraft,
  saveSellerDataResourceDraft,
  submitSellerDataResource,
  updateSellerDataResource
} from '@/api/dataManagement/dataResources';
import type { DataResourceDraftBo, DataResourceDraftItem } from '@/api/dataManagement/dataResources/types';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';
import DataResourceInfoItemsQuickImportDialog from './dataResourceInfoItemsQuickImportDialog.vue';
import type { InfoItemImportRow } from './dataResourceInfoItemsQuickImportDialog.vue';

interface DictOption {
  label: string;
  value: string | number;
}

interface InfoItemRow {
  fieldName: string;
  fieldType: string;
  description: string;
}

interface FormModel {
  resourceName: string;
  resourceEnglishName: string;
  resourceFormat: string;
  industry: string;
  resourceAbstract: string;
  resourceSource: string;
  scaleType: string;
  scaleValue: string;
  scaleUnit: string;
  dataTypeCategory: string;
  dataTypeSub: string;
  resourceQuality: string;
  dataSecurityLevel: string;
  personalInformation: number;
  infoItems: InfoItemRow[];
  /** 变更说明：登记更新必填 */
  operationDesc: string;
}

const STRUCTURED_LABEL = '结构化数据';
const UNSTRUCTURED_LABEL = '非结构化数据';

const props = defineProps<{
  /** 正式资源 id，登记更新时传入 */
  resourceId?: number;
  /** 草稿 id，更新草稿暂存时传入 */
  draftId?: number;
}>();

const emit = defineEmits<{
  back: [];
  success: [];
}>();

const isEdit = computed(() => props.resourceId != null || props.draftId != null);
/** 是否登记更新（正式资源编辑）：底部无暂存，仅「登记更新」 */
const isRegisterUpdate = computed(() => props.resourceId != null);
/** 底部主按钮文案：登记更新场景为「登记更新」，其余（新增/草稿编辑）为「登记」 */
const submitButtonText = computed(() => (isRegisterUpdate.value ? '登记更新' : '登记'));

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { structured_data_type, resource_source, resource_scale_type, resource_quality, data_security_level } = toRefs<any>(
  proxy?.useDict('structured_data_type', 'resource_source', 'resource_scale_type', 'resource_quality', 'data_security_level')
);

const formRef = ref<FormInstance>();
const draftLoading = ref(false);
const submitLoading = ref(false);
const currentDraftId = ref<number | undefined>();
const industryOptions = ref<IndustryCategoryOption[]>([]);
const storageUnitOptions = [
  { label: 'MB', value: 'MB' },
  { label: 'GB', value: 'GB' },
  { label: 'TB', value: 'TB' }
];

const fieldTypeOptions = [
  { label: 'STRING', value: 'STRING' },
  { label: 'INTEGER', value: 'INTEGER' },
  { label: 'NUMBER', value: 'NUMBER' },
  { label: 'BOOLEAN', value: 'BOOLEAN' },
  { label: 'DATE', value: 'DATE' }
];

const createInfoItem = (): InfoItemRow => ({ fieldName: '', fieldType: 'STRING', description: '' });

const initForm = (): FormModel => ({
  resourceName: '',
  resourceEnglishName: '',
  resourceFormat: '',
  industry: '',
  resourceAbstract: '',
  resourceSource: '',
  scaleType: '',
  scaleValue: '',
  scaleUnit: 'MB',
  dataTypeCategory: '',
  dataTypeSub: '',
  resourceQuality: '',
  dataSecurityLevel: '',
  personalInformation: 0,
  infoItems: [],
  operationDesc: ''
});

const formData = reactive<FormModel>(initForm());

const rules: FormRules = {
  resourceName: [{ required: true, message: '请输入资源名称', trigger: 'blur' }],
  resourceFormat: [{ required: true, message: '请输入资源格式', trigger: 'blur' }],
  industry: [{ required: true, message: '请选择行业分类', trigger: 'change' }],
  resourceAbstract: [{ required: true, message: '请输入资源摘要', trigger: 'blur' }],
  resourceSource: [{ required: true, message: '请选择资源来源', trigger: 'change' }],
  scaleType: [
    {
      validator: (_rule, _value, callback) => {
        if (!formData.scaleType) {
          callback();
          return;
        }
        if (!String(formData.scaleValue || '').trim()) {
          callback(new Error('请输入数据资源规模'));
          return;
        }
        if (scaleMode.value === 'storage' && !formData.scaleUnit) {
          callback(new Error('请选择规模单位'));
          return;
        }
        callback();
      },
      trigger: ['blur', 'change']
    }
  ],
  dataTypeCategory: [
    {
      required: true,
      message: '请选择数据类型',
      validator: (_rule, _value, callback) => {
        if (!formData.dataTypeCategory || !formData.dataTypeSub) {
          callback(new Error('请选择数据类型'));
          return;
        }
        callback();
      },
      trigger: 'change'
    }
  ],
  personalInformation: [{ required: true, message: '请选择是否涉及个人信息', trigger: 'change' }],
  operationDesc: [
    {
      validator: (_rule, _value, callback) => {
        // 变更说明仅登记更新必填
        if (isRegisterUpdate.value && !String(formData.operationDesc || '').trim()) {
          callback(new Error('请输入变更说明'));
          return;
        }
        callback();
      },
      trigger: 'blur'
    }
  ]
};

const sortDataTypeCategoryOptions = (list: DictOption[]) => {
  const weight = (label: string) => {
    if (label.includes('非结构化')) return 1;
    if (label.includes('结构化')) return 0;
    return 2;
  };
  return [...list].sort((a, b) => weight(String(a.label)) - weight(String(b.label)));
};

const dataTypeCategoryOptions = computed<DictOption[]>(() => {
  const fromDict = (structured_data_type.value || []).filter((item: DictOption) =>
    [STRUCTURED_LABEL, UNSTRUCTURED_LABEL].includes(String(item.label))
  );
  if (fromDict.length) return sortDataTypeCategoryOptions(fromDict);
  return [
    { label: STRUCTURED_LABEL, value: 'STRUCTURED' },
    { label: UNSTRUCTURED_LABEL, value: 'UNSTRUCTURED' }
  ];
});

const categoryLabel = computed(() => {
  if (!formData.dataTypeCategory) return '';
  return getDictLabel(formData.dataTypeCategory, structured_data_type.value) || formData.dataTypeCategory;
});

const isUnstructured = computed(() => categoryLabel.value.includes('非结构化'));
const isStructured = computed(() => categoryLabel.value.includes('结构化') && !isUnstructured.value);
const showInfoItemsSection = computed(() => isStructured.value);

const dataTypeSubOptions = computed(() => {
  if (isUnstructured.value) {
    return [
      { label: '文件', value: 'FILE' },
      { label: '图像', value: 'IMAGE' }
    ];
  }
  if (isStructured.value) return [{ label: '数据集', value: 'DATASET' }];
  return [];
});

const scaleMode = computed<'storage' | 'count' | 'plain'>(() => {
  const label = getDictLabel(formData.scaleType, resource_scale_type.value) || '';
  if (label.includes('存储')) return 'storage';
  if (label.includes('记录') || label.includes('条数')) return 'count';
  return 'plain';
});

const resolveStorageScaleTypeValue = () => {
  const list = resource_scale_type.value || [];
  const matched =
    list.find((item: DictOption) => String(item.label) === '存储空间') ||
    list.find((item: DictOption) => String(item.label).includes('存储空间')) ||
    list.find((item: DictOption) => String(item.label).includes('存储'));
  return matched ? String(matched.value) : '';
};

const applyDefaultScaleType = () => {
  if (isEdit.value || formData.scaleType) return;
  const value = resolveStorageScaleTypeValue();
  if (value) {
    formData.scaleType = value;
    formData.scaleUnit = 'MB';
  }
};

const resetForm = () => {
  Object.assign(formData, initForm());
  formRef.value?.clearValidate();
  applyDefaultScaleType();
};

const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

const handleScaleTypeChange = () => {
  if (!formData.scaleType) {
    formRef.value?.clearValidate('scaleType');
    return;
  }
  handleScaleFieldChange();
};

const handleScaleFieldChange = () => {
  if (!formData.scaleType) {
    formRef.value?.clearValidate('scaleType');
    return;
  }
  formRef.value?.validateField('scaleType');
};

const handleCategoryChange = () => {
  formData.dataTypeSub = '';
  if (!isStructured.value) {
    formData.infoItems = [];
  }
  formRef.value?.validateField('dataTypeCategory');
};

const handleDataTypeSubChange = () => {
  formRef.value?.validateField('dataTypeCategory');
};

const handleAddInfoItem = () => {
  formData.infoItems.push(createInfoItem());
};

const handleRemoveInfoItem = (index: number) => {
  formData.infoItems.splice(index, 1);
};

const quickImportRef = ref<InstanceType<typeof DataResourceInfoItemsQuickImportDialog>>();

const handleQuickImport = () => {
  quickImportRef.value?.open();
};

const handleQuickImportConfirm = (rows: InfoItemImportRow[]) => {
  formData.infoItems.push(...rows);
  ElMessage.success(`已导入 ${rows.length} 条信息项`);
};

const handleBack = () => emit('back');

const pickText = (value: string) => {
  const text = value.trim();
  return text || undefined;
};

const buildDraftPayload = (): DataResourceDraftBo => {
  const payload: DataResourceDraftBo = {
    personalInformation: formData.personalInformation
  };
  // 草稿 id：编辑草稿（props.draftId）/ 新增暂存后（currentDraftId）/ 登记更新（props.resourceId）统一用 draftId 字段回传
  const draftId = currentDraftId.value ?? props.resourceId;
  if (draftId != null) payload.draftId = draftId;
  const resourceName = pickText(formData.resourceName);
  const resourceEnglishName = pickText(formData.resourceEnglishName);
  const resourceFormat = pickText(formData.resourceFormat);
  const industry = pickText(formData.industry);
  const resourceAbstract = pickText(formData.resourceAbstract);
  const dataSource = pickText(formData.resourceSource);
  // 数据类型：dataType=结构化/非结构化分类（dataTypeCategory），dataForm=子类（dataTypeSub）
  const dataType = pickText(formData.dataTypeCategory);
  const dataForm = pickText(formData.dataTypeSub);
  const resourceScaleType = pickText(formData.scaleType);
  const resourceScaleUnit = pickText(formData.scaleUnit);
  const resourceQuality = pickText(formData.resourceQuality);
  const dataSecurityLevel = pickText(formData.dataSecurityLevel);
  const operationDesc = pickText(formData.operationDesc);
  const scaleNumber = Number(formData.scaleValue);

  if (resourceName) payload.resourceName = resourceName;
  if (resourceEnglishName) payload.resourceEnglishName = resourceEnglishName;
  if (industry) payload.industry = industry;
  if (resourceAbstract) payload.resourceAbstract = resourceAbstract;
  if (resourceFormat) payload.resourceFormat = resourceFormat;
  if (dataType) payload.dataType = dataType;
  if (dataForm) payload.dataForm = dataForm;
  if (resourceScaleType) payload.resourceScaleType = resourceScaleType;
  if (formData.scaleValue.trim() && !Number.isNaN(scaleNumber)) payload.resourceScale = scaleNumber;
  if (resourceScaleType && scaleMode.value === 'storage' && resourceScaleUnit) payload.resourceScaleUnit = resourceScaleUnit;
  if (resourceQuality) payload.resourceQuality = resourceQuality;
  if (dataSecurityLevel) payload.dataSecurityLevel = dataSecurityLevel;
  if (dataSource) payload.dataSource = dataSource;
  if (operationDesc) payload.operationDesc = operationDesc;

  // 信息项列表：结构化数据时上传（JSON 字符串，元素 {name,type,description}）
  if (showInfoItemsSection.value && formData.infoItems.length) {
    const itemList: DataResourceDraftItem[] = formData.infoItems.map((item) => ({
      name: item.fieldName.trim(),
      type: item.fieldType.trim(),
      description: item.description.trim()
    }));
    payload.itemList = JSON.stringify(itemList);
  }
  return payload;
};

const handleDraft = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return;
    draftLoading.value = true;
    try {
      const res: any = await saveSellerDataResourceDraft(buildDraftPayload());
      const savedId = res?.data;
      if (typeof savedId === 'number') {
        currentDraftId.value = savedId;
      }
      ElMessage.success('暂存成功');
      emit('success');
    } finally {
      draftLoading.value = false;
    }
  });
};

const handleSubmit = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return;
    submitLoading.value = true;
    try {
      const payload = buildDraftPayload();
      // 登记更新走 update 接口，新增/草稿编辑走 submit 接口
      if (isRegisterUpdate.value) {
        await updateSellerDataResource(payload);
      } else {
        await submitSellerDataResource(payload);
      }
      ElMessage.success(isRegisterUpdate.value ? '登记更新成功' : '登记成功');
      emit('success');
    } finally {
      submitLoading.value = false;
    }
  });
};

/**
 * 草稿详情回填：将详情接口返回映射回表单字段
 * 页面没有的字段（draftId/recordId/metaData/signValue 等）直接忽略
 */
const applyDraftDetail = async (detail: Record<string, any>) => {
  formData.resourceName = detail.resourceName ?? '';
  formData.resourceEnglishName = detail.resourceEnglishName ?? '';
  formData.resourceFormat = detail.resourceFormat ?? '';
  formData.industry = detail.industry != null ? String(detail.industry) : '';
  formData.resourceAbstract = detail.resourceAbstract ?? '';
  // 资源来源：详情返回 dataSource，表单字段为 resourceSource
  formData.resourceSource = detail.dataSource != null ? String(detail.dataSource) : '';
  formData.resourceQuality = detail.resourceQuality != null ? String(detail.resourceQuality) : '';
  formData.dataSecurityLevel = detail.dataSecurityLevel != null ? String(detail.dataSecurityLevel) : '';
  formData.personalInformation = detail.personalInformation ?? 0;
  // 数据类型：dataType→分类（结构化/非结构化），dataForm→子类（DATASET/FILE/IMAGE）
  formData.dataTypeCategory = resolveDataTypeCategory(detail.dataType, detail.dataForm);
  formData.dataTypeSub = detail.dataForm != null ? String(detail.dataForm) : '';
  formData.infoItems = parseDetailItems(detail.itemList);

  // scaleType 变化会触发 watch 清空 scaleValue，故数值/单位延后到下一 tick 回填
  formData.scaleType = detail.resourceScaleType != null ? String(detail.resourceScaleType) : '';
  await nextTick();
  formData.scaleValue = detail.resourceScale != null && detail.resourceScale !== '' ? String(detail.resourceScale) : '';
  formData.scaleUnit = detail.resourceScaleUnit != null ? String(detail.resourceScaleUnit) : '';
};

/** 解析数据类型分类：优先 dataType（结构化/非结构化字典值），为空时按 dataForm 子类反推 */
const resolveDataTypeCategory = (dataType?: string, dataForm?: string): string => {
  const type = String(dataType ?? '').trim();
  if (type) return type;
  const form = String(dataForm ?? '').trim();
  if (!form) return '';
  const list = (structured_data_type.value || []) as DictOption[];
  const findValue = (keyword: string, exclude?: string) => {
    const matched = list.find((item) => {
      const label = String(item.label);
      if (exclude && label.includes(exclude)) return false;
      return label.includes(keyword);
    });
    return matched ? String(matched.value) : '';
  };
  // 数据集→结构化；文件/图像→非结构化
  if (form === 'DATASET') return findValue('结构化', '非结构化') || 'STRUCTURED';
  if (form === 'FILE' || form === 'IMAGE') return findValue('非结构化') || 'UNSTRUCTURED';
  return '';
};

/** 解析详情信息项列表（数组或 JSON 字符串），映射为表单行结构 fieldName/fieldType/description */
const parseDetailItems = (raw: unknown): InfoItemRow[] => {
  let list: any[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed) ? parsed : [];
    } catch {
      list = [];
    }
  }
  return list.map((item) => ({
    fieldName: item?.name ?? '',
    fieldType: item?.type ?? 'STRING',
    description: item?.description ?? ''
  }));
};

/** 加载详情并回填表单：草稿编辑（draftId）/ 登记更新（resourceId）复用草稿详情接口 */
const loadDraftDetail = async (id: number) => {
  try {
    const res: any = await getSellerDataResourceDraft(id);
    const detail = (res?.data ?? res ?? {}) as Record<string, any>;
    await applyDraftDetail(detail);
  } catch {
    // 详情加载失败不阻塞编辑，保持空表单
  }
};

watch(
  () => formData.scaleType,
  () => {
    formData.scaleValue = '';
    formData.scaleUnit = scaleMode.value === 'storage' ? formData.scaleUnit || 'MB' : '';
  }
);

watch(resource_scale_type, () => applyDefaultScaleType(), { immediate: true });

watch(
  () => [props.resourceId, props.draftId],
  () => {
    resetForm();
    currentDraftId.value = props.draftId;
    // 草稿编辑（draftId）/ 登记更新（resourceId）都复用草稿详情接口回显
    const detailId = props.draftId ?? props.resourceId;
    if (detailId != null) {
      loadDraftDetail(detailId);
    }
  },
  { immediate: true }
);

onMounted(() => {
  loadIndustryOptions();
});
</script>

<style lang="scss" scoped>
.form-section {
  padding: 8px 16px 20px;
}

.resource-form.form-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px 24px;
  width: 100%;

  :deep(.el-form-item) {
    margin-bottom: 0;
  }

  :deep(.el-form-item__content) {
    width: calc(100% - 100px);
    max-width: calc(100% - 100px);
  }

  :deep(.el-input),
  :deep(.el-select) {
    width: 100%;
  }

  :deep(.el-form-item--label-top .el-form-item__label) {
    padding-bottom: 4px;
    margin-bottom: 0;
    height: auto !important;
    line-height: 22px;
    color: #606266;
    font-size: 14px;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: 34px;
    border-radius: 4px;
    background: #f7f8fa;
    box-shadow: none;
  }
}

.label-with-tip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.help-icon {
  font-size: 16px;
  color: #909399;
  cursor: pointer;
}

.scale-row {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  width: 100%;

  .scale-type {
    flex: 1 1 80px;
    min-width: 0;
  }

  .scale-value {
    flex: 1 1 0;
    min-width: 0;
  }

  .scale-unit {
    flex: 1 1 0;
    min-width: 0;
  }

  :deep(.scale-type.el-select),
  :deep(.scale-unit.el-select),
  :deep(.scale-value.el-input) {
    width: 100%;
  }
}

.data-type-row {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  width: 100%;

  .data-type-category {
    flex: 1 1 80px;
    min-width: 0;
  }

  .data-type-sub {
    flex: 1 1 0;
    min-width: 0;
  }

  :deep(.data-type-category.el-select),
  :deep(.data-type-sub.el-select) {
    width: 100%;
  }
}

.info-items-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.add-row-btn {
  width: 100%;
  margin-top: 12px;
  border-style: dashed;
}
</style>
