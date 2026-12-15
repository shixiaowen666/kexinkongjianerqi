<!--
  标题：         index.vue
  功能：         门户底部组件
  说明：         包含Logo、描述、链接栏目、版权信息
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-06-30
  修改记录：
  修改人：        李杰
    -  2026-06-30：[修改内容]
  - 2026-10-27：党建页底部单独换背景图，其他页面不变
  - 2026-10-28：党建页底部改用原图底部.png，按原图比例铺满
  - 2026-10-28：除党建外底部改用 footer-bg.png，高度 294；党建页保持 522
  - 2026-10-28：普通底部改为 1320×165 链接与简介；党建底部去掉服务中心、帮助中心、联系方式
  - 2026-10-28：普通底部文案上移到背景横线之上
  - 2026-10-29：党建底部关于我们改为交易所介绍、组织架构、业务介绍
 -->
<template>
  <footer class="portal-footer" :class="{ 'is-party': isParty }">
    <div class="portal-footer__wrapper">
      <div v-if="isParty" class="portal-footer__content">
        <div class="portal-footer__left">
          <div class="portal-footer__brand">
            <img :src="footerLogoIcon" class="portal-footer__logo-icon" alt="山西数据交易中心" />
          </div>
          <p class="portal-footer__desc-text">{{ PORTAL_FOOTER_DESC }}</p>
        </div>
        <div class="portal-footer__columns">
          <div v-for="column in partyColumns" :key="column.title" class="portal-footer__column">
            <h4 class="portal-footer__column-title">{{ column.title }}</h4>
            <router-link v-for="link in column.links" :key="link.label" :to="link.path" class="portal-footer__link">
              {{ link.label }}
            </router-link>
          </div>
        </div>
      </div>

      <div v-else class="portal-footer__content">
        <div class="portal-footer__intro">
          <nav class="portal-footer__nav" aria-label="底部导航">
            <router-link class="portal-footer__nav-link" to="/portal/about">关于我们</router-link>
            <a class="portal-footer__nav-link" href="javascript:void(0)">发展历程</a>
            <router-link class="portal-footer__nav-link" to="/portal/about">交易所介绍</router-link>
          </nav>
          <p class="portal-footer__intro-desc">{{ PORTAL_FOOTER_DESC }}</p>
        </div>
        <img class="portal-footer__mark" :src="footerLogoIcon" alt="山西数据交易中心" />
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { PORTAL_FOOTER_DESC, PORTAL_FOOTER_LINK_COLUMNS } from '@/views/portal/constants';
import footerLogoIcon from '@/assets/images/portal-center-logo.svg';

const route = useRoute();
const isParty = computed(() => route.path === '/portal/party');
/** 党建底部只保留关于我们 */
const partyColumns = computed(() => PORTAL_FOOTER_LINK_COLUMNS.slice(0, 1));
</script>

<style lang="scss" scoped>
.portal-footer {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 294px;
  overflow: hidden;
  background: #6b2d9b url('@/assets/images/footer-bg.png') center center / 100% 100% no-repeat;

  &.is-party {
    height: 522px;
    background-color: #ce0900;
    background-image: url('@/assets/images/party-footer-bg.png');
    background-repeat: no-repeat;
    background-position: center center;
    background-size: 100% 100%;
  }
}

.portal-footer__wrapper {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 100%;
  flex: 1;
}

.portal-footer:not(.is-party) .portal-footer__wrapper {
  align-items: flex-start;
}

.portal-footer.is-party .portal-footer__wrapper {
  align-items: flex-start;
  justify-content: center;
}

.portal-footer__content {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  width: 1320px;
  height: 145px;
  margin-left: 322px;
  padding-top: 30px;
}

.portal-footer.is-party .portal-footer__content {
  align-items: flex-start;
  justify-content: flex-start;
  width: 100%;
  max-width: 1400px;
  height: auto;
  margin-top: 0;
  margin-left: 0;
  padding: 90px 60px 0;
  gap: 112px;
}

.portal-footer__intro {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
}

.portal-footer__nav {
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(3, 1fr);
}

.portal-footer__nav-link {
  color: #bfa0d4;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 28px;
  text-decoration: none;
  white-space: nowrap;

  &:hover {
    opacity: 0.8;
  }
}

.portal-footer__intro-desc {
  width: 314px;
  margin: 4px 0 0;
  color: #bfa0d4;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 20px;
}

.portal-footer__mark {
  align-self: flex-start;
  width: 225px;
  height: 50px;
  object-fit: contain;
  flex-shrink: 0;
}

// 左侧Logo和描述区域
.portal-footer__left {
  flex-shrink: 0;
  max-width: 360px;
}

.portal-footer__brand {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 12px;
}

.portal-footer__logo-icon {
  width: 225px;
  height: 50px;
  object-fit: contain;
}

.portal-footer__brand-text {
  display: none;
}

.portal-footer__brand-title {
  margin: 0;
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 20px;
  font-weight: 500;
  line-height: 28px;
  text-align: left;
  letter-spacing: 0;
}

.portal-footer__brand-subtitle {
  margin: 0;
  color: rgba(255, 255, 255, 0.8);
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 12px;
  font-weight: normal;
  line-height: 16px;
  text-align: left;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.portal-footer__desc-text {
  margin: 0;
  width: 314px;
  height: 104px;
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: normal;
  line-height: 26px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  letter-spacing: 0;
}

// 右侧链接栏目容器
.portal-footer__columns {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 162px;
  flex: 1;
}

// 栏目
.portal-footer__column {
  display: flex;
  flex-direction: column;
  gap: 14px;
  flex-shrink: 0;
}

.portal-footer__column-title {
  margin: 0 0 24px;
  width: 75px;
  height: 27px;
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 19px;
  font-weight: normal;
  line-height: 27px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  white-space: nowrap;
}

.portal-footer__link {
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: normal;
  line-height: 28px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  text-decoration: none;
  transition: opacity 0.3s ease;
  white-space: nowrap;

  &:hover {
    opacity: 0.8;
  }
}

.portal-footer__contact {
  margin: 0;
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: normal;
  line-height: 28px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  white-space: nowrap;
}
</style>
