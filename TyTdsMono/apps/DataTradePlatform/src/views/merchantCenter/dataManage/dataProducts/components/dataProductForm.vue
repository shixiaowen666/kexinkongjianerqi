<!--
  标题：         dataProductForm.vue
  功能：         数据产品新增登记 / 登记更新
  说明：         数据产品暂存、登记、修改、变更页面
  当前版本：     1.0
  创建人：       yaolei
  创建信息：     Created on 2026-12-04
  修改记录：
  -  2026-12-10：声明信息「其他」附件支持最多上传 25 个
  -  2026-12-11：暂注释合法合规声明、数据来源声明的下载模板入口
-->
<template>
  <div class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="handleBack" />

      <div class="detail-card">
        <div class="section-title">产品登记</div>
        <div class="detail-section form-section">
          <el-form ref="formRef" :model="formData" :rules="rules" label-position="top" class="product-form no-form-label-tooltip">
            <div class="form-row">
              <el-form-item label="产品标签" prop="productLabel" required>
                <el-select v-model="formData.productLabel" placeholder="请选择产品标签" filterable clearable>
                  <el-option v-for="item in product_label" :key="item.value" :label="item.label" :value="String(item.value)" />
                </el-select>
              </el-form-item>
              <el-form-item label="产品名称" prop="productName" required>
                <el-input v-model="formData.productName" placeholder="请输入产品名称" maxlength="15" show-word-limit />
              </el-form-item>
              <el-form-item label="产品英文名称" prop="productEnglishName">
                <el-input v-model="formData.productEnglishName" placeholder="请输入产品英文名称" maxlength="15" show-word-limit />
              </el-form-item>
            </div>

            <div class="form-row">
              <el-form-item prop="productType" required>
                <template #label>
                  <span class="label-with-tip">
                    产品类型
                    <el-tooltip content="请选择与产品形态一致的数据产品类型" placement="top">
                      <el-icon class="help-icon"><QuestionFilled /></el-icon>
                    </el-tooltip>
                  </span>
                </template>
                <el-select v-model="formData.productType" placeholder="请选择产品类型" filterable clearable>
                  <el-option v-for="item in product_type" :key="item.value" :label="item.label" :value="String(item.value)" />
                </el-select>
              </el-form-item>
              <el-form-item label="覆盖时间范围" prop="timeRange">
                <el-date-picker
                  v-model="formData.timeRange"
                  type="daterange"
                  range-separator="至"
                  start-placeholder="开始日期"
                  end-placeholder="结束日期"
                  value-format="YYYY-MM-DD"
                  style="width: 100%"
                />
              </el-form-item>
              <el-form-item label="地域分类" prop="productRegion">
                <el-cascader
                  v-model="productRegionPath"
                  :options="areaTree"
                  :props="areaCascaderProps"
                  placeholder="请选择地域分类"
                  filterable
                  clearable
                  separator=" / "
                  style="width: 100%"
                  @change="handleProductRegionChange"
                  @visible-change="handleAreaCascaderVisible"
                />
              </el-form-item>
            </div>

            <div class="form-row">
              <el-form-item label="行业分类" prop="industry" required>
                <el-select v-model="formData.industry" placeholder="请选择行业分类" filterable>
                  <el-option v-for="item in industryOptions" :key="item.value" :label="item.label" :value="String(item.value)" />
                </el-select>
              </el-form-item>
              <el-form-item label="产品来源" prop="productSource">
                <el-input v-model="formData.productSource" placeholder="请输入产品来源" />
              </el-form-item>
              <el-form-item label="关联数据资源" prop="relatedData">
                <el-select
                  v-model="formData.relatedData"
                  placeholder="请选择关联数据资源"
                  filterable
                  clearable
                  multiple
                  collapse-tags
                  collapse-tags-tooltip
                >
                  <el-option v-for="item in resourceOptions" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </div>

            <div class="form-row">
              <el-form-item label="数据主体" prop="dataSubject" required>
                <el-select v-model="formData.dataSubject" placeholder="请选择数据主体" filterable clearable>
                  <el-option v-for="item in data_subject" :key="item.value" :label="item.label" :value="String(item.value)" />
                </el-select>
              </el-form-item>
              <el-form-item label="数据安全分级分类" prop="dataSecurityLevel">
                <el-select v-model="formData.dataSecurityLevel" placeholder="请选择数据安全分级分类" filterable clearable>
                  <el-option v-for="item in data_security_level" :key="item.value" :label="item.label" :value="String(item.value)" />
                </el-select>
              </el-form-item>
              <el-form-item label="数据规模" prop="dataScale" required>
                <div class="metric-row">
                  <el-input v-model="formData.dataScaleValue" placeholder="请输入" class="metric-value" @blur="touchDataScale" />
                  <el-select v-model="formData.dataSizeUnit" placeholder="单位" class="metric-unit" filterable @change="touchDataScale">
                    <el-option v-for="item in data_size_unit" :key="item.value" :label="item.label" :value="String(item.value)" />
                  </el-select>
                </div>
              </el-form-item>
            </div>

            <div class="form-row">
              <el-form-item label="更新频率" prop="updateFrequency" required>
                <div class="metric-row">
                  <el-input v-model="formData.updateFrequencyValue" placeholder="请输入" class="metric-value" @blur="touchUpdateFrequency" />
                  <el-select v-model="formData.updateFrequencyUnit" placeholder="单位" class="metric-unit" filterable @change="touchUpdateFrequency">
                    <el-option v-for="item in update_frequency_unit" :key="item.value" :label="item.label" :value="String(item.value)" />
                  </el-select>
                </div>
              </el-form-item>
              <el-form-item label="交付方式" prop="deliveryMethod" required>
                <el-select v-model="formData.deliveryMethod" placeholder="请选择交付方式" filterable clearable>
                  <el-option v-for="item in delivery_type" :key="item.value" :label="item.label" :value="String(item.value)" />
                </el-select>
              </el-form-item>
              <el-form-item label="使用限制" prop="useLimit" required>
                <el-input v-model="formData.useLimit" placeholder="请输入使用限制" />
              </el-form-item>
            </div>

            <div class="form-row">
              <el-form-item label="授权使用" prop="authorizationUse" required>
                <el-radio-group v-model="formData.authorizationUse">
                  <el-radio :label="1">是</el-radio>
                  <el-radio :label="0">否</el-radio>
                </el-radio-group>
              </el-form-item>
              <el-form-item label="是否允许二次加工" prop="allowSecondaryProcessing" required>
                <el-radio-group v-model="formData.allowSecondaryProcessing">
                  <el-radio :label="1">是</el-radio>
                  <el-radio :label="0">否</el-radio>
                </el-radio-group>
              </el-form-item>
              <el-form-item label="是否涉及个人信息" prop="hasPersonalInfo" required>
                <el-radio-group v-model="formData.hasPersonalInfo">
                  <el-radio :label="1">是</el-radio>
                  <el-radio :label="0">否</el-radio>
                </el-radio-group>
              </el-form-item>
            </div>

            <div class="form-row">
              <el-form-item label="产品图标" prop="imageIntroductionOssId" required>
                <el-upload
                  v-model:file-list="productIconFileList"
                  class="product-icon-uploader"
                  list-type="picture-card"
                  :action="uploadImgUrl"
                  :headers="uploadHeaders"
                  accept="image/jpeg,image/jpg,image/png"
                  multiple
                  :before-upload="beforeProductIconUpload"
                  :on-success="handleProductIconSuccess"
                  :on-remove="handleProductIconRemove"
                >
                  <div class="product-icon-trigger">
                    <el-icon><Plus /></el-icon>
                    <span>上传</span>
                  </div>
                </el-upload>
              </el-form-item>
              <el-form-item label="产品简介" prop="description" required>
                <el-input v-model="formData.description" placeholder="请输入产品简介" maxlength="500" show-word-limit />
                <el-upload
                  v-model:file-list="productIntroFileList"
                  class="product-icon-uploader intro-upload"
                  :class="{ 'is-full': productIntroFileList.length >= 1 }"
                  list-type="picture-card"
                  :action="uploadImgUrl"
                  :headers="uploadHeaders"
                  accept="image/jpeg,image/jpg,image/png"
                  :limit="1"
                  :before-upload="beforeProductIconUpload"
                  :on-success="handleProductIntroSuccess"
                  :on-remove="handleProductIntroRemove"
                  :on-exceed="() => ElMessage.warning('最多上传 1 张图片')"
                >
                  <div class="product-icon-trigger">
                    <el-icon><Plus /></el-icon>
                    <span>上传</span>
                  </div>
                </el-upload>
              </el-form-item>
              <!-- 变更说明：紧跟产品简介，仅登记更新展示且必填，其他场景不展示 -->
              <el-form-item v-if="isRegisterUpdate" label="变更说明" prop="operationDesc" required>
                <el-input v-model="formData.operationDesc" placeholder="请输入变更说明" />
              </el-form-item>
            </div>

            <div class="section-title declare-title">声明信息</div>
            <div class="declare-list">
              <el-form-item label="数据样例" prop="dataSampleOssId" required>
                <drag-file-upload
                  v-model="formData.dataSampleOssId"
                  :file-type="declareFileTypes"
                  :file-size="1"
                  drag-text="点击添加文件"
                  @uploaded="() => formRef?.validateField('dataSampleOssId')"
                  @removed="() => formRef?.validateField('dataSampleOssId')"
                />
              </el-form-item>
              <el-form-item prop="complianceAndLegalStatementOssId" required>
                <template #label>
                  <span class="declare-label">
                    合法合规声明
                    <!-- <el-button link type="primary" @click.stop="handleDownloadDeclareTemplate('合法合规声明')">下载模板</el-button> -->
                  </span>
                </template>
                <drag-file-upload
                  v-model="formData.complianceAndLegalStatementOssId"
                  :file-type="declareFileTypes"
                  :file-size="1"
                  drag-text="点击添加文件"
                  @uploaded="() => formRef?.validateField('complianceAndLegalStatementOssId')"
                  @removed="() => formRef?.validateField('complianceAndLegalStatementOssId')"
                />
              </el-form-item>
              <el-form-item label="安全分级分类" prop="safeLevelOssId">
                <drag-file-upload v-model="formData.safeLevelOssId" :file-type="declareFileTypes" :file-size="1" drag-text="点击添加文件" />
              </el-form-item>
              <el-form-item prop="dataSourceStatementOssId" required>
                <template #label>
                  <span class="declare-label">
                    数据来源声明
                    <!-- <el-button link type="primary" @click.stop="handleDownloadDeclareTemplate('数据来源声明')">下载模板</el-button> -->
                  </span>
                </template>
                <drag-file-upload
                  v-model="formData.dataSourceStatementOssId"
                  :file-type="declareFileTypes"
                  :file-size="1"
                  drag-text="点击添加文件"
                  @uploaded="() => formRef?.validateField('dataSourceStatementOssId')"
                  @removed="() => formRef?.validateField('dataSourceStatementOssId')"
                />
              </el-form-item>
              <el-form-item label="数据质量产品价值评估报告" prop="evaluationReportOssId">
                <drag-file-upload v-model="formData.evaluationReportOssId" :file-type="declareFileTypes" :file-size="1" drag-text="点击添加文件" />
              </el-form-item>
              <el-form-item label="合规自查手册" prop="complianceSelfCheckManualOssId">
                <drag-file-upload
                  v-model="formData.complianceSelfCheckManualOssId"
                  :file-type="declareFileTypes"
                  :file-size="1"
                  drag-text="点击添加文件"
                />
              </el-form-item>
              <el-form-item label="其他" prop="otherOssId">
                <drag-file-upload v-model="formData.otherOssId" :limit="25" :file-type="declareFileTypes" :file-size="1" drag-text="点击添加文件" />
              </el-form-item>
            </div>
          </el-form>
        </div>
      </div>
    </div>

    <div class="detail-page-footer">
      <el-button v-if="!isRegisterUpdate" type="primary" plain :loading="draftLoading" @click="handleDraft">暂存</el-button>
      <el-button type="primary" :loading="submitLoading" @click="handleSubmit">{{ submitButtonText }}</el-button>
    </div>
  </div>
</template>

<script setup lang="ts" name="DataProductForm">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs, watch, type ComponentInternalInstance } from 'vue';
import { ElMessage, type CascaderValue, type FormInstance, type FormRules, type UploadProps, type UploadUserFile } from 'element-plus';
import { Plus, QuestionFilled } from '@element-plus/icons-vue';
import { BackBar } from '@trustspace/components';
import request, { globalHeaders } from '@/utils/request';
import { listByIds } from '@/api/system/oss';
import { listIndustryCategory } from '@/api/industryCategory';
// import { getBusinessTemplate } from '@/api/dataProperty/websiteManage';
import {
  getSellerDataProductDraft,
  listSellerDataProductResourceOptions,
  saveSellerDataProductDraft,
  submitSellerDataProduct,
  updateSellerDataProduct
} from '@/api/dataManagement/dataProducts';
import type { DataProductDraftBo } from '@/api/dataManagement/dataProducts/types';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';

interface AreaTreeNode {
  value: string;
  label: string;
  children?: AreaTreeNode[];
}

interface FormModel {
  productLabel: string;
  productName: string;
  productEnglishName: string;
  productType: string;
  timeRange: string[];
  productRegion: string;
  industry: string;
  description: string;
  imageIntroductionOssId: string;
  productSource: string;
  relatedData: string[];
  dataSubject: string;
  dataSecurityLevel: string;
  dataScaleValue: string;
  dataSizeUnit: string;
  updateFrequencyValue: string;
  updateFrequencyUnit: string;
  deliveryMethod: string;
  useLimit: string;
  authorizationUse: number;
  allowSecondaryProcessing: number;
  hasPersonalInfo: number;
  productImgOssId: string;
  dataSampleOssId: string;
  complianceAndLegalStatementOssId: string;
  safeLevelOssId: string;
  dataSourceStatementOssId: string;
  evaluationReportOssId: string;
  complianceSelfCheckManualOssId: string;
  otherOssId: string;
  /** 变更说明：登记更新必填 */
  operationDesc: string;
}

const props = defineProps<{
  /** 正式产品 id，登记更新时传入 */
  productId?: number;
  /** 草稿 id */
  draftId?: number;
}>();

const emit = defineEmits<{
  back: [];
  success: [];
}>();

const isRegisterUpdate = computed(() => props.productId != null);
const submitButtonText = computed(() => (isRegisterUpdate.value ? '登记更新' : '登记'));

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_label, product_type, delivery_type, data_subject, data_security_level, data_size_unit, update_frequency_unit } = toRefs<any>(
  proxy?.useDict('product_label', 'product_type', 'delivery_type', 'data_subject', 'data_security_level', 'data_size_unit', 'update_frequency_unit')
);

const formRef = ref<FormInstance>();
const draftLoading = ref(false);
const submitLoading = ref(false);
const currentDraftId = ref<number | undefined>();
const industryOptions = ref<IndustryCategoryOption[]>([]);
const resourceOptions = ref<{ label: string; value: string }[]>([]);

const uploadImgUrl = `${import.meta.env.VITE_APP_BASE_API}/resource/oss/upload`;
const uploadHeaders = ref(globalHeaders());
const productIconFileList = ref<UploadUserFile[]>([]);
const productIntroFileList = ref<UploadUserFile[]>([]);

const areaTree = ref<AreaTreeNode[]>([]);
const areaTreeLoading = ref(false);
const productRegionPath = ref<CascaderValue>();
const areaCascaderProps = {
  checkStrictly: true,
  emitPath: true,
  value: 'value',
  label: 'label',
  children: 'children'
};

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

const syncProductRegionPath = () => {
  const code = (formData.productRegion ?? '').trim();
  if (!code || !areaTree.value.length) {
    productRegionPath.value = undefined;
    return;
  }
  const path = findAreaPathByCode(code, areaTree.value);
  productRegionPath.value = path ?? code;
};

const loadAreaTree = async () => {
  if (areaTreeLoading.value || areaTree.value.length) return;
  areaTreeLoading.value = true;
  try {
    const res: any = await request({ url: '/system/system/area/tree', method: 'get' });
    areaTree.value = normalizeAreaNodes(res.data);
    syncProductRegionPath();
  } catch {
    areaTree.value = [];
  } finally {
    areaTreeLoading.value = false;
  }
};

const handleAreaCascaderVisible = (visible: boolean) => {
  if (visible) loadAreaTree();
};

const handleProductRegionChange = (value: CascaderValue | undefined) => {
  if (!value || (Array.isArray(value) && !value.length)) {
    formData.productRegion = '';
    return;
  }
  const arr = Array.isArray(value) ? value.map(String) : [String(value)];
  formData.productRegion = arr[arr.length - 1] ?? '';
};

const beforeProductIconUpload: UploadProps['beforeUpload'] = (file) => {
  const isImage = ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type);
  if (!isImage) {
    ElMessage.error('产品图标仅支持 jpg/png/jpeg');
    return false;
  }
  if (file.size / 1024 / 1024 > 20) {
    ElMessage.error('产品图标大小不能超过 20MB');
    return false;
  }
  return true;
};

/** 根据当前图标文件列表重建 imageIntroductionOssId（逗号拼接多张图标的 ossId） */
const syncProductIconOssId = () => {
  formData.imageIntroductionOssId = productIconFileList.value
    .map((item) => (item as UploadUserFile & { ossId?: string }).ossId)
    .filter((id): id is string => !!id)
    .join(',');
};

const handleProductIconSuccess: UploadProps['onSuccess'] = (res, uploadFile) => {
  const payload = res as { code?: number; msg?: string; data?: { ossId?: string | number; url?: string } };
  if (payload.code !== 200) {
    ElMessage.error(payload.msg || '产品图标上传失败');
    productIconFileList.value = productIconFileList.value.filter((item) => item.uid !== uploadFile.uid);
    return;
  }
  // 记录每张图标对应 ossId 与预览地址，便于删除单张时重建 imageIntroductionOssId
  const target = uploadFile as UploadUserFile & { ossId?: string };
  target.ossId = payload.data?.ossId != null ? String(payload.data.ossId) : '';
  if (payload.data?.url) target.url = payload.data.url;
  syncProductIconOssId();
  formRef.value?.validateField('imageIntroductionOssId');
};

const handleProductIconRemove: UploadProps['onRemove'] = (uploadFile) => {
  productIconFileList.value = productIconFileList.value.filter((item) => item.uid !== uploadFile.uid);
  syncProductIconOssId();
  formRef.value?.validateField('imageIntroductionOssId');
};

const handleProductIntroSuccess: UploadProps['onSuccess'] = (res, uploadFile) => {
  const payload = res as { code?: number; msg?: string; data?: { ossId?: string | number; url?: string } };
  if (payload.code !== 200) {
    ElMessage.error(payload.msg || '图片上传失败');
    productIntroFileList.value = productIntroFileList.value.filter((item) => item.uid !== uploadFile.uid);
    return;
  }
  const ossId = payload.data?.ossId != null ? String(payload.data.ossId) : '';
  formData.productImgOssId = ossId;
  if (payload.data?.url && productIntroFileList.value.length) {
    const target = productIntroFileList.value.find((item) => item.uid === uploadFile.uid);
    if (target) target.url = payload.data.url;
  }
};

const handleProductIntroRemove: UploadProps['onRemove'] = () => {
  formData.productImgOssId = '';
  productIntroFileList.value = [];
};

const syncPictureFileList = async (ossId: string | undefined, target: typeof productIconFileList) => {
  target.value = [];
  if (!ossId) return;
  try {
    // 支持逗号分隔多 ossId：产品图标为多图，产品简介配图仍为单图（单 id 走同一逻辑）
    const ids = ossId
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const listRes = await Promise.all(ids.map((id) => listByIds(id)));
    const rows = listRes.flatMap((res) => res.data || []);
    target.value = rows
      .filter((row) => !!row?.url)
      .map(
        (row) =>
          ({ name: String(row.ossId ?? ''), url: row.url as string, status: 'success', ossId: String(row.ossId ?? '') }) as UploadUserFile & {
            ossId: string;
          }
      );
  } catch {
    target.value = [];
  }
};

const initForm = (): FormModel => ({
  productLabel: '',
  productName: '',
  productEnglishName: '',
  productType: '',
  timeRange: [],
  productRegion: '',
  industry: '',
  description: '',
  imageIntroductionOssId: '',
  productSource: '',
  relatedData: [],
  dataSubject: '',
  dataSecurityLevel: '',
  dataScaleValue: '',
  dataSizeUnit: '',
  updateFrequencyValue: '',
  updateFrequencyUnit: '',
  deliveryMethod: '',
  useLimit: '',
  authorizationUse: 0,
  allowSecondaryProcessing: 0,
  hasPersonalInfo: 0,
  productImgOssId: '',
  dataSampleOssId: '',
  complianceAndLegalStatementOssId: '',
  safeLevelOssId: '',
  dataSourceStatementOssId: '',
  evaluationReportOssId: '',
  complianceSelfCheckManualOssId: '',
  otherOssId: '',
  operationDesc: ''
});

const declareFileTypes = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'rar', '7z'];

const formData = reactive<FormModel>(initForm());

const touchDataScale = () => formRef.value?.validateField('dataScale');
const touchUpdateFrequency = () => formRef.value?.validateField('updateFrequency');

const rules: FormRules = {
  productLabel: [{ required: true, message: '请选择产品标签', trigger: 'change' }],
  productName: [{ required: true, message: '请输入产品名称', trigger: 'blur' }],
  productType: [{ required: true, message: '请选择产品类型', trigger: 'change' }],
  industry: [{ required: true, message: '请选择行业分类', trigger: 'change' }],
  description: [{ required: true, message: '请输入产品简介', trigger: 'blur' }],
  dataSubject: [{ required: true, message: '请选择数据主体', trigger: 'change' }],
  // 数据规模 / 更新频率为「数值 + 单位」组合控件：规则内显式声明 required，
  // 否则 el-form-item 的 required 属性会追加内置必填规则去读不存在的 model.dataScale / model.updateFrequency，导致填值后仍报 required
  dataScale: [
    {
      required: true,
      validator: (_rule, _value, callback) => {
        if (!String(formData.dataScaleValue || '').trim()) {
          callback(new Error('请输入数据规模'));
          return;
        }
        if (!formData.dataSizeUnit) {
          callback(new Error('请选择数据规模单位'));
          return;
        }
        callback();
      },
      trigger: ['blur', 'change']
    }
  ],
  updateFrequency: [
    {
      required: true,
      validator: (_rule, _value, callback) => {
        if (!String(formData.updateFrequencyValue || '').trim()) {
          callback(new Error('请输入更新频率'));
          return;
        }
        if (!formData.updateFrequencyUnit) {
          callback(new Error('请选择更新频率单位'));
          return;
        }
        callback();
      },
      trigger: ['blur', 'change']
    }
  ],
  deliveryMethod: [{ required: true, message: '请选择交付方式', trigger: 'change' }],
  useLimit: [{ required: true, message: '请输入使用限制', trigger: 'blur' }],
  authorizationUse: [{ required: true, message: '请选择是否授权使用', trigger: 'change' }],
  allowSecondaryProcessing: [{ required: true, message: '请选择是否允许二次加工', trigger: 'change' }],
  hasPersonalInfo: [{ required: true, message: '请选择是否涉及个人信息', trigger: 'change' }],
  imageIntroductionOssId: [{ required: true, message: '请上传产品图标', trigger: 'change' }],
  dataSampleOssId: [{ required: true, message: '请上传数据样例', trigger: 'change' }],
  complianceAndLegalStatementOssId: [{ required: true, message: '请上传合法合规声明', trigger: 'change' }],
  dataSourceStatementOssId: [{ required: true, message: '请上传数据来源声明', trigger: 'change' }],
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

const pickText = (value: string) => {
  const text = value.trim();
  return text || undefined;
};

const buildDraftPayload = (): DataProductDraftBo => {
  const payload: DataProductDraftBo = {
    authorize: formData.authorizationUse,
    secondaryProcessing: formData.allowSecondaryProcessing,
    personalInformation: formData.hasPersonalInfo
  };

  const draftId = currentDraftId.value ?? props.productId ?? props.draftId;
  if (draftId != null) payload.draftId = draftId;

  const assign = (key: keyof DataProductDraftBo, val: unknown) => {
    if (val !== undefined && val !== null && val !== '') {
      (payload as Record<string, unknown>)[key] = val;
    }
  };

  assign('productLabel', pickText(formData.productLabel));
  assign('productName', pickText(formData.productName));
  assign('productEnglishName', pickText(formData.productEnglishName));
  assign('productType', pickText(formData.productType));
  assign('industry', pickText(formData.industry));
  assign('description', pickText(formData.description));
  // 产品图片介绍附件：表单「产品简介」配图字段 productImgOssId 映射文档 imageIntroduction
  assign('imageIntroduction', pickText(formData.productImgOssId));
  assign('productSource', pickText(formData.productSource));
  assign('dataSubject', pickText(formData.dataSubject));
  assign('dataSecurityLevel', pickText(formData.dataSecurityLevel));
  assign('dataSizeUnit', pickText(formData.dataSizeUnit));
  assign('updateFrequencyUnit', pickText(formData.updateFrequencyUnit));
  assign('deliveryMethod', pickText(formData.deliveryMethod));
  assign('limitations', pickText(formData.useLimit));
  assign('dataSample', pickText(formData.dataSampleOssId));
  assign('complianceAndLegalStatement', pickText(formData.complianceAndLegalStatementOssId));
  assign('safeLevel', pickText(formData.safeLevelOssId));
  assign('dataSourceStatement', pickText(formData.dataSourceStatementOssId));
  assign('evaluationReport', pickText(formData.evaluationReportOssId));
  assign('complianceSelfCheckManual', pickText(formData.complianceSelfCheckManualOssId));
  assign('otherAttachment', pickText(formData.otherOssId));
  assign('productRegion', pickText(formData.productRegion));
  // 变更说明：登记更新必填，随 /update 提交
  assign('operationDesc', pickText(formData.operationDesc));

  // 覆盖时间范围：文档为单个 timeRange 字符串，前端 daterange 拆两值后用 "至" 拼接，如 2023-09-08至2024-09-09
  if (formData.timeRange?.length === 2) {
    payload.timeRange = `${formData.timeRange[0]}至${formData.timeRange[1]}`;
  }

  if (formData.relatedData.length) {
    payload.resourceId = [...formData.relatedData];
  }

  // 产品图标：表单「产品图标」上传字段 imageIntroductionOssId 映射文档 productImg（List<String>）
  if (formData.imageIntroductionOssId) {
    payload.productImg = formData.imageIntroductionOssId
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const scaleNum = Number(formData.dataScaleValue);
  if (String(formData.dataScaleValue).trim() && !Number.isNaN(scaleNum)) {
    payload.dataSize = scaleNum;
  }

  const freqNum = Number(formData.updateFrequencyValue);
  if (String(formData.updateFrequencyValue).trim() && !Number.isNaN(freqNum)) {
    payload.updateFrequency = freqNum;
  }

  return payload;
};

const handleBack = () => emit('back');

/** 声明模板：按文件名匹配已启用的业务模板后下载（入口暂注释，方法保留便于恢复） */
// const handleDownloadDeclareTemplate = async (keyword: string) => {
//   try {
//     const res: any = await getBusinessTemplate({ status: 1 });
//     const raw = Array.isArray(res) ? res : res?.data || res?.rows || [];
//     const list = Array.isArray(raw) ? raw : [];
//     const row = list.find((item: { fileName?: string; ossIdFileName?: string; name?: string }) => {
//       const name = `${item.fileName || ''}${item.ossIdFileName || ''}${item.name || ''}`;
//       return name.includes(keyword);
//     });
//     if (!row) {
//       ElMessage.warning(`暂无启用的${keyword}模板`);
//       return;
//     }
//     const suffix = (row.ossIdFileName || row.fileName || '').match(/\.[^.]+$/)?.[0] || '.docx';
//     const downloadName = `${keyword}（模板）${suffix}`;
//     if (row.ossId != null && row.ossId !== '') {
//       await (proxy as any)?.$download?.oss?.(row.ossId, downloadName);
//       return;
//     }
//     if (row.ossIdFileUrl) {
//       await (proxy as any)?.$download?.url?.(row.ossIdFileUrl, downloadName);
//       return;
//     }
//     ElMessage.warning('模板文件地址无效，请联系管理员');
//   } catch {
//     ElMessage.error('模板下载失败');
//   }
// };

const handleDraft = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return;
    draftLoading.value = true;
    try {
      const res: any = await saveSellerDataProductDraft(buildDraftPayload());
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
      if (isRegisterUpdate.value) {
        await updateSellerDataProduct(payload);
      } else {
        await submitSellerDataProduct(payload);
      }
      ElMessage.success(isRegisterUpdate.value ? '登记更新成功' : '登记成功');
      emit('success');
    } finally {
      submitLoading.value = false;
    }
  });
};

const parseRelatedData = (raw: unknown): string[] => {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (item != null && typeof item === 'object') {
          const row = item as { resourceId?: string | number };
          return row.resourceId != null ? String(row.resourceId) : '';
        }
        return item != null ? String(item) : '';
      })
      .filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

/** 声明信息附件回显：详情接口按「入参字段名 + List」返回附件列表，取列表项的 ossId；兼容只返回单个对象的情况 */
const getDeclareOssIds = (detail: Record<string, any>, key: string): string[] => {
  const raw = detail[`${key}List`];
  const rows: Array<{ ossId?: string | number }> = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return rows
    .map((row) => row?.ossId)
    .filter((ossId): ossId is string | number => ossId != null && ossId !== '')
    .map(String);
};

const applyDraftDetail = async (detail: Record<string, any>) => {
  formData.productLabel = detail.productLabel != null ? String(detail.productLabel) : '';
  formData.productName = detail.productName ?? '';
  formData.productEnglishName = detail.productEnglishName ?? '';
  formData.productType = detail.productType != null ? String(detail.productType) : '';
  formData.industry = detail.industry != null ? String(detail.industry) : '';
  formData.description = detail.description ?? '';
  // 产品图标：文档 productImg（List<String>）→ 表单 imageIntroductionOssId，兼容数组或逗号分隔字符串
  const rawProductImg = detail.productImg ?? detail.productImgList;
  const productImgIds = Array.isArray(rawProductImg)
    ? rawProductImg
        .map((item) => (item != null && typeof item === 'object' ? (item as { ossId?: string }).ossId : item))
        .filter(Boolean)
        .join(',')
    : rawProductImg;
  formData.imageIntroductionOssId = productImgIds ? String(productImgIds) : '';
  await syncPictureFileList(formData.imageIntroductionOssId, productIconFileList);
  formData.productSource = detail.productSource ?? '';
  formData.relatedData = parseRelatedData(detail.resourceId);
  formData.dataSubject = detail.dataSubject != null ? String(detail.dataSubject) : '';
  formData.dataSecurityLevel = detail.dataSecurityLevel != null ? String(detail.dataSecurityLevel) : '';
  formData.dataSizeUnit = detail.dataSizeUnit != null ? String(detail.dataSizeUnit) : '';
  formData.updateFrequencyUnit = detail.updateFrequencyUnit != null ? String(detail.updateFrequencyUnit) : '';
  formData.deliveryMethod = detail.deliveryMethod != null ? String(detail.deliveryMethod) : '';
  formData.useLimit = detail.limitations ?? '';
  formData.productRegion = detail.productRegion != null ? String(detail.productRegion) : '';
  formData.authorizationUse = Number(detail.authorize ?? 0);
  formData.allowSecondaryProcessing = Number(detail.secondaryProcessing ?? 0);
  formData.hasPersonalInfo = Number(detail.personalInformation ?? 0);

  // 覆盖时间范围：详情返回 timeRange 字符串，回填时按 "至" 拆分；兼容历史 " ~ " 分隔符及旧字段 timeRangeStart/timeRangeEnd
  const rawTimeRange = detail.timeRange != null ? String(detail.timeRange) : '';
  let timeRangeParts = rawTimeRange.split('至').filter(Boolean);
  if (timeRangeParts.length !== 2) {
    timeRangeParts = rawTimeRange.split(' ~ ').filter(Boolean);
  }
  if (timeRangeParts.length === 2) {
    formData.timeRange = [timeRangeParts[0], timeRangeParts[1]];
  } else if (detail.timeRangeStart && detail.timeRangeEnd) {
    formData.timeRange = [detail.timeRangeStart, detail.timeRangeEnd];
  } else {
    formData.timeRange = [];
  }

  formData.dataScaleValue = detail.dataSize != null && detail.dataSize !== '' ? String(detail.dataSize) : '';
  formData.updateFrequencyValue = detail.updateFrequency != null && detail.updateFrequency !== '' ? String(detail.updateFrequency) : '';

  // 产品图片介绍附件：文档 imageIntroduction → 表单 productImgOssId（产品简介配图）
  formData.productImgOssId = detail.imageIntroduction != null ? String(detail.imageIntroduction) : '';
  // 声明信息附件：详情接口按「入参字段名 + List」回显（如 otherAttachment → otherAttachmentList），取列表项的 ossId
  formData.dataSampleOssId = getDeclareOssIds(detail, 'dataSample')[0] || '';
  formData.complianceAndLegalStatementOssId = getDeclareOssIds(detail, 'complianceAndLegalStatement')[0] || '';
  formData.safeLevelOssId = getDeclareOssIds(detail, 'safeLevel')[0] || '';
  formData.dataSourceStatementOssId = getDeclareOssIds(detail, 'dataSourceStatement')[0] || '';
  formData.evaluationReportOssId = getDeclareOssIds(detail, 'evaluationReport')[0] || '';
  formData.complianceSelfCheckManualOssId = getDeclareOssIds(detail, 'complianceSelfCheckManual')[0] || '';
  // 「其他」支持多传，遍历整个列表后用逗号拼接
  formData.otherOssId = getDeclareOssIds(detail, 'otherAttachment').join(',');
  await syncPictureFileList(formData.productImgOssId, productIntroFileList);
  syncProductRegionPath();
};

const loadDraftIntoForm = async (id: number) => {
  const res: any = await getSellerDataProductDraft(id);
  await applyDraftDetail(res.data || {});
};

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
      .map((row) => ({
        label: String(row.resourceName),
        value: String(row.resourceId)
      }));
  } catch {
    resourceOptions.value = [];
  }
};

watch(
  () => [props.productId, props.draftId] as const,
  async ([productId, draftId]) => {
    Object.assign(formData, initForm());
    productIconFileList.value = [];
    productIntroFileList.value = [];
    productRegionPath.value = undefined;
    formRef.value?.clearValidate();
    currentDraftId.value = undefined;
    const targetId = draftId ?? productId;
    if (targetId != null) {
      await loadDraftIntoForm(targetId);
      if (draftId != null) currentDraftId.value = draftId;
    }
  },
  { immediate: true }
);

onMounted(() => {
  loadIndustryOptions();
  loadResourceOptions();
  loadAreaTree();
});
</script>

<style lang="scss" scoped>
.form-section {
  padding: 8px 16px 20px;
}

.product-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;

  :deep(.el-form-item) {
    margin-bottom: 0;
  }

  :deep(.el-form-item__content) {
    width: calc(100% - 100px);
    max-width: calc(100% - 100px);
  }

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-cascader),
  :deep(.el-date-editor) {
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
  :deep(.el-select__wrapper),
  :deep(.el-cascader .el-input__wrapper) {
    min-height: 34px;
    border-radius: 4px;
    background: #f7f8fa;
    box-shadow: none;
  }
}

.form-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  column-gap: 24px;
  align-items: start;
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

.metric-row {
  display: flex;
  gap: 8px;
  width: 100%;
  max-width: 100%;

  .metric-value,
  .metric-unit {
    flex: 1 1 0;
    width: 0;
    min-width: 0;
  }

  :deep(.el-input),
  :deep(.el-select) {
    width: 100%;
    min-width: 0;
  }
}

.intro-upload {
  margin-top: 12px;
}

.declare-title {
  margin-top: 28px;
}

.declare-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 8px 16px 8px;

  :deep(.el-form-item) {
    width: min(640px, 100%);
  }

  :deep(.el-form-item__content) {
    width: 100%;
    max-width: 100%;
  }
}

.declare-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.product-icon-uploader {
  :deep(.el-upload--picture-card) {
    width: 84px;
    height: 84px;
    margin: 0;
    border: 1px dashed #dcdfe6;
    border-radius: 4px;
    background: #f7f8fa;
  }

  :deep(.el-upload-list--picture-card .el-upload-list__item) {
    width: 84px;
    height: 84px;
    margin: 0;
    border-radius: 4px;
  }

  &.is-full :deep(.el-upload--picture-card) {
    display: none;
  }
}

.product-icon-trigger {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  height: 100%;
  color: #909399;
  font-size: 12px;
  line-height: 1;

  .el-icon {
    font-size: 18px;
  }
}
</style>
