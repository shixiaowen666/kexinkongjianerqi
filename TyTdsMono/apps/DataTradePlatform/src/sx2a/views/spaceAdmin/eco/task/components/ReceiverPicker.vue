<!--
  标题：      spaceAdmin/eco/task/components/ReceiverPicker.vue
  功能：      任务受理人选择器（伙伴 / 内部人员）
  说明：      伙伴仅列出合作状态 ACTIVE 的（PAUSED / TERMINATED 不可选，后端二次校验）；
              内部人员经 /trustspace/common/user/options 远程搜索。v-model 为 TsTaskReceiverBo[]。
  当前版本：   2.0
  创建信息：   AI研发(W3) 2026-12-12
-->
<template>
  <div class="receiver-picker">
    <div class="receiver-picker__row">
      <el-radio-group v-model="kind" size="small">
        <el-radio-button value="PARTNER">生态伙伴</el-radio-button>
        <el-radio-button value="STAFF">内部人员</el-radio-button>
      </el-radio-group>
      <el-select
        v-if="kind === 'PARTNER'"
        v-model="pickPartner"
        filterable
        remote
        reserve-keyword
        clearable
        placeholder="搜索合作中的伙伴（名称 / 编号）"
        :remote-method="searchPartners"
        :loading="partnerLoading"
        style="flex: 1"
        @change="addPartner"
      >
        <el-option v-for="p in partnerOptions" :key="p.partnerId" :label="`${p.partnerName}（${p.partnerNo}）`" :value="p.partnerId" />
      </el-select>
      <el-select
        v-else
        v-model="pickUser"
        filterable
        remote
        reserve-keyword
        clearable
        placeholder="搜索内部人员（姓名 / 账号）"
        :remote-method="searchUsers"
        :loading="userLoading"
        style="flex: 1"
        @change="addUser"
      >
        <el-option v-for="u in userOptions" :key="u.userId" :label="`${u.nickName}（${u.userName}）${u.deptName ? ' · ' + u.deptName : ''}`" :value="u.userId" />
      </el-select>
    </div>
    <div class="receiver-picker__tags">
      <el-tag v-for="(r, i) in chosen" :key="`${r.receiverType}-${r.partnerId || r.receiverId}`" closable :type="r.receiverType === 'PARTNER' ? 'success' : 'info'" @close="remove(i)">
        {{ r.receiverType === 'PARTNER' ? '伙伴' : '内部' }} · {{ r.label }}
      </el-tag>
      <span v-if="!chosen.length" class="muted">尚未选择受理人</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { listPartner } from '@sx2a/api/trustspace/partner';
import type { TsPartnerVo } from '@sx2a/api/trustspace/partner/types';
import { searchUserOptions } from '@sx2a/api/trustspace/common';
import type { TsUserOptionVo } from '@sx2a/api/trustspace/types';
import type { TsTaskReceiverBo } from '@sx2a/api/trustspace/task/types';

type Chosen = TsTaskReceiverBo & { label: string };

const props = defineProps<{ modelValue: TsTaskReceiverBo[]; single?: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: TsTaskReceiverBo[]): void }>();

const kind = ref<'PARTNER' | 'STAFF'>('PARTNER');
const chosen = ref<Chosen[]>([]);
watch(
  () => props.modelValue,
  (v) => {
    if (!v || !v.length) chosen.value = [];
  }
);
const sync = () => emit('update:modelValue', chosen.value.map(({ label: _l, ...rest }) => rest));
const push = (c: Chosen) => {
  if (chosen.value.some((x) => x.receiverType === c.receiverType && (x.partnerId || x.receiverId) === (c.partnerId || c.receiverId))) return;
  chosen.value = props.single ? [c] : [...chosen.value, c];
  sync();
};
const remove = (i: number) => {
  chosen.value.splice(i, 1);
  sync();
};

const partnerOptions = ref<TsPartnerVo[]>([]);
const partnerLoading = ref(false);
const pickPartner = ref<number | string | undefined>();
const searchPartners = async (kw: string) => {
  partnerLoading.value = true;
  try {
    const res: any = await listPartner({ pageNum: 1, pageSize: 20, keyword: kw, coopStatusList: ['ACTIVE'] });
    partnerOptions.value = res?.rows || res?.data || [];
  } finally {
    partnerLoading.value = false;
  }
};
const addPartner = (id?: number | string) => {
  const p = partnerOptions.value.find((x) => x.partnerId === id);
  if (p) push({ receiverType: 'PARTNER', partnerId: Number(p.partnerId), label: p.partnerName });
  pickPartner.value = undefined;
};

const userOptions = ref<TsUserOptionVo[]>([]);
const userLoading = ref(false);
const pickUser = ref<number | string | undefined>();
const searchUsers = async (kw: string) => {
  userLoading.value = true;
  try {
    userOptions.value = (await searchUserOptions({ keyword: kw, limit: 30 })).data || [];
  } finally {
    userLoading.value = false;
  }
};
const addUser = (id?: number | string) => {
  const u = userOptions.value.find((x) => x.userId === id);
  if (u) push({ receiverType: 'STAFF', receiverId: Number(u.userId), label: u.nickName });
  pickUser.value = undefined;
};

onMounted(() => searchPartners(''));
</script>

<style scoped lang="scss">
.receiver-picker { width: 100%;
  &__row { display: flex; gap: 8px; align-items: center; }
  &__tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; min-height: 24px; }
}
.muted { color: var(--el-text-color-secondary); font-size: 12px; }
</style>
