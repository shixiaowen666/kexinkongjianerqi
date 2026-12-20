<!--
  标题：      spaceAdmin/shelf/components/ShelfOffDialog.vue
  功能：      下架弹窗（资源 / 产品 单条、批量 与 需求 三类入口共用）：ts-desc 展示下架对象 / 归属空间 / 当前状态
              + 下架原因（字典 ts_off_reason 下拉，必选）+ 计划下架时间（可选，仅资源 / 产品申请）+ 补充说明 textarea（≤300 字）+ 规则说明条；
              本组件只收集表单并 emit('submit', payload)，实际提交（PUT /shelf/item/{id}/off 逐条 或 PUT /shelf/demand/{id}/offline）由调用方完成。
  说明：      【阶段 2 UI】按墨刀 _materials/ui/modao/space/014_P07-I02-弹窗-发起下架申请.png：ts-dialog--sm，标题「发起下架申请 · 对象名」，底部「取消 ｜ 提交下架申请」。
              根节点 class="shelf-off-dialog" 供 e2e_w1_shelf.py 第 9 步定位；原因下拉 class="shelf-off-dialog__reason"。
              mode='DEMAND'：标题「下架需求」、无计划下架时间、提示条改为「立即下架 · 原认领人只读」（Q-5 口径），按钮「确认下架」。
  当前版本：   2.0
  创建信息：   AI研发（W1） 2026-12-13（阶段 2 UI 改版 R6）
  修改记录：   2026-12-14 AI研发（架构师） U-03 / E-14：增加原因下拉（字典 ts_off_reason）+ 计划下架时间；需求下架入口并入本弹窗（替代 ElMessageBox.prompt）
-->
<template>
  <el-dialog
    :model-value="modelValue"
    class="ts-dialog ts-dialog--sm shelf-off-dialog"
    align-center
    destroy-on-close
    append-to-body
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header>
      <span class="el-dialog__title">{{ isDemand ? '下架需求' : '发起下架申请' }} · {{ titleName }}</span>
    </template>

    <div class="ts-desc">
      <div class="ts-desc__item" :class="{ 'ts-desc__item--full': items.length > 1 }">
        <div class="ts-desc__label">下架对象</div>
        <div class="ts-desc__value">
          <template v-if="items.length === 1"><b>{{ items[0].objName }}</b><span class="text-gray-400 ml-1">{{ items[0].objCode }}</span></template>
          <template v-else>共 <b>{{ items.length }}</b> 个对象：{{ items.map((i) => i.objName).join('、') }}</template>
        </div>
      </div>
      <div v-if="items.length === 1" class="ts-desc__item">
        <div class="ts-desc__label">归属空间</div>
        <div class="ts-desc__value"><span v-if="space" class="dotc mr-1" :style="{ background: space.themeColor }" />{{ space?.spaceName || '—' }}</div>
      </div>
      <div class="ts-desc__item" :class="{ 'ts-desc__item--full': items.length > 1 }">
        <div class="ts-desc__label">当前状态</div>
        <div class="ts-desc__value"><span :class="pillClass('ON')">{{ dictLabel(ts_shelf_status, 'ON') }}</span></div>
      </div>
    </div>

    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="mt-3 shelf-off-dialog__form">
      <el-form-item label="下架原因" prop="reasonCode">
        <el-select v-model="form.reasonCode" class="shelf-off-dialog__reason" placeholder="请选择下架原因" style="width: 100%">
          <el-option v-for="o in ts_off_reason" :key="o.value" :label="o.label" :value="o.value" />
        </el-select>
      </el-form-item>
      <el-form-item v-if="!isDemand" label="计划下架时间（可选）" prop="planOffTime">
        <el-date-picker
          v-model="form.planOffTime"
          type="datetime"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="不填则审批通过后立即下架"
          :disabled-date="(d: Date) => d.getTime() < Date.now() - 86400000"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="补充说明" prop="reason">
        <el-input v-model="form.reason" type="textarea" :rows="3" maxlength="300" show-word-limit placeholder="请补充说明（可选，≤300 字）…" />
      </el-form-item>
    </el-form>

    <div class="ts-tip-bar">
      <template v-if="isDemand">需求下架立即生效：需求超市不再展示，状态置为「已下架」；原认领人仍可只读查看历史认领记录，已产生的线索 / 商机不受影响。</template>
      <template v-else>下架申请提交后进入「上下架审批」流程，由空间运营管理员审核；审核通过后门户即不再展示{{ form.planOffTime ? `（计划 ${form.planOffTime} 下架）` : '' }}，已产生的订单与交付不受影响。</template>
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submit">{{ isDemand ? '确认下架' : '提交下架申请' }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="ShelfOffDialog">
import type { TsShelfItemVo, TsShelfOffPayload } from '@/api/trustspace/shelf/types';
import { pillClass } from '@/enums/trustspace';
import { useSpaceStore } from '@/store/modules/space';
import type { FormInstance, FormRules } from 'element-plus';

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    items: Pick<TsShelfItemVo, 'itemId' | 'objName' | 'objCode'>[];
    saving?: boolean;
    /** SHELF：资源 / 产品下架申请（默认）；DEMAND：需求下架（立即生效，无计划时间） */
    mode?: 'SHELF' | 'DEMAND';
  }>(),
  { saving: false, mode: 'SHELF' }
);
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'submit', payload: TsShelfOffPayload): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_shelf_status, ts_off_reason } = toRefs<any>(proxy?.useDict('ts_shelf_status', 'ts_off_reason'));
const dictLabel = (dict: DictDataOption[] | undefined, v?: string | null) => dict?.find((o) => o.value === v)?.label ?? v ?? '—';
const spaceStore = useSpaceStore();
const space = computed(() => spaceStore.currentSpace);
const isDemand = computed(() => props.mode === 'DEMAND');

const formRef = ref<FormInstance>();
const form = reactive<{ reasonCode: string; planOffTime: string; reason: string }>({ reasonCode: '', planOffTime: '', reason: '' });
const rules: FormRules = {
  reasonCode: [{ required: true, message: '请选择下架原因', trigger: 'change' }],
  reason: [{ max: 300, message: '补充说明 ≤300 字', trigger: 'blur' }]
};
const titleName = computed(() => (props.items.length === 1 ? props.items[0].objName : `批量 ${props.items.length} 个对象`));
watch(() => props.modelValue, (v) => { if (v) { form.reasonCode = ''; form.planOffTime = ''; form.reason = ''; } });
const submit = async () => {
  const ok = await formRef.value?.validate().catch(() => false);
  if (!ok) return;
  emit('submit', {
    reasonCode: form.reasonCode,
    planOffTime: !isDemand.value && form.planOffTime ? form.planOffTime : undefined,
    reason: form.reason.trim() || undefined
  });
};
</script>

<style lang="scss" scoped>
.shelf-off-dialog__form :deep(.el-form-item) {
  margin-bottom: 12px;
}
.shelf-off-dialog__form :deep(.el-form-item__label) {
  padding-bottom: 4px;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
</style>
