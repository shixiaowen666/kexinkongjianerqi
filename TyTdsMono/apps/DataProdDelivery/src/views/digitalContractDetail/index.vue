<!--
  标题：         digitalContractDetail/index.vue
  功能：         数字合约详情页
  说明：         数据产品交付平台；按路由 params.contractNo 展示数字合约详情
  当前版本：     1.0
  创建信息：     Created by 郭旭东 on 2026-09-10
  修改记录：
    - 2026-09-10：从数据交易平台能力迁移，供交付存证等列表跳转使用
-->
<template>
  <DigitalContractDetail
    v-if="contractNo"
    :contract-no="contractNo"
    @back="handleBack"
    @load-error="handleLoadError"
  />
</template>

<script setup lang="ts" name="DigitalContractDetailPage">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import DigitalContractDetail from '@/components/DigitalContractDetail/index.vue';

const router = useRouter();
const route = useRoute();
const contractNo = ref('');

const handleBack = () => {
  router.back();
};

const handleLoadError = () => {
  ElMessage.error('加载数字合约详情失败');
};

onMounted(() => {
  const param = route.params.contractNo;
  const value = decodeURIComponent(String(Array.isArray(param) ? param[0] : param || '').trim());
  if (!value) {
    ElMessage.error('合约标识不存在');
    router.back();
    return;
  }
  contractNo.value = value;
});
</script>
