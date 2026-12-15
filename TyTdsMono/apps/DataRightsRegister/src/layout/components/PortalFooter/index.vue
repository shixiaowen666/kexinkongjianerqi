<template>
  <footer class="portal-footer">
    <div class="portal-footer__inner">
      <div class="portal-footer__info">
        <h3 class="portal-footer__title">{{ PORTAL_FOOTER_INFO.title }}</h3>
        <p class="portal-footer__meta">联系方式：{{ PORTAL_FOOTER_INFO.phone }}</p>
        <p class="portal-footer__meta">联系邮箱：{{ PORTAL_FOOTER_INFO.email }}</p>
        <p class="portal-footer__meta">联系地址：{{ PORTAL_FOOTER_INFO.address }}</p>
      </div>

      <div class="portal-footer__links">
        <div v-for="column in PORTAL_FOOTER_LINK_COLUMNS" :key="column.title" class="portal-footer__column">
          <h4 class="portal-footer__column-title">
            <span class="portal-footer__column-bar" />
            {{ column.title }}
          </h4>
          <router-link
            v-for="link in column.links"
            :key="link.label"
            :to="link.path"
            class="portal-footer__link"
          >
            {{ link.label }}
          </router-link>
        </div>
      </div>
    </div>

    <div class="portal-footer__bottom">
      <span class="portal-footer__copyright">{{ PORTAL_FOOTER_COPYRIGHT.left }}</span>
      <span class="portal-footer__copyright">{{ PORTAL_FOOTER_COPYRIGHT.right }}</span>
    </div>
  </footer>
</template>

<script setup lang="ts">
import {
  PORTAL_FOOTER_COPYRIGHT,
  PORTAL_FOOTER_INFO,
  PORTAL_FOOTER_LINK_COLUMNS
} from '@/views/portal/constants';
</script>

<style lang="scss" scoped>
.portal-footer {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 361px;
  background: #000000;
}

.portal-footer__inner {
  box-sizing: border-box;
  display: flex;
  flex: 1;
  align-items: flex-start;
  justify-content: space-between;
  width: 100%;
  padding: 64px 110px 0;
}

.portal-footer__info {
  flex-shrink: 0;
}

.portal-footer__title {
  margin: 0 0 20px;
  color: #e9f5ff;
  font-size: 24px;
  font-weight: 400;
  line-height: 24px;
  letter-spacing: 0.45px;
}

.portal-footer__meta {
  margin: 0;
  color: #ffffff;
  font-size: 14px;
  font-weight: 400;
  line-height: 14px;
  letter-spacing: 0.35px;

  & + & {
    margin-top: 12px;
  }
}

.portal-footer__links {
  display: flex;
  gap: 120px;
  flex-shrink: 0;
}

.portal-footer__column {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.portal-footer__column-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 4px;
  color: #e9f5ff;
  font-size: 18px;
  font-weight: 400;
  line-height: 18px;
  letter-spacing: 0.45px;
}

.portal-footer__column-bar {
  width: 3px;
  height: 16px;
  border-radius: 2px;
  background: #ffffff;
}

.portal-footer__link {
  color: #ffffff;
  font-size: 16px;
  font-weight: 400;
  line-height: 16px;
  text-decoration: none;
  transition: opacity 0.2s ease;

  &:hover {
    opacity: 0.85;
  }
}

.portal-footer__bottom {
  box-sizing: border-box;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 84px;
  padding: 0 110px;
  border-top: 1px solid #9a8b8b;
  background: #000000;
}

.portal-footer__copyright {
  color: rgba(255, 255, 255, 0.45);
  font-size: 12px;
  line-height: 1.4;
}
</style>
