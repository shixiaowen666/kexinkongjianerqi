<!--
  标题: ContentFormDialog.vue
  功能: 专区内容表单弹窗
  说明: 支持编辑和新建专区内容
  当前版本: 1.1
  开发信息: Created by 李春雷 2026-07-17
  接口对接人：  李春雷
  修改记录:
    - 2026-09-11：字段删除 yaolei
    - 2026-11-10：背景图改用公共 DragFileUpload，保留原提交/回显逻辑 yaolei
-->
<template>
  <el-dialog
    v-model="visible"
    :title="isEdit ? '编辑专区' : '新建专区'"
    width="660px"
    append-to-body
    destroy-on-close
    class="zone-form-dialog"
    @closed="resetForm"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-position="left" label-width="88px" class="zone-form no-form-label-tooltip">
      <el-form-item label="专区标题" prop="zoneTitle">
        <el-input v-model="form.zoneTitle" placeholder="请输入专区标题" maxlength="50" />
      </el-form-item>

      <el-form-item label="专区描述" prop="zoneDesc" class="summary-item">
        <el-input v-model="form.zoneDesc" type="textarea" :rows="5" placeholder="请输入专区描述" maxlength="500" />
      </el-form-item>

      <el-form-item label="背景图" prop="backgroundUrl" class="thumbnail-item">
        <drag-file-upload
          v-model="form.backgroundUrl"
          :file-type="['png', 'jpg', 'jpeg', 'gif', 'webp']"
          :file-size="10"
          :file-name="backgroundFileName"
          :file-url="backgroundFileUrl"
          drag-text="点击或将文件拖拽到这里上传"
          @uploaded="handleBackgroundUploaded"
          @removed="handleBackgroundRemoved"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          {{ isEdit ? '确认' : '提交' }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup>
import { reactive, ref } from 'vue';
import { FormInstance, FormRules } from 'element-plus';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';

/** 创建空白专区表单 */
const createEmptyZoneForm = () => ({
  zoneId: undefined as number | undefined,
  zoneTitle: '',
  backgroundUrl: '',
  bannerUrl: '',
  sortOrder: 0,
  zoneDesc: ''
});

const emit = defineEmits<{ success: [data: Record<string, any>, isEdit: boolean] }>();

const visible = ref(false); // 弹窗是否可见

const submitting = ref(false); // 提交按钮是否禁用

const isEdit = ref(false); // 是否编辑

const formRef = ref<FormInstance>(); // 表单实例

const backgroundChanged = ref(false); // 背景图是否被修改
/** 回显文件名（编辑打开时用） */
const backgroundFileName = ref('');
/** 回显预览地址（编辑打开时列表返回的 URL） */
const backgroundFileUrl = ref('');

const form = reactive(createEmptyZoneForm()); // 专区表单数据

// 表单验证规则
const rules: FormRules = {
  zoneTitle: [{ required: true, message: '请输入专区标题', trigger: 'blur' }],
  zoneDesc: [{ required: true, message: '请输入专区描述', trigger: 'blur' }],
  backgroundUrl: [{ required: true, message: '请上传背景图', trigger: 'change' }]
};

/** 上传成功：写入 ossId，标记已改图 */
const handleBackgroundUploaded = (data: DragFileUploadResult) => {
  form.backgroundUrl = String(data.ossId ?? '');
  backgroundFileName.value = data.fileName || '背景图';
  backgroundFileUrl.value = data.url || '';
  backgroundChanged.value = true;
  formRef.value?.validateField('backgroundUrl').catch(() => undefined);
};

/** 删除文件：清空并标记已改图 */
const handleBackgroundRemoved = () => {
  form.backgroundUrl = '';
  backgroundFileName.value = '';
  backgroundFileUrl.value = '';
  backgroundChanged.value = true;
  formRef.value?.validateField('backgroundUrl').catch(() => undefined);
};

/** 清空背景图上传回显 */
const clearBackgroundUpload = () => {
  form.backgroundUrl = '';
  backgroundFileName.value = '';
  backgroundFileUrl.value = '';
  backgroundChanged.value = false;
};

// 重置表单
const resetForm = () => {
  Object.assign(form, createEmptyZoneForm());
  clearBackgroundUpload();
  formRef.value?.resetFields();
  isEdit.value = false;
};

// 打开弹窗
const open = (row?: Record<string, any>) => {
  if (row) {
    isEdit.value = true;
    const bg = row.backgroundUrl || '';
    Object.assign(form, {
      zoneId: row.zoneId,
      zoneTitle: row.zoneTitle,
      backgroundUrl: bg,
      bannerUrl: row.bannerUrl || '',
      sortOrder: row.sortOrder ?? 0,
      zoneDesc: row.zoneDesc || ''
    });
    // 编辑回显：fileUrl 用于预览，v-model 仍绑 backgroundUrl（可能是 URL 或 ossId）
    backgroundFileName.value = bg ? '背景图' : '';
    backgroundFileUrl.value = bg;
    backgroundChanged.value = false;
  } else {
    isEdit.value = false;
    Object.assign(form, createEmptyZoneForm());
    clearBackgroundUpload();
  }
  visible.value = true;
};

// 提交表单
const handleSubmit = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    const data = { ...form };
    // 编辑时若未重新上传图片，则不传对应字段
    if (isEdit.value && !backgroundChanged.value) {
      delete data.backgroundUrl;
    }
    emit('success', data, isEdit.value);
    visible.value = false;
  } finally {
    submitting.value = false;
  }
};

defineExpose({ open });
</script>
