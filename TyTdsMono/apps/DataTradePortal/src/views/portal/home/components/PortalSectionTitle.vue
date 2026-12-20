<!--
  标题：      PortalSectionTitle.vue
  功能：      首页深紫主题通用板块标题（英文胶囊 + 中文主标题 + 描述）
  说明：      图标取自效果图 MH_ICON；white=true 用于深色/渐变背景板块（特色业务、合作伙伴）
  当前版本：  1.0
  创建人：    沈鑫
  创建信息：  Created by 沈鑫 on 2026-12-03
  修改记录：
  修改人：    沈鑫
    -  2026-12-03：创建：首页深紫改版通用板块标题
    -  2026-12-07：说明注释中「特色服务」同步更名为「特色业务」（板块标题更名，组件逻辑不变）
-->
<template>
  <div class="module-header" :class="{ 'module-header--white': white }">
    <div class="mh-en">
      <img class="mh-ic" :src="icon" alt="" /><span>{{ en }}</span>
    </div>
    <div class="mh-cn">{{ cn }}</div>
    <p class="mh-desc">{{ desc }}</p>
  </div>
</template>

<script setup lang="ts">
import { SECTION_ICON } from '../data/services';

defineProps<{
  en: string;
  cn: string;
  desc: string;
  white?: boolean;
}>();

const icon = SECTION_ICON;
</script>

<style lang="scss" scoped>
.module-header {
  text-align: center;
  margin-bottom: 52px;
}

.mh-en {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  height: 34px;
  padding: 0 17px;
  border-radius: 999px;
  background: #fff;
  border: 1px solid rgba(109, 59, 212, 0.14);
  box-shadow: 0 2px 8px rgba(46, 24, 90, 0.05);
  color: #6d3bd4;
  font-size: 11px;
  letter-spacing: 2.2px;

  img {
    width: 15px;
    height: 15px;
    opacity: 0.85;
  }

  span {
    text-transform: uppercase;
  }
}

.mh-cn {
  margin-top: 16px;
  font-size: clamp(24px, 2.3vw, 31px);
  font-weight: 700;
  letter-spacing: 2px;
  color: #1a1230;
}

.mh-desc {
  max-width: 640px;
  margin: 14px auto 0;
  font-size: 13.5px;
  letter-spacing: 0.3px;
  color: #6b6288;
}

/* 深色/渐变背景板块：白字 + 紫色描边胶囊 */
.module-header--white {
  .mh-en {
    background: transparent;
    border-color: rgba(124, 50, 174, 0.72);
    color: #f2eff9;
    box-shadow: none;
  }

  .mh-cn {
    color: #fff;
  }

  .mh-desc {
    color: rgba(255, 255, 255, 0.76);
  }
}
</style>
