<!--
  标题：      spacePortal/demand/detail.vue
  功能：      门户需求详情：需求信息（类型 / 紧急度 / 预算 / 期望日期 / 描述 / 标签）+ 提出方（脱敏）+「响应需求」→ 发起咨询写 ts_portal_consult
  说明：      数据来源 GET /trustspace/portal/{slug}/demand/{id}（匿名）；进入页面调用 visit 埋点一次（DEMAND）；document.title 为需求名。
  当前版本：   2.1
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-12 AI研发（W2）移动端断点；页面埋点 / 标题
              2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：无稿页只换肤（--sp-brand* / --sp-text* / 12px 圆角 / sp-btn-primary / sp-tag，版式不动）
-->
<template>
  <div v-loading="loading" class="sp-dd">
    <portal-error v-if="error" :msg="error.msg" :slug="slug" />
    <template v-else-if="d">
      <div class="sp-dd__crumb">
        <router-link :to="to('home')">首页</router-link> / <router-link :to="to('demand')">需求大厅</router-link> / <span>{{ d.demandName }}</span>
      </div>
      <div class="sp-dd__card">
        <div class="sp-dd__main">
          <div class="sp-dd__tags">
            <span class="tag tag--type">{{ label(DEMAND_TYPE_LABEL, d.demandType) }}</span>
            <span class="tag" :class="`tag--urg-${(d.urgency || 'MEDIUM').toLowerCase()}`">紧急度：{{ label(URGENCY_LABEL, d.urgency) }}</span>
            <span class="tag">{{ label(DEMAND_STATUS_LABEL, d.demandStatus) }}</span>
            <span class="sp-dd__no">{{ d.demandNo }}</span>
          </div>
          <h1 class="sp-dd__title">{{ d.demandName }}</h1>
          <div class="sp-dd__kv">
            <div class="kv"><span class="kv__k">预算范围</span><span class="kv__v kv__v--primary">{{ budget }}</span></div>
            <div class="kv"><span class="kv__k">期望完成</span><span class="kv__v">{{ fmtDate(d.expectedDate) }}</span></div>
            <div class="kv"><span class="kv__k">发布时间</span><span class="kv__v">{{ fmtDate(d.publishTime) }}</span></div>
            <div class="kv"><span class="kv__k">有效期至</span><span class="kv__v">{{ fmtDate(d.validUntil) }}</span></div>
            <div class="kv"><span class="kv__k">浏览 / 响应</span><span class="kv__v">{{ fmtCount(d.visitCount) }} / {{ d.consultCount ?? 0 }}</span></div>
          </div>
          <div class="sp-dd__sec">需求描述</div>
          <div class="sp-dd__desc">{{ d.description }}</div>
          <div v-if="d.shelfDesc" class="sp-dd__sec">运营备注</div>
          <div v-if="d.shelfDesc" class="sp-dd__desc">{{ d.shelfDesc }}</div>
          <div v-if="tags.length" class="sp-dd__tagline"><span v-for="t in tags" :key="t" class="tag">{{ t }}</span></div>
        </div>
        <aside class="sp-dd__side">
          <div class="side-box">
            <div class="side-box__title">提出方</div>
            <div class="side-box__name">{{ d.proposerName }}</div>
            <div class="side-box__row">类型：{{ d.proposerType === 'PARTNER' ? '生态伙伴' : d.proposerType === 'CUSTOMER' ? '客户' : '—' }}</div>
            <div class="side-box__row">联系人：{{ d.contactName || '—' }}</div>
            <div class="side-box__row">电话：{{ d.contactPhone || '—' }}</div>
            <div class="side-box__hint">联系方式已脱敏，响应后由运营人员为您对接</div>
          </div>
          <el-button size="large" class="sp-btn-primary sp-dd__btn" @click="consultRef?.open()">响应需求</el-button>
          <el-button size="large" plain class="sp-dd__btn sp-dd__btn--ghost" @click="$router.push(to('demand'))">返回需求大厅</el-button>
        </aside>
      </div>
      <consult-dialog ref="consultRef" :slug="slug" obj-type="DEMAND" :obj-id="d.demandId" :obj-name="d.demandName" title="响应需求" placeholder="请介绍贵方的数据能力、匹配的产品 / 资源、实施方案与报价思路" @success="onResponded" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { getPortalDemand } from '@sx2b/api/trustspace/portal';
import type { PortalDemandVo } from '@sx2b/api/trustspace/portal/types';
import { fmtAmount, fmtCount, fmtDate } from '@sx2b/utils/trustspace/format';
import { usePortal } from '../components/usePortal';
import PortalError from '../components/PortalError.vue';
import ConsultDialog from '../components/ConsultDialog.vue';
import { DEMAND_STATUS_LABEL, DEMAND_TYPE_LABEL, URGENCY_LABEL, label } from '../components/portalLabels';

const { slug, to, route, loading, error, load, setTitle, visit } = usePortal();
const d = ref<PortalDemandVo>();
const consultRef = ref<InstanceType<typeof ConsultDialog>>();
const tags = computed(() => (d.value?.tags || '').split(/[,，]/).map((s) => s.trim()).filter(Boolean));
const budget = computed(() => {
  if (!d.value) return '—';
  const { budgetMin, budgetMax } = d.value;
  if (budgetMin == null && budgetMax == null) return '面议';
  return `${fmtAmount(budgetMin ?? 0)} – ${fmtAmount(budgetMax ?? budgetMin ?? 0)} 元`;
});
const onResponded = () => {
  if (d.value) d.value.consultCount = (d.value.consultCount || 0) + 1;
};
const fetch = () =>
  load(async () => {
    d.value = (await getPortalDemand(slug.value, String(route.params.id))).data;
    setTitle(d.value?.demandName);
    visit('DEMAND', d.value?.demandId);
  }, '该需求不存在或已关闭');
watch(() => [slug.value, route.params.id], fetch, { immediate: true });
</script>

<style lang="scss" scoped>
.sp-dd {
  max-width: 1200px; margin: 0 auto 48px; padding: 0 24px; min-height: 60vh;
  &__crumb { padding: 16px 0; font-size: 13px; color: var(--sp-text-secondary); a { color: var(--sp-text-secondary); text-decoration: none; &:hover { color: var(--sp-brand); } } span { color: var(--sp-text); } }
  &__card { display: grid; grid-template-columns: 1fr 300px; gap: 24px; padding: 28px; background: #fff; border-radius: 12px; border: 1px solid var(--sp-border-light); }
  &__tags { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
  &__no { margin-left: auto; font-size: 12px; color: var(--sp-text-secondary); }
  &__title { margin: 0 0 18px; font-size: 26px; font-weight: 600; color: var(--sp-text); }
  &__kv { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; padding: 16px; border-radius: 8px; background: var(--sp-brand-light); margin-bottom: 20px; }
  &__sec { margin: 18px 0 8px; font-size: 15px; font-weight: 600; color: var(--sp-text); }
  &__desc { font-size: 14px; color: var(--sp-text-regular); line-height: 1.9; white-space: pre-wrap; }
  &__tagline { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 16px; }
  &__side { display: flex; flex-direction: column; gap: 12px; }
  &__btn.el-button { width: 100%; margin-left: 0; background: var(--sp-brand); border-color: var(--sp-brand); color: #fff; &:hover { background: var(--sp-brand-dark); border-color: var(--sp-brand-dark); } }
  // R8-D（UA-48）：次级「返回需求大厅」降为 text 风格，与主操作拉开权重
  &__btn--ghost.el-button { background: transparent; border-color: transparent; color: var(--sp-text-regular); &:hover { color: var(--sp-brand); background: var(--sp-brand-lighter); border-color: transparent; } }
}
.kv { display: flex; flex-direction: column; gap: 4px; &__k { font-size: 12px; color: var(--sp-text-secondary); } &__v { font-size: 15px; color: var(--sp-text); font-weight: 500; &--primary { color: var(--sp-brand); font-weight: 600; } } }
.tag { padding: 2px 10px; border-radius: 4px; font-size: 12px; background: var(--sp-page-bg); color: var(--sp-text-regular); &--type { background: var(--sp-brand-light); color: var(--sp-brand-dark); } &--urg-urgent { background: var(--el-color-danger-light-9); color: var(--el-color-danger); } &--urg-high { background: var(--el-color-warning-light-9); color: var(--el-color-warning-dark-2); } }
.side-box { padding: 18px; border-radius: 12px; border: 1px solid var(--sp-border-light); background: var(--sp-page-bg);
  &__title { font-size: 12px; color: var(--sp-text-secondary); margin-bottom: 6px; } &__name { font-size: 17px; font-weight: 600; color: var(--sp-text); margin-bottom: 10px; }
  &__row { font-size: 13px; color: var(--sp-text-regular); line-height: 1.9; } &__hint { margin-top: 8px; font-size: 12px; color: var(--sp-text-secondary); } }
@media (max-width: 1024px) { .sp-dd__card { grid-template-columns: 1fr; } .sp-dd__kv { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 768px) { .sp-dd { padding: 0 16px; } .sp-dd__card { padding: 16px; } .sp-dd__title { font-size: 20px; } .sp-dd__kv { grid-template-columns: 1fr; } }
</style>
