<!--
  标题：      spaceAdmin/space/apply/detail.vue
  功能：      申请详情独立页（从待办/消息路由直达 /sx2/industry-space/space/apply/detail/:applyId）
  说明：      复用列表页，并通过 query.applyId 自动打开详情弹窗；阶段 0 先重定向到列表页。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-11
-->
<template><div /></template>

<script setup lang="ts">
const route = useRoute();
const router = useRouter();
onMounted(() => router.replace({ path: '/sx2/industry-space/space/apply', query: { applyId: String(route.params.applyId || '') } }));
</script>
