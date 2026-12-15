<!--
  标题：         ChartEmpty/index.vue
  功能：         图表无数据空态
  说明：         展示 emptyEcharts 图片 +「暂无数据」文案；图片 128×128，文案 16px / #999999 / 400
  当前版本：     1.0
  创建信息：     Created by anran on 2026-09-11
  修改记录：
    - 2026-09-11：新增图表空态公共组件
-->
<template>
  <div class="chart-empty">
    <img class="chart-empty__img" :src="emptyEchartsImg" alt="暂无数据" />
    <p class="chart-empty__text">暂无数据</p>
  </div>
</template>

<script lang="ts" setup name="ChartEmpty">
import emptyEchartsImg from '@/assets/images/emptyEcharts.png';
</script>

<style lang="scss" scoped>
.chart-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 220px;
  box-sizing: border-box;
}

.chart-empty__img {
  width: 128px;
  height: 128px;
  object-fit: contain;
}

.chart-empty__text {
  margin: 12px 0 0;
  font-size: 16px;
  line-height: 22px;
  font-weight: 400;
  color: #999999;
}
</style>
