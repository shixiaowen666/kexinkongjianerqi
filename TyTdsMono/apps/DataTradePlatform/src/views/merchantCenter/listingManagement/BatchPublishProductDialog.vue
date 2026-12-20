<!--
  标题：         BatchPublishProductDialog.vue
  功能：         批量上架数据产品弹窗
  说明：         复用 PublishProductDialog 的表单字段（定价、交付方式说明文件等），
                在弹窗顶部展示已选产品列表；提交时调
                data-trade/data-product/seller/batch_listing_submit，
                入参结构与单条上架一致，prodId 改为 prodIds。
  当前版本：     1.5
  创建信息：     Created by 沈鑫
  修改记录：
  修改人：        沈鑫
    -  2026-10-13：接入批量上架接口（batchListProductListing），
                   移除 console.log 占位，补充错误处理
    -  2026-10-13：同步取消「可用次数」字段，pricingUnit 调整至周期价格之后
    -  2026-12-10：新增必填「关联连接器」下拉（数据源同工作台 /data-trade/connConnector/available），
                   位于「交付方式说明文件」上方；提交字段名确定为 connectorNodeId；连接器登记产品上架时隐藏连接器表单且不传该字段
-->
<template>
  <el-dialog
    v-model="visible"
    width="720px"
    class="batch-publish-product-dialog"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    @closed="resetForm"
  >
    <template #header>
      <div class="dialog-title">
        <span class="dialog-title__bar"></span>
        <span>批量上架数据产品</span>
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
      <el-form-item label="已选产品">
        <div class="selected-products">
          <div v-for="item in selectedRows" :key="item.prodId" class="selected-products__item">
            <span class="selected-products__name">{{ displayText(item.productName) }}</span>
            <span class="selected-products__no">{{ displayText(item.prodNo) }}</span>
          </div>
        </div>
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
            <el-input v-model="form.pricingAmount" class="usage-count-row__input" placeholder="请输入周期价格" clearable />
          </el-form-item>
          <el-form-item prop="pricingUnit" label-width="0" class="pricing-sub-item usage-count-row__select-wrap">
            <el-select v-model="form.pricingUnit" class="usage-count-row__select" placeholder="请选择" clearable>
              <el-option v-for="item in periodPricingUnits" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </div>
      </el-form-item>

      <!-- 按次数：单次价格 + 计量单位 -->
      <el-form-item v-else-if="isTimesPricing" label="单次价格" class="usage-count-item">
        <div class="usage-count-row">
          <el-form-item prop="pricingAmount" label-width="0" class="pricing-sub-item usage-count-row__input-wrap">
            <el-input v-model="form.pricingAmount" class="usage-count-row__input" placeholder="请输入单次价格" clearable />
          </el-form-item>
          <el-form-item prop="pricingUnit" label-width="0" class="pricing-sub-item usage-count-row__select-wrap">
            <el-select v-model="form.pricingUnit" class="usage-count-row__select" placeholder="请选择" clearable>
              <el-option v-for="item in timesPricingUnits" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </div>
      </el-form-item>

      <!-- 关联连接器：业务侧登记产品需选择（必填）；连接器登记产品已自带连接器，隐藏该表单项 -->
      <el-form-item v-if="!isConnectorRegisteredBatch" label="关联连接器" prop="connectorNodeId">
        <el-select
          v-model="form.connectorNodeId"
          class="connector-select"
          placeholder="请选择关联连接器"
          clearable
          filterable
          :loading="connectorLoading"
          :no-data-text="connectorLoading ? '加载中...' : '暂无可用连接器'"
        >
          <el-option v-for="item in connectorOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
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
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain :disabled="submitLoading" @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">提交</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="BatchPublishProductDialog">
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import type { ComponentInternalInstance } from 'vue';
import type { TableRow } from '@/api/dataManagement/listingManagement/types';
import { batchListProductListing } from '@/api/dataManagement/listingManagement';
import { listAvailableConnectors, normalizeAvailableConnectorList } from '@/api/connector/available';
import { getBusinessTemplate } from '@/api/dataProperty/websiteManage';
import type { WebsiteAgreementVO } from '@/api/dataProperty/websiteManage/types';

/** 批量上架列表行：补充登记来源字段（1-连接器登记，2-业务侧登记） */
type BatchPublishRow = TableRow & { registerSource?: string | number };

interface BatchPublishForm {
  /** 关联连接器 ID（提交字段名 connectorNodeId） */
  connectorNodeId: string;
  pricingWay: string;
  pricingAmount: string;
  pricingUnit: string;
  ossIds: string[];
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { listing_pricing_way } = toRefs<any>(proxy?.useDict('listing_pricing_way'));
const { listing_pricing_unit } = toRefs<any>(proxy?.useDict('listing_pricing_unit'));
const emit = defineEmits<{ submit }>();

const visible = ref(false);
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
/** 已选产品列表（来自表格多选；列表页已限制为同一登记来源） */
const selectedRows = ref<BatchPublishRow[]>([]);

/** 已选产品是否为连接器登记：是则隐藏关联连接器表单且不提交该字段 */
const isConnectorRegisteredBatch = computed(() => selectedRows.value.some((row) => String(row.registerSource ?? '') === '1'));

const createForm = (): BatchPublishForm => ({
  connectorNodeId: '',
  pricingWay: '',
  pricingAmount: '',
  pricingUnit: '',
  ossIds: []
});

const form = reactive<BatchPublishForm>(createForm());

/** 关联连接器下拉选项（label=连接器名称，value=连接器主键） */
const connectorOptions = ref<{ label: string; value: string }[]>([]);
/** 关联连接器数据加载中 */
const connectorLoading = ref(false);

/**
 * 拉取「关联连接器」下拉数据
 * 说明：数据源与顶部工作台「选择连接器」保持一致，取当前用户可用连接器列表
 */
const fetchConnectorOptions = async () => {
  connectorLoading.value = true;
  try {
    const res = await listAvailableConnectors();
    // request 拦截器通常已解包为业务体；兼容 data / rows
    const rows = normalizeAvailableConnectorList((res as any)?.data ?? res);
    connectorOptions.value = rows
      .map((item) => ({
        label: item.connectorName || String(item.connectorId ?? ''),
        value: item.connectorId != null ? String(item.connectorId) : ''
      }))
      .filter((item) => item.value !== '');
  } catch {
    connectorOptions.value = [];
    ElMessage.error('获取可用连接器失败，请稍后重试');
  } finally {
    connectorLoading.value = false;
  }
};

/** 空值统一展示「无」 */
const displayText = (value?: string | number | null) => (value === undefined || value === null || value === '' ? '无' : String(value));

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

const pickPricingUnits = (values: string[]) => (listing_pricing_unit.value ?? []).filter((opt: any) => values.includes(String(opt.value)));
const periodPricingUnits = computed(() => pickPricingUnits(PERIOD_PRICING_UNIT_VALUES));
const timesPricingUnits = computed(() => pickPricingUnits(TIMES_PRICING_UNIT_VALUES));

/** DragFileUpload 绑定单个 ossId，提交时仍使用 ossIds 数组 */
const deliveryOssId = computed({
  get: () => form.ossIds[0] ?? '',
  set: (val: string) => {
    form.ossIds = val ? [String(val)] : [];
  }
});

const formRules = computed<FormRules<BatchPublishForm>>(() => {
  const amountRules = isNegotiablePricing.value
    ? []
    : [
        { required: true, message: isPeriodPricing.value ? '请输入周期价格' : '请输入单次价格', trigger: 'blur' },
        { pattern: /^\d+(\.\d+)?$/, message: '请输入有效价格', trigger: 'blur' }
      ];

  return {
    // 连接器登记产品隐藏该表单，无需校验
    connectorNodeId: isConnectorRegisteredBatch.value ? [] : [{ required: true, message: '请选择关联连接器', trigger: 'change' }],
    pricingWay: [{ required: true, message: '请选择定价信息', trigger: 'change' }],
    pricingAmount: amountRules,
    pricingUnit: isPeriodPricing.value || isTimesPricing.value ? [{ required: true, message: '请选择计量单位', trigger: 'change' }] : [],
    ossIds: [{ type: 'array', required: true, min: 1, message: '请上传交付方式说明文件', trigger: 'change' }]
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
  selectedRows.value = [];
  connectorOptions.value = [];
  nextTick(() => formRef.value?.clearValidate());
};

/**
 * 打开批量上架弹窗
 * @param rows 表格中已勾选的行（列表页已限制为同一登记来源）
 */
const open = (rows: BatchPublishRow[]) => {
  resetForm();
  selectedRows.value = Array.isArray(rows) ? [...rows] : [];
  visible.value = true;
  // 连接器登记产品自带连接器，无需拉取可用连接器列表
  if (!isConnectorRegisteredBatch.value) {
    fetchConnectorOptions();
  }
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
    console.error('[BatchPublishProductDialog] 下载交付方式说明模板失败:', error);
    ElMessage.error('模板下载失败');
  } finally {
    templateDownloading.value = false;
  }
};

/** 组装批量提交参数：结构与单条上架接口一致，prodId -> prodIds */
const buildSubmitPayload = () => {
  const payload: Record<string, unknown> = {
    prodIds: selectedRows.value.map((row) => row.prodId),
    pricingWay: form.pricingWay,
    ossIds: form.ossIds
  };

  // 关联连接器：连接器登记产品不传（自身已关联连接器），业务侧登记产品按选择值提交
  if (!isConnectorRegisteredBatch.value) {
    payload.connectorNodeId = form.connectorNodeId;
  }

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
  return payload;
};

const handleSubmit = async () => {
  if (!formRef.value) return;
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先选择要上架的数据产品');
    return;
  }
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  submitLoading.value = true;
  try {
    const payload = buildSubmitPayload();
    await batchListProductListing(payload);
    ElMessage.success(`已提交 ${selectedRows.value.length} 个产品的批量上架申请，等待审批`);
    emit('submit');
    visible.value = false;
  } catch (error) {
    console.error('[BatchPublishProductDialog] 批量上架提交失败:', error);
    ElMessage.error('批量上架提交失败，请稍后重试');
  } finally {
    submitLoading.value = false;
  }
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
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

/* 已选产品列表：与单独上架的 readonly-field 风格保持一致 */
.selected-products {
  width: 100%;
  max-height: 160px;
  overflow-y: auto;
  padding: 8px 12px;
  background: #f5f7fa;
  border-radius: 4px;
  box-sizing: border-box;

  &__item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 6px 0;
    font-size: 14px;
    color: #606266;
    line-height: 22px;

    &:not(:last-child) {
      border-bottom: 1px dashed #e4e7ed;
    }
  }

  &__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__no {
    flex-shrink: 0;
    color: #909399;
    font-size: 13px;
  }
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

/* 关联连接器下拉：与其它表单项等宽 */
.connector-select {
  width: 100%;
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
