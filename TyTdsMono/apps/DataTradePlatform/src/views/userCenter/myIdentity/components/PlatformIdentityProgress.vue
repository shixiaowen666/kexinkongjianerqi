<!--
  标题：         PlatformIdentityProgress.vue
  功能：         交易平台身份开通申请进度
  说明：         使用横向 ProgressSteps，节点取自 identity.progress.nodes
  当前版本：     1.0
  创建信息：     Created by 姚磊 on 2026-10-12
-->
<template>
  <div v-loading="loading" class="platform-progress-page">
    <div class="progress-panel">
      <div class="progress-main">
        <img :src="approvalBgIcon" class="progress-illustration" alt="" />
        <h2 class="progress-title">{{ statusTitle }}</h2>
        <p v-if="identityName" class="progress-subtitle">{{ identityName }}</p>
      </div>

      <div class="progress-steps-wrapper">
        <ProgressSteps :steps="progressSteps" empty-text="暂无审批记录" />
      </div>

      <div class="progress-actions">
        <el-button type="primary" plain @click="handleBack">返回</el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="PlatformIdentityProgress">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import ProgressSteps from '@/components/ProgressSteps/index.vue';
import type { ProgressStepItem } from '@/components/ProgressSteps/types';
import approvalBgIcon from '@/assets/images/approvelBgIcon.png';
import { getCurrentUserIdentity } from '@/api/userCenter/myIdentity';
import type { PlatformIdentityProgressVO, PlatformIdentityVO } from '@/api/userCenter/myIdentity/types';
import { resolvePlatformIdentityType } from '@/api/userCenter/myIdentity/types';

const route = useRoute();
const router = useRouter();

const loading = ref(false);
const identityName = ref('');
const progress = ref<PlatformIdentityProgressVO | null>(null);

const identityTypeQuery = computed(() => String(route.query.identityType || '').toLowerCase());

const statusTitle = computed(() => progress.value?.flowText || '审核中');

/** progress.nodes → 横向审批步骤 */
const progressSteps = computed<ProgressStepItem[]>(() => {
  const nodes = progress.value?.nodes || [];
  return nodes.map((node) => ({
    label: node.nodeName || '-',
    time: node.finishTime || '',
    statusText: node.statusText || '',
    message: node.message ?? undefined,
    status: node.status,
    key: node.nodeCode || node.nodeName
  }));
});

const handleBack = () => {
  router.push('/userMyIdentity');
};

const loadProgress = async () => {
  if (!identityTypeQuery.value) {
    ElMessage.warning('缺少身份类型');
    return;
  }
  loading.value = true;
  try {
    const res = await getCurrentUserIdentity();
    const list = (res.data?.platformIdentities ?? []) as PlatformIdentityVO[];
    const target =
      list.find((item) => resolvePlatformIdentityType(item) === identityTypeQuery.value) ||
      list.find((item) => String(item.identityType || '').toLowerCase() === identityTypeQuery.value);
    if (!target) {
      ElMessage.warning('未找到对应身份申请进度');
      progress.value = null;
      identityName.value = '';
      return;
    }
    identityName.value = target.identityName || '';
    progress.value = target.progress ?? null;
  } catch {
    progress.value = null;
  } finally {
    loading.value = false;
  }
};

onMounted(loadProgress);
</script>

<style scoped lang="scss">
.platform-progress-page {
  min-height: 100%;
  padding: 16px 20px;
  box-sizing: border-box;
  background-color: #f5f7fa;
}

.progress-panel {
  position: relative;
  min-height: calc(100vh - 140px);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  padding: 80px 22px 88px;
  box-sizing: border-box;
  background: #fff;
  border-radius: 8px;
}

.progress-main {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 48px;
  text-align: center;
}

.progress-illustration {
  width: 200px;
  height: auto;
  margin-bottom: 37px;
  object-fit: contain;
}

.progress-title {
  margin: 0 0 29px;
  color: #303133;
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
}

.progress-subtitle {
  margin: 0;
  color: #909399;
  font-size: 14px;
  line-height: 22px;
}

.progress-steps-wrapper {
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
  max-width: 960px;
  margin: 0 auto;
  padding: 0 8px;
  box-sizing: border-box;
}

.progress-actions {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 24px;
  position: absolute;
  right: 0;
  bottom: 18px;
  left: 0;
  width: 100%;
  box-sizing: border-box;

  :deep(.el-button) {
    width: auto;
    min-width: 76px;
    height: 36px;
    margin-left: 0;
    padding: 0 16px;
    border-radius: 4px;
    font-size: 16px;
  }
}
</style>
