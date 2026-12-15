<!--
  标题：      contractDetail.vue
  功能：      使用方合同清单详情
  说明：      对接 GET agreementDetail / agreementExport（买方范围）；详情直接使用接口 VO
  当前版本：   1.8
  开发信息：   Created by jiwei 2026-06-11
  修改记录：
    - 2026-06-22：按照截图1:1还原页面布局
    - 2026-06-22：新增导出合同弹窗
    - 2026-07-21：对接 GET /data-trade/contractTemplateByUser/agreementDetail
    - 2026-07-21：对接 GET /data-trade/contractTemplateByUser/agreementExport；线下合同隐藏导出
    - 2026-07-21：按规范抽离工具与私有组件 exportContractDialog，补齐注释
    - 2026-07-21：迁入 components/contractDetail.vue
    - 2026-07-28：合同正文预览改为公共组件 FileViewer
    - 2026-09-10：主内容字体统一 14px，返回栏 16px
    - 2026-09-13：合同正文预览补传 fileName，修复无后缀 oss 地址无法识别类型的问题
    - 2026-09-16：空值展示由“-”改为“无”
    - 2026-09-17：整页白底容器 + #FAFAFA 标题条，字段去独立白卡片
    - 2026-09-17：修复 detail-card overflow 导致内容裁切
  
  修改人：       沈鑫
    -  2026-10-29：对齐数商合同详情：基本信息「合同类型/合同金额」顺序对调；移除右上角签署记录；「合同正文预览」改为「合同签署记录」
    -  2026-11-09：有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；不再引用 utils formatValidRangeText
-->
<template>
  <div v-loading="loading" class="contract-detail-page">
    <!-- 顶部返回+标题+导出按钮栏 -->
    <div class="back-bar">
      <div class="back" @click="handleBack">
        <img src="@/assets/images/back.png" alt="" />
      </div>
      <h1 class="page-main-title">返回</h1>
      <el-button
        v-if="String(detail.signType) !== CONTRACT_AGREEMENT_SIGN_TYPE.OFFLINE"
        type="primary"
        :loading="exporting"
        @click="openExportDialog"
      >
        导出合同
      </el-button>
    </div>

    <div class="detail-card">
      <!-- 顶部区域：基本信息（右侧签署记录已按产品要求移除） -->
      <div class="top-two-col-wrap">
        <!-- 左侧基础信息（字段直接绑定接口 VO） -->
        <div class="detail-section basic-info-block">
          <div class="section-title">基本信息</div>
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">合同编号：</span>
                <span class="info-value">{{ detail.agreementNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">合同金额：</span>
                <span class="info-value">{{ formatAmount(detail.agreementAmount) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">数据产品：</span>
                <span class="info-value">{{ detail.productName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品标识：</span>
                <span class="info-value">
                  <el-tooltip :content="detail.productNo || '无'" placement="top">
                    <span class="ellipsis-text">{{ detail.productNo || '无' }}</span>
                  </el-tooltip>
                </span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">付款方式：</span>
                <span class="info-value">{{ detail.paymentMethodLabel || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">出账周期：</span>
                <span class="info-value">{{ detail.billingCycleLabel || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">合同类型：</span>
                <span class="info-value">{{ detail.signTypeLabel || detail.signType || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">签订时间：</span>
                <span class="info-value">{{ detail.sellerSignTime || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">有效期：</span>
                <span class="info-value">
                  <!-- 有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
                  <TimeRangeText class="ellipsis-text" :start="detail.validStartTime ?? ''" :end="detail.validEndTime ?? ''" placeholder="无" />
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 已废弃：右上角签署记录按产品要求在详情移除，签署结果改由下方「合同签署记录」区承载，勿恢复 -->
      </div>

      <!-- 合同签署记录：优先买方 OSS 鉴权下载；图片直链预览 -->
      <div class="detail-section content-block">
        <div class="section-title">合同签署记录</div>
        <div class="contract-content">
          <img v-if="isImagePreview" :src="previewFileUrl" class="preview-image" alt="合同文件预览" @error="handlePreviewError" />
          <div v-else-if="hasPreviewFile" class="preview-body">
            <FileViewer :is-dialog="false" :file-url="viewerFileUrl" :file-name="previewFileName" :oss-id="previewOssId" />
          </div>
          <div v-else class="empty-pdf">暂无合同文件</div>
        </div>
      </div>
    </div>

    <!-- 导出合同弹窗（模块私有组件） -->
    <exportContractDialog v-model="exportDialogVisible" v-model:party-type="exportPartyType" :loading="exporting" @confirm="handleStartExport" />
  </div>
</template>

<script lang="ts" setup name="UserContractDetail">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { saveAs } from 'file-saver';
import FileViewer from '@/components/FileViewer/index.vue';
import { TimeRangeText } from '@trustspace/components';
import { exportUserContractAgreement, getUserContractAgreementDetail } from '@/api/userCenter/contractManage';
import {
  CONTRACT_AGREEMENT_PARTY_TYPE,
  CONTRACT_AGREEMENT_SIGN_TYPE,
  type ContractAgreementDetailVo,
  type ContractAgreementPartyType
} from '@/api/userCenter/contractManage/types';
import { blobValidate } from '@/utils/ruoyi';
import { buildExportFileName, formatAmount } from '@/utils/userCenter/contractManage/format';
import exportContractDialog from './exportContractDialog.vue';

const router = useRouter();
const route = useRoute();

const loading = ref(false);
const detail = ref<ContractAgreementDetailVo>({});

const exportDialogVisible = ref(false);
const exporting = ref(false);
/** 默认导出买方合同（使用方视角） */
const exportPartyType = ref<ContractAgreementPartyType>(CONTRACT_AGREEMENT_PARTY_TYPE.BUYER);

// 有效期改由模板中 TimeRangeText 直接渲染（起止字段 detail.validStartTime / detail.validEndTime）

/**
 * 预览文件：使用方视角优先买方合同
 * 字段直接使用接口返回的 OssId / FileName / FileUrl / AgreementUrl
 */
const previewOssId = computed(() => {
  // 获取原始值
  const rawValue = detail.value.buyerAgreementOssId || detail.value.sellerAgreementOssId || '';

  // 判断是否为 URL（如果是 URL，则不使用 ossId）
  const isUrl = typeof rawValue === 'string' && (rawValue.startsWith('http://') || rawValue.startsWith('https://') || rawValue.startsWith('//'));

  // 如果是 URL，返回空字符串（使用 fileUrl）；否则返回 ossId
  return isUrl ? '' : rawValue;
});

const previewFileName = computed(
  () =>
    detail.value.buyerAgreementOssIdFileName ||
    detail.value.buyerFileName ||
    detail.value.sellerAgreementOssIdFileName ||
    detail.value.sellerFileName ||
    ''
);

const previewFileUrl = computed(() => {
  // 先尝试获取明确的 FileUrl 字段
  const explicitUrl =
    detail.value.buyerAgreementOssIdFileUrl ||
    detail.value.buyerAgreementUrl ||
    detail.value.sellerAgreementOssIdFileUrl ||
    detail.value.sellerAgreementUrl ||
    '';

  if (explicitUrl) return explicitUrl;

  // 如果没有 FileUrl，检查 OssId 是否实际是 URL
  const rawOssId = detail.value.buyerAgreementOssId || detail.value.sellerAgreementOssId || '';
  const isUrl = typeof rawOssId === 'string' && (rawOssId.startsWith('http://') || rawOssId.startsWith('https://') || rawOssId.startsWith('//'));

  // 如果 OssId 实际是 URL，则使用它作为 FileUrl
  return isUrl ? rawOssId : '';
});
/** FileViewer 优先用 fileName 识别类型；无扩展名 oss 地址时用 fileName 拼伪路径兜底 */
const viewerFileUrl = computed(() => {
  const url = previewFileUrl.value;
  const pureUrl = url.split('?')[0];
  const lastSegment = pureUrl.split('/').pop() || '';
  if (lastSegment && /\.[a-zA-Z0-9]+$/.test(lastSegment)) return url;
  if (previewFileName.value) return `/${previewFileName.value}`;
  return url;
});
const hasPreviewFile = computed(() => !!(previewOssId.value || previewFileUrl.value));
const isImagePreview = computed(() => {
  const name = `${previewFileName.value} ${previewFileUrl.value}`.toLowerCase();
  return /\.(png|jpe?g|gif|webp|bmp)(\?|$)/i.test(name);
});

/** 拉取使用方合同详情（直接使用接口 VO，不做字段映射） */
const loadDetail = async () => {
  const id = route.query.id as string;
  if (!id) {
    ElMessage.error('合同 ID 不存在');
    return;
  }

  loading.value = true;
  try {
    const res = await getUserContractAgreementDetail(id);
    detail.value = res?.data ?? {};
  } catch (err) {
    console.error('获取合同详情失败:', err);
    ElMessage.error('获取合同详情失败');
  } finally {
    loading.value = false;
  }
};

/** 返回上一页 */
const handleBack = () => {
  router.back();
};

/** 文件预览失败提示 */
const handlePreviewError = () => {
  ElMessage.warning('合同文件预览失败');
};

/** 打开导出弹窗，默认选中买方 */
const openExportDialog = () => {
  exportPartyType.value = CONTRACT_AGREEMENT_PARTY_TYPE.BUYER;
  exportDialogVisible.value = true;
};

/**
 * 开始导出：GET agreementExport
 * partyType：0买方 / 1卖方
 */
const handleStartExport = async () => {
  const id = detail.value.id ?? (route.query.id as string);
  if (id == null || id === '') {
    ElMessage.error('合同 ID 不存在');
    return;
  }

  exporting.value = true;
  try {
    const res = await exportUserContractAgreement({
      id,
      partyType: exportPartyType.value
    });
    if (!blobValidate(res)) {
      const text = await (res as Blob).text();
      const rsp = JSON.parse(text);
      ElMessage.error(rsp?.msg || '导出失败');
      return;
    }
    saveAs(new Blob([res]), buildExportFileName(exportPartyType.value, detail.value.agreementNo, detail.value.id));
    ElMessage.success('导出成功');
    exportDialogVisible.value = false;
  } catch (err) {
    console.error('导出合同失败:', err);
    ElMessage.error('导出合同失败');
  } finally {
    exporting.value = false;
  }
};

onMounted(() => {
  loadDetail();
});
</script>

<style lang="scss" scoped>
.contract-detail-page {
  min-height: calc(100vh - 84px);
  padding: 14px 18px 40px;
  // background: #f8f8fc;
  font-family: 'Alibaba PuHuiTi 3', system-ui, sans-serif;
}

.back-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  background: #fff;
  border-radius: 8px;
  padding: 0 20px;
  margin-bottom: 12px;
  .back {
    height: 24px;
    cursor: pointer;
    img {
      width: 24px;
      height: 24px;
    }
  }
  .page-main-title {
    width: 98%;
    font-size: 16px;
    font-weight: 600;
    color: #1f2937;
    margin: 0;
  }
}

.top-two-col-wrap {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
  .basic-info-block {
    flex: 1;
  }
  .sign-record-block {
    width: 340px;
    flex-shrink: 0;
  }
}

/* 整页白底容器（勿 overflow:hidden，避免内容被裁切） */
.detail-card {
  background: #ffffff;
  border-radius: 4px;
  overflow: visible;
  padding: 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 0;
  flex-shrink: 0;
  flex: 1;
}

.detail-section {
  padding: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.info-panel {
  padding: 24px 16px 32px;
  box-sizing: border-box;
}

.info-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px 24px;
  margin-bottom: 14px;
  &:last-child {
    margin-bottom: 0;
  }
}
.info-item {
  display: flex;
  font-size: 14px;
  line-height: 24px;
  .info-label {
    color: #404040;
    flex-shrink: 0;
  }
  .info-value {
    color: #262626;
    word-break: break-all;
    flex: 1;
    min-width: 0;
    overflow: hidden;

    .ellipsis-text {
      display: inline-block;
      width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      vertical-align: bottom;
    }
  }
}

.sign-item {
  display: flex;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #eef2f7;
  &:last-child {
    border-bottom: none;
  }
  .sign-name {
    font-size: 14px;
    color: #334155;
    flex: 0 0 90px;
  }
  .sign-time {
    margin-left: 15px;
    font-size: 14px;
    color: #909399;
  }
}

.content-block {
  margin-top: 6px;
}

.contract-content {
  padding: 0 10px;
  min-height: 360px;
}

.preview-body {
  height: 720px;
  min-height: 360px;
  overflow: hidden;
  background: #fff;

  :deep(.file-review-container) {
    height: 100%;
    min-height: 100%;
  }
}

.preview-image {
  display: block;
  max-width: 100%;
  max-height: 720px;
  margin: 0 auto;
  object-fit: contain;
}

.empty-pdf {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 240px;
  color: #909399;
  font-size: 14px;
}

.section-title {
  position: relative;
  margin: 0;
  padding: 16px 20px 16px 30px;
  color: #333333;
  font-size: 18px;
  font-weight: 600;
  line-height: 24px;
  background: #fafafa;

  &::before {
    position: absolute;
    top: 50%;
    left: 16px;
    width: 3px;
    height: 16px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

@media (max-width: 1200px) {
  .top-two-col-wrap {
    flex-direction: column;
    .sign-record-block {
      width: 100%;
    }
  }
  .info-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
