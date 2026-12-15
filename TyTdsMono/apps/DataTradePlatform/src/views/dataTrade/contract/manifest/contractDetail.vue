<!--
  标题：      contractDetail.vue
  功能：      平台方合同清单详情
  说明：      线上单栏预览；线下双栏展示提供方/使用方（与数商合同详情一致）
  当前版本：   1.5
  开发信息：   Created by 李杰 on 2026-06-18
  修改人员：   郭旭东 2026-07-22
  修改记录：
    - 2026-07-21：对接平台方 agreementDetail / agreementExport；线下合同隐藏导出
    - 2026-07-22：线下合同预览对齐数商侧双栏 + 数字合约信息；线上保持单栏
    - 2026-07-28：合同正文预览改为公共组件 FileViewer
    - 2026-08-31：修复详情页无法滚动（预览区可内滚、页面可外滚）
    - 2026-09-10：主内容字体统一 14px，返回栏 16px
    - 2026-09-13：合同正文预览补传 fileName，修复无后缀 oss 地址无法识别类型的问题
    -  2026-09-15：空值展示由“-”改为“无”
    - 2026-09-16：签署时间等空值统一展示「无」
    - 2026-09-17：整页白底容器 + #FAFAFA 标题条，字段去独立白卡片
    - 2026-09-17：修复 detail-card overflow/flex 收缩导致页面无法滚动
    - 2026-10-19：导出弹窗改为双栏预览，展示方式与正文预览一致
    - 2026-11-10：yaolei 合约标识可点击跳转数字合约详情
    - 2026-11-10：yaolei 合同金额仅在有值时显示蓝色
  
  修改人：       沈鑫
    -  2026-10-29：对齐数商合同详情：基本信息「合同类型/合同金额」顺序对调；移除右上角签署记录；「合同正文预览」改为「合同签署记录」；线下双栏开启 signMode（待签署/已签署/签署时间）；保留合同金额 amount-value 蓝色强调样式
    -  2026-11-09：合同/合约有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；删除本地 validRangeText/digitalValidRangeText 拼接逻辑
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
    <!-- 顶部返回+导出：外层 .back-bar 容器，左侧公共 BackBar，右侧导出按钮（位置同原） -->
    <div class="back-bar">
      <BackBar @click="handleBack" />
      <el-button type="primary" :loading="exporting" @click="openExportDialog">导出合同</el-button>
    </div>

    <div class="detail-card">
      <!-- 顶部区域：基本信息（右侧签署记录已按产品要求移除） -->
      <div class="top-two-col-wrap">
        <!-- 左侧基础信息 -->
        <div class="basic-info-block">
          <div class="section-title">基本信息</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">合同编号：</span>
                  <span class="info-value">{{ detail.agreementNo || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">合同金额：</span>
                  <!-- 有金额时才加 amount-value 蓝色强调；空值「无」保持普通文本色 -->
                  <span class="info-value" :class="{ 'amount-value': hasAgreementAmount }">{{ formatAmount(detail.agreementAmount) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">数据产品：</span>
                  <span class="info-value">{{ detail.productName || '无' }}</span>
                </div>
              </div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">产品标识：</span>
                  <span class="info-value">
                    <el-tooltip :content="detail.productNo || '无'" placement="top">
                      <span class="ellipsis-text">{{ detail.productNo || '无' }}</span>
                    </el-tooltip>
                  </span>
                </div>
                <div class="info-item">
                  <span class="info-label">付款方式：</span>
                  <span class="info-value">{{ detail.paymentMethodLabel || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">出账周期：</span>
                  <span class="info-value">{{ detail.billingCycleLabel || '无' }}</span>
                </div>
              </div>
              <div class="info-row">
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
        </div>

        <!-- 已废弃：右上角签署记录按产品要求在详情移除，签署状态/时间改由下方「合同签署记录」区承载，勿恢复 -->
      </div>

      <!-- 线下：数字合约信息 -->
      <div v-if="isOffline" class="digital-block">
        <div class="section-title">数字合约信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">数字合约名称：</span>
                <span class="info-value">{{ detail.digitalContractName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">合约标识：</span>
                <span v-if="detail.digitalContractNo" class="info-value link-value" @click="openDigitalContractDetail">{{
                  detail.digitalContractNo
                }}</span>
                <span v-else class="info-value">无</span>
              </div>
              <div class="info-item">
                <span class="info-label">合约签订时间：</span>
                <span class="info-value">{{ detail.digitalSignTime || '无' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">合约有效期：</span>
                <span class="info-value">
                  <!-- 有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
                  <TimeRangeText
                    class="ellipsis-text"
                    :start="detail.digitalValidStartTime ?? ''"
                    :end="detail.digitalValidEndTime ?? ''"
                    placeholder="无"
                  />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 线下：提供方 / 使用方双栏合同预览 -->
      <div v-if="isOffline" class="content-block">
        <div class="section-title">合同签署记录</div>
        <div class="detail-section">
          <div class="offline-preview-grid">
          <offlinePartyContractPanel
            role="seller"
            sign-mode
            :company-name="detail.sellerCompanyName"
            :contact="sellerContact"
            :file-name="sellerFile.fileName"
            :file-url="sellerFile.fileUrl"
            :oss-id="sellerFile.ossId"
            :upload-time="detail.sellerSignTime"
          />
          <offlinePartyContractPanel
            role="buyer"
            sign-mode
            :company-name="detail.buyerName"
            :contact="buyerContact"
            :file-name="buyerFile.fileName"
            :file-url="buyerFile.fileUrl"
            :oss-id="buyerFile.ossId"
            :upload-time="detail.buyerSignTime"
          />
          </div>
        </div>
      </div>

      <!-- 线上：单栏预览（保持现有） -->
      <div v-else class="content-block">
        <div class="section-title">合同签署记录</div>
        <div class="detail-section contract-content-wrap">
          <div class="contract-content">
          <img v-if="isImagePreview" :src="previewFileUrl" class="preview-image" alt="合同文件预览" @error="handlePreviewError" />
          <div v-else-if="hasPreviewFile" class="preview-body">
            <FileViewer :is-dialog="false" :file-url="viewerFileUrl" :file-name="previewFileName" :oss-id="previewOssId" />
          </div>
            <div v-else class="empty-pdf">暂无合同文件</div>
          </div>
        </div>
      </div>
    </div>
    </div>

    <ExportContractSettingDialog
      v-model="exportDialogVisible"
      v-model:party-type="exportPartyType"
      :exporting="exporting"
      :seller="sellerFile"
      :buyer="buyerFile"
      @confirm="handleStartExport"
    />
  </div>
</template>

<script lang="ts" setup name="DataTradeContractDetail">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { saveAs } from 'file-saver';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';
import ExportContractSettingDialog from './components/exportContractSettingDialog.vue';
import { exportPlatformContractAgreement, getPlatformContractAgreementDetail } from '@/api/dataTrade/contract/manifest';
import {
  CONTRACT_AGREEMENT_PARTY_TYPE,
  CONTRACT_AGREEMENT_SIGN_TYPE,
  type ContractAgreementDetailVo,
  type ContractAgreementPartyType
} from '@/api/dataTrade/contract/manifest/types';
import { blobValidate } from '@/utils/ruoyi';
import offlinePartyContractPanel from '@/views/merchantCenter/contractManage/contractList/components/offlinePartyContractPanel.vue';

const router = useRouter();
const route = useRoute();

const loading = ref(false);
const detail = ref<ContractAgreementDetailVo>({});

const exportDialogVisible = ref(false);
const exporting = ref(false);
const exportPartyType = ref<ContractAgreementPartyType>(CONTRACT_AGREEMENT_PARTY_TYPE.SELLER);

/** 是否线下合同 */
const isOffline = computed(() => String(detail.value.signType) === CONTRACT_AGREEMENT_SIGN_TYPE.OFFLINE);

const contractId = computed(() => (route.params.id as string) || (route.query.id as string) || '');

// 合同/合约有效期改由模板中 TimeRangeText 直接渲染（detail.validStartTime / detail.validEndTime、detail.digitalValidStartTime / detail.digitalValidEndTime）

const sellerContact = computed(() => detail.value.sellerContact || detail.value.sellerPhone || '');
const buyerContact = computed(() => detail.value.buyerContact || detail.value.buyerPhone || '');

/** 卖方文件：直接用接口 OSS 字段 */
const sellerFile = computed(() => ({
  ossId: detail.value.sellerAgreementOssId || '',
  fileName: detail.value.sellerAgreementOssIdFileName || detail.value.sellerFileName || '',
  fileUrl: detail.value.sellerAgreementOssIdFileUrl || detail.value.sellerAgreementUrl || ''
}));

/** 买方文件：直接用接口 OSS 字段 */
const buyerFile = computed(() => ({
  ossId: detail.value.buyerAgreementOssId || '',
  fileName: detail.value.buyerAgreementOssIdFileName || detail.value.buyerFileName || '',
  fileUrl: detail.value.buyerAgreementOssIdFileUrl || detail.value.buyerAgreementUrl || ''
}));

/**
 * 线上预览：优先卖方合同
 */
const previewOssId = computed(() => sellerFile.value.ossId || buyerFile.value.ossId || '');
const previewFileName = computed(() => sellerFile.value.fileName || buyerFile.value.fileName || '');
const previewFileUrl = computed(() => sellerFile.value.fileUrl || buyerFile.value.fileUrl || '');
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

const formatAmount = (amount?: number | string) => {
  if (amount == null || amount === '' || Number.isNaN(Number(amount))) return '无';
  return `¥ ${Number(amount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/** 合同金额有有效数值时才用蓝色强调 */
const hasAgreementAmount = computed(() => {
  const amount = detail.value.agreementAmount;
  return amount != null && amount !== '' && !Number.isNaN(Number(amount));
});

/** 拉取平台方合同详情（直接使用接口 VO） */
const loadDetail = async () => {
  const id = contractId.value;
  if (!id) {
    ElMessage.error('合同 ID 不存在');
    return;
  }

  loading.value = true;
  try {
    const res = await getPlatformContractAgreementDetail(id);
    detail.value = res?.data ?? {};
  } catch (err) {
    console.error('获取合同详情失败:', err);
    ElMessage.error('获取合同详情失败');
  } finally {
    loading.value = false;
  }
};

const handleBack = () => {
  router.back();
};

/** 跳转数字合约详情（走合同清单子路由，侧栏保持高亮合同清单） */
const openDigitalContractDetail = () => {
  const contractNo = detail.value.digitalContractNo;
  if (!contractNo) {
    ElMessage.warning('未找到关联数字合约');
    return;
  }
  router.push(`/dataTradeContractDetail/digitalContractDetail/${encodeURIComponent(contractNo)}`);
};

const handlePreviewError = () => {
  ElMessage.warning('合同文件预览失败');
};

const openExportDialog = () => {
  exportPartyType.value = CONTRACT_AGREEMENT_PARTY_TYPE.SELLER;
  exportDialogVisible.value = true;
};

const buildExportFileName = () => {
  const partyLabel = exportPartyType.value === CONTRACT_AGREEMENT_PARTY_TYPE.BUYER ? '买方' : '卖方';
  const no = detail.value.agreementNo || detail.value.id || 'contract';
  return `${no}_${partyLabel}合同.pdf`;
};

const handleStartExport = async () => {
  const id = detail.value.id ?? contractId.value;
  if (id == null || id === '') {
    ElMessage.error('合同 ID 不存在');
    return;
  }

  exporting.value = true;
  try {
    const res = await exportPlatformContractAgreement({
      id,
      partyType: exportPartyType.value
    });
    if (!blobValidate(res)) {
      const text = await (res as Blob).text();
      const rsp = JSON.parse(text);
      ElMessage.error(rsp?.msg || '导出失败');
      return;
    }
    saveAs(new Blob([res]), buildExportFileName());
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
.back-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  background: #fff;
  border-radius: 4px;
  padding: 0 20px;
  margin-bottom: 16px;

  // 公共 BackBar 融入复合栏：覆盖组件默认整宽/白底/边距，仅保留图标+文字
  :deep(.back-bar) {
    width: auto;
    flex: 0 0 auto;
    height: auto;
    background: transparent;
    border-radius: 0;
    margin-bottom: 0;
    padding: 0;
  }
}

.top-two-col-wrap {
  display: flex;
  gap: 16px;
  .basic-info-block {
    flex: 1;
  }
  .sign-record-block {
    width: 340px;
    flex-shrink: 0;
  }
}

.detail-page-body {
  .detail-card {
    overflow: visible;
  }
}

.digital-block {
  flex-shrink: 0;
}

.info-value {
  .ellipsis-text {
    display: inline-block;
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: bottom;
  }
}

.amount-value,
.link-value {
  color: #177fff !important;
  font-weight: 500;
}

.link-value {
  cursor: pointer;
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
    flex: 0 0 100px;
  }
  .sign-time {
    margin-left: 15px;
    font-size: 14px;
    color: #909399;
  }
}

.content-block {
  margin-top: 0;

  > .detail-section {
    padding: 24px 16px 32px;
    box-sizing: border-box;
  }
}

.offline-preview-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  align-items: stretch;
}

.contract-content-wrap {
  padding: 24px 16px 32px;
  box-sizing: border-box;
}

.contract-content {
  display: flex;
  flex-direction: column;
  min-height: 560px;
}

.preview-body {
  height: 640px;
  min-height: 360px;
  overflow-x: hidden;
  overflow-y: auto;
  background: #fff;

  :deep(.file-review-container),
  :deep(.docx-viewer),
  :deep(.pdf-viewer),
  :deep(.image-viewer),
  :deep(.docx-viewer__docx),
  :deep(.docx-wrapper) {
    height: auto;
    max-height: none;
    min-height: 0;
    overflow: visible;
  }

  :deep(.docx-viewer__iframe) {
    overflow: hidden;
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
  .offline-preview-grid {
    grid-template-columns: 1fr;
  }
}
</style>
