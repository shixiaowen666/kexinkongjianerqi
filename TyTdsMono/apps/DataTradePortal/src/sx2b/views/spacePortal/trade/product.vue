<!--
  标题：      spacePortal/trade/product.vue
  功能：      门户产品详情：头部（名称 / 主体 / 价格 / 立即订购·发起咨询）+ Tab（接口说明 / 数据规格 / 应用场景 / 客户评价 / 成交记录）+ 相关推荐
  说明：      数据来源 GET /trustspace/portal/{slug}/product/{id}（匿名）；进入页面调用 visit 埋点一次（PRODUCT）。
              「立即订购」：二期不做在线下单（一期订单只经 Gateway 只读）——已登录 → ConsultDialog 预填产品名以 consult_type=ORDER 写 ts_portal_consult，由运营跟进；
              匿名 → 登录引导（统一身份认证登录页）。
  当前版本：   2.1
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-12 AI研发（W2）订购统一为 ORDER 意向；页面埋点；document.title
              2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：无稿页只换肤（--sp-brand* / --sp-text* / 12px 圆角 / sp-btn-primary / sp-tag，版式不动）
-->
<template>
  <div v-loading="loading" class="sp-detail">
    <portal-error v-if="error" :msg="error.msg" :slug="slug" />
    <template v-else-if="d">
      <div class="sp-detail__crumb">
        <router-link :to="to('home')">首页</router-link> / <router-link :to="to('trade')">交易大厅</router-link> / <span>{{ d.objName }}</span>
      </div>
      <div class="sp-detail__head">
        <div class="sp-detail__main">
          <div class="sp-detail__tags">
            <span class="tag tag--type">{{ subTypeLabel('PRODUCT', d.objSubType) }}</span>
           <span v-if="d.heatTag" class="tag tag--heat">{{ label(HEAT_TAG_LABEL, d.heatTag) }}</span>
           <span v-if="d.deliveryMode" class="tag">{{ d.deliveryMode }}</span>
           <span v-if="d.version" class="tag">{{ d.version }}</span>
          </div>
          <h1 class="sp-detail__title">{{ d.objName }}</h1>
          <p class="sp-detail__summary">{{ d.summary }}</p>
          <div class="sp-detail__meta">
            <span>提供方：<a class="link" @click="openPartner">{{ d.subjectName }}</a><span v-if="d.partnerLevel" class="tag tag--sm">{{ label(PARTNER_LEVEL_LABEL, d.partnerLevel) }}</span></span>
            <span>编码：{{ d.objCode }}</span>
            <span>成交 {{ fmtCount(d.tradeCount) }}</span>
            <span>浏览 {{ fmtCount(d.visitCount) }}</span>
           <span v-if="d.reviewCount">评分 {{ Number(d.reviewScore).toFixed(1) }}（{{ d.reviewCount }} 条）</span>
            <span>更新 {{ fmtDate(d.updateTime) }}</span>
          </div>
        </div>
        <div class="sp-detail__side">
          <div class="sp-detail__price" :class="{ 'is-neg': d.priceType !== 'FIXED' }">{{ fmtPrice(d.priceType, d.price, d.priceUnit) }}</div>
          <!-- R8-D（UA-78）：面议产品主按钮改「申请报价」，避免与「面议」语义冲突 -->
          <el-button size="large" class="sp-btn-primary sp-detail__order" @click="order">{{ d.priceType === 'FIXED' ? '立即订购' : '申请报价' }}</el-button>
          <el-button size="large" plain class="sp-detail__consult" @click="consultRef?.open()">发起咨询</el-button>
          <div class="sp-detail__hint">订购需登录，提交后由运营人员联系签约交付；咨询可匿名留资</div>
        </div>
      </div>

      <div class="sp-detail__body">
        <el-tabs v-model="tab" class="sp-detail__tabs">
          <el-tab-pane label="接口说明 / 交付" name="api">
            <pre v-if="d.apiDoc" class="pre">{{ d.apiDoc }}</pre>
            <el-descriptions :column="2" border size="small" class="mt-3">
              <el-descriptions-item label="交付方式">{{ d.deliveryMode || '—' }}</el-descriptions-item>
              <el-descriptions-item label="计价单位">{{ d.priceUnit || '—' }}</el-descriptions-item>
              <el-descriptions-item label="数据范围" :span="2">{{ d.dataScope || '—' }}</el-descriptions-item>
            </el-descriptions>
          </el-tab-pane>
          <el-tab-pane label="数据规格" name="spec">
            <pre v-if="d.specDesc" class="pre">{{ d.specDesc }}</pre>
            <div v-if="d.sampleJson" class="mt-3"><div class="sub-title">样例数据</div><pre class="pre pre--code">{{ pretty(d.sampleJson) }}</pre></div>
            <div v-if="!d.specDesc && !d.sampleJson" class="empty-tip">暂无规格说明</div>
          </el-tab-pane>
          <el-tab-pane label="应用场景" name="scene">
            <div v-if="scenes.length" class="scene-list"><div v-for="(s, i) in scenes" :key="i" class="scene"><div class="scene__title">{{ s.title }}</div><div class="scene__desc">{{ s.desc }}</div></div></div>
            <div v-if="cases.length" class="mt-3"><div class="sub-title">典型案例</div><div class="scene-list"><div v-for="(c, i) in cases" :key="i" class="scene"><div class="scene__title">{{ c.title }}</div><div class="scene__desc">{{ c.desc }}</div></div></div></div>
            <div v-if="!scenes.length && !cases.length" class="empty-tip">暂无场景说明</div>
          </el-tab-pane>
          <el-tab-pane name="review"><template #label>客户评价<span v-if="d.reviews.length" class="ts-tabs__count">{{ d.reviews.length }}</span></template>
            <div v-if="d.reviews.length" class="reviews">
              <div v-for="r in d.reviews" :key="r.reviewId" class="review">
                <div class="review__head"><span class="review__name">{{ r.reviewerName || '匿名用户' }}</span><el-rate :model-value="r.score" disabled size="small" /><span class="review__time">{{ fmtDate(r.reviewTime) }}</span></div>
                <div class="review__content">{{ r.content }}</div>
              </div>
            </div>
            <div v-else class="empty-tip">暂无评价</div>
          </el-tab-pane>
          <el-tab-pane name="trade"><template #label>成交记录<span v-if="d.tradeRecords.length" class="ts-tabs__count">{{ d.tradeRecords.length }}</span></template>
            <el-table v-if="d.tradeRecords.length" :data="d.tradeRecords" size="small" stripe>
              <el-table-column prop="orderNo" label="订单号" min-width="160" />
              <el-table-column prop="buyerName" label="买方" min-width="160" />
              <el-table-column label="金额" width="140"><template #default="{ row }">¥{{ fmtAmount(row.amount) }}</template></el-table-column>
              <el-table-column label="状态" width="100"><template #default="{ row }">{{ label(ORDER_STATUS_LABEL, row.orderStatus) }}</template></el-table-column>
              <el-table-column label="成交时间" width="160"><template #default="{ row }">{{ fmtTime(row.orderTime) }}</template></el-table-column>
            </el-table>
            <div v-else class="empty-tip">暂无成交记录</div>
          </el-tab-pane>
        </el-tabs>
      </div>

      <portal-section v-if="d.related.length" title="相关推荐" subtitle="本空间其他在架产品">
        <div class="related"><trade-card v-for="r in d.related" :key="r.itemId" :item="r" :slug="slug" /></div>
      </portal-section>

      <consult-dialog ref="consultRef" :slug="slug" obj-type="PRODUCT" :obj-id="d.objId" :obj-name="d.objName" title="产品咨询" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ElMessageBox } from 'element-plus';
import { getToken } from '@/utils/auth';
import { getPortalProduct } from '@sx2b/api/trustspace/portal';
import type { PortalProductDetailVo } from '@sx2b/api/trustspace/portal/types';
import { fmtAmount, fmtCount, fmtDate, fmtPrice, fmtTime } from '@sx2b/utils/trustspace/format';
import { usePortal } from '../components/usePortal';
import { redirectToUnifiedLogin } from '@sx2b/utils/trustspace/unifiedLogin';
import PortalError from '../components/PortalError.vue';
import PortalSection from '../components/PortalSection.vue';
import TradeCard from '../components/TradeCard.vue';
import ConsultDialog from '../components/ConsultDialog.vue';
import { HEAT_TAG_LABEL, ORDER_STATUS_LABEL, PARTNER_LEVEL_LABEL, label, subTypeLabel } from '../components/portalLabels';

interface SceneItem { title: string; desc: string }
const { slug, to, route, router, loading, error, load, setTitle, visit } = usePortal();
const d = ref<PortalProductDetailVo>();
const tab = ref('api');
const consultRef = ref<InstanceType<typeof ConsultDialog>>();

const parseList = (json?: string): SceneItem[] => {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    if (Array.isArray(v)) return v.map((x) => (typeof x === 'string' ? { title: x, desc: '' } : { title: String(x.title || x.name || x.scene || ''), desc: String(x.desc || x.description || x.detail || '') }));
    return [];
  } catch {
    return json.split(/[;；\n]/).filter(Boolean).map((s) => ({ title: s.trim(), desc: '' }));
  }
};
const scenes = computed(() => parseList(d.value?.scenesJson));
const cases = computed(() => parseList(d.value?.casesJson));
const pretty = (s: string) => {
  try {
    return JSON.stringify(JSON.parse(s), null, 2);
  } catch {
    return s;
  }
};
const openPartner = () => {
  if (d.value?.partnerId) router.push({ path: to('merchant'), query: { id: String(d.value.partnerId) } });
};
/** 立即订购：匿名 → 登录引导；已登录 → ORDER 意向（预填产品名与价格） */
const order = async () => {
  if (!getToken()) {
    const go = await ElMessageBox.confirm('订购需要先登录空间账号，是否前往登录？', '提示', { confirmButtonText: '去登录', cancelButtonText: '取消', type: 'info' }).then(() => true).catch(() => false);
    if (go) void redirectToUnifiedLogin();
    return;
  }
  const p = d.value!;
  consultRef.value?.open({
    consultType: 'ORDER',
    title: '订购申请',
    preset: `申请订购「${p.objName}」（${fmtPrice(p.priceType, p.price, p.priceUnit)}）。采购数量 / 使用场景 / 期望交付时间：`
  });
};
const fetch = () =>
  load(async () => {
    d.value = (await getPortalProduct(slug.value, String(route.params.id))).data;
    setTitle(d.value?.objName);
    visit('PRODUCT', d.value?.objId);
  }, '该产品不存在或已下架');
watch(() => [slug.value, route.params.id], fetch, { immediate: true });
</script>

<style lang="scss" scoped>
@use './detail' as *;
</style>
