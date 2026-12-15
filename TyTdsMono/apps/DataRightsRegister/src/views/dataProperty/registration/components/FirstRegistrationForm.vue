<!--
  标题：         首次登记表单
  功能：         首次登记 / 重新提交 / 编辑（已撤回）表单弹窗
  当前版本：     1.7
  创建信息：     Created by 吴威振 on 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-07-21：数据产权登记接口联调（列表/详情/首次登记/变更/续期/注销）；流程步骤按状态动态展示
    -  2026-07-22：重新提交改走 register 并传 propertyId，首次登记不传 resubmitFlag
    -  2026-07-31：证明文件上传按文件名去重
    -  2026-08-06：新增弹窗内用 el-tabs 切换首次登记 / 转让登记表单
    -  2026-08-12：转让登记改由列表操作入口，本弹窗仅保留首次登记
    -  2026-08-27：按 OSS 类型 data_property 补充证明文件格式校验
    -  2026-08-27：证明文件上传改为 DragFileUpload，展示上传进度
    -  2026-09-13：数据形态提示补全，悬停可查看完整说明
    -  2026-10-10：地域范围改为国标省市区级联下拉
    -  2026-10-10：数据量后增加单位下拉，字典 data_volume_unit
    -  2026-10-12：地域范围提交只传最后一级区划编码
    -  2026-10-13：数据名称提示过长时悬停查看完整文案
    -  2026-11-18：数据名称输入限制最长 15 字，并补充长度校验规则；修复 append-to-body 下 scoped 样式失效问题，字数统计与弹窗头部背景样式调整作用域
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain(沈鑫)
-->
<template>
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="960px"
    append-to-body
    class="registration-dialog"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <el-form ref="formRef" :model="formData" :rules="rules" class="registration-form" label-width="110px">
      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="数据名称" prop="dataName">
            <el-tooltip
              :content="DATA_NAME_PLACEHOLDER"
              placement="top"
              :disabled="!!formData.dataName?.trim()"
              popper-class="registration-input-tip"
            >
              <!-- 数据名称限制最长 15 字，超出无法输入 -->
              <el-input v-model="formData.dataName" :placeholder="DATA_NAME_PLACEHOLDER" :maxlength="15" show-word-limit clearable />
            </el-tooltip>
          </el-form-item>

          <el-form-item label="所属行业" prop="industryCode">
            <el-select v-model="formData.industryCode" placeholder="请选择所属行业" clearable style="width: 100%">
              <el-option v-for="item in trade_industry_cat" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>

          <el-form-item label="数据来源" prop="dataSource">
            <el-select v-model="formData.dataSource" placeholder="请选择数据来源" clearable style="width: 100%">
              <el-option v-for="item in data_source" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>

          <el-form-item label="更新频率" prop="updateFrequency">
            <el-select v-model="formData.updateFrequency" placeholder="请选择更新频率" clearable style="width: 100%">
              <el-option v-for="item in update_frequency" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>

          <el-form-item label="数据形态" prop="dataFormat">
            <el-tooltip
              :content="DATA_FORMAT_PLACEHOLDER"
              placement="top"
              :disabled="!!formData.dataFormat?.trim()"
              popper-class="registration-input-tip"
            >
              <el-input v-model="formData.dataFormat" :placeholder="DATA_FORMAT_PLACEHOLDER" clearable />
            </el-tooltip>
          </el-form-item>

          <el-form-item label="权利配置说明" prop="powerText">
            <el-input
              v-model="formData.powerText"
              type="textarea"
              :rows="4"
              placeholder="请输入配置说明（描述数据产权相关权利主体包括申请人名称、统一社会信用代码、权利类型、权利期限、权利限制、并提供相关证明文件）"
              clearable
            />
          </el-form-item>
        </el-col>

        <el-col :span="12">
          <el-form-item label="数据概述" prop="dataText">
            <el-input v-model="formData.dataText" type="textarea" :rows="4" placeholder="请输入数据概述（建议包含功能、形态、用途等）" clearable />
          </el-form-item>

          <el-form-item label="地域范围" prop="geographicalScope">
            <RegionCascader v-model="formData.geographicalScope" />
          </el-form-item>

          <el-form-item label="时域范围" prop="timeRange">
            <el-date-picker
              v-model="formData.timeRange"
              type="daterange"
              range-separator="-"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              format="YYYY/MM/DD"
              value-format="YYYY-MM-DD"
              style="width: 100%"
              clearable
            />
          </el-form-item>

          <el-form-item label="数据量" required>
            <div class="volume-field">
              <el-form-item prop="dataVolume" class="volume-field__value">
                <el-input-number v-model="formData.dataVolume" :min="0" :controls="false" :placeholder="DATA_VOLUME_PLACEHOLDER" />
              </el-form-item>
              <el-form-item prop="dataVolumeUnit" class="volume-field__unit">
                <el-select v-model="formData.dataVolumeUnit" placeholder="请选择" clearable>
                  <el-option v-for="item in data_volume_unit" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </div>
          </el-form-item>

          <el-form-item label="限制范围" prop="limitScope">
            <el-input
              v-model="formData.limitScope"
              type="textarea"
              :rows="3"
              placeholder="请输入限制范围（阐述数据限制使用情况和禁止使用情况）"
              clearable
            />
          </el-form-item>

          <el-form-item label="证明文件" prop="ossId" class="upload-form-item">
            <drag-file-upload
              v-model="formData.ossId"
              :file-type="proofFileTypes"
              :file-size="10"
              :file-name="proofFileName"
              :file-url="proofFileUrl"
              tip="支持.rar .zip .doc .docx .pdf，单个不超过10MB"
              :http-request="handleOssUpload"
              @uploaded="handleProofUploaded"
              @removed="handleProofRemoved"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">提交</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="FirstRegistrationForm">
import { computed, getCurrentInstance, reactive, ref, toRefs } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { getDataPropertyInfo, registerDataProperty, type DataPropertyRegisterPayload, type DataPropertyVo } from '@/api/dataProperty/registration';
import { uploadDataPropertyOssFile, resolveOssEchoFile, DATA_PROPERTY_OSS_FILE_TYPES } from '@/api/dataProperty/oss';
import type { DragFileUploadHttpRequest, DragFileUploadResult } from '@/components/DragFileUpload/types';
import { DATA_FORMAT_PLACEHOLDER, DATA_NAME_PLACEHOLDER, DATA_VOLUME_PLACEHOLDER } from '../constants';
import { toLeafAreaCode } from '@/api/system/area';
import RegionCascader from './regionCascader.vue';

const { proxy } = getCurrentInstance() as any;
const { trade_industry_cat, data_source, update_frequency, data_volume_unit } = toRefs<any>(
  proxy?.useDict('trade_industry_cat', 'data_source', 'update_frequency', 'data_volume_unit')
);

const proofFileTypes = [...DATA_PROPERTY_OSS_FILE_TYPES.data_property];
const proofFileName = ref('');
const proofFileUrl = ref('');

type FormMode = 'create' | 'resubmit';

interface FormData {
  dataName: string;
  industryCode: string;
  dataSource: string;
  updateFrequency: string;
  dataFormat: string;
  powerText: string;
  dataText: string;
  geographicalScope: string;
  timeRange: string[];
  dataVolume: number | undefined;
  dataVolumeUnit: string;
  limitScope: string;
  ossId: string;
}

interface OpenResubmitOptions {
  propertyId?: number | string;
  registrationType?: string;
}

const emit = defineEmits<{
  success: [];
}>();

const visible = ref(false);
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const formMode = ref<FormMode>('create');
const propertyId = ref<number | string>();
const registrationTypeCode = ref('0');

const dialogTitle = computed(() => (formMode.value === 'resubmit' ? '重新提交' : '首次登记'));

/** 表单初始值 */
const getInitialFormData = (): FormData => ({
  dataName: '',
  industryCode: '',
  dataSource: '',
  updateFrequency: '',
  dataFormat: '',
  powerText: '',
  dataText: '',
  geographicalScope: '',
  timeRange: [],
  dataVolume: undefined,
  dataVolumeUnit: '',
  limitScope: '',
  ossId: ''
});

const formData = reactive<FormData>(getInitialFormData());

const rules: FormRules = {
  dataName: [
    { required: true, message: '请输入数据名称', trigger: 'blur' },
    { max: 15, message: '数据名称不能超过 15 个字', trigger: 'blur' }
  ],
  industryCode: [{ required: true, message: '请选择所属行业', trigger: 'change' }],
  dataSource: [{ required: true, message: '请选择数据来源', trigger: 'change' }],
  updateFrequency: [{ required: true, message: '请选择更新频率', trigger: 'change' }],
  dataFormat: [{ required: true, message: '请输入数据形态', trigger: 'blur' }],
  powerText: [{ required: true, message: '请输入权利配置说明', trigger: 'blur' }],
  dataText: [{ required: true, message: '请输入数据概述', trigger: 'blur' }],
  geographicalScope: [{ required: true, message: '请选择地域范围', trigger: 'change' }],
  timeRange: [{ required: true, message: '请选择时域范围', trigger: 'change' }],
  dataVolume: [{ required: true, message: '请输入数据量', trigger: 'change' }],
  dataVolumeUnit: [{ required: true, message: '请选择数据量单位', trigger: 'change' }],
  limitScope: [{ required: true, message: '请输入限制范围', trigger: 'blur' }],
  ossId: [{ required: true, message: '请上传证明文件', trigger: 'change' }]
};

/** 截取日期部分 YYYY-MM-DD */
const parseDatePart = (value?: string) => {
  if (!value) return '';
  return value.slice(0, 10);
};

/** 用详情数据回填表单 */
const fillFormFromDetail = (vo: DataPropertyVo) => {
  const startDate = parseDatePart(vo.startTime);
  const endDate = parseDatePart(vo.endTime);
  const echo = resolveOssEchoFile(vo);

  Object.assign(formData, {
    dataName: vo.dataName || '',
    industryCode: vo.industryCode || '',
    dataSource: vo.dataSource || '',
    updateFrequency: vo.updateFrequency || '',
    dataFormat: vo.dataFormat || '',
    powerText: vo.powerText || '',
    dataText: vo.dataText || '',
    geographicalScope: vo.geographicalScope || '',
    timeRange: startDate && endDate ? [startDate, endDate] : [],
    dataVolume: vo.dataVolume == null ? undefined : Number(vo.dataVolume),
    dataVolumeUnit: vo.dataVolumeUnit || '',
    limitScope: vo.limitScope || '',
    ossId: echo.ossId
  });

  proofFileName.value = echo.name || '';
  proofFileUrl.value = echo.url || '';
};

/** 重置表单与状态 */
const resetForm = () => {
  Object.assign(formData, getInitialFormData());
  proofFileName.value = '';
  proofFileUrl.value = '';
  submitLoading.value = false;
  formMode.value = 'create';
  propertyId.value = undefined;
  registrationTypeCode.value = '0';
};

/** 打开首次登记弹窗 */
const open = () => {
  resetForm();
  formMode.value = 'create';
  visible.value = true;
};

/** 打开重新提交并加载详情 */
const openResubmit = async (options: OpenResubmitOptions = {}) => {
  resetForm();
  formMode.value = 'resubmit';
  propertyId.value = options.propertyId;
  registrationTypeCode.value = options.registrationType != null && options.registrationType !== '' ? String(options.registrationType) : '0';
  visible.value = true;

  if (!propertyId.value) return;

  submitLoading.value = true;
  try {
    const res = (await getDataPropertyInfo({
      propertyId: propertyId.value,
      registrationType: registrationTypeCode.value
    })) as unknown as { data?: DataPropertyVo };

    if (res.data) {
      fillFormFromDetail(res.data);
      propertyId.value = res.data.propertyId ?? propertyId.value;
    }
  } catch (err) {
    console.error('加载登记详情失败：', err);
    ElMessage.error('加载登记信息失败，请稍后重试');
    visible.value = false;
    resetForm();
  } finally {
    submitLoading.value = false;
  }
};

/** 关闭弹窗 */
const handleClose = () => {
  visible.value = false;
  formRef.value?.resetFields();
  resetForm();
};

/** 业务 OSS 上传 */
const handleOssUpload: DragFileUploadHttpRequest = async ({ file, onProgress }) => {
  const res = await uploadDataPropertyOssFile('data_property', file, { onProgress });
  return {
    ossId: res.ossId,
    fileName: res.originalName || res.name || file.name,
    url: res.url
  };
};

/** 上传成功同步回显字段 */
const handleProofUploaded = (data: DragFileUploadResult) => {
  proofFileName.value = data.fileName || '';
  proofFileUrl.value = data.url || '';
  formRef.value?.validateField('ossId');
};

/** 删除文件清空回显 */
const handleProofRemoved = () => {
  proofFileName.value = '';
  proofFileUrl.value = '';
  formRef.value?.validateField('ossId');
};

/** 组装公共提交字段 */
const buildCommonPayload = () => {
  const [startDate = '', endDate = ''] = formData.timeRange || [];
  return {
    dataName: formData.dataName.trim(),
    dataSource: formData.dataSource,
    updateFrequency: formData.updateFrequency,
    dataFormat: formData.dataFormat.trim(),
    powerText: formData.powerText.trim(),
    dataText: formData.dataText.trim(),
    geographicalScope: toLeafAreaCode(formData.geographicalScope),
    startTime: startDate ? `${startDate} 00:00:00` : '',
    endTime: endDate ? `${endDate} 23:59:59` : '',
    dataVolume: Number(formData.dataVolume ?? 0),
    dataVolumeUnit: formData.dataVolumeUnit,
    limitScope: formData.limitScope.trim(),
    ossId: formData.ossId
  };
};

/**
 * 组装首次登记提交参数
 * - 新建：不传 propertyId、不传 resubmitFlag
 * - 重新提交：仍走 register 接口，仅追加主键 propertyId
 */
const buildRegisterPayload = (): DataPropertyRegisterPayload => {
  const payload: DataPropertyRegisterPayload = {
    ...buildCommonPayload(),
    industryCode: formData.industryCode
  };
  if (formMode.value === 'resubmit' && propertyId.value != null && propertyId.value !== '') {
    payload.propertyId = propertyId.value;
  }
  return payload;
};

/** 提交首次登记 / 重新提交（均走新增首次登记接口） */
const handleSubmit = async () => {
  if (!formRef.value) return;

  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  if (formMode.value === 'resubmit' && (propertyId.value == null || propertyId.value === '')) {
    ElMessage.error('缺少产权 ID，无法重新提交');
    return;
  }

  submitLoading.value = true;
  try {
    await registerDataProperty(buildRegisterPayload());
    ElMessage.success(formMode.value === 'resubmit' ? '重新提交成功' : '首次登记提交成功');
    emit('success');
    handleClose();
  } catch (err) {
    console.error('提交失败：', err);
  } finally {
    submitLoading.value = false;
  }
};

defineExpose({ open, openResubmit });
</script>

<style lang="scss" scoped>
.registration-form {
  :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  :deep(.el-form-item__label) {
    color: #3d3d3d;
    font-size: 14px;
  }

  :deep(.el-input__wrapper),
  :deep(.el-textarea__inner) {
    background-color: #f7f8fa;
    box-shadow: none;
  }

  /* 字数统计角标背景与输入框底色保持一致（scoped 属性可正常透传到 form 内部） */
  :deep(.el-input__count .el-input__count-inner) {
    background-color: #f7f8fa !important;
  }

  :deep(.el-textarea__inner) {
    min-height: 80px;
  }

  :deep(.el-input-number .el-input__wrapper) {
    width: 100%;
  }

  :deep(.el-input-number) {
    width: 100%;
  }
}

.volume-field {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  width: 100%;

  :deep(.el-form-item) {
    margin-bottom: 0;
  }

  &__value {
    flex: 1;
    min-width: 0;
  }

  &__unit {
    width: 112px;
    flex: none;

    :deep(.el-select) {
      width: 100%;
    }
  }
}

.upload-form-item {
  :deep(.drag-file-upload) {
    max-width: 100%;
  }

  :deep(.file-upload:not(.is-uploaded) .el-upload-dragger) {
    height: 180px;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>

<style lang="scss">
/* tooltip 挂到 body，需非 scoped；长提示换行展示 */
.registration-input-tip {
  max-width: 360px;
  line-height: 1.5;
  word-break: break-word;
}

/* append-to-body 后 dialog 挂在 body 下，scoped 样式无法命中，
   头部背景需用全局选择器（registration-dialog 类经 $attrs 落在 .el-dialog 上） */
.el-dialog.registration-dialog {
  .el-dialog__header {
    background-color: #fafafa;
  }
}
</style>
