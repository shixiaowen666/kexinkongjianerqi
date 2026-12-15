<!--
  标题：         导出合同设置弹窗
  功能：         左右预览提供方/使用方合同，单选后确认下载
  说明：         预览方式与合同详情一致：图片直接展示，其余走 FileViewer
  当前版本：     1.0
  修改记录：
    - 2026-10-19：按设计改为双栏合同预览，替换原图标卡片选择
    - 2026-10-19：弹窗固定 680×585，预览按卡片宽度缩放，避免文档撑开布局
    - 2026-10-19：预览区在固定高度内纵向滚动，与详情页一致
    - 2026-10-19：未上传合同使用 emptyContract 空态图
    - 2026-10-19：文件名旁小图标改为 pdfIcon，尺寸 20×20
-->
<template>
  <el-dialog
    :model-value="modelValue"
    title="导出合同设置"
    width="680px"
    class="export-contract-setting-dialog"
    append-to-body
    destroy-on-close
    :close-on-click-modal="!exporting"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-loading="loading" class="export-preview-grid">
      <div v-for="item in parties" :key="item.type" class="export-preview-item">
        <div class="export-preview-card" :class="{ 'is-active': partyType === item.type }" @click="selectParty(item.type)">
          <div class="file-head">
            <img src="@/assets/images/pdfIcon.png" alt="" class="pdf-mark" />
            <span class="file-name" :title="displayName(item.file)">{{ displayName(item.file) }}</span>
          </div>
          <div class="preview-body">
            <img v-if="isImageFile(item.file)" :src="item.file.fileUrl" class="preview-image" alt="合同文件预览" />
            <div v-else-if="hasPreviewFile(item.file)" class="preview-zoom">
              <FileViewer :is-dialog="false" :file-url="viewerFileUrl(item.file)" :file-name="item.file.fileName" :oss-id="item.file.ossId" />
            </div>
            <div v-else class="preview-empty">
              <img src="@/assets/images/emptyContract.png" alt="" class="preview-empty__img" />
              <span>暂未上传合同</span>
            </div>
          </div>
          <div class="role-tag">{{ item.roleLabel }}</div>
        </div>
        <el-checkbox class="party-check" :model-value="partyType === item.type" @change="selectParty(item.type)" @click.stop>
          {{ item.checkLabel }}
        </el-checkbox>
      </div>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain :disabled="exporting" @click="emit('update:modelValue', false)">取消</el-button>
        <el-button type="primary" :loading="exporting" @click="emit('confirm')">确认下载</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="ExportContractSettingDialog">
import { computed } from 'vue';
import FileViewer from '@/components/FileViewer/index.vue';
import { CONTRACT_AGREEMENT_PARTY_TYPE, type ContractAgreementPartyType } from '@/api/dataTrade/contract/manifest/types';

/** 导出弹窗单方合同文件 */
export interface ContractExportPreviewFile {
  fileName?: string;
  fileUrl?: string;
  ossId?: string | number;
}

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    partyType: ContractAgreementPartyType;
    exporting?: boolean;
    loading?: boolean;
    seller?: ContractExportPreviewFile;
    buyer?: ContractExportPreviewFile;
  }>(),
  {
    exporting: false,
    loading: false,
    seller: () => ({}),
    buyer: () => ({})
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  'update:partyType': [value: ContractAgreementPartyType];
  confirm: [];
}>();

const parties = computed(() => [
  {
    type: CONTRACT_AGREEMENT_PARTY_TYPE.SELLER,
    roleLabel: '提供方（卖方）',
    checkLabel: '卖方合同',
    file: props.seller || {}
  },
  {
    type: CONTRACT_AGREEMENT_PARTY_TYPE.BUYER,
    roleLabel: '使用方（买方）',
    checkLabel: '买方合同',
    file: props.buyer || {}
  }
]);

/** 单选合同方，已选项再次点击保持选中 */
const selectParty = (type: ContractAgreementPartyType) => {
  emit('update:partyType', type);
};

const displayName = (file: ContractExportPreviewFile) => file.fileName?.trim() || '暂无合同文件';

const hasPreviewFile = (file: ContractExportPreviewFile) => !!(file.ossId || file.fileUrl);

const isImageFile = (file: ContractExportPreviewFile) => {
  const name = `${file.fileName || ''} ${file.fileUrl || ''}`.toLowerCase();
  return /\.(png|jpe?g|gif|webp|bmp)(\?|$)/i.test(name);
};

/** 与详情页一致：无扩展名的 oss 地址用文件名兜底，便于 FileViewer 识别类型 */
const viewerFileUrl = (file: ContractExportPreviewFile) => {
  const url = file.fileUrl || '';
  const pureUrl = url.split('?')[0];
  const lastSegment = pureUrl.split('/').pop() || '';
  if (lastSegment && /\.[a-zA-Z0-9]+$/.test(lastSegment)) return url;
  if (file.fileName) return `/${file.fileName}`;
  return url;
};
</script>

<style scoped lang="scss">
.export-preview-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  height: 100%;
  min-width: 0;
  min-height: 0;
}

.export-preview-item {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: 100%;
}

.export-preview-card {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border: 1px solid #d6e6ff;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  overflow: hidden;

  &.is-active {
    border-color: #177fff;
  }
}

.file-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 12px 8px;
}

.pdf-mark {
  display: block;
  flex-shrink: 0;
  width: 20px;
  height: 20px;
}

.file-name {
  min-width: 0;
  overflow: hidden;
  color: #303133;
  font-size: 14px;
  line-height: 22px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview-body {
  flex: 1;
  min-width: 0;
  min-height: 0;
  margin: 0 12px;
  overflow-x: hidden;
  overflow-y: auto;
  background: #fff;
  container-type: inline-size;
}

/* 版心缩进卡片宽度，高度仍按全文撑开，由预览区纵向滚动 */
.preview-zoom {
  width: 820px;
  zoom: calc(100cqw / 820px);

  :deep(.file-review-container),
  :deep(.docx-viewer),
  :deep(.docx-viewer__docx),
  :deep(.docx-wrapper),
  :deep(.pdf-viewer),
  :deep(.image-viewer) {
    width: 820px;
    max-width: 820px;
    height: auto;
    max-height: none;
    min-height: 0;
    overflow: visible;
  }

  :deep(.docx-viewer__iframe) {
    min-height: 0 !important;
    overflow: hidden;
  }

  :deep(.pdf-status) {
    min-height: 240px;
  }
}

.preview-image {
  display: block;
  width: 100%;
  height: auto;
}

.preview-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #909399;
  font-size: 14px;
  line-height: 22px;

  &__img {
    width: 120px;
    height: auto;
    margin-bottom: 12px;
  }
}

.role-tag {
  align-self: center;
  margin: 10px 0 12px;
  padding: 2px 10px;
  border-radius: 4px;
  background: #e8f3ff;
  color: #177fff;
  font-size: 12px;
  line-height: 20px;
}

.party-check {
  flex-shrink: 0;
  margin-top: 12px;
  height: 22px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 16px;
}
</style>

<style lang="scss">
.el-overlay .el-overlay-dialog .export-contract-setting-dialog.el-dialog {
  width: 680px;
  height: 585px;
  max-height: 585px;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  overflow: hidden;

  .el-dialog__header,
  .el-dialog__footer {
    flex-shrink: 0;
  }

  .el-dialog__body {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    padding: 16px 24px 8px;
  }

  .el-dialog__footer {
    padding: 8px 24px 20px;
  }
}
</style>
