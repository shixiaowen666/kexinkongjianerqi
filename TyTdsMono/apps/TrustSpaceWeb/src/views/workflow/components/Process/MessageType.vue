<!--
  标题：         MessageType.vue
  功能：         流程消息提醒设置弹窗（站内信/邮件/短信选择与确认）
  当前版本：     1.2
  创建人：       原作者未标注
  创建信息：     Created on 未知
  修改记录：
  修改人：       沈鑫
    -  2026-11-17：创建文件头信息块；弹窗 footer 按钮取消在前、确认在后
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
-->
<template>
  <el-dialog v-model="visible" :title="props.title" width="50%" draggable :before-close="cancel" center :close-on-click-modal="false">
    <el-form v-loading="loading" ref="ruleFormRef" :model="form" :rules="rules" label-width="120px">
      <el-form-item label="消息提醒" prop="messageType">
        <el-checkbox-group v-model="form.messageType">
          <el-checkbox value="1" name="type" disabled>站内信</el-checkbox>
          <el-checkbox value="2" name="type">邮件</el-checkbox>
          <el-checkbox value="3" name="type">短信</el-checkbox>
        </el-checkbox-group>
      </el-form-item>
      <el-form-item label="消息内容" prop="message">
        <el-input v-model="form.message" type="textarea" resize="none" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer" style="float: right; padding-bottom: 20px">
        <!-- 取消在左、确认在右；按钮 76*36 尺寸由全局样式 element-ui.scss 统一控制 -->
        <el-button type="primary" plain :disabled="buttonDisabled" @click="cancel">取消</el-button>
        <el-button :disabled="buttonDisabled" type="primary" @click="submit(ruleFormRef)">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import { ComponentInternalInstance } from 'vue';
import { ElForm, FormInstance } from 'element-plus';
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const emits = defineEmits(['submitCallback', 'cancelCallback']);
const props = defineProps({
  title: {
    type: String,
    default: '提示'
  }
});
const ruleFormRef = ref<FormInstance>();
//遮罩层
const loading = ref(true);
const visible = ref(false);
const buttonDisabled = ref(true);
const form = ref<Record<string, any>>({
  message: undefined,
  messageType: ['1']
});
const rules = reactive<Record<string, any>>({
  messageType: [
    {
      required: true,
      message: '请选择消息提醒',
      trigger: 'change'
    }
  ],
  message: [
    {
      required: true,
      message: '请输入消息内容',
      trigger: 'blur'
    }
  ]
});
//确认
//打开弹窗
const open = async () => {
  reset();
  visible.value = true;
  loading.value = false;
  buttonDisabled.value = false;
};
//关闭弹窗
const close = async () => {
  reset();
  visible.value = false;
};
const submit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return;
  await formEl.validate((valid, fields) => {
    if (valid) {
      emits('submitCallback', form.value);
    }
  });
};
//取消
const cancel = async () => {
  visible.value = false;
  buttonDisabled.value = false;
  emits('cancelCallback');
};
//重置
const reset = async () => {
  form.value.taskIdList = [];
  form.value.message = '';
  form.value.messageType = ['1'];
};
/**
 * 对外暴露子组件方法
 */
defineExpose({
  open,
  close
});
</script>
