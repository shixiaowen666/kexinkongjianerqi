<!--
  标题：      AuditTimeline/index.vue
  功能：      兼容转发至 @trustspace/components
  说明：      保留原路径，避免存量相对引用失效；新代码请直接从 @trustspace/components 引入
  当前版本：   1.2
-->
<template>
  <SharedAuditTimeline v-bind="$attrs" />
</template>

<script lang="ts" setup name="AuditTimeline">
import { AuditTimeline as SharedAuditTimeline } from '@trustspace/components';
</script>
