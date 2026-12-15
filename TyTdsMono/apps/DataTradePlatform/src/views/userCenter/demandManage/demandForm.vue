<!--
  标题：         CreateDemand.vue
  功能：         新建和编辑需求信息页面（页面表单，非弹窗）
  说明：         通过路由参数 id 区分新建/编辑，双卡片布局，统一文件上传组件、表单强校验
  当前版本：     1.0
  创建信息：     Created by jiwei on 2026-06-11
  修改记录：
  修改人：        纪计伟
    - 2026-06-18：移除el-dialog改为独立页面，对齐业务节点页面代码规范、布局样式、新增编辑回填、提交loading、手机号/邮箱校验、封装上传组件
  修改人：        anran
    - 2026-07-24：补充接口调用说明相关注释
  - 2026-09-14：补充材料上传改用公共 DragFileUpload 组件，统一拖拽上传交互与文件预览
-->
<template>
  <div class="detail-page-layout demand-form-page">
    <div class="detail-page-body">
      <!-- 返回顶部栏 -->
      <div class="back-bar" @click="$router.back()">
        <img src="@/assets/images/back.png" alt="" />
        <span>返回</span>
      </div>
      <el-form ref="formRef" :model="formData" :rules="rules" label-width="150px" label-position="right" class="demand-form">
        <div class="form-card">
          <div class="card-title">需求信息</div>
          <div class="form-fields">
            <el-form-item label="需求标题" prop="demandTitle">
              <el-input v-model="formData.demandTitle" placeholder="请输入需求标题" maxlength="100" />
            </el-form-item>
            <el-form-item label="需求类型" prop="demandType">
              <el-select v-model="formData.demandType" placeholder="请选择需求类型">
                <el-option v-for="item in trade_demand_type" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="产品类型" prop="productType">
              <el-select v-model="formData.productType" placeholder="请选择产品类型">
                <el-option v-for="item in product_type" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="行业分类" prop="industryCatId">
              <el-select v-model="formData.industryCatId" placeholder="请选择行业分类">
                <el-option v-for="item in industryOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="需求优先级" prop="demandPriority">
              <el-radio-group v-model="formData.demandPriority">
                <el-radio v-for="item in demand_priority" :key="item.value" :label="String(item.value)">{{ item.label }}</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item prop="demandBudgetMin" class="optional-field-item optional-field-item--required">
              <template #label> 需求预算 </template>
              <div class="optional-field-content">
                <div class="optional-field-options">
                  <el-checkbox v-model="formData.isNegotiable" @change="handleNegotiableChange">一事一议（面议）</el-checkbox>
                  <el-checkbox v-model="formData.isCustomBudget" @change="handleCustomBudgetChange">自定义</el-checkbox>
                </div>
                <div v-if="formData.isCustomBudget" class="budget-row">
                  <el-input v-model="formData.demandBudgetMin" placeholder="价格下限" :formatter="formatBudgetInput" :parser="parseBudgetInput" />
                  <span class="budget-separator">至</span>
                  <el-input v-model="formData.demandBudgetMax" placeholder="价格上限" :formatter="formatBudgetInput" :parser="parseBudgetInput" />
                </div>
              </div>
            </el-form-item>
            <el-form-item label="需求概述" prop="demandOverview">
              <el-input v-model="formData.demandOverview" type="textarea" :rows="3" maxlength="300" placeholder="请输入需求概述" />
            </el-form-item>
            <el-form-item label="需求背景" prop="demandBackground">
              <el-input v-model="formData.demandBackground" type="textarea" :rows="3" maxlength="300" placeholder="请输入需求背景" />
            </el-form-item>
            <el-form-item label="需求描述" prop="demandDescribe">
              <el-input v-model="formData.demandDescribe" type="textarea" :rows="3" maxlength="500" placeholder="请输入需求描述" />
            </el-form-item>
            <el-form-item label="需求截止时间" prop="demandDeadline" class="optional-field-item">
              <div class="optional-field-content">
                <div class="optional-field-options">
                  <el-checkbox v-model="formData.isLongTerm" @change="handleLongTermChange">长期有效</el-checkbox>
                  <el-checkbox v-model="formData.isCustomDeadline" @change="handleCustomDeadlineChange">自定义</el-checkbox>
                  <el-date-picker
                    v-if="formData.isCustomDeadline"
                    v-model="formData.demandDeadline"
                    type="date"
                    value-format="YYYY-MM-DD"
                    placeholder="请选择时间"
                  />
                </div>
              </div>
            </el-form-item>
            <el-form-item label="补充材料" prop="fileList" class="demand-upload-item">
              <drag-file-upload
                v-model="fileOssIds"
                :file-type="['pdf', 'doc', 'docx', 'ppt', 'pptx']"
                :file-size="10"
                :file-name="fileEchoNames"
                :file-url="fileEchoUrls"
                :action="demandFileUploadUrl"
                @uploaded="handleFileUploaded"
              />
            </el-form-item>
            <el-form-item label="是否涉及个人信息" prop="demandPersonPrivacy">
              <el-radio-group v-model="formData.demandPersonPrivacy">
                <el-radio :label="1">是</el-radio>
                <el-radio :label="0">否</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="交付方式" prop="demandPrivateWay">
              <el-radio-group v-model="formData.demandPrivateWay">
                <el-radio v-for="item in delivery_type" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="数据时间范围" prop="dataTimeRange">
              <el-date-picker
                v-model="dataTimeRange"
                type="daterange"
                range-separator="-"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
            <el-form-item label="更新周期需求" prop="demandUpdatePeriod">
              <el-select v-model="formData.demandUpdatePeriod" placeholder="请选择更新周期需求">
                <el-option v-for="item in demandUpdatePeriodOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="需求限制信息" prop="demandLimitInto">
              <el-input v-model="formData.demandLimitInto" placeholder="请输入需求限制信息" maxlength="200" />
            </el-form-item>
            <el-form-item label="其他备注" prop="demandOther">
              <el-input v-model="formData.demandOther" placeholder="请输入其他备注" maxlength="200" />
            </el-form-item>
          </div>

          <div class="card-title">需求方信息</div>
          <div class="form-fields">
            <el-form-item label="需求方名称" prop="demandRequesterName">
              <el-input v-model="formData.demandRequesterName" placeholder="请输入需求方名称" maxlength="100" />
            </el-form-item>
            <el-form-item label="需求方联系人" prop="demandContactName">
              <el-input v-model="formData.demandContactName" placeholder="请输入需求方联系人" maxlength="30" />
            </el-form-item>
            <el-form-item label="需求方电话" prop="demandContactPhone">
              <el-input v-model="formData.demandContactPhone" placeholder="请输入需求方电话" />
            </el-form-item>
            <el-form-item label="需求方邮箱" prop="demandContactEmail">
              <el-input v-model="formData.demandContactEmail" placeholder="请输入需求方邮箱" />
            </el-form-item>
            <el-form-item label="需求方地址" prop="demandContactAddress">
              <el-input v-model="formData.demandContactAddress" type="textarea" :rows="2" maxlength="200" placeholder="请输入需求方地址" />
            </el-form-item>
          </div>
        </div>
      </el-form>
    </div>

    <div class="detail-page-footer demand-form-footer">
      <el-button type="primary" plain @click="goBack">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="submitForm">{{ submitButtonText }}</el-button>
    </div>
  </div>
</template>

<script lang="ts" setup name="DemandForm">
import { computed, getCurrentInstance, nextTick, onMounted, reactive, ref, toRefs, watch, type ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { listIndustryCategory } from '@/api/industryCategory';
import { fetchDemandDetail, saveOrUpdateDemand } from '@/api/userCenter/demandManage';
import type { DemandDetail, DemandFileInfoDTO, DemandSavePayload } from '@/api/userCenter/demandManage/types';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, transformIndustryCategoryTopLevel } from '@/components/IndustryCategorySidebar/utils';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, delivery_type, trade_demand_type, demand_priority, update_period } = toRefs<any>(
  proxy?.useDict('product_type', 'delivery_type', 'trade_demand_type', 'demand_priority', 'update_period')
);

const formRef = ref<FormInstance>();
const submitLoading = ref(false);
const demandUpdatePeriodOptions = computed(() => update_period.value || []);
const industryOptions = ref<IndustryCategoryOption[]>([]);

const isCreate = computed(() => route.name === 'UserAddDemandForm');
const isEdit = computed(() => route.name === 'UserEditDemandForm');
const isResubmit = computed(() => route.query.resubmit === 'true');
const submitButtonText = computed(() => (isCreate.value ? '创建' : '提交'));

const initForm = () => ({
  demandId: undefined as number | string | undefined,
  demandTitle: '',
  demandType: '',
  productType: '',
  industryCatId: '',
  demandPriority: '',
  demandBudgetMin: '',
  demandBudgetMax: '',
  isNegotiable: false,
  isCustomBudget: true,
  demandOverview: '',
  demandBackground: '',
  demandDescribe: '',
  demandDeadline: '',
  isLongTerm: false,
  isCustomDeadline: true,
  demandPersonPrivacy: 1,
  demandPrivateWay: '',
  demandDataStart: '',
  demandDataEnd: '',
  demandUpdatePeriod: '',
  demandLimitInto: '',
  demandOther: '',
  fileList: [] as DemandFileInfoDTO[],
  demandRequesterName: '',
  demandContactName: '',
  demandContactPhone: '',
  demandContactEmail: '',
  demandContactAddress: ''
});

const formData = reactive(initForm());

// 详情接口中的可选文本字段可能返回 null，表单和提交载荷统一按空字符串处理。
const normalizeText = (value: unknown) => (value == null ? '' : String(value));
const trimText = (value: unknown) => normalizeText(value).trim();

// 日期区间和后端开始结束字段共用同一份数据。
const dataTimeRange = computed({
  get: () => (formData.demandDataStart && formData.demandDataEnd ? [formData.demandDataStart, formData.demandDataEnd] : []),
  set: (value: string[]) => {
    formData.demandDataStart = value?.[0] || '';
    formData.demandDataEnd = value?.[1] || '';
  }
});

// 补充材料走需求专用上传接口，返回 originalName / fileSuffix 等完整附件信息。
const demandFileUploadUrl = `${import.meta.env.VITE_APP_BASE_API}/data-trade/trade/demand/flow/upload`;

// 附件唯一键：优先 ossId，缺失时退回文件地址，保证只有 fileUrl 的历史附件也能回显。
const getFileKey = (file: DemandFileInfoDTO) => String(file.ossId ?? file.fileUrl ?? '');

// DragFileUpload 的 v-model 是逗号分隔的 ossId，这里与 formData.fileList 做双向转换。
const fileOssIds = computed({
  get: () => formData.fileList.map(getFileKey).filter(Boolean).join(','),
  set: (value: string) => {
    const keys = value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const currentFiles = formData.fileList;
    formData.fileList = keys.map(
      (key) => currentFiles.find((file) => getFileKey(file) === key) ?? (/^https?:\/\//i.test(key) ? { fileUrl: key } : { ossId: key })
    );
  }
});

// 回显文件名与预览地址（顺序与 ossId 一一对应）。
const fileEchoNames = computed(() => formData.fileList.map((file) => file.originalName || file.fileName || '').join(','));
const fileEchoUrls = computed(() => formData.fileList.map((file) => file.fileUrl || '').join(','));

// 上传成功：补齐原始文件名、后缀与大小后写入附件列表。
const handleFileUploaded = (data: DragFileUploadResult) => {
  const originalName = data.originalName || data.fileName || '';
  const uploadedFile: DemandFileInfoDTO = {
    ossId: String(data.ossId ?? ''),
    fileUrl: data.url || data.fileUrl || '',
    originalName,
    fileName: data.fileName || originalName,
    fileSuffix: data.fileSuffix || originalName.split('.').pop()?.toLowerCase() || '',
    fileSize: Number(data.fileSize ?? data.size ?? 0) || 0
  };
  const index = formData.fileList.findIndex((file) => getFileKey(file) === getFileKey(uploadedFile));
  if (index >= 0) {
    formData.fileList.splice(index, 1, uploadedFile);
  } else {
    formData.fileList.push(uploadedFile);
  }
};

const validatePhone = (_rule: any, value: string, callback: (err?: Error) => void) => {
  if (!value) return callback(new Error('请输入需求方联系电话'));
  const reg = /^1[3-9]\d{9}$/;
  if (!reg.test(value)) return callback(new Error('请输入正确11位手机号码'));
  callback();
};

// 邮箱校验
const validateEmail = (_rule: any, value: string, callback: (err?: Error) => void) => {
  if (!value) return callback();
  const reg = /^\w+([.-]\w+)*@\w+([.-]\w+)*\.\w{2,6}$/;
  if (!reg.test(value)) return callback(new Error('请输入正确邮箱格式'));
  callback();
};

const validateBudget = (_rule: any, _value: string, callback: (err?: Error) => void) => {
  if (!formData.isNegotiable && !formData.isCustomBudget) return callback(new Error('请选择预算方式'));
  if (formData.isNegotiable) return callback();
  const min = Number(formData.demandBudgetMin);
  const max = Number(formData.demandBudgetMax);
  if (!formData.demandBudgetMin) return callback(new Error('请填写预算下限'));
  if (!formData.demandBudgetMax) return callback(new Error('请填写预算上限'));
  if (Number.isNaN(min) || min < 0) return callback(new Error('预算下限必须为非负数字'));
  if (Number.isNaN(max) || max < 0) return callback(new Error('预算上限必须为非负数字'));
  if (min > max) return callback(new Error('预算下限不能大于预算上限'));
  callback();
};

// 预算输入格式化。
const parseBudgetInput = (value: string): string => {
  if (value === undefined || value === null) return '';
  // 去除非数字与小数点字符
  let sanitized = String(value).replace(/[^\d.]/g, '');
  // 只保留第一个小数点
  const firstDot = sanitized.indexOf('.');
  if (firstDot !== -1) {
    sanitized = sanitized.slice(0, firstDot + 1) + sanitized.slice(firstDot + 1).replace(/\./g, '');
  }
  // 最多保留两位小数
  const [intPart, decimalPart] = sanitized.split('.');
  return decimalPart !== undefined ? `${intPart}.${decimalPart.slice(0, 2)}` : intPart;
};

// 回显预算输入值。
const formatBudgetInput = (value: string | number): string => {
  if (value === undefined || value === null || value === '') return '';
  return parseBudgetInput(String(value));
};

// 截止时间校验。
const validateDeadline = (_rule: any, value: string, callback: (err?: Error) => void) => {
  if (!formData.isLongTerm && !formData.isCustomDeadline) return callback(new Error('请选择截止时间方式'));
  if (formData.isLongTerm || value) return callback();
  callback(new Error('请选择需求截止时间'));
};

const rules: FormRules = {
  demandTitle: [{ required: true, message: '请输入需求标题', trigger: 'blur' }],
  demandType: [{ required: true, message: '请选择需求类型', trigger: 'change' }],
  productType: [{ required: true, message: '请选择产品类型', trigger: 'change' }],
  industryCatId: [{ required: true, message: '请选择行业分类', trigger: 'change' }],
  demandPriority: [{ required: true, message: '请选择需求优先级', trigger: 'change' }],
  demandBudgetMin: [{ validator: validateBudget, trigger: 'blur' }],
  demandBudgetMax: [{ validator: validateBudget, trigger: 'blur' }],
  demandOverview: [{ required: true, message: '请填写需求概述', trigger: 'blur' }],
  demandBackground: [{ required: true, message: '请填写需求背景', trigger: 'blur' }],
  demandDescribe: [{ required: true, message: '请填写需求描述', trigger: 'blur' }],
  demandDeadline: [{ validator: validateDeadline, trigger: 'blur' }],
  // attachFile: [{ validator: validateAttachFile, trigger: 'change' }],
  demandPersonPrivacy: [{ required: true, message: '请选择是否涉及个人信息', trigger: 'change' }],
  demandRequesterName: [{ required: true, message: '请填写需求方名称', trigger: 'blur' }],
  demandContactName: [{ required: true, message: '请填写需求方联系人', trigger: 'blur' }],
  demandContactPhone: [{ required: true, validator: validatePhone, trigger: 'blur' }],
  demandContactEmail: [{ validator: validateEmail, trigger: 'blur' }]
};

// 日期字段统一转成 YYYY-MM-DD。
const normalizeDateValue = (value?: string) => {
  if (!value) return '';
  return value.split(' ')[0].split('T')[0];
};

// 加载行业分类选项。
const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = transformIndustryCategoryTopLevel(extractIndustryCategoryRows(res));
  } catch {
    ElMessage.error('加载行业分类失败');
  }
};

// 加载需求详情。
const getDetail = async () => {
  const demandId = route.params.id;

  if (!demandId) return;
  try {
    const res = await fetchDemandDetail(String(demandId));
    const detail = (res?.data || {}) as Partial<DemandDetail>;
    Object.assign(formData, initForm(), detail, {
      demandTitle: normalizeText(detail.demandTitle),
      demandOverview: normalizeText(detail.demandOverview),
      demandBackground: normalizeText(detail.demandBackground),
      demandDescribe: normalizeText(detail.demandDescribe),
      demandLimitInto: normalizeText(detail.demandLimitInto),
      demandOther: normalizeText(detail.demandOther),
      demandRequesterName: normalizeText(detail.demandRequesterName),
      demandContactName: normalizeText(detail.demandContactName),
      demandContactPhone: normalizeText(detail.demandContactPhone),
      demandContactEmail: normalizeText(detail.demandContactEmail),
      demandContactAddress: normalizeText(detail.demandContactAddress),
      demandPriority: detail.demandPriority != null ? String(detail.demandPriority) : '',
      demandBudgetMin: detail.demandBudgetMin != null ? String(detail.demandBudgetMin) : '',
      demandBudgetMax: detail.demandBudgetMax != null ? String(detail.demandBudgetMax) : '',
      demandDeadline: normalizeDateValue(detail.demandDeadline),
      demandDataStart: normalizeDateValue(detail.demandDataStart),
      demandDataEnd: normalizeDateValue(detail.demandDataEnd),
      fileList: detail.fileList || []
    });
    formData.isNegotiable = detail.demandBudgetMin == null && detail.demandBudgetMax == null;
    formData.isCustomBudget = !formData.isNegotiable;
    formData.isLongTerm = !detail.demandDeadline;
    formData.isCustomDeadline = Boolean(detail.demandDeadline);
  } catch {
    ElMessage.error('加载需求详情失败');
  }
};

// 返回上一页。
const goBack = () => {
  router.back();
};

const handleNegotiableChange = (checked: boolean) => {
  if (checked) {
    formData.isCustomBudget = false;
    formData.demandBudgetMin = '';
    formData.demandBudgetMax = '';
  } else {
    formData.isCustomBudget = true;
  }
  // 切换预算方式时清除校验，避免因 change 触发导致遗留的红字提示
  nextTick(() => formRef.value?.clearValidate(['demandBudgetMin', 'demandBudgetMax']));
};

const handleCustomBudgetChange = (checked: boolean) => {
  if (checked) {
    formData.isNegotiable = false;
  } else {
    formData.isNegotiable = true;
    formData.demandBudgetMin = '';
    formData.demandBudgetMax = '';
  }
  // 切换预算方式时清除校验，避免因 change 触发导致遗留的红字提示
  nextTick(() => formRef.value?.clearValidate(['demandBudgetMin', 'demandBudgetMax']));
};

const handleLongTermChange = (checked: boolean) => {
  if (checked) {
    formData.isCustomDeadline = false;
    formData.demandDeadline = '';
  } else {
    formData.isCustomDeadline = true;
  }
  // 切换截止时间方式时清除校验，避免选择项切换时闪出红字提示
  nextTick(() => formRef.value?.clearValidate('demandDeadline'));
};

const handleCustomDeadlineChange = (checked: boolean) => {
  if (checked) {
    formData.isLongTerm = false;
  } else {
    formData.isLongTerm = true;
    formData.demandDeadline = '';
  }
  // 切换截止时间方式时清除校验，避免选择项切换时闪出红字提示
  nextTick(() => formRef.value?.clearValidate('demandDeadline'));
};

// 补齐日期时间。
const ensureDateTime = (value?: string, fallback = '00:00:00') => {
  if (!value) return '';
  return value.includes(' ') ? value : `${value} ${fallback}`;
};

// 提交需求表单。
const submitForm = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return;
    submitLoading.value = true;
    try {
      await saveOrUpdateDemand({
        demandId: formData.demandId,
        industryCatId: formData.industryCatId,
        demandTitle: trimText(formData.demandTitle),
        demandType: formData.demandType,
        productType: formData.productType,
        demandPriority: Number(formData.demandPriority),
        demandBudgetMin: formData.isNegotiable ? '' : Number(formData.demandBudgetMin),
        demandBudgetMax: formData.isNegotiable ? '' : Number(formData.demandBudgetMax),
        demandOverview: trimText(formData.demandOverview),
        demandBackground: trimText(formData.demandBackground),
        demandDescribe: trimText(formData.demandDescribe),
        demandDeadline: formData.isLongTerm ? '' : ensureDateTime(formData.demandDeadline),
        demandPersonPrivacy: formData.demandPersonPrivacy,
        demandPrivateWay: formData.demandPrivateWay,
        demandDataStart: ensureDateTime(formData.demandDataStart),
        demandDataEnd: ensureDateTime(formData.demandDataEnd),
        demandUpdatePeriod: formData.demandUpdatePeriod,
        demandLimitInto: trimText(formData.demandLimitInto) || undefined,
        demandOther: trimText(formData.demandOther) || undefined,
        demandRequesterName: trimText(formData.demandRequesterName),
        demandContactName: trimText(formData.demandContactName),
        demandContactPhone: trimText(formData.demandContactPhone),
        demandContactEmail: trimText(formData.demandContactEmail) || undefined,
        demandContactAddress: trimText(formData.demandContactAddress) || undefined,
        publishSource: 2,
        fileList: formData.fileList
      } as DemandSavePayload);
      ElMessage.success(isCreate.value ? '需求创建成功' : isResubmit.value ? '重新提交成功' : '需求编辑成功');
      router.back();
    } catch (err: any) {
      ElMessage.error(err?.response?.data?.msg || err?.message || '保存失败，请稍后重试');
      console.error(err);
    } finally {
      submitLoading.value = false;
    }
  });
};

onMounted(async () => {
  await loadIndustryOptions();
  if (isEdit.value) {
    await getDetail();
  }
});

// 新建时默认选中第一种交付方式。
watch(
  delivery_type,
  (options) => {
    if (isCreate.value && !formData.demandPrivateWay && options?.length) {
      formData.demandPrivateWay = options[0].value;
    }
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.demand-form-page {
  // background: #f9fafe;
  min-height: 100%;

  .detail-page-footer.demand-form-footer {
    margin-top: 0;
    border-top: 1px solid #eef0f5;
    border-radius: 0;
    box-shadow: none;
    // background: #f9fafe;
  }
}

// 统一返回顶部栏（项目通用）
.back-bar {
  height: 56px;
  width: 100%;
  background: #ffffff;
  border-radius: 8px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 0 20px;
  font-size: 16px;
  color: #333333;
  img {
    width: 24px;
    height: 24px;
    margin-right: 8px;
  }
}

// 表单区白色大容器（对齐产品管理详情页 detail-card）：自带 padding 16px，标题条与容器左右边缘留有间距
.form-card {
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
  padding: 16px;
  box-sizing: border-box;
}

.form-fields {
  width: 100%;
  max-width: 680px;
  margin: 0 auto;
  padding: 16px 4px 24px;
}

// 区块标题：灰底标题条（对齐 productAuditDetail.vue 的 card-title）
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

.demand-form {
  // 覆盖全局 element-ui.scss 的 .el-form-item { align-items: center }，label 统一顶部对齐
  :deep(.el-form-item) {
    margin-bottom: 20px;
    align-items: flex-start;
  }

  // 全局对 label 的 align-items / line-height 用了 !important，这里同样提升优先级保证顶部对齐
  :deep(.el-form-item__label) {
    padding-right: 16px;
    color: #333;
    font-weight: 400;
    align-items: flex-start !important;
    line-height: 34px !important;
  }

  :deep(.el-form-item__content) {
    max-width: 480px;
  }

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-date-editor) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: 34px;
    border-radius: 4px;
    background: #f7f8fa;
    box-shadow: none;
  }

  :deep(.el-input__wrapper.is-focus),
  :deep(.el-select__wrapper.is-focused) {
    box-shadow: 0 0 0 1px var(--el-color-primary) inset;
  }

  :deep(.el-textarea__inner) {
    padding: 8px 12px;
    border-radius: 4px;
    background: #f7f8fa;
    box-shadow: none;
  }

  :deep(.el-textarea__inner:focus) {
    box-shadow: 0 0 0 1px var(--el-color-primary) inset;
  }

  :deep(.el-radio-group) {
    min-height: 34px;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 24px;
  }

  :deep(.el-form-item.is-required:not(.is-no-asterisk).asterisk-left > .el-form-item__label::before),
  :deep(.el-form-item.is-required:not(.is-no-asterisk).asterisk-left > .el-form-item__label-wrap > .el-form-item__label::before) {
    color: #ff5733;
  }
}

.budget-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;

  .budget-separator {
    flex-shrink: 0;
    color: #606266;
  }

  :deep(.el-input) {
    flex: 1;
    min-width: 0;
  }
}

.optional-field-content {
  width: 100%;
}

// min-height 与控件高度一致（34px），内容垂直居中后即可与顶部对齐的 label 文字对齐
.optional-field-options {
  display: flex;
  align-items: center;
  min-height: 34px;
  gap: 8px 24px;
  white-space: nowrap;
}

.optional-field-options :deep(.el-date-editor) {
  width: 220px;
  flex-shrink: 0;
}

.optional-field-item {
  align-items: flex-start;

  :deep(.el-form-item__content) {
    display: block;
  }

  :deep(.el-form-item__label) {
    align-self: flex-start;
  }
}

// 补充材料：上传区宽度跟随表单内容区，不沿用组件默认的 632px
.demand-upload-item {
  :deep(.drag-file-upload) {
    max-width: 100%;
  }
}

// 需求预算标题的手动必填星号，避免使用 el-form-item required 属性触发默认英文提示
.optional-field-item--required :deep(.el-form-item__label) .required-mark {
  margin-right: 4px;
  color: #ff5733;
}
</style>
