<!--
  标题：      index.vue
  功能：      门户布局壳（顶栏 + 路由内容区 + 条件底部）
  说明：      主内容由子路由渲染；全站统一使用 HomeFooter
  当前版本：  1.12
  修改记录：
    - 2026-09-11：顶栏「高质量数据集」调整到「公示入口」之前
    - 2026-09-11：管理员入口跳转改为异步读取平台地址字典
    - 2026-09-11：管理员入口跳转数据交付 / 基础支撑改为 oauthOutbound SSO
    - 2026-10-10：管理员入口仅登录且 roles 含 PlatformAdmin 或 superadmin 时展示 yaolei
    - 2026-11-25：管理员入口跳转改为字典直开（对齐数据交易平台工作台），弃用 oauthOutbound SSO - yaolei
    - 2026-11-26：右上角退出登录改为调用 4A 退出接口 GET /auth/uam/logout；退出后不跳 4A 登录页、不调 /auth/uam/entry，直接回 home 匿名浏览 yaolei
  修改人：       沈鑫
    -  2026-12-03：按深紫主题效果图改造顶栏视觉（毛玻璃深紫底、品牌 Logo+中英文、二级下拉导航）；导航分组与路由映射调整，首页 hash 锚点支持重复点击滚动；管理员入口/工作台/登录逻辑保持原样
    -  2026-12-04：导航菜单相对顶栏绝对定位精确居中（窄屏回退左对齐横向滚动，避免溢出项不可达）；导航文字 13.5px 调整为 16px；二级下拉项文字同步调整为 16px
    -  2026-12-07：顶栏导航菜单间距放大（gap 2px→12px、菜单项左右内边距 10px→14px），顶栏左右收边 3.2vw→1.6vw（Logo 与登录区贴近两侧，中部导航更舒展）；「工具资源」下拉项「可信 AI」同步更名为「数字合约使用控制」；「工具资源」下拉五项按原型页（index-v5.1）更新为：区块链 / 安全工具 / 隐私计算 / 数字合约 / 使用控制；「特色业务」下拉中的「高质量数据集」提取为一级菜单（紧跟「特色业务」之后，路由仍指向 /high-quality-dataset）；「特色空间」下拉改为接口动态渲染（onMounted 调 /specialZone/list 已发布专区，label 用 zoneTitle、跳转 SpecialAreaDetail 带 zoneId，与页脚「特色专区」同源同跳转；接口失败回退静态兜底项），navList 改为 ref，handleNavClick 改用 fullPath 比较以支持带 query 的下拉项；「特色业务」下拉改为与首页特色服务板块 16 项同源（data/services.ts），点击按 route→platform→href 跳转（platform 与板块同款 SSO/字典直开逻辑），未配置链接的项点击提示「建设中，暂不开放」；下拉改两列网格布局避免 16 项超出视口；下拉中移除「高质量数据集发布」（已提为一级菜单，避免重复展示）；「数据交易」跳转改为字典直开（与资产登记一致，不判断登录状态，去除工作台 SSO 逻辑）
    -  2026-12-09：一级菜单「资产登记」跳转由站内 /publicity 改为与首页「特色业务」资产登记卡片同源同跳（挂 service 走字典取址外链产权登记平台）；「特色业务」下拉子菜单由全部 16 项改为仅保留「能碳管理」「赋强公证」两项，其余隐藏；下拉布局由两列网格改回单列（移除 nav-item--wide 类及对应网格样式）；首页内 hash 锚点切换不再提前触发平滑滚动，仅重复点击同一锚点时直接滚动，避免与路由回顶叠加
    -  2026-12-11：数据市场拆分为「数据资源」「数据产品」两个独立页面，顶栏「数据市场」子项分别指向 /data-resource 与 /data-product，一级入口改指向 /data-product；导航高亮兼容 /data-product、/data-resource、/trade-hall 三个路径
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）；顶栏改为随路由切换配色：首页保持深紫毛玻璃，非首页改为白底深字，布局结构不变；移除「新闻资讯」二级下拉（三项均指向 /news，无实际分流），改为一级直达
    -  2026-12-17：修复放大/窄视口下顶栏导航靠左：导航项已随 px→vw 等比缩放，移除 max-width:1280px 媒体查询中将 .header-nav 切回 static 左对齐横向滚动的回退，改为始终保持 absolute 精确居中；仅超窄屏适度收紧间距
-->
<template>
  <div class="home-page">
    <!-- 顶部导航栏：首页沿用深紫毛玻璃，非首页切换为白底深字（仅配色变化，布局不变） -->
    <header class="home-header" :class="{ 'home-header--light': !isHomePage }">
      <div class="header-inner">
        <div class="header-left" @click="goHome">
          <img class="header-logo" :src="brandLogo" alt="山西数据交易中心" />
          <div class="header-brand-text">
            <div class="zh">山西数据交易中心</div>
            <div class="en">Shanxi Data Exchange</div>
          </div>
        </div>

        <nav class="header-nav">
          <!-- 二级下拉：纯 CSS hover 展开；子项路由在 navList.children 中配置 -->
          <div v-for="item in navList" :key="item.key" :class="['nav-item', { active: activeNav === item.key }]" @click="handleNavClick(item)">
            <span class="nav-item__label">{{ item.label }}</span>
            <div v-if="item.children" class="nav-drop">
              <a v-for="child in item.children" :key="child.label" @click.stop="handleNavClick(child)">{{ child.label }}</a>
            </div>
          </div>
        </nav>

        <div class="header-right">
          <div v-if="showAdminEntry" class="admin-entry" @mouseenter="showAdminPopover = true" @mouseleave="showAdminPopover = false">
            <button type="button" class="header-link">管理员入口</button>
            <Transition name="admin-popover-fade">
              <div v-show="showAdminPopover" class="admin-popover">
                <span class="admin-popover__arrow" aria-hidden="true" />
                <div class="admin-popover__body">
                  <button v-for="item in adminPlatforms" :key="item.key" type="button" class="admin-platform" @click="handleAdminPlatformClick(item)">
                    <span class="admin-platform__icon-wrap">
                      <span class="admin-platform__icon" v-html="item.iconRaw" />
                    </span>
                    <span class="admin-platform__name">{{ item.name }}</span>
                  </button>
                </div>
              </div>
            </Transition>
          </div>
          <button type="button" class="workbench-btn" @click="goWorkbench">工作台</button>
          <template v-if="hasToken">
            <el-dropdown trigger="click" @command="handleCommand">
              <div class="user-info">
                <img v-if="hasUserAvatar" :src="userStore.avatar" class="user-avatar user-avatar--img" alt="" />
                <div v-else class="user-avatar user-avatar--placeholder">{{ avatarText }}</div>
                <span class="user-name">{{ userStore.nickname || 'admin' }}</span>
                <el-icon class="user-arrow"><CaretBottom /></el-icon>
              </div>
              <template #dropdown>
                <el-dropdown-menu>
                  <!-- <el-dropdown-item command="profile">个人中心</el-dropdown-item> -->
                  <!-- <el-dropdown-item command="settings">设置</el-dropdown-item> -->
                  <el-dropdown-item command="logout">退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <button v-else type="button" class="login-btn" @click="goLogin">登录</button>
        </div>
      </div>
    </header>

    <!-- 主内容区域：子路由渲染 -->
    <main class="home-main">
      <router-view />
    </main>

    <HomeFooter v-if="showFooter" />

    <WorkbenchDialog v-model="showWorkbenchDialog" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { CaretBottom } from '@element-plus/icons-vue';
import { useUserStore } from '@/store/modules/user';
import { useCartStore } from '@/store/modules/cart';
import { getToken } from '@/utils/auth';
import { getUamLoginEntry, logoutByUam } from '@/api/login';
// 深紫主题品牌 Logo（效果图内嵌 base64 提取产物，导航/页脚共用）
import brandLogo from '@/assets/images/home/brand-logo.png';
import dataTradePlatformIcon from '@/assets/icons/svg/dataTradePlattformIcon.svg?raw';
import trustSpaceIcon from '@/assets/icons/svg/trustSpaceIcon.svg?raw';
import HomeFooter from '@/components/HomeFooter/index.vue';
import WorkbenchDialog from '@/components/WorkbenchDialog/index.vue';
import { getWorkbenchPlatformUrl, type WorkbenchPlatformKey } from '@/config/workbenchPlatform';
import { getSpecialZoneList } from '@/api/portal/specialArea';
import { SERVICES, type PortalService } from '@/views/portal/home/data/services';
import defAva from '@/assets/images/profile.jpg';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();
const cartStore = useCartStore();
const showAdminPopover = ref(false);
const showWorkbenchDialog = ref(false);

interface AdminPlatform {
  key: WorkbenchPlatformKey;
  name: string;
  iconRaw: string;
  url?: string;
}

const adminPlatforms: AdminPlatform[] = [
  { key: 'data-delivery', name: '数据交付平台', iconRaw: dataTradePlatformIcon },
  { key: 'basic-support', name: '基础支撑平台', iconRaw: trustSpaceIcon }
];

const hasUserAvatar = computed(() => {
  const url = userStore.avatar;
  return !!url && url !== defAva;
});
const avatarText = computed(() => {
  const name = userStore.nickname;
  return name ? name.charAt(0) : '';
});

const hasToken = computed(() => !!getToken());

/** 仅登录且角色为 PlatformAdmin 或 superadmin 时展示管理员入口 */
const showAdminEntry = computed(() => hasToken.value && userStore.roles.some((role) => role === 'PlatformAdmin' || role === 'superadmin'));

const showFooter = computed(() => !route.meta.hideFooter);

/** 是否门户首页：首页保持现状深紫顶栏，其他页面顶栏切换为白底深字 */
const isHomePage = computed(() => route.path === '/home');

/** 导航链接：label 展示文案，path 为站内路由（可带 #锚点 指向首页板块） */
interface NavLink {
  label: string;
  path: string;
  /** 关联的特色服务项（仅「特色业务」下拉使用）：点击按 route→platform→href 跳转，均未配置提示建设中 */
  service?: PortalService;
}
interface NavItem extends NavLink {
  key: string;
  children?: NavLink[];
}

/* 导航分组按效果图；路由映射保持现有页面，首页板块用 /home#id 锚点；
   「特色空间」下拉为静态兜底项，onMounted 后由特色专区接口数据动态替换（与页脚「特色专区」同源） */
const navList = ref<NavItem[]>([
  { key: 'home', label: '首页', path: '/home' },
  {
    key: 'trade-hall',
    label: '数据市场',
    path: '/data-product',
    children: [
      { label: '数据资源', path: '/data-resource' },
      { label: '数据产品', path: '/data-product' }
    ]
  },
  { key: 'demand-hall', label: '需求大厅', path: '/demand-hall' },
  { key: 'merchant-hall', label: '数商大厅', path: '/merchant-hall' },
  {
    key: 'publicity',
    label: '资产登记',
    path: '/publicity',
    /* 与首页「特色业务」资产登记卡片同源同跳转：挂 service 走字典取址外链产权登记平台，不再站内跳 /publicity */
    service: SERVICES.find((svc) => svc.name === '资产登记')
  },
  {
    key: 'tools',
    label: '工具资源',
    path: '/home#tools',
    children: [
      { label: '区块链', path: '/home#tools' },
      { label: '安全工具', path: '/home#tools' },
      { label: '隐私计算', path: '/home#tools' },
      { label: '数字合约', path: '/home#tools' },
      { label: '使用控制', path: '/home#tools' }
    ]
  },
  {
    key: 'special-zone',
    label: '特色空间',
    path: '/specialArea/index',
    children: [
      { label: '地理时空', path: '/specialArea/index' },
      { label: '金融', path: '/specialArea/index' },
      { label: '工业能源', path: '/specialArea/index' },
      { label: '文化旅游', path: '/specialArea/index' },
      { label: '物流', path: '/specialArea/index' },
      { label: '气象', path: '/specialArea/index' },
      { label: '医疗健康', path: '/specialArea/index' }
    ]
  },
  {
    key: 'featured',
    label: '特色业务',
    path: '/home#eco',
    /* 下拉项与首页「特色服务」板块同源（data/services.ts），按需仅保留「能碳管理」「赋强公证」；
       其余服务不在导航下拉展示（首页板块仍完整保留） */
    children: SERVICES.filter((svc) => svc.name === '能碳管理' || svc.name === '赋强公证').map((svc) => ({
      label: svc.name,
      path: '/home#eco',
      service: svc
    }))
  },
  /* 「高质量数据集」原为「特色业务」下拉项，按需求提为一级菜单 */
  { key: 'high-quality-dataset', label: '高质量数据集', path: '/high-quality-dataset' },
  { key: 'ai', label: 'AI赋能', path: '/home#scenes' },
  /* 「新闻资讯」无实际分流：原二级三项均指向 /news，去掉下拉改为一级直达 */
  { key: 'news', label: '新闻资讯', path: '/news' }
]);

/** 当前激活导航：按路由匹配，带 hash 的首页锚点统一归入首页 */
const activeNav = computed(() => {
  const matched = navList.value.find((item) => {
    const p = item.path.split('#')[0];
    if (item.key === 'special-zone') {
      return route.path === '/specialArea' || route.path.startsWith('/specialArea/');
    }
    /* 数据市场已拆分为数据产品 / 数据资源两个路由，均需高亮一级菜单 */
    if (item.key === 'trade-hall') {
      return ['/data-product', '/data-resource', '/trade-hall'].some((path) => route.path === path || route.path.startsWith(`${path}/`));
    }
    return route.path === p || route.path.startsWith(`${p}/`);
  });
  return matched?.key ?? 'home';
});

/** 拉取特色专区列表，动态替换「特色空间」下拉项（与页脚「特色专区」同一接口、同一跳转方式） */
const fetchSpecialZoneNav = async () => {
  try {
    const res = await getSpecialZoneList({ publishStatus: '1', pageNum: 1, pageSize: 100 });
    const rows = res.rows ?? [];
    if (!rows.length) return;
    const zone = navList.value.find((item) => item.key === 'special-zone');
    if (zone) {
      zone.children = rows.map((item) => ({
        label: item.zoneTitle,
        path: `/specialArea/detail?zoneId=${item.zoneId}`
      }));
    }
  } catch {
    /* 接口失败保持静态兜底项，避免下拉为空 */
  }
};

onMounted(fetchSpecialZoneNav);

const goHome = () => {
  if (route.path !== '/home') {
    router.push('/home');
  }
};

/**
 * 导航跳转：跨页走路由；首页内锚点由 home/index.vue 的 watch 从当前位置平滑定位
 * 仅重复点击当前地址时直接滚动（hash 不变时 watch 不会触发）；用 fullPath 比较以支持带 query 的下拉项
 */
const handleNavClick = async (item: NavLink) => {
  /* 「特色业务」下拉项与首页特色服务板块同源：按 route→platform→href 跳转，均未配置提示建设中 */
  if (item.service) {
    const svc = item.service;
    if (svc.route) {
      router.push(svc.route);
      return;
    }
    if (svc.platform) {
      await jumpToPlatform(svc.platform);
      return;
    }
    if (svc.href) {
      window.open(svc.href, '_blank', 'noopener');
      return;
    }
    ElMessage.warning('建设中，暂不开放');
    return;
  }
  const [path, hash] = item.path.split('#');
  // 已是当前地址（重复点击同一锚点）：hash 不会变化，watch 不触发，这里直接平滑滚动
  if (route.fullPath === item.path) {
    if (hash && route.path === path) {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    }
    return;
  }
  // 其余情况交给路由跳转；同页 hash 变化不会再回顶，由首页内部从当前位置平滑定位
  router.push(item.path);
};

/** 右上角登录：走 4A 统一认证（GET /auth/uam/entry 换地址整页跳转），失败降级站内登录页 */
const goLogin = async () => {
  try {
    const res: any = await getUamLoginEntry();
    const url = res?.data?.url || res?.url;
    if (url) {
      window.location.href = url;
      return;
    }
  } catch (e) {
    console.log('[4A] /auth/uam/entry?purpose=login 失败', e);
  }
  router.push('/login');
};

/** 外部平台跳转：统一按字典取址后新窗口直开（数据交易与资产登记一致，不判断登录状态） */
const jumpToPlatform = async (key: WorkbenchPlatformKey) => {
  const base = await getWorkbenchPlatformUrl(key);
  if (!base) {
    ElMessage.warning('该平台暂未配置跳转地址');
    return;
  }
  window.open(base, '_blank');
};

const handleAdminPlatformClick = async (item: AdminPlatform) => {
  // 对齐数据交易平台工作台：环境字典取地址后直接新窗口打开，不再走 oauthOutbound SSO
  const base = await getWorkbenchPlatformUrl(item.key);
  if (!base) {
    ElMessage.warning('该平台暂未配置跳转地址');
    return;
  }
  window.open(base, '_blank');
};

const goWorkbench = () => {
  showWorkbenchDialog.value = true;
};

const handleCommand = async (command: string) => {
  switch (command) {
    case 'profile':
      router.push('/user/profile');
      break;
    case 'settings':
      break;
    case 'logout':
      try {
        await ElMessageBox.confirm('确定注销并退出系统吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        });
      } catch {
        // 用户取消
        return;
      }
      // 右上角退出：GET /auth/uam/logout（不传 redirect_url；带 token 调完再清本地）
      // 门户与数据交易平台不同：退出后不跳 4A 返回的登录页 url，也不调 /auth/uam/entry，直接回 home 匿名浏览
      try {
        await logoutByUam();
      } catch {
        /* 接口失败仍清本地 */
      }
      userStore.clearSession();
      cartStore.reset();
      // home 在路由白名单内，未登录可直接进入，不会触发 4A 门禁的 entry
      router.replace({ path: '/home' });
      break;
  }
};
</script>

<style lang="scss" scoped>
.home-page {
  width: 100%;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #ffffff;
}

.home-header {
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  width: 100%;
  box-sizing: border-box;
  height: 70px;
  margin: 0;
  padding: 0 24px;
  background: #ffffff;
  display: flex;
  align-items: center;
  flex-shrink: 0;
  z-index: 100;
  overflow: visible;
}

.header-inner {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
}

.header-left {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  height: 100%;
  cursor: pointer;
}

.header-logo {
  height: 40px;
  width: auto;
  object-fit: contain;
}

.header-nav {
  display: flex;
  align-items: center;
  height: 100%;
  margin-left: 80px;
  gap: 24px;
  flex: 1;
  min-width: 0;

  .nav-item {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    padding: 0 20px;
    font-size: 18px;
    font-weight: normal;
    color: #999999;
    cursor: pointer;
    white-space: nowrap;
    text-decoration: none;
    border-radius: 6px;
    transition:
      color 0.2s,
      font-weight 0.2s;

    &__label {
      position: relative;
      display: inline-block;
    }

    &.active .nav-item__label::after {
      content: '';
      position: absolute;
      left: 50%;
      top: calc(100% + 17px);
      transform: translateX(-50%);
      width: 24px;
      height: 4px;
      background: #7c32ae;
      border-radius: 2px;
    }

    &:hover {
      color: #666666;
    }

    &.active {
      color: #333333;
      font-weight: 600;
    }
  }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-shrink: 0;
  height: 100%;
  margin-left: auto;
}

.header-link {
  padding: 0;
  border: none;
  background: transparent;
  font-size: 14px;
  font-weight: 400;
  color: #999999;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.2s;

  &:hover {
    color: #666666;
  }
}

.login-btn {
  box-sizing: border-box;
  height: 32px;
  padding: 0 15px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  font-size: 14px;
  font-weight: 400;
  color: #999999;
  cursor: pointer;
  white-space: nowrap;
  transition:
    color 0.2s,
    background 0.2s,
    border-color 0.2s;

  &:hover {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary);
    color: #ffffff;
  }
}

.admin-entry {
  position: relative;
  display: flex;
  align-items: center;
}

.admin-popover {
  position: absolute;
  top: calc(100% + 10px);
  left: 50%;
  z-index: 200;
  transform: translateX(-50%);
  padding: 24px;
  border-radius: 8px;
  background: #ffffff;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);

  &__arrow {
    position: absolute;
    top: -6px;
    left: 50%;
    width: 12px;
    height: 12px;
    background: #ffffff;
    box-shadow: -2px -2px 4px rgba(0, 0, 0, 0.04);
    transform: translateX(-50%) rotate(45deg);
  }

  &__body {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: flex-start;
    gap: 24px;
  }
}

.admin-platform {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 103px;
  height: 98px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  transition: background 0.2s;

  &__icon-wrap {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 50px;
    height: 50px;
    border-radius: 50%;
    background: #f5f0fd;
    transition: background 0.2s;
  }

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    line-height: 0;

    :deep(svg) {
      width: 32px;
      height: 32px;
      display: block;
    }

    :deep(path) {
      transition: fill 0.2s;
    }
  }

  &__name {
    margin-top: 12px;
    font-weight: 400;
    font-size: 14px;
    color: #404040;
    line-height: 1.4;
    white-space: nowrap;
    transition: color 0.2s;
  }

  &:hover {
    background: #fafafa;

    .admin-platform__icon-wrap {
      background: #7c32ae;
    }

    .admin-platform__icon :deep(path) {
      fill: #ffffff;
    }

    .admin-platform__name {
      color: #7c32ae;
    }
  }
}

.admin-popover-fade-enter-active,
.admin-popover-fade-leave-active {
  transition: opacity 0.2s ease;
}

.admin-popover-fade-enter-from,
.admin-popover-fade-leave-to {
  opacity: 0;
}

.workbench-btn {
  height: 32px;
  padding: 0 16px;
  border: none;
  border-radius: 16px;
  background: #f5f5f5;
  font-size: 14px;
  font-weight: 400;
  color: #999999;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background 0.2s,
    color 0.2s;

  &:hover {
    background: #ebebeb;
    color: #666666;
  }
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 4px 0;
}

.user-avatar {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 50%;

  &--img {
    display: block;
    object-fit: cover;
  }

  &--placeholder {
    background: linear-gradient(135deg, #7c32ae, #5629cb);
    color: #ffffff;
    font-size: 16px;
    font-weight: 600;
    line-height: 32px;
    text-align: center;
  }
}

.user-name {
  font-size: 14px;
  color: #333333;
}

.user-arrow {
  font-size: 12px;
  color: #999999;
}

.home-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  width: 100%;
  margin: 0;
  padding: 0;
  background: #ffffff;
}
</style>

<!-- 深紫主题覆盖层：后置于原浅色样式，逐项对齐效果图 .nav/.drop/.nav-cta -->
<style lang="scss" scoped>
.home-page {
  background: var(--p-page);
}

.home-header {
  height: 64px;
  /* 左右收边由 3.2vw 缩至 1.6vw：Logo 与右侧登录区更贴近屏幕两侧，中部的导航随之更舒展 */
  padding: 0 1.6vw;
  background: rgba(23, 13, 63, 0.92);
  backdrop-filter: blur(16px);
  box-shadow: 0 1px 0 rgba(186, 140, 255, 0.12);
}

.header-left {
  gap: 12px;
}

.header-logo {
  width: 40px;
  height: 40px;
  filter: drop-shadow(0 0 8px rgba(124, 50, 174, 0.35));
}

/* 品牌中英文：效果图为 40px 圆形印章 + 两行文字 */
.header-brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.25;

  .zh {
    font-size: 17px;
    font-weight: 700;
    letter-spacing: 1px;
    white-space: nowrap;
    color: #fff;
  }

  .en {
    font-size: 8px;
    letter-spacing: 2.2px;
    color: var(--p-text-3);
    text-transform: uppercase;
    white-space: nowrap;
  }
}

.header-nav {
  /* 相对整个顶栏绝对定位精确居中（不随左右两侧内容宽度不对称偏移）；
     窄屏媒体查询内回退为 static 左对齐横向滚动 */
  position: absolute;
  left: 50%;
  top: 0;
  height: 100%;
  transform: translateX(-50%);
  margin-left: 0;
  /* 菜单项间距放大（gap + 左右内边距），避免顶栏中部显得空旷 */
  gap: 12px;

  .nav-item {
    height: auto;
    padding: 8px 14px;
    font-size: 16px;
    color: var(--p-text-2);
    letter-spacing: 0.5px;
    border-radius: 9px;

    &.active .nav-item__label::after {
      display: none; // 效果图激活态为渐变胶囊底，不再使用下划线
    }

    &:hover {
      color: #fff;
      background: rgba(124, 50, 174, 0.3);
    }

    &.active {
      color: #fff;
      font-weight: 600;
      background: linear-gradient(135deg, #7c32ae, #5629cb);
    }
  }
}

/* 二级下拉：hover 展开，::before 作为鼠标移动的悬停桥接区 */
.nav-drop {
  position: absolute;
  top: calc(100% + 10px);
  left: 50%;
  min-width: 150px;
  padding: 8px;
  border-radius: 12px;
  background: rgba(28, 18, 72, 0.96);
  backdrop-filter: blur(18px);
  border: 1px solid rgba(186, 140, 255, 0.22);
  box-shadow: 0 18px 44px rgba(0, 0, 20, 0.5);
  opacity: 0;
  pointer-events: none;
  transform: translateX(-50%) translateY(8px);
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
  z-index: 150;

  &::before {
    content: '';
    position: absolute;
    top: -12px;
    left: 0;
    right: 0;
    height: 12px;
  }

  a {
    display: block;
    padding: 8px 12px;
    border-radius: 8px;
    /* 下拉项文字与一级导航保持一致（16px） */
    font-size: 16px;
    color: var(--p-text-2);
    white-space: nowrap;

    &:hover {
      color: #fff;
      background: rgba(124, 50, 174, 0.26);
    }
  }
}

.nav-item:hover .nav-drop {
  opacity: 1;
  pointer-events: auto;
  transform: translateX(-50%) translateY(0);
}

.header-right {
  gap: 12px;
}

.header-link,
.user-name {
  color: var(--p-text-2);
}

.user-arrow {
  color: var(--p-text-3);
}

/* 登录 / 注册 CTA：渐变胶囊 + 品牌发光 */
.login-btn {
  height: 36px;
  padding: 0 22px;
  border-radius: 10px;
  color: #fff;
  background: linear-gradient(90deg, #7c32ae, #5629cb);
  box-shadow: var(--p-glow);

  &:hover {
    border-color: transparent;
    background: linear-gradient(90deg, #8b3ec0, #6236dc);
    color: #fff;
    transform: translateY(-2px);
  }
}

.workbench-btn {
  background: rgba(124, 50, 174, 0.18);
  color: var(--p-text-2);

  &:hover {
    background: rgba(124, 50, 174, 0.3);
    color: #fff;
  }
}

.user-avatar {
  background: linear-gradient(135deg, #7c32ae, #5629cb);
}

/* 管理员入口弹层随顶栏转深色 */
.admin-popover {
  background: rgba(28, 18, 72, 0.98);
  border: 1px solid rgba(186, 140, 255, 0.22);

  &__arrow {
    background: rgba(28, 18, 72, 0.98);
  }
}

.admin-platform {
  &__icon-wrap {
    background: rgba(124, 50, 174, 0.24);
  }

  &__name {
    color: var(--p-text-2);
  }

  &:hover {
    background: rgba(124, 50, 174, 0.22);

    .admin-platform__name {
      color: #fff;
    }
  }
}

.home-main {
  background: transparent;
}

/* 窄屏：导航项已随 px→vw 等比缩放，始终保持 absolute 精确居中；
   不再切回 static 左对齐（放大 / 窄视口跌破 1280px 时导航靠左即由此回退导致），仅适度收紧间距避免拥挤 */
@media (max-width: 1280px) {
  .header-nav {
    gap: 4px;

    .nav-item {
      padding: 6px 8px;
    }
  }

  .header-brand-text .en {
    display: none;
  }
}
</style>

<!-- 非首页顶栏：白底 + 深色文字，覆盖上方深紫主题；仅改配色，不改尺寸/定位/交互 -->
<style lang="scss" scoped>
.home-header--light {
  background: #ffffff;
  backdrop-filter: none;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);

  /* 首页 Logo 的紫色发光在白底上不合适，去除 */
  .header-logo {
    filter: none;
  }

  /* 品牌中英文由白字改为深字 */
  .header-brand-text {
    .zh {
      color: var(--p-ink);
    }

    .en {
      color: #999999;
    }
  }

  /* 一级导航：未激活深灰、hover 品牌紫、激活态保留渐变胶囊底 */
  .header-nav .nav-item {
    color: #666666;

    &:hover {
      color: var(--p-brand);
      background: rgba(124, 50, 174, 0.08);
    }

    &.active {
      color: #ffffff;
      font-weight: 600;
      background: linear-gradient(135deg, #7c32ae, #5629cb);
    }
  }

  /* 二级下拉同步改白底深字 */
  .nav-drop {
    background: #ffffff;
    border: 1px solid #ece5f6;
    box-shadow: 0 12px 32px rgba(26, 18, 48, 0.14);

    a {
      color: #606266;

      &:hover {
        color: var(--p-brand);
        background: rgba(124, 50, 174, 0.08);
      }
    }
  }

  /* 管理员入口 / 用户名 / 箭头 */
  .header-link,
  .user-name {
    color: #606266;

    &:hover {
      color: var(--p-brand);
    }
  }

  .user-arrow {
    color: #909399;
  }

  /* 工作台按钮：浅紫底 + 品牌紫字 */
  .workbench-btn {
    background: #f5f0fd;
    color: var(--p-brand);

    &:hover {
      background: #ece2f8;
      color: var(--p-brand-2);
    }
  }

  /* 管理员入口弹层改白底深字 */
  .admin-popover {
    background: #ffffff;
    border: 1px solid #ece5f6;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);

    &__arrow {
      background: #ffffff;
      box-shadow: none;
    }
  }

  .admin-platform {
    &__icon-wrap {
      background: #f5f0fd;
    }

    &__name {
      color: #404040;
    }

    &:hover {
      background: #faf7fe;

      .admin-platform__icon-wrap {
        background: #7c32ae;
      }

      .admin-platform__icon :deep(path) {
        fill: #ffffff;
      }

      .admin-platform__name {
        color: var(--p-brand);
      }
    }
  }
}
</style>
