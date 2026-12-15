<!--
  标题：      spacePortal/merchant/index.vue
  功能：      子空间门户 · 数商大厅：左侧筛选（伙伴类型 / 等级 / 身份 / 能力标签）+ 搜索卡 + 结果条 + 两列 PartnerCard + 分页 + 数商主页抽屉（档案 / 能力 / 在架产品 / 发起合作咨询）
  说明：      数据来源 GET /trustspace/portal/{slug}/merchant[/{id}]（匿名，联系方式后端已脱敏）；?id= 直接打开抽屉（首页推荐 / 产品详情跳入）。
              【阶段 2 UI R6】按《门户UI.zip》数据市场-数商大厅.png 重排：sp-container → sp-page-title「数商大厅」→ sp-list-layout
              （左 sp-filter 分组勾选块 + 「重置」；右 sp-search-card「搜索想要的数商：」→ sp-result-bar「共找到 N 个结果」→ sp-card-grid 两列 PartnerCard → sp-pagination）。
              去掉一期渐变横幅；能力标签为本地筛选（接口参数仅 partnerLevel / role / subjectType / keyword，功能不动）。
              数商主页抽屉保留（多页签档案，符合 docs/11 抽屉例外）并换肤 sp-*；2026-12-13 阶段 E 用户 Bug：原 with-header=false 无关闭按钮 → 改 sp-drawer（标题 + 右上 × + 底部关闭）。保留 .bar__search / .pcard / .el-drawer 供 e2e_w2_portal.py 第 8 步。
  当前版本：   3.1
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-13 v3.1 架构师：search() 保留 query.partnerId（生态端 P20「查看伙伴门户主页」留痕，e2e_w3 第 11 步依赖）；
              2026-12-12 AI研发（W2）移动端断点、total=0 隐藏分页、抽屉全宽；打开数商主页抽屉调用 visit 埋点一次（PARTNER）；2026-12-12 第 5 轮：进入列表页埋点 COLUMN
              2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：按数商大厅设计稿重排 + 抽屉换肤
-->
<template>
  <div class="sp-merchant sp-container">
    <h1 class="sp-page-title">数商大厅 <span class="sp-page-title__sub">{{ space?.spaceName || '可信数据空间' }} · 已入驻的数据商 / 服务商 / 第三方机构，按战略、核心、普通三级分层</span></h1>

    <div class="sp-list-layout">
      <aside class="sp-filter">
        <div class="sp-filter__head">
          <span class="sp-filter__head-icon"><el-icon><filter /></el-icon></span>
          筛选条件
          <span class="sp-filter__reset" @click="reset"><el-icon><refresh-left /></el-icon>重置</span>
        </div>
        <div class="sp-filter__body">
          <div class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><office-building /></el-icon>伙伴类型<span class="sp-filter__any" :class="{ 'is-active': !query.subjectType }" @click="set('subjectType', '')">不限</span></div>
            <div class="sp-filter__opts">
              <span v-for="o in SUBJECT_TYPE_OPTIONS" :key="o.value" class="sp-filter__opt" :class="{ 'is-active': query.subjectType === o.value }" @click="set('subjectType', query.subjectType === o.value ? '' : o.value)">{{ o.label }}</span>
            </div>
          </div>
          <div class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><medal /></el-icon>伙伴等级<span class="sp-filter__any" :class="{ 'is-active': !query.partnerLevel }" @click="set('partnerLevel', '')">不限</span></div>
            <div class="sp-filter__opts">
              <span v-for="o in PARTNER_LEVEL_OPTIONS" :key="o.value" class="sp-filter__opt" :class="{ 'is-active': query.partnerLevel === o.value }" @click="set('partnerLevel', query.partnerLevel === o.value ? '' : o.value)">{{ o.label }}</span>
            </div>
          </div>
          <div class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><user /></el-icon>身份<span class="sp-filter__any" :class="{ 'is-active': !query.role }" @click="set('role', '')">不限</span></div>
            <div class="sp-filter__opts">
              <span v-for="o in PARTNER_ROLE_OPTIONS" :key="o.value" class="sp-filter__opt" :class="{ 'is-active': query.role === o.value }" @click="set('role', query.role === o.value ? '' : o.value)">{{ o.label }}</span>
            </div>
          </div>
          <div v-if="capabilityOptions.length" class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><collection-tag /></el-icon>能力标签<span class="sp-filter__any" :class="{ 'is-active': !local.tag }" @click="local.tag = ''">不限</span></div>
            <div class="sp-filter__opts">
              <span v-for="t in capabilityOptions" :key="t" class="sp-filter__opt" :class="{ 'is-active': local.tag === t }" @click="local.tag = local.tag === t ? '' : t">{{ t }}</span>
            </div>
          </div>
        </div>
      </aside>

      <main class="list">
        <div class="sp-search-card">
          <div class="sp-search bar__search">
            <el-icon class="sp-search__icon"><search /></el-icon>
            <span class="sp-search__label">搜索想要的数商：</span>
            <el-input v-model="query.keyword" placeholder="数商名称、简介或能力标签" clearable maxlength="50" @keyup.enter="search" @clear="search" />
            <el-button class="sp-search__btn" @click="search"><el-icon class="mr-1"><promotion /></el-icon>搜索</el-button>
          </div>
        </div>

        <div class="sp-result-bar">
          <span class="sp-result-bar__total bar__total">共找到 <b>{{ shown.length === rows.length ? total : shown.length }}</b> 个结果</span>
          <div class="sp-result-bar__controls">
            <el-select :model-value="query.partnerLevel || ''" placeholder="全部等级" @change="set('partnerLevel', $event)">
              <el-option label="全部等级" value="" />
              <el-option v-for="o in PARTNER_LEVEL_OPTIONS" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
            <el-select v-model="local.sort">
              <el-option v-for="o in SORTS" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
          </div>
        </div>

        <div v-loading="loading" class="list__grid-wrap">
          <portal-error v-if="error" :msg="error.msg" :slug="slug" />
          <div v-else-if="shown.length" class="sp-card-grid">
            <partner-card v-for="p in shown" :key="p.partnerId" :item="p" @open="openDetail(p.partnerId)" />
          </div>
          <div v-else-if="!loading" class="sp-empty empty-tip">没有符合条件的数商，试试调整筛选条件</div>
        </div>
        <div v-if="total > 0 && total > pageSize" class="sp-pagination">
          <el-pagination v-model:current-page="pageNum" :page-size="pageSize" :total="total" layout="prev, pager, next, jumper" background @current-change="fetch" />
        </div>
      </main>
    </div>

    <el-drawer v-model="drawer" :size="drawerSize" :title="detail?.partnerName || '数商主页'" class="sp-drawer sp-merchant-drawer" destroy-on-close @closed="onDrawerClosed">
      <div v-loading="detailLoading" class="pd">
        <template v-if="detail">
          <div class="pd__head">
            <img v-if="detail.logoUrl" :src="detail.logoUrl" class="pd__logo" alt="" />
            <span v-else class="pd__logo pd__logo--text">{{ (detail.displayName || detail.partnerName)[0] }}</span>
            <div class="pd__name-wrap">
              <div class="pd__name">{{ detail.partnerName }}</div>
              <div class="pd__sub">
                <span class="sp-tag" :class="detail.partnerLevel === 'STRATEGIC' ? 'sp-tag--orange' : detail.partnerLevel === 'CORE' ? '' : 'sp-tag--grey'">{{ label(PARTNER_LEVEL_LABEL, detail.partnerLevel) }}</span>
                <span v-for="r in detail.roles" :key="r" class="sp-tag sp-tag--blue">{{ label(PARTNER_ROLE_LABEL, r) }}</span>
                <span v-if="detail.recommended" class="sp-tag sp-tag--green">空间推荐</span>
              </div>
            </div>
            <div class="pd__score"><b>{{ detail.ratingScore ? Number(detail.ratingScore).toFixed(1) : '—' }}</b><span>服务评分</span></div>
          </div>
          <div class="pd__intro">{{ detail.intro || detail.capabilityDesc || '暂无简介' }}</div>
          <div class="pd__tags"><span v-for="t in detail.capabilityTags" :key="t" class="sp-tag sp-tag--grey">{{ t }}</span></div>
          <el-descriptions :column="2" border size="small" class="pd__desc">
            <el-descriptions-item label="伙伴编号">{{ detail.partnerNo }}</el-descriptions-item>
            <el-descriptions-item label="主体类型">{{ label(SUBJECT_TYPE_LABEL, detail.subjectType) }}</el-descriptions-item>
            <el-descriptions-item label="信用代码">{{ detail.creditCode || '—' }}</el-descriptions-item>
            <el-descriptions-item label="所在地">{{ detail.regionCity || '—' }}</el-descriptions-item>
            <el-descriptions-item label="注册资本">{{ detail.registerCapital ? fmtAmount(detail.registerCapital) + ' 元' : '—' }}</el-descriptions-item>
            <el-descriptions-item label="成立日期">{{ fmtDate(detail.establishDate) }}</el-descriptions-item>
            <el-descriptions-item label="联系人">{{ detail.contactName || '—' }}</el-descriptions-item>
            <el-descriptions-item label="联系电话">{{ detail.contactPhone || '—' }}</el-descriptions-item>
            <el-descriptions-item label="合作起始">{{ fmtDate(detail.coopStartDate) }}</el-descriptions-item>
            <el-descriptions-item label="浏览量">{{ fmtCount(detail.visitCount) }}</el-descriptions-item>
            <el-descriptions-item v-if="detail.businessScope" label="经营范围" :span="2">{{ detail.businessScope }}</el-descriptions-item>
            <el-descriptions-item v-if="detail.capabilityDesc" label="能力描述" :span="2">{{ detail.capabilityDesc }}</el-descriptions-item>
          </el-descriptions>
          <div class="pd__sec-title sp-card__title">在架产品（{{ detail.products?.length || 0 }}）</div>
          <div v-if="detail.products?.length" class="pd__products">
            <trade-card v-for="p in detail.products" :key="p.itemId" :item="p" :slug="slug" />
          </div>
          <div v-else class="sp-empty empty-tip">该数商暂无在架产品</div>
          <div class="pd__foot">
            <el-button size="large" class="sp-btn-primary pd__btn" @click="consultRef?.open()">发起合作咨询</el-button>
            <span class="pd__hint">联系方式已脱敏，通过咨询由运营人员对接</span>
          </div>
          <consult-dialog ref="consultRef" :slug="slug" obj-type="PARTNER" :obj-id="detail.partnerId" :obj-name="detail.partnerName" title="合作咨询" placeholder="请描述合作意向、数据需求或服务需求" />
        </template>
        <portal-error v-else-if="detailError" :msg="detailError" :slug="slug" />
      </div>
      <template #footer><el-button @click="drawer = false">关闭</el-button></template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { getPortalMerchant, listPortalMerchant } from '@sx2b/api/trustspace/portal';
import type { PortalPartnerQuery, PortalPartnerVo } from '@sx2b/api/trustspace/portal/types';
import { fmtAmount, fmtCount, fmtDate } from '@sx2b/utils/trustspace/format';
import { usePortal } from '../components/usePortal';
import PortalError from '../components/PortalError.vue';
import PartnerCard from '../components/PartnerCard.vue';
import TradeCard from '../components/TradeCard.vue';
import ConsultDialog from '../components/ConsultDialog.vue';
import { PARTNER_LEVEL_LABEL, PARTNER_LEVEL_OPTIONS, PARTNER_ROLE_LABEL, PARTNER_ROLE_OPTIONS, SUBJECT_TYPE_LABEL, SUBJECT_TYPE_OPTIONS, label } from '../components/portalLabels';

type Q = Omit<PortalPartnerQuery, 'pageNum' | 'pageSize'>;
const SORTS = [
  { value: 'default', label: '默认排序（等级优先）' },
  { value: 'score', label: '评分从高到低' },
  { value: 'products', label: '在架产品最多' },
  { value: 'new', label: '最新入驻' }
];
const { slug, space, route, router, loading, error, load, visit, visitColumn } = usePortal();
visitColumn('merchant');
const pageSize = 12;
const pageNum = ref(1);
const total = ref(0);
const rows = ref<PortalPartnerVo[]>([]);
const query = reactive<Q>({ partnerLevel: (route.query.partnerLevel as string) || '', role: (route.query.role as string) || '', subjectType: (route.query.subjectType as string) || '', keyword: (route.query.keyword as string) || '' });
/** 设计稿有而接口无的维度（能力标签 / 排序）在当前页本地处理，不改接口 */
const local = reactive({ tag: '', sort: 'default' });
const capabilityOptions = computed(() => Array.from(new Set(rows.value.flatMap((p) => p.capabilityTags || []))).slice(0, 12));
const shown = computed(() => {
  let list = rows.value.filter((p) => !local.tag || (p.capabilityTags || []).includes(local.tag));
  if (local.sort === 'score') list = [...list].sort((a, b) => Number(b.ratingScore ?? 0) - Number(a.ratingScore ?? 0));
  if (local.sort === 'products') list = [...list].sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0));
  if (local.sort === 'new') list = [...list].sort((a, b) => String(b.coopStartDate || '').localeCompare(String(a.coopStartDate || '')));
  return list;
});

const fetch = () =>
  load(async () => {
    const res = await listPortalMerchant(slug.value, { ...query, pageNum: pageNum.value, pageSize });
    rows.value = res.rows || [];
    total.value = res.total || 0;
  });
const search = () => {
  pageNum.value = 1;
  const q: Record<string, string> = {};
  Object.entries(query).forEach(([k, v]) => { if (v) q[k] = String(v); });
  if (route.query.id) q.id = String(route.query.id);
  if (route.query.partnerId) q.partnerId = String(route.query.partnerId); // 生态端「查看伙伴门户主页」带入，留痕/对账用，须保留
  router.replace({ query: q });
  fetch();
};
const set = <K extends keyof Q>(k: K, v: Q[K]) => { query[k] = v; search(); };
const reset = () => {
  Object.assign(query, { partnerLevel: '', role: '', subjectType: '', keyword: '' });
  Object.assign(local, { tag: '', sort: 'default' });
  search();
};

// ---- 详情抽屉
const drawer = ref(false);
const drawerSize = computed(() => (typeof window !== 'undefined' && window.innerWidth <= 768 ? '100%' : '640px'));
const detailLoading = ref(false);
const detail = ref<PortalPartnerVo>();
const detailError = ref('');
const consultRef = ref<InstanceType<typeof ConsultDialog>>();
const openDetail = async (id: number | string) => {
  drawer.value = true;
  detail.value = undefined;
  detailError.value = '';
  detailLoading.value = true;
  if (String(route.query.id) !== String(id)) router.replace({ query: { ...route.query, id: String(id) } });
  try {
    detail.value = (await getPortalMerchant(slug.value, id)).data;
    visit('PARTNER', detail.value?.partnerId ?? id);
  } catch {
    detailError.value = '该数商不存在或未在本空间合作';
  } finally {
    detailLoading.value = false;
  }
};
const onDrawerClosed = () => {
  if (route.query.id) {
    const q = { ...route.query };
    delete q.id;
    router.replace({ query: q });
  }
};
watch(slug, () => { pageNum.value = 1; fetch(); if (route.query.id) openDetail(String(route.query.id)); }, { immediate: true });
</script>

<style lang="scss" scoped>
.list__grid-wrap {
  min-height: 320px;
}
/* 数商主页抽屉（多页签档案，保留抽屉；换肤 sp-*） */
.pd {
  padding: 8px 4px;
  min-height: 300px;
  &__head { display: flex; align-items: center; gap: 14px; }
  &__logo { width: 64px; height: 64px; border-radius: 12px; object-fit: cover;
    &--text { display: inline-flex; align-items: center; justify-content: center; background: var(--sp-hero-gradient); color: var(--sp-card-bg); font-size: 26px; font-weight: 600; } }
  &__name-wrap { flex: 1; min-width: 0; }
  &__name { font-size: 20px; font-weight: 600; color: var(--sp-text); }
  &__sub { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
  &__score { text-align: center; b { display: block; font-size: 28px; color: var(--sp-brand); } span { font-size: 12px; color: var(--sp-text-secondary); } }
  &__intro { margin: 16px 0 10px; font-size: 14px; color: var(--sp-text-regular); line-height: 1.8; }
  &__tags { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 16px; }
  &__desc { :deep(.el-descriptions__label) { color: var(--sp-text-secondary); } }
  &__sec-title { margin: 20px 0 10px; font-size: 15px; }
  &__products { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; > * { min-width: 0; } }
  &__foot { display: flex; align-items: center; gap: 12px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--sp-border-light); }
  &__hint { font-size: 12px; color: var(--sp-text-secondary); }
}
@media (max-width: 768px) {
  .pd__products { grid-template-columns: 1fr; }
}
</style>
