<!--
  标题：         DigitalContractDetailTest.vue
  功能：         数字合约详情组件测试页面
  说明：         用于测试和展示数字合约详情组件的使用方式
  当前版本：     1.0
  创建信息：     Created by AI on 2026-07-31
 -->
<template>
  <div class="digital-contract-test">
    <DigitalContractDetail :contractNo="contractNo" @back="handleBack" @load-success="handleLoadSuccess" @load-error="handleLoadError">
      <!-- 可选：自定义操作按钮 -->
      <template #actions>
        <div class="custom-actions">
          <el-button type="primary" @click="handleApprove">审核通过</el-button>
          <el-button @click="handleReject">驳回</el-button>
        </div>
      </template>
    </DigitalContractDetail>
  </div>
</template>

<script setup lang="ts" name="DigitalContractDetailTest">
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import DigitalContractDetail from '@/components/DigitalContractDetail/index.vue';
import type { TraderOrderContractVo } from '@/api/digitalContract/types';

const router = useRouter();
const route = useRoute();

// 从路由参数中获取合约标识
const contractNo = ref((route.params.contractNo as string) || 'CTR-20260729-094122');

// 返回按钮点击事件
const handleBack = () => {
  router.back();
};

// 数据加载成功事件
const handleLoadSuccess = (data: TraderOrderContractVo) => {
  console.log('数字合约数据加载成功:', data);
  ElMessage.success('数字合约数据加载成功');
};

// 数据加载失败事件
const handleLoadError = (error: any) => {
  console.error('数字合约数据加载失败:', error);
};

// 审核通过
const handleApprove = () => {
  ElMessage.success('审核通过');
};

// 驳回
const handleReject = () => {
  ElMessage.warning('已驳回');
};
</script>

<style scoped lang="scss">
.digital-contract-test {
  min-height: 100vh;
  // background: #f5f5f5;
}

.custom-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  padding: 20px;
  background: #fff;
  border-radius: 8px;
  margin-top: 13px;
}
</style>
