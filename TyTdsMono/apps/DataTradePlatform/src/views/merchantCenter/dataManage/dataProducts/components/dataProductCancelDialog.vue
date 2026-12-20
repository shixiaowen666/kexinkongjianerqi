<!--
  标题：         dataProductCancelDialog.vue
  功能：         卖方数据产品登记撤销弹窗（填写撤销原因）
  说明：         填写必填撤销原因，调用 /data-product/manage/close 撤销接口
  当前版本：     1.0
  创建人：       yaolei
  创建信息：     Created on 2026-12-08
-->
<template>
  <el-dialog v-model="visible" title="确认撤销" width="520px" align-center :close-on-click-modal="false" destroy-on-close @closed="handleClosed">
    <div class="cancel-tip">
      数据产品登记撤销成功后，数据产品唯一标识状态置为“失效”、接入配置的数据接入状态置为“不支持接入”、关联的合约和交付使用项目将无法使用
    </div>
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
      <el-form-item label="撤销原因" prop="operationDesc" required>
        <el-input v-model="form.operationDesc" type="textarea" :rows="4" maxlength="200" show-word-limit placeholder="请输入撤销原因" />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain :disabled="submitting" @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="DataProductCancelDialog">
import { reactive, ref } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { cancelSellerDataProductRegister } from '@/api/dataManagement/dataProducts';

const emit = defineEmits<{
  success: [];
}>();

const visible = ref(false);
const submitting = ref(false);
const formRef = ref<FormInstance>();
/** 待撤销的主键 id（draftId），由 open 传入 */
const draftId = ref<number | undefined>();

const form = reactive({
  operationDesc: ''
});

const rules: FormRules = {
  operationDesc: [{ required: true, message: '请输入撤销原因', trigger: 'blur' }]
};

/** 打开弹窗：接收要撤销的主键 id */
const open = (payload: { draftId?: number }) => {
  const id = payload?.draftId;
  if (id == null) {
    ElMessage.warning('缺少主键ID，无法撤销');
    return;
  }
  draftId.value = id;
  form.operationDesc = '';
  visible.value = true;
};

/** 确认撤销：调撤销接口，成功后关闭并回传 success */
const handleConfirm = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return;
    submitting.value = true;
    try {
      await cancelSellerDataProductRegister({
        draftId: draftId.value as number,
        operationDesc: form.operationDesc.trim()
      });
      ElMessage.success('撤销成功');
      visible.value = false;
      emit('success');
    } catch {
      // 错误提示由全局请求拦截器处理
    } finally {
      submitting.value = false;
    }
  });
};

/** 弹窗关闭后重置状态 */
const handleClosed = () => {
  form.operationDesc = '';
  draftId.value = undefined;
  formRef.value?.clearValidate();
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.cancel-tip {
  margin-bottom: 8px;
  font-size: 14px;
  color: #606266;
  line-height: 22px;
}
</style>
