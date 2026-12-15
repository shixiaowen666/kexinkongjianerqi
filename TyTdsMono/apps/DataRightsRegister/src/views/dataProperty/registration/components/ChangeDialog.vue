<!--
  标题：         变更登记弹窗
  功能：         数据产权变更登记表单弹窗，对接 changeRegister
  当前版本：     1.6
  开发信息：     Created by 吴威振 on 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-07-21：数据产权登记接口联调（列表/详情/首次登记/变更/续期/注销）；流程步骤按状态动态展示
    -  2026-07-31：证明文件上传按文件名去重
    -  2026-08-18：提交前调用 checkSubmit 制单校验
    -  2026-08-20：回填改用详情根对象（变更后）；latestChange 为变更前快照
    -  2026-08-27：按 OSS 类型 data_property 补充证明文件格式校验
    -  2026-08-27：证明文件上传改为 DragFileUpload，展示上传进度
    -  2026-09-01：申请人类型改用字典 dt_org_type
    -  2026-09-13：数据形态提示补全，悬停可查看完整说明
    -  2026-10-10：地域范围改为国标省市区级联下拉
    -  2026-10-10：数据量后增加单位下拉，字典 data_volume_unit
    -  2026-10-12：地域范围提交只传最后一级区划编码
    -  2026-11-18：数据名称输入限制最长 15 字，并补充长度校验规则
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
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
    <el-form ref="formRef" v-loading="loadingDetail" :model="formData" :rules="rules" class="registration-form" label-width="110px">
      <div class="form-section-title">登记申请人信息</div>
      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="申请人名称" prop="applicantName">
            <el-input v-model="formData.applicantName" placeholder="请输入申请人名称全称" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="申请人类型" prop="applicantType">
            <el-select v-model="formData.applicantType" placeholder="请选择申请人类型" clearable style="width: 100%">
              <el-option v-for="item in dt_org_type" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="证件号码" prop="applicantCertNo">
            <el-input v-model="formData.applicantCertNo" placeholder="请输入证件号码" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系人" prop="applicantContactName">
            <el-input v-model="formData.applicantContactName" placeholder="请输入联系人" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系电话" prop="applicantPhone">
            <el-input v-model="formData.applicantPhone" placeholder="请输入联系电话" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系地址" prop="applicantAddress">
            <el-input v-model="formData.applicantAddress" placeholder="请输入详细地址" clearable />
          </el-form-item>
        </el-col>
      </el-row>

      <div class="form-section-title">变更信息</div>
      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="数据名称" prop="dataName">
            <!-- 数据名称限制最长 15 字，超出无法输入 -->
            <el-input v-model="formData.dataName" placeholder="请输入数据名称" :maxlength="15" show-word-limit clearable />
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
        </el-col>
      </el-row>

      <el-form-item label="权利配置说明" prop="powerText">
        <el-input
          v-model="formData.powerText"
          type="textarea"
          :rows="4"
          placeholder="请输入配置说明（描述数据产权相关权利主体包括申请人名称、统一社会信用代码、权利类型、权利期限、权利限制、并提供相关证明文件）"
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
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">提交</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="ChangeDialog">
import { computed, getCurrentInstance, reactive, ref, toRefs } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import {
  changeDataPropertyRegister,
  checkDataPropertySubmit,
  getDataPropertyInfo,
  type DataPropertyChangePayload,
  type DataPropertyVo
} from '@/api/dataProperty/registration';
import { uploadDataPropertyOssFile, resolveOssEchoFile, DATA_PROPERTY_OSS_FILE_TYPES } from '@/api/dataProperty/oss';
import type { DragFileUploadHttpRequest, DragFileUploadResult } from '@/components/DragFileUpload/types';
import { DATA_FORMAT_PLACEHOLDER, DATA_VOLUME_PLACEHOLDER } from '../constants';
import { toLeafAreaCode } from '@/api/system/area';
import RegionCascader from './regionCascader.vue';

const { proxy } = getCurrentInstance() as any;
const { trade_industry_cat, data_source, update_frequency, dt_org_type, data_volume_unit } = toRefs<any>(
  proxy?.useDict('trade_industry_cat', 'data_source', 'update_frequency', 'dt_org_type', 'data_volume_unit')
);

type ChangeFormMode = 'registration' | 'certificate';

interface OpenOptions {
  mode?: ChangeFormMode;
  /** 是否为驳回后重新提交 */
  resubmit?: boolean;
}

interface FormData {
  applicantName: string;
  applicantType: string;
  applicantCertNo: string;
  applicantContactName: string;
  applicantPhone: string;
  applicantAddress: string;
  dataName: string;
  dataText: string;
  industryCode: string;
  geographicalScope: string;
  dataSource: string;
  timeRange: string[];
  updateFrequency: string;
  dataVolume: number | undefined;
  dataVolumeUnit: string;
  dataFormat: string;
  limitScope: string;
  powerText: string;
  ossId: string;
}

const proofFileTypes = [...DATA_PROPERTY_OSS_FILE_TYPES.data_property];
const proofFileName = ref('');
const proofFileUrl = ref('');

const emit = defineEmits<{
  success: [];
}>();

const visible = ref(false);
const loadingDetail = ref(false);
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const propertyId = ref<number | string>();
const isResubmit = ref(false);

const dialogTitle = computed(() => (isResubmit.value ? '重新提交' : '变更登记'));

/** 表单初始值 */
const getInitialFormData = (): FormData => ({
  applicantName: '',
  applicantType: '',
  applicantCertNo: '',
  applicantContactName: '',
  applicantPhone: '',
  applicantAddress: '',
  dataName: '',
  dataText: '',
  industryCode: '',
  geographicalScope: '',
  dataSource: '',
  timeRange: [],
  updateFrequency: '',
  dataVolume: undefined,
  dataVolumeUnit: '',
  dataFormat: '',
  limitScope: '',
  powerText: '',
  ossId: ''
});

const formData = reactive<FormData>(getInitialFormData());

const rules: FormRules = {
  applicantName: [{ required: true, message: '请输入申请人名称', trigger: 'blur' }],
  applicantType: [{ required: true, message: '请选择申请人类型', trigger: 'change' }],
  applicantCertNo: [{ required: true, message: '请输入证件号码', trigger: 'blur' }],
  applicantContactName: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  applicantPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  applicantAddress: [{ required: true, message: '请输入联系地址', trigger: 'blur' }],
  dataName: [
    { required: true, message: '请输入数据名称', trigger: 'blur' },
    { max: 15, message: '数据名称不能超过 15 个字', trigger: 'blur' }
  ],
  dataText: [{ required: true, message: '请输入数据概述', trigger: 'blur' }],
  industryCode: [{ required: true, message: '请选择所属行业', trigger: 'change' }],
  geographicalScope: [{ required: true, message: '请选择地域范围', trigger: 'change' }],
  dataSource: [{ required: true, message: '请选择数据来源', trigger: 'change' }],
  timeRange: [{ required: true, message: '请选择时域范围', trigger: 'change' }],
  updateFrequency: [{ required: true, message: '请选择更新频率', trigger: 'change' }],
  dataVolume: [{ required: true, message: '请输入数据量', trigger: 'change' }],
  dataVolumeUnit: [{ required: true, message: '请选择数据量单位', trigger: 'change' }],
  dataFormat: [{ required: true, message: '请输入数据形态', trigger: 'blur' }],
  limitScope: [{ required: true, message: '请输入限制范围', trigger: 'blur' }],
  powerText: [{ required: true, message: '请输入权利配置说明', trigger: 'blur' }],
  ossId: [{ required: true, message: '请上传证明文件', trigger: 'change' }]
};

/** 截取日期部分 YYYY-MM-DD */
const parseDatePart = (value?: string) => {
  if (!value) return '';
  return value.slice(0, 10);
};

/** 用详情数据回填表单（变更后字段在详情根对象；latestChange 为变更前快照） */
const fillFormFromDetail = (vo: DataPropertyVo) => {
  const startDate = parseDatePart(vo.startTime);
  const endDate = parseDatePart(vo.endTime);
  const echo = resolveOssEchoFile(vo);

  Object.assign(formData, {
    applicantName: vo.applicantName || '',
    applicantType: vo.applicantType || '',
    applicantCertNo: vo.applicantCertNo || '',
    applicantContactName: vo.applicantContactName || '',
    applicantPhone: vo.applicantPhone || '',
    applicantAddress: vo.applicantAddress || '',
    dataName: vo.dataName || '',
    dataText: vo.dataText || '',
    industryCode: vo.industryCode || '',
    geographicalScope: vo.geographicalScope || '',
    dataSource: vo.dataSource || '',
    timeRange: startDate && endDate ? [startDate, endDate] : [],
    updateFrequency: vo.updateFrequency || '',
    dataVolume: vo.dataVolume == null ? undefined : Number(vo.dataVolume),
    dataVolumeUnit: vo.dataVolumeUnit || '',
    dataFormat: vo.dataFormat || '',
    limitScope: vo.limitScope || '',
    powerText: vo.powerText || '',
    ossId: echo.ossId
  });

  proofFileName.value = echo.name || '';
  proofFileUrl.value = echo.url || '';
};

/** 加载产权详情 */
const loadDetail = async () => {
  if (!propertyId.value) return;

  loadingDetail.value = true;
  try {
    const res = (await getDataPropertyInfo({
      propertyId: propertyId.value,
      registrationType: isResubmit.value ? '2' : '0'
    })) as unknown as { data?: DataPropertyVo };

    if (res.data) {
      fillFormFromDetail(res.data);
      propertyId.value = res.data.propertyId ?? propertyId.value;
    }
  } catch (err) {
    console.error('加载变更登记详情失败：', err);
    ElMessage.error('加载登记信息失败，请稍后重试');
  } finally {
    loadingDetail.value = false;
  }
};

/** 打开变更登记弹窗 */
const open = (row?: Record<string, unknown>, options?: OpenOptions) => {
  resetForm();
  isResubmit.value = !!options?.resubmit;
  visible.value = true;
  propertyId.value = (row?.propertyId as number | string | undefined) ?? (row?.id as number | string | undefined);
  if (propertyId.value) {
    loadDetail();
  }
};

/** 重置表单 */
const resetForm = () => {
  Object.assign(formData, getInitialFormData());
  proofFileName.value = '';
  proofFileUrl.value = '';
  submitLoading.value = false;
  loadingDetail.value = false;
  propertyId.value = undefined;
  isResubmit.value = false;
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

/** 组装变更提交参数 */
const buildPayload = (): DataPropertyChangePayload => {
  const [startDate = '', endDate = ''] = formData.timeRange || [];
  return {
    propertyId: propertyId.value as number | string,
    resubmitFlag: isResubmit.value,
    applicantName: formData.applicantName.trim(),
    applicantType: formData.applicantType,
    applicantCertNo: formData.applicantCertNo.trim(),
    applicantContactName: formData.applicantContactName.trim(),
    applicantPhone: formData.applicantPhone.trim(),
    applicantAddress: formData.applicantAddress.trim(),
    dataName: formData.dataName.trim(),
    industryCode: formData.industryCode,
    dataSource: formData.dataSource,
    updateFrequency: formData.updateFrequency,
    dataVolume: Number(formData.dataVolume ?? 0),
    dataVolumeUnit: formData.dataVolumeUnit,
    dataFormat: formData.dataFormat.trim(),
    powerText: formData.powerText.trim(),
    dataText: formData.dataText.trim(),
    geographicalScope: toLeafAreaCode(formData.geographicalScope),
    limitScope: formData.limitScope.trim(),
    ossId: formData.ossId,
    startTime: startDate ? `${startDate} 00:00:00` : '',
    endTime: endDate ? `${endDate} 23:59:59` : ''
  };
};

/** 提交变更登记 */
const handleSubmit = async () => {
  if (!formRef.value) return;

  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  if (!propertyId.value) {
    ElMessage.error('缺少产权 ID，无法提交变更登记');
    return;
  }

  submitLoading.value = true;
  try {
    await checkDataPropertySubmit({ propertyId: propertyId.value });
    await changeDataPropertyRegister(buildPayload());
    ElMessage.success(isResubmit.value ? '重新提交成功' : '变更登记提交成功');
    emit('success');
    handleClose();
  } catch (err) {
    console.error('变更登记提交失败：', err);
  } finally {
    submitLoading.value = false;
  }
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.registration-dialog {
  :deep(.el-dialog__header) {
    background-color: #fafafa;
  }
}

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

.form-section-title {
  margin: 8px 0 16px;
  padding-left: 10px;
  border-left: 3px solid var(--el-color-primary);
  color: #3d3d3d;
  font-size: 15px;
  font-weight: 500;
  line-height: 22px;
}

.upload-form-item {
  :deep(.drag-file-upload) {
    max-width: 100%;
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
</style>
