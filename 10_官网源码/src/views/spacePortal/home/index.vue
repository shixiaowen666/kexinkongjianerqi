<!--
  标题：      spacePortal/home/index.vue
  功能：      子空间门户首页：Hero + Banner 轮播（≤5）/ 统计条 / 热门产品 8 / 最新需求 6 / 推荐数商 / 场景方案 / 核心优势
  说明：      数据来源 GET /trustspace/portal/{slug}/home（匿名）；7 个行业仅靠 var(--sp-*) 主题变量区分，不写任何行业分支；
              空间停用 / 不存在时渲染 PortalError。
  当前版本：   2.0
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：无稿页只换肤（--sp-brand* / --sp-text* / 12px 圆角，版式不动）
-->
<template>
  <div v-loading="loading" class="sp-home">
    <portal-preview-bar :preview="preview" />
    <portal-error v-if="error" :msg="error.msg" />
    <template v-else-if="data">
      <!-- Hero + Banner -->
      <section class="hero">
        <div class="hero__inner">
          <div class="hero__text">
            <div class="hero__tags"><span v-for="t in tags" :key="t" class="hero__tag">{{ t }}</span></div>
            <h1 class="hero__title">{{ cfg.portalTitle || cfg.spaceName }}</h1>
            <p class="hero__slogan">{{ cfg.slogan || cfg.intro }}</p>
            <div class="hero__ops">
              <el-button class="hero__btn hero__btn--primary" round size="large" @click="go('trade')">进入交易大厅</el-button>
              <el-button class="hero__btn" round size="large" plain @click="go('join')">申请入驻</el-button>
            </div>
          </div>
          <el-carousel v-if="banners.length" class="hero__carousel" height="300px" :interval="5000" indicator-position="outside" arrow="hover">
            <el-carousel-item v-for="b in banners" :key="b.bannerId">
              <a v-if="b.linkUrl" :href="b.linkUrl" class="hero__banner"><img :src="b.url" :alt="b.title || ''" /><span v-if="b.title" class="hero__banner-title">{{ b.title }}</span></a>
              <div v-else class="hero__banner"><img :src="b.url" :alt="b.title || ''" /><span v-if="b.title" class="hero__banner-title">{{ b.title }}</span></div>
            </el-carousel-item>
          </el-carousel>
        </div>
        <div class="hero__stats">
          <div v-for="s in statItems" :key="s.label" class="hero__stat">
            <div class="hero__stat-value">{{ s.value }}<small v-if="s.unit">{{ s.unit }}</small></div>
            <div class="hero__stat-label">{{ s.label }}</div>
          </div>
        </div>
      </section>

      <portal-section title="热门数据产品" subtitle="按成交量排序的本空间在架产品" :more="to('trade')" :empty="!data.hotProducts.length" empty-text="暂无在架产品">
        <div class="grid grid--4">
          <trade-card v-for="p in data.hotProducts" :key="p.itemId" :item="p" :slug="slug" />
        </div>
      </portal-section>

      <portal-section title="最新需求" subtitle="已发布到本空间的数据需求，欢迎数商响应" :more="to('demand')" tint :empty="!data.latestDemands.length" empty-text="暂无发布需求">
        <div class="grid grid--3">
          <demand-card v-for="d in data.latestDemands" :key="d.shelfId" :item="d" :slug="slug" />
        </div>
      </portal-section>

      <portal-section title="推荐数商" subtitle="空间运营方推荐的优质合作伙伴" :more="to('merchant')" :empty="!data.recommendPartners.length" empty-text="暂无推荐数商">
        <div class="grid grid--3">
          <partner-card v-for="p in data.recommendPartners" :key="p.partnerId" :item="p" @open="openPartner" />
        </div>
      </portal-section>

      <portal-section v-if="data.solutions.length" title="场景解决方案" subtitle="面向行业典型场景的数据产品组合方案" tint>
        <div class="grid grid--2">
          <div v-for="s in data.solutions" :key="s.solutionId" class="sol">
            <img v-if="s.archUrl" :src="s.archUrl" class="sol__img" alt="" />
            <div v-else class="sol__img sol__img--ph">{{ s.solutionName[0] }}</div>
            <div class="sol__body">
              <div class="sol__title">{{ s.solutionName }}</div>
              <div class="sol__desc">{{ s.sceneSummary }}</div>
              <div class="sol__meta">关联产品 {{ s.productCount ?? 0 }} · 关联资源 {{ s.resourceCount ?? 0 }}<span v-if="s.publishTime"> · {{ fmtDate(s.publishTime) }}</span></div>
            </div>
          </div>
        </div>
      </portal-section>

      <portal-section title="核心优势" subtitle="可信、合规、高效的行业数据流通基础设施">
        <div class="grid grid--4">
          <div v-for="a in data.advantages" :key="a.title" class="adv">
            <div class="adv__icon"><el-icon :size="26"><component :is="iconOf(a.icon)" /></el-icon></div>
            <div class="adv__title">{{ a.title }}</div>
            <div class="adv__desc">{{ a.desc }}</div>
          </div>
        </div>
      </portal-section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Lock, Connection, Medal, Service, Star } from '@element-plus/icons-vue';
import type { Component } from 'vue';
import { getPortalHome } from '@/api/trustspace/portal';
import type { PortalHomeVo, PortalPartnerVo } from '@/api/trustspace/portal/types';
import { fmtAmount, fmtDate } from '@/utils/trustspace/format';
import { usePortal } from '../components/usePortal';
import PortalPreviewBar from '../components/PortalPreviewBar.vue';
import PortalError from '../components/PortalError.vue';
import PortalSection from '../components/PortalSection.vue';
import TradeCard from '../components/TradeCard.vue';
import DemandCard from '../components/DemandCard.vue';
import PartnerCard from '../components/PartnerCard.vue';

const { slug, to, go, router, loading, error, load, preview } = usePortal();
const data = ref<PortalHomeVo>();
const cfg = computed(() => data.value!.config);
const banners = computed(() => (cfg.value.banners || []).filter((b) => b.url).slice(0, 5));
const tags = computed(() => (cfg.value.industryTags || '').split(/[,，]/).filter(Boolean).slice(0, 4));
const statItems = computed(() => {
  const s = cfg.value.stats;
  if (!s) return [];
  return [
    { label: '在架产品', value: s.productCount },
    { label: '在架资源', value: s.resourceCount },
    { label: '合作数商', value: s.partnerCount },
    { label: '发布需求', value: s.demandCount },
    { label: '累计订单', value: s.orderCount },
    { label: '累计交易额', value: fmtAmount(s.tradeAmount).replace(' 万', ''), unit: Number(s.tradeAmount) >= 10000 ? '万元' : '元' }
  ];
});
const ICONS: Record<string, Component> = { Lock, Connection, Medal, Service };
const iconOf = (name: string) => ICONS[name] || Star;
const openPartner = (p: PortalPartnerVo) => router.push({ path: to('merchant'), query: { id: String(p.partnerId) } });

const fetch = () => load(async () => (data.value = (await getPortalHome(slug.value)).data));
watch(slug, fetch, { immediate: true });
</script>

<style lang="scss" scoped>
.sp-home { min-height: 60vh; }
.hero {
  position: relative;
  background: var(--sp-hero-gradient);
  color: #fff;
  &__inner { max-width: 1200px; margin: 0 auto; padding: 56px 24px 40px; display: grid; grid-template-columns: 1fr 520px; gap: 40px; align-items: center; > * { min-width: 0; } }
  &__tags { display: flex; gap: 8px; margin-bottom: 16px; }
  &__tag { padding: 2px 10px; border-radius: 12px; background: rgba(255, 255, 255, 0.18); font-size: 12px; }
  &__title { margin: 0 0 14px; font-size: 40px; font-weight: 700; letter-spacing: 1px; }
  &__slogan { margin: 0 0 28px; font-size: 16px; line-height: 1.8; opacity: 0.92; max-width: 520px; }
  &__btn.el-button { height: 44px; padding: 0 28px; font-size: 15px; border-color: #fff; color: #fff; background: transparent;
    &--primary { background: #fff; color: var(--sp-brand-dark); &:hover { background: var(--sp-brand-light); color: var(--sp-brand-dark); } }
    &:hover { background: rgba(255, 255, 255, 0.15); color: #fff; } }
  &__carousel { border-radius: 12px; overflow: hidden; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25); max-width: 100%; }
  &__banner { position: relative; display: block; width: 100%; height: 100%; img { width: 100%; height: 100%; object-fit: cover; display: block; } }
  &__banner-title { position: absolute; left: 0; right: 0; bottom: 0; padding: 10px 16px; background: linear-gradient(transparent, rgba(0, 0, 0, 0.6)); font-size: 14px; color: #fff; }
  &__stats { max-width: 1200px; margin: 0 auto; padding: 0 24px 32px; display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; }
  &__stat { padding: 14px 16px; border-radius: 12px; background: rgba(255, 255, 255, 0.12); backdrop-filter: blur(4px); }
  &__stat-value { font-size: 26px; font-weight: 700; line-height: 1.2; small { font-size: 12px; margin-left: 4px; font-weight: 400; opacity: 0.85; } }
  &__stat-label { margin-top: 4px; font-size: 12px; opacity: 0.85; }
}
.grid { display: grid; gap: 16px; > * { min-width: 0; } &--4 { grid-template-columns: repeat(4, 1fr); } &--3 { grid-template-columns: repeat(3, 1fr); } &--2 { grid-template-columns: repeat(2, 1fr); } }
.sol { display: flex; gap: 16px; padding: 16px; background: #fff; border-radius: 12px; border: 1px solid var(--sp-border-light);
  &__img { width: 160px; height: 110px; border-radius: 8px; object-fit: cover; flex-shrink: 0; &--ph { display: flex; align-items: center; justify-content: center; background: var(--sp-brand-light); color: var(--sp-brand); font-size: 36px; font-weight: 700; } }
  &__body { flex: 1; min-width: 0; }
  &__title { font-size: 16px; font-weight: 600; color: var(--sp-text); margin-bottom: 6px; }
  &__desc { font-size: 13px; color: var(--sp-text-secondary); line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  &__meta { margin-top: 8px; font-size: 12px; color: var(--sp-text-secondary); } }
.adv { padding: 24px 20px; background: #fff; border-radius: 12px; border: 1px solid var(--sp-border-light); text-align: center;
  &__icon { width: 56px; height: 56px; margin: 0 auto 14px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--sp-brand-light); color: var(--sp-brand); }
  &__title { font-size: 16px; font-weight: 600; color: var(--sp-text); margin-bottom: 8px; }
  &__desc { font-size: 13px; color: var(--sp-text-secondary); line-height: 1.7; } }
@media (max-width: 1024px) {
  .hero__inner { grid-template-columns: 1fr; }
  .hero__stats { grid-template-columns: repeat(3, 1fr); }
  .grid--4, .grid--3 { grid-template-columns: repeat(2, 1fr); }
  .grid--2 { grid-template-columns: 1fr; }
}
@media (max-width: 768px) {
  .hero__inner { padding: 32px 16px 24px; gap: 20px; }
  .hero__title { font-size: 26px; }
  .hero__slogan { font-size: 14px; }
  .hero__ops { display: flex; flex-wrap: wrap; gap: 8px; :deep(.el-button + .el-button) { margin-left: 0; } }
  .hero__stats { grid-template-columns: repeat(2, 1fr); padding: 0 16px 24px; }
  .hero__stat-value { font-size: 20px; }
  .grid--4, .grid--3 { grid-template-columns: 1fr; }
  .sol { flex-direction: column; &__img { width: 100%; height: 140px; } }
}
</style>
