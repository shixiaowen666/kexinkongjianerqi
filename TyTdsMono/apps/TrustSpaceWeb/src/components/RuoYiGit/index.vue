<template>
  <div>
    <svg-icon icon-class="github" @click="goto" />
  </div>
</template>

<script setup lang="ts">
const url = ref('https://gitee.com/dromara/基础支撑平台');

function goto() {
  window.open(url.value);
}
</script>
