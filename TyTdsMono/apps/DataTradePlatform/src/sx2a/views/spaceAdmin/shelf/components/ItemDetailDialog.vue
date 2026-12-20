<!--
  标题：      spaceAdmin/shelf/components/ItemDetailDialog.vue
  功能：      在架对象详情弹窗（居中 el-dialog）：在架信息 ts-desc 两列 → 一期对象快照 → 最近申请与流转 → 规则说明条；在架且有权限可「发起下架」（弹 ShelfOffDialog）。
  说明：      数据来源 GET /trustspace/shelf/item/{id}；下架 PUT /trustspace/shelf/item/{id}/off（生成 OFF 申请，审批通过后生效）；成功 emit('changed')。接口 / 权限不变。
              【阶段 2 UI】按墨刀 _materials/ui/modao/space/013_P07-I01-弹窗-在架详情.png：ts-dialog--lg，标题「在架详情 · 对象名」，
              ts-desc（名称 / 归属空间 / 提供方 / 上架时间 / 在架状态 / 登记凭证 / 交易数据）+ 浅蓝说明条，底部「关闭 ｜ 发起下架(红) ｜ 进入一期产品详情(蓝)」。
              根节点 class="shelf-item-dialog"（替代原 ItemDetailDrawer 的 .el-drawer.open，e2e_w1_shelf.py 第 3 / 9 步同步改）。
  当前版本：   3.0
  创建信息：   AI研发（W1） 2026-12-12
  修改记录：
    - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
    - 2026-12-13：阶段 2 UI 改版 R6：抽屉 → 居中弹窗（ItemDetailDrawer.vue → ItemDetailDialog.vue），下架原因改 ShelfOffDialog
-->
<template>
  <el-dialog
    :model-value="modelValue"
    class="form-label-full ts-dialog ts-dialog--lg shelf-item-dialog"
    align-center
    destroy-on-close
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header>
      <span class="el-dialog__title">在架详情 · {{ d?.objName || '' }}</span>
    </template>

    <div v-loading="loading" class="shelf-item-dialog__body">
      <template v-if="d">
        <div class="ts-desc">
          <div class="ts-desc__item">
            <div class="ts-desc__label">名称</div>
            <div class="ts-desc__value"><span class="ts-tag mr-1" :class="d.objType === 'PRODUCT' ? '' : 'ts-tag--grey'">{{ dictLabel(ts_shelf_obj_type, d.objType) }}</span><b>{{ d.objName }}</b><span class="text-gray-400 ml-1">{{ d.objCode }}</span></div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">归属空间</div>
            <div class="ts-desc__value"><span v-if="space" class="dotc mr-1" :style="{ background: space.themeColor }" />{{ space?.spaceName || '—' }}</div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">提供方</div>
            <div class="ts-desc__value">{{ d.subjectName || '—' }}<span v-if="d.productVersion" class="text-gray-400 ml-1">· {{ d.productVersion }}</span></div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">上架时间</div>
            <div class="ts-desc__value">{{ fmtTime(d.shelfTime) }}<span v-if="d.shelfUserName" class="text-gray-400 ml-1">· {{ d.shelfUserName }}</span></div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">在架状态</div>
            <div class="ts-desc__value"><span :class="pillClass(d.shelfStatus)">{{ dictLabel(ts_shelf_status, d.shelfStatus) }}</span><span v-if="d.offTime" class="text-gray-400 ml-2">下架于 {{ fmtTime(d.offTime) }}</span></div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">登记凭证</div>
            <div class="ts-desc__value">
              <template v-if="snap.productCode || snap.resourceCode">{{ snap.productCode || snap.resourceCode }}<span class="text-gray-400 ml-1">（基础支撑平台已登记，凭证信息只读引用）</span></template>
              <span v-else class="text-gray-400">—</span>
            </div>
          </div>
          <div class="ts-desc__item ts-desc__item--full">
            <div class="ts-desc__label">交易数据</div>
            <div class="ts-desc__value">
              <template v-if="d.objType === 'PRODUCT'">累计成交 {{ snap.tradeCount || 0 }} 单 · 累计金额 {{ fmtAmount(snap.tradeAmount) }} 元<span class="text-gray-400 ml-1">（来源一期 trader_order）</span></template>
              <template v-else>{{ snap.dataScaleDesc || snap.dataScale || '—' }}<span v-if="snap.updateFreq" class="text-gray-400 ml-1">· {{ snap.updateFreq }}</span></template>
            </div>
          </div>
          <div class="ts-desc__item ts-desc__item--full">
            <div class="ts-desc__label">上架说明</div>
            <div class="ts-desc__value">{{ d.shelfDesc || '—' }}</div>
          </div>
        </div>

        <div class="ts-tip-bar mt-3">交易属性（订单 / 合同 / 账单 / 评价）沿用一期《数据{{ d.objType === 'PRODUCT' ? '产品' : '资源' }}管理》详情页；本页仅新增空间归属与空间内运营数据展示，点击「门户查看」可跳转 C 端门户对应空间。</div>

        <div class="ts-section-title">一期对象快照</div>
        <div v-if="d.objSnapshot" class="ts-desc">
          <template v-if="d.objType === 'PRODUCT'">
            <div class="ts-desc__item"><div class="ts-desc__label">产品名称</div><div class="ts-desc__value">{{ snap.productName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">所属行业</div><div class="ts-desc__value">{{ industryOf(snap.industryCode)?.name || snap.industryCode || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">交付方式</div><div class="ts-desc__value">{{ dictLabel(ts_delivery_mode, snap.deliveryMode) }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">价格</div><div class="ts-desc__value">{{ fmtPrice(snap.priceType, snap.price, snap.priceUnit) }}</div></div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">数据范围</div><div class="ts-desc__value">{{ snap.dataScope || '—' }}</div></div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">规格说明</div><div class="ts-desc__value">{{ snap.specDesc || '—' }}</div></div>
          </template>
          <template v-else>
            <div class="ts-desc__item"><div class="ts-desc__label">资源名称</div><div class="ts-desc__value">{{ snap.resourceName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">资源类型</div><div class="ts-desc__value">{{ snap.resourceType || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">分类</div><div class="ts-desc__value">{{ [snap.categoryL1, snap.categoryL2].filter(Boolean).join(' / ') || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">来源部门</div><div class="ts-desc__value">{{ snap.sourceDept || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">安全等级</div><div class="ts-desc__value">{{ snap.securityLevel || '—' }}</div></div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">业务含义</div><div class="ts-desc__value">{{ snap.businessDesc || '—' }}</div></div>
          </template>
        </div>
        <div v-else class="ts-empty" style="padding: 12px 0">一期对象不存在或已下架，无法获取快照</div>

        <div class="ts-section-title">最近申请与流转</div>
        <template v-if="d.lastApply">
          <div class="ts-desc">
            <div class="ts-desc__item"><div class="ts-desc__label">申请编号</div><div class="ts-desc__value">{{ d.lastApply.applyNo }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">申请类型</div><div class="ts-desc__value"><span class="ts-tag" :class="d.lastApply.applyType === 'OFF' ? 'ts-tag--danger' : 'ts-tag--success'">{{ dictLabel(ts_apply_type, d.lastApply.applyType) }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">申请人</div><div class="ts-desc__value">{{ d.lastApply.applicantName || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">审批状态</div><div class="ts-desc__value"><span :class="pillClass(d.lastApply.auditStatus)">{{ dictLabel(ts_audit_status, d.lastApply.auditStatus) }}</span></div></div>
            <div v-if="d.lastApply.auditRemark" class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">审批意见</div><div class="ts-desc__value">{{ d.lastApply.auditRemark }}</div></div>
          </div>
          <el-timeline v-if="d.logs?.length" class="ts-timeline mt-3">
            <el-timeline-item v-for="l in d.logs" :key="l.logId" :timestamp="fmtTime(l.operateTime)" placement="top">
              <b>{{ l.nodeName }}</b> · {{ l.operatorName || '系统' }}
              <span class="text-gray-400 ml-1">{{ l.fromStatus ? dictLabel(ts_shelf_status, l.fromStatus) : '' }}{{ l.fromStatus ? ' → ' : '' }}{{ l.toStatus ? dictLabel(ts_shelf_status, l.toStatus) : '' }}</span>
              <div v-if="l.opinion" class="text-gray-500">{{ l.opinion }}</div>
            </el-timeline-item>
          </el-timeline>
        </template>
        <div v-else class="ts-empty" style="padding: 12px 0">暂无申请记录</div>
      </template>
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">关闭</el-button>
      <el-button v-if="d?.canOff" v-hasPermi="['ts:shelf:offline']" type="danger" :loading="saving" @click="off.visible = true" plain>发起下架</el-button>
      <el-button v-if="d && portalHref" type="primary" @click="openPortal">门户查看</el-button>
    </template>

    <shelf-off-dialog v-if="d" v-model="off.visible" :items="[d]" :saving="saving" @submit="doOff" />
  </el-dialog>
</template>

<script setup lang="ts" name="ShelfItemDetailDialog">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { getShelfItem, offShelfItem } from '@sx2a/api/trustspace/shelf';
import type { TsShelfItemDetailVo } from '@sx2a/api/trustspace/shelf/types';
import { industryOf, pillClass } from '@sx2a/enums/trustspace';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';
import { fmtAmount, fmtPrice, fmtTime } from '@sx2a/utils/trustspace/format';
import { ElMessage } from 'element-plus';
import ShelfOffDialog from './ShelfOffDialog.vue';

const props = defineProps<{ modelValue: boolean; itemId?: number | string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'changed'): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_shelf_obj_type, ts_shelf_status, ts_apply_type, ts_audit_status, ts_delivery_mode } =
  toRefs<any>(sx2aUseDict('ts_shelf_obj_type', 'ts_shelf_status', 'ts_apply_type', 'ts_audit_status', 'ts_delivery_mode'));
const dictLabel = (dict: DictDataOption[] | undefined, v?: string | null) => dict?.find((o) => o.value === v)?.label ?? v ?? '—';
const spaceStore = useSpaceStore();
const space = computed(() => spaceStore.currentSpace);

const loading = ref(false);
const saving = ref(false);
const d = ref<TsShelfItemDetailVo | null>(null);
const snap = computed<Record<string, any>>(() => d.value?.objSnapshot || {});
/** 门户详情路径：/space/{slug}/trade/{product|resource}/{objId}（slug = 空间 portalUrl 第二段） */
const portalHref = computed(() => {
  const url = space.value?.portalUrl || '';
  const slug = url.split('/')[2];
  if (!slug || !d.value || d.value.shelfStatus !== 'ON') return '';
  return `/space/${slug}/trade/${d.value.objType === 'PRODUCT' ? 'product' : 'resource'}/${d.value.objId}`;
});
const openPortal = () => { if (portalHref.value) window.open(portalHref.value, '_blank'); };

const load = async () => {
  if (!props.itemId) return;
  loading.value = true;
  try {
    d.value = (await getShelfItem(props.itemId)).data;
  } finally {
    loading.value = false;
  }
};
watch(() => [props.modelValue, props.itemId], ([v]) => { if (v) load(); }, { immediate: true });

const off = reactive({ visible: false });
const doOff = async (reason: string) => {
  if (!d.value) return;
  saving.value = true;
  try {
    await offShelfItem(d.value.itemId, reason || undefined);
    ElMessage.success('下架申请已提交，待审批通过后生效');
    off.visible = false;
    emit('changed');
    emit('update:modelValue', false);
  } finally {
    saving.value = false;
  }
};
</script>

<style lang="scss" scoped>
.shelf-item-dialog__body {
  min-height: 120px;
}
.ts-timeline {
  padding-left: 4px;
  :deep(.el-timeline-item) {
    padding-bottom: 12px;
  }
  :deep(.el-timeline-item__timestamp) {
    font-size: 12px;
  }
}
</style>
