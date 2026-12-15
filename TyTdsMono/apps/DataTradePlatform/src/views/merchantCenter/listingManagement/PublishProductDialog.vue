<!--
  标题：         PublishProductDialog.vue
  功能：         上架数据产品弹窗
  说明：         按定价方式展示周期/次数/面议对应表单项，并上传交付方式说明文件
  当前版本：     1.3
  创建信息：     Created by 纪计伟
  修改记录：
  修改人：        黄斌斌
    -  2026-08-04：交付方式说明文件改用 DragFileUpload 公共组件
    -  2026-08-14：定价信息按设计稿区分按周期 / 按次数 / 面议
    -  2026-09-22：模板下载改为调业务模板接口（status=1, configFileType=1）动态获取文件
    -  2026-10-13：取消「可用次数」字段，pricingUnit 调整至周期价格之后
    -  2026-10-28：周期价格输入与单次价格一致，失焦保留两位小数
 -->
<template>
  <el-dialog
    v-model="visible"
    width="680px"
    class="publish-product-dialog"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    @closed="resetForm"
  >
    <template #header>
      <div class="dialog-title">
        <span class="dialog-title__bar"></span>
        <span>{{ dialogTitle }}</span>
      </div>
    </template>

    <el-form
      ref="formRef"
      :model="form"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="140px"
      class="publish-form no-form-label-tooltip"
    >
      <el-form-item label="产品名称">
        <div class="readonly-field">{{ displayText(form.productName) }}</div>
      </el-form-item>

      <el-form-item label="数据产品标识码">
        <div class="readonly-field">{{ displayText(form.prodNo) }}</div>
      </el-form-item>

      <el-form-item label="定价信息" class="pricing-item is-required-field">
        <el-form-item prop="pricingWay" label-width="0" class="pricing-sub-item">
          <el-select v-model="form.pricingWay" class="pricing-control" placeholder="请选择定价信息" clearable>
            <el-option v-for="item in listing_pricing_way" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </el-form-item>

      <!-- 按周期：周期价格 + 计量单位 -->
      <el-form-item v-if="isPeriodPricing" label="周期价格" class="usage-count-item is-required-field">
        <div class="usage-count-row">
          <el-form-item prop="pricingAmount" label-width="0" class="pricing-sub-item usage-count-row__input-wrap">
            <el-input
              :model-value="form.pricingAmount"
              class="usage-count-row__input"
              placeholder="请输入周期价格"
              clearable
              @update:model-value="handlePricingAmountInput"
              @blur="handlePricingAmountBlur"
            />
          </el-form-item>
          <el-form-item prop="pricingUnit" label-width="0" class="pricing-sub-item usage-count-row__select-wrap">
            <el-select v-model="form.pricingUnit" class="usage-count-row__select" placeholder="请选择" clearable>
              <el-option v-for="item in periodPricingUnits" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </div>
      </el-form-item>
      <!-- 按次数：单次价格 + 计量单位（结构与按周期一致） -->
      <el-form-item v-else-if="isTimesPricing" label="单次价格" class="usage-count-item">
        <div class="usage-count-row">
          <el-form-item prop="pricingAmount" label-width="0" class="pricing-sub-item usage-count-row__input-wrap">
            <el-input
              :model-value="form.pricingAmount"
              class="usage-count-row__input"
              placeholder="请输入单次价格"
              clearable
              @update:model-value="handlePricingAmountInput"
              @blur="handlePricingAmountBlur"
            />
          </el-form-item>
          <el-form-item prop="pricingUnit" label-width="0" class="pricing-sub-item usage-count-row__select-wrap">
            <el-select v-model="form.pricingUnit" class="usage-count-row__select" placeholder="请选择" clearable>
              <el-option v-for="item in timesPricingUnits" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </div>
      </el-form-item>

      <el-form-item label="交付方式说明文件" prop="ossIds">
        <div class="delivery-file">
          <drag-file-upload
            v-model="deliveryOssId"
            :file-type="['doc', 'docx', 'pdf']"
            :file-size="10"
            drag-text="点击添加文件"
            @uploaded="handleDeliveryUploaded"
            @removed="handleDeliveryRemoved"
          />
          <a class="delivery-file__template" @click="handleDownloadTemplate">数据产品交付方式说明（模板）下载</a>
        </div>
      </el-form-item>

      <el-form-item v-if="isUpdateMode" label="变更说明" prop="changeDescription" class="is-required-field upload-form-item">
        <el-input v-model="form.changeDescription" type="textarea" :rows="4" placeholder="请输入变更说明" maxlength="500" show-word-limit />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain :disabled="submitLoading" @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">提交</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="PublishProductDialog">
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import type { TableRow } from '@/api/dataManagement/listingManagement/types';
import { approveProductListing, updateDataProduct } from '@/api/dataManagement/listingManagement';
import { getBusinessTemplate } from '@/api/dataProperty/websiteManage';
import type { WebsiteAgreementVO } from '@/api/dataProperty/websiteManage/types';

/** 弹窗模式：上架 / 更新 */
export type PublishDialogMode = 'publish' | 'update';

interface PublishForm {
  prodId: number;
  productName: string;
  prodNo: string;
  pricingWay: string;
  pricingAmount: string;
  pricingUnit: string;
  ossIds: string[];
  changeDescription: string;
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { listing_pricing_way } = toRefs<any>(proxy?.useDict('listing_pricing_way'));
const { listing_pricing_unit } = toRefs<any>(proxy?.useDict('listing_pricing_unit'));
const emit = defineEmits<{ submit }>();

const visible = ref(false);
const submitLoading = ref(false);
const dialogMode = ref<PublishDialogMode>('publish');
const formRef = ref<FormInstance>();
const isUpdateMode = computed(() => dialogMode.value === 'update');
const dialogTitle = computed(() => (isUpdateMode.value ? '更新数据产品' : '上架数据产品'));

/** 当前选中的定价方式文案 */
const pricingWayLabel = computed(() => {
  const item = listing_pricing_way.value?.find((opt: any) => String(opt.value) === String(form.pricingWay));
  return item?.label ?? '';
});

const isPeriodPricing = computed(() => String(pricingWayLabel.value).includes('按周期'));
const isTimesPricing = computed(() => String(pricingWayLabel.value).includes('按次数'));
const isNegotiablePricing = computed(() => {
  const label = String(pricingWayLabel.value);
  return label.includes('面议') || label.includes('一事一议');
});

/** 按周期可选计量单位（元/天、元/月、元/年） */
const PERIOD_PRICING_UNIT_VALUES = ['4', '5', '6'];
/** 按次数可选计量单位（元/次） */
const TIMES_PRICING_UNIT_VALUES = ['8'];

/** 按字典值筛选可用计量单位，避免展示与当前定价方式无关的选项 */
const pickPricingUnits = (values: string[]) => (listing_pricing_unit.value ?? []).filter((opt: any) => values.includes(String(opt.value)));

const periodPricingUnits = computed(() => pickPricingUnits(PERIOD_PRICING_UNIT_VALUES));
const timesPricingUnits = computed(() => pickPricingUnits(TIMES_PRICING_UNIT_VALUES));

const createForm = (): PublishForm => ({
  prodId: 0,
  productName: '',
  prodNo: '',
  pricingWay: '',
  pricingAmount: '',
  pricingUnit: '',
  ossIds: [],
  changeDescription: ''
});

const form = reactive<PublishForm>(createForm());

/**
 * 金额格式化为两位小数；空值或非法值返回空字符串
 */
const formatAmountTwoDecimals = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined || value === '') return '';
  const num = Number(value);
  if (Number.isNaN(num)) return '';
  return num.toFixed(2);
};

/**
 * 输入时仅允许数字，小数最多两位（周期价格 / 单次价格共用 pricingAmount）
 */
const handlePricingAmountInput = (value: string | number) => {
  let next = String(value ?? '').replace(/[^\d.]/g, '');
  const firstDotIndex = next.indexOf('.');
  if (firstDotIndex !== -1) {
    next = next.slice(0, firstDotIndex + 1) + next.slice(firstDotIndex + 1).replace(/\./g, '');
  }
  const parts = next.split('.');
  if (parts[1] && parts[1].length > 2) {
    next = `${parts[0]}.${parts[1].slice(0, 2)}`;
  }
  form.pricingAmount = next;
};

/** 失焦时规范为两位小数 */
const handlePricingAmountBlur = () => {
  if (!form.pricingAmount || String(form.pricingAmount).trim() === '') return;
  form.pricingAmount = formatAmountTwoDecimals(form.pricingAmount);
};

/** 空值统一展示「无」 */
const displayText = (value?: string | number | null) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** DragFileUpload 绑定单个 ossId，提交时仍使用 ossIds 数组 */
const deliveryOssId = computed({
  get: () => form.ossIds[0] ?? '',
  set: (val: string) => {
    form.ossIds = val ? [String(val)] : [];
  }
});

const formRules = computed<FormRules<PublishForm>>(() => {
  const amountRules = isNegotiablePricing.value
    ? []
    : [
        { required: true, message: isPeriodPricing.value ? '请输入周期价格' : '请输入单次价格', trigger: 'blur' },
        { pattern: /^\d+(\.\d{1,2})?$/, message: '请输入有效价格（最多两位小数）', trigger: 'blur' }
      ];

  return {
    pricingWay: [{ required: true, message: '请选择定价信息', trigger: 'change' }],
    pricingAmount: amountRules,
    pricingUnit: isPeriodPricing.value || isTimesPricing.value ? [{ required: true, message: '请选择计量单位', trigger: 'change' }] : [],
    ossIds: [{ type: 'array', required: true, min: 1, message: '请上传交付方式说明文件', trigger: 'change' }],
    changeDescription: isUpdateMode.value ? [{ required: true, message: '请输入变更说明', trigger: 'blur' }] : []
  };
});

watch(
  () => form.pricingWay,
  () => {
    form.pricingAmount = '';
    form.pricingUnit = '';
    nextTick(() => {
      formRef.value?.clearValidate(['pricingAmount', 'pricingUnit']);
    });
  }
);

const resetForm = () => {
  Object.assign(form, createForm());
  nextTick(() => formRef.value?.clearValidate());
};

/**
 * 打开弹窗
 * @param row 列表行数据
 * @param mode publish=上架，update=更新
 */
const open = async (row: TableRow, mode: PublishDialogMode = 'publish') => {
  resetForm();
  dialogMode.value = mode;
  form.prodId = row.prodId;
  form.productName = row.productName;
  form.prodNo = row.prodNo;
  visible.value = true;
};

const handleClose = () => {
  visible.value = false;
};

const handleDeliveryUploaded = () => {
  formRef.value?.validateField('ossIds');
};

const handleDeliveryRemoved = () => {
  formRef.value?.validateField('ossIds');
};

/** 模板下载中：避免重复触发 */
const templateDownloading = ref(false);

/** 从模板查询结果中安全提取列表，兼容 单对象 / 数组 / { data } / { rows } 四种返回形式 */
const extractTemplateList = (res: unknown): WebsiteAgreementVO[] => {
  if (Array.isArray(res)) return res as WebsiteAgreementVO[];
  if (res && typeof res === 'object') {
    const obj = res as { data?: unknown; rows?: unknown };
    if (Array.isArray(obj.data)) return obj.data as WebsiteAgreementVO[];
    if (Array.isArray(obj.rows)) return obj.rows as WebsiteAgreementVO[];
    return [res as WebsiteAgreementVO];
  }
  return [];
};

/**
 * 下载交付方式说明模板：查启用中的 configFileType=1 模板文件，
 * 保存文件名固定为「数据产品交付方式说明（模板）+ 后端文件后缀」，
 * 有 ossId 走公共 $download.oss，仅有地址时走 $download.url
 */
const handleDownloadTemplate = async () => {
  if (templateDownloading.value) return;
  templateDownloading.value = true;
  try {
    const res = await getBusinessTemplate({ status: 1, configFileType: 1 });
    const row = extractTemplateList(res)[0];
    if (!row) {
      ElMessage.warning('暂无启用的交付方式说明模板，请先在网站管理中上传');
      return;
    }
    // 下载名固定不变：模板名 + 接口文件后缀（默认 .docx）
    const suffix = (row.ossIdFileName || row.fileName || '').match(/\.[^.]+$/)?.[0] || '.docx';
    const downloadName = `数据产品交付方式说明（模板）${suffix}`;
    if (row.ossId != null && row.ossId !== '') {
      await (proxy as any)?.$download?.oss?.(row.ossId, downloadName);
      return;
    }
    if (row.ossIdFileUrl) {
      await (proxy as any)?.$download?.url?.(row.ossIdFileUrl, downloadName);
      return;
    }
    ElMessage.warning('模板文件地址无效，请联系管理员');
  } catch (error) {
    console.error('[PublishProductDialog] 下载交付方式说明模板失败:', error);
    ElMessage.error('模板下载失败');
  } finally {
    templateDownloading.value = false;
  }
};

/** 组装提交参数 */
const buildSubmitPayload = () => {
  const payload: Record<string, unknown> = {
    prodId: form.prodId,
    productName: form.productName,
    pricingWay: form.pricingWay,
    ossIds: form.ossIds
  };

  if (isPeriodPricing.value) {
    payload.pricingAmount = form.pricingAmount;
    payload.pricingUnit = form.pricingUnit;
  } else if (isTimesPricing.value) {
    payload.pricingAmount = form.pricingAmount;
    payload.pricingUnit = form.pricingUnit;
  } else {
    payload.pricingAmount = '';
    payload.pricingUnit = '';
  }

  if (isUpdateMode.value) {
    payload.changeDescription = form.changeDescription;
    payload.prodNo = form.prodNo;
  }

  return payload;
};

const handleSubmit = async () => {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  submitLoading.value = true;
  try {
    const payload = buildSubmitPayload();
    if (isUpdateMode.value) {
      await updateDataProduct(payload);
      ElMessage.success('已提交更新申请，等待审批');
    } else {
      await approveProductListing(payload);
      ElMessage.success('已提交上架申请，等待审批');
    }
    emit('submit');
    visible.value = false;
  } finally {
    submitLoading.value = false;
  }
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
// 上传区高度较大，label 需与内容顶部对齐；全局样式对 label 有 align-items: center !important，此处需同级覆盖
// .upload-form-item {
//   align-items: flex-start !important;

//   :deep(.el-form-item__label) {
//     align-items: flex-start !important;
//   }
// }

.dialog-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #111827;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}

.dialog-title__bar {
  width: 3px;
  height: 16px;
  background: #177fff;
  border-radius: 1px;
}

.publish-form {
  :deep(.el-form-item:not(.pricing-sub-item)) {
    margin-bottom: 18px;
    align-items: center;
  }

  :deep(.el-form-item__label) {
    color: #303133;
    font-size: 14px;
    // font-weight: 500;
    line-height: 32px;
    padding-right: 12px;
  }

  :deep(.el-form-item__content) {
    line-height: 32px;
  }

  :deep(.el-form-item.is-required:not(.is-no-asterisk) > .el-form-item__label::before) {
    color: #f56c6c;
  }

  :deep(.el-form-item.is-required-field > .el-form-item__label::before) {
    content: '*';
    color: #f56c6c;
    margin-right: 4px;
  }
}

.readonly-field {
  width: 100%;
  min-height: 32px;
  line-height: 32px;
  padding: 0 12px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 14px;
  color: #606266;
  box-sizing: border-box;
}

.pricing-item {
  align-items: flex-start;

  :deep(> .el-form-item__label) {
    line-height: 32px;
  }

  :deep(> .el-form-item__content) {
    flex: 1;
    min-width: 0;
    line-height: normal;
  }
}

.pricing-sub-item {
  margin-bottom: 0 !important;
  width: 100%;
  align-items: flex-start;

  :deep(.el-form-item__content) {
    width: 100%;
    margin-left: 0 !important;
    line-height: normal;
  }

  :deep(.el-form-item__error) {
    position: static;
    padding-top: 2px;
    line-height: 1.2;
  }
}

.pricing-control {
  width: 100%;

  :deep(.el-select__wrapper),
  :deep(.el-input__wrapper) {
    width: 100%;
    min-height: 32px;
    box-sizing: border-box;
  }
}

.usage-count-item {
  align-items: flex-start;

  :deep(> .el-form-item__content) {
    line-height: normal;
  }
}

.usage-count-row {
  display: flex;
  align-items: flex-start;
  width: 100%;
  gap: 10px;

  &__input-wrap {
    flex: 1;
    min-width: 0;
  }

  &__input {
    width: 100%;
  }

  &__select-wrap {
    flex-shrink: 0;
    width: 115px;
  }

  &__select {
    width: 115px;
  }
}

/* 上传区 + 模板下载文字纵向排列 */
.delivery-file {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  width: 100%;

  &__template {
    color: #177fff;
    font-size: 14px;
    line-height: 22px;
    text-decoration: none;
    cursor: pointer;

    &:hover {
      opacity: 0.85;
    }
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 16px;

  :deep(.el-button) {
    min-width: 76px;
    height: 36px;
    margin-left: 0;
  }
}
</style>
