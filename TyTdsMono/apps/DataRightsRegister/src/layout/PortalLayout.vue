<template>
  <div class="portal-layout">
    <portal-header />
    <main class="portal-main">
      <router-view />
    </main>
    <portal-footer />
  </div>
</template>

<script setup lang="ts">
import PortalHeader from './components/PortalHeader/index.vue';
import PortalFooter from './components/PortalFooter/index.vue';
</script>

<style lang="scss" scoped>
.portal-layout {
  min-height: 100vh;
  overflow-x: hidden;
  background: #f5f7fb;
}

.portal-main {
  width: 100%;
  padding-top: 70px;
}
</style>
