<!--
  标题：         approvalButton.vue
  功能：         流程审批操作按钮组件（提交/审批/驳回等）
  当前版本：     1.1
  创建信息：     历史文件，创建信息不详
  修改记录：
  修改人：       沈鑫
  -  2026-11-21：补录文件头信息块；去除提交按钮文字中间空格
-->
<template>
  <div style="display: flex; justify-content: space-between">
    <div>
      <!-- <el-button v-if="submitButtonShow" :loading="props.buttonLoading" type="info" @click="submitForm('draft', mode)">暂存</el-button>
      <el-button v-if="submitButtonShow" :loading="props.buttonLoading" type="primary" @click="submitForm('submit', mode)">提交</el-button>
      <el-button v-if="approvalButtonShow" :loading="props.buttonLoading" type="primary" @click="approvalVerifyOpen">审批</el-button>
      <el-button v-if="props.id && props.status !== 'draft'" type="primary" @click="handleApprovalRecord">流程进度</el-button> -->
      <!-- ruoyi源码 暂不做隐显的逻辑 目前只是用到此模块和按钮 查看相关逻辑 -->
      <el-button class="workflow-toolbar-btn" :loading="props.buttonLoading" type="primary" @click="submitForm('draft', mode)">暂存</el-button>
      <el-button class="workflow-toolbar-btn" :loading="props.buttonLoading" type="primary" @click="submitForm('submit', mode)">提交</el-button>
      <el-button class="workflow-toolbar-btn" :loading="props.buttonLoading" type="primary" @click="approvalVerifyOpen">审批</el-button>
      <el-button class="workflow-toolbar-btn" type="primary" @click="handleApprovalRecord">流程进度</el-button>
      <slot />
    </div>
    <div>
      <el-button class="workflow-toolbar-btn" type="primary" plain style="float: right" @click="goBack()">返回</el-button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { propTypes } from '@/utils/propTypes';
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const props = defineProps({
  status: propTypes.string.def(''),
  pageType: propTypes.string.def(''),
  buttonLoading: propTypes.bool.def(false),
  id: propTypes.string.def('') || propTypes.number.def(),
  mode: propTypes.bool.def(false)
});
const emits = defineEmits(['submitForm', 'approvalVerifyOpen', 'handleApprovalRecord']);
//暂存，提交
const submitForm = async (type, mode) => {
  emits('submitForm', type, mode);
};
//审批
const approvalVerifyOpen = async () => {
  emits('approvalVerifyOpen');
};
//审批记录
const handleApprovalRecord = () => {
  emits('handleApprovalRecord');
};

//校验提交按钮是否显示
const submitButtonShow = computed(() => {
  return (
    props.pageType === 'add' ||
    (props.pageType === 'update' && props.status && (props.status === 'draft' || props.status === 'cancel' || props.status === 'back'))
  );
});

//校验审批按钮是否显示
const approvalButtonShow = computed(() => {
  return props.pageType === 'approval' && props.status && props.status === 'waiting';
});

//返回
const goBack = () => {
  proxy.$tab.closePage(proxy.$route);
  proxy.$router.go(-1);
};
</script>

<style lang="scss" scoped>
/* 覆盖全局操作按钮 36px */
:deep(.workflow-toolbar-btn.el-button) {
  --el-button-size: 32px !important;
  height: 32px !important;
  min-height: 32px !important;
  padding: 0 16px !important;
  line-height: 1 !important;
}
</style>
