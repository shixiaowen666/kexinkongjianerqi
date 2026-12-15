<!--
  标题：         productCertificateDetail.vue
  功能：         证书详情页面（还原截图布局，统一项目UI规范）
  说明：         展示证书全量信息，根据证书状态（有效/过期/已注销）动态展示对应内容，支持证书预览与下载
  当前版本：     1.1
  创建信息：     Created by  纪计伟 on 2026-06-11
  修改记录：
  修改人：        纪计伟
    -  2026-06-18：统一无el-card、左侧蓝色竖线section标题、三列网格info布局、全局统一样式
  修改人：        anran
    -  2026-07-21：接入证书详情接口，有效证书为空时仅显示“无”
  修改人：        yaolei
    -    2026-08-27  证书预览使用项目内 CertificatePreview 组件
    -  2026-10-22：详情「数据产品名称」改为「产品名称」
  修改人：        anran
    -    2026-09-08  证书文件预览下载同步使用统一 FileViewer 组件，移除页面独立“预览/下载”按钮
    修改人：        anran
      -    2026-09-11  证书预览弹窗统一不展示下载按钮
    修改人：        anran
      -    2026-09-12  证书预览弹窗在状态为“有效”时展示下载按钮，其余状态隐藏
    修改人：        anran
      -    2026-09-12  证书预览弹窗有效状态展示“下载 + 关闭”，其余状态不展示底部按钮，不改动公共 FileViewer 组件
    修改人：        anran
      -    2026-09-13  保持 FileViewer 弹窗内下载按钮逻辑不变（仅“有效”状态展示下载+关闭）；页面侧覆盖弹窗尺寸，使 PDF 按视口完整展示，不改动公共组件
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-16：证书编号/产品名称/持有方/有效期/状态/关联证书编号/过期与注销信息为空时统一展示「无」，无证书文件时不再走蓝色链接
    -  2026-09-21：详情分区标题收进白卡片并加浅灰底 (修改人：yaolei)
    -  2026-11-17：详情状态字段回显改用 dict-tag（字典 data_resource_certificate，字段 certificateStatus） (修改人：沈鑫)
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="goBack" />

      <div class="detail-card">
        <!-- 证书基础信息 -->
        <div class="section-title">证书信息</div>
        <div class="detail-section basic-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">证书编号：</span>
                <span class="info-value">{{ detailData.certificateNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品名称：</span>
                <span class="info-value">{{ detailData.productName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品持有方：</span>
                <span class="info-value">{{ detailData.providerName || '无' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">提交时间：</span>
                <span class="info-value">{{ detailData.createTime || detailData.submitTime || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">颁证日期：</span>
                <span class="info-value">{{ detailData.createTime || detailData.certificateTime || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">有效期至：</span>
                <span class="info-value">{{ detailData.expireDate || '无' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">关联资源证书编号：</span>
                <span class="info-value">
                  <el-tag v-for="(cert, idx) in relatedCertificateNos" :key="idx" size="small" class="cert-tag">
                    {{ cert }}
                  </el-tag>
                  <span v-if="!relatedCertificateNos.length">无</span>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">状态：</span>
                <!-- 状态回显统一使用字典 data_resource_certificate（字段 certificateStatus） -->
                <span class="info-value"><dict-tag :options="data_resource_certificate" :value="detailData.certificateStatus" /></span>
              </div>
            </div>
          </div>
        </div>
        <!-- 状态文案为“有效”时展示有效证书区块。 -->
        <template v-if="isCertificateStatus(detailData.certificateStatus, '有效')">
          <div class="section-title">有效证书</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item" style="grid-column: span 3">
                  <span class="info-label">有效证书：</span>
                  <span class="info-value cert-file-wrap">
                    <template v-if="detailData.certificateFileName">
                      <span class="cert-file-name-group">
                        <el-button type="primary" link class="cert-file-link" @click="previewCertificate">
                          {{ detailData.certificateFileName }}
                        </el-button>
                      </span>
                    </template>
                    <span v-else>无</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 状态文案为“已过期”时展示过期附加信息。 -->
        <template v-if="isCertificateStatus(detailData.certificateStatus, '已过期')">
          <div class="section-title text-danger">状态为过期时</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item" style="grid-column: span 3">
                  <span class="info-label">已过期证书：</span>
                  <span class="info-value cert-file-wrap">
                    <span v-if="detailData.certificateFileName" class="cert-file-name-group">
                      <el-button type="primary" link class="cert-file-link" @click="previewCertificate">
                        {{ detailData.certificateFileName }}
                      </el-button>
                    </span>
                    <span v-else>无</span>
                    <span class="expire-text">过期时间：{{ detailData.expireTime || '无' }}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 状态文案为“已注销”时展示注销附加信息。 -->
        <template v-if="isCertificateStatus(detailData.certificateStatus, '注销')">
          <div class="section-title text-danger">状态为已注销时</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item" style="grid-column: span 3">
                  <span class="info-label">已注销证书：</span>
                  <span class="info-value cert-file-wrap">
                    <span v-if="detailData.certificateFileName" class="cert-file-name-group">
                      <el-button type="primary" link class="cert-file-link" @click="previewCertificate">
                        {{ detailData.certificateFileName }}
                      </el-button>
                    </span>
                    <span v-else>无</span>
                    <span class="cancel-text">注销时间：{{ detailData.cancelTime || '无' }}</span>
                    <span class="cancel-reason">注销原因：{{ detailData.cancelReason || '无' }}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!--
      证书文件预览弹窗：沿用统一 FileViewer，保留“仅有效证书展示弹窗内下载按钮”的逻辑；
      PDF 完整展示由页面级样式适配（不改动公共组件）
    -->
    <FileViewer
      v-model="previewVisible"
      class="cert-preview-viewer"
      :show-download="isValidCertificate"
      :file-name="detailData.certificateFileName || ''"
      :oss-id="detailData.fileOssId || ''"
    />
  </div>
</template>

<script lang="ts" setup name="CertificateDetail">
import { BackBar } from '@trustspace/components';
import { computed, defineExpose, getCurrentInstance, reactive, onMounted, ref, toRefs } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { getProductCertificateDetail } from '@/api/dataResource/productCertificate';
import type { DataProductCertificateDetailVo } from '@/api/dataResource/productCertificate/types';
import FileViewer from '@/components/FileViewer/index.vue';

// 路由
const router = useRouter();
const route = useRoute();
const emit = defineEmits<{ (e: 'back'): void }>();
interface DictOption {
  label: string;
  value: string;
}

const { proxy } = getCurrentInstance() as any;
const { data_resource_certificate } = toRefs(proxy?.useDict('data_resource_certificate') as { data_resource_certificate: DictOption[] });

// 状态分支：传入字典 label，内部按码值精确匹配；status 为空时不命中。
const isCertificateStatus = (status: string | undefined, label: string) => status != null && String(status) !== '' && label === String(status);

const detailData = reactive<DataProductCertificateDetailVo>({
  relatedCertificateNos: []
});
const previewVisible = ref(false);

// 方法
const goBack = () => {
  router.back();
  emit('back');
};

// 预览证书文件
const previewCertificate = () => {
  if (detailData.fileOssId) {
    previewVisible.value = true;
  } else {
    ElMessage.info('暂无文件预览');
  }
};

// 预览弹窗内的下载按钮仅在证书状态为“有效”时展示
const isValidCertificate = computed(() => isCertificateStatus(detailData.certificateStatus, '有效'));

// 关联资源证书编号可能缺省或含空值，过滤后用于渲染；无有效编号时展示「无」。
const relatedCertificateNos = computed(() =>
  (detailData.relatedCertificateNos || []).filter((item) => item !== null && item !== undefined && item !== '')
);

// 详情加载状态（配合 v-loading）
const loading = ref(false);

// 详情接口可能缺省数组字段，这里保底初始化，避免模板 v-for 访问空值。
const loadDetail = async (id?: string | number) => {
  if (!id) return;
  loading.value = true;
  try {
    const res = await getProductCertificateDetail({ certificateId: id });
    Object.assign(detailData, res.data || { relatedCertificateNos: [] });
  } catch (err) {
    console.error('产品证书详情加载失败：', err);
  } finally {
    loading.value = false;
  }
};

// 初始化
onMounted(() => {
  const id = route.params.id || route.query.id;
  loadDetail(id);
});

// 对外暴露方法
defineExpose({
  loadDetail
});
</script>

<style lang="scss" scoped>
.cert-file-wrap {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 24px;
  width: 100%;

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

  .expire-text,
  .cancel-text,
  .cancel-reason {
    font-size: 14px;
    color: #666666;
  }
}
// 关联证书标签
.cert-tag {
  background: #f0f2f5;
  border: none;
  color: #606266;
  cursor: pointer;
  transition: all 0.2s;
  &:hover {
    background: #177fff;
    color: #fff;
  }
}
// ===== 证书预览弹窗适配（仅本页面生效，不改动公共 FileViewer 组件）=====
// 弹窗随视口自适应高度，PDF 页面按可用高度等比缩放，避免证书被截断/需滚动查看
:global(.cert-preview-viewer.el-dialog) {
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - 32px);
  margin: 16px auto !important;
  overflow: hidden;
}

:global(.cert-preview-viewer.el-dialog .el-dialog__body) {
  flex: 1 1 auto;
  min-height: 0;
  max-height: none !important;
  overflow: hidden !important;
  padding: 0 !important;
}

:global(.cert-preview-viewer .file-review-container) {
  height: auto !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

:global(.cert-preview-viewer .pdf-viewer) {
  height: auto !important;
  max-height: calc(100dvh - 170px) !important;
  padding: 12px 16px !important;
}

:global(.cert-preview-viewer .pdf-page-canvas) {
  width: auto !important;
  height: auto !important;
  max-width: 100% !important;
  max-height: calc(100dvh - 194px) !important;
}

// 非“有效”状态时，弹窗底部只剩“关闭”按钮，此时整个底部按钮区不展示
:global(.cert-preview-viewer .el-dialog__footer .file-viewer-footer > .el-button:only-child) {
  display: none;
}
</style>
