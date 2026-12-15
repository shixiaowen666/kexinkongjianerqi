<!--
  标题：      spaceAdmin/reslib/product/index.vue
  功能：      P10 数据产品目录：ts-filter（搜索 / 所属行业 / 交付方式 / 热度 / 价格区间 / 更新时间）+ 工具行（查询 / 重置 ｜ 快捷热度页签）
              + ts-table（产品标识 / 产品名称 / 行业 / 提供方 / 交付 / 价格 / 热度 / 交易 / 更新时间 / 操作）+ 分页 + 说明条；
              点「详情」在同页切换到 P11 二级页（ProductDetail，「返回目录」回列表；可维护热度标签）。
  说明：      数据来源 GET /trustspace/reslib/product/list（仅当前空间在架 ON 的一期产品）；热度过滤基于当前空间绑定表 ts_prd_space_rel。
              支持 ?productId= 直接打开详情。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-11
  修改记录：   2026-12-13 v2.1 架构师 F-7：目录只展示本空间在架对象；移除「仅看已预置」开关、已预置标签与预置入口
               - 2026-12-14：R9 UA-07：页头空间徽标改共享 SpaceBadge 组件
               2026-12-14 v2.2 架构师 R8-C3 UA-13/14：热度并入交易列、ts-table--compact、快捷 Tab 改 ts-seg 分段切换
              2026-12-13 v3.0 架构师 阶段 C：按墨刀 space/019 改版（卡片 → ts-filter + ts-table；详情抽屉 → 同页二级页）
-->
<template>
  <div class="ts-page list-page reslib-page">
    <!-- ================= P11 二级页 ================= -->
    <product-detail v-if="view === 'detail'" :product-id="detail.id" @back="backToList" @changed="load" @switch="(id: number | string) => (detail.id = id)" />

    <!-- ================= P10 列表 ================= -->
    <template v-else>
      <div class="ts-page-head page-head">
        <div class="ts-page-head__main">
          <div class="ts-page-head__title page-head__title">数据产品目录</div>
          <div class="ts-page-head__desc page-head__desc">本空间已上架数据产品的统一分类目录与检索；详情页含核心价值、典型场景、客户评价与 API 文档，降低业务人员的沟通与培训成本。</div>
        </div>
        <div class="ts-page-head__extra">
          <space-badge />
        </div>
      </div>

      <div class="ts-card table-card">
        <div class="ts-filter query-card" style="--ts-filter-cols: 4">
          <div class="ts-filter__grid">
            <div class="ts-filter__row">
              <label class="ts-filter__label">搜索</label>
              <el-input v-model="query.keyword" placeholder="产品名称 / 编码" clearable maxlength="50" @keyup.enter="search" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">所属行业</label>
              <el-select v-model="query.industryCode" clearable placeholder="全部">
                <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">交付方式</label>
              <el-select v-model="query.deliveryModes" multiple collapse-tags clearable placeholder="全部">
                <el-option v-for="d in ts_delivery_mode" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">热度</label>
              <el-select v-model="query.heatTag" clearable placeholder="全部" @change="search">
                <el-option v-for="h in ts_heat_tag" :key="h.value" :label="h.label" :value="h.value" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">价格区间（元）</label>
              <div class="flex items-center gap-1">
                <el-input-number v-model="query.priceMin" :min="0" :controls="false" placeholder="最小" class="flex-1" />
                <span class="text-gray-400">–</span>
                <el-input-number v-model="query.priceMax" :min="0" :controls="false" placeholder="最大" class="flex-1" />
              </div>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">更新时间</label>
              <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" />
            </div>
          </div>
          <div class="ts-table-toolbar table-toolbar">
            <div class="ts-table-toolbar__left">
              <el-button type="primary" :loading="loading" @click="search">查询</el-button>
              <el-button @click="handleReset">重置</el-button>
              <el-divider direction="vertical" />
              <el-radio-group :model-value="query.heatTag || ''" class="ts-seg reslib-quick" @change="setHeat">
                <el-radio-button value="">全部</el-radio-button>
                <el-radio-button v-for="h in ts_heat_tag" :key="h.value" :value="h.value">{{ h.label }}</el-radio-button>
              </el-radio-group>
            </div>
            <div class="ts-table-toolbar__right">
              共 {{ total }} 项
              <el-divider direction="vertical" />
              <span class="mr-1">排序</span>
              <el-select v-model="sortKey" size="small" style="width: 110px" @change="search">
                <el-option label="更新时间" value="updateTime" />
                <el-option label="交易量" value="tradeCount" />
                <el-option label="交易额" value="tradeAmount" />
                <el-option label="价格" value="price" />
              </el-select>
              <el-button class="ml-1" size="small" :icon="query.asc ? 'SortUp' : 'SortDown'" @click="toggleAsc" />
            </div>
          </div>
        </div>

        <!-- R8-C3 UA-13：ts-table--compact 副标单行；热度并入「交易 / 访问」列，列数 10 → 9 -->
        <el-table v-loading="loading" :data="rows" class="ts-table ts-table--compact" row-key="productId" @row-click="openDetail">
          <el-table-column prop="productCode" label="产品标识" width="150" show-overflow-tooltip />
          <el-table-column prop="productName" label="产品名称" min-width="220">
            <template #default="{ row }">
              <el-link type="primary" :underline="false" class="ts-cell-title" @click.stop="openDetail(row)">{{ row.productName }}</el-link>
              <span class="ts-cell-sub">{{ ellipsis(plain(row.productDesc), 40) || '—' }}<template v-if="row.version"> · v{{ row.version }}</template></span>
            </template>
          </el-table-column>
          <el-table-column label="行业" width="100">
            <template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ industryOf(row.industryCode)?.name || row.industryCode || '—' }}</span></template>
          </el-table-column>
          <el-table-column prop="subjectName" label="提供方" min-width="160" show-overflow-tooltip />
          <el-table-column label="交付" width="90">
            <template #default="{ row }"><span class="ts-tag">{{ dictLabel(ts_delivery_mode, row.deliveryMode) }}</span></template>
          </el-table-column>
          <el-table-column label="价格" width="120">
            <template #default="{ row }"><b class="text-primary">{{ fmtPrice(row.priceType, row.price, row.priceUnit) }}</b></template>
          </el-table-column>
          <el-table-column label="热度 · 交易 / 访问" min-width="190">
            <template #default="{ row }">
              <span class="ts-cell-nowrap">
                <span v-if="row.heatTag" class="ts-tag mr-1" :class="heatClass(row.heatTag)">{{ dictLabel(ts_heat_tag, row.heatTag) }}</span>
                {{ row.tradeCount || 0 }} 笔 · {{ fmtAmount(row.tradeAmount) }} 元
              </span>
              <span class="ts-cell-sub">近 30 天访问 {{ fmtCount(row.visitCount) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="updateTime" label="更新时间" width="116"><template #default="{ row }"><span class="ts-cell-nowrap">{{ fmtDate(row.updateTime) }}</span></template></el-table-column>
          <el-table-column label="操作" width="80" fixed="right">
            <template #default="{ row }">
              <div class="ts-ops"><el-button link type="primary" @click.stop="openDetail(row)">详情</el-button></div>
            </template>
          </el-table-column>
          <template #empty><div class="empty-tip">没有符合条件的产品</div></template>
        </el-table>
        <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" :page-sizes="[10, 20, 50]" @pagination="load" />
      </div>

      <div class="ts-tip-bar">
        <b>说明：</b>目录复用一期 data_product 主数据；核心价值 / 典型场景 / 客户评价 / API 文档为一期产品详情字段原文展示；热度标签由本空间运营人员在详情页维护（高频使用 / 近期活跃 / 新品）。
      </div>
    </template>
  </div>
</template>

<script setup lang="ts" name="ReslibProduct">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { listProducts } from '@sx2a/api/trustspace/reslib';
import type { TsProductCardVo, TsProductQuery } from '@sx2a/api/trustspace/reslib/types';
import { INDUSTRIES, industryOf } from '@sx2a/enums/trustspace';
import { usePageList } from '@sx2a/hooks/trustspace';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';
import { ellipsis, fmtAmount, fmtCount, fmtDate, fmtPrice } from '@sx2a/utils/trustspace/format';
import ProductDetail from './detail.vue';
import SpaceBadge from '@sx2a/components/trustspace/SpaceBadge.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_delivery_mode, ts_heat_tag } = toRefs<any>(sx2aUseDict('ts_delivery_mode', 'ts_heat_tag'));
const dictLabel = (dict: any[], v?: string | null) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const route = useRoute();
const spaceStore = useSpaceStore();
const space = computed(() => spaceStore.currentSpace);

const sortKey = ref<'updateTime' | 'tradeCount' | 'tradeAmount' | 'price'>('updateTime');
const dateRange = ref<[string, string] | null>(null);

const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset } = usePageList<TsProductQuery, TsProductCardVo>({
  fetcher: listProducts,
  initialQuery: () => ({ keyword: '', industryCode: undefined, deliveryModes: [], priceMin: undefined, priceMax: undefined, heatTag: '', asc: false, orderBy: 'updateTime' }),
  pageSize: 10,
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
const setHeat = (v: string | number | boolean | undefined) => { query.heatTag = String(v ?? ''); search(); };

// ---- 详情（同页二级页）
const view = ref<'list' | 'detail'>('list');
const detail = reactive<{ id?: number | string }>({});
const openDetail = (p: TsProductCardVo) => { detail.id = p.productId; view.value = 'detail'; };
const backToList = () => { view.value = 'list'; };

const plain = (s?: string) => (s || '').replace(/<[^>]+>/g, '').trim();
const heatClass = (h?: string | null) => (h === 'HOT' ? 'ts-tag--success' : h === 'NEW' ? 'ts-tag--warning' : '');

onMounted(async () => {
  await load();
  if (route.query.productId) { detail.id = String(route.query.productId); view.value = 'detail'; }
});
</script>

<style lang="scss" scoped>
.ts-table :deep(.el-table__row) { cursor: pointer; }
.text-primary { color: var(--el-color-primary); }
</style>
