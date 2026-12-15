<!--
  标题：      BatchAudit/BatchAuditButton.vue
  功能：      批量审核（审批）按钮
  说明：      1. 按钮在前、提示文案在后（「已选 N 项，仅"审核中"状态的 XX 可勾选{{ text }}」）
             2. 按钮常驻 tooltip 提示；未选中数据时禁用并提示「请先选择审核中的数据」
             3. 提示文案中的动作词跟随 text，传 text="批量审批" 时提示同步为「…可勾选批量审批」，默认「批量审核」
             4. 公共组件（@trustspace/components），业务名词通过 itemName 传入
  当前版本：   1.4
  创建人：     沈鑫
  创建信息：   Created on 2026-10-23
  修改记录：
  修改人：     沈鑫
    -  2026-10-27：迁入 @trustspace/components 公共包供多端复用；补充文件头修改记录；后置提示与 tooltip 的动作词改为跟随 text，便于各端统一「批量审核 / 批量审批」口径
-->
<template>
  <span class="batch-audit-button">
    <el-tooltip :content="tipText" placement="top">
      <span class="batch-audit-button__wrap">
        <el-button type="primary" :disabled="isDisabled" @click="emit('click')">{{ text }}</el-button>
      </span>
    </el-tooltip>
    <span v-if="!hideLabel" class="batch-audit-button__label">
      已选 <em>{{ count }}</em> 项，仅"审核中"状态的{{ itemName }}可勾选{{ text }}
    </span>
  </span>
</template>

<script lang="ts" setup name="BatchAuditButton">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    /** 已选条数 */
    count?: number;
    /** 外部强制禁用 */
    disabled?: boolean;
    /** 按钮 tooltip 提示文案，默认按 itemName 拼接 */
    tipText?: string;
    /** 按钮文案，同时作为后置提示与 tooltip 的动作词（如「批量审核」/「批量审批」） */
    text?: string;
    /** 业务名词，用于拼接提示文案，如 订单/账单/需求 */
    itemName?: string;
    /** 是否隐藏前置提示文案 */
    hideLabel?: boolean;
  }>(),
  {
    count: 0,
    disabled: false,
    text: '批量审核',
    itemName: '数据',
    hideLabel: false
  }
);

const emit = defineEmits<{
  click: [];
}>();

const isDisabled = computed(() => props.disabled || props.count <= 0);

const tipText = computed(() => props.tipText || `仅"审核中"状态的${props.itemName}可勾选${props.text}`);
</script>

<style lang="scss" scoped>
.batch-audit-button {
  display: inline-flex;
  align-items: center;

  /* 与工具栏中前置按钮（如导出）保持 12px 间距；作为唯一按钮时不产生额外边距 */
  &:not(:first-child) {
    margin-left: 12px;
  }
}

.batch-audit-button__label {
  margin-left: 12px;
  color: #606266;
  font-size: 13px;

  em {
    padding: 0 2px;
    color: #177fff;
    font-style: normal;
    font-weight: 600;
  }
}

.batch-audit-button__wrap {
  display: inline-flex;
}
</style>
