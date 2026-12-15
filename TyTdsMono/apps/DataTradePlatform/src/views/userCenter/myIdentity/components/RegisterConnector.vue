<!--
  标题：         RegisterConnector.vue
  功能：         注册连接器（个人/企业共用，按 subjectCategory 区分接入主体）
  当前版本：     1.1
  开发信息：     Created by  姚磊 on 2026-07-26
  修改记录：     7-26 姚磊  注册连接器 接口联调
                2026-08-13：SAAS连接器类型对接
                9-4 姚磊 UI优化修改
 -->
<template>
  <div class="detail-page-layout register-connector-page">
    <div v-loading="loading" class="detail-page-body">
      <BackBar @click="handleBack" />
      <div class="edit-card">
        <el-form
          ref="formRef"
          :model="formData"
          :rules="rules"
          label-width="180px"
          label-position="right"
          class="register-form no-form-label-tooltip"
        >
          <div class="section-title"><span class="title-bar" /><span class="title-text">连接器信息</span></div>
          <el-form-item label="连接器名称" prop="connectorName" required
            ><el-input v-model="formData.connectorName" placeholder="请输入连接器名称"
          /></el-form-item>
          <el-form-item label="网络接入类型" prop="connectorJoinType" required
            ><el-select v-model="formData.connectorJoinType" placeholder="请选择网络接入类型" clearable class="w-full"
              ><el-option v-for="item in network_access_type" :key="item.value" :label="item.label" :value="item.value" /></el-select
          ></el-form-item>
          <el-form-item label="连接器类型" prop="connectorType" required>
            <el-select v-model="formData.connectorType" placeholder="请选择连接器类型" clearable class="w-full" @change="handleConnectorTypeChange">
              <el-option v-for="item in connector_type" :key="item.value" :label="item.label" :value="Number(item.value)" />
            </el-select>
          </el-form-item>
          <el-form-item label="物理设备唯一标识" prop="connectorMac" required
            ><el-input v-model="formData.connectorMac" v-no-chinese placeholder="请输入设备MAC地址" :disabled="formData.connectorType === 3"
          /></el-form-item>
          <el-form-item label="接入连接器地址" prop="accessAddr" required
            ><el-input v-model="formData.accessAddr" v-no-chinese placeholder="请输入接入连接器地址" :disabled="formData.connectorType === 3"
          /></el-form-item>
          <el-form-item label="产品SN号" prop="connectorSN"><el-input v-model="formData.connectorSN" placeholder="请输入产品SN号" /></el-form-item>
          <div class="section-title"><span class="title-bar" /><span class="title-text">接入主体信息</span></div>
          <template v-if="subjectCategory === '0'">
            <el-form-item label="姓名" prop="realName" required
              ><el-input v-model="formData.realName" placeholder="请输入姓名" disabled
            /></el-form-item>
            <el-form-item label="身份证号" prop="certNo" required
              ><el-input v-model="formData.certNo" placeholder="请输入身份证号" maxlength="18" disabled
            /></el-form-item>
          </template>
          <template v-else-if="subjectCategory === '1'">
            <el-form-item label="供应商名称" prop="supplierName" required
              ><el-input v-model="formData.supplierName" placeholder="请输入供应商名称" disabled
            /></el-form-item>
            <el-form-item label="供应商统一社会信用代码" prop="supplierCode" required
              ><el-input v-model="formData.supplierCode" placeholder="请输入供应商统一社会信用代码" maxlength="18" disabled
            /></el-form-item>
          </template>
          <div class="section-title"><span class="title-bar" /><span class="title-text">凭证文件</span></div>
          <div class="cert-upload-block">
            <drag-file-upload
              v-model="formData.csrOssId"
              :disabled="formData.connectorType === 3"
              :file-name="formData.certFileName"
              :file-url="formData.certFileUrl"
              :file-type="['csr', 'pem']"
              :file-size="10"
              :action="csrUploadAction"
              drag-text="点击或将文件拖拽到这里上传"
              @uploaded="handleCertUploaded"
              @removed="handleCertRemoved"
            />
          </div>
        </el-form>
      </div>
    </div>
    <div class="detail-page-footer">
      <el-button type="primary" plain @click="handleBack">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">确认</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { BackBar } from '@trustspace/components';
import { useRoute, useRouter } from 'vue-router';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';
import { connConnectorSaas, getCurrentUserIdentity, submitConnectorAndStartFlow, submitConnectorUpdate } from '@/api/userCenter/myIdentity';
import type { ConnectorProgressDetailVO, ConnectorRegisterPayload } from '@/api/userCenter/myIdentity/types';
import { takeConnectorResubmitDraft } from '@/api/userCenter/myIdentity/types';

/** 字典 connector_type：SAAS = 3（与基础支撑 connectorInfoForm 一致） */
const SAAS_CONNECTOR_TYPE = 3;

const route = useRoute();
const router = useRouter();
/** 编辑模式：query.mode=edit，提交走 submitUpdate */
const isEditMode = computed(() => String(route.query.mode || '') === 'edit');
const editingConnectorId = ref<string | number>();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { network_access_type, connector_type } = toRefs<any>(proxy?.useDict('network_access_type', 'connector_type'));
/** 与原 CommitmentFileUpload 一致：走连接器 CSR 专用上传接口 */
const csrUploadAction = `${import.meta.env.VITE_APP_BASE_API}/data-trade/connConnector/uploadCsr`;
const subjectCategory = computed(() => {
  const fromMeta = route.meta?.subjectCategory;
  if (fromMeta === '0' || fromMeta === '1') return fromMeta;
  if (route.name === 'userMyIdentityCompanyRegisterConnector') {
    return '1';
  }
  return '0';
});
const formRef = ref<FormInstance>();
const loading = ref(false);
const submitting = ref(false);
const ownerIdentityId = ref('');
const ownerIdentityName = ref('');
const formData = reactive({
  connectorName: '',
  connectorJoinType: '' as string | number,
  /** 与基础支撑一致：字典值转 Number，SaaS 为 3 */
  connectorType: undefined as number | undefined,
  connectorMac: '',
  accessAddr: '',
  connectorSN: '',
  connectorVersion: '',
  physicalDeviceId: '',
  realName: '',
  certNo: '',
  supplierName: '',
  supplierCode: '',
  /** 凭证文件 ossId（提交 csrOssId） */
  csrOssId: '',
  /** 凭证回显专用，不随表单提交 */
  certFileName: '',
  certFileUrl: '',
  /** SAAS generateTenant 回填，提交时一并带上（同基础支撑 form） */
  companyId: undefined as number | string | undefined,
  loginUrl: ''
});

const rules = computed<FormRules>(() => {
  const base: FormRules = {
    connectorName: [{ required: true, message: '请输入连接器名称', trigger: 'blur' }],
    connectorJoinType: [{ required: true, message: '请选择网络接入类型', trigger: 'change' }],
    connectorType: [{ required: true, message: '请选择连接器类型', trigger: 'change' }],
    connectorMac: [{ required: true, message: '请输入设备MAC地址', trigger: 'blur' }],
    accessAddr: [{ required: true, message: '请输入接入连接器地址', trigger: 'blur' }]
  };
  if (subjectCategory.value === '0') {
    base.realName = [{ required: true, message: '请输入姓名', trigger: 'blur' }];
    base.certNo = [{ required: true, message: '请输入身份证号', trigger: 'blur' }];
  } else {
    base.supplierName = [{ required: true, message: '请输入供应商名称', trigger: 'blur' }];
    base.supplierCode = [{ required: true, message: '请输入供应商统一社会信用代码', trigger: 'blur' }];
  }
  return base;
});

const handleBack = () => {
  router.push('/userMyIdentity');
};

/**
 * SAAS：回填 MAC / 接入地址 / 凭证并禁用；提交另带 companyId、loginUrl
 */
const handleConnectorTypeChange = async (val: number | string | undefined) => {
  if (Number(val) !== SAAS_CONNECTOR_TYPE) {
    formData.connectorMac = '';
    formData.accessAddr = '';
    formData.csrOssId = '';
    formData.companyId = undefined;
    formData.loginUrl = '';
    formData.certFileUrl = '';
    formData.certFileName = '';
    return;
  }
  const res: any = await connConnectorSaas();
  const data = res?.data ?? res ?? {};
  formData.connectorMac = data.connectorMac || '';
  formData.accessAddr = data.accessAddr || '';
  formData.csrOssId = data.csrOssId || '';
  formData.companyId = data.companyId;
  formData.loginUrl = data.loginUrl || '';
  formData.certFileUrl = data.csrFileUrl || '';
  formData.certFileName = data.csrFileName || '';
};

/** 按进度/详情接口 connector 回填连接器字段；主体身份信息由 loadIdentity 提供，不在此覆盖 */
const applyConnectorDraft = (connector: ConnectorProgressDetailVO) => {
  if (connector.connectorId != null && connector.connectorId !== '') {
    editingConnectorId.value = connector.connectorId;
  }
  if (connector.connectorName != null) formData.connectorName = String(connector.connectorName);
  if (connector.connectorJoinType != null && connector.connectorJoinType !== '') {
    formData.connectorJoinType = String(connector.connectorJoinType);
  }
  if (connector.connectorType != null && connector.connectorType !== '') {
    formData.connectorType = Number(connector.connectorType);
  }
  if (connector.connectorMac != null) formData.connectorMac = String(connector.connectorMac);
  if (connector.accessAddr != null) formData.accessAddr = String(connector.accessAddr);
  if (connector.connectorSN != null) formData.connectorSN = String(connector.connectorSN);
  if (connector.connectorVersion != null) formData.connectorVersion = String(connector.connectorVersion);
  if (connector.physicalDeviceId != null) formData.physicalDeviceId = String(connector.physicalDeviceId);

  if (connector.csrOssId || connector.csrFileUrl) {
    formData.csrOssId = String(connector.csrOssId || '');
    formData.certFileName = connector.csrFileName || '凭证文件';
    formData.certFileUrl = connector.csrFileUrl || '';
  }
  if (connector.companyId != null) formData.companyId = connector.companyId;
  if (connector.loginUrl != null) formData.loginUrl = String(connector.loginUrl);
};

const handleCertUploaded = (data: DragFileUploadResult) => {
  formData.certFileName = data.fileName || '';
  formData.certFileUrl = data.url || '';
};

const handleCertRemoved = () => {
  // SAAS 时上传区禁用，与基础支撑一致不清理
  if (formData.connectorType === SAAS_CONNECTOR_TYPE) return;
  formData.certFileName = '';
  formData.certFileUrl = '';
  formData.csrOssId = '';
};

const loadIdentity = async () => {
  loading.value = true;
  try {
    const res = await getCurrentUserIdentity();
    const data = res?.data ?? res;
    if (subjectCategory.value === '0') {
      const person = data?.personApply || {};
      formData.realName = person.realName ?? '';
      formData.certNo = person.certNo ?? '';
      ownerIdentityId.value = person.identityId ?? '';
      ownerIdentityName.value = person.realName ?? '';
    } else {
      const company = data?.companyApply || {};
      ownerIdentityId.value = company.identityId ?? '';
      ownerIdentityName.value = company.orgName ?? '';
      formData.supplierName = company.orgName ?? '';
      formData.supplierCode = company.creditCode ?? '';
    }
    const draft = takeConnectorResubmitDraft();
    if (draft) applyConnectorDraft(draft);
  } catch {
    ElMessage.warning('获取身份信息失败');
  } finally {
    loading.value = false;
  }
};

/**
 * 提交体：业务字段 + ifAutoStartFlow
 * SAAS 时额外带 companyId、loginUrl（与基础支撑提交整个 form 一致）
 */
const buildPayload = (): ConnectorRegisterPayload => {
  const isPerson = subjectCategory.value === '0';
  return {
    connectorName: formData.connectorName,
    connectorJoinType: formData.connectorJoinType,
    connectorType: formData.connectorType as number | string,
    connectorMac: formData.connectorMac,
    accessAddr: formData.accessAddr,
    connectorSN: formData.connectorSN || undefined,
    connectorVersion: formData.connectorVersion,
    physicalDeviceId: formData.physicalDeviceId,
    ownerIdentityName: isPerson ? formData.realName : ownerIdentityName.value || formData.supplierName,
    ownerIdentityId: ownerIdentityId.value || (isPerson ? formData.certNo : formData.supplierCode),
    supplierName: isPerson ? formData.realName : formData.supplierName,
    supplierCode: isPerson ? formData.certNo : formData.supplierCode,
    csrOssId: formData.csrOssId || undefined,
    ifAutoStartFlow: true,
    companyId: formData.companyId,
    loginUrl: formData.loginUrl || undefined
  };
};

const handleSubmit = async () => {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  if (!formData.csrOssId) {
    ElMessage.warning('请上传凭证文件');
    return;
  }
  submitting.value = true;
  try {
    const payload = buildPayload();
    if (isEditMode.value) {
      if (editingConnectorId.value == null || editingConnectorId.value === '') {
        ElMessage.warning('缺少连接器标识');
        return;
      }
      await submitConnectorUpdate({ ...payload, connectorId: editingConnectorId.value });
    } else {
      // 驳回后重新认证：进度页回填带出的 connectorId 一并提交，供后端关联原连接器
      const connectorId = editingConnectorId.value != null && editingConnectorId.value !== '' ? editingConnectorId.value : undefined;
      await submitConnectorAndStartFlow(connectorId ? { ...payload, connectorId } : payload);
    }
    ElMessage.success('提交成功');
    handleBack();
  } finally {
    submitting.value = false;
  }
};
onMounted(loadIdentity);
</script>

<style scoped lang="scss">
.register-connector-page {
  .edit-card {
    background: #fff;
    border-radius: 8px;
    padding: 24px 32px 32px;
  }
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 16px -16px;
  padding: 12px;
  background-color: #fbfafb;
  border-radius: 4px;

  .title-bar {
    width: 3px;
    height: 16px;
    background-color: #177fff;
    border-radius: 2px;
  }

  .title-text {
    font-size: 14px;
    font-weight: 600;
    color: #303133;
  }
}

.register-form {
  width: 100%;

  :deep(.el-form-item) {
    max-width: 640px;
    margin-left: auto;
    margin-right: auto;
    margin-bottom: 20px;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    background-color: #f5f7fa;
    box-shadow: none;
  }
}

.w-full {
  width: 100%;
}

.cert-upload-block {
  max-width: 640px;
  margin: 0 auto;

  :deep(.drag-file-upload) {
    width: 100%;
    max-width: 100%;
  }
}
</style>
