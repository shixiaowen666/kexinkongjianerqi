<!--
  标题：      spacePortal/about/index.vue
  功能：      子空间门户 · 空间介绍：空间定位（positioning）/ 简介（intro）/ 主要数据来源（main_sources）/ 运营主体 / 统计 / 核心优势 / 战略与核心伙伴
  说明：      数据来源 GET /trustspace/portal/{slug}/about（匿名）；联系人 / 电话由后端按 MaskUtils 脱敏（赵* / 138****1003），前端不做二次处理。
  当前版本：   2.1
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-12 AI研发（W2）移动端断点；联系信息（脱敏）；第 5 轮：「政策与公告」区块（W4 GET /trustspace/knowledge/public，抽屉 v-html 正文已由后端 sanitize）
              2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：无稿页只换肤（--sp-brand* / --sp-text* / 12px 圆角 / sp-btn-primary / sp-tag，版式不动）
-->
<template>
  <div v-loading="loading" class="sp-about">
    <portal-error v-if="error" :msg="error.msg" />
    <template v-else-if="d">
      <div class="sp-about__banner">
        <div class="sp-about__banner-inner">
          <div class="sp-about__tags"><span v-for="t in d.industryTagList" :key="t" class="sp-about__tag">{{ t }}</span></div>
          <h1>{{ d.config.portalTitle || d.config.spaceName }}</h1>
          <p>{{ d.config.slogan }}</p>
        </div>
      </div>
      <div class="sp-about__body">
        <section class="blk">
          <h2 class="blk__title">空间定位</h2>
          <p class="blk__text">{{ d.config.positioning || d.config.intro || '暂无介绍' }}</p>
          <p v-if="d.config.positioning && d.config.intro" class="blk__text blk__text--sub">{{ d.config.intro }}</p>
          <!-- R9 UA-51：信息块 4+1 孤块 → 「生效时间 / 门户发布」合并为一块，4 列整行 -->
          <div class="blk__kv">
            <div><span>运营主体</span><b>{{ d.config.operatorSubject || '—' }}</b></div>
            <div><span>空间负责人</span><b data-testid="about-contact">{{ d.contactName || '—' }}<template v-if="d.contactPhone"> · {{ d.contactPhone }}</template></b></div>
            <div><span>空间编码</span><b>{{ d.config.spaceCode }}</b></div>
            <div><span>生效 / 门户发布</span><b>{{ fmtDate(d.config.effectiveTime) }} <i class="blk__kv-sep">/</i> {{ fmtDate(d.config.publishTime) }}</b></div>
          </div>
        </section>
        <section v-if="d.config.stats" class="stats">
          <div v-for="s in statItems" :key="s.label" class="stats__item"><b>{{ s.value }}</b><span>{{ s.label }}</span></div>
        </section>
        <section class="blk">
          <h2 class="blk__title">主要数据来源</h2>
          <div v-if="d.mainSourceList.length" class="sources"><div v-for="(s, i) in d.mainSourceList" :key="s" class="sources__item"><span class="sources__idx">{{ i + 1 }}</span>{{ s }}</div></div>
          <p v-else class="blk__text">暂未公开</p>
        </section>
        <section class="blk">
          <h2 class="blk__title">核心优势</h2>
          <div class="adv-grid">
            <div v-for="a in d.advantages" :key="a.title" class="adv"><div class="adv__title">{{ a.title }}</div><div class="adv__desc">{{ a.desc }}</div></div>
          </div>
        </section>
        <section v-if="policies.length" class="blk" data-testid="about-policy">
          <h2 class="blk__title">政策与公告</h2>
          <ul class="policy">
            <li v-for="k in policies" :key="String(k.id)" class="policy__item" @click="openPolicy(k)">
              <span v-if="k.topFlag === '1'" class="policy__top">置顶</span>
              <span class="policy__title">{{ k.title }}</span>
              <span class="policy__meta">{{ k.source || k.categoryName }}<template v-if="k.effectiveDate"> · {{ fmtDate(k.effectiveDate) }}</template></span>
            </li>
          </ul>
        </section>
        <section v-if="d.strategicPartners.length" class="blk">
          <h2 class="blk__title">战略与核心伙伴</h2>
          <div class="pgrid" :class="{ 'pgrid--2': d.strategicPartners.length % 3 === 1 && d.strategicPartners.length % 2 === 0 }"><partner-card v-for="p in d.strategicPartners" :key="p.partnerId" :item="p" @open="openPartner" /></div>
        </section>
        <section class="cta">
          <div><div class="cta__title">加入{{ d.config.spaceName }}</div><div class="cta__desc">成为数据商 / 服务商，发布产品、响应需求、共建行业数据生态</div></div>
          <el-button size="large" class="cta__btn" round @click="go('join')">申请入驻</el-button>
        </section>
      </div>
    </template>
    <el-drawer v-model="policyDrawer" :size="drawerSize" :title="policy?.title || '政策与公告'" class="sp-drawer sp-policy-drawer" destroy-on-close>
      <div v-loading="policyLoading" class="policy-detail" data-testid="policy-detail">
        <template v-if="policy">
          <div class="policy-detail__meta">
            <span>{{ policy.categoryName || policy.category }}</span>
            <span v-if="policy.source">来源：{{ policy.source }}</span>
            <span v-if="policy.effectiveDate">生效：{{ fmtDate(policy.effectiveDate) }}</span>
            <span v-if="policy.readCount !== undefined">阅读 {{ policy.readCount }}</span>
          </div>
          <p v-if="policy.summary" class="policy-detail__summary">{{ policy.summary }}</p>
          <!-- 正文为后端 sanitize 后的富文本（script / iframe / on* / javascript: 已剔除） -->
          <div class="policy-detail__content" v-html="policy.content || ''" />
          <div v-if="policy.attachments?.length" class="policy-detail__files">
            <div class="policy-detail__files-title">附件</div>
            <a v-for="f in policy.attachments" :key="String(f.ossId)" :href="f.url" target="_blank" rel="noopener" class="policy-detail__file">{{ f.fileName || f.url }}</a>
          </div>
        </template>
        <div v-else-if="!policyLoading" class="policy-detail__empty">该内容不存在或未发布</div>
      </div>
      <template #footer><el-button @click="policyDrawer = false">关闭</el-button></template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { getPortalAbout, getPortalKnowledge, listPortalKnowledge } from '@sx2b/api/trustspace/portal';
import type { PortalAboutVo, PortalKnowledgeVo, PortalPartnerVo } from '@sx2b/api/trustspace/portal/types';
import { fmtAmount, fmtDate } from '@sx2b/utils/trustspace/format';
import { usePortal } from '../components/usePortal';
import PortalError from '../components/PortalError.vue';
import PartnerCard from '../components/PartnerCard.vue';

const { slug, to, go, router, loading, error, load } = usePortal();
const d = ref<PortalAboutVo>();
const statItems = computed(() => {
  const s = d.value?.config.stats;
  if (!s) return [];
  return [
    { label: '在架产品', value: s.productCount },
    { label: '在架资源', value: s.resourceCount },
    { label: '合作数商', value: s.partnerCount },
    { label: '发布需求', value: s.demandCount },
    { label: '累计订单', value: s.orderCount },
    { label: '累计交易额（元）', value: fmtAmount(s.tradeAmount) }
  ];
});
const openPartner = (p: PortalPartnerVo) => router.push({ path: to('merchant'), query: { id: String(p.partnerId) } });
/** 政策与公告（W4 公开知识 POLICY，取 5 条；失败 / 无数据时区块隐藏） */
const policies = ref<PortalKnowledgeVo[]>([]);
const policy = ref<PortalKnowledgeVo>();
const policyDrawer = ref(false);
const policyLoading = ref(false);
const drawerSize = computed(() => (typeof window !== 'undefined' && window.innerWidth <= 768 ? '100%' : '720px'));
const loadPolicies = async (spaceId?: number | string) => {
  try {
    policies.value = (await listPortalKnowledge(spaceId, 'POLICY', 5)).data || [];
  } catch {
    policies.value = [];
  }
};
const openPolicy = async (k: PortalKnowledgeVo) => {
  policyDrawer.value = true;
  policy.value = undefined;
  policyLoading.value = true;
  try {
    policy.value = (await getPortalKnowledge(k.id, d.value?.config.spaceId)).data;
  } catch {
    policy.value = undefined;
  } finally {
    policyLoading.value = false;
  }
};
const fetch = () =>
  load(async () => {
    d.value = (await getPortalAbout(slug.value)).data;
    await loadPolicies(d.value?.config.spaceId);
  });
watch(slug, fetch, { immediate: true });
</script>

<style lang="scss" scoped>
.sp-about {
  min-height: 60vh;
  &__banner { background: var(--sp-hero-gradient); color: #fff; }
  &__banner-inner { max-width: 1200px; margin: 0 auto; padding: 56px 24px; h1 { margin: 0 0 10px; font-size: 36px; } p { margin: 0; font-size: 16px; opacity: 0.9; } }
  &__tags { display: flex; gap: 8px; margin-bottom: 14px; }
  &__tag { padding: 2px 10px; border-radius: 12px; background: rgba(255, 255, 255, 0.18); font-size: 12px; }
  &__body { max-width: 1200px; margin: 24px auto 48px; padding: 0 24px; display: flex; flex-direction: column; gap: 20px; }
}
.blk { padding: 28px; background: #fff; border-radius: 12px; border: 1px solid var(--sp-border-light);
  &__title { position: relative; margin: 0 0 16px; padding-left: 14px; font-size: 20px; font-weight: 600; color: var(--sp-text); &::before { content: ''; position: absolute; left: 0; top: 4px; bottom: 4px; width: 4px; border-radius: 2px; background: var(--sp-brand-gradient); } }
  &__text { margin: 0; font-size: 15px; line-height: 1.9; color: var(--sp-text-regular); &--sub { margin-top: 10px; color: var(--sp-text-secondary); font-size: 14px; } }
  &__kv { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 20px; div { padding: 12px 14px; border-radius: 8px; background: var(--sp-brand-light); display: flex; flex-direction: column; gap: 4px; } span { font-size: 13px; color: var(--sp-text-secondary); } b { font-size: 14px; color: var(--sp-text); font-weight: 600; } }
  &__kv-sep { font-style: normal; color: var(--sp-text-secondary); font-weight: 400; margin: 0 2px; } }
// R9 UA-51：统计卡标签 11/12 → 13px，卡 padding 20，数字与标签间距 4
.stats { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; &__item { padding: 20px 16px; border-radius: 12px; background: #fff; border: 1px solid var(--sp-border-light); text-align: center; b { display: block; font-size: 26px; line-height: 1.2; color: var(--sp-brand); font-weight: 700; margin-bottom: 4px; } span { font-size: 13px; color: var(--sp-text-secondary); } } }
.sources { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; &__item { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 8px; background: var(--sp-page-bg); border: 1px solid var(--sp-border-light); font-size: 14px; color: var(--sp-text); } &__idx { width: 24px; height: 24px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: var(--sp-brand); color: #fff; font-size: 12px; flex-shrink: 0; } }
.adv-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.adv { padding: 16px; border-radius: 8px; background: var(--sp-brand-light); &__title { font-weight: 600; color: var(--sp-brand-dark); margin-bottom: 6px; } &__desc { font-size: 13px; color: var(--sp-text-regular); line-height: 1.7; } }
// R9 UA-51：伙伴卡 3 列固定 → 伙伴数为 4 / 2 时用 2 列，其余 3 列（避免 3+1 孤卡）
.pgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; &--2 { grid-template-columns: repeat(2, 1fr); } }
.cta { display: flex; align-items: center; justify-content: space-between; padding: 28px 32px; border-radius: 12px; background: var(--sp-hero-gradient); color: #fff;
  &__title { font-size: 22px; font-weight: 600; margin-bottom: 6px; } &__desc { font-size: 14px; opacity: 0.9; }
  &__btn.el-button { background: #fff; border-color: #fff; color: var(--sp-brand-dark); padding: 0 32px; height: 44px; } }
@media (max-width: 1024px) { .stats { grid-template-columns: repeat(3, 1fr); } .blk__kv, .adv-grid { grid-template-columns: repeat(2, 1fr); } .pgrid, .sources { grid-template-columns: 1fr; } }
@media (max-width: 768px) {
  .sp-about__banner-inner { padding: 32px 16px; h1 { font-size: 24px; } }
  .sp-about__body { padding: 0 16px; }
  .blk { padding: 16px; }
  .stats { grid-template-columns: repeat(2, 1fr); }
  .blk__kv, .adv-grid { grid-template-columns: 1fr; }
  .cta { flex-direction: column; gap: 16px; text-align: center; padding: 20px; }
}
.policy { list-style: none; margin: 0; padding: 0;
  &__item { display: flex; align-items: center; gap: 10px; padding: 12px 4px; border-bottom: 1px dashed var(--sp-border-light); cursor: pointer; &:last-child { border-bottom: none; } &:hover .policy__title { color: var(--sp-brand); } }
  &__top { flex-shrink: 0; padding: 1px 6px; border-radius: 4px; font-size: 11px; background: var(--sp-brand); color: #fff; }
  &__title { flex: 1; min-width: 0; font-size: 14px; color: var(--sp-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color 0.15s; }
  &__meta { flex-shrink: 0; font-size: 12px; color: var(--sp-text-secondary); } }
.policy-detail { min-height: 200px; padding: 0 4px;
  &__meta { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-bottom: 12px; font-size: 12px; color: var(--sp-text-secondary); }
  &__summary { margin: 0 0 16px; padding: 10px 12px; border-radius: 6px; background: var(--sp-brand-light); color: var(--sp-text-regular); font-size: 13px; line-height: 1.8; }
  &__content { font-size: 14px; line-height: 1.9; color: var(--sp-text); word-break: break-word; :deep(img) { max-width: 100%; } :deep(table) { max-width: 100%; border-collapse: collapse; } :deep(a) { color: var(--sp-brand); } }
  &__files { margin-top: 20px; padding-top: 12px; border-top: 1px solid var(--sp-border-light); } &__files-title { font-size: 13px; font-weight: 600; color: var(--sp-text); margin-bottom: 6px; }
  &__file { display: block; font-size: 13px; color: var(--sp-brand); line-height: 1.9; }
  &__empty { padding: 48px 0; text-align: center; color: var(--sp-text-secondary); font-size: 13px; } }
@media (max-width: 768px) { .policy__meta { display: none; } }
</style>
