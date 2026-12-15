<!--
  标题：      spaceAdmin/reslib/product/index.vue
  功能：      P10 数据产品目录：热度快捷标签 + 检索/筛选（行业/交付方式/价格区间/更新时间）+ 卡片分页 + 排序（交易量/交易额/价格/更新时间）；
              卡片显示热度标签、是否已预置、本空间在架状态、交易量/额、近 30 天访问；点击进入 P11 详情。
  说明：      数据来源 GET /trustspace/reslib/product/list；热度/预置过滤基于当前空间绑定表 ts_prd_space_rel。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-11
-->
<template>
  <div class="list-page p-4">
    <div class="page-head">
      <div>
        <div class="page-head__title">数据产品目录</div>
        <div class="page-head__desc">检索一期已上架数据产品，查看详情，预置到当前空间或维护热度标签（预置后进入上架审批）。</div>
      </div>
      <el-checkbox v-model="query.presetOnly" border @change="search">仅看已预置</el-checkbox>
    </div>

    <el-card shadow="never" class="query-card mb-4">
      <div class="flex items-center gap-2 mb-3">
        <span class="text-xs text-gray-400">快捷</span>
        <el-check-tag :checked="!query.heatTag" @change="setHeat('')">全部</el-check-tag>
        <el-check-tag v-for="h in ts_heat_tag" :key="h.value" :checked="query.heatTag === h.value" @change="setHeat(h.value)">{{ h.label }}</el-check-tag>
      </div>
      <el-form :model="query" inline label-width="80px" @submit.prevent="search">
        <el-form-item label="关键字"><el-input v-model="query.keyword" placeholder="产品名称 / 编码" clearable maxlength="50" style="width: 200px" @keyup.enter="search" /></el-form-item>
        <el-form-item label="所属行业">
          <el-select v-model="query.industryCode" clearable placeholder="全部" style="width: 150px">
            <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="交付方式">
          <el-select v-model="query.deliveryModes" multiple collapse-tags clearable placeholder="全部" style="width: 180px">
            <el-option v-for="d in ts_delivery_mode" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="价格区间">
          <el-input-number v-model="query.priceMin" :min="0" :controls="false" placeholder="最小" style="width: 100px" />
          <span class="mx-1">–</span>
          <el-input-number v-model="query.priceMax" :min="0" :controls="false" placeholder="最大" style="width: 100px" />
        </el-form-item>
        <el-form-item label="更新时间">
          <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" style="width: 240px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" :loading="loading" @click="search">查询</el-button>
          <el-button icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <div class="table-toolbar">
        <b>共 {{ total }} 项</b>
        <span class="flex-1" />
        <span class="text-xs text-gray-400 mr-2">排序</span>
        <el-radio-group v-model="sortKey" size="small" @change="search">
          <el-radio-button value="updateTime">更新时间</el-radio-button>
          <el-radio-button value="tradeCount">交易量</el-radio-button>
          <el-radio-button value="tradeAmount">交易额</el-radio-button>
          <el-radio-button value="price">价格</el-radio-button>
        </el-radio-group>
        <el-button class="ml-2" size="small" :icon="query.asc ? 'SortUp' : 'SortDown'" @click="toggleAsc" />
      </div>

      <div v-loading="loading" class="card-grid" style="min-height: 240px">
        <div v-for="p in rows" :key="p.productId" class="obj-card" @click="openDetail(p)">
          <div class="obj-card__title">
            <el-tag v-if="p.heatTag" size="small" :type="heatType(p.heatTag)" effect="dark">{{ dictLabel(ts_heat_tag, p.heatTag) }}</el-tag>
            <span class="truncate">{{ p.productName }}</span>
            <el-tag v-if="p.preset" size="small" type="info" effect="plain">已预置</el-tag>
          </div>
          <div class="obj-card__desc">{{ p.productDesc || '—' }}</div>
          <div class="obj-card__meta">
            <span class="flex items-center gap-1"><span class="dotc" :style="{ background: industryOf(p.industryCode)?.color }" />{{ industryOf(p.industryCode)?.name || p.industryCode }}</span>
            <span>{{ p.subjectName }}</span>
            <span>{{ dictLabel(ts_delivery_mode, p.deliveryMode) }}</span>
            <span v-if="p.version">v{{ p.version }}</span>
          </div>
          <div class="obj-card__foot">
            <span class="flex items-center gap-2">
              <b class="text-primary">{{ fmtPrice(p.priceType, p.price, p.priceUnit) }}</b>
              <span v-if="p.spaceShelfStatus" :class="pillClass(p.spaceShelfStatus)">{{ shelfLabel(p.spaceShelfStatus) }}</span>
            </span>
            <span>交易 {{ p.tradeCount || 0 }} 笔 / {{ fmtAmount(p.tradeAmount) }} 元 · 访问 {{ fmtCount(p.visitCount) }}</span>
          </div>
        </div>
        <div v-if="!loading && !rows.length" class="empty-tip" style="grid-column: 1 / -1">没有符合条件的产品</div>
      </div>

      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" :page-sizes="[12, 24, 48]" @pagination="load" />
    </el-card>

    <product-detail-drawer v-model="detail.visible" :product-id="detail.id" @changed="load" @switch="(id: number | string) => (detail.id = id)" />
  </div>
</template>

<script setup lang="ts" name="ReslibProduct">
import { listProducts } from '@/api/trustspace/reslib';
import type { TsProductCardVo, TsProductQuery } from '@/api/trustspace/reslib/types';
import { INDUSTRIES, industryOf, pillClass } from '@/enums/trustspace';
import { usePageList } from '@/hooks/trustspace';
import { fmtAmount, fmtCount, fmtPrice } from '@/utils/trustspace/format';
import ProductDetailDrawer from './detail.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_delivery_mode, ts_heat_tag } = toRefs<any>(proxy?.useDict('ts_delivery_mode', 'ts_heat_tag'));
const dictLabel = (dict: any[], v?: string | null) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const route = useRoute();

const sortKey = ref<'updateTime' | 'tradeCount' | 'tradeAmount' | 'price'>('updateTime');
const dateRange = ref<[string, string] | null>(null);

const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset } = usePageList<TsProductQuery, TsProductCardVo>({
  fetcher: listProducts,
  initialQuery: () => ({ keyword: '', industryCode: undefined, deliveryModes: [], priceMin: undefined, priceMax: undefined, heatTag: '', presetOnly: false, asc: false, orderBy: 'updateTime' }),
  pageSize: 12,
  immediate: false
});
const syncQuery = () => {
  query.orderBy = sortKey.value;
  query.updateFrom = dateRange.value?.[0];
  query.updateTo = dateRange.value?.[1];
};
const load = () => { syncQuery(); return rawLoad(); };
const search = () => { syncQuery(); return rawSearch(); };
const handleReset = () => { dateRange.value = null; sortKey.value = 'updateTime'; return reset(); };
const toggleAsc = () => { query.asc = !query.asc; search(); };
const setHeat = (v: string) => { query.heatTag = v; search(); };

const detail = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const openDetail = (p: TsProductCardVo) => { detail.id = p.productId; detail.visible = true; };

const heatType = (h?: string | null) => (h === 'HOT' ? 'danger' : h === 'NEW' ? 'success' : 'warning');
const shelfLabel = (s?: string | null) => ({ ON: '本空间在架', OFF: '已下架', AUDITING: '上架审批中' } as Record<string, string>)[s || ''] || '';

onMounted(async () => {
  await load();
  if (route.query.productId) { detail.id = String(route.query.productId); detail.visible = true; }
});
</script>

<style lang="scss" scoped>
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.text-primary { color: var(--el-color-primary); }
</style>
