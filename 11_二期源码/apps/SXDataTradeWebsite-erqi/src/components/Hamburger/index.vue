<template>
  <div class="hamburger-wrap" @click="toggleClick">
    <svg-icon :icon-class="isActive ? 'cdsq' : 'cdzk'" class="hamburger" />
  </div>
</template>

<script setup lang="ts">
import { propTypes } from '@/utils/propTypes';

defineProps({
  isActive: propTypes.bool.def(false)
});

const emit = defineEmits(['toggleClick']);
const toggleClick = () => {
  emit('toggleClick');
};
</script>

<style scoped>
.hamburger-wrap {
  padding: 0 15px;
  display: inline-flex;
  align-items: center;
  cursor: pointer;
}

.hamburger {
  width: 16px;
  height: 16px;
}
</style>
