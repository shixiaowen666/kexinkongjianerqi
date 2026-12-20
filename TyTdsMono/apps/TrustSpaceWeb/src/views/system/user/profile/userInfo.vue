<!--
  标题：         userInfo.vue
  功能：         个人中心基本资料表单
  修改记录：
  -  2026-12-10：支持 readonly 仅查看
-->
<template>
  <el-form ref="userRef" :model="userForm" :rules="readonly ? undefined : rules" label-width="80px">
    <el-form-item label="用户昵称" prop="nickName">
      <el-input v-model="userForm.nickName" maxlength="30" :disabled="readonly" />
    </el-form-item>
    <el-form-item label="手机号码" prop="phonenumber">
      <el-input v-model="userForm.phonenumber" maxlength="11" :disabled="readonly" />
    </el-form-item>
    <el-form-item label="邮箱" prop="email">
      <el-input v-model="userForm.email" maxlength="50" :disabled="readonly" />
    </el-form-item>
    <el-form-item label="性别">
      <span v-if="readonly" class="profile-readonly-text">{{ sexLabel }}</span>
      <el-radio-group v-else v-model="userForm.sex">
        <el-radio v-for="dict in sys_user_sex" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
      </el-radio-group>
    </el-form-item>
    <el-form-item>
      <el-button v-if="!readonly" type="primary" @click="submit">保存</el-button>
      <el-button type="primary" plain @click="close">关闭</el-button>
    </el-form-item>
  </el-form>
</template>

<script setup lang="ts">
import { updateUserProfile } from '@/api/system/user';
import { propTypes } from '@/utils/propTypes';
import { selectDictLabel } from '@/utils/ruoyi';

const props = defineProps({
  user: propTypes.any.isRequired,
  /** 仅查看，不可编辑（基础支撑个人中心） */
  readonly: propTypes.bool.def(false)
});
const userForm = computed(() => props.user);

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_user_sex } = toRefs<any>(proxy?.useDict('sys_user_sex'));

const sexLabel = computed(() => {
  const sex = String(userForm.value?.sex ?? '');
  if (!sex) return '无';
  return selectDictLabel(sys_user_sex.value || [], sex) || '无';
});
const userRef = ref<ElFormInstance>();
const rule: ElFormRules = {
  nickName: [{ required: true, message: '用户昵称不能为空', trigger: 'blur' }],
  email: [
    { required: true, message: '邮箱地址不能为空', trigger: 'blur' },
    {
      type: 'email',
      message: '请输入正确的邮箱地址',
      trigger: ['blur', 'change']
    }
  ],
  phonenumber: [
    {
      required: true,
      message: '手机号码不能为空',
      trigger: 'blur'
    },
    { pattern: /^1[3456789][0-9]\d{8}$/, message: '请输入正确的手机号码', trigger: 'blur' }
  ]
};
const rules = ref<ElFormRules>(rule);

/** 提交按钮 */
const submit = () => {
  userRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      await updateUserProfile(props.user);
      proxy?.$modal.msgSuccess('修改成功');
    }
  });
};
/** 关闭按钮 */
const close = () => {
  proxy?.$tab.closePage();
};
</script>

<style scoped lang="scss">
.profile-readonly-text {
  color: var(--el-text-color-regular);
  line-height: 32px;
}
</style>
