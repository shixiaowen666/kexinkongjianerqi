<template>
  <div class="portal-home">
    <HeroBanner />
    <CoreAdvantages />
    <FeaturedAreas />
    <ProcessAnalysis />
    <CoreProducts />
  </div>
</template>

<script setup lang="ts">
import HeroBanner from './components/HeroBanner.vue';
import CoreAdvantages from './components/CoreAdvantages.vue';
import FeaturedAreas from './components/FeaturedAreas.vue';
import ProcessAnalysis from './components/ProcessAnalysis.vue';
import CoreProducts from './components/CoreProducts.vue';
</script>

<style lang="scss" scoped>
.portal-home {
  width: 100%;
  margin: 0;
  padding: 0;
  background: #ffffff;
}
</style>
