<!--
  标题：         evaluateDialog.vue
  功能：         订单评价弹框
  说明：         买方对已完成订单进行评价
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-07-18
  修改记录：
  修改人：       李杰
    -  2026-07-18：对接评价接口，提交真实评价数据
    -  2026-07-31：评价内容改为必填项
-->
<template>
  <el-dialog title="评价" v-model="visible" width="700px" :before-close="handleClose" destroy-on-close>
    <div class="evaluate-form">
      <!-- 产品名称 -->
      <div class="form-row">
        <label class="form-label">产品名称</label>
        <span class="form-value">{{ orderInfo.productName }}</span>
      </div>
      <!-- 提供方 -->
      <div class="form-row">
        <label class="form-label">提供方</label>
        <span class="form-value">{{ orderInfo.sellerCompanyName }}</span>
      </div>
      <!-- 星级评分 max=5 最多5颗星 -->
      <div class="form-row">
        <label class="form-label">评分</label>
        <el-rate v-model="form.grade" :max="5" />
      </div>
      <!-- 评价内容 -->
      <div class="form-row">
        <label class="form-label required">评价内容</label>
        <el-input v-model="form.content" type="textarea" placeholder="请输入评价内容" :rows="4" maxlength="500" show-word-limit />
      </div>
    </div>

    <!-- 底部按钮 居中对齐和原图一致 -->
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">提交</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { postComment, type CommentBo } from '@/api/userCenter/orderManage/comment';
import type { TraderOrderVo } from '@/api/userCenter/orderManage/types';

const props = defineProps<{
  modelValue: boolean;
  orderInfo: TraderOrderVo;
}>();

// 抛出事件
const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  'success': [];
}>();

// 弹窗内部显示状态
const visible = ref(false);
const submitting = ref(false);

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
  grade: 0, // 星级 1~5
  content: ''
});

// 重置表单
const resetForm = () => {
  form.value.grade = 0;
  form.value.content = '';
};

// 关闭弹窗
const handleClose = () => {
  if (submitting.value) {
    ElMessage.warning('评价提交中，请稍候...');
    return;
  }
  emit('update:modelValue', false);
};

// 提交评价
const handleSubmit = async () => {
  // 校验评分
  if (form.value.grade === 0) {
    return ElMessage.warning('请选择星级评分（1~5星）');
  }
  if (form.value.grade < 1 || form.value.grade > 5) {
    return ElMessage.warning('评分范围为1~5星');
  }

  // 校验评价内容（必填）
  if (!form.value.content || form.value.content.trim() === '') {
    return ElMessage.warning('请输入评价内容');
  }

  submitting.value = true;
  try {
    // 构建请求参数
    const params: CommentBo = {
      orderId: String(props.orderInfo.orderId),
      grade: form.value.grade,
      content: form.value.content.trim(), // 去除首尾空格
      productType: String(props.orderInfo.orderType) === '2' ? 2 : 1
    };

    // 调用评价接口
    await postComment(params);

    ElMessage.success('评价成功');
    emit('success');
    emit('update:modelValue', false);
  } catch (error) {
    console.error('提交评价失败:', error);
    ElMessage.error('评价失败，请重试');
  } finally {
    submitting.value = false;
  }
};
</script>

<style scoped lang="scss">
.evaluate-form {
  padding: 0 16px;
}

.form-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 20px;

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
    margin-right: 8px;

    &.required::before {
      content: '*';
      color: #ff4d4f;
      margin-right: 4px;
    }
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

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 16px;
}
</style>
