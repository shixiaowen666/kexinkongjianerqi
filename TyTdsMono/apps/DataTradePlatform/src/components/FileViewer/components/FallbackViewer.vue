<template>
  <div class="fallback-view" style="text-align: center; padding: 60px 20px">
    <p>
      <template v-if="suffix">.{{ suffix }} </template>文件暂不支持预览
    </p>
    <p style="font-size: 12px; color: #999; margin-top: 8px">可下载后本地打开</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ suffix: string }>();
</script>
