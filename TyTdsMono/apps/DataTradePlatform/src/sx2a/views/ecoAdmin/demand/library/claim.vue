<!--
  标题：      ecoAdmin/demand/library/claim.vue
  功能：      认领需求弹窗（P02 需求库 / P03 需求超市共用）
  说明：      按墨刀 _materials/ui/modao/eco/067_P03-I03-认领需求.png：ts-dialog--md「认领需求」→ ts-desc（需求名称 / 提出方 / 行业 / 需求类型）
              → 认领说明 textarea（选填，随 reason 字段提交，后端当前仅记录认领人 / 时间）→ ts-tip-bar 提示 → 底部「取消 ｜ 确认认领」。
              调 POST /trustspace/demand/claim（TsDemandActionBo）；成功后 emit('claimed', demandId)。
  当前版本：   1.0
  创建信息：   AI研发（W4） 2026-12-13（UI 改版 R6）
-->
<template>
  <el-dialog
    :model-value="modelValue"
    class="form-label-full ts-dialog ts-dialog--md demand-claim-dialog"
    align-center
    destroy-on-close
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header><span class="el-dialog__title">认领需求</span></template>
    <template v-if="demand">
      <div class="ts-desc">
        <div class="ts-desc__item"><div class="ts-desc__label">需求名称</div><div class="ts-desc__value"><b>{{ demand.demandName }}</b></div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">提出方</div><div class="ts-desc__value">{{ demand.proposerName || '—' }}<span v-if="demand.contactPhone" class="text-gray-400">（已脱敏）</span></div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">行业</div><div class="ts-desc__value">{{ demand.industryName || '—' }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">需求类型</div><div class="ts-desc__value">{{ dictLabel(ts_demand_type, demand.demandType) }}</div></div>
      </div>
      <div class="ts-section-title">认领说明</div>
      <el-input v-model="reason" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="说明本部门的跟进计划与优势…" />
      <div class="ts-tip-bar mt-3">认领后需求归属部门将收到站内通知并可见您的部门信息；跟进成果（方案 / 商机）将沉淀在该需求下。</div>
    </template>
    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submit">确认认领</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="DemandClaimDialog">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { claimDemand } from '@sx2a/api/trustspace/demand';
import type { TsDemandVo } from '@sx2a/api/trustspace/demand/types';

const props = defineProps<{ modelValue: boolean; demand?: TsDemandVo }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'claimed', id: number | string): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_demand_type } = toRefs<any>(sx2aUseDict('ts_demand_type'));
const dictLabel = (dict: any[], v?: string) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';

const reason = ref('');
const saving = ref(false);
watch(() => props.modelValue, (v) => { if (v) reason.value = ''; });

const submit = async () => {
  if (!props.demand) return;
  saving.value = true;
  try {
    await claimDemand({ demandId: props.demand.demandId, reason: reason.value.trim() || undefined });
    ElMessage.success('已认领，进入跟进');
    emit('claimed', props.demand.demandId);
    emit('update:modelValue', false);
  } finally {
    saving.value = false;
  }
};
</script>
