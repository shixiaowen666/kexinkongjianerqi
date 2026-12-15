<!--
  标题：      certificateDetail.vue
  功能：      证书详情页面（统一业务节点详情UI规范）
  说明：      对接 GET /basic-support/resource-certificate/{certificateId}，字段对齐 DataResourceCertificateDetailVo
  当前版本：   1.3
  开发信息：   Created by 纪计伟 2026-06-09
  修改记录：
    修改人：        纪计伟
      -  2026-06-17：重构页面UI，统一业务节点详情页面布局规范，移除el-card，统一全局样式
    修改人：        郭旭东
    修改时间：      2026-07-20
    修改内容：      联调证书详情接口；证书下载区按状态展示；接入 FileViewer 弹窗预览；迁入 components 并小写命名
    修改人：        yaolei
    修改时间：      2026-08-26
    修改内容：      证书预览改用 CertificatePdfPreview，视口内完整展示无滚动条
    修改人：        郭旭东
    修改时间：      2026-09-10
    修改内容：      页面字体统一为 14px
    修改人：        郭旭东
    修改时间：      2026-09-10
    修改内容：      状态改为普通文本展示（字典文案，无色阶）
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-16：状态空值由“-”改为“无” (修改人：郭旭东)
    -  2026-09-21：详情分区标题收进白卡片并加浅灰底 (修改人：yaolei)
    -  2026-09-24：已注销状态预览弹窗隐藏下载按钮（修改人：郭旭东）
    -  2026-11-17：详情状态字段回显改用 dict-tag（字典 data_resource_certificate，字段 certificateStatus） (修改人：沈鑫)
-->
<template>
  <div class="detail-page-layout" v-loading="loading">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 goBack） -->
      <BackBar @click="goBack" />

      <div class="detail-card">
        <!-- 证书基础信息 -->
        <div class="section-title">证书信息</div>
        <div class="detail-section basic-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">证书编号：</span>
                <span class="info-value">{{ detail.certificateNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">资源名称：</span>
                <span class="info-value">{{ detail.resourceName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">资源持有方：</span>
                <span class="info-value">{{ detail.resourceOwner || '无' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">颁证日期：</span>
                <span class="info-value">{{ detail.issueTime || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">有效期至：</span>
                <span class="info-value">{{ detail.expireTime || '无' }}</span>
              </div>
              <div class="info-item info-item-inline">
                <span class="info-label">状态：</span>
                <!-- 状态回显统一使用字典 data_resource_certificate（字段 certificateStatus） -->
                <span class="info-value"><dict-tag :options="data_resource_certificate" :value="detail.certificateStatus" /></span>
              </div>
            </div>
          </div>
        </div>

        <!-- 有效证书：点文件名预览 + 下载 -->
        <template v-if="String(detail.certificateStatus) === '1'">
          <div class="section-title">有效证书</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item cert-row-item">
                  <span class="info-label">证书：</span>
                  <span class="info-value cert-file-wrap">
                    <span class="cert-file-name-group">
                      <el-button type="primary" link class="cert-file-link" @click="previewCertificate">
                        {{ detail.certificateFileName || detail.certificateNo || '无' }}
                      </el-button>
                    </span>
                    <!-- <el-button type="primary" link class="cert-file-link" @click="downloadCertificate">下载</el-button> -->
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 已过期证书：点文件名预览 + 过期时间 -->
        <template v-else-if="String(detail.certificateStatus) === '2'">
          <div class="section-title">已过期证书</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item cert-row-item">
                  <span class="info-label">证书：</span>
                  <span class="info-value cert-file-wrap">
                    <span class="cert-file-name-group">
                      <el-button type="primary" link class="cert-file-link" @click="previewCertificate">
                        {{ detail.certificateFileName || detail.certificateNo || '无' }}
                      </el-button>
                    </span>
                    <span class="meta-text">过期时间：{{ detail.expireTime || '无' }}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 已注销证书：点文件名预览 + 注销时间/原因 -->
        <template v-else-if="String(detail.certificateStatus) === '3'">
          <div class="section-title">已注销证书</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item cert-row-item">
                  <span class="info-label">证书：</span>
                  <span class="info-value cert-file-wrap">
                    <span class="cert-file-name-group">
                      <el-button type="primary" link class="cert-file-link" @click="previewCertificate">
                        {{ detail.certificateFileName || detail.certificateNo || '无' }}
                      </el-button>
                    </span>
                    <span class="meta-text">注销时间：{{ detail.cancelTime || '无' }}</span>
                    <span class="meta-text">注销原因：{{ detail.cancelReason || '无' }}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>

      <!-- 证书 PDF 预览弹窗（已注销时隐藏下载，不影响其他状态） -->
      <CertificatePreview
        v-model="previewVisible"
        :file-url="detail.certificateFileUrl || ''"
        :file-name="detail.certificateFileName || detail.certificateNo || ''"
        :oss-id="detail.certificateOssId || ''"
        :show-download="!isRevokedCertificate"
      />
    </div>
  </div>
</template>

<script lang="ts" setup name="CertificateDetail">
import { BackBar } from '@trustspace/components';
import { reactive, ref, computed, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { getResourceCertificate } from '@/api/dataResource/certificate';
import type { ResourceCertificateDetailVO } from '@/api/dataResource/certificate/types';
import CertificatePreview from '@/components/CertificatePreview/index.vue';

const router = useRouter();
const route = useRoute();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_certificate } = toRefs<any>(proxy?.useDict('data_resource_certificate'));

// ========== 详情数据 ==========
const loading = ref(false);
const previewVisible = ref(false);
const detail = reactive<ResourceCertificateDetailVO>({});

const hasCertificateFile = computed(() => !!(detail.certificateOssId || detail.certificateFileUrl));

/** 是否已注销（dictValue=3）：预览弹窗需隐藏下载 */
const isRevokedCertificate = computed(() => String(detail.certificateStatus) === '3');

// ========== 返回 ==========
const goBack = () => {
  router.back();
};

/** 点击文件名预览证书 */
const previewCertificate = () => {
  if (!hasCertificateFile.value) {
    ElMessage.info('暂无证书预览文件');
    return;
  }
  previewVisible.value = true;
};

// ========== 下载证书文件 ==========
// const downloadCertificate = async () => {
//   if (!hasCertificateFile.value) {
//     ElMessage.info('暂无证书下载文件');
//     return;
//   }

//   if (detail.certificateOssId) {
//     await (proxy as any)?.$download?.oss?.(detail.certificateOssId);
//     return;
//   }

//   const link = document.createElement('a');
//   link.href = detail.certificateFileUrl as string;
//   link.download = detail.certificateFileName || detail.certificateNo || 'certificate.pdf';
//   link.target = '_blank';
//   link.rel = 'noopener noreferrer';
//   link.click();
// };

// ========== 加载详情 ==========
const loadDetail = async () => {
  const certificateId = String(route.params.id ?? route.query.id ?? '');
  if (!certificateId) return;

  loading.value = true;
  try {
    const res = await getResourceCertificate(certificateId);
    Object.keys(detail).forEach((key) => delete (detail as Record<string, any>)[key]);
    Object.assign(detail, res.data || {});
  } catch (err) {
    console.error('证书详情加载失败：', err);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadDetail();
});

defineExpose({ loadDetail });
</script>

<style lang="scss" scoped>
.info-item-inline {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;

  .info-value :deep(> div) {
    display: inline;
  }
}

.cert-row-item {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  grid-column: span 3;
  width: 100%;
}

.cert-file-wrap {
  display: inline-flex;
  align-items: center;
  flex: 1;
  flex-wrap: wrap;
  gap: 24px;
  min-width: 0;

  .cert-file-name-group {
    display: inline-flex;
    align-items: center;
  }

  :deep(.cert-file-link) {
    padding: 0;
    color: #177fff;

    &:hover,
    &:focus {
      color: #177fff;
    }
  }

  .meta-text {
    margin-left: 200px;
    font-size: 14px;
    color: #666666;
  }
}
</style>
