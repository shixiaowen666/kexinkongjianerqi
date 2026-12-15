<!--
  标题：      NewExcel.vue
  功能：      Excel 文件在线预览
  说明：      使用 @vue-office/excel 预览 Excel，保持文件原样式和 sheet 结构。
  当前版本：  1.2
  开发信息：  Created by 自动生成 2026-07-27
-->
<template>
  <div v-loading="loading" class="new-excel-viewer">
    <!-- <div class="new-excel-viewer__bar">
      <div class="new-excel-viewer__meta">
        <span class="new-excel-viewer__title">Excel 预览</span>
        <span class="new-excel-viewer__name" :title="previewName">{{ previewName }}</span>
      </div>
      <el-button v-if="fileUrl" type="primary" link @click="openInNewTab">新窗口打开</el-button>
    </div> -->

    <div v-if="error" class="new-excel-viewer__empty">
      <p>{{ error }}</p>
      <el-button v-if="fileUrl" type="primary" @click="openInNewTab">新窗口打开</el-button>
    </div>

    <VueOfficeExcel
      v-else-if="previewSource"
      class="new-excel-viewer__office"
      :src="previewSource"
      :options="viewerOptions"
      @rendered="handleRendered"
      @error="handleViewerError"
    />

    <div v-else class="new-excel-viewer__empty">
      <p>暂无可预览的表格文件</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
// @ts-expect-error @vue-office/excel 的 postinstall 在当前 pnpm 策略下会被忽略，直接使用已存在的 Vue3 构建文件。
import VueOfficeExcel from '@vue-office/excel/lib/v3/vue-office-excel.mjs';
import '@vue-office/excel/lib/v3/index.css';
import { fetchFilePreviewBuffer } from '@/api/FilePreview';

defineOptions({
  name: 'NewExcelViewer'
});

interface Props {
  /** 文件完整线上地址 */
  fileUrl?: string;
  /** OSS 文件 ID（优先鉴权下载） */
  ossId?: string | number;
  /** 文件扩展名 */
  ext?: 'xls' | 'xlsx';
}

const props = withDefaults(defineProps<Props>(), {
  ossId: '',
  ext: 'xlsx'
});

const EXCEL_MIME_TYPES = {
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
} as const;

type WorkbookFormat = 'xls' | 'xlsx' | 'unknown';

const loading = ref(false);
const error = ref('');
const previewSource = ref('');
const workbookFormat = ref<WorkbookFormat>('xlsx');
let loadToken = 0;
let previewObjectUrl = '';

const viewerOptions = computed(() => ({
  showContextmenu: false,
  xls: workbookFormat.value === 'xls',
  minColLength: 0,
  minRowLength: 0
}));

const previewName = computed(() => {
  const pureUrl = props.fileUrl?.split('?')[0] || '';
  const fileName = pureUrl.split('/').pop() || '';
  if (!fileName) {
    return `preview.${props.ext}`;
  }

  try {
    return decodeURIComponent(fileName);
  } catch {
    return fileName;
  }
});

const hasSource = () => !!(props.fileUrl || (props.ossId !== '' && props.ossId != null));

const openInNewTab = () => {
  if (props.fileUrl) {
    window.open(props.fileUrl, '_blank', 'noopener,noreferrer');
  }
};

const revokePreviewObjectUrl = () => {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = '';
  }
};

const isZipWorkbook = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer.slice(0, 4));
  return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
};

const isLegacyXlsWorkbook = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer.slice(0, 8));
  return (
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1
  );
};

const detectWorkbookFormat = (buffer: ArrayBuffer): WorkbookFormat => {
  if (isZipWorkbook(buffer)) {
    return 'xlsx';
  }
  if (isLegacyXlsWorkbook(buffer)) {
    return 'xls';
  }
  return 'unknown';
};

const loadPreview = async () => {
  const currentToken = ++loadToken;
  loading.value = true;
  error.value = '';
  previewSource.value = '';
  revokePreviewObjectUrl();

  if (!hasSource()) {
    error.value = '暂无可预览的表格文件';
    loading.value = false;
    return;
  }

  try {
    const buffer = await fetchFilePreviewBuffer({
      ossId: props.ossId,
      fileUrl: props.fileUrl
    });

    if (currentToken !== loadToken) {
      return;
    }

    if (!buffer || buffer.byteLength === 0) {
      throw new Error('未获取到数据');
    }

    const detectedFormat = detectWorkbookFormat(buffer);
    if (detectedFormat === 'unknown') {
      throw new Error('获取到的内容不是有效的 Excel 文件');
    }

    workbookFormat.value = detectedFormat;
    const blob = new Blob([buffer], { type: EXCEL_MIME_TYPES[detectedFormat] });
    previewObjectUrl = URL.createObjectURL(blob);
    previewSource.value = previewObjectUrl;
  } catch (err: any) {
    if (currentToken !== loadToken) {
      return;
    }

    console.error('Excel 预览文件加载失败：', err);
    error.value = err?.message || 'Excel 文件加载失败，请下载后查看';
  } finally {
    if (currentToken === loadToken) {
      loading.value = false;
    }
  }
};

const handleRendered = () => {
  loading.value = false;
};

const handleViewerError = (err: Error) => {
  console.error('Excel 预览失败：', err);
  error.value = err?.message || 'Excel 预览失败，请下载后查看';
};

watch(
  () => [props.fileUrl, props.ossId, props.ext] as const,
  () => {
    loadPreview();
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  loadToken += 1;
  revokePreviewObjectUrl();
});
</script>

<style lang="scss" scoped>
.new-excel-viewer {
  width: 100%;
  height: 100%;
  min-height: 480px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #f3f4f5;
}

.new-excel-viewer__bar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid #e5e7eb;
  background: #fff;
}

.new-excel-viewer__meta {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.new-excel-viewer__title {
  flex-shrink: 0;
  font-size: 14px;
  font-weight: 600;
  color: #111827;
}

.new-excel-viewer__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  color: #6b7280;
}

.new-excel-viewer__office {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.new-excel-viewer__empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
  color: #909399;
  font-size: 14px;

  p {
    margin: 0 0 16px;
  }
}
</style>
