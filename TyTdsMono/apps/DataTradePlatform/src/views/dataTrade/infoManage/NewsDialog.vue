<!--
  标题：         NewsDialog.vue
  功能：         新闻新增 / 编辑 / 详情弹窗
  说明：         同一弹窗按 mode 切换可编辑与只读
  当前版本：     1.1
  创建信息：     Created by 黄斌斌
  修改记录：
  修改人：        黄斌斌
    -  2026-08-04：附件改用 DragFileUpload 公共组件
    -  2026-08-04：附件支持多文件（limit=10）
-->
<template>
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="680px"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="add-news-dialog"
    @closed="resetForm"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="isView ? undefined : formRules"
      label-width="88px"
      label-position="left"
      class="add-news-form"
      :class="{ 'is-view': isView }"
    >
      <el-form-item label="新闻标题" prop="newsTitle">
        <el-input v-model="form.newsTitle" placeholder="请输入新闻标题" maxlength="100" clearable :disabled="isView" />
      </el-form-item>

      <el-form-item label="作者" prop="author">
        <el-input v-model="form.author" placeholder="请输入作者" maxlength="50" clearable :disabled="isView" />
      </el-form-item>

      <el-form-item label="类别" prop="category">
        <el-select v-model="form.category" placeholder="请选择类别" clearable class="category-select" :disabled="isView">
          <el-option v-for="item in props.options" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>

      <el-form-item label="正文内容" prop="newsContent">
        <div class="editor-wrap">
          <Editor v-model="form.newsContent" :read-only="isView" />
        </div>
      </el-form-item>

      <el-form-item label="封面图片" prop="coverImg">
        <div class="cover-upload-wrap">
          <el-upload
            v-model:file-list="imageFileList"
            class="media-uploader"
            :class="{ 'is-full': isView || imageFileList.length >= imageLimit }"
            list-type="picture-card"
            :action="uploadFileUrl"
            :headers="headers"
            accept="image/*"
            :limit="imageLimit"
            :disabled="isView"
            :before-upload="beforeImageUpload"
            :on-success="handleImageSuccess"
            :on-remove="handleImageRemove"
            :on-preview="handleImagePreview"
            :on-exceed="() => ElMessage.warning(`最多上传 ${imageLimit} 张图片`)"
          >
            <div class="upload-trigger">
              <el-icon><Plus /></el-icon>
              <span class="upload-text">上传图片</span>
            </div>
          </el-upload>
          <div class="cover-upload-tip">支持图片格式，大小不超过 {{ imageMaxSizeMb }}MB</div>
        </div>
      </el-form-item>

      <el-form-item label="附件" prop="attachment">
        <drag-file-upload
          v-model="form.attachment"
          :limit="10"
          :file-type="['doc', 'docx', 'pdf']"
          :file-size="10"
          :file-name="attachmentFileName"
          :file-url="attachmentFileUrl"
          :disabled="isView"
          drag-text="点击或将文件拖拽到这里上传"
          @uploaded="handleAttachmentUploaded"
          @removed="handleAttachmentRemoved"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <template v-if="isView">
          <el-button type="primary" @click="handleClose">关闭</el-button>
        </template>
        <template v-else>
          <el-button type="primary" plain :disabled="submitLoading" @click="handleClose">取消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="handleSubmit">提交</el-button>
        </template>
      </div>
    </template>

    <el-image-viewer
      v-if="coverPreviewVisible"
      :url-list="coverPreviewUrlList"
      teleported
      @close="coverPreviewVisible = false"
    />
  </el-dialog>
</template>

<script lang="ts" setup name="AddNewsDialog">
import { computed, nextTick, reactive, ref } from 'vue';
import { ElMessage, type FormInstance, type FormRules, type UploadProps, type UploadUserFile } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { globalHeaders } from '@/utils/request';
import { addDataTradeNews, getDataTradeNewsDetail, updateDataTradeNews } from '@/api/dataTrade/infoManage';
import type { NewsFileItem, NewsFormData, TableRow } from '@/api/dataTrade/infoManage/types';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';
import Editor from '@/components/Editor/index.vue';

export type NewsDialogMode = 'add' | 'edit' | 'view';

export interface AddNewsForm extends NewsFormData {
  newsContent: string;
  author: string;
  /** 封面图 ossId */
  coverImg: string;
  /** 附件 ossId，多个用逗号拼接 */
  attachment: string;
  attachmentName: string;
}

const props = defineProps<{
  options: Record<string, any>;
}>();

const imageLimit = 1;
/** 封面图片大小上限（MB） */
const imageMaxSizeMb = 5;

const emit = defineEmits<{ success: [] }>();

const visible = ref(false);
const mode = ref<NewsDialogMode>('add');
const isEdit = computed(() => mode.value === 'edit');
const isView = computed(() => mode.value === 'view');
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const imageFileList = ref<UploadUserFile[]>([]);
/** 封面图放大预览 */
const coverPreviewVisible = ref(false);
const coverPreviewUrlList = ref<string[]>([]);
/** 附件回显文件名 / 预览地址 */
const attachmentFileName = ref('');
const attachmentFileUrl = ref('');
const uploadFileUrl = import.meta.env.VITE_APP_BASE_API + '/resource/oss/upload';
const headers = ref(globalHeaders());
const dialogTitle = computed(() => {
  if (mode.value === 'view') return '新闻详情';
  if (mode.value === 'edit') return '编辑新闻';
  return '新增新闻';
});
const createForm = (): AddNewsForm => ({
  infoId: undefined,
  newsTitle: '',
  author: '',
  category: '',
  coverImg: '',
  attachment: '',
  attachmentName: '',
  newsContent: ''
});

const form = reactive<AddNewsForm>(createForm());

const formRules: FormRules<AddNewsForm> = {
  newsTitle: [{ required: true, message: '请输入新闻标题', trigger: 'blur' }],
  category: [{ required: true, message: '请选择类别', trigger: 'change' }]
};

/** 用详情返回的文件列表回显封面上传组件 */
const mapFileItemsToUploadList = (list: NewsFileItem[] = []): UploadUserFile[] => {
  return list
    .filter((item) => item.ossId || item.fileUrl)
    .map((item, index) => ({
      name: item.fileName || `文件${index + 1}`,
      url: item.fileUrl || '',
      status: 'success',
      uid: Date.now() + index
    }));
};

const fillForm = (data: NewsFormData & { content?: string; images?: string | string[] }) => {
  const coverImg = data.coverImg || (Array.isArray(data.images) ? data.images[0] : data.images) || '';
  const attachmentList = data.attachmentList || [];
  const attachmentFromList = attachmentList
    .map((item) => (item.ossId != null ? String(item.ossId) : ''))
    .filter(Boolean)
    .join(',');
  const attachment = data.attachment || attachmentFromList;
  const attachmentName =
    data.attachmentName ||
    attachmentList
      .map((item) => item.fileName)
      .filter(Boolean)
      .join(',');
  // 兼容详情字段 newsContent / content
  const newsContent = data.newsContent || data.content || '';

  Object.assign(form, {
    infoId: data.infoId,
    newsTitle: data.newsTitle || '',
    author: data.author || '',
    category: data.category || '',
    newsContent,
    coverImg,
    attachment,
    attachmentName
  });

  attachmentFileName.value = attachmentName;
  attachmentFileUrl.value = attachmentList
    .map((item) => item.fileUrl || '')
    .filter(Boolean)
    .join(',');

  // 封面图回显：优先 coverImgList，其次 coverImgFileUrl
  if (data.coverImgList?.length) {
    imageFileList.value = mapFileItemsToUploadList(data.coverImgList);
  } else if (data.coverImgFileUrl) {
    imageFileList.value = [
      {
        name: data.coverImgFileName || '封面图',
        url: data.coverImgFileUrl,
        status: 'success',
        uid: Date.now()
      }
    ];
  } else {
    imageFileList.value = [];
  }
};

// 重置表单
const resetForm = () => {
  mode.value = 'add';
  Object.assign(form, createForm());
  imageFileList.value = [];
  attachmentFileName.value = '';
  attachmentFileUrl.value = '';
  nextTick(() => formRef.value?.clearValidate());
};

/**
 * 打开弹窗
 * @param row 列表行，新增时可不传
 * @param openMode add | edit | view，默认有 row 为 edit，无 row 为 add
 */
const open = async (row?: TableRow, openMode?: NewsDialogMode) => {
  resetForm();
  mode.value = openMode || (row?.infoId ? 'edit' : 'add');
  visible.value = true;
  if (!row?.infoId) return;

  // 等弹窗与 Editor 挂载后再回填，避免富文本内容丢失
  await nextTick();
  try {
    const res = await getDataTradeNewsDetail(row.infoId);
    const detail = (res as { data?: NewsFormData }).data ?? (res as unknown as NewsFormData);
    fillForm({
      ...detail,
      infoId: detail.infoId || row.infoId,
      newsTitle: detail.newsTitle || row.newsTitle,
      category: detail.category || row.category || ''
    });
  } catch {
    fillForm({
      infoId: row.infoId,
      newsTitle: row.newsTitle,
      author: row.author,
      category: row.category || ''
    });
  }
};

// 关闭
const handleClose = () => {
  visible.value = false;
};

const beforeImageUpload: UploadProps['beforeUpload'] = (file) => {
  if (isView.value) return false;
  const isImage = file.type.startsWith('image/');
  const isWithinLimit = file.size / 1024 / 1024 <= imageMaxSizeMb;
  if (!isImage) {
    ElMessage.error('只能上传图片文件');
    return false;
  }
  if (!isWithinLimit) {
    ElMessage.error(`图片大小不能超过 ${imageMaxSizeMb}MB`);
    return false;
  }
  return true;
};

// 图片上传成功
const handleImageSuccess: UploadProps['onSuccess'] = (res, uploadFile) => {
  if (res.code !== 200) {
    ElMessage.error(res.msg || '图片上传失败');
    imageFileList.value = imageFileList.value.filter((item) => item.uid !== uploadFile.uid);
    return;
  }
  uploadFile.url = res.data.url;
  form.coverImg = res.data.ossId || '';
};

/** 封面图点击放大预览 */
const handleImagePreview: UploadProps['onPreview'] = (uploadFile) => {
  const url = uploadFile.url || (uploadFile.raw ? URL.createObjectURL(uploadFile.raw) : '');
  if (!url) {
    ElMessage.warning('暂无可预览的图片');
    return;
  }
  coverPreviewUrlList.value = [url];
  coverPreviewVisible.value = true;
};

// 图片删除
const handleImageRemove: UploadProps['onRemove'] = () => {
  if (isView.value) return false;
  form.coverImg = '';
};

/** 附件上传成功：同步文件名列表 */
const handleAttachmentUploaded = (data: DragFileUploadResult) => {
  const names = form.attachmentName ? form.attachmentName.split(',').filter(Boolean) : [];
  if (data.fileName) {
    names.push(data.fileName);
  }
  form.attachmentName = names.join(',');
  attachmentFileName.value = form.attachmentName;
  const urls = attachmentFileUrl.value ? attachmentFileUrl.value.split(',').filter(Boolean) : [];
  if (data.url) {
    urls.push(data.url);
  }
  attachmentFileUrl.value = urls.join(',');
};

/** 附件删除：同步文件名列表 */
const handleAttachmentRemoved = (data?: DragFileUploadResult) => {
  if (!form.attachment) {
    form.attachmentName = '';
    attachmentFileName.value = '';
    attachmentFileUrl.value = '';
    return;
  }
  if (!data) return;
  if (data.fileName) {
    form.attachmentName = form.attachmentName
      .split(',')
      .filter(Boolean)
      .filter((name) => name !== data.fileName)
      .join(',');
    attachmentFileName.value = form.attachmentName;
  }
  if (data.url) {
    attachmentFileUrl.value = attachmentFileUrl.value
      .split(',')
      .filter(Boolean)
      .filter((url) => url !== data.url)
      .join(',');
  }
};

const handleSubmit = async () => {
  if (isView.value || !formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  submitLoading.value = true;
  try {
    if (isEdit.value) {
      await updateDataTradeNews({ ...form });
      ElMessage.success('编辑成功');
    } else {
      await addDataTradeNews({ ...form });
      ElMessage.success('提交成功');
    }
    emit('success');
    visible.value = false;
  } finally {
    submitLoading.value = false;
  }
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.add-news-form {
  :deep(.el-form-item) {
    margin-bottom: 20px;
  }

  :deep(.el-form-item__label) {
    padding-right: 12px;
    color: #333;
    font-size: 14px;
    font-weight: 400;
    line-height: 34px;
    justify-content: flex-start;
    white-space: nowrap;
  }

  :deep(.el-form-item.is-required:not(.is-no-asterisk) > .el-form-item__label::before) {
    color: #f56c6c;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: 34px;
    background: #f7f8fa;
    border-radius: 4px;
    box-shadow: none;
  }

  :deep(.el-input__wrapper:hover),
  :deep(.el-select__wrapper:hover) {
    box-shadow: none;
  }

  :deep(.el-input__wrapper.is-focus),
  :deep(.el-select__wrapper.is-focused) {
    box-shadow: 0 0 0 1px var(--el-color-primary) inset;
  }

  &.is-view {
    :deep(.el-upload-list__item-status-label),
    :deep(.el-upload-list__item .el-icon--close),
    :deep(.el-upload-list__item-delete) {
      display: none !important;
    }
  }
}

.category-select {
  width: 100%;
}

.editor-wrap {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  overflow: hidden;

  :deep(.editor),
  :deep(.ql-toolbar.ql-snow),
  :deep(.ql-container.ql-snow) {
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
  }

  :deep(.ql-toolbar.ql-snow) {
    display: flex;
    flex-wrap: wrap;
  }

  :deep(.ql-editor) {
    word-break: break-word;
    overflow-wrap: anywhere;
  }

  :deep(.ql-editor img),
  :deep(.ql-editor video) {
    max-width: 100%;
    height: auto;
  }
}

.cover-upload-wrap {
  width: 100%;
}

.cover-upload-tip {
  margin-top: 8px;
  font-size: 12px;
  line-height: 18px;
  color: #909399;
}

.media-uploader {
  :deep(.el-upload--picture-card) {
    width: 104px;
    height: 104px;
    border: 1px dashed #dcdfe6;
    border-radius: 4px;
    background: #f7f8fa;
  }

  :deep(.el-upload-list--picture-card .el-upload-list__item) {
    width: 104px;
    height: 104px;
    border-radius: 4px;
  }

  // 隐藏 Element Plus 聚焦时的「按 Delete 键可删除」提示
  :deep(.el-icon--close-tip) {
    display: none !important;
  }

  &.is-full :deep(.el-upload--picture-card) {
    display: none;
  }
}

.upload-trigger {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 100%;
  color: #909399;

  .el-icon {
    font-size: 22px;
  }

  .upload-text {
    font-size: 12px;
    line-height: 1;
    color: #909399;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 16px;

  :deep(.el-button) {
    min-width: 88px;
    height: 36px;
    margin-left: 0;
  }
}
</style>

<style lang="scss">
.add-news-dialog.el-dialog {
  border-radius: 8px;
  overflow: hidden;

  .el-dialog__header {
    margin-right: 0;
    padding: 16px 24px;
    border-bottom: 1px solid #eef2f7;
  }

  .el-dialog__title {
    color: #333;
    font-size: 16px;
    font-weight: 600;
  }

  .el-dialog__body {
    padding: 20px 24px 8px;
    max-height: 60vh;
    overflow-y: auto;
  }

  .el-dialog__footer {
    padding: 12px 24px 20px;
    border-top: none;
  }
}
</style>
