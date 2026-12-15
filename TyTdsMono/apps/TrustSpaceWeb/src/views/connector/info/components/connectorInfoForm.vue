<!--
  标题：         新增连接器
  功能：         填写连接器信息并提交注册申请
  说明：         包含连接器信息、供应商信息、凭证文件三个区域
  当前版本：     1.0
  创建信息：     Created by 曹奇虎 on 2026-06-10
  修改记录：
  修改人：        曹奇虎
    - 2026-06-10：新增连接器注册表单页面
  修改人：        XXX
    - 2026-08-04：凭证文件改为拖拽上传样式，补充大小校验与已上传文件删除
    - 2026-08-04：上传区改为复用全局组件 DragFileUpload
    - 2026-09-17：去掉供应商信息白色内容区最小高度导致的下方多余留白
  修改人：        沈鑫
    - 2026-11-09：表单校验提示细化，补充具体字段名称（供应商字段提示改为「请选择」）
-->
<template>
  <div class="connector-form-page detail-page-layout">
    <div class="detail-page-body">
      <div class="page-header" @click="goBack">
        <img src="@/assets/images/back.png" alt="" />
        <span>返回</span>
      </div>
      <el-form ref="formRef" :model="form" :rules="rules" class="form-body no-form-label-tooltip" label-width="142px">
        <div class="form-section">
          <div class="section-title">连接器信息</div>
          <div class="section-panel">
            <el-row :gutter="24">
              <el-col :span="8">
                <el-form-item label="连接器名称" prop="connectorName">
                  <el-input v-model="form.connectorName" placeholder="请输入连接器名称" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="网络接入类型" prop="connectorJoinType">
                  <el-select v-model="form.connectorJoinType" class="form-field" placeholder="请选择网络接入类型">
                    <el-option v-for="dict in network_access_type" :key="dict.value" :label="dict.label" :value="Number(dict.value)" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="连接器类型" prop="connectorType">
                  <el-select v-model="form.connectorType" class="form-field" placeholder="请选择连接器类型" @change="changeConnectorType">
                    <el-option v-for="dict in connector_type" :key="dict.value" :label="dict.label" :value="Number(dict.value)" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="物理设备唯一标识" prop="connectorMac">
                  <el-input v-model="form.connectorMac" placeholder="请输入设备MAC地址" :disabled="form.connectorType === 3" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="接入连接器地址" prop="accessAddr">
                  <el-input v-model="form.accessAddr" placeholder="请输入接入连接器地址" :disabled="form.connectorType === 3" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="产品SN号" prop="connectorSN">
                  <el-input v-model="form.connectorSN" placeholder="请输入产品SN号" />
                </el-form-item>
              </el-col>
              <!-- <el-col :span="6">
                <el-form-item label="版本" prop="connectorVersion">
                  <el-input v-model="form.connectorVersion" placeholder="请输入" />
                </el-form-item>
              </el-col> -->
              <!-- <el-col :span="6">
                <el-form-item label="物理设备标识" prop="physicalDeviceId">
                  <el-input v-model="form.physicalDeviceId" placeholder="请输入" />
                </el-form-item>
              </el-col> -->
            </el-row>
          </div>
        </div>

        <div class="form-section">
          <div class="section-title">供应商信息</div>
          <div class="section-panel">
            <el-row :gutter="24">
              <el-col :span="8">
                <el-form-item label="供应商名称" prop="supplierName">
                  <el-select v-model="form.supplierUserId" class="form-field" placeholder="请选择供应商名称" @change="handleSupplierChange">
                    <el-option v-for="item in supplierOptions" :key="item.value" :label="item.label" :value="item.value" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label-width="182px" :key="supplierCodeLabel" prop="supplierCode" :label="supplierCodeLabel">
                  <el-input v-model="form.supplierCode" disabled placeholder="" />
                </el-form-item>
              </el-col>
            </el-row>
          </div>
        </div>

        <div class="form-section">
          <div class="section-title">凭证文件</div>
          <div class="section-panel credential-panel">
            <drag-file-upload
              v-model="form.csrOssId"
              :disabled="form.connectorType === 3"
              :file-name="certFileName"
              :file-url="certFileUrl"
              :file-type="['csr', 'pem']"
              :file-size="MAX_FILE_SIZE_MB"
              :action="csrUploadUrl"
              @uploaded="handleCsrUploaded"
              @removed="handleCsrRemoved"
            />
          </div>
        </div>
      </el-form>
    </div>
    <div class="detail-page-footer">
      <el-button plain @click="goBack">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="submitForm">提交</el-button>
    </div>
  </div>
</template>

<script lang="ts" setup name="ConnectorInfoForm">
import { reactive, ref, getCurrentInstance, toRefs, onMounted } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { addConnectorInfo, listCertifiedSubjectOptions, connConnectorSaas } from '@/api/connector/info';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { network_access_type, connector_type } = toRefs<any>(proxy?.useDict('network_access_type', 'connector_type'));

const form = reactive<Record<string, any>>({
  csrOssId: '',
  connectorName: '',
  connectorJoinType: undefined,
  connectorType: undefined,
  connectorMac: '',
  accessAddr: '',
  connectorSN: '',
  connectorVersion: '',
  physicalDeviceId: '',
  supplierUserId: undefined,
  supplierName: '',
  supplierCode: '',
  subjectType: undefined,
  ownerIdentityName: '',
  ownerIdentityId: '',
  userId: undefined,
  companyId: undefined,
  loginUrl: '',
  ifAutoStartFlow: true
});

const formRef = ref<FormInstance>();
const submitLoading = ref(false);
const supplierOptions = ref<any[]>([]);
const selectedSubject = ref<any>(null);
/** 凭证回显专用，不随表单提交 */
const certFileName = ref('');
const certFileUrl = ref('');
const MAX_FILE_SIZE_MB = 10;
const csrUploadUrl = import.meta.env.VITE_APP_BASE_API + '/basic-support/connConnector/uploadCsr';

const handleCsrUploaded = (data: DragFileUploadResult) => {
  certFileUrl.value = data.url || '';
  certFileName.value = data.fileName || '';
};

const handleCsrRemoved = () => {
  certFileUrl.value = '';
  certFileName.value = '';
};

const supplierCodeLabel = ref('供应商统一社会信用代码');
const loadSupplierOptions = async () => {
  const res = await listCertifiedSubjectOptions();
  supplierOptions.value = res.data || [];
};

const handleSupplierChange = (value: string | number) => {
  const option = supplierOptions.value.find((item) => String(item.value) === String(value));
  selectedSubject.value = option || null;
  form.supplierName = option?.supplierName || '';
  form.supplierCode = option?.supplierCode || '';
  form.ownerIdentityName = option?.ownerIdentityName || '';
  form.ownerIdentityId = option?.ownerIdentityId || '';
  form.userId = option?.userId ?? undefined;
  if (option?.subjectType) {
    supplierCodeLabel.value = option?.subjectType == '0' ? '身份证' : '供应商统一社会信用代码';
  }
};

// 校验提示需带具体字段名称，便于用户定位未填项；supplierName/supplierCode 由选择供应商后自动带入，提示为「请选择」
const rules: FormRules = {
  connectorName: [{ required: true, message: '请输入连接器名称', trigger: 'blur' }],
  connectorJoinType: [{ required: true, message: '请选择网络接入类型', trigger: 'change' }],
  connectorType: [{ required: true, message: '请选择连接器类型', trigger: 'change' }],
  connectorMac: [{ required: true, message: '请输入物理设备唯一标识', trigger: 'blur' }],
  accessAddr: [{ required: true, message: '请输入接入连接器地址', trigger: 'blur' }],
  connectorVersion: [{ required: true, message: '请输入版本号', trigger: 'blur' }],
  physicalDeviceId: [{ required: true, message: '请输入物理设备标识', trigger: 'blur' }],
  supplierName: [{ required: true, message: '请选择供应商名称', trigger: 'change' }],
  supplierCode: [{ required: true, message: '请选择供应商', trigger: 'change' }]
};

/** SAAS：回填 MAC / 接入地址 / 凭证并禁用；提交另带 companyId、loginUrl */
const changeConnectorType = async (val: number) => {
  if (val !== 3) {
    form.connectorMac = '';
    form.accessAddr = '';
    form.csrOssId = '';
    form.companyId = undefined;
    form.loginUrl = '';
    certFileUrl.value = '';
    certFileName.value = '';
    return;
  }
  const res: any = await connConnectorSaas();
  const data = res?.data ?? res ?? {};
  form.connectorMac = data.connectorMac || '';
  form.accessAddr = data.accessAddr || '';
  form.csrOssId = data.csrOssId || '';
  form.companyId = data.companyId;
  form.loginUrl = data.loginUrl || '';
  certFileUrl.value = data.csrFileUrl || '';
  certFileName.value = data.csrFileName || '';
};

const goBack = () => {
  router.back();
};

onMounted(() => {
  loadSupplierOptions();
});

const submitForm = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return;
    submitLoading.value = true;
    try {
      await addConnectorInfo(form);
      ElMessage.success('新增成功');
      router.back();
    } finally {
      submitLoading.value = false;
    }
  });
};
</script>

<style lang="scss" scoped>
.connector-form-page {
  // background: #f8f8fc;
  width: 100%;

  .detail-page-body {
    padding: 14px 18px 16px;
  }
}

.page-header {
  display: flex;
  align-items: center;
  width: 100%;
  height: 56px;
  padding: 0 20px;
  margin-bottom: 12px;
  // margin-top: 14px;
  color: #333333;
  font-size: 16px;
  font-weight: normal;
  line-height: 23px;
  background: #ffffff;
  border-radius: 8px;
  cursor: pointer;

  img {
    width: 24px;
    height: 24px;
  }
}

.form-body {
  margin-top: 0;
}

.form-section {
  margin-top: 18px;
}

.form-section:first-child {
  margin-top: 0;
}

.section-title {
  position: relative;
  margin-bottom: 24px;
  padding-left: 10px;
  color: #1f2937;
  font-size: 14px;

  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 3px;
    height: 14px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

.section-panel {
  padding: 18px 14px 22px;
  background: #fff;
  border: 0;
}

.section-panel {
  :deep(.el-row) {
    row-gap: 26px;
  }

  :deep(.el-form-item) {
    margin-bottom: 0;
  }

  :deep(.el-form-item__label) {
    padding-right: 12px;
    color: #303133;
    font-size: 14px;
    font-weight: 400;
  }

  :deep(.el-input),
  :deep(.el-select) {
    width: 220px;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: 34px;
    // background: #fff !important;
    // border: 1px solid #dcdfe6 !important;
    border-radius: 2px;
    box-shadow: none !important;
  }
}

.form-field {
  width: 220px;
}

.form-label-tooltip {
  display: inline-block;
  max-width: 92px;
  overflow: hidden;
  vertical-align: middle;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.credential-panel {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-height: 102px;
  padding: 18px 34px 22px;
}
</style>
