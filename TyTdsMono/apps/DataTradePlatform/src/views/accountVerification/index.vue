<!--
  标题：         index.vue
  功能：         账号核验路由入口（中转页）
  说明：         认证模块的统一入口，不承载表单；挂载后立即按 authType 跳转到具体流程页。
                 对应流程：登录后需认证 → 本页 → 个人/企业向导 或 placeholder 选择页。
                 关键依赖：subjectIdentityStore（authType）、utils/subjectIdentity（是否需认证、默认路由）、
                 utils/menu（resolvePostLoginPath 兜底跳转）。
                 业务规则：优先读 query.authType，其次 store；均无则按主体状态解析；仍无法确定则回登录后首页。
  开发信息：     Created by 郭旭东 2026-07-01；注释补充 2026-07-27
-->
<template>
  <!-- 中转页，跳走前显示 loading -->
  <div v-loading="true" class="account-verification-entry" />
</template>

<script lang="ts" setup name="AccountVerification">
import { resolvePostLoginPath } from '@/utils/menu';
import { needsAccountVerification, resolveAccountVerificationRoute } from '@/utils/subjectIdentity';
import {
  INDIVIDUAL_VERIFICATION_PATH,
  ENTERPRISE_VERIFICATION_PATH,
  useSubjectIdentityStore,
  type SubjectAuthType
} from '@/store/modules/subjectIdentity';

const router = useRouter();
const route = useRoute();
const subjectIdentityStore = useSubjectIdentityStore();

/** 不同认证类型对应的跳转地址 */
const AUTH_TYPE_ROUTE_MAP: Record<SubjectAuthType, string> = {
  personal: INDIVIDUAL_VERIFICATION_PATH,
  enterprise: ENTERPRISE_VERIFICATION_PATH
};

/**
 * 解析当前应走的认证类型。
 * 路由 query 常用于审批驳回后「重新认证」带参跳转；store 记录用户在 placeholder 页的选择。
 */
const resolveAuthType = (): SubjectAuthType | '' => {
  const queryType = route.query.authType;
  if (queryType === 'personal' || queryType === 'enterprise') {
    return queryType;
  }
  return subjectIdentityStore.authType;
};

/**
 * 按优先级跳转：明确 authType → 仍需认证时的系统默认路由 → 已认证用户的登录后首页。
 * 使用 replace 避免浏览器后退再次进入空白中转页。
 */
const redirectToVerification = async () => {
  const authType = resolveAuthType();
  const targetPath = authType ? AUTH_TYPE_ROUTE_MAP[authType] : '';
  if (targetPath) {
    await router.replace(targetPath);
    return;
  }
  // 主体状态表明仍需认证，但类型未选（如直接访问 /accountVerification）
  if (needsAccountVerification()) {
    await router.replace(resolveAccountVerificationRoute());
    return;
  }
  // 已完成认证或无需认证，回到业务首页
  const fallbackPath = await resolvePostLoginPath(undefined);
  await router.replace(fallbackPath);
};

onMounted(() => {
  redirectToVerification();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/accountVerification/layout.scss' as verificationLayout;

.account-verification-entry {
  min-height: calc(100vh - var(--header-height, 50px));
  @include verificationLayout.verification-page-shell;
}
</style>
