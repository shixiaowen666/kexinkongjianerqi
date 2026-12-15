# FilePreview 文件预览

通用文件预览组件，支持 **PDF**、**DOCX**、**图片（png/jpg/gif/webp 等）** 在线预览与下载。优先通过 OSS ID 鉴权下载后在本地渲染，不依赖微软 Office Online，适合内网 / 带鉴权的文件地址。

## 文件结构

```
FilePreview/
├── index.vue                         # 预览主组件
├── types/
│   └── filePreviewTypes.ts           # 预览模式与 Props 类型
├── utils/
│   └── filePreviewHelper.ts          # 类型识别、MIME、尺寸规范化
└── README.md                         # 使用说明（本文件）
```

## 功能特性

- **PDF 预览**：鉴权拉取文件后转为 Blob，iframe 内预览
- **DOCX 预览**：本地渲染（`docx-preview`），无需公网可访问 URL
- **图片预览**：支持 png / jpg / jpeg / gif / webp / bmp / svg
- **下载**：有 `ossId` 时走 `/resource/oss/download/{ossId}`；否则使用 `fileUrl` 打开/下载
- **可配置**：标题、是否显示下载、高度、背景色、空态文案、卡片外壳等
- **对外方法**：`reload()` 重新加载预览，`download()` 触发下载

## 支持格式

| 格式 | 预览 | 说明 |
|------|------|------|
| `.pdf` | ✅ | iframe 本地预览 |
| `.docx` | ✅ | 浏览器本地渲染 |
| `.png` / `.jpg` / `.jpeg` / `.gif` / `.webp` 等 | ✅ | `<img>` 本地预览 |
| `.doc` | ❌ | 提示下载后查看 |
| 其他 | ❌ | 提示下载后查看 |

## Props

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `title` | `string` | `'文件预览'` | 区域标题 |
| `showTitle` | `boolean` | `true` | 是否展示标题栏 |
| `showDownload` | `boolean` | `true` | 是否展示下载按钮 |
| `fileName` | `string` | `''` | 文件名（判断类型、下载命名） |
| `fileUrl` | `string` | `''` | 文件访问地址（如 `fileUrlOssIdFileUrl`） |
| `ossId` | `string \| number` | `''` | OSS ID，优先鉴权下载 |
| `height` | `number \| string` | `720` | 预览区高度（数字按 px） |
| `minHeight` | `number \| string` | `640` | 预览区最小高度 |
| `background` | `string` | `'#f3f4f5'` | 预览背景色 |
| `emptyText` | `string` | `'暂无文件预览'` | 无文件时文案 |
| `unsupportedText` | `string` | `'当前文件格式暂不支持在线预览，请下载后查看'` | 不支持预览时文案 |
| `autoLoad` | `boolean` | `true` | `fileUrl` / `ossId` 变化时自动加载 |
| `card` | `boolean` | `true` | 是否使用白底圆角卡片外壳 |

## Events

| 事件 | 参数 | 说明 |
|------|------|------|
| `loaded` | - | 预览加载成功 |
| `error` | `message: string` | 预览加载失败 |

## 暴露方法（ref）

| 方法 | 说明 |
|------|------|
| `reload()` | 重新加载预览 |
| `download()` | 触发下载 |

## 基础用法

```vue
<template>
  <FilePreview
    title="合同正文预览"
    :file-name="detail.fileName"
    :file-url="detail.fileUrl"
    :oss-id="detail.fileUrlOssId"
    background="#f3f4f5"
    empty-text="暂无合同正文预览"
  />
</template>

<script setup lang="ts">
import FilePreview from '@/components/FilePreview/index.vue';
</script>
```

## 仅预览、隐藏下载

```vue
<FilePreview
  title="附件预览"
  :file-name="fileName"
  :file-url="fileUrl"
  :oss-id="ossId"
  :show-download="false"
/>
```

## 自定义高度 / 无卡片外壳

```vue
<FilePreview
  :show-title="false"
  :card="false"
  :height="500"
  :min-height="400"
  :file-name="fileName"
  :oss-id="ossId"
  background="#fff"
/>
```

## 手动控制加载

```vue
<template>
  <FilePreview
    ref="previewRef"
    :auto-load="false"
    :file-name="fileName"
    :oss-id="ossId"
  />
  <el-button @click="previewRef?.reload()">重新预览</el-button>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import FilePreview from '@/components/FilePreview/index.vue';

const previewRef = ref<InstanceType<typeof FilePreview>>();
</script>
```

## 使用注意

1. **优先传 `ossId`**：内网或鉴权文件建议传 OSS ID，组件会带登录态请求下载接口再预览。
2. **`fileName` 建议同时传入**：用于正确识别 PDF / DOCX；仅 URL 时依赖路径后缀判断。
3. **DOCX 依赖 CDN**：首次渲染会从 `esm.sh` 加载 `docx-preview`，需保证运行环境可访问该 CDN（或后续改为本地依赖）。
4. **老版 `.doc`**：无法本地预览，会展示不支持提示，可引导用户下载。

## 业务接入示例

合同模板详情页：

```vue
<FilePreview
  title="合同正文预览"
  :file-name="detail.fileName === '-' ? '' : detail.fileName"
  :file-url="detail.fileUrl"
  :oss-id="detail.fileUrlOssId"
  empty-text="暂无合同正文预览"
  unsupported-text="当前文件格式（如 .doc）暂不支持在线预览，请下载后查看"
  background="#f3f4f5"
/>
```

其中 `fileUrl` 一般取接口返回的 `fileUrlOssIdFileUrl`（OSS 访问地址）。
