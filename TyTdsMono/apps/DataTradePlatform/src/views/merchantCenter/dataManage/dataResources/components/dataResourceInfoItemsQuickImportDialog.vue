<!--
  标题：         dataResourceInfoItemsQuickImportDialog.vue
  功能：         数据资源登记表单 - 信息项快捷导入弹窗
  说明：         复制粘贴（逗号分隔字段名，类型统一 STRING）/ 文件导入（仅 .json）
  当前版本：     1.0
  创建人：       yaolei
  创建信息：     Created on 2026-12-04
-->
<template>
  <el-dialog
    v-model="visible"
    width="640px"
    class="info-items-quick-import-dialog"
    align-center
    :close-on-click-modal="false"
    destroy-on-close
    @closed="handleClosed"
  >
    <template #header>
      <div class="dialog-title">
        <span class="dialog-title__bar"></span>
        <span>快捷导入</span>
      </div>
    </template>

    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="import-form">
      <el-form-item label="导入方式" prop="mode">
        <el-radio-group v-model="form.mode">
          <el-radio label="paste">复制粘贴</el-radio>
          <el-radio label="file">文件导入</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item v-if="form.mode === 'paste'" prop="pasteText" class="paste-form-item">
        <div class="paste-tip">
          <span class="paste-tip__star">*</span>
          <span class="paste-tip__text">仅支持,分隔</span>
        </div>
        <el-input v-model="form.pasteText" type="textarea" :rows="8" placeholder="请输入..." />
      </el-form-item>

      <el-form-item v-else class="file-form-item">
        <div class="upload-area">
          <drag-file-upload
            :auto-upload="false"
            :file-type="['json']"
            :file-size="10"
            drag-text="点击或拖拽文件到此处上传"
            @file-change="handleFileChange"
            @removed="handleFileRemoved"
          />
        </div>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="parsing" @click="handleConfirm">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="DataResourceInfoItemsQuickImportDialog">
import { reactive, ref, watch } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';

/** 与登记表单信息项行结构一致 */
export interface InfoItemImportRow {
  fieldName: string;
  fieldType: string;
  description: string;
}

const FIELD_TYPE_SET = new Set(['STRING', 'INTEGER', 'NUMBER', 'BOOLEAN', 'DATE']);

const emit = defineEmits<{
  confirm: [rows: InfoItemImportRow[]];
}>();

const visible = ref(false);
const parsing = ref(false);
const formRef = ref<FormInstance>();
const jsonFile = ref<File | null>(null);

const form = reactive({
  mode: 'paste' as 'paste' | 'file',
  pasteText: ''
});

const validatePasteText = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (form.mode !== 'paste') {
    callback();
    return;
  }
  if (!String(value || '').trim()) {
    callback(new Error('请输入'));
    return;
  }
  callback();
};

const rules: FormRules = {
  pasteText: [{ validator: validatePasteText, trigger: 'blur' }]
};

watch(
  () => form.mode,
  () => {
    formRef.value?.clearValidate();
  }
);

const normalizeFieldType = (raw: unknown) => {
  const type = String(raw ?? 'STRING').toUpperCase();
  return FIELD_TYPE_SET.has(type) ? type : 'STRING';
};

const parsePasteRows = (text: string): InfoItemImportRow[] =>
  text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((fieldName) => ({ fieldName, fieldType: 'STRING', description: '' }));

interface JsonImportItem {
  fieldName?: string;
  name?: string;
  type?: string;
  fieldType?: string;
  description?: string;
}

const parseJsonRows = (items: JsonImportItem[]): InfoItemImportRow[] => {
  const rows: InfoItemImportRow[] = [];
  items.forEach((item) => {
    const fieldName = String(item.fieldName ?? item.name ?? '').trim();
    if (!fieldName) return;
    rows.push({
      fieldName,
      fieldType: normalizeFieldType(item.type ?? item.fieldType),
      description: String(item.description ?? '').trim()
    });
  });
  if (!rows.length && items.length) {
    ElMessage.warning('JSON 中未解析到有效字段名称');
  }
  return rows;
};

const readFileAsText = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('read failed'));
    reader.readAsText(file, 'UTF-8');
  });

const handleFileChange = (file: File) => {
  jsonFile.value = file;
};

const handleFileRemoved = () => {
  jsonFile.value = null;
};

const open = () => {
  form.mode = 'paste';
  form.pasteText = '';
  jsonFile.value = null;
  visible.value = true;
};

const handleConfirm = async () => {
  if (form.mode === 'file') {
    if (!jsonFile.value) {
      ElMessage.warning('请上传 JSON 文件');
      return;
    }
    parsing.value = true;
    try {
      const text = await readFileAsText(jsonFile.value);
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        ElMessage.error('JSON 格式不正确');
        return;
      }
      if (!Array.isArray(parsed)) {
        ElMessage.error('JSON 须为数组格式');
        return;
      }
      const rows = parseJsonRows(parsed as JsonImportItem[]);
      if (!rows.length) return;
      emit('confirm', rows);
      visible.value = false;
    } finally {
      parsing.value = false;
    }
    return;
  }

  formRef.value?.validate(async (valid) => {
    if (!valid) return;
    parsing.value = true;
    try {
      const rows = parsePasteRows(form.pasteText);
      if (!rows.length) {
        ElMessage.warning('未解析到有效字段名称');
        return;
      }
      emit('confirm', rows);
      visible.value = false;
    } finally {
      parsing.value = false;
    }
  });
};

const handleClosed = () => {
  form.mode = 'paste';
  form.pasteText = '';
  jsonFile.value = null;
  formRef.value?.clearValidate();
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.dialog-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #111827;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}

.dialog-title__bar {
  width: 3px;
  height: 16px;
  background: #177fff;
  border-radius: 1px;
}

.import-form {
  padding: 0 4px;

  :deep(.el-form-item__label) {
    padding-bottom: 4px;
    line-height: 22px;
    color: #606266;
  }
}

.paste-form-item,
.file-form-item {
  :deep(.el-form-item__label) {
    display: none;
  }
}

.paste-tip {
  margin-bottom: 8px;
  font-size: 14px;
  line-height: 22px;

  &__star {
    color: #f56c6c;
    margin-right: 2px;
  }

  &__text {
    color: #606266;
  }
}

.upload-area {
  width: 100%;

  :deep(.drag-file-upload) {
    max-width: 100%;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;

  :deep(.el-button) {
    min-width: 88px;
    height: 36px;
    margin-left: 0;
  }
}
</style>
