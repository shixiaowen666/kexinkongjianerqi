<template>
  <div>
    <svg-icon icon-class="github" @click="goto" />
  </div>
</template>

<script setup lang="ts">
const url = ref('https://gitee.com/dromara/数据产品交付平台');

function goto() {
  window.open(url.value);
}
</script>
