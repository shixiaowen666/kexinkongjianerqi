<!--
  标题：      placeholder/index.vue
  功能：      主体身份认证选择页
  说明：      认证流程起点：用户尚未选定 personal/enterprise 时展示。
                 对应步骤：不属于向导内某一步，而是进入个人/企业 3 步向导前的分流页。
                 关键依赖：subjectIdentityStore.selectAuthType 写入 authType；
                 路由 INDIVIDUAL_VERIFICATION_PATH / ENTERPRISE_VERIFICATION_PATH。
                 业务规则：审批撤回（approvalStatus）后也会回到此页重新选择；选类型后才允许进入向导。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27
  修改记录：
    - 2026-09-09：去掉固定高度与 overflow:hidden，矮屏可滚动；标题间距与卡片高度随视口自适应
    - 2026-09-17：顶部提示文案改为 14px；认证图标去掉灰底并放大为 100×100
-->
<template>
  <div class="verification-placeholder">
    <div class="verification-placeholder__inner">
      <div class="notice-banner">
        <img src="@/assets/icons/svg/infoTipIcon.svg" class="notice-icon" alt="" />
        <div class="notice-text">
          实名认证直接影响账号和资源的归属，如果企业用户使用个人信息进行实名认证，后续出现人员变动或账号纠纷时，可能会影响企业用户的业务，甚至造成经济损失。在进行实名认证之前，请确认您需要登记的信息是属于个人还是企业。
        </div>
      </div>

      <div class="auth-panel">
        <div class="auth-panel__header">
          <div class="auth-panel__title">主体认证</div>
          <div class="auth-panel__subtitle">主体认证是确认用户身份的第一步</div>
        </div>

        <div class="auth-cards">
          <div class="auth-card">
            <div class="auth-card__icon-wrap">
              <img src="@/assets/icons/svg/IndividualIcon.svg" class="auth-card__icon" alt="" />
            </div>
            <div class="auth-card__content">
              <div class="auth-card__title">个人认证</div>
              <ul class="auth-card__tips">
                <li>请准备好认证操作人本人的身份证件</li>
              </ul>
            </div>
            <el-button type="primary" class="auth-card__btn" @click="handlePersonalAuth">立即认证</el-button>
          </div>

          <div class="auth-card">
            <div class="auth-card__icon-wrap">
              <img src="@/assets/icons/svg/EnterpriseIcon.svg" class="auth-card__icon" alt="" />
            </div>
            <div class="auth-card__content">
              <div class="auth-card__title">企业认证</div>
              <ul class="auth-card__tips">
                <li>请准备好企业证照以及认证操作人本人的身份证件</li>
              </ul>
            </div>
            <el-button type="primary" class="auth-card__btn" @click="handleEnterpriseAuth">立即认证</el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="VerificationPlaceholder">
import { ENTERPRISE_VERIFICATION_PATH, INDIVIDUAL_VERIFICATION_PATH, useSubjectIdentityStore } from '@/store/modules/subjectIdentity';

const router = useRouter();
const subjectIdentityStore = useSubjectIdentityStore();

/** 选定个人主体并进入个人认证向导（3 步） */
const handlePersonalAuth = async () => {
  subjectIdentityStore.selectAuthType('personal');
  // 驳回重认证：取消回选择页后向导卸载曾清放过行标记，选类型时重新打开
  subjectIdentityStore.enableVerificationWizardAccess();
  await router.push(INDIVIDUAL_VERIFICATION_PATH);
};

/** 选定企业主体并进入企业认证向导（3 步：基本信息 / 基础信息 / 身份认证） */
const handleEnterpriseAuth = async () => {
  subjectIdentityStore.selectAuthType('enterprise');
  subjectIdentityStore.enableVerificationWizardAccess();
  await router.push(ENTERPRISE_VERIFICATION_PATH);
};
</script>

<style lang="scss" scoped>
@use '@/assets/styles/accountVerification/layout.scss' as verificationLayout;

.verification-placeholder {
  /* 仅用 min-height 铺满视口；内容超高时由 app-main 滚动，避免 overflow:hidden 裁切 */
  min-height: calc(100vh - var(--header-height, 50px));
  @include verificationLayout.verification-page-shell;
  display: flex;
  flex-direction: column;
}

.verification-placeholder__inner {
  flex: 1;
  display: flex;
  flex-direction: column;
  @include verificationLayout.verification-content-inner;
}

.notice-banner {
  display: flex;
  flex-shrink: 0;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 24px;
  padding: 16px 24px;
  @include verificationLayout.verification-panel;
}

.notice-icon {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  margin-top: 3px;
}

.notice-text {
  margin: 0;
  color: #262626;
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
}

.auth-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: verificationLayout.$verification-panel-padding;
  @include verificationLayout.verification-panel;
}

.auth-panel__header {
  flex-shrink: 0;
  text-align: center;
}

.auth-panel__title {
  /* 矮屏缩小顶部留白，避免把卡片挤出可视区 */
  margin: clamp(24px, 10vh, 100px) 0 8px;
  color: #000;
  font-size: 28px;
  font-weight: 600;
  line-height: 40px;
}

.auth-panel__subtitle {
  margin: 0;
  color: #999;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}

.auth-cards {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: verificationLayout.$verification-card-gap;
  flex-wrap: wrap;
  padding: 24px 0 16px;
  box-sizing: border-box;
}

.auth-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: verificationLayout.$verification-card-min-width;
  max-width: 100%;
  height: auto;
  min-height: clamp(280px, 45vh, 405px);
  padding: 32px 24px 40px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #fcfdff;
  text-align: center;
  box-sizing: border-box;
}

.auth-card__icon-wrap {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 100px;
  height: 100px;
  margin-bottom: 20px;
}

.auth-card__icon {
  width: 100px;
  height: 100px;
  object-fit: contain;
}

.auth-card__content {
  flex: 1;
  width: 100%;
  min-width: 0;
  margin-bottom: 24px;
}

.auth-card__title {
  margin-bottom: 16px;
  color: #000;
  font-size: 24px;
  font-weight: 600;
  line-height: 24px;
}

.auth-card__tips {
  margin: 0;
  padding: 0;
  list-style: none;
  color: #999999;
  font-size: 16px;
  font-weight: normal;
  line-height: 22px;
  text-align: center;

  li + li {
    margin-top: 8px;
  }
}

.auth-card__link {
  color: #177fff;
  text-decoration: none;

  &:hover {
    color: #4096ff;
  }
}

.auth-card__btn {
  flex-shrink: 0;
  width: 136px !important;
  height: 36px !important;
  color: #fff;
  font-size: 16px !important;
  font-weight: 500;
}

@media (max-width: verificationLayout.$verification-breakpoint) {
  .auth-cards {
    flex-direction: column;
    align-items: stretch;
  }

  .auth-card {
    width: 100%;
    max-width: verificationLayout.$verification-card-min-width;
    margin: 0 auto;
  }

  .auth-panel__title {
    font-size: 24px;
    line-height: 34px;
  }
}

@media (max-height: 720px) {
  .notice-banner {
    margin-bottom: 16px;
    padding: 12px 16px;
  }

  .auth-card__icon-wrap {
    margin-bottom: 12px;
  }

  .auth-card {
    padding: 24px 20px 28px;
  }
}
</style>
