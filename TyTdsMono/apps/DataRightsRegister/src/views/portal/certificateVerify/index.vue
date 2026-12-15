<!--
  标题：         index.vue
  功能：         证书核验
  说明：         门户按证书编号核验，调用 POST /certificate/verify，查询成功后直接预览证书
  当前版本：     1.5
  创建信息：     Created by  黄斌斌 on 2026-06-25
  修改记录：
  修改人：        黄斌斌
    -  2026-06-25：初版
  修改人：        杨一良
    -  2026-07-27：同步证书核验接口
    -  2026-08-31：对接 POST /certificate/verify，单接口核验并直接预览证书
 -->
<template>
  <PortalPageShell title="证书查询">
    <div class="search-wrapper">
      <el-form class="search-form" @submit.prevent>
        <div class="search-form-inner">
          <el-form-item class="search-input-item">
            <el-input
              v-model="certNo"
              placeholder="请输入证书编号"
              class="search-input"
              clearable
              @keyup.enter="handleVerify"
            >
              <template #suffix>
                <el-button type="primary" class="query-btn" :loading="loading" @click="handleVerify"> 查询 </el-button>
              </template>
            </el-input>
          </el-form-item>
        </div>
      </el-form>
    </div>

    <div v-loading="loading" class="certificate-verify__content">
      <div v-if="searched && !verifyResult" class="certificate-verify__empty">
        <div class="certificate-verify__empty-icon"></div>
        <h2 class="certificate-verify__empty-title">证书不存在</h2>
        <p class="certificate-verify__empty-desc">未找到该证书，请核对编号是否正确</p>
      </div>

      <div v-else-if="searched && verifyResult" class="certificate-verify__result">
        <div v-loading="previewLoading" class="certificate-verify__preview">
          <FileViewer
            v-if="previewReady"
            :is-dialog="false"
            :file-url="certificatePreviewUrl"
            :file-name="fileName || '登记证书.pdf'"
          />
        </div>
        <el-button
          type="primary"
          class="certificate-verify__result-btn"
          :disabled="!canDownload"
          :loading="downloading"
          @click="handleDownload"
        >
          下载证书
        </el-button>
      </div>
    </div>
  </PortalPageShell>
</template>

<script lang="ts" setup name="PortalCertificateVerify">
import { computed, onUnmounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import PortalPageShell from '../components/PortalPageShell.vue';
import FileViewer from '@/components/FileViewer/index.vue';
import {
  verifyCertificate,
  type CertificateVerifyResult,
  type CertificateVerifyVo
} from '@/api/dataProperty/certificate';
import { createCertificatePdfObjectUrl, triggerCertificatePdfDownload } from '@/utils/certificateDownload';

const certNo = ref('');
const loading = ref(false);
const downloading = ref(false);
const previewLoading = ref(false);
const previewReady = ref(false);
const searched = ref(false);
const verifyResult = ref<CertificateVerifyVo | null>(null);
const certificatePreviewUrl = ref('');

const canDownload = computed(() => {
  const id = verifyResult.value?.propertyTransId;
  return id !== undefined && id !== null && id !== '';
});

const fileName = computed(() => {
  const detail = verifyResult.value;
  if (!detail) return '';
  if (detail.certificateNo) return `${detail.certificateNo}.pdf`;
  return '登记证书.pdf';
});

const hasPreviewSource = (detail: CertificateVerifyVo) => {
  const id = detail.propertyTransId;
  return id !== undefined && id !== null && id !== '';
};

const revokeCertificatePreviewUrl = () => {
  if (certificatePreviewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(certificatePreviewUrl.value);
  }
  certificatePreviewUrl.value = '';
};

const resetPreview = () => {
  revokeCertificatePreviewUrl();
  previewReady.value = false;
  previewLoading.value = false;
};

/** 核验成功后自动加载证书预览 */
const autoPreviewCertificate = async (detail: CertificateVerifyVo) => {
  resetPreview();
  if (!hasPreviewSource(detail)) return;

  previewLoading.value = true;
  try {
    const url = await createCertificatePdfObjectUrl(detail.propertyTransId);
    if (!url) return;
    certificatePreviewUrl.value = url;
    previewReady.value = true;
  } finally {
    previewLoading.value = false;
  }
};

/** 按证书编号核验 */
const handleVerify = async () => {
  const certificateNo = certNo.value.trim();
  if (!certificateNo) {
    ElMessage.warning('请输入证书编号');
    searched.value = false;
    verifyResult.value = null;
    resetPreview();
    return;
  }

  loading.value = true;
  searched.value = true;
  verifyResult.value = null;
  resetPreview();

  try {
    const res = (await verifyCertificate({ certificateNo })) as unknown as CertificateVerifyResult;
    verifyResult.value = res.data || null;
    if (verifyResult.value) {
      await autoPreviewCertificate(verifyResult.value);
    }
  } catch (err) {
    console.error('证书核验请求失败：', err);
    verifyResult.value = null;
    resetPreview();
  } finally {
    loading.value = false;
  }
};

/** 下载证书：走 certificate/download（propertyTransId） */
const handleDownload = async () => {
  const detail = verifyResult.value;
  if (!detail || !canDownload.value || downloading.value) return;
  downloading.value = true;
  try {
    await triggerCertificatePdfDownload(detail.propertyTransId, fileName.value);
  } finally {
    downloading.value = false;
  }
};

onUnmounted(() => {
  revokeCertificatePreviewUrl();
});
</script>

<style lang="scss" scoped>
.search-wrapper {
  margin-bottom: 54px;
}

.search-form {
  .el-form-item {
    margin-bottom: 0;
  }

  .search-form-inner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
  }

  .search-input-item {
    margin-bottom: 0;
  }

  .search-input {
    width: 706px;

    &.el-input :deep(.el-input__wrapper) {
      height: 50px !important;
      background: #ffffff !important;
      border-radius: 8px !important;
      padding: 0 16px !important;
      box-shadow: none !important;
      border: 1px solid transparent !important;
      transition: all 0.3s;

      &:hover {
        border-color: #177fff !important;
      }

      &.is-focus {
        border-color: #177fff !important;
      }
    }

    :deep(.el-input__inner) {
      font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 14px;
      color: #2b2b26;
      line-height: 50px;
      height: 50px;
      background: transparent;
      padding-right: 100px;
      padding-left: 0;

      &::placeholder {
        font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', -apple-system, BlinkMacSystemFont, sans-serif;
        font-weight: normal;
        font-size: 14px;
        color: #999999;
        line-height: 19px;
      }
    }

    :deep(.el-input__suffix) {
      position: absolute;
      right: 6px;
      top: 50%;
      transform: translateY(-50%);
    }

    .query-btn {
      width: 84px;
      height: 38px;
      padding: 0;
      background: #177fff;
      border-color: #177fff;
      border-radius: 8px;
      color: #ffffff;
      font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 16px;
      font-weight: normal;
      line-height: 19px;
      text-align: left;

      &:hover {
        background: #409eff;
        border-color: #409eff;
      }

      &:active {
        background: #0066cf;
        border-color: #0066cf;
      }
    }
  }
}

.certificate-verify__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 280px;
}

.certificate-verify {
  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 40px 24px;
  }

  &__empty-icon {
    width: 200px;
    height: 200px;
    background: url('@/assets/images/empty-status.png') no-repeat center center;
    background-size: contain;
    margin-bottom: 20px;
    display: flex;
  }

  &__empty-title {
    margin: 0 0 8px;
    font-size: 16px;
    font-weight: 500;
    color: #000000;
  }

  &__empty-desc {
    margin: 0 0 4px;
    font-size: 13px;
    color: #909399;
    line-height: 1.6;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__result {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    max-width: 900px;
    background: #fff;
    padding: 24px 40px;
    border-radius: 6px;
    margin-top: 24px;
  }

  &__preview {
    width: 100%;
    min-height: 280px;

    :deep(.file-review-container) {
      min-height: 280px;
    }
  }

  &__result-btn {
    margin-top: 20px;
  }
}
</style>
