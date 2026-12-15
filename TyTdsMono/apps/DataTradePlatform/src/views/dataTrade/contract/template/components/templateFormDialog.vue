<!--
  标题：         合同模板新增/编辑弹窗
  功能：         新增/编辑合同模板
  说明：         包含合同模板编号、合同名称、类型和文件上传；表单字段与接口 VO 一致，不做字段映射
  当前版本：     1.3
  创建信息：     Created by 姚磊 on 2026-06-11
  修改记录：
  修改人：        姚磊
    - 2026-06-11：完成合同模板新增/编辑弹窗
  修改人：        郭旭东
    - 2026-06-29：按原型图优化弹窗样式与转让合同上传控件
    - 2026-07-14：对接新增/编辑合同模板接口
    - 2026-07-15：移除年份、行业字段
    - 2026-07-15：转让合同改走真实 OSS 上传
    - 2026-07-20：移除接口字段映射，表单字段对齐接口（templateName/templateType）
    - 2026-07-20：取消数据传入后的二次映射，接口字段直接回填；补充重要功能注释
    - 2026-07-21：按规范迁入 components/templateFormDialog.vue
    - 2026-08-05：转让合同改用公共组件 DragFileUpload
    - 2026-10-15：新增/编辑弹窗内容左右留白对齐居中
-->
<template>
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
    <el-form ref="formRef" :model="form" :rules="rules" label-width="110px" label-position="left" class="template-form no-form-label-tooltip">
      <el-form-item v-if="mode === 'edit'" label="合同模板编号" prop="templateNo" class="field-form-item">
        <el-input v-model="form.templateNo" disabled placeholder="系统自动生成" />
      </el-form-item>
      <el-form-item label="合同名称" prop="templateName" class="field-form-item">
        <el-input v-model="form.templateName" clearable placeholder="请输入合同名称" />
      </el-form-item>
      <el-form-item label="类型" prop="templateType" class="field-form-item">
        <el-select v-model="form.templateType" clearable placeholder="请选择类型" filterable>
          <el-option v-for="item in dt_contract_template_type" :key="String(item.value)" :label="item.label" :value="String(item.value)" />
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

<script lang="ts" setup>
import { computed, nextTick, reactive, ref, toRefs, getCurrentInstance } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';
import { addContractTemplate, getContractTemplate, updateContractTemplate } from '@/api/dataTrade/contract/template';
import {
  CONTRACT_TEMPLATE_SOURCE,
  CONTRACT_TEMPLATE_STATUS,
  type ContractTemplateFormPayload,
  type DtContractTemplateVo
} from '@/api/dataTrade/contract/template/types';

/** 表单模型与接口入参/VO 字段保持一致 */
export type TemplateFormData = ContractTemplateFormPayload;

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 合同模板类型字典 dt_contract_template_type */
const { dt_contract_template_type } = toRefs<any>(proxy?.useDict('dt_contract_template_type'));

const emit = defineEmits<{
  success: [data: TemplateFormData, mode: 'add' | 'edit'];
}>();

const visible = ref(false);
const submitting = ref(false);
const mode = ref<'add' | 'edit'>('add');
const formRef = ref<FormInstance>();
/** 编辑回显用的文件预览地址（详情接口 fileUrlOssIdFileUrl / fileUrl） */
const echoFileUrl = ref('');

const initForm = (): TemplateFormData => ({
  templateNo: '',
  templateName: '',
  templateType: '',
  fileName: '',
  fileUrlOssId: '',
  status: '',
  sourceType: '',
  remark: ''
});

const form = reactive<TemplateFormData>(initForm());

const dialogTitle = computed(() => (mode.value === 'add' ? '新增合同模板' : '编辑合同模板'));

/** 校验转让合同：必须已上传并拿到 fileUrlOssId */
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

/** 上传成功：同步文件名与 ossId，并触发校验 */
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

/** 重置表单与上传回显，并清除校验提示 */
const resetForm = () => {
  Object.assign(form, initForm());
  echoFileUrl.value = '';
  nextTick(() => {
    formRef.value?.clearValidate();
  });
};

/**
 * 接口返回字段直接回填表单（字段名与 DtContractTemplateVo 一致，不做重命名/字典二次转换）
 * id / fileUrlOssId 仅做字符串化，避免大整数精度丢失
 */
const fillFormFromVo = (vo: Partial<DtContractTemplateVo>) => {
  form.id = vo.id != null && vo.id !== '' ? String(vo.id) : undefined;
  form.templateNo = vo.templateNo ?? '';
  form.templateName = vo.templateName ?? '';
  form.templateType = vo.templateType == null ? '' : String(vo.templateType);
  form.fileName = vo.fileName ?? '';
  form.fileUrlOssId = vo.fileUrlOssId != null && vo.fileUrlOssId !== '' ? String(vo.fileUrlOssId) : '';
  form.status = vo.status == null ? '' : String(vo.status);
  form.sourceType = vo.sourceType == null ? '' : String(vo.sourceType);
  form.remark = vo.remark ?? '';
  echoFileUrl.value = vo.fileUrlOssIdFileUrl || vo.fileUrl || '';
};

/**
 * 打开弹窗
 * @param openMode add | edit
 * @param payload 编辑时传入列表行或详情 VO；有 id 时优先请求详情接口回填
 */
const open = async (openMode: 'add' | 'edit' = 'add', payload?: Partial<DtContractTemplateVo | TemplateFormData>) => {
  mode.value = openMode;
  resetForm();
  visible.value = true;

  if (openMode !== 'edit' || !payload) {
    return;
  }

  const payloadId = payload.id != null && payload.id !== '' ? String(payload.id) : '';
  if (payloadId) {
    try {
      const res = await getContractTemplate(payloadId);
      const vo = res.data;
      if (vo) {
        fillFormFromVo(vo);
        return;
      }
    } catch (err) {
      console.error('编辑回显获取详情失败，使用列表数据：', err);
    }
  }

  fillFormFromVo(payload);
};

const close = () => {
  visible.value = false;
};

/** 弹窗关闭动画结束后清理，避免下次打开残留 */
const handleClosed = () => {
  resetForm();
};

const handleCancel = () => {
  close();
};

/**
 * 提交表单
 * 新增：POST /data-trade/contractTemplate（默认草稿 + 管理员来源）
 * 编辑：PUT /data-trade/contractTemplate（需带 id）
 * 提交字段直接使用表单中的接口字段名，不再做字段映射
 */
const handleConfirm = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    const payload: ContractTemplateFormPayload = {
      templateNo: form.templateNo || undefined,
      templateName: form.templateName,
      templateType: form.templateType,
      fileName: form.fileName,
      fileUrlOssId: form.fileUrlOssId,
      status: form.status || CONTRACT_TEMPLATE_STATUS.DRAFT,
      sourceType: form.sourceType || CONTRACT_TEMPLATE_SOURCE.ADMIN,
      remark: form.remark || undefined
    };

    if (mode.value === 'edit') {
      if (form.id == null || form.id === '') {
        ElMessage.warning('缺少合同模板 ID，无法保存');
        return;
      }
      await updateContractTemplate({
        id: String(form.id),
        ...payload
      });
      ElMessage.success('编辑成功');
      emit('success', { ...form }, 'edit');
    } else {
      await addContractTemplate({
        ...payload,
        status: CONTRACT_TEMPLATE_STATUS.DRAFT,
        sourceType: CONTRACT_TEMPLATE_SOURCE.ADMIN
      });
      ElMessage.success('新增成功');
      emit('success', { ...form }, 'add');
    }
    close();
  } catch (err) {
    console.error(mode.value === 'edit' ? '编辑合同模板失败：' : '新增合同模板失败：', err);
  } finally {
    submitting.value = false;
  }
};

defineExpose({
  open,
  close
});
</script>

<style lang="scss" scoped>
.template-form {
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
