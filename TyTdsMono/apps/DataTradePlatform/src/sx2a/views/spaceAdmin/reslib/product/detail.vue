<!--
  标题：      spaceAdmin/reslib/product/detail.vue
  功能：      P11 数据产品详情二级页（嵌在 P10 同页，「返回目录」回列表）：页头（名称 + 标识 / 交付 / 热度标签，右侧 热度标签维护 + 返回）
              → 顶部页签「产品概览 / 典型场景 / 客户评价与案例 / API 文档 / 关联推荐」；
              产品概览 = ts-two-col：左「基本信息」ts-desc 两列 + 「核心价值」（产品说明富文本，过滤脚本）+ 「典型应用场景」（≤4 预览）；
              右「客户评价（脱敏）」ts-timeline（落地案例 ≤3 预览）+ 「产品关联与组合建议」（同主体在架产品 ≤3）。
  说明：      数据来源 GET /trustspace/reslib/product/{id}（后端埋访问点）；scenesJson / casesJson 为一期 JSON 原文，前端解析。
              热度标签维护 PUT /trustspace/reslib/product/{id}/heatTag（权限 ts:product:heatTag），成功 emit('changed')。根节点 class="product-detail"（E2E 选择器）。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-11
  修改记录：   2026-12-13 v2.1 架构师 F-7：移除预置到本空间（上架申请统一走 P07 候选）；热度标签权限改 ts:product:heatTag
               - 2026-12-14：R10 UA-76：版本号已带 v 前缀时不再重复（去 vv）；关联推荐卡 auto-fill 300
              2026-12-13 v3.0 架构师 阶段 C：按墨刀 space/020 由 860px 抽屉改为同页二级页（顶部页签 + ts-two-col + ts-desc）；热度标签维护移至页头
-->
<template>
  <div v-loading="loading" class="product-detail">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">{{ d?.productName || '产品详情' }}</div>
        <div v-if="d" class="flex items-center gap-2 mt-1">
          <span class="ts-tag ts-tag--grey">{{ d.productCode }}</span>
          <span class="ts-tag">{{ dictLabel(ts_delivery_mode, d.deliveryMode) }}</span>
         <span v-if="d.heatTag" class="ts-tag" :class="heatClass(d.heatTag)">{{ dictLabel(ts_heat_tag, d.heatTag) }}</span>
          <span class="ts-tag ts-tag--grey">{{ industryOf(d.industryCode)?.name || d.industryCode || '—' }}</span>
         <span v-if="d.spaceShelfStatus" :class="pillClass(d.spaceShelfStatus)">{{ shelfLabel(d.spaceShelfStatus) }}</span>
        </div>
      </div>
      <div class="ts-page-head__extra flex items-center gap-2">
       <span v-if="d" v-hasPermi="['ts:product:heatTag']" class="flex items-center gap-2 product-detail__heat">
          <span class="text-xs text-gray-400">热度标签</span>
          <el-select :model-value="d.heatTag || ''" size="small" style="width: 120px" @change="changeHeat">
            <el-option label="无" value="" />
            <el-option v-for="h in ts_heat_tag" :key="h.value" :label="h.label" :value="h.value" />
          </el-select>
        </span>
        <el-button @click="emit('back')">&lt; 返回目录</el-button>
      </div>
    </div>

    <template v-if="d">
      <el-tabs v-model="tab" class="product-detail__tabs">
        <el-tab-pane label="产品概览" name="overview" />
        <el-tab-pane name="scenes"><template #label>典型场景<span v-if="scenes.length" class="ts-tabs__count">{{ scenes.length }}</span></template></el-tab-pane>
        <el-tab-pane name="cases"><template #label>客户评价与案例<span v-if="cases.length" class="ts-tabs__count">{{ cases.length }}</span></template></el-tab-pane>
        <el-tab-pane label="API 文档" name="api" />
        <el-tab-pane name="related"><template #label>关联推荐<span v-if="d.relatedProducts.length" class="ts-tabs__count">{{ d.relatedProducts.length }}</span></template></el-tab-pane>
      </el-tabs>

      <!-- ===== 产品概览 ===== -->
      <div v-if="tab === 'overview'" class="ts-two-col">
        <div class="flex flex-col gap-4">
          <div class="ts-card">
            <div class="ts-card__title">基本信息</div>
            <div class="ts-desc">
              <div class="ts-desc__item"><div class="ts-desc__label">产品名称</div><div class="ts-desc__value">{{ d.productName }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">提供方</div><div class="ts-desc__value">{{ d.subjectName || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">计费方式</div><div class="ts-desc__value"><b class="text-primary">{{ fmtPrice(d.priceType, d.price, d.priceUnit) }}</b></div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">数据范围</div><div class="ts-desc__value">{{ d.dataScope || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">版本</div><div class="ts-desc__value">{{ d.version ? (String(d.version).toLowerCase().startsWith('v') ? d.version : 'v' + d.version) : '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">服务形式</div><div class="ts-desc__value">{{ dictLabel(ts_delivery_mode, d.deliveryMode) }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">所属行业</div><div class="ts-desc__value">{{ industryOf(d.industryCode)?.name || d.industryCode || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">归属空间</div><div class="ts-desc__value">{{ space?.spaceName || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">交易量 / 交易额</div><div class="ts-desc__value">{{ d.tradeCount || 0 }} 笔 / {{ fmtAmount(d.tradeAmount) }} 元</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">近 30 天访问 / 更新</div><div class="ts-desc__value">{{ fmtCount(d.visitCount) }} 次 · {{ fmtTime(d.updateTime) }}</div></div>
              <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">规格说明</div><div class="ts-desc__value">{{ d.specDesc || '—' }}</div></div>
            </div>
          </div>
          <div class="ts-card">
            <div class="ts-card__title">核心价值</div>
            <div class="rich" v-html="safeHtml(d.productDesc)" />
          </div>
          <div class="ts-card">
            <div class="ts-card__title">典型应用场景<span class="ts-card__sub">来源一期产品详情；更多见「典型场景」页签</span></div>
            <div v-if="!scenes.length" class="empty-tip">暂无</div>
            <div v-else class="pd-grid">
              <div v-for="(s, i) in scenes.slice(0, 4)" :key="i" class="pd-kv"><b>{{ s.title }}</b><div class="text-gray-500 text-sm mt-1">{{ s.desc }}</div></div>
            </div>
          </div>
        </div>
        <div class="flex flex-col gap-4">
          <div class="ts-card">
            <div class="ts-card__title">客户评价（脱敏）</div>
            <div v-if="!cases.length" class="empty-tip">暂无</div>
            <ul v-else class="ts-timeline">
              <li v-for="(c, i) in cases.slice(0, 3)" :key="i" :class="{ 'is-active': i === 0 }">
                <span class="ts-timeline__dot" />
                <div class="ts-timeline__body">
                  <div class="ts-timeline__title">{{ c.customer || c.title }}</div>
                  <div class="ts-timeline__meta">{{ c.landedAt || '' }}</div>
                  <div class="ts-timeline__text">{{ c.summary || c.desc }}</div>
                </div>
              </li>
            </ul>
          </div>
          <div class="ts-card">
            <div class="ts-card__title">产品关联与组合建议<span class="ts-card__sub">同提供方 · 本空间在架</span></div>
            <div v-if="!d.relatedProducts.length" class="empty-tip">暂无</div>
            <div v-else class="flex flex-col gap-3">
              <div v-for="p in d.relatedProducts.slice(0, 3)" :key="p.productId" class="pd-kv">
                <b>{{ p.productName }}</b>
                <div class="text-gray-500 text-sm mt-1">{{ dictLabel(ts_delivery_mode, p.deliveryMode) }} · {{ fmtPrice(p.priceType, p.price, p.priceUnit) }} · 交易 {{ p.tradeCount || 0 }} 笔</div>
                <el-button class="mt-2" size="small" @click="emit('switch', p.productId)">查看</el-button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ===== 典型场景 ===== -->
      <div v-else-if="tab === 'scenes'" class="ts-card">
        <div class="ts-card__title">典型应用场景</div>
        <div v-if="!scenes.length" class="empty-tip">暂无</div>
        <div v-else class="pd-grid">
          <div v-for="(s, i) in scenes" :key="i" class="pd-kv"><b>{{ s.title }}</b><div class="text-gray-500 text-sm mt-1">{{ s.desc }}</div></div>
        </div>
      </div>

      <!-- ===== 客户评价与案例 ===== -->
      <div v-else-if="tab === 'cases'" class="ts-card">
        <div class="ts-card__title">落地案例与客户评价</div>
        <div v-if="!cases.length" class="empty-tip">暂无</div>
        <ul v-else class="ts-timeline">
          <li v-for="(c, i) in cases" :key="i" :class="{ 'is-active': i === 0 }">
            <span class="ts-timeline__dot" />
            <div class="ts-timeline__body">
              <div class="ts-timeline__title">{{ c.customer || c.title }}</div>
              <div class="ts-timeline__meta">{{ c.landedAt || '' }}</div>
              <div class="ts-timeline__text">{{ c.summary || c.desc }}</div>
            </div>
          </li>
        </ul>
      </div>

      <!-- ===== API 文档 ===== -->
      <div v-else-if="tab === 'api'" class="ts-card">
        <div class="ts-card__title">样例数据</div>
        <pre class="sample">{{ prettyJson(d.sampleJson) }}</pre>
        <template v-if="d.apiDoc">
          <div class="ts-card__title mt-4">接口文档</div>
          <div class="rich" v-html="safeHtml(d.apiDoc)" />
        </template>
        <div v-else class="empty-tip">该产品未提供接口文档</div>
      </div>

      <!-- ===== 关联推荐 ===== -->
      <div v-else class="ts-card">
        <div class="ts-card__title">关联推荐<span class="ts-card__sub">同提供方 · 本空间在架 ≤6</span></div>
        <div v-if="!d.relatedProducts.length" class="empty-tip">暂无</div>
        <div v-else class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(300px, 1fr))">
          <div v-for="p in d.relatedProducts" :key="p.productId" class="obj-card" @click="emit('switch', p.productId)">
            <div class="obj-card__title"><span class="truncate">{{ p.productName }}</span></div>
            <div class="obj-card__meta"><span>{{ dictLabel(ts_delivery_mode, p.deliveryMode) }}</span><span>{{ fmtPrice(p.priceType, p.price, p.priceUnit) }}</span></div>
            <div class="obj-card__foot"><span>交易 {{ p.tradeCount || 0 }} 笔</span><span>{{ fmtAmount(p.tradeAmount) }} 元</span></div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { ElMessage } from 'element-plus';
import { getProductDetail, setProductHeatTag } from '@sx2a/api/trustspace/reslib';
import type { TsProductDetailVo } from '@sx2a/api/trustspace/reslib/types';
import { industryOf, pillClass } from '@sx2a/enums/trustspace';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';
import { fmtAmount, fmtCount, fmtPrice, fmtTime } from '@sx2a/utils/trustspace/format';

const props = defineProps<{ productId?: number | string }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'changed'): void; (e: 'switch', id: number | string): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_delivery_mode, ts_heat_tag } = toRefs<any>(sx2aUseDict('ts_delivery_mode', 'ts_heat_tag'));
const dictLabel = (dict: any[], v?: string | null) => dict?.find((x) => x.value === v)?.label ?? v ?? '—';
const spaceStore = useSpaceStore();
const space = computed(() => spaceStore.currentSpace);

const loading = ref(false);
const d = ref<TsProductDetailVo>();
const tab = ref('overview');

const load = async () => {
  if (!props.productId) return;
  loading.value = true;
  try {
    d.value = (await getProductDetail(props.productId)).data;
  } finally {
    loading.value = false;
  }
};
watch(() => props.productId, () => { tab.value = 'overview'; load(); }, { immediate: true });

const parseArr = (s?: string): any[] => {
  if (!s) return [];
  try { const v = JSON.parse(s); return Array.isArray(v) ? v : []; } catch { return []; }
};
const scenes = computed(() => parseArr(d.value?.scenesJson));
const cases = computed(() => parseArr(d.value?.casesJson));

/** 富文本仅做脚本/事件过滤（PRD：前端渲染时过滤脚本标签） */
const safeHtml = (s?: string) => (s || '—')
  .replace(/<script[\s\S]*?<\/script>/gi, '')
  .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
  .replace(/\son\w+="[^"]*"/gi, '')
  .replace(/javascript:/gi, '');
const prettyJson = (s?: string) => { if (!s) return '—'; try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; } };

const changeHeat = async (v: string) => {
  if (!d.value) return;
  await setProductHeatTag(d.value.productId, v || undefined);
  ElMessage.success('热度标签已更新');
  await load();
  emit('changed');
};

const heatClass = (h?: string | null) => (h === 'HOT' ? 'ts-tag--success' : h === 'NEW' ? 'ts-tag--warning' : '');
const shelfLabel = (s?: string | null) => ({ ON: '本空间在架', OFF: '已下架', AUDITING: '上架审批中' } as Record<string, string>)[s || ''] || '';
</script>

<style lang="scss" scoped>
.product-detail { display: flex; flex-direction: column; gap: 16px; }
.product-detail__tabs { margin-bottom: -4px; :deep(.el-tabs__header) { margin-bottom: 0; } }
.pd-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.pd-kv { border: 1px solid var(--el-border-color-lighter); border-radius: 4px; padding: 12px; background: var(--el-fill-color-lighter); font-size: 13px; }
.sample { background: var(--el-fill-color-lighter); border: 1px solid var(--el-border-color-lighter); border-radius: 4px; padding: 12px; font-size: 12px; max-height: 320px; overflow: auto; }
.rich { line-height: 1.8; color: var(--el-text-color-regular); font-size: 13px; :deep(img) { max-width: 100%; } }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.text-primary { color: var(--el-color-primary); }
</style>
