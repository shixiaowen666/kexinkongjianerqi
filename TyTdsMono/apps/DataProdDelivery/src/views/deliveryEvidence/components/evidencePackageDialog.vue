<!--
  标题：         evidencePackageDialog.vue
  功能：         交付存证-存证详情弹窗
  说明：         按蓝湖「存证详情」展示区块链数据与存证原始 JSON；支持哈希比对核验
  当前版本：     2.2
  创建信息：     Created by 郭旭东 on 2026-08-06
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-09-16
  修改内容：      空值兜底兼容接口返回的“-”/“--”
  修改人：        郭旭东
  修改时间：      2026-08-21
  修改内容：      联调详情/哈希核验/下载真实接口
  修改人：        郭旭东
  修改时间：      2026-08-21
  修改内容：      按蓝湖稿重构为存证详情布局（区块链数据 + 原始 JSON）
    -  2026-09-15：空值展示由“-”改为“无”
-->
<template>
  <el-dialog
    v-model="visible"
    title="存证详情"
    width="680px"
    append-to-body
    destroy-on-close
    class="evidence-package-dialog"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    @closed="handleClosed"
  >
    <div v-loading="loading" class="evidence-detail-dialog">
      <div v-if="detailData" class="detail-content">
        <!-- 区块链数据 -->
        <div class="section-block">
          <div class="section-title">区块链数据</div>
          <div class="section-content section-content--meta">
            <div class="detail-item">
              <span class="detail-label">上链时间</span>
              <span class="detail-value">{{ displayEmpty(detailData.chainTime) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">存证hash</span>
              <div class="detail-value detail-value-hash">
                <el-tooltip effect="dark" placement="top" :content="displayEmpty(detailData.chainHash)">
                  <span class="hash-value">{{ displayEmpty(detailData.chainHash) }}</span>
                </el-tooltip>
                <el-button v-if="hasText(detailData.chainHash)" link type="primary" size="small" @click="handleCopy(detailData.chainHash)">
                  <el-icon><DocumentCopy /></el-icon>
                </el-button>
              </div>
            </div>
          </div>
        </div>

        <!-- 存证原始数据（蓝湖区块样式与上块一致；稿面标题同为「区块链数据」） -->
        <div class="section-block">
          <div class="section-title">区块链数据</div>
          <div class="section-content">
            <div class="json-content">
              <pre>{{ formatJson(rawJsonText) }}</pre>
              <el-button v-if="rawJsonText" class="copy-json-btn" link type="primary" @click="handleCopy(formatJson(rawJsonText))">
                <el-icon><DocumentCopy /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="visible = false" type="primary" plain>关闭</el-button>
        <el-button type="primary" :loading="hashChecking" @click="handleHashVerify" style="width: auto; max-width: none; padding: 0 8px"
          >哈希比对核验</el-button
        >
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="EvidencePackageDialog">
import { computed, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { DocumentCopy } from '@element-plus/icons-vue';
import { checkDeliveryEvidenceHash, getDeliveryEvidenceDetail } from '@/api/deliveryEvidence';
import type { DeliveryEvidenceDetailVO, DeliveryEvidenceVO } from '@/api/deliveryEvidence/types';

const visible = ref(false);
const loading = ref(false);
const hashChecking = ref(false);
const listRow = ref<DeliveryEvidenceVO | null>(null);
const detailData = ref<DeliveryEvidenceDetailVO | null>(null);

/** 是否有可展示的有效文案（排除空串与 - / --） */
const hasText = (value: unknown) => {
  if (value == null) return false;
  const text = String(value).trim();
  return !!text && text !== '-' && text !== '--';
};

/** 空值统一展示为「无」 */
const displayEmpty = (value: unknown) => (hasText(value) ? String(value).trim() : '无');

/** 原始 JSON：优先 chainJson，其次可解析的 dataHash */
const rawJsonText = computed(() => {
  const data = detailData.value;
  if (!data) return '';
  if (data.chainJson) return data.chainJson;
  if (data.dataHash) return data.dataHash;
  return '';
});

/**
 * 格式化 JSON 字符串
 */
const formatJson = (jsonStr: string): string => {
  if (!jsonStr) return '无';
  try {
    const obj = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
    return JSON.stringify(obj, null, 2);
  } catch {
    return jsonStr;
  }
};

/**
 * 打开存证详情
 * @param row 列表行
 */
const open = async (row: DeliveryEvidenceVO) => {
  visible.value = true;
  loading.value = true;
  listRow.value = row;
  detailData.value = {
    evOrderId: row.evOrderId,
    orderId: row.orderId,
    evCertStatus: row.evCertStatus,
    chainTime: row.chainTime,
    chainHash: row.chainHash,
    evOrderLogId: row.evOrderLogId,
    curPhaseNo: row.curPhaseNo,
    blockNumber: row.blockNumber
  };
  try {
    const res = await getDeliveryEvidenceDetail(row.evOrderId);
    detailData.value = {
      ...detailData.value,
      ...(res.data || {})
    };
  } catch {
    ElMessage.error('获取存证详情失败');
  } finally {
    loading.value = false;
  }
};

const close = () => {
  visible.value = false;
};

const handleClosed = () => {
  detailData.value = null;
  listRow.value = null;
};

const handleCopy = async (text: string) => {
  if (!text || text === '-' || text === '--' || text === '无') {
    ElMessage.warning('无可复制的内容');
    return;
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const input = document.createElement('textarea');
      input.value = text;
      input.style.position = 'fixed';
      input.style.left = '-9999px';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    ElMessage.success('复制成功');
  } catch {
    ElMessage.error('复制失败');
  }
};

/**
 * 哈希比对核验
 */
const handleHashVerify = async () => {
  const evOrderId = detailData.value?.evOrderId || listRow.value?.evOrderId;
  if (!evOrderId) {
    ElMessage.warning('缺少存证订单 ID');
    return;
  }
  if (!detailData.value?.chainHash) {
    ElMessage.warning('存证hash为空，无法校验');
    return;
  }

  hashChecking.value = true;
  try {
    const res: any = await checkDeliveryEvidenceHash(evOrderId);
    // 兼容多层 { data: ... } 包裹，取最内层布尔值
    const unwrapBool = (value: any): boolean => {
      let current = value;
      while (current && typeof current === 'object' && 'data' in current) {
        current = current.data;
      }
      return current === true;
    };
    const ok = unwrapBool(res);
    if (ok === true) {
      await ElMessageBox.alert('本地哈希与链上存证哈希完全匹配，记录未被篡改，具备司法存证效力', '校验通过', {
        confirmButtonText: '确定',
        type: 'success'
      });
    } else {
      await ElMessageBox.alert('当前文件哈希值与区块链存证备案哈希无法匹配，内容存在篡改风险，该文件不可作为有效司法凭证', '校验不通过', {
        confirmButtonText: '确定',
        type: 'error'
      });
    }
  } catch {
    ElMessage.error('哈希校验失败，请稍后重试');
  } finally {
    hashChecking.value = false;
  }
};

defineExpose({
  open,
  close
});
</script>

<style scoped lang="scss">
.evidence-detail-dialog {
  min-height: 200px;
}

.detail-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.section-block {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-title {
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 12px;
  background: #f5f7fa;
  border-radius: 4px;
  color: #111827;
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;

  &::before {
    content: '';
    display: inline-block;
    width: 3px;
    height: 14px;
    margin-right: 8px;
    background: #177fff;
    border-radius: 1px;
  }
}

.section-content {
  &--meta {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 4px 12px 0;
  }
}

.detail-item {
  display: flex;
  align-items: flex-start;
  color: #111827;
  font-size: 14px;
  line-height: 22px;
}

.detail-label {
  flex-shrink: 0;
  min-width: 88px;
  margin-right: 24px;
  color: #6b7280;
  font-weight: 400;
}

.detail-value {
  flex: 1;
  min-width: 0;
  color: #111827;
  font-weight: 400;

  &.detail-value-hash {
    display: flex;
    align-items: center;
    gap: 8px;

    .hash-value {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      color: #177fff;
      cursor: default;
    }

    :deep(.el-button) {
      flex-shrink: 0;
      padding: 0;
      font-size: 14px;
    }
  }
}

.json-content {
  position: relative;
  background: #f7f8fa;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  padding: 16px;
  max-height: 320px;
  overflow-y: auto;

  pre {
    margin: 0;
    padding-right: 36px;
    color: #111827;
    font-size: 12px;
    font-family: 'Courier New', Courier, monospace;
    line-height: 20px;
    white-space: pre-wrap;
    word-break: break-all;
  }

  .copy-json-btn {
    position: absolute;
    top: 12px;
    right: 12px;
    width: 28px;
    height: 28px;
    padding: 0;
    background: #fff;
    border: 1px solid #d1d5db;
    border-radius: 4px;
    color: #6b7280;

    &:hover {
      background: #f3f4f6;
      color: #177fff;
    }
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;

  .el-button {
    min-width: 96px;
    height: 32px;
    padding: 0 16px;
    border-radius: 4px;
    font-size: 14px;
  }
}
</style>

<style lang="scss">
.evidence-package-dialog {
  .el-dialog__header {
    padding: 16px 24px;
    margin-right: 0;
    border-bottom: 1px solid #e5e7eb;

    .el-dialog__title {
      position: relative;
      padding-left: 11px;
      color: #111827;
      font-size: 16px;
      font-weight: 600;
      line-height: 24px;

      &::before {
        content: '';
        position: absolute;
        left: 0;
        top: 50%;
        width: 3px;
        height: 16px;
        margin-top: -8px;
        background: #177fff;
        border-radius: 1px;
      }
    }
  }

  .el-dialog__body {
    padding: 20px 24px;
  }

  .el-dialog__footer {
    padding: 16px 24px;
    border-top: 1px solid #e5e7eb;
  }
}
</style>
