<!--
  标题：         industryForm.vue
  功能：         合同目录添加、编辑、查看表单（模块私有组件）
  当前版本：     1.2
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：

  修改人：       沈鑫    - 2026-07-21：按规范迁入 components/industryForm.vue
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain -->

<script setup lang="ts">
import { ref, reactive, watch, nextTick } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';

interface FormData {
  id?: number;
  year: string;
  type: string;
  industry: string;
}

type DialogType = 'add' | 'edit' | 'view';

const props = defineProps<{
  modelValue: boolean;
  type: DialogType;
  row?: Partial<FormData>;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void;
  (e: 'confirm', data: FormData): void;
}>();

const dialogVisible = ref(false);
const formRef = ref<FormInstance>();

const formData = reactive<FormData>({
  year: '',
  type: '',
  industry: ''
});

const rules: FormRules = {
  year: [{ required: true, message: '请输入年份', trigger: 'blur' }],
  type: [{ required: true, message: '请输入类型', trigger: 'blur' }],
  industry: [{ required: true, message: '请输入行业', trigger: 'blur' }]
};

const titleMap: Record<DialogType, string> = {
  add: '新增目录',
  edit: '编辑目录',
  view: '目录详情'
};

const isView = () => props.type === 'view';

watch(
  () => props.modelValue,
  (val) => {
    dialogVisible.value = val;
    if (val) {
      nextTick(() => {
        if (props.row) {
          formData.year = props.row.year ?? '';
          formData.type = props.row.type ?? '';
          formData.industry = props.row.industry ?? '';
          if (props.row.id !== undefined) {
            (formData as any).id = props.row.id;
          }
        } else {
          resetForm();
        }
      });
    }
  }
);

watch(dialogVisible, (val) => {
  emit('update:modelValue', val);
});

const resetForm = () => {
  formData.year = '';
  formData.type = '';
  formData.industry = '';
  delete (formData as any).id;
};

const handleClose = () => {
  dialogVisible.value = false;
  resetForm();
  formRef.value?.clearValidate();
};

const handleConfirm = async () => {
  if (isView()) {
    handleClose();
    return;
  }
  await formRef.value?.validate((valid) => {
    if (valid) {
      emit('confirm', { ...formData });
      handleClose();
    }
  });
};
</script>

<template>
  <el-dialog v-model="dialogVisible" :title="titleMap[type]" width="480px" align-center :close-on-click-modal="false" @close="handleClose">
    <el-form ref="formRef" :model="formData" :rules="rules" label-width="80px" class="industry-form" :disabled="isView()">
      <el-form-item label="年份" prop="year">
        <el-input v-model="formData.year" placeholder="请输入年份" clearable />
      </el-form-item>
      <el-form-item label="类型" prop="type">
        <el-input v-model="formData.type" placeholder="请输入类型" clearable />
      </el-form-item>
      <el-form-item label="行业" prop="industry">
        <el-input v-model="formData.industry" placeholder="请输入部门" clearable />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style lang="scss" scoped>
.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding-bottom: 10px;

  .el-button {
    min-width: 80px;
    border-radius: 4px;
  }
}
</style>
