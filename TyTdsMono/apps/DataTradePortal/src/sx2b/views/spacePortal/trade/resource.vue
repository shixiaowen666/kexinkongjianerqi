<!--
  标题：      spacePortal/trade/resource.vue
  功能：      门户资源详情：头部（名称 / 来源部门 / 更新频率 / 规模 / 密级 / 咨询提供方）+ Tab（资源描述 / 字段清单 / 样例）+ 相关推荐
  说明：      数据来源 GET /trustspace/portal/{slug}/resource/{id}（匿名）；进入页面调用 visit 埋点一次（RESOURCE）；资源一律「面议」。
              「申请使用」：已登录 → ConsultDialog 以 consult_type=ORDER 写 ts_portal_consult（二期不做下单）；匿名 → 登录引导；「咨询提供方」可匿名留资。
  当前版本：   2.1
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-12 AI研发（W2）申请使用 ORDER 意向；页面埋点；document.title
              2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：无稿页只换肤（--sp-brand* / --sp-text* / 12px 圆角 / sp-btn-primary / sp-tag，版式不动）
-->
<template>
  <div v-loading="loading" class="sp-detail">
    <portal-error v-if="error" :msg="error.msg" :slug="slug" />
    <template v-else-if="d">
      <div class="sp-detail__crumb">
        <router-link :to="to('home')">首页</router-link> / <router-link :to="to('trade') + '?objType=RESOURCE'">交易大厅</router-link> / <span>{{ d.objName }}</span>
      </div>
      <div class="sp-detail__head">
        <div class="sp-detail__main">
          <div class="sp-detail__tags">
            <span class="tag tag--type">{{ subTypeLabel('RESOURCE', d.objSubType) }}</span>
           <span v-if="d.categoryL1" class="tag">{{ d.categoryL1 }}<span v-if="d.categoryL2"> / {{ d.categoryL2 }}</span></span>
           <span v-if="d.securityLevel" class="tag">{{ label(SECURITY_LEVEL_LABEL, d.securityLevel) }}</span>
          </div>
          <h1 class="sp-detail__title">{{ d.objName }}</h1>
          <p class="sp-detail__summary">{{ d.businessDesc || d.summary }}</p>
          <div class="sp-detail__meta">
            <span>提供方：{{ d.providerName || d.subjectName || '—' }}</span>
           <span v-if="d.sourceDept">来源部门：{{ d.sourceDept }}</span>
            <span>更新频率：{{ d.updateFreq || '—' }}</span>
            <span>数据规模：{{ d.dataScaleDesc || d.dataScale || '—' }}</span>
            <span>浏览 {{ fmtCount(d.visitCount) }}</span>
            <span>更新 {{ fmtDate(d.updateTime) }}</span>
          </div>
        </div>
        <div class="sp-detail__side">
          <div class="sp-detail__price is-neg">面议</div>
          <el-button size="large" class="sp-btn-primary sp-detail__order" @click="apply">申请使用</el-button>
          <el-button size="large" plain class="sp-detail__consult" @click="consultRef?.open()">咨询提供方</el-button>
          <div class="sp-detail__hint">申请使用需登录，提交后由运营人员对接提供方；咨询可匿名留资</div>
        </div>
      </div>
      <div class="sp-detail__body">
        <el-tabs v-model="tab">
          <el-tab-pane label="资源描述" name="desc">
            <el-descriptions :column="2" border size="small">
              <el-descriptions-item label="资源编码">{{ d.objCode }}</el-descriptions-item>
              <el-descriptions-item label="资源类型">{{ subTypeLabel('RESOURCE', d.objSubType) }}</el-descriptions-item>
              <el-descriptions-item label="一级分类">{{ d.categoryL1 || '—' }}</el-descriptions-item>
              <el-descriptions-item label="二级分类">{{ d.categoryL2 || '—' }}</el-descriptions-item>
              <el-descriptions-item label="密级">{{ label(SECURITY_LEVEL_LABEL, d.securityLevel) }}</el-descriptions-item>
              <el-descriptions-item label="更新频率">{{ d.updateFreq || '—' }}</el-descriptions-item>
              <el-descriptions-item label="业务含义" :span="2">{{ d.businessDesc || '—' }}</el-descriptions-item>
              <el-descriptions-item v-if="d.shelfDesc" label="上架说明" :span="2">{{ d.shelfDesc }}</el-descriptions-item>
            </el-descriptions>
          </el-tab-pane>
          <el-tab-pane name="fields"><template #label>字段清单<span v-if="d.fields.length" class="ts-tabs__count">{{ d.fields.length }}</span></template>
            <el-table v-if="d.fields.length" :data="d.fields" size="small" stripe class="fields">
              <el-table-column type="index" width="50" />
              <el-table-column prop="fieldName" label="字段名" min-width="140" />
              <el-table-column prop="fieldCode" label="字段编码" min-width="140" />
              <el-table-column prop="fieldType" label="类型" width="110" />
              <el-table-column prop="fieldDesc" label="说明" min-width="220" show-overflow-tooltip />
            </el-table>
            <div v-else class="empty-tip">暂无字段清单</div>
          </el-tab-pane>
          <el-tab-pane label="样例数据" name="sample">
            <pre v-if="d.sampleJson" class="pre pre--code">{{ pretty(d.sampleJson) }}</pre>
            <div v-else class="empty-tip">暂无样例</div>
          </el-tab-pane>
        </el-tabs>
      </div>
      <portal-section v-if="d.related.length" title="相关推荐" subtitle="本空间其他在架资源">
        <div class="related"><trade-card v-for="r in d.related" :key="r.itemId" :item="r" :slug="slug" /></div>
      </portal-section>
      <consult-dialog ref="consultRef" :slug="slug" obj-type="RESOURCE" :obj-id="d.objId" :obj-name="d.objName" title="资源咨询" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { getPortalResource } from '@sx2b/api/trustspace/portal';
import type { PortalResourceDetailVo } from '@sx2b/api/trustspace/portal/types';
import { ElMessageBox } from 'element-plus';
import { getToken } from '@/utils/auth';
import { fmtCount, fmtDate } from '@sx2b/utils/trustspace/format';
import { usePortal } from '../components/usePortal';
import { redirectToUnifiedLogin } from '@sx2b/utils/trustspace/unifiedLogin';
import PortalError from '../components/PortalError.vue';
import PortalSection from '../components/PortalSection.vue';
import TradeCard from '../components/TradeCard.vue';
import ConsultDialog from '../components/ConsultDialog.vue';
import { subTypeLabel, label, SECURITY_LEVEL_LABEL } from '../components/portalLabels';

const { slug, to, route, router, loading, error, load, setTitle, visit } = usePortal();
const d = ref<PortalResourceDetailVo>();
const tab = ref('desc');
const consultRef = ref<InstanceType<typeof ConsultDialog>>();
const pretty = (s: string) => {
  try {
    return JSON.stringify(JSON.parse(s), null, 2);
  } catch {
    return s;
  }
};
/** 申请使用：匿名 → 登录引导；已登录 → ORDER 意向（预填资源名） */
const apply = async () => {
  if (!getToken()) {
    const go = await ElMessageBox.confirm('申请使用需要先登录空间账号，是否前往登录？', '提示', { confirmButtonText: '去登录', cancelButtonText: '取消', type: 'info' }).then(() => true).catch(() => false);
    if (go) void redirectToUnifiedLogin();
    return;
  }
  consultRef.value?.open({ consultType: 'ORDER', title: '申请使用', preset: `申请使用数据资源「${d.value!.objName}」。使用场景 / 数据范围 / 期望方式（API / 文件 / 隐私计算）：` });
};
const fetch = () =>
  load(async () => {
    d.value = (await getPortalResource(slug.value, String(route.params.id))).data;
    setTitle(d.value?.objName);
    visit('RESOURCE', d.value?.objId);
  }, '该资源不存在或已下架');
watch(() => [slug.value, route.params.id], fetch, { immediate: true });
</script>

<style lang="scss" scoped>
@use './detail' as *;
</style>
