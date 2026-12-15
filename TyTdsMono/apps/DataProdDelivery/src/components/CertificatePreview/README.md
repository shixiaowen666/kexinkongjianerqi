# CertificatePreview

证书 PDF 预览弹窗，完整展示、无滚动条，弹窗尺寸随视口自适应。

## 用法

```vue
<script setup lang="ts">
import CertificatePreview from '@/components/CertificatePreview/index.vue';

const previewVisible = ref(false);
</script>

<template>
  <CertificatePreview
    v-model="previewVisible"
    :file-url="fileUrl"
    :oss-id="ossId"
  />
</template>
```

## Props

| 属性 | 说明 |
| --- | --- |
| modelValue | 弹窗显隐 |
| fileUrl | PDF 地址 |
| ossId | OSS ID（优先） |
| fileName | 文件名（可选） |
