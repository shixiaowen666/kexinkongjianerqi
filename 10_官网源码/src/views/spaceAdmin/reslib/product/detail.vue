<!--
  标题：      spaceAdmin/reslib/product/detail.vue
  功能：      P11 数据产品详情抽屉：产品信息 / 定价与交付 / 产品说明（富文本过滤脚本）/ 应用场景（≤6）/ 落地案例 / 样例与 API 文档 / 同主体关联产品（≤6）；
              管理员操作：预置到本空间、维护热度标签（HOT / ACTIVE / NEW / 清除）。
  说明：      数据来源 GET /trustspace/reslib/product/{id}（后端埋访问点）；scenesJson / casesJson 为一期 JSON 原文，前端解析。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-11
-->
<template>
  <el-drawer :model-value="modelValue" size="860px" destroy-on-close @update:model-value="emit('update:modelValue', $event)">
    <template #header>
      <div class="flex items-center gap-2">
        <el-tag v-if="d?.heatTag" size="small" :type="heatType(d.heatTag)" effect="dark">{{ dictLabel(ts_heat_tag, d.heatTag) }}</el-tag>
        <b class="text-base">{{ d?.productName || '产品详情' }}</b>
        <el-tag v-if="d?.preset" size="small" type="info" effect="plain">已预置</el-tag>
        <span v-if="d?.spaceShelfStatus" :class="pillClass(d.spaceShelfStatus)">{{ shelfLabel(d.spaceShelfStatus) }}</span>
      </div>
    </template>

    <div v-loading="loading">
      <template v-if="d">
        <el-descriptions :column="3" border size="small" class="mb-4">
          <el-descriptions-item label="产品编码">{{ d.productCode }}</el-descriptions-item>
          <el-descriptions-item label="所属行业"><span class="flex items-center gap-1"><span class="dotc" :style="{ background: industryOf(d.industryCode)?.color }" />{{ industryOf(d.industryCode)?.name || d.industryCode }}</span></el-descriptions-item>
          <el-descriptions-item label="提供方">{{ d.subjectName || '—' }}</el-descriptions-item>
          <el-descriptions-item label="交付方式">{{ dictLabel(ts_delivery_mode, d.deliveryMode) }}</el-descriptions-item>
          <el-descriptions-item label="价格"><b class="text-primary">{{ fmtPrice(d.priceType, d.price, d.priceUnit) }}</b></el-descriptions-item>
          <el-descriptions-item label="版本">{{ d.version || '—' }}</el-descriptions-item>
          <el-descriptions-item label="交易量 / 交易额">{{ d.tradeCount || 0 }} 笔 / {{ fmtAmount(d.tradeAmount) }} 元</el-descriptions-item>
          <el-descriptions-item label="近 30 天访问">{{ d.visitCount }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ fmtTime(d.updateTime) }}</el-descriptions-item>
          <el-descriptions-item label="数据范围" :span="3">{{ d.dataScope || '—' }}</el-descriptions-item>
          <el-descriptions-item label="规格说明" :span="3">{{ d.specDesc || '—' }}</el-descriptions-item>
        </el-descriptions>

        <el-tabs v-model="tab">
          <el-tab-pane label="产品说明" name="desc">
            <div class="rich" v-html="safeHtml(d.productDesc)" />
          </el-tab-pane>
          <el-tab-pane :label="`应用场景 (${scenes.length})`" name="scenes">
            <div v-if="!scenes.length" class="empty-tip">暂无</div>
            <el-row v-else :gutter="12">
              <el-col v-for="(s, i) in scenes.slice(0, 6)" :key="i" :span="12" class="mb-3">
                <div class="kv-card"><b>{{ s.title }}</b><div class="text-gray-500 text-sm mt-1">{{ s.desc }}</div></div>
              </el-col>
            </el-row>
          </el-tab-pane>
          <el-tab-pane :label="`落地案例 (${cases.length})`" name="cases">
            <div v-if="!cases.length" class="empty-tip">暂无</div>
            <el-timeline v-else>
              <el-timeline-item v-for="(c, i) in cases" :key="i" :timestamp="c.landedAt || ''" placement="top">
                <b>{{ c.customer || c.title }}</b>
                <div class="text-gray-500 text-sm">{{ c.summary || c.desc }}</div>
              </el-timeline-item>
            </el-timeline>
          </el-tab-pane>
          <el-tab-pane label="样例 / 接口文档" name="sample">
            <div class="mb-2 text-sm text-gray-500">样例数据</div>
            <pre class="sample">{{ prettyJson(d.sampleJson) }}</pre>
            <div v-if="d.apiDoc" class="mt-3">
              <div class="mb-2 text-sm text-gray-500">接口文档</div>
              <div class="rich" v-html="safeHtml(d.apiDoc)" />
            </div>
          </el-tab-pane>
          <el-tab-pane :label="`关联产品 (${d.relatedProducts.length})`" name="related">
            <div v-if="!d.relatedProducts.length" class="empty-tip">暂无</div>
            <div v-else class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(240px, 1fr))">
              <div v-for="p in d.relatedProducts" :key="p.productId" class="obj-card" @click="emit('switch', p.productId)">
                <div class="obj-card__title"><span class="truncate">{{ p.productName }}</span></div>
                <div class="obj-card__meta"><span>{{ dictLabel(ts_delivery_mode, p.deliveryMode) }}</span><span>{{ fmtPrice(p.priceType, p.price, p.priceUnit) }}</span></div>
                <div class="obj-card__foot"><span>交易 {{ p.tradeCount || 0 }} 笔</span><span>{{ fmtAmount(p.tradeAmount) }} 元</span></div>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </template>
    </div>

    <template #footer>
      <div class="flex items-center">
        <template v-if="d">
          <span v-hasPermi="['ts:product:preset']" class="flex items-center gap-2 mr-auto">
            <span class="text-xs text-gray-400">热度标签</span>
            <el-select :model-value="d.heatTag || ''" size="small" style="width: 120px" @change="changeHeat">
              <el-option label="无" value="" />
              <el-option v-for="h in ts_heat_tag" :key="h.value" :label="h.label" :value="h.value" />
            </el-select>
          </span>
        </template>
        <span class="flex-1" />
        <el-button @click="emit('update:modelValue', false)">关闭</el-button>
        <el-button v-if="d && !d.spaceShelfStatus" v-hasPermi="['ts:product:preset']" type="primary" :loading="presetting" @click="doPreset">预置到本空间</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus';
import { getProductDetail, presetProduct, setProductHeatTag } from '@/api/trustspace/reslib';
import type { TsProductDetailVo } from '@/api/trustspace/reslib/types';
import { industryOf, pillClass } from '@/enums/trustspace';
import { fmtAmount, fmtPrice, fmtTime } from '@/utils/trustspace/format';

const props = defineProps<{ modelValue: boolean; productId?: number | string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'changed'): void; (e: 'switch', id: number | string): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_delivery_mode, ts_heat_tag } = toRefs<any>(proxy?.useDict('ts_delivery_mode', 'ts_heat_tag'));
const dictLabel = (dict: any[], v?: string | null) => dict?.find((x) => x.value === v)?.label ?? v ?? '—';

const loading = ref(false);
const d = ref<TsProductDetailVo>();
const tab = ref('desc');

const load = async () => {
  if (!props.productId) return;
  loading.value = true;
  try {
    d.value = (await getProductDetail(props.productId)).data;
    tab.value = 'desc';
  } finally {
    loading.value = false;
  }
};
watch(() => [props.modelValue, props.productId], ([v]) => v && load(), { immediate: true });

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

const presetting = ref(false);
const doPreset = async () => {
  if (!d.value) return;
  const { value } = await ElMessageBox.prompt('预置后将生成上架申请，待空间管理员审批通过后在门户展示。可填写上架说明：', '预置到本空间', {
    inputType: 'textarea', inputPlaceholder: '≤300 字，可留空', inputValidator: (v) => !v || v.length <= 300 || '不超过 300 字', confirmButtonText: '发起上架申请'
  });
  presetting.value = true;
  try {
    await presetProduct(d.value.productId, value || undefined);
    ElMessage.success('已发起上架申请');
    await load();
    emit('changed');
  } finally {
    presetting.value = false;
  }
};
const changeHeat = async (v: string) => {
  if (!d.value) return;
  await setProductHeatTag(d.value.productId, v || undefined);
  ElMessage.success('热度标签已更新');
  await load();
  emit('changed');
};

const heatType = (h?: string | null) => (h === 'HOT' ? 'danger' : h === 'NEW' ? 'success' : 'warning');
const shelfLabel = (s?: string | null) => ({ ON: '本空间在架', OFF: '已下架', AUDITING: '上架审批中' } as Record<string, string>)[s || ''] || '';
</script>

<style lang="scss" scoped>
.sample { background: #fafafa; border: 1px solid #f0f0f0; border-radius: 6px; padding: 12px; font-size: 12px; max-height: 280px; overflow: auto; }
.rich { line-height: 1.8; color: #262626; font-size: 14px; :deep(img) { max-width: 100%; } }
.kv-card { border: 1px solid #f0f0f0; border-radius: 6px; padding: 12px; height: 100%; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.text-primary { color: var(--el-color-primary); }
</style>
