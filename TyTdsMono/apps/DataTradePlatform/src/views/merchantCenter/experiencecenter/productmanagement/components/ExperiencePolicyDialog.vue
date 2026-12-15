<!--
  标题：      ExperiencePolicyDialog.vue
  功能：      体验产品策略配置
  说明：      数商管理中心体验产品上架或更新时的体验次数、收费类型和体验价格配置弹窗
  当前版本：   1.2
  开发信息：   Created by anran 2026-08-21
  修改记录：
  修改人：        anran
  - 2026-08-21：统一体验产品策略配置的表单校验与上架、更新事件输出
  - 2026-09-14：弃用 el-form-item label，改用自定义 label 节点（14px、不截断），保证内容完整显示
  - 2026-09-16：按设计稿调整上架/更新弹窗——产品信息卡、免费/收费分段切换、深色胶囊按钮；弹窗外壳样式改为全局限定
  - 2026-09-16：按最新设计稿重做配色——灰底产品卡 + 蓝色标签、原生单选样式、输入框灰底无边框、主按钮 #177fff 圆角矩形
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <el-dialog v-model="visible" width="490px" align-center :close-on-click-modal="false" destroy-on-close>
    <template #header>
      <div class="dialog-title">体验产品策略配置</div>
    </template>

    <section v-if="product" class="policy-content">
      <div class="field-label">产品类型</div>
      <div class="product-summary">
        <span class="product-name">{{ product.productName }}</span>
        <span class="product-tag">{{ getDictLabel(product.productType, product_type) }}</span>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="policy-form">
        <el-form-item prop="experienceLimit">
          <div class="field-label">
            <span>体验次数</span>
            <span class="field-hint">（单用户可体验的次数）</span>
          </div>
          <el-input-number v-model="form.experienceLimit" :min="1" :max="1000" :controls="false" class="full-width" />
          <div class="form-tip">建议范围：1-1000次</div>
        </el-form-item>

        <el-form-item class="charge-form-item">
          <div class="field-label">体验是否收费</div>
          <div class="charge-row">
            <el-radio-group v-model="form.chargeType" class="charge-toggle">
              <el-radio value="FREE">免费</el-radio>
              <el-radio value="PAID">收费</el-radio>
            </el-radio-group>
            <div v-if="form.chargeType === 'PAID'" class="price-input">
              <el-input-number v-model="form.experiencePrice" :min="0" :precision="2" :controls="false" placeholder="请输入" />
              <span class="price-unit">元</span>
            </div>
          </div>
        </el-form-item>
      </el-form>
    </section>

    <template #footer>
      <el-button type="primary" plain @click="visible = false">取消</el-button>
      <el-button type="primary" @click="handleSave">保存配置</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="ExperiencePolicyDialog">
import { getCurrentInstance, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import type { DataProductExperienceConfigBo, DataProductExperienceVo } from '@/api/merchantCenter/productExperience';
import { getDictLabel } from '@/utils/dict';

type PolicyForm = Pick<DataProductExperienceConfigBo, 'prodId' | 'experienceLimit' | 'chargeType' | 'experiencePrice'>;

const emit = defineEmits<{ save: [data: DataProductExperienceConfigBo, operation: 'online' | 'update'] }>();

const visible = ref(false);
const product = ref<DataProductExperienceVo>();
const operation = ref<'online' | 'update'>('update');
const formRef = ref<FormInstance>();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
const form = reactive<PolicyForm>({
  prodId: 0,
  experienceLimit: 1,
  chargeType: 'FREE',
  experiencePrice: 0
});
const rules: FormRules = {
  experienceLimit: [{ required: true, message: '请输入体验次数', trigger: 'blur' }]
};

const open = (row: DataProductExperienceVo, nextOperation: 'online' | 'update') => {
  if (row.prodId == null) return;
  product.value = row;
  operation.value = nextOperation;
  form.prodId = row.prodId;
  form.experienceLimit = row.experienceLimit ?? 1;
  form.chargeType = row.chargeType ?? 'FREE';
  form.experiencePrice = row.experiencePrice ?? 0;
  visible.value = true;
};

const handleSave = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid || !product.value) return;
  if (form.chargeType === 'PAID' && (!Number.isFinite(form.experiencePrice) || !form.experiencePrice || form.experiencePrice <= 0)) {
    ElMessage.warning('请输入有效的体验金额');
    return;
  }
  if (form.chargeType === 'FREE') form.experiencePrice = 0;
  emit('save', { ...form }, operation.value);
  visible.value = false;
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.dialog-title {
  color: #1d2129;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}
.policy-content {
  color: #30343b;
}
.field-label {
  margin: 0 0 8px;
  color: #30343b;
  font-size: 14px;
  line-height: 20px;
  white-space: nowrap;
}
.field-hint {
  color: #8a919f;
  font-weight: 400;
}
.product-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 48px;
  padding: 0 16px;
  background: #f5f6f8;
  border-radius: 8px;
}
.product-name {
  overflow: hidden;
  color: #30343b;
  font-size: 14px;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.product-tag {
  flex: none;
  margin-left: 12px;
  padding: 3px 10px;
  color: #30343b;
  font-size: 12px;
  line-height: 18px;
  background: rgb(23 127 255 / 10%);
  border-radius: 4px;
}
.policy-form {
  margin-top: 24px;
}
.policy-form :deep(.el-form-item) {
  margin-bottom: 0;
}
.policy-form :deep(.el-form-item + .el-form-item) {
  margin-top: 24px;
}
.policy-form :deep(.el-form-item__content) {
  display: block;
  line-height: normal;
}
.full-width {
  width: 100%;
}
.full-width :deep(.el-input__wrapper),
.full-width :deep(.el-input__wrapper:hover),
.full-width :deep(.el-input__wrapper.is-focus) {
  min-height: 40px;
  padding: 0 12px;
  background: #f5f6f8;
  border-radius: 8px;
  box-shadow: none;
}
.full-width :deep(.el-input__inner) {
  color: #30343b;
  font-size: 14px;
  text-align: left;
}
.form-tip {
  margin-top: 6px;
  color: #9aa3b2;
  font-size: 12px;
  line-height: 16px;
}
.charge-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.charge-toggle {
  display: inline-flex;
  flex: none;
  gap: 4px;
}
.charge-toggle :deep(.el-radio) {
  height: 32px;
  margin-right: 16px;
  color: #30343b;
  font-size: 14px;
}
.charge-toggle :deep(.el-radio:last-child) {
  margin-right: 0;
}
.charge-toggle :deep(.el-radio__input.is-checked .el-radio__inner) {
  background: #177fff;
  border-color: #177fff;
}
.charge-toggle :deep(.el-radio__input.is-checked + .el-radio__label) {
  color: #30343b;
}
.price-input {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  min-width: 0;
  height: 40px;
  padding: 0 12px;
  background: #f5f6f8;
  border-radius: 8px;
}
.price-input :deep(.el-input-number) {
  flex: 1;
  width: 100%;
}
.price-input :deep(.el-input__wrapper),
.price-input :deep(.el-input__wrapper:hover),
.price-input :deep(.el-input__wrapper.is-focus) {
  padding: 0 8px;
  background: transparent;
  box-shadow: none;
}
.price-input :deep(.el-input__inner) {
  color: #30343b;
  font-size: 14px;
  text-align: left;
}
.price-unit {
  flex: none;
  color: #30343b;
  font-size: 14px;
  line-height: 20px;
}
</style>
