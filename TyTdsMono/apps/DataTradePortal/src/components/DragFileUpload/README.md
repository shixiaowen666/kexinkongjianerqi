# DragFileUpload 拖拽单文件上传

统一的单文件上传组件：空态是一块 632×162 的拖拽区，上传成功后收成「文件卡片 + 重新上传」两段结构，卡片内含文件图标、文件名（可点击预览）、文件大小、删除按钮和上传进度。

组件位于 `src/components/DragFileUpload/`，通过 `unplugin-vue-components` 自动注册，**无需 import**，模板里直接写 `<drag-file-upload />` 即可。

## 基础用法

`v-model` 绑定的是后端返回的 **ossId**，即表单最终提交的值。

```vue
<el-form-item label="业务功能证明材料：" prop="supDocOssId">
  <drag-file-upload v-model="form.supDocOssId" :file-type="['doc', 'docx', 'pdf']" />
</el-form-item>
```

## 编辑态回显

新增时组件自己知道文件名和大小；编辑时这些信息只能来自后端，用 `file-name` / `file-url` 传入：

```vue
<drag-file-upload
  v-model="form.supDocOssId"
  :file-type="['doc', 'docx', 'pdf']"
  :file-name="form.supportingDocumentsFilename"
  :file-url="form.supDocOssIdFileUrl"
  @uploaded="handleUploaded"
  @removed="handleRemoved"
/>
```

未传 `file-url` 时，组件会用 `ossId` 拼 `/resource/oss/download/{ossId}` 作为预览地址。

## 自定义上传接口

默认走公共 OSS 上传 `/resource/oss/upload`；业务有专用接口时用 `action` 覆盖（要求返回结构一致，见下文）：

```vue
<script lang="ts" setup>
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';

const csrUploadUrl = import.meta.env.VITE_APP_BASE_API + '/basic-support/connConnector/uploadCsr';

const handleCsrUploaded = (data: DragFileUploadResult) => {
  form.certFileUrl = data.url || '';
};
</script>

<template>
  <drag-file-upload v-model="form.csrOssId" :file-type="['csr', 'pem']" :action="csrUploadUrl" @uploaded="handleCsrUploaded" />
</template>
```

## Props

- `modelValue` / `v-model`：`string`，默认 `''`。绑定 ossId，删除时置空。
- `fileType`：`string[]`，默认 `['doc', 'docx', 'pdf', 'csr']`。允许的后缀（不带点），同时决定 `accept` 与提示文案。
- `fileSize`：`number`，默认 `10`。单文件大小上限（MB），超出时拦截并提示。
- `fileName`：`string`，默认 `''`。编辑态回显文件名。
- `fileUrl`：`string`，默认 `''`。编辑态回显预览地址。
- `action`：`string`，默认 `''`（即公共 OSS 上传接口）。自定义上传地址。
- `dragText`：`string`，默认 `'点击或将文件拖拽到这里上传'`。拖拽区主文案。
- `disabled`：`boolean`，默认 `false`。禁用上传与删除。

## Events

- `uploaded`：上传成功，回调参数为后端 `data`（`DragFileUploadResult`：`fileName` / `url` / `ossId`）。
- `removed`：点击删除后触发，无参数。父级需要在此清空自己维护的文件名、预览地址等字段。

## 接口约定

上传接口返回结构必须是：

```json
{
  "code": 200,
  "msg": "操作成功",
  "data": { "ossId": "1234567890", "fileName": "xxx.pdf", "url": "https://.../xxx.pdf" }
}
```

`code !== 200` 时组件会弹出 `msg` 并回退到未上传状态。若后端额外返回 `fileSize`（或 `size`，单位字节），组件会优先采用它展示大小。

## 注意事项

- **删除不调用 OSS 删除接口**，只清空表单引用，避免表单未提交就销毁线上文件。真正的文件清理由后端处理。
- 编辑态回显时**拿不到文件大小**，后端未返回 `fileSize` 时大小一行不显示，这是预期行为。
- 表单里 label 会垂直居中，与高度较大的上传区不匹配。父级需给 `el-form-item` 加上顶部对齐样式，例如：

  ```scss
  .upload-form-item {
    align-items: flex-start;

    :deep(.el-form-item__label) {
      align-items: flex-start;
      height: auto;
      padding-top: 0;
    }
  }
  ```

- 组件最大宽度固定 632px，需要更宽时在外层容器上覆盖 `.drag-file-upload` 的 `max-width`。
- 只支持单文件。多文件场景请使用 `src/components/FileUpload`。
