<!--
  标题：      index.vue
  功能：      山西数据交易官网首页
  说明：      门户首页，带顶部导航栏
-->
<template>
  <div class="home-page">
    <!-- 顶部导航栏 -->
    <header class="home-header">
      <div class="header-inner">
        <!-- 左侧导航 -->
        <nav class="header-nav-left">
          <div
            v-for="item in leftNavItems"
            :key="item.path"
            class="nav-item"
            :class="{ 'is-active': isActive(item.path) }"
            @click="handleNavClick(item)"
            @mouseenter="handleMouseEnter(item)"
            @mouseleave="handleMouseLeave(item)"
          >
            {{ item.label }}
          </div>
        </nav>

        <!-- 中间 Logo 和标题 -->
        <div class="header-brand">
          <img :src="logoIcon" class="logo-icon" alt="山西数据交易中心" />
          <div class="logo-text">
            <div class="logo-title">山西数据交易中心</div>
            <div class="logo-subtitle">SHANXI DATA EXCHANGE</div>
          </div>
        </div>

        <!-- 右侧导航 -->
        <nav class="header-nav-right">
          <router-link v-for="item in rightNavItems" :key="item.path" :to="item.path" class="nav-item" :class="{ 'is-active': isActive(item.path) }">
            {{ item.label }}
          </router-link>
          <a class="nav-item" href="javascript:void(0)" @click.prevent="goLogin">登录</a>
          <router-link to="/register" class="nav-item">注册</router-link>
        </nav>
      </div>
    </header>
    <TradeWarp :visible="isOpenTradeWarp" />
    <!-- 主内容区域 -->
    <main class="home-main">
      <div class="home-content">
        <h1 class="main-title">核心优势</h1>
        <p class="main-desc">全方位的数据要素流通服务，助力企业数字化转型</p>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import logoIcon from '@/assets/logo/logo.png';
import TradeWarp from '@/views/portal/trade/index.vue';
import { redirectToUnifiedLogin } from '@/utils/trustspace/unifiedLogin';
const route = useRoute();
const router = useRouter();
const isOpenTradeWarp = ref(false);
// 左侧导航菜单
const leftNavItems = [
  { label: '首页', path: '/portal/home' },
  { label: '党建', path: '/portal/party' },
  { label: '交易中心', path: '/portal/trade' }
];

// 右侧导航菜单
const rightNavItems = [
  { label: '系统公告', path: '/portal/notice' },
  { label: '关于我们', path: '/portal/about' }
];

const isActive = (path: string) => {
  return route.path === path;
};
const goLogin = () => redirectToUnifiedLogin();
// 处理导航点击
const handleNavClick = (item: any) => {
  // 如果是"交易中心"，不跳转，显示提示或执行其他操作
  if (item.label === '交易中心') {
    return;
  }

  // 其他菜单正常跳转
  router.push(item.path);
};
const handleMouseEnter = (item) => {
  if (item.label === '交易中心') {
    isOpenTradeWarp.value = true;
    console.log('3333333333333333');
  }
};
const handleMouseLeave = (item) => {
  if (item.label === '交易中心') {
    isOpenTradeWarp.value = false;
  }
};
</script>

<style lang="scss" scoped>
.home-page {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

// 顶部导航栏
.home-header {
  position: relative;
  height: 70px;
  background: url('@/assets/images/top-background.png') center / cover no-repeat;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
  z-index: 100;
}

.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 1920px;
  height: 100%;
  margin: 0 auto;
  padding: 0 60px;
  box-sizing: border-box;
}

// 左侧导航
.header-nav-left {
  display: flex;
  align-items: center;
  gap: 40px;
  flex-shrink: 0;
  height: 100%;
}

// 中间 Logo 区域
.header-brand {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
}

.logo-icon {
  display: block;
  width: 48px;
  height: 48px;
  object-fit: contain;
}

.logo-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.logo-title {
  color: #ffffff;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: 1px;
}

.logo-subtitle {
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
  font-weight: 400;
  line-height: 1.2;
  letter-spacing: 0.5px;
}

// 右侧导航
.header-nav-right {
  display: flex;
  align-items: center;
  gap: 40px;
  flex-shrink: 0;
  height: 100%;
}

// 导航项样式
.nav-item {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 70px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 16px;
  font-weight: 400;
  text-decoration: none;
  white-space: nowrap;
  transition: all 0.3s ease;

  &:hover {
    color: #ffffff;
    font-weight: 500;
  }

  &.is-active {
    color: #ffffff;
    font-weight: 600;

    &::after {
      content: '';
      position: absolute;
      left: 50%;
      bottom: 18px;
      width: 32px;
      height: 3px;
      border-radius: 2px;
      background: #ffffff;
      transform: translateX(-50%);
    }
  }
}

// 主内容区域
.home-main {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f0f4ff 0%, #e8f0fe 50%, #f5f7fa 100%);
}

.home-content {
  text-align: center;
  max-width: 680px;
  padding: 0 24px;

  .main-title {
    font-size: 42px;
    font-weight: 700;
    color: #1a1a2e;
    margin: 0 0 16px;
    letter-spacing: 1px;
  }

  .main-desc {
    font-size: 18px;
    color: #909399;
    margin: 0 0 48px;
    line-height: 1.6;
  }
}
</style>
