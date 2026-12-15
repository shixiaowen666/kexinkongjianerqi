<!--
  标题：      spaceAdmin/reslib/resource/detail.vue
  功能：      P09 数据资源详情二级页（嵌在 P08 同页，「返回目录」回列表）：页头（名称 + 形态 / 热度 / 行业标签）→ ts-two-col：
              左「核心元数据」ts-desc 两列 + 「业务含义说明」+ 页签「字段清单 / 样例数据」+ 「关联信息」（关联数据产品 ≤6，仅本空间在架）；
              右「质量与热度」（近 30 天访问 / 更新时间 / 安全等级）+ 「上架与申请」说明条（上架申请统一走 P07 候选）。
  说明：      props.resourceId 变化即加载 GET /trustspace/reslib/resource/{id}（后端埋访问点，仅本空间在架 ON 可见）；根节点 class="resource-detail"（E2E 选择器）。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-11
  修改记录：   2026-12-13 v2.1 架构师 F-7：移除申请记录 / 便捷申请表单 / 预置到本空间（上架申请统一走 P07 候选）
               - 2026-12-14：R10 UA-76：删底部重复「返回目录」；关联卡 auto-fill 300（两栏下 2 列不孤行）
              2026-12-13 v3.0 架构师 阶段 C：按墨刀 space/018 由 860px 抽屉改为同页二级页（ts-two-col + ts-desc）
-->
<template>
  <div v-loading="loading" class="resource-detail">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">{{ d?.resourceName || '资源详情' }}</div>
        <div v-if="d" class="flex items-center gap-2 mt-1">
          <span class="ts-tag ts-tag--grey">{{ d.resourceCode }}</span>
          <span class="ts-tag">{{ dictLabel(ts_resource_type, d.resourceType) }}</span>
         <span v-if="d.visitCount >= HOT_THRESHOLD" class="ts-tag ts-tag--success">高频使用</span>
          <span v-else-if="d.visitCount > 0" class="ts-tag ts-tag--warning">近期活跃</span>
          <span class="ts-tag ts-tag--grey">{{ industryOf(d.industryCode)?.name || d.categoryL1 || '—' }}</span>
         <span v-if="d.spaceShelfStatus" :class="pillClass(d.spaceShelfStatus)">{{ shelfLabel(d.spaceShelfStatus) }}</span>
        </div>
      </div>
      <div class="ts-page-head__extra">
        <el-button @click="emit('back')">&lt; 返回目录</el-button>
      </div>
    </div>

    <div v-if="d" class="ts-two-col">
      <!-- ================= 左栏 ================= -->
      <div class="flex flex-col gap-4">
        <div class="ts-card">
          <div class="ts-card__title">核心元数据</div>
          <div class="ts-desc">
            <div class="ts-desc__item"><div class="ts-desc__label">资源名称</div><div class="ts-desc__value">{{ d.resourceName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">来源部门</div><div class="ts-desc__value">{{ d.sourceDept || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">更新频率</div><div class="ts-desc__value">{{ dictLabel(ts_update_freq, d.updateFreq) }}更</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">数据量级</div><div class="ts-desc__value">{{ d.dataScaleDesc || dictLabel(ts_data_scale, d.dataScale) }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">安全等级</div><div class="ts-desc__value"><span class="ts-tag" :class="secClass(d.securityLevel)">{{ dictLabel(ts_security_level, d.securityLevel) }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">数据形态</div><div class="ts-desc__value">{{ dictLabel(ts_resource_type, d.resourceType) }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">资源标识</div><div class="ts-desc__value">{{ d.resourceCode }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">资源分类</div><div class="ts-desc__value">{{ d.categoryL1 || '—' }}<template v-if="d.categoryL2"> / {{ d.categoryL2 }}</template></div></div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">数据提供者</div><div class="ts-desc__value">{{ d.providerName || d.subjectName || '—' }}<span v-if="d.providerContactMasked" class="text-gray-400 ml-2">{{ d.providerContactMasked }}</span></div></div>
          </div>
        </div>

        <div class="ts-card">
          <div class="ts-card__title">业务含义说明</div>
          <div class="rd-desc">{{ d.businessDesc || '—' }}</div>
          <el-tabs v-model="tab" class="mt-2">
            <el-tab-pane name="fields"><template #label>字段清单<span v-if="d.fields.length" class="ts-tabs__count">{{ d.fields.length }}</span></template>
              <el-table :data="d.fields" size="small" class="ts-table" max-height="360">
                <el-table-column type="index" width="50" />
                <el-table-column prop="fieldName" label="字段名" min-width="160" />
                <el-table-column prop="fieldType" label="类型" width="110" />
                <el-table-column label="敏感" width="70"><template #default="{ row }"><span v-if="row.sensitive" class="ts-tag ts-tag--danger">敏感</span><span v-else>—</span></template></el-table-column>
                <el-table-column prop="fieldDesc" label="业务说明" min-width="220" show-overflow-tooltip />
              </el-table>
            </el-tab-pane>
            <el-tab-pane label="样例数据" name="sample">
              <pre class="sample">{{ prettyJson(d.sampleJson) }}</pre>
            </el-tab-pane>
          </el-tabs>
        </div>

        <div class="ts-card">
          <div class="ts-card__title">关联信息<span class="ts-card__sub">基于本资源加工、且已在本空间上架的数据产品</span></div>
          <div v-if="!d.relatedProducts.length" class="empty-tip">暂无关联产品</div>
          <div v-else class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(300px, 1fr))">
            <div v-for="p in d.relatedProducts" :key="p.productId" class="obj-card" @click="goProduct(p.productId)">
              <div class="obj-card__title"><span class="truncate">{{ p.productName }}</span></div>
              <div class="obj-card__meta"><span>{{ p.subjectName || '—' }}</span><span>{{ dictLabel(ts_delivery_mode, p.deliveryMode) }}</span><span>{{ fmtPrice(p.priceType, p.price, p.priceUnit) }}</span></div>
              <div class="obj-card__foot"><span>交易 {{ p.tradeCount || 0 }} 笔 · {{ fmtAmount(p.tradeAmount) }} 元</span><el-button link type="primary" size="small">查看产品</el-button></div>
            </div>
          </div>
        </div>
      </div>

      <!-- ================= 右栏 ================= -->
      <div class="flex flex-col gap-4">
        <div class="ts-card">
          <div class="ts-card__title">质量与热度</div>
          <div class="rd-kv"><span>安全等级</span><span class="ts-tag" :class="secClass(d.securityLevel)">{{ dictLabel(ts_security_level, d.securityLevel) }}</span></div>
          <div class="rd-kv"><span>热度标签</span><span>
           <span v-if="d.visitCount >= HOT_THRESHOLD" class="ts-tag ts-tag--success">高频使用</span>
            <span v-else-if="d.visitCount > 0" class="ts-tag ts-tag--warning">近期活跃</span>
            <span v-else class="text-gray-400">—</span>
          </span></div>
          <div class="rd-bar"><div class="rd-bar__head"><span>近 30 天被查询</span><b>{{ fmtCount(d.visitCount) }} 次</b></div><el-progress :percentage="Math.min(100, Math.round((d.visitCount / HOT_THRESHOLD) * 100))" :show-text="false" :stroke-width="8" /></div>
          <div class="rd-bar"><div class="rd-bar__head"><span>关联在架产品</span><b>{{ d.relatedProducts.length }} 款</b></div><el-progress :percentage="Math.min(100, d.relatedProducts.length * 20)" :show-text="false" :stroke-width="8" status="success" /></div>
          <div class="rd-kv"><span>最近更新</span><span>{{ fmtTime(d.updateTime) }}</span></div>
        </div>

        <div class="ts-card">
          <div class="ts-card__title">上架与申请</div>
          <div class="ts-tip-bar ts-tip-bar--plain">本资源已在本空间在架；业务人员如需代客户发起订购 / 咨询，请走一期交易流程。需新增上架对象请到「上架管理 · 上架申请」挑选候选。</div>
          <div class="mt-3 flex gap-2">
            <!-- R10 UA-76：底部「返回目录」与页头重复，去掉 -->
            <el-button type="primary" plain @click="router.push('/sx2/industry-space/shelf/manage')">前往上架管理</el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { getResourceDetail } from '@sx2a/api/trustspace/reslib';
import type { TsResourceDetailVo } from '@sx2a/api/trustspace/reslib/types';
import { industryOf, pillClass } from '@sx2a/enums/trustspace';
import { fmtAmount, fmtCount, fmtPrice, fmtTime } from '@sx2a/utils/trustspace/format';

const props = defineProps<{ resourceId?: number | string }>();
const emit = defineEmits<{ (e: 'back'): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_resource_type, ts_security_level, ts_update_freq, ts_data_scale, ts_delivery_mode } = toRefs<any>(
  sx2aUseDict('ts_resource_type', 'ts_security_level', 'ts_update_freq', 'ts_data_scale', 'ts_delivery_mode')
);
const dictLabel = (dict: any[], v?: string) => dict?.find((x) => x.value === v)?.label ?? v ?? '—';
const router = useRouter();

/** 与 P08 列表一致的「高频使用」阈值（近 30 天访问） */
const HOT_THRESHOLD = 100;

const loading = ref(false);
const d = ref<TsResourceDetailVo>();
const tab = ref('fields');

const load = async () => {
  if (!props.resourceId) return;
  loading.value = true;
  try {
    const res = await getResourceDetail(props.resourceId);
    d.value = res.data;
    tab.value = 'fields';
  } finally {
    loading.value = false;
  }
};
watch(() => props.resourceId, () => load(), { immediate: true });

const goProduct = (id: number | string) => router.push({ path: '/sx2/industry-space/reslib/product', query: { productId: String(id) } });
const prettyJson = (s?: string) => {
  if (!s) return '—';
  try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; }
};
const secClass = (lv?: string) => (lv === 'CORE' ? 'ts-tag--danger' : lv === 'SENSITIVE' ? 'ts-tag--warning' : lv === 'INTERNAL' ? '' : 'ts-tag--success');
const shelfLabel = (s?: string | null) => ({ ON: '本空间在架', OFF: '已下架', AUDITING: '上架审批中' } as Record<string, string>)[s || ''] || '';
</script>

<style lang="scss" scoped>
.resource-detail { display: flex; flex-direction: column; gap: 16px; }
.rd-desc { font-size: 13px; line-height: 1.8; color: var(--el-text-color-regular); white-space: pre-wrap; }
.rd-kv { display: flex; align-items: center; justify-content: space-between; font-size: 13px; padding: 6px 0; color: var(--el-text-color-regular); > span:first-child { color: var(--el-text-color-secondary); } }
.rd-bar { padding: 8px 0; &__head { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 6px; color: var(--el-text-color-regular); } }
.sample { background: var(--el-fill-color-lighter); border: 1px solid var(--el-border-color-lighter); border-radius: 4px; padding: 12px; font-size: 12px; max-height: 320px; overflow: auto; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
