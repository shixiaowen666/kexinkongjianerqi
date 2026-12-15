<!--
  标题：      spacePortal/trade/index.vue
  功能：      子空间门户 · 交易大厅：左侧筛选面板（对象类型 / 子类型 / 价格类型 / 价格区间 / 更新频率）+ 搜索卡 + 结果条（计数 / 排序）+ 两列卡片 + 分页
  说明：      数据来源 GET /trustspace/portal/{slug}/trade（匿名）；筛选条件同步到 URL query，便于分享 / E2E；
              点击卡片进入 /space/:code/trade/product/:id 或 /trade/resource/:id。
              【阶段 2 UI 样板页】严格按《门户UI.zip》数据市场-数据产品 / 数据资源：
              sp-container → sp-page-title「交易大厅」→ sp-list-layout（左 sp-filter 280：渐变头部「筛选条件 / 重置」+ 分组勾选块；
              右 sp-search-card「搜索想要的数据：」+ 紫色搜索钮 → sp-result-bar「共找到 N 个结果」+ 排序下拉 → sp-card-grid 两列 TradeCard → sp-pagination）。
              去掉一期渐变横幅（zip 列表页无横幅）。保留 .filter__opt / .list__total b / .list__search / .tcard 供 e2e_w2_portal.py。
  当前版本：   3.0
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-12 AI研发（W2）移动端断点、total=0 隐藏分页；2026-12-12 第 5 轮：进入列表页埋点 COLUMN
              2026-12-13 阶段 2 UI 改版样板页（架构师）
-->
<template>
  <div class="sp-trade sp-container">
    <h1 class="sp-page-title">交易大厅 <span class="sp-page-title__sub">{{ space?.spaceName || '可信数据空间' }} · 在架数据产品与数据资源</span></h1>

    <div class="sp-list-layout">
      <aside class="sp-filter filter">
        <div class="sp-filter__head">
          <span class="sp-filter__head-icon"><el-icon><filter /></el-icon></span>
          筛选条件
          <span class="sp-filter__reset" @click="reset"><el-icon><refresh-left /></el-icon>重置</span>
        </div>
        <div class="sp-filter__body">
          <div class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><collection-tag /></el-icon>对象类型<span class="sp-filter__any" :class="{ 'is-active': !query.objType }" @click="setType('')">不限</span></div>
            <div class="sp-filter__opts">
              <span class="sp-filter__opt filter__opt" :class="{ 'is-active': query.objType === 'PRODUCT' }" @click="setType('PRODUCT')">数据产品</span>
              <span class="sp-filter__opt filter__opt" :class="{ 'is-active': query.objType === 'RESOURCE' }" @click="setType('RESOURCE')">数据资源</span>
            </div>
          </div>
          <div class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><grid /></el-icon>{{ query.objType === 'RESOURCE' ? '资源类型' : '产品形态' }}<span class="sp-filter__any" :class="{ 'is-active': !query.subType }" @click="set('subType', '')">不限</span></div>
            <div class="sp-filter__opts">
              <span v-for="o in subTypeOptions" :key="o.value" class="sp-filter__opt filter__opt" :class="{ 'is-active': query.subType === o.value }" @click="set('subType', query.subType === o.value ? '' : o.value)">{{ o.label }}</span>
            </div>
          </div>
          <div class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><price-tag /></el-icon>价格<span class="sp-filter__any" :class="{ 'is-active': !query.priceType }" @click="set('priceType', '')">不限</span></div>
            <div class="sp-filter__opts">
              <span class="sp-filter__opt filter__opt" :class="{ 'is-active': query.priceType === 'FIXED' }" @click="set('priceType', query.priceType === 'FIXED' ? '' : 'FIXED')">固定价</span>
              <span class="sp-filter__opt filter__opt" :class="{ 'is-active': query.priceType === 'NEGOTIABLE' }" @click="set('priceType', query.priceType === 'NEGOTIABLE' ? '' : 'NEGOTIABLE')">面议</span>
            </div>
            <div class="sp-filter__range">
              <el-input-number v-model="query.priceMin" :min="0" :controls="false" placeholder="最低价" />
              <span>–</span>
              <el-input-number v-model="query.priceMax" :min="0" :controls="false" placeholder="最高价" />
              <el-button class="sp-filter__apply" @click="search">确定</el-button>
            </div>
          </div>
          <div v-if="query.objType !== 'PRODUCT'" class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><timer /></el-icon>更新频率<span class="sp-filter__any" :class="{ 'is-active': !query.updateFreq }" @click="set('updateFreq', '')">不限</span></div>
            <div class="sp-filter__opts">
              <span v-for="f in UPDATE_FREQ_OPTIONS" :key="f" class="sp-filter__opt filter__opt" :class="{ 'is-active': query.updateFreq === f }" @click="set('updateFreq', query.updateFreq === f ? '' : f)">{{ f }}</span>
            </div>
          </div>
        </div>
      </aside>

      <main class="list">
        <div class="sp-search-card">
          <div class="sp-search">
            <el-icon class="sp-search__icon"><search /></el-icon>
            <span class="sp-search__label">搜索想要的数据：</span>
            <el-input v-model="query.keyword" class="list__search" placeholder="数据产品 / 资源名称、提供方或标签" clearable maxlength="50" @keyup.enter="search" @clear="search" />
            <el-button class="sp-search__btn" @click="search"><el-icon class="mr-1"><promotion /></el-icon>搜索</el-button>
          </div>
        </div>

        <div class="sp-result-bar">
          <span class="sp-result-bar__total list__total">共找到 <b>{{ total }}</b> 个结果</span>
          <div class="sp-result-bar__controls">
            <el-select :model-value="query.objType || ''" placeholder="全部对象" @change="setType($event)">
              <el-option label="全部对象" value="" />
              <el-option label="数据产品" value="PRODUCT" />
              <el-option label="数据资源" value="RESOURCE" />
            </el-select>
            <el-select :model-value="query.orderBy || 'hot'" class="list__sort" @change="set('orderBy', $event)">
              <el-option v-for="o in SORTS" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
          </div>
        </div>

        <div v-loading="loading" class="list__grid-wrap">
          <portal-error v-if="error" :msg="error.msg" :slug="slug" />
          <div v-else-if="rows.length" class="sp-card-grid list__grid">
            <trade-card v-for="it in rows" :key="it.itemId" :item="it" :slug="slug" />
          </div>
          <div v-else-if="!loading" class="sp-empty empty-tip">没有符合条件的在架对象，试试调整筛选条件</div>
        </div>
        <div v-if="total > 0 && total > pageSize" class="sp-pagination list__page">
          <el-pagination v-model:current-page="pageNum" :page-size="pageSize" :total="total" layout="prev, pager, next, jumper" background @current-change="fetch" />
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { listPortalTrade } from '@sx2b/api/trustspace/portal';
import type { PortalTradeItemVo, PortalTradeQuery } from '@sx2b/api/trustspace/portal/types';
import { usePortal } from '../components/usePortal';
import PortalError from '../components/PortalError.vue';
import TradeCard from '../components/TradeCard.vue';
import { PRODUCT_TYPE_OPTIONS, RESOURCE_TYPE_OPTIONS, UPDATE_FREQ_OPTIONS } from '../components/portalLabels';

type Q = Omit<PortalTradeQuery, 'pageNum' | 'pageSize'>;
const SORTS: { value: NonNullable<PortalTradeQuery['orderBy']>; label: string }[] = [
  { value: 'hot', label: '默认排序（综合）' },
  { value: 'new', label: '最新上架' },
  { value: 'visit', label: '最多浏览' },
  { value: 'priceAsc', label: '价格从低到高' },
  { value: 'priceDesc', label: '价格从高到低' }
];

const { slug, space, route, router, loading, error, load, visitColumn } = usePortal();
visitColumn('trade');
const pageSize = 12;
const pageNum = ref(1);
const total = ref(0);
const rows = ref<PortalTradeItemVo[]>([]);
const fromQuery = (): Q => {
  const q = route.query;
  const num = (v: unknown) => (v === undefined || v === '' ? undefined : Number(v));
  return {
    objType: (q.objType as Q['objType']) || '',
    subType: (q.subType as string) || '',
    priceType: (q.priceType as Q['priceType']) || '',
    priceMin: num(q.priceMin),
    priceMax: num(q.priceMax),
    updateFreq: (q.updateFreq as string) || '',
    keyword: (q.keyword as string) || '',
    orderBy: (q.orderBy as Q['orderBy']) || 'hot'
  };
};
const query = reactive<Q>(fromQuery());
const subTypeOptions = computed(() => (query.objType === 'RESOURCE' ? RESOURCE_TYPE_OPTIONS : PRODUCT_TYPE_OPTIONS));

const fetch = () =>
  load(async () => {
    const res = await listPortalTrade(slug.value, { ...query, pageNum: pageNum.value, pageSize });
    rows.value = res.rows || [];
    total.value = res.total || 0;
  });
const syncUrl = () => {
  const q: Record<string, string> = {};
  Object.entries(query).forEach(([k, v]) => {
    if (v !== '' && v !== undefined && v !== null && !(k === 'orderBy' && v === 'hot')) q[k] = String(v);
  });
  router.replace({ query: q });
};
const search = () => {
  pageNum.value = 1;
  syncUrl();
  fetch();
};
const set = <K extends keyof Q>(k: K, v: Q[K]) => {
  query[k] = v;
  search();
};
const setType = (v: Q['objType']) => {
  query.objType = v;
  query.subType = '';
  if (v === 'PRODUCT') query.updateFreq = '';
  search();
};
const reset = () => {
  Object.assign(query, { objType: '', subType: '', priceType: '', priceMin: undefined, priceMax: undefined, updateFreq: '', keyword: '', orderBy: 'hot' });
  search();
};
watch(slug, () => { pageNum.value = 1; fetch(); }, { immediate: true });
</script>

<style lang="scss" scoped>
.list__grid-wrap {
  min-height: 320px;
}
.sp-filter__range :deep(.el-input-number .el-input__inner) {
  text-align: left;
}
</style>
