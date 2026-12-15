<!--
  标题：      EvidenceRecordDetailDialog.vue
  功能：      存证记录详情弹窗
  说明：      展示链上数据、原始存证数据并提供哈希校验入口
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-19
  修改记录：
  修改人：        anran
  修改时间：      2026-08-19
  修改内容：      从存证生命周期详情页抽取存证详情弹窗并补充维护备注
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      入参由存证记录对象调整为存证日志主键 evLogId，详情及校验接口同步改用 evLogId
  -->
<template>
  <el-dialog v-model="dialogVisible" v-loading="detailLoading" title="存证详情" width="560px" class="evidence-record-dialog" append-to-body>
    <section class="dialog-section">
      <h3>区块链数据</h3>
      <div class="chain-data-grid">
        <span>上链时间</span>
        <strong>{{ selectedEvidence?.chainTime || '无' }}</strong>
        <span>存证Hash</span>
        <strong>{{ selectedEvidence?.chainHash || '无' }}</strong>
      </div>
    </section>
    <section class="dialog-section">
      <h3>存证原始数据</h3>
      <div class="raw-data-panel">
        <el-button class="copy-button" text :icon="DocumentCopy" title="复制原始数据" @click="copyRawData" />
        <pre>{{ formattedChainJson }}</pre>
      </div>
    </section>
    <div v-if="hashVerifyResult !== undefined" :class="['hash-verify-result', hashVerifyResult ? 'is-passed' : 'is-failed']">
      <el-icon class="hash-verify-icon">
        <CircleCheckFilled v-if="hashVerifyResult" />
        <CircleCloseFilled v-else />
      </el-icon>
      <div>
        <div class="hash-verify-title">{{ hashVerifyResult ? '校验通过' : '校验不通过' }}</div>
        <div class="hash-verify-message">
          {{
            hashVerifyResult
              ? '本地哈希与链上存证哈希完全匹配，证据未被篡改，具备司法存证效力'
              : '当前文件哈希值与区块链存证哈希不匹配，内容存在篡改风险，该文件不再作为有效司法存证'
          }}
        </div>
      </div>
    </div>
    <template #footer>
      <div class="dialog-footer-actions">
        <el-button @click="dialogVisible = false" type="primary" plain>关闭</el-button>
        <el-button type="primary" :loading="hashVerifying" @click="verifyHash" style="width: auto; max-width: none; padding: 0 8px"
          >哈希对比校验</el-button
        >
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="EvidenceRecordDetailDialog">
import { computed, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { CircleCheckFilled, CircleCloseFilled, DocumentCopy } from '@element-plus/icons-vue';
import { getEvDepositBizLogDetail } from '@/api/evidence/logmanagement';
import type { EvDepositBizLogVo } from '@/api/evidence/logmanagement';
import { verifyEvDepositBizLogHash } from '@/api/evidence/search';

// 接收父页面传入的弹窗状态和当前选中的存证日志主键。
const props = defineProps<{ modelValue: boolean; evLogId?: string | number }>();
// 将关闭动作同步回父页面，保持 v-model 状态一致。
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();
// 将只读的 modelValue 转换为 el-dialog 可双向绑定的状态。
const dialogVisible = computed({ get: () => props.modelValue, set: (value: boolean) => emit('update:modelValue', value) });
// 管理详情请求、哈希校验请求和对应结果状态。
const detailLoading = ref(false);
const hashVerifying = ref(false);
const hashVerifyResult = ref<boolean>();
const selectedEvidence = ref<EvDepositBizLogVo>();

// 格式化链上原始 JSON，非 JSON 内容按原文本展示。
const formattedChainJson = computed(() => {
  const chainJson = selectedEvidence.value?.chainJson;
  if (!chainJson) return '无';
  try {
    return JSON.stringify(JSON.parse(chainJson), null, 2);
  } catch {
    return chainJson;
  }
});

// 弹窗打开时按当前记录主键加载详情，切换记录时清理校验结果。
watch(
  () => [props.modelValue, props.evLogId] as const,
  async ([visible, evLogId]) => {
    if (!visible) return;
    selectedEvidence.value = undefined;
    hashVerifyResult.value = undefined;
    if (!evLogId) {
      ElMessage.error('存证日志主键不能为空');
      return;
    }
    detailLoading.value = true;
    try {
      const res = await getEvDepositBizLogDetail({ evLogId });
      selectedEvidence.value = res.data;
    } catch (error) {
      console.error('存证详情加载失败：', error);
      ElMessage.error('存证详情加载失败');
    } finally {
      detailLoading.value = false;
    }
  },
  { immediate: true }
);

// 调用后端校验当前存证的本地哈希与链上哈希。
const verifyHash = async () => {
  const evLogId = props.evLogId;
  if (!evLogId) {
    ElMessage.error('存证日志主键不能为空');
    return;
  }
  hashVerifying.value = true;
  hashVerifyResult.value = undefined;
  try {
    const res = await verifyEvDepositBizLogHash(evLogId);
    hashVerifyResult.value = res.data === true;
  } catch (error) {
    console.error('哈希对比校验失败：', error);
    ElMessage.error('哈希对比校验失败');
  } finally {
    hashVerifying.value = false;
  }
};

// 将格式化后的原始存证数据复制到剪贴板。
const copyRawData = async () => {
  try {
    await navigator.clipboard.writeText(formattedChainJson.value === '无' ? '' : formattedChainJson.value);
    ElMessage.success('原始数据已复制');
  } catch {
    ElMessage.error('复制失败，请手动复制');
  }
};
</script>

<style lang="scss" scoped>
:global(.evidence-record-dialog .dialog-footer-actions) {
  display: flex;
  justify-content: center;
  gap: 12px;
}
:global(.evidence-record-dialog .dialog-footer-actions .el-button + .el-button) {
  margin-left: 0;
}

.dialog-section + .dialog-section {
  margin-top: 24px;
}
.dialog-section h3 {
  margin: 0 0 16px;
  color: #303133;
  font-size: 15px;
}
.chain-data-grid {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  gap: 14px 18px;
  align-items: start;
  color: #909399;
  font-size: 14px;
}
.chain-data-grid strong {
  overflow-wrap: anywhere;
  color: #303133;
  font-weight: 400;
}
.raw-data-panel {
  position: relative;
  max-height: 350px;
  overflow: auto;
  padding: 18px;
  background: #f5f7fa;
  border-radius: 4px;
}
.raw-data-panel pre {
  margin: 0;
  color: #303133;
  font-family: monospace;
  font-size: 12px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-all;
}
.hash-verify-result {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 12px;
  padding: 12px;
  border-radius: 2px;
}
.hash-verify-result.is-passed {
  color: #55a532;
  background: #f0f9eb;
}
.hash-verify-result.is-failed {
  color: #f04a63;
  background: #fef0f2;
}
.hash-verify-icon {
  flex: none;
  font-size: 22px;
}
.hash-verify-title {
  margin-bottom: 3px;
  font-size: 14px;
  line-height: 18px;
}
.hash-verify-message {
  font-size: 12px;
  line-height: 18px;
}
.copy-button {
  position: absolute;
  top: 6px;
  right: 6px;
}
</style>
