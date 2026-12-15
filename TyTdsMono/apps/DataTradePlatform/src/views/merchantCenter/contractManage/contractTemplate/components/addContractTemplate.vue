<!--
  标题：         数商合同模版新增/编辑弹窗
  功能：         新增或更新数商侧合同模版
  说明：         表单字段与接口入参对齐（templateName/templateType）；转让合同走 DragFileUpload
  当前版本：     1.6
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：
  修改人：       郭旭东
    -  2026-07-15：对接 POST/PUT /data-trade/contractTemplateByDataProvided
    -  2026-07-15：文件走 OSS 上传；类型字典
    -  2026-07-15：移除年份、行业字段
    -  2026-07-15：弹窗样式与 TemplateFormDialog 保持一致
    -  2026-07-20：移除接口字段映射，表单字段对齐接口；补充关键功能注释
    -  2026-07-21：按规范迁入 components/addContractTemplate.vue
    -  2026-08-05：转让合同改用公共组件 DragFileUpload
    -  2026-10-15：弹窗内容左右留白改为等宽，上传区与输入框对齐
-->
<template>
  <!-- 新增/编辑弹窗：关闭时重置表单与上传状态 -->
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="800px"
    top="8vh"
    append-to-body
    destroy-on-close
    class="template-form-dialog"
    @closed="handleClosed"
  >
    <!-- 表单字段直接绑定接口入参字段，提交时不再二次映射 -->
    <el-form ref="formRef" :model="form" :rules="rules" label-width="110px" label-position="left" class="template-form no-form-label-tooltip">
      <!-- 编辑态展示系统编号，新增时由后端生成 -->
      <el-form-item v-if="mode === 'edit'" label="合同模板编号" prop="templateNo" class="field-form-item">
        <el-input v-model="form.templateNo" disabled placeholder="系统自动生成" />
      </el-form-item>
      <el-form-item label="合同名称" prop="templateName" class="field-form-item">
        <el-input v-model="form.templateName" clearable placeholder="请输入合同名称" />
      </el-form-item>
      <el-form-item label="类型" prop="templateType" class="field-form-item">
        <el-select v-model="form.templateType" clearable placeholder="请选择类型" filterable>
          <el-option v-for="item in dt_contract_template_type" :key="item.value" :label="item.label" :value="String(item.value)" />
        </el-select>
      </el-form-item>
      <!-- 转让合同：公共 DragFileUpload，v-model 绑定 fileUrlOssId -->
      <el-form-item label="文件" prop="fileUrlOssId" class="contract-upload-item">
        <drag-file-upload
          v-model="form.fileUrlOssId"
          :file-type="['doc', 'docx', 'pdf']"
          :file-size="10"
          :file-name="form.fileName"
          :file-url="echoFileUrl"
          drag-text="点击或将文件拖拽到这里上传"
          @uploaded="handleContractUploaded"
          @removed="handleContractRemoved"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleCancel">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleConfirm">提交</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="AddContractTemplate">
import { computed, getCurrentInstance, nextTick, reactive, ref, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';
import {
  addMerchantContractTemplate,
  getMerchantContractTemplate,
  updateMerchantContractTemplate
} from '@/api/dataManagement/contractManage/contractTemplate';
import {
  MERCHANT_CONTRACT_TEMPLATE_SOURCE,
  MERCHANT_CONTRACT_TEMPLATE_STATUS,
  type MerchantContractTemplateFormPayload,
  type MerchantContractTemplateVo
} from '@/api/dataManagement/contractManage/contractTemplate/types';

/** 表单数据结构与接口新增/修改入参保持一致 */
type TemplateFormData = MerchantContractTemplateFormPayload;

const emit = defineEmits<{
  success: [mode: 'add' | 'edit'];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 合同模版类型字典：dt_contract_template_type */
const { dt_contract_template_type } = toRefs<any>(proxy?.useDict('dt_contract_template_type'));

const visible = ref(false);
const mode = ref<'add' | 'edit'>('add');
const submitting = ref(false);
const formRef = ref<FormInstance>();
/** 编辑回显用的文件预览地址 */
const echoFileUrl = ref('');

const dialogTitle = computed(() => (mode.value === 'edit' ? '编辑合同模板' : '新增合同模板'));

/** 初始化表单：数商侧默认下架、来源为数商 */
const initForm = (): TemplateFormData => ({
  id: undefined,
  templateNo: '',
  templateName: '',
  templateType: '',
  fileName: '',
  fileUrlOssId: '',
  status: MERCHANT_CONTRACT_TEMPLATE_STATUS.OFF,
  sourceType: MERCHANT_CONTRACT_TEMPLATE_SOURCE.MERCHANT
});

const form = reactive<TemplateFormData>(initForm());

/**
 * 类型统一为字典 value
 * 兼容后端偶发返回 label 的情况
 */
const resolveTemplateTypeValue = (raw?: string | number | null) => {
  if (raw == null || raw === '') return '';
  const text = String(raw);
  const options = (dt_contract_template_type.value || []) as Array<{ label: string; value: string | number }>;
  const byValue = options.find((item) => String(item.value) === text);
  if (byValue) return String(byValue.value);
  const byLabel = options.find((item) => String(item.label) === text);
  if (byLabel) return String(byLabel.value);
  return text;
};

/** 校验转让合同：必须已上传并具备 fileUrlOssId / fileName */
const validateFile = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (!value || !form.fileName) {
    callback(new Error('请上传转让合同'));
    return;
  }
  callback();
};

const rules: FormRules = {
  templateName: [{ required: true, message: '请输入合同名称', trigger: 'blur' }],
  templateType: [{ required: true, message: '请选择类型', trigger: 'change' }],
  fileUrlOssId: [{ required: true, validator: validateFile, trigger: 'change' }]
};

/** 上传成功：同步文件名与 ossId */
const handleContractUploaded = (data: DragFileUploadResult) => {
  form.fileName = data.fileName || form.fileName || '已上传文件';
  form.fileUrlOssId = String(data.ossId ?? form.fileUrlOssId ?? '');
  echoFileUrl.value = data.url || '';
  formRef.value?.validateField('fileUrlOssId');
};

/** 删除文件：清空表单关联字段 */
const handleContractRemoved = () => {
  form.fileName = '';
  form.fileUrlOssId = '';
  echoFileUrl.value = '';
  formRef.value?.validateField('fileUrlOssId');
};

/** 重置表单与校验状态 */
const resetForm = () => {
  Object.assign(form, initForm());
  echoFileUrl.value = '';
  nextTick(() => {
    formRef.value?.clearValidate();
  });
};

/** 用接口 VO 回填表单（字段名与接口一致） */
const fillFormFromVo = (vo: Partial<MerchantContractTemplateVo | TemplateFormData>) => {
  Object.assign(form, {
    id: vo.id != null && vo.id !== '' ? String(vo.id) : undefined,
    templateNo: vo.templateNo || '',
    templateName: vo.templateName || '',
    templateType: resolveTemplateTypeValue(vo.templateType),
    fileName: vo.fileName || '',
    fileUrlOssId: vo.fileUrlOssId != null && vo.fileUrlOssId !== '' ? String(vo.fileUrlOssId) : '',
    status: vo.status == null || vo.status === '' ? MERCHANT_CONTRACT_TEMPLATE_STATUS.OFF : String(vo.status),
    sourceType: vo.sourceType == null || vo.sourceType === '' ? MERCHANT_CONTRACT_TEMPLATE_SOURCE.MERCHANT : String(vo.sourceType)
  });
  echoFileUrl.value = (vo as MerchantContractTemplateVo).fileUrlOssIdFileUrl || (vo as MerchantContractTemplateVo).fileUrl || '';
};

/**
 * 打开弹窗
 * @param openMode add | edit；兼容旧调用 open(row)
 * @param row 编辑行数据（接口 VO）
 */
const open = async (openMode?: 'add' | 'edit' | MerchantContractTemplateVo, row?: MerchantContractTemplateVo) => {
  let nextMode: 'add' | 'edit' = 'add';
  let editRow: MerchantContractTemplateVo | undefined;

  if (openMode === 'add' || openMode === 'edit') {
    nextMode = openMode;
    editRow = row;
  } else if (openMode && typeof openMode === 'object') {
    nextMode = 'edit';
    editRow = openMode;
  }

  mode.value = nextMode;
  resetForm();
  visible.value = true;

  if (nextMode !== 'edit' || !editRow) {
    return;
  }

  const editId = editRow.id != null && editRow.id !== '' ? String(editRow.id) : '';
  // 有 id 时优先拉详情；失败则回退列表行数据
  if (editId) {
    try {
      const res = await getMerchantContractTemplate(editId);
      const vo = res.data;
      if (vo) {
        fillFormFromVo(vo);
        await nextTick();
        form.templateType = resolveTemplateTypeValue(form.templateType);
        return;
      }
    } catch (err) {
      console.error('编辑回显获取详情失败，使用列表数据：', err);
    }
  }

  fillFormFromVo(editRow);
  await nextTick();
  form.templateType = resolveTemplateTypeValue(form.templateType);
};

const close = () => {
  visible.value = false;
};

/** 弹窗关闭后清理，避免下次打开残留 */
const handleClosed = () => {
  resetForm();
};

const handleCancel = () => {
  close();
};

/** 提交：表单字段已与接口入参对齐，直接组装 payload */
const handleConfirm = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    const payload: MerchantContractTemplateFormPayload = {
      templateNo: form.templateNo || undefined,
      templateName: form.templateName.trim(),
      templateType: resolveTemplateTypeValue(form.templateType),
      fileName: form.fileName,
      fileUrlOssId: form.fileUrlOssId,
      status: form.status || MERCHANT_CONTRACT_TEMPLATE_STATUS.OFF,
      sourceType: form.sourceType || MERCHANT_CONTRACT_TEMPLATE_SOURCE.MERCHANT
    };

    if (mode.value === 'edit') {
      if (!form.id) {
        ElMessage.warning('缺少合同模版 ID，无法保存');
        return;
      }
      await updateMerchantContractTemplate({
        id: form.id,
        ...payload
      });
      ElMessage.success('编辑成功');
    } else {
      await addMerchantContractTemplate({
        ...payload,
        status: MERCHANT_CONTRACT_TEMPLATE_STATUS.OFF,
        sourceType: MERCHANT_CONTRACT_TEMPLATE_SOURCE.MERCHANT
      });
      ElMessage.success('新增成功');
    }
    emit('success', mode.value);
    close();
  } catch (err) {
    console.error(mode.value === 'edit' ? '编辑合同模版失败：' : '新增合同模版失败：', err);
  } finally {
    submitting.value = false;
  }
};

/** 字典异步加载完成后，校正编辑态类型值为字典 value */
watch(
  dt_contract_template_type,
  () => {
    if (mode.value === 'edit' && form.templateType) {
      form.templateType = resolveTemplateTypeValue(form.templateType);
    }
  },
  { deep: true }
);

defineExpose({ open, close });
</script>

<style lang="scss" scoped>
/* 表单整体：标签左对齐，控件浅底 */
.template-form {
  margin-bottom: 10px;
  :deep(.el-form-item) {
    margin-bottom: 20px;
    align-items: center;
  }

  :deep(.el-form-item__label) {
    padding-right: 12px;
    color: #333;
    font-size: 14px;
    line-height: 34px;
    height: 34px;
    text-align: left;
    justify-content: flex-start;
    align-items: center;
    white-space: nowrap;
    overflow: visible;
    text-overflow: clip;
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

  :deep(.el-input__wrapper.is-focus),
  :deep(.el-select__wrapper.is-focused) {
    box-shadow: 0 0 0 1px var(--el-color-primary) inset;
  }

  :deep(.el-input.is-disabled .el-input__wrapper) {
    background: #f7f8fa;
  }

  /* 普通字段：控件铺满内容区 */
  .field-form-item {
    :deep(.el-form-item__content) {
      flex: 1;
      min-width: 0;
    }

    :deep(.el-input),
    :deep(.el-select),
    :deep(.el-date-editor) {
      width: 100%;
    }
  }
}

/* 上传项：内容区块级，DragFileUpload 铺满 */
.contract-upload-item {
  :deep(&.el-form-item) {
    align-items: flex-start;
  }

  :deep(.el-form-item__label) {
    height: auto;
    line-height: 34px;
  }

  :deep(.el-form-item__content) {
    display: block;
    width: 100%;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
}
</style>

<!-- 非 scoped：控制弹窗 body 最大高度，避免长表单撑破视口 -->
<style lang="scss">
.el-overlay .el-overlay-dialog .template-form-dialog.el-dialog .el-dialog__body {
  box-sizing: border-box;
  max-height: calc(84vh - 140px);
  padding: 16px 32px 8px;
  overflow-y: auto;
}

.el-overlay .el-overlay-dialog .template-form-dialog.el-dialog .drag-file-upload {
  align-items: stretch;
  width: 100%;
  max-width: none;
}
</style>
