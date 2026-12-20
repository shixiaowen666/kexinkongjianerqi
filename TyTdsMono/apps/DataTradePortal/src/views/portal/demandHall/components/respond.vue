<!--
  标题：         respond.vue
  功能：         需求响应确认弹框
  说明：         确认响应 → 调用接口成功后展示结果弹框
  当前版本：     1.2
  创建信息：     Created by  黄斌斌 on 2026-06-27
  修改记录：
  修改人：        黄斌斌
    -  2026-07-22：改为双弹框交互
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
  -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
-->
<template>
  <div class="demand-respond">
    <!-- 确认响应弹框 -->
    <el-dialog
      v-model="confirmVisible"
      width="480px"
      align-center
      :show-close="true"
      :close-on-click-modal="false"
      class="respond-dialog"
      @close="handleConfirmDialogClose"
    >
      <div class="respond-dialog__body">
        <h2 class="respond-dialog__title">确定响应此需求?</h2>
        <p class="respond-dialog__desc">响应后将不可主动撤销，请确认是否继续。</p>
        <div class="respond-dialog__actions">
          <el-button type="primary" plain class="respond-btn respond-btn--ghost" @click="handleCancel">取消</el-button>
          <el-button class="respond-btn respond-btn--primary" :loading="submitting" @click="handleConfirm">确认响应</el-button>
        </div>
      </div>
    </el-dialog>

    <!-- 响应成功弹框 -->
    <el-dialog
      v-model="successVisible"
      width="480px"
      align-center
      :show-close="true"
      :close-on-click-modal="false"
      class="respond-dialog"
      @close="handleSuccessDialogClose"
    >
      <div class="respond-dialog__body">
        <h2 class="respond-dialog__title">需求已响应</h2>
        <p class="respond-dialog__desc">请前往交易后台提交响应方案，以便需求方及时审阅。</p>
        <div class="respond-dialog__actions">
          <el-button class="respond-btn respond-btn--ghost" @click="handleLater">稍后处理</el-button>
          <el-button class="respond-btn respond-btn--primary" @click="handleGoSubmit">去提交响应方案</el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { respondDemand } from '@/api/portal/demandHall';
import { getToken } from '@/utils/auth';
import { needsAccountVerification, syncSubjectIdentityStatus } from '@/utils/subjectIdentity';
import { jumpToPlatformAuth } from '@/utils/jumpToPlatformAuth';
import { getWorkbenchPlatformUrl } from '@/config/workbenchPlatform';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';

const props = defineProps<{
  demandId?: string | number;
}>();

const emit = defineEmits<{
  success: [];
}>();

const confirmVisible = ref(false);
const successVisible = ref(false);
const submitting = ref(false);
/** 确认成功后切到成功弹框时，跳过 confirm 的 close 重置逻辑 */
const switchingToSuccess = ref(false);
const currentDemandId = ref<string>('');
/** 防重复点击：跳转提交响应方案 */
const jumpingToSubmit = ref(false);

const resetState = () => {
  confirmVisible.value = false;
  successVisible.value = false;
  submitting.value = false;
  switchingToSuccess.value = false;
};

/** 打开确认弹框 */
const open = (id?: string | number) => {
  currentDemandId.value = String(id ?? props.demandId ?? '');
  successVisible.value = false;
  switchingToSuccess.value = false;
  confirmVisible.value = true;
};

// 确认弹框关闭（取消 / 点 X）
const handleConfirmDialogClose = () => {
  // 切换到成功弹框时不要重置，否则会把 successVisible 关掉
  if (switchingToSuccess.value) {
    switchingToSuccess.value = false;
    return;
  }
  if (submitting.value) {
    return;
  }
  resetState();
};

// 成功弹框关闭（点 X）
const handleSuccessDialogClose = () => {
  resetState();
};

// 取消
const handleCancel = () => {
  confirmVisible.value = false;
};

// 确认响应
const handleConfirm = async () => {
  const id = currentDemandId.value || String(props.demandId ?? '');
  if (!id || submitting.value) return;

  submitting.value = true;
  try {
    await respondDemand({ demandId: id });
    switchingToSuccess.value = true;
    confirmVisible.value = false;
    await nextTick();
    successVisible.value = true;
    emit('success');
  } finally {
    submitting.value = false;
  }
};

// 稍后处理
const handleLater = () => {
  successVisible.value = false;
};

// 去提交响应方案
const handleGoSubmit = async () => {
  if (jumpingToSubmit.value) return;

  // 未登录：提示并关闭弹框，不发起跳转
  if (!getToken()) {
    successVisible.value = false;
    ElMessage.warning('请先登录');
    return;
  }

  // 主体身份未同步：先拉取再判断
  if (!useSubjectIdentityStore().statusLoaded) {
    await syncSubjectIdentityStatus();
  }

  // 需要实人认证：引导去认证页
  if (needsAccountVerification()) {
    successVisible.value = false;
    await jumpToPlatformAuth();
    return;
  }

  // 解析数据交易平台地址，跳转至商户中心 - 需求管理列表
  const base = await getWorkbenchPlatformUrl('data-trade');
  if (!base) {
    ElMessage.warning('未配置数据交易平台地址');
    return;
  }

  successVisible.value = false;
  jumpingToSubmit.value = true;
  try {
    const target = `${base.replace(/\/+$/, '')}/merDemandManage`;
    window.open(target, '_blank');
  } finally {
    jumpingToSubmit.value = false;
  }
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.demand-respond {
  display: contents;
  :deep(.el-dialog__header) {
    border-bottom: none !important;
  }
}

.respond-dialog__body {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px 8px;
  text-align: center;
}

.respond-dialog__title {
  margin: 0 0 16px;
  font-size: 22px;
  font-weight: 600;
  color: #262626;
  line-height: 1.4;
}

.respond-dialog__desc {
  margin: 0 0 32px;
  max-width: 360px;
  font-size: 14px;
  font-weight: 400;
  color: #8c8c8c;
  line-height: 1.6;
}

.respond-dialog__actions {
  display: flex;
  justify-content: center;
  gap: 16px;
}

.respond-btn {
  min-width: 120px;
  height: 40px;
  padding: 0 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;

  &--ghost {
    border: none;
    background: #f5f0fd;
    color: #7c32ae;

    &:hover {
      background: #e9dcf4;
    }
  }

  &--primary {
    border: none;
    background: #7c32ae;
    color: #ffffff;

    &:hover {
      background: #5629cb;
    }

    &:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  }
}
</style>

<style lang="scss">
.respond-dialog.el-dialog {
  border-radius: 12px;
  overflow: hidden;

  .el-dialog__header {
    margin: 0;
    padding: 16px 16px 0;
  }

  .el-dialog__body {
    padding: 0 24px 28px;
  }

  .el-dialog__headerbtn {
    top: 16px;
    right: 16px;
    width: 28px;
    height: 28px;
  }
}
</style>
