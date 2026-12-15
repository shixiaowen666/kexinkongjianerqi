<!--
  标题：      certificateDetail.vue
  功能：      证书管理详情
  说明：      查看证书详细信息；点击文件名预览，下载走 FileViewer
  当前版本：  1.4
  开发信息：  Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-07-21：证书管理页面接口联调相关调整
    -  2026-07-27：接入证书详情接口 /certificate/detail
    -  2026-08-20：预览 / 下载对接 certificate/download（propertyTransId）
    -  2026-08-20：详情去掉预览下载按钮，点击文件名打开 FileViewer
    -  2026-09-20：详情标题收进白容器，标题条 #FAFAFA（对齐交易平台订单详情）
  修改人：        沈鑫
    -  2026-11-24：状态行改用字典 certificate_status 渲染（dict-tag），移除本地 LABEL_MAP 文案函数
-->
<template>
  <div v-loading="loading" class="detail-page-body">
    <!-- 返回头部：公共 BackBar（统一样式，文案保留原标题，点击逻辑沿用 goBack） -->
    <BackBar @click="goBack" />
    <div class="detail-card">
      <div class="section-title">证书信息</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">证书编号：</span>
              <span class="info-value">{{ detail.certificateNo || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据名称：</span>
              <span class="info-value">{{ detail.dataName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <dict-tag
                v-if="detail.certificateStatus != null && detail.certificateStatus !== ''"
                :options="certificate_status"
                :value="detail.certificateStatus"
              />
              <span v-else class="info-value">无</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ detail.createTime || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">颁证日期：</span>
              <span class="info-value">{{ detail.certStartTime || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">有效期至：</span>
              <span class="info-value">{{ validUntil }}</span>
            </div>
          </div>
        </div>
      </div>

      <template v-if="isCertValid(detail.certificateStatus)">
        <div class="section-title">有效证书</div>
        <div class="detail-section">
          <div class="info-panel certificate-file-panel">
            <div class="file-group">
              <span class="file-label">证书：</span>
              <img class="file-icon" src="@/assets/icons/svg/documentation.svg" alt="" />
              <el-button v-if="fileName" type="primary" link class="file-name-btn" :loading="certificateActing" @click="previewCertificate">
                {{ fileName }}
              </el-button>
              <span v-else class="file-name">无</span>
            </div>
          </div>
        </div>
      </template>

      <template v-if="isCertExpired(detail.certificateStatus)">
        <div class="section-title">已过期证书</div>
        <div class="detail-section">
          <div class="info-panel certificate-file-panel">
            <div class="file-group">
              <span class="file-label">证书：</span>
              <img class="file-icon" src="@/assets/icons/svg/documentation.svg" alt="" />
              <el-button v-if="fileName" type="primary" link class="file-name-btn" :loading="certificateActing" @click="previewCertificate">
                {{ fileName }}
              </el-button>
              <span v-else class="file-name">无</span>
              <span class="extra-info">过期时间：{{ detail.certEndTime || '无' }}</span>
            </div>
          </div>
        </div>
      </template>

      <template v-if="isCertCancelled(detail.certificateStatus)">
        <div class="section-title">已注销证书</div>
        <div class="detail-section">
          <div class="info-panel certificate-file-panel">
            <div class="file-group">
              <span class="file-label">证书：</span>
              <img class="file-icon" src="@/assets/icons/svg/documentation.svg" alt="" />
              <el-button v-if="fileName" type="primary" link class="file-name-btn" :loading="certificateActing" @click="previewCertificate">
                {{ fileName }}
              </el-button>
              <span v-else class="file-name">无</span>
            </div>
            <div class="info-row status-extra-row">
              <div class="info-item">
                <span class="info-label">注销时间：</span>
                <span class="info-value">{{ detail.updateTime || '无' }}</span>
              </div>
              <div class="info-item wide-item">
                <span class="info-label">注销原因：</span>
                <span class="info-value">{{ detail.remark || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>

  <FileViewer v-model="certificatePreviewVisible" :file-url="certificatePreviewUrl" :file-name="fileName || '登记证书.pdf'" />
</template>

<script lang="ts" setup name="CertificateDetail">
import { computed, getCurrentInstance, onMounted, onUnmounted, reactive, ref, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar } from '@trustspace/components';
import { getCertificateDetail, type CertificateDetailResult, type CertificateDetailVo } from '@/api/dataProperty/certificate';
import { createCertificatePdfObjectUrl } from '@/utils/certificateDownload';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 字典：证书状态（certificate_status） */
const { certificate_status } = toRefs<any>(proxy?.useDict('certificate_status'));

const loading = ref(false);
const certificateActing = ref(false);
const certificatePreviewVisible = ref(false);
const certificatePreviewUrl = ref('');
const detail = reactive<CertificateDetailVo>({});

/** certificate_status：0有效 1已过期 2已注销 */
const isCertValid = (status?: string | number) => String(status ?? '') === '0';
const isCertExpired = (status?: string | number) => String(status ?? '') === '1';
const isCertCancelled = (status?: string | number) => String(status ?? '') === '2';

const validUntil = computed(() => {
  if (detail.longTermFlag === '1') return detail.longTermFlagText || '长期有效';
  return detail.certEndTime || '无';
});

/** 来自 POST /certificate/detail */
const canOperateCertificate = computed(() => {
  const id = detail.propertyTransId;
  return id !== undefined && id !== null && id !== '';
});

const getFileName = (url?: string) => {
  if (!url) return '';
  const segments = url.split('/');
  return decodeURIComponent(segments[segments.length - 1] || url);
};

const fileName = computed(() => {
  if (!canOperateCertificate.value && !detail.fileUrl) return '';
  const name = getFileName(detail.fileUrl);
  if (name) return name;
  if (detail.certificateNo) return `${detail.certificateNo}.pdf`;
  return '登记证书.pdf';
});

const revokeCertificatePreviewUrl = () => {
  if (certificatePreviewUrl.value) {
    URL.revokeObjectURL(certificatePreviewUrl.value);
    certificatePreviewUrl.value = '';
  }
};

watch(certificatePreviewVisible, (visible) => {
  if (!visible) {
    revokeCertificatePreviewUrl();
  }
});

const fetchDetail = async () => {
  const certificateId = route.params.id as string;
  if (!certificateId) {
    ElMessage.error('缺少证书 ID');
    return;
  }

  loading.value = true;
  try {
    const res = (await getCertificateDetail({ certificateId })) as unknown as CertificateDetailResult;
    if (res.data) {
      Object.assign(detail, res.data);
    } else {
      ElMessage.error('加载证书详情失败，请稍后重试');
    }
  } catch (err) {
    console.error('证书详情请求失败：', err);
  } finally {
    loading.value = false;
  }
};

const goBack = () => {
  router.back();
};

/** 点击文件名打开 FileViewer（弹窗内下载） */
const previewCertificate = async () => {
  if (!canOperateCertificate.value || certificateActing.value) return;
  certificateActing.value = true;
  try {
    revokeCertificatePreviewUrl();
    const url = await createCertificatePdfObjectUrl(detail.propertyTransId);
    if (!url) return;
    certificatePreviewUrl.value = url;
    certificatePreviewVisible.value = true;
  } finally {
    certificateActing.value = false;
  }
};

onMounted(() => {
  fetchDetail();
});

onUnmounted(() => {
  revokeCertificatePreviewUrl();
});
</script>

<style lang="scss" scoped>
// file-group / file-label / file-icon / file-name / file-name-btn / extra-info 已抽至全局 index.scss（.detail-page-body），此处仅保留页面特有样式
.certificate-file-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.status-extra-row {
  margin-top: 4px;
}
</style>
