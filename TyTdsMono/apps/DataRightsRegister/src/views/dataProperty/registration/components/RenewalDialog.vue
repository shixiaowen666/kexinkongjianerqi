<!--
  标题：         续期登记弹窗
  功能：         数据产权续期登记表单弹窗，对接 renewRegister
  当前版本：     1.4
  开发信息：     Created by 吴威振 on 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-07-21：数据产权登记接口联调（列表/详情/首次登记/变更/续期/注销）；流程步骤按状态动态展示
    -  2026-08-18：申请续期时间字段改为 renewTime，提交独立传参不再拼入事由
    -  2026-08-18：提交前调用 checkSubmit 制单校验
    -  2026-09-01：申请人类型改用字典 dt_org_type
    -  2026-09-13：续期日期不可早于当前证书最晚到期日；表单展示当前有效期
    -  2026-09-23：当前有效期只取证书起止时间，不再误用数据时域
  修改人：        沈鑫
    -  2026-11-09：当前有效期分隔符统一为「 ~ 」（全系统时间范围展示规范；disabled 输入框无法内嵌组件/tooltip，故仅统一文案格式）
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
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
      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="数据名称" prop="dataName">
            <el-input v-model="formData.dataName" placeholder="请输入数据名称" disabled clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="申请编号" prop="applicationNo">
            <el-input v-model="formData.applicationNo" placeholder="请输入申请编号" disabled clearable />
          </el-form-item>
        </el-col>
      </el-row>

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

      <el-row :gutter="24">
        <el-col :span="12">
          <el-form-item label="当前有效期">
            <el-input :model-value="currentValidityText" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="申请续期时间" prop="renewTime">
            <el-date-picker
              v-model="formData.renewTime"
              type="date"
              placeholder="请选择申请续期时间"
              format="YYYY/MM/DD"
              value-format="YYYY-MM-DD"
              style="width: 100%"
              clearable
              :disabled-date="disableRenewDate"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="续期事由" prop="remark">
        <el-input v-model="formData.remark" type="textarea" :rows="4" placeholder="请输入申请的续期时间，数据产权类型等详细信息" clearable />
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

<script lang="ts" setup name="RenewalDialog">
import { computed, getCurrentInstance, reactive, ref, toRefs } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import {
  checkDataPropertySubmit,
  getDataPropertyCertificateDetail,
  getDataPropertyInfo,
  renewDataPropertyRegister,
  type DataPropertyCancelPayload,
  type DataPropertyVo
} from '@/api/dataProperty/registration';

const { proxy } = getCurrentInstance() as any;
const { dt_org_type } = toRefs<any>(proxy?.useDict('dt_org_type'));

interface OpenOptions {
  /** 是否为驳回后重新提交 */
  resubmit?: boolean;
}

interface FormData {
  dataName: string;
  applicationNo: string;
  applicantName: string;
  applicantType: string;
  applicantCertNo: string;
  applicantContactName: string;
  applicantPhone: string;
  applicantAddress: string;
  renewTime: string;
  remark: string;
}

const emit = defineEmits<{
  success: [];
}>();

const visible = ref(false);
const loadingDetail = ref(false);
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const propertyId = ref<number | string>();
const isResubmit = ref(false);
/** 当前证书有效期起止（YYYY-MM-DD） */
const currentCertStart = ref('');
const currentCertEnd = ref('');

const dialogTitle = computed(() => (isResubmit.value ? '重新提交' : '续期登记'));

/** 当前有效期展示文案（disabled 输入框内无法内嵌 TimeRangeText 组件，仅统一分隔符为「 ~ 」） */
const currentValidityText = computed(() => {
  if (currentCertStart.value && currentCertEnd.value) {
    return `${currentCertStart.value} ~ ${currentCertEnd.value}`;
  }
  if (currentCertEnd.value) return `有效期至 ${currentCertEnd.value}`;
  if (currentCertStart.value) return `${currentCertStart.value} 起`;
  return '无';
});

/** 截取日期部分 */
const toDateOnly = (value?: string | null) => {
  if (!value) return '';
  return String(value).slice(0, 10);
};

/** 日期字符串转本地日零点时间戳 */
const toDayTime = (value?: string | null) => {
  const day = toDateOnly(value);
  if (!day) return NaN;
  return new Date(`${day}T00:00:00`).getTime();
};

/** 不可早于当前证书最晚到期日（含当日及之前均禁用，须晚于到期日） */
const disableRenewDate = (date: Date) => {
  const minEnd = toDayTime(currentCertEnd.value);
  if (Number.isNaN(minEnd)) return false;
  return date.getTime() <= minEnd;
};

/** 表单初始值 */
const getInitialFormData = (): FormData => ({
  dataName: '',
  applicationNo: '',
  applicantName: '',
  applicantType: '',
  applicantCertNo: '',
  applicantContactName: '',
  applicantPhone: '',
  applicantAddress: '',
  renewTime: '',
  remark: ''
});

const formData = reactive<FormData>(getInitialFormData());

/** 续期日期校验：必填且不可早于/等于当前最晚到期日 */
const validateRenewTime = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (!value) {
    callback(new Error('请选择申请续期时间'));
    return;
  }
  const renewDay = toDayTime(value);
  const minEnd = toDayTime(currentCertEnd.value);
  if (!Number.isNaN(minEnd) && renewDay <= minEnd) {
    callback(new Error(`续期时间不能早于或等于当前有效期截止日（${currentCertEnd.value}）`));
    return;
  }
  callback();
};

const rules: FormRules = {
  dataName: [{ required: true, message: '请输入数据名称', trigger: 'blur' }],
  applicationNo: [{ required: true, message: '请输入申请编号', trigger: 'blur' }],
  applicantName: [{ required: true, message: '请输入申请人名称', trigger: 'blur' }],
  applicantType: [{ required: true, message: '请选择申请人类型', trigger: 'change' }],
  applicantCertNo: [{ required: true, message: '请输入证件号码', trigger: 'blur' }],
  applicantContactName: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  applicantPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  applicantAddress: [{ required: true, message: '请输入联系地址', trigger: 'blur' }],
  renewTime: [{ required: true, validator: validateRenewTime, trigger: 'change' }],
  remark: [{ required: true, message: '请输入续期事由', trigger: 'blur' }]
};

/** 回填当前证书有效期（仅使用证书字段，不用数据时域 startTime/endTime） */
const fillCurrentValidity = (vo: Pick<DataPropertyVo, 'certStartTime' | 'certEndTime'>) => {
  currentCertStart.value = toDateOnly(vo.certStartTime);
  currentCertEnd.value = toDateOnly(vo.certEndTime);
};

/** 用详情回填申请人信息 */
const fillApplicantFromDetail = (vo: DataPropertyVo) => {
  formData.dataName = vo.dataName || formData.dataName;
  formData.applicationNo = vo.propertyNo || formData.applicationNo;
  formData.applicantName = vo.applicantName || '';
  formData.applicantType = vo.applicantType || '';
  formData.applicantCertNo = vo.applicantCertNo || '';
  formData.applicantContactName = vo.applicantContactName || '';
  formData.applicantPhone = vo.applicantPhone || '';
  formData.applicantAddress = vo.applicantAddress || '';
  fillCurrentValidity(vo);
  if (isResubmit.value) {
    formData.remark = vo.remark || vo.renewalRemark || formData.remark;
    formData.renewTime = (vo.renewTime || '').slice(0, 10);
  }
};

/** 加载产权详情与证书有效期 */
const loadDetail = async () => {
  if (!propertyId.value) return;

  loadingDetail.value = true;
  try {
    const res = (await getDataPropertyInfo({
      propertyId: propertyId.value,
      registrationType: isResubmit.value ? '3' : '0'
    })) as unknown as { data?: DataPropertyVo };

    if (res.data) {
      fillApplicantFromDetail(res.data);
      propertyId.value = res.data.propertyId ?? propertyId.value;
    }

    // 证书详情补充更准确的有效期（已过期/已颁证场景）
    try {
      const certRes = (await getDataPropertyCertificateDetail({ propertyId: propertyId.value })) as unknown as {
        data?: { certStartTime?: string; certEndTime?: string };
      };
      if (certRes.data?.certEndTime || certRes.data?.certStartTime) {
        fillCurrentValidity({
          certStartTime: certRes.data.certStartTime || currentCertStart.value,
          certEndTime: certRes.data.certEndTime || currentCertEnd.value
        });
      }
    } catch {
      // 无证书详情时沿用登记详情中的有效期
    }
  } catch (err) {
    console.error('加载续期登记详情失败：', err);
  } finally {
    loadingDetail.value = false;
  }
};

/** 打开续期登记弹窗 */
const open = (row?: Record<string, unknown>, options?: OpenOptions) => {
  resetForm();
  isResubmit.value = !!options?.resubmit;
  visible.value = true;
  propertyId.value = (row?.propertyId as number | string | undefined) ?? (row?.id as number | string | undefined);
  formData.dataName = String(row?.dataName || row?.propertyName || '');
  formData.applicationNo = String(row?.applicationNo || row?.propertyNo || '');
  // 列表行可能已带证书到期日，先占位展示（不用数据时域）
  currentCertStart.value = toDateOnly(String(row?.certStartTime || ''));
  currentCertEnd.value = toDateOnly(String(row?.certEndTime || ''));
  if (propertyId.value) {
    loadDetail();
  }
};

/** 重置表单 */
const resetForm = () => {
  Object.assign(formData, getInitialFormData());
  submitLoading.value = false;
  loadingDetail.value = false;
  propertyId.value = undefined;
  isResubmit.value = false;
  currentCertStart.value = '';
  currentCertEnd.value = '';
};

/** 关闭弹窗 */
const handleClose = () => {
  visible.value = false;
  formRef.value?.resetFields();
  resetForm();
};

/** 组装续期提交参数 */
const buildPayload = (): DataPropertyCancelPayload => ({
  propertyId: propertyId.value as number | string,
  resubmitFlag: isResubmit.value,
  applicantName: formData.applicantName.trim(),
  applicantType: formData.applicantType,
  applicantCertNo: formData.applicantCertNo.trim(),
  applicantContactName: formData.applicantContactName.trim(),
  applicantPhone: formData.applicantPhone.trim(),
  applicantAddress: formData.applicantAddress.trim(),
  remark: formData.remark.trim(),
  renewTime: formData.renewTime ? `${formData.renewTime} 00:00:00` : ''
});

/** 提交续期登记 */
const handleSubmit = async () => {
  if (!formRef.value) return;

  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  if (!propertyId.value) {
    ElMessage.error('缺少产权 ID，无法提交续期登记');
    return;
  }

  submitLoading.value = true;
  try {
    await checkDataPropertySubmit({ propertyId: propertyId.value });
    await renewDataPropertyRegister(buildPayload());
    ElMessage.success(isResubmit.value ? '重新提交成功' : '续期登记提交成功');
    emit('success');
    handleClose();
  } catch (err) {
    console.error('续期登记提交失败：', err);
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
    min-height: 100px;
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

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
