<!--
  标题：      spaceAdmin/shelf/components/ShelfOffDialog.vue
  功能：      发起下架申请弹窗（单条 / 批量共用）：ts-desc 展示下架对象 / 归属空间 / 当前状态 + 原因说明 textarea（≤300 字）+ 规则说明条；
              本组件只收集原因并 emit('submit', reason)，实际提交（PUT /trustspace/shelf/item/{id}/off，逐条）由调用方完成，接口与校验不变。
  说明：      【阶段 2 UI】按墨刀 _materials/ui/modao/space/014_P07-I02-弹窗-发起下架申请.png：ts-dialog--sm，标题「发起下架申请 · 对象名」，底部「取消 ｜ 提交下架申请」。
              根节点 class="shelf-off-dialog" 供 e2e_w1_shelf.py 第 9 步定位（原 ElMessageBox.prompt → 弹窗）。
              TODO(UI)：稿中「下架原因（下拉）/ 计划下架时间」后端无对应字段，本轮不加；原因说明保持可选（校验不改）。
  当前版本：   1.0
  创建信息：   AI研发（W1） 2026-12-13（阶段 2 UI 改版 R6）
-->
<template>
  <el-dialog
    :model-value="modelValue"
    class="form-label-full ts-dialog ts-dialog--sm shelf-off-dialog"
    align-center
    destroy-on-close
    append-to-body
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header>
      <span class="el-dialog__title">发起下架申请 · {{ titleName }}</span>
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

    <div class="ts-section-title mt-3">原因说明</div>
    <el-input v-model="reason" type="textarea" :rows="4" maxlength="300" show-word-limit placeholder="请补充说明（可选，≤300 字）…" />

    <div class="ts-tip-bar mt-3">下架申请提交后进入「上下架审批」流程，由空间运营管理员审核；审核通过后门户即不再展示，已产生的订单与交付不受影响。</div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submit">提交下架申请</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="ShelfOffDialog">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import type { TsShelfItemVo } from '@sx2a/api/trustspace/shelf/types';
import { pillClass } from '@sx2a/enums/trustspace';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';

const props = defineProps<{ modelValue: boolean; items: Pick<TsShelfItemVo, 'itemId' | 'objName' | 'objCode'>[]; saving?: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'submit', reason: string): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_shelf_status } = toRefs<any>(sx2aUseDict('ts_shelf_status'));
const dictLabel = (dict: DictDataOption[] | undefined, v?: string | null) => dict?.find((o) => o.value === v)?.label ?? v ?? '—';
const spaceStore = useSpaceStore();
const space = computed(() => spaceStore.currentSpace);

const reason = ref('');
const titleName = computed(() => (props.items.length === 1 ? props.items[0].objName : `批量 ${props.items.length} 个对象`));
watch(() => props.modelValue, (v) => { if (v) reason.value = ''; });
const submit = () => emit('submit', reason.value.trim());
</script>
