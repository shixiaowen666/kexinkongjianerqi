<!--
  标题：      ecoAdmin/demand/market/detail.vue
  功能：      需求超市 · 需求详情弹窗（超市视图 · 已脱敏）
  说明：      按墨刀 _materials/ui/modao/eco/064_P03-需求超市.png / 065_P03-I01-需求超市已认领.png：ts-dialog--lg「需求详情（超市 · 已脱敏）」
              → ts-desc（需求名称 / 提出方 / 行业 / 发布时间 / 需求描述 / 认领状态）→ ts-section-title「认领记录」+ ts-table（认领部门 / 认领人 / 认领时间 / 跟进说明）
              → ts-tip-bar 脱敏说明 → 底部「关闭 ｜ 认领 / 去跟进」。数据来源 GET /trustspace/demand/{id}（后端已按权限脱敏联系方式）。
  当前版本：   1.0
  创建信息：   AI研发（W4） 2026-12-13（UI 改版 R6）
-->
<template>
  <el-dialog
    :model-value="modelValue"
    class="form-label-full ts-dialog ts-dialog--lg market-detail-dialog"
    align-center
    destroy-on-close
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header><span class="el-dialog__title">需求详情（超市 · 已脱敏）</span></template>
    <div v-loading="loading">
      <template v-if="d">
        <div class="ts-desc">
          <div class="ts-desc__item"><div class="ts-desc__label">需求名称</div><div class="ts-desc__value"><b>{{ d.demandName }}</b></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">提出方</div><div class="ts-desc__value">{{ d.proposerName || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">行业</div><div class="ts-desc__value">{{ d.industryName || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">发布时间</div><div class="ts-desc__value">{{ fmtTime(d.publishTime || d.createTime, '{y}-{m}-{d}') }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">需求类型</div><div class="ts-desc__value">{{ dictLabel(ts_demand_type, d.demandType) }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">紧急程度</div><div class="ts-desc__value"><span class="ts-tag" :class="urgencyClass(d.urgency)">{{ dictLabel(ts_urgency, d.urgency) }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">需求描述</div><div class="ts-desc__value pre-wrap">{{ d.description || '—' }}</div></div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">认领状态</div>
            <div class="ts-desc__value">
              <span :class="pillClass(d.demandStatus)">{{ d.demandStatus === 'FOLLOWING' ? `已认领${d.claims?.length ? ' ' + d.claims.length : ''}` : dictLabel(ts_demand_status, d.demandStatus) }}</span>
              <span v-if="d.claimUserName" class="text-gray-400 ml-2">{{ fmtUser(d.claimUserName, d.claimDeptName) }}</span>
            </div>
          </div>
        </div>

        <div class="ts-section-title">认领记录</div>
        <el-table :data="d.claims || []" class="ts-table" size="small">
          <el-table-column prop="claimDeptName" label="认领部门" min-width="140" />
          <el-table-column prop="claimUserName" label="认领人" width="120" />
          <el-table-column label="认领时间" width="160"><template #default="{ row }">{{ fmtTime(row.claimTime) }}</template></el-table-column>
          <el-table-column label="跟进说明" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">{{ row.releaseTime ? `已于 ${fmtTime(row.releaseTime, '{m}-{d}')} 释放：${row.releaseReason || '—'}` : row.releaseReason || '跟进中' }}</template>
          </el-table-column>
          <template #empty><div class="ts-empty" style="padding: 24px 0">暂无数据</div></template>
        </el-table>

        <div class="ts-tip-bar mt-3">超市视图为脱敏展示：提出方联系人、联系方式、预算金额仅需求归属部门与已认领部门可见。</div>
      </template>
    </div>
    <template #footer>
      <el-button @click="emit('update:modelValue', false)">关闭</el-button>
      <template v-if="d">
        <el-button v-if="d.canClaim" v-hasPermi="['ts:demandMarket:claim']" type="primary" @click="emit('claim', d)">认领</el-button>
        <el-button v-else-if="d.canFollow" type="primary" @click="emit('follow', d)">去跟进</el-button>
      </template>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="MarketDemandDetail">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { getDemand } from '@sx2a/api/trustspace/demand';
import type { TsDemandVo } from '@sx2a/api/trustspace/demand/types';
import { pillClass } from '@sx2a/enums/trustspace';
import { fmtTime, fmtUser } from '@sx2a/utils/trustspace/format';

const props = defineProps<{ modelValue: boolean; demandId?: number | string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'claim', d: TsDemandVo): void; (e: 'follow', d: TsDemandVo): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_demand_status, ts_demand_type, ts_urgency } = toRefs<any>(sx2aUseDict('ts_demand_status', 'ts_demand_type', 'ts_urgency'));
const dictLabel = (dict: any[], v?: string) => dict?.find((x) => x.value === v)?.label ?? v ?? '—';
const urgencyClass = (u?: string) => (({ URGENT: 'ts-tag--danger', HIGH: 'ts-tag--danger', MEDIUM: 'ts-tag--warning', LOW: 'ts-tag--grey' }) as Record<string, string>)[u || ''] ?? 'ts-tag--grey';

const d = ref<TsDemandVo>();
const loading = ref(false);
const load = async () => {
  if (!props.demandId) return;
  loading.value = true;
  try { d.value = (await getDemand(props.demandId)).data; } finally { loading.value = false; }
};
watch(() => [props.modelValue, props.demandId], ([v]) => { if (v) load(); }, { immediate: true });
</script>

<style lang="scss" scoped>
.pre-wrap { white-space: pre-wrap; word-break: break-word; line-height: 1.7; }
</style>
