<!--
  标题：      approvalStatus/index.vue
  功能：      主体认证审批状态页
  说明：      提交认证申请后的等待/驳回页，展示审批节点进度与操作入口。
                 对应流程：个人/企业向导最后一步提交成功 → 本页（pending）；驳回 → 重新认证；审批中 → 撤销。
                 关键依赖：GET /personAuthApply/mine、withdrawPersonAuthApply；
                 ProgressSteps、utils 草稿/重新认证/审批状态解析。
                 业务规则：进入时拉 mine 并 saveVerificationDraftFromMine 便于再次进入向导回填；
                 驳回主按钮走 reAuth 并 enableVerificationWizardAccess；撤销后回 placeholder 且保留草稿。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27
  修改记录：
    - 2026-09-09：去掉固定高度与 overflow:hidden，矮屏可滚动；底栏改为文档流避免裁切
    - 2026-09-09：keep-alive 复用时 onActivated 重新拉 mine /user/status，避免驳回再提交仍展示旧态
    - 2026-09-23：撤回弹窗「取消」按钮样式对齐页面「返回登录」（plain + 主色描边）（修改人：郭旭东）
    - 2026-12-01：「返回登录」改为 4A 退出（GET /auth/uam/logout）并跳转统一认证，不再走 /auth/logout 与 /login（修改人：yaolei）
-->
<template>
  <div class="verification-approval-status">
    <div class="verification-approval-status__inner">
      <div v-loading="loading" class="approval-status-panel">
        <div class="approval-status-main">
          <img :src="statusIllustration" class="approval-illustration" alt="" />
          <h2 class="approval-title">{{ statusTitle }}</h2>
          <p v-if="showSubtitle" class="approval-subtitle">{{ statusSubtitle }}</p>
        </div>

        <div class="approval-status-progress">
          <ProgressSteps :steps="progressSteps" />
        </div>

        <div class="approval-status-actions">
          <el-button plain @click="handleBackLogin">返回登录</el-button>
          <el-button type="primary" :loading="actionLoading" @click="handlePrimaryAction">
            {{ isRejected ? '重新认证' : '撤销' }}
          </el-button>
        </div>
      </div>
    </div>

    <el-dialog
      v-model="withdrawDialogVisible"
      title="撤回认证申请"
      width="480px"
      class="withdraw-auth-dialog"
      append-to-body
      :close-on-click-modal="false"
      @closed="resetWithdrawForm"
    >
      <p class="withdraw-dialog-tip">确定撤回当前认证申请吗？撤回后可重新提交认证。</p>
      <el-form label-position="top">
        <el-form-item label="撤回原因">
          <el-input v-model="withdrawReason" type="textarea" :rows="4" maxlength="200" show-word-limit placeholder="请输入撤回原因（选填）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button plain @click="withdrawDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="actionLoading" @click="confirmWithdraw">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="VerificationApprovalStatus">
import { to as tos } from 'await-to-js';
import { ElMessage } from 'element-plus';
import { getMyPersonAuthApply, withdrawPersonAuthApply } from '@/api/accountVerification';
import { ENROLL_TYPE } from '@/api/accountVerification/types';
import type { PersonAuthApplyMineVO, VerificationApprovalStatus } from '@/api/accountVerification/types';
import approvalBgIcon from '@/assets/images/approvelBgIcon.png';
import approveFailIcon from '@/assets/images/approveFail.png';
import { logoutByUam } from '@/api/login';
import { usePermissionStore } from '@/store/modules/permission';
import { useUserStore } from '@/store/modules/user';
import { VERIFICATION_PLACEHOLDER_PATH, useSubjectIdentityStore } from '@/store/modules/subjectIdentity';
import { syncSubjectIdentityStatus } from '@/utils/subjectIdentity';
import ProgressSteps from '@/components/ProgressSteps/index.vue';
import type { ProgressStepItem } from '@/components/ProgressSteps/types';
import { resolvePersonAuthApprovalStatus } from '@/utils/accountVerification/personAuthApproval';
import { canReAuthenticate, resolveReAuthVerificationPath } from '@/utils/accountVerification/reAuthVerification';
import { resolveVerificationAuthType, saveVerificationDraftFromMine } from '@/utils/accountVerification/verificationDraftStorage';

const route = useRoute();
const router = useRouter();
const subjectStore = useSubjectIdentityStore();
const userStore = useUserStore();
const permissionStore = usePermissionStore();

const loading = ref(false);
const actionLoading = ref(false);
const withdrawDialogVisible = ref(false);
const withdrawReason = ref('');
const applyDetail = ref<PersonAuthApplyMineVO | null>(null);

/** 拉取当前用户最新认证申请，成功则同步本地草稿（ossId、表单字段等）供重新认证回填 */
const fetchApprovalProgress = async () => {
  loading.value = true;
  const [[err, res]] = await Promise.all([tos(getMyPersonAuthApply()), syncSubjectIdentityStatus()]);
  if (!err && res?.data) {
    applyDetail.value = res.data;
    saveVerificationDraftFromMine(res.data);
  }
  loading.value = false;
};

/**
 * keep-alive 会缓存本页：驳回 → 重新认证 → 再提交回来时只会 onActivated，不会再次 onMounted。
 * 首次挂载时 onMounted + onActivated 都会触发，用标记避免重复请求。
 */
const isFirstActivation = ref(true);

const refreshApprovalPage = () => {
  void fetchApprovalProgress();
};

onMounted(() => {
  refreshApprovalPage();
});

onActivated(() => {
  if (isFirstActivation.value) {
    isFirstActivation.value = false;
    return;
  }
  refreshApprovalPage();
});

/** 审批节点 → ProgressSteps 入参 */
const progressSteps = computed<ProgressStepItem[]>(() =>
  (applyDetail.value?.progress?.nodes ?? []).map((node) => ({
    label: node.nodeName || '-',
    time: node.finishTime || '',
    statusText: node.statusText || '',
    message: node.status === 'back' ? node.message || '' : '',
    status: node.status,
    key: node.nodeCode || undefined
  }))
);

/**
 * 页面展示态：优先接口 statusTitle/status；无数据时退到 query 或 store.enrollType。
 * enrollType 与 ENROLL_TYPE.REJECTED 对齐时视为驳回。
 */
const approvalStatus = computed<VerificationApprovalStatus>(() => {
  if (applyDetail.value) {
    return resolvePersonAuthApprovalStatus(applyDetail.value);
  }
  const queryStatus = route.query.approvalStatus;
  if (queryStatus === 'rejected' || queryStatus === 'approved' || queryStatus === 'pending') {
    return queryStatus;
  }
  if (subjectStore.enrollType === ENROLL_TYPE.REJECTED) {
    return 'rejected';
  }
  return 'pending';
});

const isRejected = computed(() => approvalStatus.value === 'rejected' || subjectStore.enrollType === ENROLL_TYPE.REJECTED);

const statusIllustration = computed(() => (isRejected.value ? approveFailIcon : approvalBgIcon));

const statusTitle = computed(() => {
  if (applyDetail.value?.statusTitle) {
    return applyDetail.value.statusTitle;
  }
  if (isRejected.value) {
    return '认证申请已驳回';
  }
  return '请等待功能节点审批';
});

const statusSubtitle = computed(() => applyDetail.value?.statusSubtitle ?? '');

/** 驳回时展示驳回原因；非驳回时展示固定副文案 */
const showSubtitle = computed(() => Boolean(statusSubtitle.value));

/**
 * 驳回后带草稿进入对应个人/企业向导。
 * 必须先 enableVerificationWizardAccess，否则路由守卫会把向导页拦回审批页（表现为按钮无反应）。
 */
const navigateToVerificationPage = async (detail: PersonAuthApplyMineVO) => {
  const targetPath = resolveReAuthVerificationPath(detail);
  subjectStore.selectAuthType(resolveVerificationAuthType(detail));
  subjectStore.enableVerificationWizardAccess();
  await router.push(targetPath);
};

/**
 * 返回登录：4A 退出（与顶栏注销一致）
 * GET /auth/uam/logout → clearSession；有 url 跳 4A，否则回站点根由门禁拉 entry 登录
 */
const handleBackLogin = async () => {
  let jumpUrl = '';
  try {
    const res: any = await logoutByUam();
    jumpUrl = res?.data?.url || res?.url || '';
  } catch {
    /* 接口失败仍清本地 */
  }
  userStore.clearSession();
  permissionStore.resetRouteLoadState();
  if (jumpUrl) {
    window.location.href = jumpUrl;
    return;
  }
  window.location.href = `${window.location.origin}/`;
};

/** 主按钮：驳回走重新认证，否则打开撤销弹窗 */
const handlePrimaryAction = async () => {
  if (isRejected.value) {
    await handleReAuthenticate();
    return;
  }
  await handleWithdraw();
};

/** 重新认证：校验 mine 数据 → 开向导权限 → 跳个人/企业填表页（草稿已在进入本页时写入 session） */
const handleReAuthenticate = async () => {
  const detail = applyDetail.value;
  if (!detail || !canReAuthenticate(detail)) {
    ElMessage.warning('未找到可重新认证的申请数据，请刷新页面后重试');
    return;
  }

  actionLoading.value = true;
  try {
    await navigateToVerificationPage(detail);
  } finally {
    actionLoading.value = false;
  }
};

const handleWithdraw = () => {
  if (!applyDetail.value?.businessId) {
    ElMessage.warning('未找到可撤销的认证申请');
    return;
  }
  withdrawDialogVisible.value = true;
};

const resetWithdrawForm = () => {
  withdrawReason.value = '';
};

const confirmWithdraw = async () => {
  const businessId = applyDetail.value?.businessId;
  if (!businessId) {
    ElMessage.warning('未找到可撤销的认证申请');
    return;
  }

  actionLoading.value = true;
  const [err] = await tos(
    withdrawPersonAuthApply({
      businessId,
      message: withdrawReason.value.trim() || undefined
    })
  );
  actionLoading.value = false;
  if (err) {
    return;
  }

  withdrawDialogVisible.value = false;
  ElMessage.success('撤销成功');
  // 撤回后保留审批页已缓存的申请草稿，便于再次进入认证向导时回填文件与表单
  if (applyDetail.value) {
    saveVerificationDraftFromMine(applyDetail.value);
  }
  await syncSubjectIdentityStatus();
  // 回到类型选择页，用户可重新选个人/企业并进入向导
  await router.replace(VERIFICATION_PLACEHOLDER_PATH);
};
</script>

<style lang="scss" scoped>
@use '@/assets/styles/accountVerification/layout.scss' as verificationLayout;

.verification-approval-status {
  /* 仅用 min-height 铺满视口；内容超高时由 app-main 滚动 */
  min-height: calc(100vh - var(--header-height, 50px));
  @include verificationLayout.verification-page-shell;
  display: flex;
  flex-direction: column;
}

.verification-approval-status__inner {
  flex: 1;
  display: flex;
  flex-direction: column;
  @include verificationLayout.verification-content-inner;
}

.approval-status-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  width: 100%;
  padding: 48px 22px 24px;
  box-sizing: border-box;
  @include verificationLayout.verification-panel;
}

.approval-status-main {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 48px;
  text-align: center;
}

.approval-status-progress {
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
  padding: 0 8px;
  box-sizing: border-box;
}

.approval-illustration {
  width: 200px;
  height: auto;
  margin-bottom: 37px;
  object-fit: contain;
}

.approval-title {
  margin: 0 0 29px;
  color: #303133;
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
}

.approval-subtitle {
  margin: 0;
  color: #909399;
  font-size: 14px;
  line-height: 22px;
}

.approval-status-actions {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 24px;
  flex-shrink: 0;
  width: 100%;
  margin-top: auto;
  padding-top: 32px;
  box-sizing: border-box;

  :deep(.el-button) {
    width: auto;
    min-width: 76px;
    height: 36px;
    min-height: 36px;
    margin-left: 0;
    padding: 0 16px;
    border-radius: 4px;
    font-size: 16px;
    font-weight: 500;
    line-height: 1;
    box-shadow: none;
  }

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }

  :deep(.el-button--primary:not(.is-plain)) {
    background-color: #177fff;
    border-color: #177fff;
    color: #fff;

    &:hover,
    &:focus {
      background-color: #4096ff;
      border-color: #4096ff;
      color: #fff;
    }
  }

  :deep(.el-button.is-plain) {
    background-color: #fff;
    border-color: #177fff;
    color: #177fff;

    &:hover,
    &:focus {
      background-color: #ecf5ff;
      border-color: #177fff;
      color: #177fff;
    }
  }
}

.withdraw-dialog-tip {
  margin: 0 0 16px;
  color: #606266;
  font-size: 14px;
  line-height: 22px;
}

@media (max-width: verificationLayout.$verification-breakpoint) {
  .approval-status-panel {
    padding: 32px 16px 24px;
  }

  .approval-status-main {
    margin-bottom: 32px;
  }

  .approval-status-progress {
    padding: 0;
  }

  .approval-illustration {
    width: 160px;
    margin-bottom: 24px;
  }
}

@media (max-height: 720px) {
  .approval-status-main {
    margin-bottom: 24px;
  }

  .approval-illustration {
    width: 140px;
    margin-bottom: 16px;
  }

  .approval-status-actions {
    padding-top: 20px;
  }
}
</style>

<!-- 弹窗 append-to-body，需非 scoped 才能作用到「取消」按钮 -->
<style lang="scss">
.withdraw-auth-dialog {
  .el-dialog__footer {
    .el-button.is-plain {
      background-color: #fff;
      border-color: #177fff;
      color: #177fff;

      &:hover,
      &:focus {
        background-color: #ecf5ff;
        border-color: #177fff;
        color: #177fff;
      }
    }

    .el-button--primary:not(.is-plain) {
      background-color: #177fff;
      border-color: #177fff;
      color: #fff;

      &:hover,
      &:focus {
        background-color: #4096ff;
        border-color: #4096ff;
        color: #fff;
      }
    }
  }
}
</style>
