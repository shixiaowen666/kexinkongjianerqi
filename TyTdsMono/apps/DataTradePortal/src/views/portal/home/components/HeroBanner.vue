<!--
  标题：      HeroBanner.vue
  功能：      首页深紫科技风首屏（GPU 粒子 Logo + 品牌标语 + 双 CTA + 统计数字条）
  说明：      保留 websiteStore 的 bannerType=1 Banner 数据加载，有 Banner 时作为低透明背景层；
              粒子由 HeroParticles.vue 驱动（three.js），WebGL 不可用自动降级 CSS 渐变底；
              「进入交易大厅」沿用原跨端口跳转逻辑；板块锚点按钮滚动到首页对应 id
  当前版本：  2.2
  创建信息：  Created by 黄斌斌
  修改记录：
              CodeBuddy - 2026-09-21：替换为基于 el-carousel 的多 Banner 轮播，接入 websiteStore
  修改人：       沈鑫
    -  2026-12-03：按深紫主题效果图重构首屏（粒子、标语、统计条、锚点按钮），Banner 改为背景兼容层；首屏底色对齐效果图 v6（径向渐变沉入 #170C48）并增加 260px 底部渐隐遮罩，消除与特色服务的分割感
    -  2026-12-07：「进入交易大厅」按钮换行独立展示；压缩首屏垂直间距（标题/描述/按钮区/内层留白）；首屏高度改为 calc(100vh - 64px) 扣除 sticky 顶栏占位（顶栏经 postcss 转 vw，与窗口等比缩放），标题区上移使四个统计数据完整落在首屏视口内；标题区与统计条间距过大，内层改回垂直居中并清零顶部留白，剩余空间均分到上下两侧，两块内容相互靠拢；锚点按钮「特色服务」更名为「特色业务」
    -  2026-12-11：「进入交易大厅」跳转改为数据市场拆分后的数据产品页 /data-product（含跨端口整页跳转）
-->
<template>
  <section class="hero-banner" id="top">
    <!-- 有 Banner 时作为淡背景（保持原门户后台可配置 Banner 的能力，不遮挡粒子与文案） -->
    <el-carousel
      v-if="activeBanners.length"
      class="hero-banner__bg"
      height="100%"
      :interval="5000"
      arrow="never"
      :indicator-position="'none'"
      :autoplay="true"
    >
      <el-carousel-item v-for="item in activeBanners" :key="item.bannerId">
        <img class="hero-banner__bg-img" :src="item.ossIdFileUrl" :alt="item.bannerName" loading="lazy" />
      </el-carousel-item>
    </el-carousel>

    <HeroParticles />

    <div class="hero-banner__inner">
      <div class="hero-badge"><span class="sp">✦</span><span class="sp">✦</span>山西省人民政府批准 · 省级持牌数据交易机构建设运营</div>
      <h1 class="hero-title">山西可信数据空间</h1>
      <div class="hero-sub">可信可控 · 可追溯 · 可计量&nbsp;&nbsp;——&nbsp;&nbsp;构建数据要素<b>高效流通</b>新范式</div>
      <p class="hero-desc">
        以「数字合约 · 使用控制 · 隐私计算 · 区块链存证 · 智能合约」五大技术构筑"可用不可见、可控可计量"流通底座，
        让数据供得出、流得动、用得好、保得住。
      </p>
      <div class="hero-actions">
        <!-- 主/次锚点按钮一行；「进入交易大厅」按需求单独换行展示（flex-basis:100% 强制换行） -->
        <button class="btn btn-primary" type="button" @click="scrollToSection('eco')">特色业务</button>
        <button class="btn btn-ghost" type="button" @click="scrollToSection('tools')">工具资源</button>
        <button class="btn btn-text" type="button" @click="handleEnter">进入交易大厅 →</button>
      </div>
    </div>

    <StatsBar />
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useWebsiteStore, type BannerScene as SceneValue } from '@/store/modules/website';
import HeroParticles from './hero/HeroParticles.vue';
import StatsBar from './StatsBar.vue';

const router = useRouter();
const websiteStore = useWebsiteStore();
const { activeBanners, activeScene } = storeToRefs(websiteStore);

/** 默认进入时切换到「首页」场景并按需加载 Banner */
const ensureSceneLoaded = async (scene: SceneValue) => {
  if (websiteStore.activeScene !== scene) {
    websiteStore.setActiveScene(scene);
  }
  await websiteStore.loadBanners(scene);
};

onMounted(() => {
  // 首页组件对应 bannerType=1（首页 Banner）
  ensureSceneLoaded(1);
});

/** 监听激活场景变化：若数据未加载则按需补拉（兼容父级切换场景） */
watch(activeScene, (scene) => {
  if (websiteStore.bannerMap[scene].length === 0 && !websiteStore.loadingMap[scene]) {
    websiteStore.loadBanners(scene);
  }
});

/** 离开首页时清理：避免下次进入残留旧场景，并释放 loading 状态 */
onBeforeUnmount(() => {
  websiteStore.loadingMap[1] = false;
});

const PORTAL_PORT_BY_WEBSITE_PORT: Record<string, string> = {
  '20088': '20086',
  '30088': '30086'
};

/** 进入数据产品：沿用原跨端口跳转（官网端口 → 门户端口）逻辑 */
const handleEnter = () => {
  const portalPort = PORTAL_PORT_BY_WEBSITE_PORT[window.location.port];
  if (!portalPort) {
    router.push('/data-product');
    return;
  }
  window.location.assign(`${window.location.protocol}//${window.location.hostname}:${portalPort}/data-product`);
};

/** 滚动到首页板块（与顶栏 /home#id 锚点一致） */
const scrollToSection = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
};
</script>

<style lang="scss" scoped>
.hero-banner {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  /* 首屏总高 = sticky 顶栏（64px 经 postcss 转 vw，随窗口等比缩放）+ 本区块；
     必须扣除顶栏高度，否则统计条会被挤到视口外（首屏展示不全） */
  min-height: calc(100vh - 64px);
  /* 顶栏为 sticky 占文档流（非 fixed 覆盖），此 padding 仅作顶栏下方的呼吸间距 */
  padding-top: 64px;
  box-sizing: border-box;
  overflow: hidden;
  /* v6 首屏底色：径向渐变精确沉到 #170C48，与特色服务渐变顶色无缝衔接 */
  background: radial-gradient(ellipse 130% 95% at 50% 36%, #45279b 0%, #33208c 26%, #251569 52%, #1a0e54 76%, #170c48 100%);
  color: #fff;
}

/* 首屏底部沉入特色服务同色（#170C48）：让粒子纹理自然隐去，消除硬边（对齐效果图 .hero::after） */
.hero-banner::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 260px;
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(180deg, rgba(23, 12, 72, 0) 0%, rgba(23, 12, 72, 0.38) 42%, rgba(23, 12, 72, 0.82) 76%, #170c48 100%);
}

.hero-banner__bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  opacity: 0.15;

  :deep(.el-carousel__container) {
    height: 100% !important;
  }
}

.hero-banner__bg-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.hero-banner__inner {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  /* 垂直居中：剩余空间均分到标题区上方与按钮下方，标题区与统计条相互靠拢；
     （首屏高度已扣除 sticky 顶栏，居中也不会把统计条挤出视口） */
  justify-content: center;
  text-align: center;
  padding: 0 20px;
  pointer-events: none; // 让粒子画布可接收点击（点击切换聚散）

  button {
    pointer-events: auto;
  }
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 20px;
  border: 1px solid rgba(251, 220, 146, 0.35);
  border-radius: 999px;
  background: rgba(23, 13, 63, 0.35);
  font-size: 13px;
  letter-spacing: 1px;
  color: var(--p-gold-soft);

  .sp {
    font-size: 11px;
  }
}

.hero-title {
  margin: 18px 0 10px;
  font-size: clamp(38px, 5vw, 68px);
  font-weight: 700;
  letter-spacing: 8px;
  text-shadow: 0 6px 30px rgba(124, 50, 174, 0.6);
}

.hero-sub {
  font-size: clamp(16px, 1.6vw, 22px);
  color: var(--p-text-2);
  letter-spacing: 2px;

  b {
    color: var(--p-gold-soft);
    font-weight: 600;
  }
}

.hero-desc {
  max-width: 760px;
  margin: 16px auto 0;
  font-size: 14px;
  line-height: 1.8;
  color: var(--p-text-3);
}

.hero-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 24px;
}

.btn {
  min-width: 150px;
  height: 46px;
  padding: 0 26px;
  border-radius: 10px;
  font-size: 14px;
  letter-spacing: 1px;
  cursor: pointer;
  transition:
    transform 0.25s,
    box-shadow 0.25s,
    background 0.25s;

  &:hover {
    transform: translateY(-2px);
  }
}

.btn-primary {
  border: none;
  color: #fff;
  background: linear-gradient(90deg, #7c32ae, #5629cb);
  box-shadow: var(--p-glow);
}

.btn-ghost {
  border: 1px solid rgba(196, 168, 255, 0.65);
  color: #fff;
  background: rgba(124, 50, 174, 0.12);

  &:hover {
    background: rgba(124, 50, 174, 0.3);
  }
}

.btn-text {
  min-width: 0;
  border: none;
  background: transparent;
  color: var(--p-gold-soft);
  // 占满一整行，把「进入交易大厅」从锚点按钮行换到下一行单独展示
  flex-basis: 100%;
}

// 矮视口（如 1366x768 笔记本）兜底：进一步压缩文案高度，保证统计条不滚出首屏
@media (max-height: 760px) {
  .hero-desc {
    display: -webkit-box;
    overflow: hidden;
    font-size: 13px;
    line-height: 1.7;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .hero-title {
    margin: 12px 0 8px;
    letter-spacing: 6px;
  }
}

@media (max-width: 679px) {
  .hero-title {
    letter-spacing: 4px;
  }

  .hero-desc {
    font-size: 13px;
  }

  .btn {
    min-width: 120px;
    padding: 0 16px;
  }
}
</style>
