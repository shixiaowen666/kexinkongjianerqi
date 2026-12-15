<!--
  标题：         SpacePortalFooter.vue
  功能：         子空间门户底部：品牌 + 电话块 / 快捷导航 / 特色专区（7 个行业空间互链）/ 联系方式 / 版权条
  说明：         【阶段 2 UI】严格按《门户UI.zip》页脚：深紫底 #2a2151、左侧品牌 + 紫色渐变电话块（0351-8687094 工作日时段）、
                 三列链接（首页栏目 / 特色专区 / 联系方式），最底部更深色版权条 #211a3f 居中。
                 快捷导航跟随当前空间 slug；特色专区列出 7 个行业空间（INDUSTRIES），当前空间加「→」。
  当前版本：     3.0
  创建信息：     AI研发 2026-12-11
  修改记录：
    - 2026-12-13：阶段 2 UI 改版，套用 zip 页脚视觉（架构师）
-->
<template>
  <footer class="sp-footer">
    <div class="sp-footer__inner">
      <div class="sp-footer__col sp-footer__col--brand">
        <div class="sp-footer__brand">
          <img v-if="logoUrl" :src="logoUrl" class="sp-footer__logo" alt="logo" />
          <span v-else class="sp-footer__logo sp-footer__logo--text">{{ (industry?.short || '数')[0] }}</span>
          <span class="sp-footer__brand-text">
            <span class="sp-footer__brand-title">{{ title }}</span>
            <span class="sp-footer__brand-sub">SHANXI (TAIYUAN) TRUSTED DATA SPACE</span>
          </span>
        </div>
        <div class="sp-footer__phone">
          <el-icon class="sp-footer__phone-icon"><phone-filled /></el-icon>
          <div>
            <div class="sp-footer__phone-no">0351-8687094</div>
            <div class="sp-footer__phone-time">工作日 8:30-12:00 14:30-18:00</div>
          </div>
        </div>
      </div>

      <div class="sp-footer__col">
        <router-link :to="`/space/${slug}/home`" class="sp-footer__title sp-footer__title--link">首页</router-link>
        <router-link v-for="c in links" :key="c.code" :to="`/space/${slug}/${c.code}`" class="sp-footer__link">{{ c.name }}</router-link>
      </div>

      <!-- R8-D（UA-53）：7 个专区分两列，页脚高度与其他列持平 -->
      <div class="sp-footer__col sp-footer__col--zones">
        <div class="sp-footer__title">特色专区</div>
        <router-link v-for="i in INDUSTRIES" :key="i.code" :to="`/space/${i.slug}/home`" class="sp-footer__link" :class="{ 'is-current': i.slug === slug }">
          <span v-if="i.slug === slug" class="sp-footer__arrow">→ </span>{{ i.name }}专区
        </router-link>
      </div>

      <div class="sp-footer__col sp-footer__col--contact">
        <div class="sp-footer__title">联系方式</div>
        <div class="sp-footer__text"><el-icon><message /></el-icon> 电子邮箱：service@sxdataex.com</div>
        <div class="sp-footer__text"><el-icon><location-filled /></el-icon> 地址：山西省太原市杏花岭区三桥街道山西国际贸易中心B座26层</div>
        <div class="sp-footer__text"><el-icon><link /></el-icon> <router-link to="/portal/home" class="sp-footer__inline-link">山西数据交易中心官网</router-link> · <router-link to="/portal/notice" class="sp-footer__inline-link">系统公告</router-link> · <router-link :to="`/space/${slug}/join`" class="sp-footer__inline-link">机构入驻</router-link></div>
      </div>
    </div>
    <div class="sp-footer__copyright">©2026 山西（太原）可信数据空间 · {{ title }} 版权所有 ｜ 晋ICP备 2026000001 号</div>
  </footer>
</template>

<script setup lang="ts">
import { useSpaceTheme } from '@/hooks/trustspace';
import { INDUSTRIES } from '@/enums/trustspace';

const route = useRoute();
const { space, industry } = useSpaceTheme();
const slug = computed(() => String(route.params.spaceCode || ''));
const title = computed(() => space.value?.spaceName || (industry.value ? `${industry.value.name}可信数据空间` : ''));
const logoUrl = computed<string | undefined>(() => space.value?.logoUrl || undefined);
const links = [
  { code: 'trade', name: '交易大厅' },
  { code: 'demand', name: '需求大厅' },
  { code: 'merchant', name: '数商大厅' },
  { code: 'about', name: '空间介绍' },
  { code: 'join', name: '入驻申请' }
];
</script>

<style lang="scss" scoped>
.sp-footer {
  background: var(--sp-footer-bg, #2a2151);
  color: rgba(255, 255, 255, 0.72);
  font-size: 13px;

  &__inner {
    max-width: var(--sp-container, 1500px);
    margin: 0 auto;
    padding: 44px 24px 40px;
    display: grid;
    grid-template-columns: 1.4fr 0.8fr 0.9fr 1.6fr;
    gap: 32px;
  }

  &__col {
    display: flex;
    flex-direction: column;
    gap: 14px;
    &--zones {
      display: grid;
      grid-template-columns: repeat(2, max-content);
      column-gap: 24px;
      row-gap: 14px;
      align-content: start;
      .sp-footer__title {
        grid-column: 1 / -1;
      }
    }
  }

  &__brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  &__logo {
    width: 40px;
    height: 40px;
    border-radius: 8px;
    object-fit: cover;
    &--text {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--sp-hero-gradient);
      color: #fff;
      font-weight: 600;
      font-size: 18px;
    }
  }

  &__brand-text {
    display: flex;
    flex-direction: column;
    line-height: 1.15;
  }
  &__brand-title {
    color: #fff;
    font-size: 17px;
    font-weight: 600;
    white-space: nowrap;
  }
  &__brand-sub {
    margin-top: 3px;
    font-size: 11px;
    color: rgba(255, 255, 255, 0.6);
    letter-spacing: 0.4px;
    white-space: nowrap;
  }

  &__phone {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    width: fit-content;
    padding: 12px 20px;
    border-radius: 8px;
    background: var(--sp-brand-gradient, linear-gradient(135deg, #7225a6 0%, #9b4dd6 100%));
    color: #fff;
    margin-top: 6px;
  }
  &__phone-icon {
    font-size: 22px;
  }
  &__phone-no {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: 0.5px;
    line-height: 24px;
  }
  &__phone-time {
    font-size: 12px;
    opacity: 0.9;
    margin-top: 2px;
  }

  &__title {
    color: #fff;
    font-size: 15px;
    font-weight: 600;
    margin-bottom: 2px;
    text-decoration: none;
    &--link:hover {
      color: #fff;
      text-decoration: underline;
    }
  }

  &__text {
    line-height: 1.7;
    display: flex;
    align-items: flex-start;
    gap: 6px;
    .el-icon {
      margin-top: 4px;
      flex-shrink: 0;
      color: rgba(255, 255, 255, 0.6);
    }
  }

  &__link {
    color: rgba(255, 255, 255, 0.72);
    text-decoration: none;
    cursor: pointer;
    line-height: 20px;
    &:hover,
    &.is-current {
      color: #fff;
    }
  }
  &__arrow {
    color: #fff;
  }
  &__inline-link {
    color: rgba(255, 255, 255, 0.72);
    text-decoration: none;
    &:hover {
      color: #fff;
    }
  }

  &__copyright {
    background: var(--sp-footer-bg-dark, #211a3f);
    text-align: center;
    padding: 18px 0;
    color: rgba(255, 255, 255, 0.55);
  }

  @media (max-width: 992px) {
    &__inner {
      grid-template-columns: 1fr 1fr;
      padding: 32px 16px;
    }
  }
  @media (max-width: 576px) {
    &__inner {
      grid-template-columns: 1fr;
    }
  }
}
</style>
