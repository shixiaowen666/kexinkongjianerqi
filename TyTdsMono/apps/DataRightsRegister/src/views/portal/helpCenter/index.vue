<!--
  标题：      index.vue
  功能：      帮助中心
-->
<template>
  <component :is="currentComponent" />
</template>

<script lang="ts" setup name="PortalHelpCenter">
import HelpDocumentList from './HelpDocumentList.vue';
import PrivacyPolicy from './PrivacyPolicy.vue';
import UserAgreement from './UserAgreement.vue';

const route = useRoute();

const routeModuleMap = {
  privacy: PrivacyPolicy,
  agreement: UserAgreement
};

const currentComponent = computed(() => {
  const module = route.query.module || route.query.type || route.params.module;

  if (typeof module === 'string' && module in routeModuleMap) {
    return routeModuleMap[module as keyof typeof routeModuleMap];
  }

  if ('privacy' in route.query) {
    return PrivacyPolicy;
  }

  if ('agreement' in route.query) {
    return UserAgreement;
  }

  return HelpDocumentList;
  // return PrivacyPolicy;
  // return UserAgreement;
});
</script>
