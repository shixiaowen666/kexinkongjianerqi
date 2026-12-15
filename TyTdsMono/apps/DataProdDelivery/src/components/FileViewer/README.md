# FileViewer 文件预览组件

通用的文件在线预览组件，根据文件后缀自动匹配对应的预览器（PDF / Excel / Word / 图片），不支持的格式展示下载提示。

## 支持的文件类型

| 后缀                                                           | 预览器           | 说明                                                                |
| -------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------- |
| `.pdf`                                                         | `PdfViewer`      | 基于 pdfjs-dist，Canvas 逐页渲染                                    |
| `.xls` / `.xlsx`                                               | `ExcelViewer`    | `.xlsx` 用 LuckyExcel；老版 `.xls` 先经 SheetJS 转 xlsx 再预览      |
| `.doc` / `.docx`                                               | `DocxViewer`     | `.docx` 用 docx-preview；老版 `.doc` 用 `@file-viewer/doc` 本地解析 |
| `.jpg` / `.jpeg` / `.png` / `.gif` / `.bmp` / `.webp` / `.svg` | `ImageViewer`    | 图片预览，优先走 OSS 二进制拉取并生成本地预览地址                   |
| 其他                                                           | `FallbackViewer` | 展示“暂不支持预览，可下载后本地打开”                                |

## Props

| 参数           | 类型               | 必填 | 默认值  | 说明                                                          |
| -------------- | ------------------ | ---- | ------- | ------------------------------------------------------------- |
| `fileUrl`      | `string`           | 否   | `''`    | 文件完整线上地址，自动从 URL 提取后缀判定类型                 |
| `fileName`     | `string`           | 否   | `''`    | 文件名，主要用于无 `ossId` 时的下载命名和后缀识别             |
| `ossId`        | `string \| number` | 否   | `''`    | OSS 文件 ID，预览时优先通过此 ID 鉴权下载，避免直连 CORS 问题 |
| `isDialog`     | `boolean`          | 否   | `true`  | 是否使用 `el-dialog` 包裹；设为 `false` 时直接内嵌渲染        |
| `modelValue`   | `boolean`          | 否   | `false` | `isDialog=true` 时生效，控制弹窗显隐                          |
| `showDownload` | `boolean`          | 否   | `true`  | 是否在弹窗底部显示下载按钮                                    |

> **注意**：`FileViewer` 会把 `fileUrl`、`ossId`、`ext` 统一传给子预览器；图片、PDF、Excel、Word 都遵循同一套入参规范。

## 基本用法

### 直接在弹窗中使用

参考 `src/views/userCenter/productManage/PdfPreviewDialog.vue`：

```vue
<template>
  <el-dialog v-model="visible" title="PDF 预览" width="900px" :close-on-click-modal="false" destroy-on-close @closed="handleClosed">
    <div class="pdf-preview-body">
      <FileViewer :file-url="fileUrl" />
    </div>
    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import FileViewer from '@/components/FileViewer/index.vue';

interface Props {
  modelValue: boolean;
  fileUrl?: string;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  fileUrl: 'https://example.com/sample.pdf'
});

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
});

function handleClosed() {
  emit('update:modelValue', false);
}
</script>

<style scoped lang="scss">
.pdf-preview-body {
  height: 70vh;
  min-height: 500px;
  overflow: hidden;
}
</style>
```

### 在父组件中调用

```vue
<template>
  <div>
    <el-button @click="openPreview">预览文件</el-button>
    <PdfPreviewDialog v-model="previewVisible" :file-url="currentFileUrl" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import PdfPreviewDialog from './PdfPreviewDialog.vue';

const previewVisible = ref(false);
const currentFileUrl = ref('https://example.com/document.pdf');

const openPreview = () => {
  previewVisible.value = true;
};
</script>
```

### 配合 OSS 鉴权（Excel / Word / 图片）

```vue
<FileViewer file-url="https://oss.example.com/report.xlsx" :oss-id="ossFileId" />
<FileViewer file-url="https://oss.example.com/photo.png" :oss-id="ossFileId" />
```

### 图片预览

图片类型会自动路由到 `ImageViewer`，支持 `jpg / jpeg / png / gif / bmp / webp / svg`，使用方式和其他类型一致：

```vue
<FileViewer :file-url="imageUrl" :oss-id="imageOssId" />
```

## 子组件一览

```
FileViewer/
├── index.vue                  # 入口，根据后缀自动路由
├── components/
│   ├── PdfViewer.vue          # PDF 预览（pdfjs-dist Canvas 渲染）
│   ├── ExcelViewer.vue        # Excel 预览（LuckyExcel + Luckysheet）
│   ├── DocxViewer.vue         # Word 预览（docx-preview）
│   ├── ImageViewer.vue        # 图片预览（el-image + OSS 二进制拉取）
│   └── FallbackViewer.vue     # 不支持格式的兜底提示
└── README.md
```

## 依赖

| 依赖                    | 用途                                  |
| ----------------------- | ------------------------------------- |
| `pdfjs-dist`            | PDF 渲染引擎                          |
| `docx-preview`          | Word (.docx) 渲染                     |
| `@file-viewer/doc`      | 老版 Word (.doc / OLE2) 本地解析预览  |
| `xlsx` (SheetJS)        | 老版 Excel (.xls) 转 xlsx             |
| LuckyExcel + Luckysheet | Excel 渲染（通过 CDN / 静态资源引入） |

## 注意事项

1. **跨域**：PDF 直链需目标服务器允许跨域，否则 pdfjs-dist 无法加载；Excel / Word / 图片都优先走 OSS 鉴权接口下载。
2. **容器高度**：父容器需有明确高度（如 `height: 70vh`），否则预览内容可能无法正常滚动。
3. **`destroy-on-close`**：建议弹窗设置此属性，关闭后销毁重建，避免复用时的状态残留。
4. **老版 `.doc`**：使用 `@file-viewer/doc` 在浏览器内解析 OLE2 格式；复杂排版/嵌入对象可能有损，必要时仍可下载查看。
5. **图片预览**：支持通过 `fileUrl` 直接展示，也支持通过 `ossId` 拉取二进制后生成本地预览地址，和其它类型传参保持一致。
