<!--
  标题：      BlockchainDetailDialog.vue
  功能：      存证详情弹框
  说明：      展示区块链数据和存证原始数据
  当前版本：  1.2
  创建信息：  Created by 李杰 on 2026-08-11
  修改记录：
  修改人：    郭旭东
  修改时间：  2026-09-16
  修改内容：  空值展示由“-”改为“无”
  修改人：    李杰
    - 2026-08-18：根据新接口文档重构，分为区块链数据和存证原始数据两部分
-->
<template>
  <el-dialog
    v-model="visible"
    title="存证详情"
    width="680px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    destroy-on-close
    @close="handleClose"
  >
    <div v-loading="loading" class="blockchain-detail-dialog">
      <div v-if="detailData" class="detail-content">
        <!-- 区块链数据 -->
        <div class="section-title">区块链数据</div>
        <div class="section-content">
          <!-- 上链时间 -->
          <div class="detail-item">
            <span class="detail-label">上链时间</span>
            <span class="detail-value">{{ displayEmpty(detailData.chainTime) }}</span>
          </div>

          <!-- 存证hash -->
          <div class="detail-item">
            <span class="detail-label">存证hash</span>
            <div class="detail-value detail-value-hash">
              <el-tooltip effect="dark" placement="top" :content="displayEmpty(detailData.chainHash)">
                <span class="hash-value">{{ displayEmpty(detailData.chainHash) }}</span>
              </el-tooltip>
              <el-button v-if="hasText(detailData.chainHash)" link type="primary" size="small" @click="handleCopyHash">
                <el-icon><DocumentCopy /></el-icon>
              </el-button>
            </div>
          </div>
        </div>

        <!-- 存证原始数据 -->
        <div class="section-title">存证原始数据</div>
        <div class="section-content">
          <div class="json-content">
            <pre>{{ formatJson(detailData.chainJson) }}</pre>
            <el-button class="copy-json-btn" link type="primary" @click="handleCopyJson">
              <el-icon><DocumentCopy /></el-icon>
              复制
            </el-button>
          </div>
        </div>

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
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose" type="primary" plain>关闭</el-button>
        <el-button type="primary" @click="handleHashVerify" style="width: auto; max-width: none; padding: 0 8px">哈希比对校验</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="BlockchainDetailDialog">
import { ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { CircleCheckFilled, CircleCloseFilled, DocumentCopy } from '@element-plus/icons-vue';
import { getFlowPhaseDetail, checkFlowPhaseHash } from '@/api/deliveryOrder';
import type { FlowPhaseDetailInfo, FlowPhaseDetailQuery } from '@/api/deliveryOrder/types';
import { useClipboard } from '@vueuse/core';

// Props
interface Props {
  modelValue: boolean;
  queryParams?: FlowPhaseDetailQuery | null;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  queryParams: null
});

// Emits
const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

// Data
const visible = ref(false);
const loading = ref(false);
const hashVerifyResult = ref<boolean>();
const detailData = ref<FlowPhaseDetailInfo | null>(null);

/** 是否有可展示的有效文案（排除空串与 - / --） */
const hasText = (value: unknown) => {
  if (value == null) return false;
  const text = String(value).trim();
  return !!text && text !== '-' && text !== '--';
};

/** 空值统一展示为「无」 */
const displayEmpty = (value: unknown) => (hasText(value) ? String(value).trim() : '无');

// Clipboard
const { copy, isSupported } = useClipboard();

// Watch
watch(
  () => props.modelValue,
  (newVal) => {
    visible.value = newVal;
    if (newVal && props.queryParams) {
      loadDetailData();
    }
  },
  { immediate: true }
);

watch(visible, (newVal) => {
  if (!newVal) {
    emit('update:modelValue', false);
  }
});

// Methods
/**
 * 加载存证详情数据
 */
const loadDetailData = async () => {
  if (!props.queryParams) {
    ElMessage.warning('缺少查询参数');
    return;
  }

  loading.value = true;
  try {
    const response: any = await getFlowPhaseDetail(props.queryParams);

    // axios拦截器已解包，数据在 response.data 层级
    const data = response.data || response;
    detailData.value = data;
  } catch (error) {
    console.error('获取存证详情失败:', error);
    ElMessage.error('获取存证详情失败');
  } finally {
    loading.value = false;
  }
};

/**
 * 格式化JSON字符串
 */
const formatJson = (jsonStr: string): string => {
  if (!jsonStr) return '无';
  try {
    const obj = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
    return JSON.stringify(obj, null, 2);
  } catch (error) {
    console.error('JSON格式化失败:', error);
    return jsonStr;
  }
};

/**
 * 复制存证hash
 */
const handleCopyHash = async () => {
  if (!detailData.value?.chainHash) {
    ElMessage.warning('无可复制的哈希值');
    return;
  }

  if (!isSupported.value) {
    ElMessage.error('当前浏览器不支持复制功能');
    return;
  }

  try {
    await copy(detailData.value.chainHash);
    ElMessage.success('复制成功');
  } catch (error) {
    console.error('复制失败:', error);
    ElMessage.error('复制失败');
  }
};

/**
 * 复制JSON数据
 */
const handleCopyJson = async () => {
  if (!detailData.value?.chainJson) {
    ElMessage.warning('无可复制的数据');
    return;
  }

  if (!isSupported.value) {
    ElMessage.error('当前浏览器不支持复制功能');
    return;
  }

  try {
    await copy(formatJson(detailData.value.chainJson));
    ElMessage.success('复制成功');
  } catch (error) {
    console.error('复制失败:', error);
    ElMessage.error('复制失败');
  }
};

/**
 * 哈希比对校验
 */
const handleHashVerify = async () => {
  if (!detailData.value || !props.queryParams) {
    ElMessage.warning('缺少校验参数');
    return;
  }

  if (!detailData.value.chainHash) {
    ElMessage.warning('存证hash为空，无法校验');
    return;
  }

  try {
    const params = {
      flowId: props.queryParams.flowId,
      phaseId: props.queryParams.phaseId,
      chainHash: detailData.value.chainHash // 参数名改为 chainHash
    };

    const response: any = await checkFlowPhaseHash(params);

    // 兼容多层 { data: ... } 包裹，取最内层布尔值
    const unwrapBool = (value: any): boolean => {
      let current = value;
      while (current && typeof current === 'object' && 'data' in current) {
        current = current.data;
      }
      return current === true;
    };
    hashVerifyResult.value = unwrapBool(response);
  } catch (error) {
    console.error('哈希校验失败:', error);
    ElMessage.error('哈希校验失败，请稍后重试');
  }
};

/**
 * 关闭弹框
 */
const handleClose = () => {
  visible.value = false;
  detailData.value = null;
  hashVerifyResult.value = undefined;
};
</script>

<style lang="scss" scoped>
.blockchain-detail-dialog {
  min-height: 200px;

  .detail-content {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .section-title {
    color: #111827;
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
  }

  .section-content {
    display: flex;
    flex-direction: column;
    gap: 16px;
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
    min-width: 100px;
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
    max-height: 400px;
    overflow-y: auto;

    pre {
      margin: 0;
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
      padding: 4px 8px;
      background: #fff;
      border: 1px solid #d1d5db;
      border-radius: 4px;
      font-size: 12px;

      &:hover {
        background: #f3f4f6;
      }

      :deep(.el-icon) {
        margin-right: 4px;
      }
    }
  }
}

.hash-verify-result {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 4px;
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

.dialog-footer {
  display: flex;
  justify-content: center;

  .el-button {
    min-width: 72px;
    height: 28px;
    padding: 0 16px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 600;
  }
}

:deep(.el-dialog__header) {
  padding: 20px 24px;
  border-bottom: 1px solid #e5e7eb;
}

:deep(.el-dialog__title) {
  color: #111827;
  font-size: 16px;
  font-weight: 600;
}

:deep(.el-dialog__body) {
  padding: 24px;
}

:deep(.el-dialog__footer) {
  padding: 16px 24px;
  border-top: 1px solid #e5e7eb;
}
</style>
