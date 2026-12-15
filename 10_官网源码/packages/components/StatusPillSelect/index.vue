<!--
  标题：      StatusPillSelect/index.vue
  功能：      字典「样式属性」(cssClass) 下拉选择公共组件（色点 + 文案）
  说明：      选项为全局状态标签公共类 status-pill status-pill--xxx（与 @trustspace/styles/status-pill.scss 对应）；
              支持 filterable / allow-create，可手输任意自定义类名；v-model 绑定 cssClass 字符串；
              下拉面板 teleport 到 body，色点样式须用全局（非 scoped）样式块
  当前版本：   1.0
  创建人：     沈鑫
  创建信息：   Created by 沈鑫 on 2026-11-26
  修改记录：
  修改人：       沈鑫
    -  2026-11-26：创建：自各应用字典管理页「样式属性」下拉抽离为公共组件，选项与下拉面板样式统一维护
-->
<template>
  <el-select
    :model-value="modelValue"
    class="status-pill-select"
    popper-class="status-pill-select-popper"
    filterable
    allow-create
    default-first-option
    clearable
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  >
    <el-option v-for="item in STATUS_PILL_OPTIONS" :key="item.value" :label="item.label" :value="item.value">
      <span class="status-pill-select__option">
        <i class="status-pill-select__dot" :style="{ background: item.color }"></i>
        {{ item.label }}
      </span>
    </el-option>
  </el-select>
</template>

<script lang="ts" setup name="StatusPillSelect">
import type { StatusPillSelectProps } from './types';
import { STATUS_PILL_OPTIONS } from './options';

/** 属性默认值：占位文案与原字典管理页保持一致 */
const props = withDefaults(defineProps<StatusPillSelectProps>(), {
  modelValue: '',
  placeholder: '请选择或输入样式属性'
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

/** 值更新上抛：选中项为「status-pill status-pill--xxx」两段类名，清空/手输时兜底为空串 */
const handleUpdate = (value: string | undefined) => {
  emit('update:modelValue', value ?? '');
};
</script>

<style lang="scss">
// 下拉面板 teleport 到 body，必须用全局样式（非 scoped）才能命中
.status-pill-select-popper {
  .status-pill-select__option {
    display: inline-flex;
    align-items: center;

    .status-pill-select__dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      margin-right: 6px;
      border-radius: 50%;
      flex: none;
    }
  }
}
</style>
