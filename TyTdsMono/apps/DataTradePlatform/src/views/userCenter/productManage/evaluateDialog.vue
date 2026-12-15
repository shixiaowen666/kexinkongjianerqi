<template>
  <el-dialog title="评价" v-model="visible" width="700" :before-close="handleClose" destroy-on-close>
    <div class="evaluate-form">
      <!-- 产品名称 -->
      <div class="form-row">
        <label class="form-label">产品名称</label>
        <span class="form-value">{{ productInfo.productName }}</span>
      </div>
      <!-- 提供方 -->
      <div class="form-row">
        <label class="form-label">提供方</label>
        <span class="form-value">{{ productInfo.productType }}</span>
      </div>
      <!-- 星级评分 max=5 最多5颗星 -->
      <div class="form-row">
        <label class="form-label">评分</label>
        <el-rate v-model="form.rate" :max="5" />
      </div>
      <!-- 评价内容 -->
      <div class="form-row">
        <label class="form-label">评价内容</label>
        <el-input v-model="form.content" type="textarea" placeholder="请输入评价内容" :rows="4" />
      </div>
    </div>

    <!-- 底部按钮 居中对齐和原图一致 -->
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleSubmit">提交</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { ElMessage } from 'element-plus';

// 入参类型精简，字段对应页面展示
interface ProductInfo {
  productName: string;
  provider: string;
  productType: string;
}
const props = defineProps<{
  modelValue: boolean;
  productInfo: ProductInfo;
}>();

// 抛出事件
const emit = defineEmits(['update:modelValue', 'submit']);

// 弹窗内部显示状态
const visible = ref(false);

// 监听父组件v-model开关弹窗，打开自动重置表单
watch(
  () => props.modelValue,
  (val) => {
    visible.value = val;
    if (val) resetForm();
  },
  { immediate: true }
);

// 评价表单
const form = ref({
  rate: 0, // 星级 0~5
  content: ''
});

// 重置表单
const resetForm = () => {
  form.value.rate = 0;
  form.value.content = '';
};

// 关闭弹窗
const handleClose = () => {
  emit('update:modelValue', false);
};

// 提交校验
const handleSubmit = () => {
  if (form.value.rate === 0) {
    return ElMessage.warning('请选择星级评分（1~5星）');
  }
  if (!form.value.content.trim()) {
    return ElMessage.warning('请输入评价内容');
  }
  // 传出完整数据给父组件
  emit('submit', {
    ...props.productInfo,
    score: form.value.rate,
    content: form.value.content
  });
  handleClose();
};
</script>

<style scoped lang="scss">
.form-row {
  display: flex;
  align-items: flex-start;

  .form-label {
    width: 100px;
    min-width: 100px;
    flex-shrink: 0;
    padding-right: 12px;
    box-sizing: border-box;
    text-align: right;
    display: block;
    color: #334860;
    font-weight: 500;
    line-height: 34px;
  }

  .form-value {
    flex: 1;
    line-height: 34px;
    color: #303133;
  }

  .el-rate {
    margin-top: 4px;
  }

  .el-textarea {
    flex: 1;
  }
}
</style>
