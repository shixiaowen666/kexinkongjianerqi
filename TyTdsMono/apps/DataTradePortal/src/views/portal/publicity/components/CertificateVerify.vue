<!--
  标题: certificateVerify.vue
  功能: 证书核验页面（公示入口）
  说明: 用于核验数据资源的证书是否有效；证书预览走 FileViewer 嵌入模式，下载走公共 $download.oss
  当前版本: 1.1
  开发信息: Created by 李春雷 2026-07-22
  修改记录:
  修改人: 郭旭东
    - 2026-09-16：左侧证书改 FileViewer 嵌入预览（certificateOssIdList）；下载证书走公共 oss 下载
    - 2026-09-16：左侧预览区加高，尽量完整展示证书首页
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
-->

<template>
  <div class="certificate-verify-page" :class="{ 'certificate-verify-page--no-bg': hasSearched }">
    <div class="verify-container">
      <!-- 初始状态：未查询时显示 -->
      <div v-if="!hasSearched" class="initial-state">
        <div class="verify-title">证书验证</div>
        <div class="verify-hint">请在下方输入条件后查询</div>
        <div class="verify-search-wrapper">
          <div class="verify-search-inner">
            <span class="verify-search-label">搜索想要的数据:</span>
            <el-input v-model="certNo" placeholder="请输入证书编号" class="verify-input" @input="handleCertNoInput" @keyup.enter="handleVerify">
              <template #suffix>
                <div class="suffix-actions">
                  <span v-if="certNo" class="clear-btn" @click="handleClear">✕</span>
                  <el-button type="primary" class="verify-btn" @click="handleVerify" :disabled="!canVerify"> 立即验证 </el-button>
                </div>
              </template>
            </el-input>
          </div>
        </div>
      </div>

      <!-- 查询后状态 -->
      <template v-else>
        <div class="verify-title">证书核验</div>

        <!-- 查询区域 -->
        <div class="verify-search-wrapper">
          <div class="verify-search-inner">
            <span class="verify-search-label">搜索想要的数据:</span>
            <el-input v-model="certNo" placeholder="请输入证书编号" class="verify-input" @input="handleCertNoInput" @keyup.enter="handleVerify">
              <template #suffix>
                <div class="suffix-actions">
                  <span v-if="certNo" class="clear-btn" @click="handleClear">✕</span>
                  <el-button type="primary" class="verify-btn" @click="handleVerify" :disabled="!canVerify"> 立即验证 </el-button>
                </div>
              </template>
            </el-input>
          </div>
        </div>

        <!-- 扫码二维码区域 -->
        <template v-if="showScanQrcode">
          <div class="verify-result">
            <div class="verify-result__card verify-result__card--center">
              <div class="scan-qrcode-area__content">
                <img src="@/assets/images/code3.png" class="scan-qrcode-area__img" />
              </div>
            </div>
          </div>
        </template>

        <!-- 空状态 / 加载 / 结果 -->
        <template v-else>
          <div v-if="loading" class="verify-loading">查询中...</div>
          <div v-else-if="showEmpty" class="verify-empty">
            <img src="@/assets/images/EmptyStateImg.png" class="verify-empty__icon" />
            <h2 class="verify-empty__title">证书不存在</h2>
            <p class="verify-empty__desc">未找到该证书，请核对编号是否正确</p>
          </div>

          <!-- 查询结果：左侧 FileViewer 嵌入预览，右侧字段信息 -->
          <div v-else class="verify-result">
            <div class="verify-result__card">
              <div class="result-card__image">
                <FileViewer
                  v-if="hasCertFile"
                  :key="String(certFile?.ossId || certFile?.fileUrl || '')"
                  :is-dialog="false"
                  :oss-id="certFile?.ossId"
                  :file-url="certPreviewFileUrl"
                  :file-name="certFile?.fileName || 'certificate.pdf'"
                  :show-download="false"
                />
                <div v-else class="result-card__image-empty">暂无证书文件</div>
              </div>
              <div class="result-card__info">
                <div class="result-info-row">
                  <span class="result-label">证书编号</span>
                  <span class="result-value">{{ certData?.certificateNo || '无' }}</span>
                </div>
                <div class="result-info-row">
                  <span class="result-label">证书状态</span>
                  <span class="result-value status-valid">{{ certData?.certificateStatusName || '无' }}</span>
                </div>
                <div class="result-info-row">
                  <span class="result-label">数据名称</span>
                  <span class="result-value">{{ certData?.resourceName || certData?.assetName || '无' }}</span>
                </div>
                <div class="result-info-row">
                  <span class="result-label">持有人</span>
                  <span class="result-value">{{ certData?.resourceOwner || certData?.holderName || '无' }}</span>
                </div>
                <div class="result-info-row">
                  <span class="result-label">发证日期</span>
                  <span class="result-value">{{ certData?.issueTime || '无' }}</span>
                </div>
              </div>
            </div>
            <el-button type="primary" class="download-btn" :loading="downloading" :disabled="!hasCertFile" @click="handleDownload">
              下载证书
            </el-button>
          </div>
        </template>
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, getCurrentInstance, ref } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import FileViewer from '@/components/FileViewer/index.vue';
import { getCertificate } from '@/api/portal/publicity';
import type { DataResourceCertificateDetailVo, DataResourceCertificateOssFileVo } from '@/api/portal/publicity/types';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const hasSearched = ref(false);
const certNo = ref('');
const canVerify = computed(() => certNo.value.trim() !== '');
const showEmpty = ref(true);
const showScanQrcode = ref(false);
const loading = ref(false);
const downloading = ref(false);
const certData = ref<DataResourceCertificateDetailVo | null>(null);

/** 证书文件：优先 certificateOssIdList[0]，否则回退单文件字段 */
const certFile = computed<DataResourceCertificateOssFileVo | null>(() => {
  const data = certData.value;
  if (!data) return null;
  const list = data.certificateOssIdList;
  if (Array.isArray(list) && list.length) {
    const first = list.find((item) => item?.ossId != null && item.ossId !== '') || list[0];
    if (first) return first;
  }
  if (data.certificateOssId != null && String(data.certificateOssId) !== '') {
    return {
      ossId: data.certificateOssId,
      fileName: data.certificateFileName,
      fileUrl: data.certificateFileUrl
    };
  }
  return null;
});

const hasCertFile = computed(() => {
  const file = certFile.value;
  if (!file) return false;
  return (file.ossId != null && String(file.ossId) !== '') || !!file.fileUrl;
});

/** FileViewer 需要可识别后缀的路径；无 fileUrl 时用文件名拼伪路径 */
const certPreviewFileUrl = computed(() => {
  const file = certFile.value;
  if (!file) return '';
  if (file.fileUrl) return file.fileUrl;
  return file.fileName ? `/${file.fileName}` : '';
});

/** 清空证书编号 */
const handleClear = () => {
  certNo.value = '';
};

const handleCertNoInput = (value: string) => {
  certNo.value = value.replace(/\s+/g, '');
};

/**
 * 下载证书：走公共 $download.oss（/resource/oss/download/{ossId}）
 */
const handleDownload = async () => {
  const ossId = certFile.value?.ossId;
  if (ossId == null || ossId === '') {
    ElMessage.warning('暂无可下载证书');
    return;
  }
  downloading.value = true;
  try {
    await (proxy as any)?.$download?.oss?.(ossId);
  } finally {
    downloading.value = false;
  }
};

/** 立即验证：拉取证书详情并展示 */
const handleVerify = async () => {
  const no = certNo.value.trim();
  if (!no) return;

  hasSearched.value = true;
  showScanQrcode.value = false;

  loading.value = true;
  try {
    const res = await getCertificate(no);
    const data = (res as any).data as DataResourceCertificateDetailVo | null;
    if (data?.certificateNo) {
      certData.value = data;
      showEmpty.value = false;
    } else {
      certData.value = null;
      showEmpty.value = true;
    }
  } catch {
    certData.value = null;
    showEmpty.value = true;
  } finally {
    loading.value = false;
  }
};
</script>

<style lang="scss" scoped>
.certificate-verify-page {
  width: 100%;
  min-height: calc(100vh - 70px);
  background: #f8f5fe;
  padding: 40px 24px 60px;
  background-image: url('@/assets/images/publicityListBg.png');

  &--no-bg {
    background-image: none;
  }
}

.verify-container {
  max-width: 1200px;
  margin: 0 auto;
}

.verify-title {
  margin: 0 0 48px;
  text-align: center;
  font-size: 28px;
  font-weight: 600;
  color: #303133;
}

.initial-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 210px;

  .verify-title {
    font-weight: normal;
    font-size: 52px;
    color: #404040;
    line-height: 54px;
    margin-bottom: 0;
  }
}

.verify-hint {
  font-size: 42px;
  color: #404040;
  line-height: 54px;
  margin-top: 100px;
  margin-bottom: 48px;
}

.verify-search-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin: 0 auto 32px;
}

.verify-search-inner {
  display: flex;
  align-items: center;
  width: 1034px;
  padding: 0 16px;
  gap: 8px;
  background: #fff;
  border: 1px solid transparent;
  border-radius: 8px;
  box-sizing: border-box;
  transition: border-color 0.3s;

  &:hover,
  &:focus-within {
    border-color: #7c32ae;
  }
}

.verify-search-label {
  flex-shrink: 0;
  font-size: 14px;
  color: #404040;
  line-height: 50px;
  white-space: nowrap;
}

.verify-input {
  flex: 1;

  :deep(.el-input__wrapper) {
    height: 50px;
    padding-left: 12px;
    border: none;
    border-radius: 0;
    box-shadow: none;
    background: #fff;
  }

  :deep(.el-input__inner) {
    height: 50px;
    line-height: 50px;
    padding-right: 100px;
    font-size: 14px;
    color: #2b2b26;

    &::placeholder {
      color: #999;
    }
  }

  :deep(.el-input__suffix) {
    position: absolute;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
  }

  .suffix-actions {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .clear-btn {
    display: flex;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #f2f2f2;
    color: #404040;
    font-size: 12px;
    line-height: 19px;
    cursor: pointer;
    flex-shrink: 0;

    &:hover {
      background: #909399;
    }
  }

  .verify-btn {
    width: 84px;
    height: 38px;
    padding: 0;
    background: #7c32ae;
    border-color: #7c32ae;
    border-radius: 8px;
    color: #fff;
    font-size: 16px;

    &:hover {
      background: #7c32ae;
      border-color: #7c32ae;
    }
  }
}

.verify-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 24px;
  border-radius: 8px;
}

.verify-empty__icon {
  width: 160px;
  height: 160px;
  margin-bottom: 20px;
  object-fit: contain;
}

.verify-empty__title {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 500;
  color: #000;
}

.verify-empty__desc {
  margin: 0;
  font-size: 13px;
  color: #909399;
}

.verify-loading {
  text-align: center;
  padding: 60px 0;
  font-size: 16px;
  color: #999;
}

.verify-result {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 32px;
  padding-bottom: 20px;
  background: #fff;
  border-radius: 12px;

  &__card {
    width: 100%;
    display: flex;
    gap: 32px;
    align-items: flex-start;
    padding: 32px;
    background: #fff;
    border-radius: 8px;

    &--center {
      justify-content: center;
    }
  }
}

.result-card__image {
  flex-shrink: 0;
  width: 645px;
  /* A4 比例约 1:1.414，按容器宽度估算完整一页高度，避免证书被裁切 */
  min-height: calc(645px * 1.414);
  max-height: none;
  border-radius: 8px;
  overflow: auto;
  background: #f7f8fa;
  border: 1px solid #ebeef5;

  :deep(.file-review-container) {
    width: 100%;
    min-height: calc(645px * 1.414);
  }

  :deep(.pdf-viewer) {
    width: 100%;
    min-height: calc(645px * 1.414);
    padding: 12px;
    box-sizing: border-box;
  }
}

.result-card__image-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(645px * 1.414);
  color: #909399;
  font-size: 14px;
}

.result-card__info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.result-info-row {
  display: flex;
  gap: 12px;
}

.result-label {
  flex-shrink: 0;
  font-size: 14px;
  color: #909399;
  line-height: 22px;
}

.result-value {
  font-size: 14px;
  color: #303133;
  line-height: 22px;

  &.status-valid {
    color: #52c41a;
    font-weight: 500;
  }
}

.download-btn {
  width: 215px;
  height: 36px;
  margin-top: 20px;
  padding: 0;
  background: #7c32ae;
  border-color: #7c32ae;
  border-radius: 36px;
  font-size: 16px;

  &:hover {
    background: #7c32ae;
    border-color: #7c32ae;
  }
}

.scan-qrcode-area__content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.scan-qrcode-area__img {
  width: 360px;
  height: 360px;
  object-fit: contain;
}
</style>
