<!--
  标题：         ConnectorRegisterProgress.vue
  功能：         连接器注册审批进度（申请记录）
  当前版本：     1.1
  开发信息：     Created by  姚磊 on 2026-07-26
  修改记录：     7-26 姚磊 接口联调
                7-31 姚磊 组件调整
                8-14 姚磊 applyType=1 展示详情只读弹窗
                9-15 姚磊 审批组件替换
 -->
<template>
  <div v-loading="loading" class="detail-page-layout connector-progress-page">
    <div class="detail-page-body">
      <div class="progress-panel">
        <div class="progress-main">
          <img :src="statusIllustration" class="progress-illustration" alt="" />
          <h2 class="progress-title">{{ statusTitle }}</h2>
          <p v-if="statusSubtitle" class="progress-subtitle">{{ statusSubtitle }}</p>
        </div>

        <div class="progress-steps-wrapper">
          <!-- <div class="progress-steps-title">审批记录</div> -->
          <ProgressSteps :steps="progressSteps" empty-text="暂无审批记录" />
        </div>

        <div class="progress-actions">
          <el-button type="primary" plain @click="handleBack">{{ CONNECTOR_PROGRESS_COPY.back }}</el-button>
          <el-button v-if="showCancel" type="primary" :loading="actionLoading" @click="handleCancel">撤销</el-button>
          <el-button v-if="showResubmit" type="primary" @click="handleResubmit">重新认证</el-button>
          <el-button v-if="showDetail" type="primary" @click="handleDetail">详情</el-button>
        </div>
      </div>
    </div>
  </div>

  <ConnectorApplyDetailDialog ref="detailDialogRef" />
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import ProgressSteps from '@/components/ProgressSteps/index.vue';
import type { ProgressStepItem } from '@/components/ProgressSteps/types';
import approvalBgIcon from '@/assets/images/approvelBgIcon.png';
import approveFailIcon from '@/assets/images/approveFail.png';
import { cancelConnectorAuth, getConnectorRegisterProgress, getCurrentUserIdentity } from '@/api/userCenter/myIdentity';
import { CONNECTOR_PROGRESS_COPY, saveConnectorResubmitDraft, type ConnectorRegisterProgressVO } from '@/api/userCenter/myIdentity/types';
import ConnectorApplyDetailDialog from './ConnectorApplyDetailDialog.vue';

const route = useRoute();
const router = useRouter();

const loading = ref(false);
const actionLoading = ref(false);
const detail = ref<ConnectorRegisterProgressVO | null>(null);
const detailDialogRef = ref<InstanceType<typeof ConnectorApplyDetailDialog>>();

const connectorId = computed(() => {
  const fromQuery = route.query.connectorId;
  const fromParams = route.params.connectorId;
  return (fromQuery || fromParams || '') as string | number;
});

/** 审核状态（字典 wf_business_status） */
const overallApprovalStatus = computed(() => String(detail.value?.overallApprovalStatus || '').toLowerCase());
/** waiting：返回+撤销；back：返回+重新认证；其余仅返回 */
const showCancel = computed(() => overallApprovalStatus.value === 'waiting');
const showResubmit = computed(() => overallApprovalStatus.value === 'back');
/** applyType=1 更新申请：展示详情 */
const showDetail = computed(() => String(detail.value?.applyType ?? '') === '1');

/** 进度节点 → ProgressSteps：接口已按正序返回，直接展示 */
const progressSteps = computed<ProgressStepItem[]>(() => {
  const nodes = detail.value?.progress?.nodes || [];
  return nodes.map((node) => ({
    label: node.nodeName || '-',
    time: node.finishTime || '',
    statusText: node.statusText || '',
    message: node.message ?? undefined,
    status: node.status,
    key: node.nodeCode
  }));
});

const isRejected = computed(() => {
  const nodes = detail.value?.progress?.nodes || [];
  if (nodes.some((n) => n.status === 'back')) return true;
  const status = String(detail.value?.overallApprovalStatus || detail.value?.progress?.flowStatus || '').toLowerCase();
  return ['back', 'rejected', 'reject', 'refuse', 'refused'].includes(status);
});

const statusIllustration = computed(() => (isRejected.value ? approveFailIcon : approvalBgIcon));

// 主标题优先 statusSubtitle，其次 statusTitle，再回退默认文案
const statusTitle = computed(
  () =>
    detail.value?.statusSubtitle ||
    detail.value?.statusTitle ||
    (isRejected.value ? CONNECTOR_PROGRESS_COPY.rejected : CONNECTOR_PROGRESS_COPY.waiting)
);

const statusSubtitle = computed(() => (detail.value?.statusSubtitle ? detail.value.statusTitle || '' : ''));

const handleBack = () => {
  router.push('/userMyIdentity');
};

const loadProgress = async () => {
  if (!connectorId.value) {
    ElMessage.warning(CONNECTOR_PROGRESS_COPY.missingId);
    return;
  }
  loading.value = true;
  try {
    const res = await getConnectorRegisterProgress(connectorId.value);
    detail.value = (res?.data ?? res ?? null) as ConnectorRegisterProgressVO | null;
  } catch {
    // 错误已由全局拦截器处理
  } finally {
    loading.value = false;
  }
};

/** 撤销：工作流 businessId 取进度接口 applyId */
const handleCancel = async () => {
  const applyId = detail.value?.applyId;
  if (applyId == null || applyId === '') {
    ElMessage.warning('缺少申请单标识');
    return;
  }
  actionLoading.value = true;
  try {
    await cancelConnectorAuth(applyId);
    ElMessage.success('撤销成功');
    await loadProgress();
  } catch {
    // 错误已由全局拦截器处理
  } finally {
    actionLoading.value = false;
  }
};

/** 重新认证：主体类型取 user/identity 的 subjectCategory，与首页“去注册”一致 */
const handleResubmit = async () => {
  const connector = detail.value?.connector;
  if (!connector) {
    ElMessage.warning('未找到可重新认证的连接器信息');
    return;
  }
  // 驳回后重新认证需携带原连接器 ID：接口 connector 未返回时兜底取路由上的 connectorId
  const fallbackConnectorId = connectorId.value;
  saveConnectorResubmitDraft({
    ...connector,
    connectorId: connector.connectorId ?? (fallbackConnectorId === '' ? undefined : fallbackConnectorId)
  });
  const res = await getCurrentUserIdentity();
  const subjectCategory = String(res.data?.subjectCategory ?? '');
  if (subjectCategory === '1') {
    router.push('/userMyIdentity/companyRegisterConnector');
    return;
  }
  router.push('/userMyIdentity/registerConnector');
};

/** 详情：只读弹窗，取进度接口的 connectorId 调 GET /connConnector/{connectorId} */
const handleDetail = () => {
  const targetConnectorId = detail.value?.connectorId ?? connectorId.value;
  if (targetConnectorId == null || targetConnectorId === '') {
    ElMessage.warning('缺少连接器标识');
    return;
  }
  detailDialogRef.value?.openByConnectorId(targetConnectorId);
};

onMounted(loadProgress);
</script>

<style scoped lang="scss">
.progress-panel {
  position: relative;
  flex: 1;
  min-height: 0;
  width: 100%;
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

.progress-steps-title {
  margin-bottom: 16px;
  color: #303133;
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
  text-align: center;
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

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}
</style>
