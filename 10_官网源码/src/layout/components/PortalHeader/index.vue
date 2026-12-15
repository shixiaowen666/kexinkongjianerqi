<!--
  标题：         index.vue
  功能：         门户头部导航组件
  说明：         包含Logo、导航菜单、交易中心下拉面板
  当前版本：     1.4
  创建信息：     Created by 李杰 on 2026-06-30
  修改记录：
  修改人：       李杰
    -  2026-06-30：[修改内容]
  - 2026-10-26：顶栏挂顶，首页顶部透明，下拉后白底 85% 透明；导航 20px/28px
  - 2026-10-26：党建页顶栏未选中 #B0281C，当前项 #FFC12F
  - 2026-10-27：系统公告页顶部透明顶栏，白字叠在 banner 上
  - 2026-10-28：关于我们页同样透明顶栏，白字叠在 banner 上
  - 2026-10-29：系统公告详情用实底顶栏，导航仍高亮系统公告
  修改人：       沈鑫
  - 2026-11-04：系统公告导航选中态：停在顶部为白色文字且无横线，下滑顶栏变实底后文字 #262626，文字下方 16px 处显示与文字等宽、高 3px 的 #7225A6 横线；顶栏最上沿新增 6px 通栏渐变条（左→右 #7225A6 → #2E2EFF）；党建页渐变条改为 #7225A6 → #E10A0B；关于我们页下滑后选中导航文字改 #7225A6，并加与系统公告同款横线（等宽、高 3px、距文字 16px）
  修改人：       yaolei
  - 2026-12-01：交易中心下拉改用 visible 状态控制，修复间歇不展示与定位错误
-->
<template>
  <header class="portal-header" :class="{ 'is-solid': isSolid, 'is-party': isPartyOverlay, 'is-notice': isNoticeAccent, 'is-about': isAboutAccent }">
    <!-- 顶栏最上沿通栏渐变条：绝对定位铺满整宽，不参与内部 flex 布局，避免影响 Logo / 导航垂直居中 -->
    <!-- 党建相关页面改用红金主题渐变（#7225A6 → #E10A0B），与党建页导航配色统一；按路由判断，下滑变实底后仍保留 -->
    <div class="portal-header__gradient-bar" :class="{ 'is-party': isParty }"></div>
    <div class="portal-header__inner">
      <div class="portal-header__center">
        <div class="portal-header__brand">
          <img :src="useDarkLogo ? logoDarkImage : logoTitleImage" class="portal-header__logo-title-image" alt="山西数据交易中心" />
        </div>

        <nav class="portal-header__nav">
          <template v-for="item in navItems" :key="item.path">
            <div
              v-if="item.label === '交易中心'"
              class="portal-header__nav-item"
              :class="{
                'is-active': isActive(item.path) && !isOpenTradeWarp,
                'is-open': isOpenTradeWarp
              }"
              @click="handleNavItemClick(item)"
              @mouseenter="handleMouseEnter(item)"
              @mouseleave="handleMouseLeave(item)"
            >
              {{ item.label }}
            </div>
            <router-link
              v-else
              :to="item.path"
              class="portal-header__nav-item"
              :class="{ 'is-active': isActive(item.path) && !isOpenTradeWarp }"
              @click="handleNavClick(item.path)"
            >
              {{ item.label }}
            </router-link>
          </template>
        </nav>

        <TradeWarp :visible="isOpenTradeWarp" @mouseenter="handleTradeWarpEnter" @mouseleave="handleTradeWarpLeave" />
      </div>

      <!-- 右侧：登录注册 -->
      <!--
      <nav class="portal-header__nav-right">
        <router-link to="/login" class="portal-header__nav-item portal-header__nav-item--no-active" @click="handleNavClick('/login')"
          >登录</router-link
        >
        <router-link to="/register" class="portal-header__nav-item portal-header__nav-item--no-active" @click="handleNavClick('/register')"
          >注册</router-link
        >
      </nav>
      -->
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { PORTAL_HOME_PATH, PORTAL_NAV_ITEMS } from '@/views/portal/constants';
import logoTitleImage from '@/assets/images/portal-center-logo.svg';
import logoDarkImage from '@/assets/images/portal-center-logo-dark.svg';
import TradeWarp from '@/views/portal/trade/index.vue';
const isOpenTradeWarp = ref(false);
const closeTimer = ref<number | null>(null);
const isScrolled = ref(false);

const route = useRoute();
const router = useRouter();

/** 导航顺序与首页设计稿一致 */
const NAV_LABELS = ['首页', '交易中心', '党建', '系统公告', '关于我们'];
const navItems = NAV_LABELS.map((label) => PORTAL_NAV_ITEMS.find((item) => item.label === label)).filter((item) => !!item);

const PARTY_PATH = '/portal/party';
const NOTICE_PATH = '/portal/notice';
const ABOUT_PATH = '/portal/about';
const isHome = computed(() => route.path === PORTAL_HOME_PATH || route.path === '/');
const isParty = computed(() => route.path === PARTY_PATH || route.path.startsWith(`${PARTY_PATH}/`));
/** 仅列表页叠 banner；详情是白底，顶栏保持实底 */
const isNotice = computed(() => route.path === NOTICE_PATH);
const isAbout = computed(() => route.path === ABOUT_PATH || route.path.startsWith(`${ABOUT_PATH}/`));
/** 系统公告列表页 + 详情页：导航选中态走黑色文字 + #7225A6 下划线样式 */
const isNoticePage = computed(() => isNotice.value || route.path.startsWith(`${NOTICE_PATH}/`));
/** 系统公告页下滑（顶栏实底）后才启用选中态：黑色文字 + #7225A6 下划线；停在顶部时保持白色文字、无下划线 */
const isNoticeAccent = computed(() => isNoticePage.value && isScrolled.value);
/** 关于我们页：停在顶部为透明顶栏，下滑变实底后选中项用 #7225A6 + 下划线（与系统公告横线一致） */
const isAboutAccent = computed(() => isAbout.value && isScrolled.value);
/** 首页、党建、系统公告列表、关于我们停在顶部时顶栏透明；详情和其他页面使用 85% 白底 */
const isSolid = computed(() => (!isHome.value && !isParty.value && !isNotice.value && !isAbout.value) || isScrolled.value);
/** 党建页停在顶部：导航暗红，当前项金色 */
const isPartyOverlay = computed(() => isParty.value && !isScrolled.value);
const useDarkLogo = computed(() => isSolid.value || isPartyOverlay.value);

const handleScroll = () => {
  isScrolled.value = window.scrollY > 8;
};

const isActive = (path: string) => {
  return route.path === path || route.path.startsWith(path + '/');
};
const clearCloseTimer = () => {
  if (closeTimer.value !== null) {
    clearTimeout(closeTimer.value);
    closeTimer.value = null;
  }
};

const openTradeWarp = () => {
  clearCloseTimer();
  isOpenTradeWarp.value = true;
};

/** 移出导航后短时延迟关闭，便于鼠标移入下拉面板 */
const scheduleCloseTradeWarp = (delay = 200) => {
  clearCloseTimer();
  closeTimer.value = window.setTimeout(() => {
    isOpenTradeWarp.value = false;
    closeTimer.value = null;
  }, delay);
};

const closeTradeWarp = () => {
  clearCloseTimer();
  isOpenTradeWarp.value = false;
};

// 处理导航项点击
const handleNavItemClick = (item: { label: string; path: string }) => {
  if (item.label === '交易中心') {
    return;
  }
  closeTradeWarp();
  router.push(item.path);
};

const handleMouseEnter = (item: { label: string }) => {
  if (item.label === '交易中心') {
    openTradeWarp();
  }
};

const handleMouseLeave = (item: { label: string }) => {
  if (item.label === '交易中心') {
    scheduleCloseTradeWarp();
  }
};

const handleTradeWarpEnter = () => {
  openTradeWarp();
};

const handleTradeWarpLeave = () => {
  closeTradeWarp();
};

const handleNavClick = (path: string) => {
  if (path === '/portal/trade') {
    closeTradeWarp();
    return;
  }
  router.push(path);
};

const handleClickOutside = (event: MouseEvent) => {
  if (!isOpenTradeWarp.value) return;

  const target = event.target as HTMLElement;
  if (target.closest('.trade-dropdown')) {
    return;
  }

  const navItems = document.querySelectorAll('.portal-header__nav-item');
  for (const navItem of navItems) {
    if (navItem.contains(target)) {
      return;
    }
  }

  closeTradeWarp();
};
// 生命周期
onMounted(() => {
  handleScroll();
  window.addEventListener('scroll', handleScroll, { passive: true });
  document.addEventListener('click', handleClickOutside);
  document.addEventListener('keydown', handleKeydown);
  // 监听路由变化
  router.afterEach(handleRouteChange);
});

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);
  document.removeEventListener('click', handleClickOutside);
  document.removeEventListener('keydown', handleKeydown);
  router.afterEach(handleRouteChange);
});
// 按 ESC 键关闭
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isOpenTradeWarp.value) {
    closeTradeWarp();
  }
};

// 路由变化时关闭
const handleRouteChange = () => {
  closeTradeWarp();
};
</script>

<style lang="scss" scoped>
.portal-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  height: 78px;
  background: transparent;
  border-bottom: none;
  box-shadow: none;
  display: flex;
  justify-content: center;
  transition:
    background-color 0.3s ease,
    backdrop-filter 0.3s ease;

  // 顶栏最上沿通栏渐变条：通栏铺满、高 6px，从左向右 #7225A6 → #2E2EFF；不拦截鼠标事件
  .portal-header__gradient-bar {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 6px;
    background: linear-gradient(90deg, #7225a6 0%, #2e2eff 100%);
    pointer-events: none;
    z-index: 1;

    // 党建页及其子页面：渐变条改为 #7225A6 → #E10A0B（红金党建设计稿配色）
    &.is-party {
      background: linear-gradient(90deg, #7225a6 0%, #e10a0b 100%);
    }
  }

  &.is-solid {
    background: rgba(255, 255, 255, 0.85);
    backdrop-filter: blur(4px);
  }
}

.portal-header__inner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: 1920px;
  height: 100%;
  margin: 0 auto;
  padding: 0;
  box-sizing: border-box;
}

// 中间区域容器
.portal-header__center {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
}

.portal-header__nav {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 64px;
  height: 100%;
}

.portal-header__brand {
  position: absolute;
  left: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.portal-header__logo-title-image {
  display: block;
  width: 220px;
  height: 48px;
  object-fit: contain;
}

// 右侧导航（登录注册）
.portal-header__nav-right {
  display: flex;
  align-items: center;
  gap: 38px;
  flex-shrink: 0;
  height: 100%;
  margin-left: auto;
}

// 导航项样式
.portal-header__nav-item {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0;
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 20px;
  font-weight: 400;
  line-height: 28px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  z-index: 10;
  transition: color 0.3s ease;

  &:hover {
    color: #ffffff;
  }

  &.is-active,
  &.is-open {
    color: #ffffff;
    font-weight: 700;
    background: transparent;
  }

  &.portal-header__nav-item--no-active.is-active {
    background: transparent;
    font-weight: 400;
  }
}

.portal-header.is-solid {
  .portal-header__nav-item {
    color: #262626;

    &:hover,
    &.is-active,
    &.is-open {
      color: #262626;
    }

    &.is-active,
    &.is-open {
      font-weight: 700;
    }
  }
}

.portal-header.is-party {
  .portal-header__nav-item {
    color: #b0281c;
    font-weight: 400;

    &:hover,
    &.is-open {
      color: #b0281c;
    }

    &.is-active {
      color: #ffc12f;
      font-weight: 700;
    }
  }
}

// 系统公告页下滑（顶栏实底）后：选中导航文字黑色 #262626，#7225A6 横线；
// 停在顶部（透明顶栏）时不加 is-notice，走默认白字、无横线
.portal-header.is-notice {
  .portal-header__nav-item.is-active {
    color: #262626;

    // ::after 撑出横线：item 无内边距，左右贴边即与文字等宽；bottom:-16px 保证横线距文字 16px
    &::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: -16px;
      height: 3px;
      background: #7225a6;
    }
  }
}

// 关于我们页下滑（顶栏实底）后：选中导航文字 #7225A6，横线样式与系统公告保持一致
// 必须写在 .is-solid 之后，靠同级选择器的顺序覆盖 .is-solid 下的 #262626
.portal-header.is-about {
  .portal-header__nav-item.is-active {
    color: #7225a6;

    // 与系统公告同款横线：与文字等宽、高 3px、距文字 16px
    &::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: -16px;
      height: 3px;
      background: #7225a6;
    }
  }
}
.portal-header__center {
  position: relative;
  display: flex;
  align-items: center;
  gap: 80px;
  flex: 1;
  justify-content: center;
}
</style>
