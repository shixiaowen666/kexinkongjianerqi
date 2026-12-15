<!--
  标题：         注销登记弹窗
  功能：         数据产权注销登记表单弹窗，对接 cancelRegister
  当前版本：     1.2
  开发信息：     Created by 吴威振 on 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-07-21：数据产权登记接口联调（列表/详情/首次登记/变更/续期/注销）；流程步骤按状态动态展示
    -  2026-08-18：提交前调用 checkSubmit 制单校验
    -  2026-09-01：申请人类型改用字典 dt_org_type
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

      <el-form-item label="注销事由" prop="remark">
        <el-input v-model="formData.remark" type="textarea" :rows="4" placeholder="请输入注销相关事由" clearable />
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

<script lang="ts" setup name="CancelDialog">
import { computed, getCurrentInstance, reactive, ref, toRefs } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import {
  cancelDataPropertyRegister,
  checkDataPropertySubmit,
  getDataPropertyInfo,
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

const dialogTitle = computed(() => (isResubmit.value ? '重新提交' : '注销登记'));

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
  remark: ''
});

const formData = reactive<FormData>(getInitialFormData());

const rules: FormRules = {
  dataName: [{ required: true, message: '请输入数据名称', trigger: 'blur' }],
  applicationNo: [{ required: true, message: '请输入申请编号', trigger: 'blur' }],
  applicantName: [{ required: true, message: '请输入申请人名称', trigger: 'blur' }],
  applicantType: [{ required: true, message: '请选择申请人类型', trigger: 'change' }],
  applicantCertNo: [{ required: true, message: '请输入证件号码', trigger: 'blur' }],
  applicantContactName: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  applicantPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  applicantAddress: [{ required: true, message: '请输入联系地址', trigger: 'blur' }],
  remark: [{ required: true, message: '请输入注销事由', trigger: 'blur' }]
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
  if (isResubmit.value) {
    formData.remark = vo.remark || vo.logoutRemark || formData.remark;
  }
};

/** 加载产权详情 */
const loadDetail = async () => {
  if (!propertyId.value) return;

  loadingDetail.value = true;
  try {
    const res = (await getDataPropertyInfo({
      propertyId: propertyId.value,
      registrationType: isResubmit.value ? '4' : '0'
    })) as unknown as { data?: DataPropertyVo };

    if (res.data) {
      fillApplicantFromDetail(res.data);
      propertyId.value = res.data.propertyId ?? propertyId.value;
    }
  } catch (err) {
    console.error('加载注销登记详情失败：', err);
  } finally {
    loadingDetail.value = false;
  }
};

/** 打开注销登记弹窗 */
const open = (row?: Record<string, unknown>, options?: OpenOptions) => {
  resetForm();
  isResubmit.value = !!options?.resubmit;
  visible.value = true;
  propertyId.value = (row?.propertyId as number | string | undefined) ?? (row?.id as number | string | undefined);
  formData.dataName = String(row?.dataName || row?.propertyName || '');
  formData.applicationNo = String(row?.applicationNo || row?.propertyNo || '');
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
};

/** 关闭弹窗 */
const handleClose = () => {
  visible.value = false;
  formRef.value?.resetFields();
  resetForm();
};

/** 组装注销提交参数 */
const buildPayload = (): DataPropertyCancelPayload => ({
  propertyId: propertyId.value as number | string,
  resubmitFlag: isResubmit.value,
  applicantName: formData.applicantName.trim(),
  applicantType: formData.applicantType,
  applicantCertNo: formData.applicantCertNo.trim(),
  applicantContactName: formData.applicantContactName.trim(),
  applicantPhone: formData.applicantPhone.trim(),
  applicantAddress: formData.applicantAddress.trim(),
  remark: formData.remark.trim()
});

/** 提交注销登记 */
const handleSubmit = async () => {
  if (!formRef.value) return;

  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  if (!propertyId.value) {
    ElMessage.error('缺少产权 ID，无法提交注销登记');
    return;
  }

  submitLoading.value = true;
  try {
    await checkDataPropertySubmit({ propertyId: propertyId.value });
    await cancelDataPropertyRegister(buildPayload());
    ElMessage.success(isResubmit.value ? '重新提交成功' : '注销登记提交成功');
    emit('success');
    handleClose();
  } catch (err) {
    console.error('注销登记提交失败：', err);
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
