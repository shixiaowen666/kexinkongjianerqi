# DragFileUpload 拖拽文件上传

统一的拖拽上传组件：空态是一块 632×162 的拖拽区，上传成功后展示「文件卡片」；支持单文件与多文件。

组件位于 `src/components/DragFileUpload/`，通过 `unplugin-vue-components` 自动注册，**无需 import**，模板里直接写 `<drag-file-upload />` 即可。

## 基础用法（单文件，默认）

`v-model` 绑定的是后端返回的 **ossId**。`limit` 默认为 `1`，行为与旧版单文件一致。

```vue
<el-form-item label="业务功能证明材料：" prop="supDocOssId">
  <drag-file-upload v-model="form.supDocOssId" :file-type="['doc', 'docx', 'pdf']" />
</el-form-item>
```

## 多文件用法

设置 `limit > 1` 即可多选上传。此时 `v-model` 为逗号分隔的多个 ossId。

```vue
<drag-file-upload
  v-model="form.attachment"
  :limit="10"
  :file-type="['doc', 'docx', 'pdf']"
  :file-name="form.attachmentName"
  :file-url="form.attachmentUrls"
  @uploaded="handleUploaded"
  @removed="handleRemoved"
/>
```

## 编辑态回显

新增时组件自己知道文件名和大小；编辑时用 `file-name` / `file-url` 传入（多文件用逗号分隔，与 ossId 顺序对应）：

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

## Props

- `modelValue` / `v-model`：`string`，默认 `''`。绑定 ossId；多文件为逗号分隔。
- `limit`：`number`，默认 `1`。最多上传个数；`>1` 时开启多选。
- `fileType`：`string[]`，默认 `['doc', 'docx', 'pdf', 'csr']`。
- `fileSize`：`number`，默认 `10`。单文件大小上限（MB）。
- `fileName`：`string`，默认 `''`。编辑态回显文件名（多文件逗号分隔）。
- `fileUrl`：`string`，默认 `''`。编辑态回显预览地址（多文件逗号分隔）。
- `action`：`string`，默认 `''`（公共 OSS 上传接口）。
- `dragText`：`string`，默认 `'点击或将文件拖拽到这里上传'`。
- `disabled`：`boolean`，默认 `false`。
- `autoUpload`：`boolean`，默认 `true`。为 `false` 时不请求 OSS，选择文件后通过 `file-change` 回传原始 `File`（业务自行提交）。

## 仅选文件、不自动上传 OSS

默认仍会走 OSS 上传；只有显式关闭自动上传时行为才变化，**不影响现有页面**。

```vue
<drag-file-upload
  :auto-upload="false"
  :file-type="['xlsx']"
  :file-size="10"
  drag-text="点击或拖拽文件到此处上传"
  @file-change="onFilePicked"
  @removed="onFileRemoved"
/>
```

## Events

- `uploaded`：单个文件上传成功，回调 `DragFileUploadResult`。
- `removed`：删除时触发；参数为被删文件信息（可选）。父级可据此同步自己维护的文件名等字段。
- `file-change`：`autoUpload=false` 时选择文件触发，回传原始 `File`。

## 注意事项

- **删除不调用 OSS 删除接口**，只清空表单引用。
- 单文件模式下再次上传为「重新上传」（替换）；多文件模式下为「继续添加」，达到上限后隐藏上传区。
- 组件最大宽度固定 632px，需要更宽时在外层覆盖 `.drag-file-upload` 的 `max-width`。
