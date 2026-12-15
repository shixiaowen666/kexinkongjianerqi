<!--
  标题：         ConnectorApplyDetailDialog.vue
  功能：         连接器只读详情弹窗（审批中详情 / 连接器详情-审核通过展示）
  当前版本：     1.1
  开发信息：     Created by 姚磊 on 2026-08-14
  修改记录：     8-17 姚磊 新增审核通过场景：按 connectorId 拉详情
                  9-16 姚磊 新增连接器登录地址（接入连接器地址下方）
  -->
<template>
  <el-dialog
    v-model="visible"
    title="连接器详情"
    width="720px"
    align-center
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="connector-apply-detail-dialog"
    @closed="handleClosed"
  >
    <div v-loading="loading" class="dialog-body">
      <el-form :model="formData" label-width="180px" label-position="right" class="detail-form no-form-label-tooltip" disabled>
        <div class="section-title"><span class="title-bar" /><span class="title-text">连接器信息</span></div>
        <el-form-item label="连接器名称">
          <el-input v-model="formData.connectorName" />
        </el-form-item>
        <el-form-item label="网络接入类型">
          <el-select v-model="formData.connectorJoinType" class="w-full" placeholder="-">
            <el-option v-for="item in network_access_type" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="连接器类型">
          <el-select v-model="formData.connectorType" class="w-full" placeholder="-">
            <el-option v-for="item in connector_type" :key="item.value" :label="item.label" :value="Number(item.value)" />
          </el-select>
        </el-form-item>
        <el-form-item label="物理设备唯一标识">
          <el-input v-model="formData.connectorMac" />
        </el-form-item>
        <el-form-item label="接入连接器地址">
          <el-input v-model="formData.accessAddr" />
        </el-form-item>
        <el-form-item label="连接器登录地址">
          <el-input v-model="formData.loginUrl" />
        </el-form-item>
        <el-form-item label="产品SN号">
          <el-input v-model="formData.connectorSN" />
        </el-form-item>

        <div class="section-title"><span class="title-bar" /><span class="title-text">接入主体信息</span></div>
        <template v-if="subjectCategory === '0'">
          <el-form-item label="姓名">
            <el-input v-model="formData.realName" />
          </el-form-item>
          <el-form-item label="身份证号">
            <el-input v-model="formData.certNo" />
          </el-form-item>
        </template>
        <template v-else>
          <el-form-item label="供应商名称">
            <el-input v-model="formData.supplierName" />
          </el-form-item>
          <el-form-item label="供应商统一社会信用代码">
            <el-input v-model="formData.supplierCode" />
          </el-form-item>
        </template>

        <el-form-item label="凭证文件" class="cert-upload-item">
          <drag-file-upload
            v-model="formData.csrOssId"
            disabled
            :file-name="formData.certFileName"
            :file-url="formData.certFileUrl"
            :file-type="['csr', 'pem']"
            :file-size="10"
            :action="csrUploadAction"
          />
        </el-form-item>
      </el-form>
    </div>
    <template #footer>
      <el-button type="primary" @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { getCurrentInstance, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { getConnectorApplyDetail, getConnectorDetail } from '@/api/userCenter/myIdentity';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { network_access_type, connector_type } = toRefs<any>(proxy?.useDict('network_access_type', 'connector_type'));
const csrUploadAction = `${import.meta.env.VITE_APP_BASE_API}/data-trade/connConnector/uploadCsr`;

const visible = ref(false);
const loading = ref(false);
/** 0个人 1企业 */
const subjectCategory = ref('1');

const formData = reactive({
  connectorName: '',
  connectorJoinType: '' as string | number,
  connectorType: undefined as number | undefined,
  connectorMac: '',
  accessAddr: '',
  loginUrl: '',
  connectorSN: '',
  realName: '',
  certNo: '',
  supplierName: '',
  supplierCode: '',
  csrOssId: '',
  certFileName: '',
  certFileUrl: ''
});

const resetForm = () => {
  formData.connectorName = '';
  formData.connectorJoinType = '';
  formData.connectorType = undefined;
  formData.connectorMac = '';
  formData.accessAddr = '';
  formData.loginUrl = '';
  formData.connectorSN = '';
  formData.realName = '';
  formData.certNo = '';
  formData.supplierName = '';
  formData.supplierCode = '';
  formData.csrOssId = '';
  formData.certFileName = '';
  formData.certFileUrl = '';
  subjectCategory.value = '1';
};

const fillForm = (data: Record<string, any>) => {
  subjectCategory.value = String(data.subjectType ?? '1') === '0' ? '0' : '1';
  formData.connectorName = data.connectorName || '';
  formData.connectorJoinType = data.connectorJoinType != null && data.connectorJoinType !== '' ? String(data.connectorJoinType) : '';
  formData.connectorType = data.connectorType != null && data.connectorType !== '' ? Number(data.connectorType) : undefined;
  formData.connectorMac = data.connectorMac || '';
  formData.accessAddr = data.accessAddr || '';
  formData.loginUrl = data.loginUrl || '';
  formData.connectorSN = data.connectorSN || '';
  if (subjectCategory.value === '0') {
    formData.realName = data.ownerIdentityName || data.supplierName || '';
    formData.certNo = data.ownerIdentityId || data.supplierCode || '';
  } else {
    formData.supplierName = data.supplierName || data.ownerIdentityName || '';
    formData.supplierCode = data.supplierCode || '';
  }
  formData.csrOssId = data.csrOssId || '';
  formData.certFileName = data.csrFileName || '';
  formData.certFileUrl = data.csrFileUrl || '';
};

const loadAndShow = async (fetcher: () => Promise<any>) => {
  resetForm();
  visible.value = true;
  loading.value = true;
  try {
    const res = await fetcher();
    fillForm(res?.data ?? res ?? {});
  } catch {
    // 错误已由全局拦截器处理
  } finally {
    loading.value = false;
  }
};

/**
 * 审批中的详情：GET /connConnectorApply/{applyId}
 */
const open = async (applyId: string | number) => {
  if (applyId == null || applyId === '') {
    ElMessage.warning('缺少申请单标识');
    return;
  }
  await loadAndShow(() => getConnectorApplyDetail(applyId));
};

/**
 * 连接器详情（审核通过展示）：GET /connConnector/{connectorId}
 */
const openByConnectorId = async (connectorId: string | number) => {
  if (connectorId == null || connectorId === '') {
    ElMessage.warning('缺少连接器标识');
    return;
  }
  await loadAndShow(() => getConnectorDetail(connectorId));
};

const handleClosed = () => {
  resetForm();
};

defineExpose({ open, openByConnectorId });
</script>

<style scoped lang="scss">
.dialog-body {
  max-height: 65vh;
  overflow: auto;
  padding: 0 8px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 8px 0 16px;

  .title-bar {
    width: 3px;
    height: 16px;
    background-color: #177fff;
    border-radius: 2px;
  }

  .title-text {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }
}

.detail-form {
  max-width: 640px;
  margin: 0 auto;

  :deep(.el-form-item) {
    margin-bottom: 18px;
  }
}

.w-full {
  width: 100%;
}

.cert-upload-item {
  align-items: flex-start;

  :deep(.el-form-item__label) {
    height: 32px;
    line-height: 32px;
    padding-top: 0;
  }
}
</style>
