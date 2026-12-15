<!--
  标题：         DigitalContractDetail.vue
  功能：         数字合约详情页面（买方视角）
  说明：         展示数字合约的完整信息,用于买方查看订单关联的数字合约详情
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-07-31
 -->
<template>
  <DigitalContractDetail
    v-if="contractNo"
    :contractNo="contractNo"
    @back="handleBack"
    @load-success="handleLoadSuccess"
    @load-error="handleLoadError"
  />
</template>

<script setup lang="ts" name="UserCenterDigitalContractDetail">
import { ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import DigitalContractDetail from '@/components/DigitalContractDetail/index.vue';
import type { TraderOrderContractVo } from '@/api/digitalContract/types';

const router = useRouter();
const route = useRoute();

// 从路由参数中获取合约标识
const contractNo = ref('');

// 返回按钮点击事件
const handleBack = () => {
  router.back();
};

// 数据加载成功事件
const handleLoadSuccess = (data: TraderOrderContractVo) => {
  console.log('数字合约数据加载成功:', data);
};

// 数据加载失败事件
const handleLoadError = (error: any) => {
  console.error('数字合约数据加载失败:', error);
  ElMessage.error('加载数字合约详情失败');
};

// 组件挂载时初始化
onMounted(() => {
  const paramContractNo = route.params.contractNo as string;
  if (!paramContractNo) {
    ElMessage.error('合约标识不存在');
    router.back();
    return;
  }
  contractNo.value = paramContractNo;
});
</script>

<style scoped lang="scss">
// 无需额外样式，由组件和 Layout 控制
</style>
