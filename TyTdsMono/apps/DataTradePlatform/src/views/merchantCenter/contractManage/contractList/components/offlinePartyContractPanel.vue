<!--
  标题：         offlinePartyContractPanel.vue
  功能：         线下合同单方（提供方/使用方）预览面板
  说明：         已上传用 FileViewer 预览；未上传展示待上传空态；浏览器原生可预览类型才展示预览按钮；signMode 为签署场景，全部「上传」口径文案改为「签署」
  当前版本：     1.4
  创建信息：     Created by 郭旭东 on 2026-07-22
  修改记录：
  修改人：        沈鑫
  修改时间：      2026-08-04
  修改内容：      全屏改为预览；仅 PDF/图片等浏览器原生可预览类型展示并用 fileUrl 新标签打开
  - 2026-08-31：预览区改为可滚动，避免 FileViewer 内容被裁切
  - 2026-09-13：FileViewer 补传 fileName，修复无后缀 oss 地址无法识别类型的问题
    -  2026-09-15：空值展示由“-”改为“无”
  - 2026-10-22：新增 signMode，合同清单详情（签署场景）文案改为「已签署/待签署/签署时间」
  - 2026-10-27：「联系方式」改用 @trustspace/components 的 Desensitize 组件脱敏
  -  2026-11-02：signMode 文案彻底签署化：按钮「重新上传」→「重新签署」、空态标题「上传合同附件」→「签署合同」、删除确认「重新上传」→「重新签署」
-->
<template>
  <div class="party-panel">
    <div class="party-panel__title">{{ roleTitle }}</div>

    <div class="party-panel__meta">
      <div class="meta-item">
        <span class="meta-label">公司名称：</span>
        <span class="meta-value">{{ companyName || '无' }}</span>
      </div>
      <div class="meta-item">
        <span class="meta-label">联系方式：</span>
        <span class="meta-value"><Desensitize :value="contact" type="phone" scene="detail" empty-text="无" /></span>
      </div>
    </div>

    <!-- 已上传：文件条 + FileViewer + 操作栏 -->
    <div v-if="hasFile" class="party-panel__file-box">
      <div class="file-bar">
        <div class="file-bar__left">
          <el-icon class="file-icon" color="#f56c6c"><Document /></el-icon>
          <span class="file-name" :title="fileName">{{ fileName || '合同文件' }}</span>
        </div>
        <div class="file-bar__status is-uploaded">
          <el-icon><CircleCheckFilled /></el-icon>
          <span>{{ uploadedText }}</span>
        </div>
      </div>

      <div class="file-preview-wrap">
        <img v-if="isImage" :src="fileUrl" class="preview-image" alt="合同预览" />
        <FileViewer
          v-else-if="fileUrl || ossId"
          class="party-file-preview"
          :is-dialog="false"
          :file-url="fileUrl"
          :file-name="fileName"
          :oss-id="ossId"
        />
        <div v-else class="preview-empty">暂无合同文件预览地址</div>
      </div>

      <div class="file-footer">
        <span v-if="!hideUploadTime" class="upload-time">{{ uploadTimeLabel }}：{{ uploadTime || '无' }}</span>
        <div class="file-actions">
          <el-button v-if="showUpload" type="danger" plain size="small" @click="handleDelete">
            <el-icon class="btn-icon"><Delete /></el-icon>
            删除
          </el-button>
          <el-button v-if="showUpload" type="primary" plain size="small" @click="emit('upload')">
            <el-icon class="btn-icon"><Upload /></el-icon>
            {{ reuploadText }}
          </el-button>
          <el-button type="primary" size="small" :loading="downloading" @click="handleDownload">
            <el-icon class="btn-icon"><Download /></el-icon>
            下载
          </el-button>
          <el-button v-if="canNativePreview" size="small" @click="handlePreview">
            <el-icon class="btn-icon"><View /></el-icon>
            预览
          </el-button>
        </div>
      </div>
    </div>

    <!-- 未上传空态 -->
    <div v-else class="party-panel__empty-box">
      <div class="empty-bar">
        <div class="empty-bar__left">
          <el-icon class="file-icon is-pending"><Document /></el-icon>
          <span>{{ pendingTitle }}</span>
        </div>
        <div class="empty-bar__status">
          <el-icon><Clock /></el-icon>
          <span>{{ pendingText }}</span>
        </div>
      </div>
      <div class="empty-body">
        <div v-if="showUpload" class="upload-section">
          <img src="@/assets/images/upload-folder.png" alt="上传" class="upload-folder-icon" />
          <div class="upload-title">{{ uploadTitleText }}</div>
          <div class="upload-tip">上传文件格式 PDF、JPG、PNG、WORD，大小不超过 10MB</div>
          <el-button type="primary" @click="emit('upload')">选择文件</el-button>
        </div>
        <template v-else>{{ pendingTip }}</template>
      </div>
      <div class="empty-footer">
        <el-icon><Clock /></el-icon>
        <span>{{ pendingFooter }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="OfflinePartyContractPanel">
import { computed, getCurrentInstance, ref } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { CircleCheckFilled, Clock, Delete, Document, Download, Upload, View } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Desensitize } from '@trustspace/components';
import FileViewer from '@/components/FileViewer/index.vue';

/** 浏览器原生可预览的 MIME */
const NATIVE_PREVIEW_MIME_PREFIXES = ['image/'] as const;
const NATIVE_PREVIEW_MIME_EXACT = new Set(['application/pdf', 'image/svg+xml', 'text/plain', 'text/html']);
/** 浏览器原生可预览的扩展名 */
const NATIVE_PREVIEW_EXT_RE = /\.(pdf|png|jpe?g|gif|webp|bmp|svg|txt|html?)(\?|$)/i;

const props = withDefaults(
  defineProps<{
    /** seller 提供方 / buyer 使用方 */
    role: 'seller' | 'buyer';
    companyName?: string;
    contact?: string;
    fileName?: string;
    fileUrl?: string;
    fileType?: string; // 文件MIME类型（用于本地blob URL判断）
    ossId?: string | number;
    uploadTime?: string;
    /** 是否显示上传按钮（仅买方/卖方自己可上传） */
    showUpload?: boolean;
    /** 是否隐藏上传时间显示 */
    hideUploadTime?: boolean;
    /** 是否为合同签署场景（合同清单详情）：文案由「上传」改为「签署」 */
    signMode?: boolean;
  }>(),
  {
    companyName: '',
    contact: '',
    fileName: '',
    fileUrl: '',
    fileType: '',
    ossId: '',
    uploadTime: '',
    showUpload: false,
    hideUploadTime: false,
    signMode: false
  }
);

const emit = defineEmits<{
  upload: [];
  delete: [];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const downloading = ref(false);

/** 已上传/已签署状态文案 */
const uploadedText = computed(() => (props.signMode ? '已签署' : '已上传'));
/** 待上传/待签署状态文案 */
const pendingText = computed(() => (props.signMode ? '待签署' : '待上传'));
/** 上传时间/签署时间标签文案 */
const uploadTimeLabel = computed(() => (props.signMode ? '签署时间' : '上传时间'));
/** 重新上传/重新签署按钮文案 */
const reuploadText = computed(() => (props.signMode ? '重新签署' : '重新上传'));
/** 空态标题：上传合同附件 / 签署合同（签署场景） */
const uploadTitleText = computed(() => (props.signMode ? '签署合同' : '上传合同附件'));

const roleTitle = computed(() => (props.role === 'seller' ? '提供方（卖方）' : '使用方（买方）'));
const pendingTitle = computed(() => `${props.role === 'seller' ? '提供方' : '使用方'}${pendingText.value}`);
const pendingTip = computed(() =>
  props.signMode
    ? props.role === 'seller'
      ? '提供方暂未签署～'
      : '使用方暂未签署～'
    : props.role === 'seller'
      ? '提供方暂未上传～'
      : '使用方暂未上传～'
);
const pendingFooter = computed(() => {
  const action = props.signMode ? '签署' : '上传';
  return props.role === 'seller' ? `待提供方${action}` : `待使用方${action}`;
});

const hasFile = computed(() => !!(props.ossId || props.fileUrl));

const fileIdentity = computed(() => `${props.fileType || ''} ${props.fileName || ''} ${props.fileUrl || ''}`.toLowerCase());

const isImage = computed(() => {
  if (props.fileType) {
    return props.fileType.startsWith('image/');
  }
  return /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/i.test(fileIdentity.value);
});

/**
 * 是否可用浏览器原生预览（PDF/图片等）
 * Word/Excel 等不支持：隐藏预览按钮
 * 必须有 fileUrl 才能新标签打开
 */
const canNativePreview = computed(() => {
  if (!props.fileUrl) {
    return false;
  }
  if (props.fileType) {
    const mime = props.fileType.toLowerCase();
    if (NATIVE_PREVIEW_MIME_EXACT.has(mime)) {
      return true;
    }
    if (NATIVE_PREVIEW_MIME_PREFIXES.some((prefix) => mime.startsWith(prefix))) {
      return true;
    }
  }
  return NATIVE_PREVIEW_EXT_RE.test(fileIdentity.value);
});

/** 预览：浏览器原生可预览类型用 fileUrl 新标签打开 */
const handlePreview = () => {
  if (!canNativePreview.value || !props.fileUrl) {
    ElMessage.warning('当前文件不支持浏览器原生预览');
    return;
  }
  window.open(props.fileUrl, '_blank', 'noopener,noreferrer');
};

/** 下载：优先 OSS，其次直链 */
const handleDownload = async () => {
  if (!hasFile.value) {
    ElMessage.warning('暂无可下载的文件');
    return;
  }
  downloading.value = true;
  try {
    if (props.ossId !== '' && props.ossId != null) {
      await (proxy as any)?.$download?.oss?.(props.ossId);
      return;
    }
    if (props.fileUrl) {
      window.open(props.fileUrl, '_blank');
    }
  } catch (err) {
    console.error('下载合同失败:', err);
    ElMessage.error('下载失败，请稍后重试');
  } finally {
    downloading.value = false;
  }
};

/** 删除附件：签署场景提示语改为「重新签署」，上传场景保持「重新上传」 */
const handleDelete = async () => {
  try {
    await ElMessageBox.confirm(`确认删除该合同附件吗？删除后需要${reuploadText.value}。`, '删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    emit('delete');
  } catch {
    // 用户取消操作
  }
};
</script>

<style lang="scss" scoped>
.party-panel {
  min-width: 0;
  background: #fff;
  border-radius: 8px;
  padding: 16px 16px 14px;
  border: 1px solid #eef2f7;
}

.party-panel__title {
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid #eef2f7;
}

.party-panel__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 32px;
  margin-bottom: 14px;
  font-size: 13px;
  line-height: 22px;
}

.meta-label {
  color: #909399;
}
.meta-value {
  color: #303133;
  word-break: break-all;
}

.party-panel__file-box,
.party-panel__empty-box {
  border: 1px solid #e8eef5;
  border-radius: 6px;
  overflow: hidden;
  background: #f7f9fc;
}

.file-bar,
.empty-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 40px;
  padding: 0 12px;
  background: #f3f6fb;
  border-bottom: 1px solid #e8eef5;
}

.file-bar__left,
.empty-bar__left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: #303133;
  font-size: 13px;
}

.file-icon {
  flex-shrink: 0;
  font-size: 16px;

  &.is-pending {
    color: #409eff;
  }
}

.file-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-bar__status,
.empty-bar__status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  font-size: 12px;
}

.file-bar__status.is-uploaded {
  color: #67c23a;
}

.empty-bar__status {
  padding: 2px 8px;
  border-radius: 4px;
  color: #e6a23c;
  background: #fdf6ec;
}

.file-preview-wrap {
  position: relative;
  width: 100%;
  height: 480px;
  background: #fff;
  overflow-x: hidden;
  overflow-y: auto;

  .party-file-preview,
  :deep(.file-review-container),
  :deep(.docx-viewer),
  :deep(.pdf-viewer),
  :deep(.image-viewer),
  :deep(.docx-viewer__docx),
  :deep(.docx-wrapper) {
    width: 100%;
    height: auto;
    max-height: none;
    min-height: 0;
    overflow: visible;
  }

  :deep(.docx-viewer__iframe) {
    overflow: hidden;
  }
}

.preview-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: #fff;
}

.preview-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 240px;
  color: #909399;
  font-size: 14px;
  background: #fff;
}

.file-footer,
.empty-footer {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 8px 12px;
  background: #f3f6fb;
  border-top: 1px solid #e8eef5;
  color: #909399;
  font-size: 12px;
}

.file-footer {
  justify-content: space-between;
  gap: 12px;
}

.file-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;

  .el-button {
    margin: 0;
  }

  .btn-icon {
    margin-right: 4px;
  }
}

.empty-body {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  height: 480px;
  color: #c0c4cc;
  font-size: 14px;
  background: #f7f9fc;

  .upload-section {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;

    .upload-folder-icon {
      width: 45px;
      height: 45px;
      margin-bottom: 8px;
    }

    .upload-title {
      font-size: 14px;
      color: #303133;
      font-weight: 500;
    }

    .upload-tip {
      font-size: 12px;
      color: #909399;
      margin-bottom: 8px;
    }

    .el-button {
      margin-top: 8px;
    }

    .upload-drag-tip {
      margin-top: 8px;
      font-size: 12px;
      color: #909399;
    }

    .btn-icon {
      margin-right: 4px;
    }
  }
}

.empty-footer {
  gap: 6px;
}
</style>
