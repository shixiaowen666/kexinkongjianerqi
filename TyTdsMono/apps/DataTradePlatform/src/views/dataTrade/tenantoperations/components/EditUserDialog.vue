<!--
  标题：      EditUserDialog.vue
  功能：      租户详情-编辑用户
  说明：      编辑用户基本资料、角色和启用状态
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-04
  修改记录：
  修改人：        anran
  修改时间：      2026-08-04
  修改内容：      从租户详情页拆分编辑用户弹窗
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <el-dialog v-model="visible" title="编辑用户" width="460px" class="edit-user-dialog" destroy-on-close>
    <el-form ref="editFormRef" :model="editForm" :rules="editRules" label-position="top" class="edit-user-form">
      <el-form-item label="用户名" prop="nickName">
        <el-input v-model="editForm.nickName" placeholder="请输入用户名" disabled />
      </el-form-item>
      <el-form-item label="手机号" prop="phonenumber">
        <el-input v-model="editForm.phonenumber" placeholder="请输入手机号" />
      </el-form-item>
      <el-form-item label="邮箱" prop="email">
        <el-input v-model="editForm.email" placeholder="请输入邮箱" />
      </el-form-item>
      <el-form-item label="角色" prop="roleKeys">
        <el-select v-model="selectedRole" placeholder="请选择角色" class="edit-field">
          <el-option v-for="option in roleOptions" :key="option.value" :label="option.label" :value="option.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="editForm.status">
          <el-radio value="0">启用</el-radio>
          <el-radio value="1">停用</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="edit-dialog-footer">
        <el-button type="primary" plain class="cancel-button" @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">确认修改</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="EditUserDialog">
import { computed, reactive, ref, watch } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import type { TenantUserEditDto, TenantUserListVo } from '@/api/dataTrade/tenantOperations';

// 弹窗显隐由父级控制，当前用户由父级传入并在保存时回传修改结果。
const props = defineProps<{
  modelValue: boolean;
  user: TenantUserListVo | null;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  saved: [value: TenantUserEditDto];
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const editFormRef = ref<FormInstance>();
const submitting = ref(false);
// 角色选项待角色接口接入后补充。
const roleOptions: Array<{ label: string; value: string }> = [];
const editForm = reactive<TenantUserEditDto>({
  userId: 0,
  nickName: '',
  phonenumber: '',
  email: '',
  roleKeys: [],
  status: '0'
});
const selectedRole = computed({
  get: () => editForm.roleKeys[0] || '',
  set: (value: string) => {
    editForm.roleKeys = value ? [value] : [];
  }
});
/** 编辑表单校验规则 */
const editRules: FormRules = {
  nickName: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  phonenumber: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }
  ]
};

// 切换编辑行时同步表单，保证弹窗打开时展示当前用户数据。
watch(
  () => props.user,
  (user) => {
    if (user) {
      Object.assign(editForm, {
        userId: user.userId,
        nickName: user.displayName,
        phonenumber: user.phonenumber,
        email: user.email,
        roleKeys: [],
        status: user.status || '0'
      });
    }
  },
  { immediate: true }
);

// 校验通过后只向父级提交表单数据，实际列表更新由用户管理 Tab 负责。
const submit = async () => {
  const valid = await editFormRef.value?.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    emit('saved', { ...editForm, roleKeys: [...editForm.roleKeys] });
    visible.value = false;
  } finally {
    submitting.value = false;
  }
};
</script>

<style lang="scss" scoped>
.edit-user-dialog {
  :deep(.el-dialog__header) {
    margin-right: 0;
    padding: 16px 20px;
    border-bottom: 1px solid #f0f0f0;
  }

  :deep(.el-dialog__title) {
    color: #222;
    font-size: 14px;
    font-weight: 600;
  }

  :deep(.el-dialog__body) {
    padding: 18px 24px 8px;
  }

  :deep(.el-dialog__footer) {
    padding: 8px 24px 18px;
  }
}

.edit-user-form {
  :deep(.el-form-item) {
    margin-bottom: 14px;
  }

  :deep(.el-form-item__label) {
    height: 20px;
    margin-bottom: 4px;
    color: #333;
    font-size: 14px;
    line-height: 20px;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: 34px;
    border-radius: 4px;
    box-shadow: 0 0 0 1px #dcdfe6 inset;
  }
}

.edit-field {
  width: 100%;
}

.edit-dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.cancel-button {
  color: #1677ff;
  border-color: #8ab9ff;
}
</style>
