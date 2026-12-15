<!--
  标题：      certificateDetail.vue
  功能：      管理员证书管理详情
  说明：      通过路由参数 id 查看证书详情；点击文件名预览，下载走 FileViewer
  当前版本：  1.4
  开发信息：  Created by anran 2026-06-24
  修改记录：
  修改人：        杨一良
    -  2026-07-21：证书管理页面接口联调相关调整
    -  2026-07-27：接入证书详情接口 /certificate/detail
    -  2026-08-20：预览 / 下载对接 certificate/download（propertyTransId）
    -  2026-08-20：详情去掉预览下载按钮，点击文件名打开 FileViewer
    -  2026-09-20：详情标题收进白容器，标题条 #FAFAFA（对齐交易平台订单详情）
    -  2026-10-10：详情申请人名称改为登记单位 - yaolei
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
            <div class="info-item">证书编号：{{ detail.certificateNo || '无' }}</div>
            <div class="info-item">数据名称：{{ detail.dataName || '无' }}</div>
            <div class="info-item">
              状态：
              <dict-tag v-if="detail.certificateStatus != null && detail.certificateStatus !== ''" :options="certificate_status" :value="detail.certificateStatus" />
              <span v-else>无</span>
            </div>
            <div class="info-item">登记单位：{{ detail.applicantName || '无' }}</div>
          </div>
          <div class="info-row">
            <div class="info-item">提交时间：{{ detail.createTime || '无' }}</div>
            <div class="info-item">颁证日期：{{ detail.certStartTime || '无' }}</div>
            <div class="info-item">有效期至：{{ validUntil }}</div>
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
              <div class="info-item">注销时间：{{ detail.updateTime || '无' }}</div>
              <div class="info-item wide-item">注销原因：{{ detail.remark || '无' }}</div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>

  <FileViewer v-model="certificatePreviewVisible" :file-url="certificatePreviewUrl" :file-name="fileName || '登记证书.pdf'" />
</template>

<script lang="ts" setup name="AdminCertificateDetail">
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
.certificate-file-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.file-label {
  color: #262626;
  font-size: 14px;
  line-height: 23px;
}

.file-icon {
  width: 18px;
  height: 19px;
  object-fit: contain;
  filter: brightness(0) saturate(100%) invert(34%) sepia(99%) saturate(4632%) hue-rotate(205deg) brightness(103%) contrast(105%);
}

.file-name {
  font-weight: normal;
  font-size: 14px;
  color: #666;
  line-height: 23px;
  margin-left: 6px;
}

.file-name-btn {
  margin-left: 6px;
  height: auto;
  padding: 0;
  font-size: 14px;
  line-height: 23px;
}

.file-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}

.extra-info {
  color: #666;
  font-size: 14px;
  line-height: 23px;
}

.status-extra-row {
  margin-top: 4px;
}
</style>
