<template>
  <el-dialog
    v-model="dialogVisible"
    width="900px"
    align-center
    :show-close="true"
    :close-on-click-modal="false"
    destroy-on-close
    class="trade-agreement-dialog"
    @opened="handleOpened"
    @closed="handleClosed"
  >
    <template #header>
      <div class="trade-agreement-dialog__title">可信数据空间数据交易协议</div>
    </template>

    <div ref="contentRef" class="trade-agreement-dialog__content" @scroll="handleScroll">
      <FileViewer
        v-if="agreementFileName && (agreementOssId || agreementFileUrl)"
        :is-dialog="false"
        :oss-id="agreementOssId"
        :file-url="agreementFileUrl"
        :file-name="agreementFileName"
        :show-download="false"
      />
    </div>

    <template #footer>
      <div class="trade-agreement-dialog__footer">
        <el-button @click="visible = false">关闭</el-button>
        <el-tooltip content="请阅读至协议底部后再同意" :disabled="agreementRead" placement="top">
          <el-button type="primary" :disabled="!agreementRead" @click="handleAgree">我已阅读并同意</el-button>
        </el-tooltip>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import FileViewer from '@/components/FileViewer/index.vue';
import request from '@/utils/request';
import type { WebsiteAgreementVO } from '@/api/dataProperty/websiteManage/types';

const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
  }>(),
  { modelValue: false }
);

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const dialogVisibleState = ref(false);
const dialogVisible = computed({
  get: () => dialogVisibleState.value,
  set: (value: boolean) => {
    dialogVisibleState.value = value;
    if (!value) {
      visible.value = false;
    }
  }
});
const agreementFileName = ref('');
const agreementFileUrl = ref('');
const agreementOssId = ref<string | number>('');
const contentRef = ref<HTMLElement | null>(null);
const agreementRead = ref(false);
let agreementObserver: MutationObserver | null = null;

const extractAgreementList = (response: WebsiteAgreementVO[] | { data?: WebsiteAgreementVO[]; rows?: WebsiteAgreementVO[] }) => {
  if (Array.isArray(response)) return response;
  return response.data || response.rows || [];
};

const toSameOriginFileUrl = (url?: string) => {
  if (!url) return '';
  const path = url.replace(/^https?:\/\/[^/]+/i, '');
  const resourceIndex = path.indexOf('/resource/');
  if (resourceIndex === -1) return url;
  return `${import.meta.env.VITE_APP_BASE_API || ''}${path.slice(resourceIndex)}`;
};

const loadAgreement = async () => {
  try {
    const response = await request<WebsiteAgreementVO[] | { data?: WebsiteAgreementVO[]; rows?: WebsiteAgreementVO[] }>({
      url: 'data-trade/dataTradeWebsite/agreements',
      method: 'get',
      params: { status: 1, configFileType: 2 }
    });
    const agreement = extractAgreementList(response).find(
      (item) =>
        (item.configFileType == null || Number(item.configFileType) === 2) &&
        (item.status == null || Number(item.status) === 1) &&
        item.ossId != null &&
        item.ossId !== ''
    );

    if (!agreement) {
      ElMessage.warning('《可信数据空间数据交易协议》暂未上传或未启用，请联系平台管理员');
      visible.value = false;
      return false;
    }

    agreementOssId.value = agreement.ossId || '';
    agreementFileName.value = agreement.fileName || agreement.ossIdFileName || agreement.file?.originalName || '可信数据空间交易协议';
    agreementFileUrl.value = toSameOriginFileUrl(agreement.ossIdFileUrl || agreement.file?.url);
    return true;
  } catch (error) {
    console.error('查询数据产品交易协议失败:', error);
    ElMessage.warning('《可信数据空间数据交易协议》查询失败，请稍后重试');
    visible.value = false;
    return false;
  }
};

watch(
  () => props.modelValue,
  async (value) => {
    if (!value) {
      dialogVisibleState.value = false;
      return;
    }

    dialogVisibleState.value = false;
    const loaded = await loadAgreement();
    if (loaded && props.modelValue) {
      dialogVisibleState.value = true;
    }
  },
  { immediate: true }
);

const handleScroll = (event: Event) => {
  const element = event.currentTarget as HTMLElement;
  if (element.scrollHeight - element.scrollTop - element.clientHeight <= 10) {
    agreementRead.value = true;
  }
};

const checkScrollable = () => {
  const element = contentRef.value;
  if (element && element.scrollHeight - element.clientHeight <= 10) {
    agreementRead.value = true;
  }
};

const handleOpened = () => {
  agreementRead.value = false;
  // FileViewer 的嵌入容器由协议弹框统一滚动，避免出现双滚动条。
  contentRef.value?.querySelector<HTMLElement>('.file-review-container')?.classList.add('trade-agreement-dialog__viewer');
  agreementObserver?.disconnect();
  agreementObserver = new MutationObserver(checkScrollable);
  if (contentRef.value) {
    agreementObserver.observe(contentRef.value, { childList: true, subtree: true });
  }
  void nextTick(checkScrollable);
};

const handleClosed = () => {
  agreementObserver?.disconnect();
  agreementObserver = null;
  contentRef.value?.querySelector<HTMLElement>('.file-review-container')?.classList.remove('trade-agreement-dialog__viewer');
};

const handleAgree = () => {
  visible.value = false;
};
</script>

<style scoped lang="scss">
.trade-agreement-dialog {
  :deep(.el-dialog) {
    border-radius: 8px;
  }

  &__title {
    color: #1f2937;
    font-size: 18px;
    font-weight: 600;
  }

  &__content {
    height: 560px;
    overflow: auto;
    background: #f5f6f8;
    padding: 14px 16px;
  }

  &__viewer {
    min-height: 100%;
  }

  &__footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }
}
</style>
