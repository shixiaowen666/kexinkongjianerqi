<!--
  标题：         exportContractDialog.vue
  功能：         使用方合同导出设置弹窗（模块私有组件）
  说明：         选择买方/卖方后触发导出；样式与交互与原详情页内联弹窗一致
  当前版本：     1.0
  创建信息：     Created by 郭旭东 on 2026-07-21
  修改记录：
    - 2026-07-21：从 contractDetail 抽离为私有组件
-->
<template>
  <el-dialog
    :model-value="modelValue"
    title="导出合同设置"
    width="520px"
    :show-close="true"
    :close-on-click-modal="!loading"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="export-format-wrap">
      <h4 class="export-sub-title">导出合同方</h4>
      <div class="format-btn-group">
        <div
          class="format-option"
          :class="{ active: partyType === CONTRACT_AGREEMENT_PARTY_TYPE.SELLER }"
          @click="emit('update:partyType', CONTRACT_AGREEMENT_PARTY_TYPE.SELLER)"
        >
          <el-icon size="32" color="#409eff"><Document /></el-icon>
          <div class="format-text">卖方合同</div>
        </div>
        <div
          class="format-option"
          :class="{ active: partyType === CONTRACT_AGREEMENT_PARTY_TYPE.BUYER }"
          @click="emit('update:partyType', CONTRACT_AGREEMENT_PARTY_TYPE.BUYER)"
        >
          <el-icon size="32" color="#67c23a"><Document /></el-icon>
          <div class="format-text">买方合同</div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain :disabled="loading" @click="emit('update:modelValue', false)">取消</el-button>
        <el-button type="primary" :loading="loading" @click="emit('confirm')">开始导出</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="ExportContractDialog">
import { Document } from '@element-plus/icons-vue';
import { CONTRACT_AGREEMENT_PARTY_TYPE, type ContractAgreementPartyType } from '@/api/userCenter/contractManage/types';

defineProps<{
  modelValue: boolean;
  partyType: ContractAgreementPartyType;
  loading?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  'update:partyType': [value: ContractAgreementPartyType];
  confirm: [];
}>();
</script>

<style lang="scss" scoped>
:deep(.el-dialog__header) {
  padding: 20px 24px 12px;
}
:deep(.el-dialog__title) {
  font-size: 18px;
  font-weight: 600;
}
:deep(.el-dialog__body) {
  padding: 0 24px 24px;
}
:deep(.el-dialog__footer) {
  padding: 12px 24px 20px;
}

.export-sub-title {
  font-size: 16px;
  font-weight: 500;
  color: #1f2937;
  margin: 0 0 16px;
}
.export-format-wrap {
  margin-bottom: 28px;
}
.format-btn-group {
  display: flex;
  gap: 20px;
}
.format-option {
  width: 180px;
  height: 100px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  &.active {
    border-color: #409eff;
    background: #f0f7ff;
  }
  .format-text {
    margin-top: 8px;
    font-size: 15px;
    font-weight: 500;
  }
}
.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 16px;
}
:deep(.dialog-footer .el-button) {
  width: 130px;
  height: 40px;
}
</style>
