<!--
  标题：      spaceAdmin/shelf/components/ApplyDetailDialog.vue
  功能：      上下架审批弹窗（居中 el-dialog）：步骤条（提交申请 → 空间运营审核 → 公示 → 生效）+ 申请信息描述表 + 一期对象快照 + 流转记录 + 审批意见；
              审批人可通过 / 驳回（驳回意见必填），本人可撤回。
  说明：      数据来源 GET /trustspace/shelf/apply/{id}（含 logs / objSnapshot / canAudit / canWithdraw）。
              【阶段 2 UI 样板弹窗】按墨刀 _materials/ui/modao/space/011_P06-I01-弹窗-上架审批.png：
              标题「上架审批 · 申请编号」、ts-steps、ts-desc（灰标签格两列）、ts-section-title「*审批意见」、底部右对齐「驳回（红）/ 审核通过（蓝）」。
              P07 上架管理仍使用 ApplyDetailDrawer.vue（抽屉），本组件仅 P06 使用。
  当前版本：   1.0
  创建信息：   架构师 2026-12-13（阶段 2 UI 改版）
  修改记录：   - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
-->
<template>
  <el-dialog
    :model-value="modelValue"
    class="ts-dialog ts-dialog--lg shelf-audit-dialog"
    align-center
    destroy-on-close
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header>
      <span class="el-dialog__title">{{ titleText }}</span>
    </template>

    <div v-loading="loading" class="shelf-audit-dialog__body">
      <template v-if="d">
        <el-steps :active="stepActive" :process-status="d.auditStatus === 'REJECTED' ? 'error' : 'process'" finish-status="success" align-center class="ts-steps">
          <el-step title="提交申请" :description="fmtTime(d.applyTime)" />
          <el-step title="空间运营审核" :description="d.auditUserName ? `${d.auditUserName} ${fmtTime(d.auditTime)}` : '待审核'" />
          <el-step :title="d.applyType === 'OFF' ? '执行下架' : '公示（3 天）'" />
          <el-step :title="d.applyType === 'OFF' ? '下架生效' : '上架生效'" />
        </el-steps>

        <div class="ts-desc">
          <div class="ts-desc__item">
            <div class="ts-desc__label">申请对象</div>
            <div class="ts-desc__value">
              <span class="ts-tag mr-1">{{ dictLabel(ts_shelf_obj_type, d.objType) }}</span><b>{{ d.objName }}</b>
              <span class="text-gray-400 ml-1">{{ d.objCode }}<template v-if="d.productVersion"> · {{ d.productVersion }}</template></span>
            </div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">申请方</div>
            <div class="ts-desc__value">{{ d.subjectName || '—' }}</div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">申请类型</div>
            <div class="ts-desc__value"><span class="ts-tag" :class="d.applyType === 'OFF' ? 'ts-tag--danger' : 'ts-tag--success'">{{ dictLabel(ts_apply_type, d.applyType) }}</span></div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">当前状态</div>
            <div class="ts-desc__value"><span :class="pillClass(d.auditStatus)">{{ auditLabel(d.auditStatus) }}</span></div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">对象分类</div>
            <div class="ts-desc__value">{{ d.objCategory || '—' }}</div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">来源部门</div>
            <div class="ts-desc__value">{{ d.sourceDept || '—' }}</div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">申请人</div>
            <div class="ts-desc__value">{{ d.applicantName || '—' }} <span class="text-gray-400">{{ d.applicantPhone || '' }}</span></div>
          </div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">申请时间</div>
            <div class="ts-desc__value">{{ fmtTime(d.applyTime) }}</div>
          </div>
          <div class="ts-desc__item ts-desc__item--full">
            <div class="ts-desc__label">{{ d.applyType === 'OFF' ? '下架说明' : '上架说明' }}</div>
            <div class="ts-desc__value">{{ d.shelfDesc || '—' }}</div>
          </div>
          <template v-if="d.applyType === 'OFF'">
            <div class="ts-desc__item">
              <div class="ts-desc__label">下架原因</div>
              <div class="ts-desc__value">{{ dictLabel(ts_off_reason, d.reasonCode) }}</div>
            </div>
            <div class="ts-desc__item">
              <div class="ts-desc__label">计划下架时间</div>
              <div class="ts-desc__value">{{ d.planOffTime ? fmtTime(d.planOffTime) : '审批通过后立即下架' }}</div>
            </div>
          </template>
          <div class="ts-desc__item ts-desc__item--full">
            <div class="ts-desc__label">证明材料</div>
            <div class="ts-desc__value">
              <template v-if="d.attachments?.length">
                <div class="proof-list">
                  <el-link v-for="a in d.attachments" :key="a.attachmentId" type="primary" :href="a.url" target="_blank" :underline="false" class="proof-item" icon="Document">
                    {{ a.fileName }}<span v-if="a.fileSize" class="text-xs text-gray-400 ml-1">({{ fmtSize(a.fileSize) }})</span>
                  </el-link>
                </div>
              </template>
              <span v-else class="text-gray-400">未提供</span>
            </div>
          </div>
          <div v-if="d.auditRemark" class="ts-desc__item ts-desc__item--full">
            <div class="ts-desc__label">审批意见</div>
            <div class="ts-desc__value">{{ d.auditRemark }}</div>
          </div>
        </div>

        <div class="ts-section-title">一期对象快照</div>
        <div v-if="snap" class="ts-desc">
          <template v-if="d.objType === 'PRODUCT'">
            <div class="ts-desc__item"><div class="ts-desc__label">产品名称</div><div class="ts-desc__value">{{ snap.productName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">产品类型</div><div class="ts-desc__value">{{ snap.productType || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">交付方式</div><div class="ts-desc__value">{{ snap.deliveryMode || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">定价方式</div><div class="ts-desc__value">{{ fmtPrice(snap.priceType, snap.price, snap.priceUnit) }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">交易量 / 额</div><div class="ts-desc__value">{{ snap.tradeCount || 0 }} 笔 / {{ fmtAmount(snap.tradeAmount) }} 元</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">一期更新</div><div class="ts-desc__value">{{ fmtTime(snap.updateTime) }}</div></div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">数据范围</div><div class="ts-desc__value">{{ snap.dataScope || '—' }}</div></div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">产品简介</div><div class="ts-desc__value">{{ ellipsis(snap.specDesc, 200) || '—' }}</div></div>
          </template>
          <template v-else>
            <div class="ts-desc__item"><div class="ts-desc__label">资源名称</div><div class="ts-desc__value">{{ snap.resourceName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">资源类型</div><div class="ts-desc__value">{{ snap.resourceType || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">分类</div><div class="ts-desc__value">{{ [snap.categoryL1, snap.categoryL2].filter(Boolean).join(' / ') || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">安全等级</div><div class="ts-desc__value">{{ snap.securityLevel || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">更新频率</div><div class="ts-desc__value">{{ snap.updateFreq || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">数据规模</div><div class="ts-desc__value">{{ snap.dataScaleDesc || snap.dataScale || '—' }}</div></div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">业务含义</div><div class="ts-desc__value">{{ ellipsis(snap.businessDesc, 200) || '—' }}</div></div>
          </template>
        </div>
        <div v-else class="ts-empty" style="padding: 12px 0">一期对象不存在或已下架，无法获取快照</div>

        <div class="ts-section-title">流转记录</div>
        <el-timeline v-if="d.logs?.length" class="ts-timeline">
          <el-timeline-item v-for="l in d.logs" :key="l.logId" :timestamp="fmtTime(l.operateTime)" placement="top">
            <b>{{ l.nodeName }}</b> · {{ l.operatorName || '—' }}
            <span class="text-gray-400">{{ l.fromStatus ? dictLabel(ts_audit_status, l.fromStatus) : '' }}{{ l.fromStatus ? ' → ' : '' }}{{ l.toStatus ? dictLabel(ts_audit_status, l.toStatus) : '' }}</span>
            <div v-if="l.opinion" class="text-gray-500">{{ l.opinion }}</div>
          </el-timeline-item>
        </el-timeline>
        <div v-else class="ts-empty" style="padding: 12px 0">暂无流转记录</div>

        <template v-if="d.canAudit">
          <div class="ts-section-title is-required">审批意见</div>
          <el-input v-model="audit.remark" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="驳回时必填；通过时可选填" />
        </template>
      </template>
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">关闭</el-button>
      <template v-if="d?.canAudit">
        <el-button v-hasPermi="['ts:shelfAudit:reject']" type="danger" :loading="audit.saving" @click="doReject" plain>驳回</el-button>
        <el-button v-hasPermi="['ts:shelfAudit:approve']" type="primary" :loading="audit.saving" @click="doApprove">审核通过</el-button>
      </template>
      <el-button v-else-if="d?.canWithdraw" type="warning" :loading="audit.saving" @click="doWithdraw">撤回申请</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="ShelfApplyDetailDialog">
import { approveShelfApply, getShelfApply, rejectShelfApply, withdrawShelfApply } from '@/api/trustspace/shelf';
import type { TsShelfApplyDetailVo } from '@/api/trustspace/shelf/types';
import { pillClass } from '@/enums/trustspace';
import { ellipsis, fmtAmount, fmtPrice, fmtTime } from '@/utils/trustspace/format';
import { ElMessage, ElMessageBox } from 'element-plus';

const props = defineProps<{ modelValue: boolean; applyId?: number | string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'changed'): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_shelf_obj_type, ts_apply_type, ts_audit_status, ts_off_reason } = toRefs<any>(proxy?.useDict('ts_shelf_obj_type', 'ts_apply_type', 'ts_audit_status', 'ts_off_reason'));
const dictLabel = (dict: DictDataOption[] | undefined, v?: string | null) => dict?.find((o) => o.value === v)?.label ?? v ?? '—';
const auditLabel = (s?: string) => (s === 'WITHDRAWN' ? '已撤回' : dictLabel(ts_audit_status.value, s));

const loading = ref(false);
const d = ref<TsShelfApplyDetailVo | null>(null);
const snap = computed(() => (d.value?.objSnapshot as Record<string, any> | null) ?? null);
const audit = reactive({ remark: '', saving: false });
const titleText = computed(() => {
  if (!d.value) return '审批详情';
  const kind = d.value.applyType === 'OFF' ? '下架审批' : '上架审批';
  return `${kind} · ${d.value.applyNo}`;
});
const stepActive = computed(() => {
  const s = d.value?.auditStatus;
  if (s === 'APPROVED') return 4;
  return 1;
});

const load = async () => {
  if (!props.applyId) return;
  loading.value = true;
  try {
    d.value = (await getShelfApply(props.applyId)).data;
    audit.remark = '';
  } finally {
    loading.value = false;
  }
};
watch(() => [props.modelValue, props.applyId], ([v]) => { if (v) load(); }, { immediate: true });

const finish = (msg: string) => {
  ElMessage.success(msg);
  emit('changed');
  emit('update:modelValue', false);
};
const doApprove = async () => {
  if (!d.value) return;
  audit.saving = true;
  try {
    await approveShelfApply({ applyId: d.value.applyId, remark: audit.remark || undefined });
    finish('审批通过');
  } finally {
    audit.saving = false;
  }
};
const doReject = async () => {
  if (!d.value) return;
  if (!audit.remark.trim()) {
    ElMessage.warning('驳回时审批意见必填');
    return;
  }
  audit.saving = true;
  try {
    await rejectShelfApply({ applyId: d.value.applyId, remark: audit.remark.trim() });
    finish('已驳回');
  } finally {
    audit.saving = false;
  }
};
const doWithdraw = async () => {
  if (!d.value) return;
  try {
    await ElMessageBox.confirm(`确定撤回申请「${d.value.applyNo}」？`, '提示', { type: 'warning' });
  } catch {
    return;
  }
  audit.saving = true;
  try {
    await withdrawShelfApply(d.value.applyId);
    finish('已撤回');
  } finally {
    audit.saving = false;
  }
};

const fmtSize = (n?: number) => (!n ? '' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
</script>

<style lang="scss" scoped>
.shelf-audit-dialog__body {
  min-height: 120px;
}
.proof-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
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
