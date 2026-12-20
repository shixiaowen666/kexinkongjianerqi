<!--
  标题：      spaceAdmin/eco/task/components/FilePreviewDrawer.vue
  功能：      任务附件 / 交付物在线预览抽屉
  说明：      图片直接 <img>；PDF 用 <iframe>；其他类型显示文件信息与「下载」按钮。
              文件来源为 sys_oss 直链（AttachmentVo.url / TsTaskDeliverableVo.url）；无 url 时提示不可预览。
              沙箱无 MinIO 时 iframe 可能加载失败，抽屉本身与按钮仍可用于 E2E。
  当前版本：   2.0
  创建信息：   AI研发(W3) 2026-12-12
-->
<template>
  <el-drawer v-model="visible" :title="title" size="60%" class="file-preview-drawer" destroy-on-close append-to-body>
    <div v-if="file" class="file-preview">
      <div class="file-preview__meta">
        <el-tag size="small" effect="plain">{{ kindLabel }}</el-tag>
        <span class="file-preview__name">{{ file.fileName }}</span>
        <span v-if="file.fileSize" class="muted">{{ sizeText }}</span>
        <span v-if="file.versionNo" class="muted">v{{ file.versionNo }}</span>
        <span class="flex-1" />
        <el-button v-if="previewUrl" type="primary" link icon="Download" @click="download">下载</el-button>
        <el-button v-if="previewUrl" link icon="TopRight" @click="openNew">新窗口打开</el-button>
      </div>
      <div class="file-preview__body">
        <template v-if="!previewUrl">
          <el-empty description="该文件暂无可访问地址，无法预览" />
        </template>
        <template v-else-if="kind === 'image'">
          <img :src="previewUrl" :alt="file.fileName" class="file-preview__img" @error="loadError = true" />
          <el-alert v-if="loadError" type="warning" :closable="false" show-icon title="图片加载失败（可能是存储服务不可达），可尝试下载查看。" class="mt-2" />
        </template>
        <template v-else-if="kind === 'pdf'">
          <iframe :src="previewUrl" class="file-preview__iframe" title="PDF 预览" />
        </template>
        <template v-else>
          <el-result icon="info" title="该类型暂不支持在线预览" :sub-title="`文件类型：${ext || '未知'}，请下载后查看`">
            <template #extra><el-button type="primary" icon="Download" @click="download">下载文件</el-button></template>
          </el-result>
        </template>
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { previewOss, downloadOss } from '@sx2a/api/system/oss';
export interface PreviewFile {
  fileName: string;
  url?: string;
  fileSize?: number;
  fileSuffix?: string;
  versionNo?: number;
  ossId?: number | string;
}

const visible = ref(false);
const file = ref<PreviewFile | null>(null);
const previewUrl = ref('');
let objectUrl = '';
const loadError = ref(false);

const ext = computed(() => {
  if (!file.value) return '';
  const suf = file.value.fileSuffix || (file.value.fileName.includes('.') ? file.value.fileName.split('.').pop() : '') || '';
  return suf.replace(/^\./, '').toLowerCase();
});
const kind = computed<'image' | 'pdf' | 'other'>(() => {
  if (['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg'].includes(ext.value)) return 'image';
  if (ext.value === 'pdf') return 'pdf';
  return 'other';
});
const kindLabel = computed(() => ({ image: '图片', pdf: 'PDF', other: ext.value ? ext.value.toUpperCase() : '文件' })[kind.value]);
const title = computed(() => (file.value ? `预览 · ${file.value.fileName}` : '文件预览'));
const sizeText = computed(() => {
  const n = file.value?.fileSize || 0;
  return n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
});

const revokePreview = () => {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
    objectUrl = '';
  }
};
const open = async (f: PreviewFile) => {
  file.value = f;
  loadError.value = false;
  visible.value = true;
  revokePreview();
  previewUrl.value = f.url || '';
  if (f.ossId) {
    try {
      const blob = await previewOss(f.ossId);
      objectUrl = URL.createObjectURL(blob);
      previewUrl.value = objectUrl;
    } catch {
      // 后端未提供 preview 接口时回退到返回的文件直链
      previewUrl.value = f.url || '';
    }
  }
};
const download = () => {
  if (!file.value) return;
  if (file.value.ossId) {
    downloadOss(file.value.ossId, file.value.fileName);
    return;
  }
  if (!file.value.url) return;
  const a = document.createElement('a');
  a.href = file.value.url;
  a.download = file.value.fileName;
  a.target = '_blank';
  a.click();
};
const openNew = () => (previewUrl.value || file.value?.url) && window.open(previewUrl.value || file.value?.url, '_blank');
watch(visible, (v) => { if (!v) revokePreview(); });

defineExpose({ open });
</script>

<style scoped lang="scss">
.file-preview { display: flex; flex-direction: column; height: 100%;
  &__meta { display: flex; align-items: center; gap: 10px; padding-bottom: 10px; border-bottom: 1px solid var(--el-border-color-lighter); }
  &__name { font-weight: 600; }
  &__body { flex: 1; min-height: 60vh; padding-top: 12px; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; overflow: auto; }
  &__img { max-width: 100%; max-height: 75vh; object-fit: contain; border: 1px solid var(--el-border-color-lighter); }
  &__iframe { width: 100%; height: 78vh; border: 1px solid var(--el-border-color-lighter); }
}
.muted { color: var(--el-text-color-secondary); font-size: 12px; }
.flex-1 { flex: 1; }
</style>
