<!--
  标题：      contractDetail.vue
  功能：      数商合同清单详情
  说明：      线上单栏预览；线下双栏展示提供方/使用方，未上传走空态
  当前版本：   1.8
  开发信息：   Created by jiwei 2026-06-11
  修改记录：
    - 2026-06-22：按照截图1:1还原页面布局
    - 2026-06-22：新增导出合同弹窗
    - 2026-07-21：对接 GET /data-trade/contractTemplateByDataProvided/agreementDetail
    - 2026-07-21：对接 GET /data-trade/contractTemplateByDataProvided/agreementExport
    - 2026-07-22：合同预览改为 FilePreview，优先 sellerAgreementOssId 鉴权下载
    - 2026-07-22：线下合同按原型改为双栏预览 + 数字合约信息区
    - 2026-07-28：合同正文预览改为公共组件 FileViewer
    - 2026-08-31：修复详情页无法滚动（预览区可内滚、页面可外滚）
    - 2026-09-10：主内容字体统一 14px，返回栏 16px
    - 2026-09-13：合同正文预览补传 fileName，修复无后缀 oss 地址无法识别类型的问题
    -  2026-09-15：空值展示由“-”改为“无”
    - 2026-09-16：签署时间等空值统一展示「无」
    - 2026-09-17：整页白底容器 + #FAFAFA 标题条，字段去独立白卡片
    - 2026-09-17：修复 detail-card overflow/flex 收缩导致页面无法滚动
    - 2026-10-22：文案优化：「合同正文预览」改为「合同签署记录」，线下双栏状态/时间改为「待签署/已签署/签署时间」
    - 2026-11-10：yaolei 合约标识可点击跳转数字合约详情
    - 2026-11-10：yaolei 合同金额仅在有值时显示蓝色
    - 2026-11-09 沈鑫：合同/合约有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；删除本地 validRangeText/digitalValidRangeText 拼接逻辑
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 顶部返回+导出：外层 .back-bar 容器，左侧公共 BackBar，右侧导出按钮（位置同原） -->
      <div class="back-bar">
        <BackBar @click="handleBack" />
        <el-button v-if="!isOffline" type="primary" :loading="exporting" @click="openExportDialog">导出合同</el-button>
      </div>

      <div class="detail-card">
        <!-- 顶部左右双栏：基本信息 / 签署记录 -->
        <div class="top-two-col-wrap">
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
                  <span class="info-value" :class="{ amount: hasAgreementAmount }">{{ formatAmount(detail.agreementAmount) }}</span>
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
                    <TimeRangeText class="ellipsis-text" :start="detail.validStartTime ?? ''" :end="detail.validEndTime ?? ''" placeholder="无" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- <div class="detail-section sign-record-block">
          <div class="section-title">签署记录</div>
          <div class="info-panel">
            <div class="sign-item">
              <span class="sign-name">提供方（卖方）</span>
              <el-tag :type="detail.sellerSigned ? 'success' : 'warning'" size="small">
                {{ detail.sellerSigned ? '提供方已签署' : '提供方待签署' }}
              </el-tag>
              <span class="sign-time">{{ detail.sellerSignTime || '无' }}</span>
            </div>
            <div class="sign-item">
              <span class="sign-name">使用方（买方）</span>
              <el-tag :type="detail.buyerSigned ? 'success' : 'warning'" size="small">
                {{ detail.buyerSigned ? '使用方已签署' : '使用方待签署' }}
              </el-tag>
              <span class="sign-time">{{ detail.buyerSignTime || '无' }}</span>
            </div>
          </div>
        </div> -->
        </div>

        <!-- 线下：数字合约信息 -->
        <div v-if="isOffline" class="detail-section digital-block">
          <div class="section-title">数字合约信息</div>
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

        <!-- 线下：提供方 / 使用方双栏合同预览 -->
        <div v-if="isOffline" class="detail-section content-block">
          <div class="section-title">合同签署记录</div>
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

        <!-- 线上：单栏预览 -->
        <div v-else class="detail-section content-block">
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

      <!-- 导出合同弹窗（仅线上） -->
      <el-dialog v-model="exportDialogVisible" title="导出合同设置" width="520px" :show-close="true" :close-on-click-modal="!exporting">
        <div class="export-format-wrap">
          <h4 class="export-sub-title">导出合同方</h4>
          <div class="format-btn-group">
            <div
              class="format-option"
              :class="{ active: exportPartyType === CONTRACT_AGREEMENT_PARTY_TYPE.SELLER }"
              @click="exportPartyType = CONTRACT_AGREEMENT_PARTY_TYPE.SELLER"
            >
              <el-icon size="32" color="#409eff"><Document /></el-icon>
              <div class="format-text">卖方合同</div>
            </div>
            <div
              class="format-option"
              :class="{ active: exportPartyType === CONTRACT_AGREEMENT_PARTY_TYPE.BUYER }"
              @click="exportPartyType = CONTRACT_AGREEMENT_PARTY_TYPE.BUYER"
            >
              <el-icon size="32" color="#67c23a"><Document /></el-icon>
              <div class="format-text">买方合同</div>
            </div>
          </div>
        </div>

        <template #footer>
          <div class="dialog-footer">
            <el-button type="primary" plain :disabled="exporting" @click="exportDialogVisible = false">取消</el-button>
            <el-button type="primary" :loading="exporting" @click="handleStartExport">开始导出</el-button>
          </div>
        </template>
      </el-dialog>
    </div>
  </div>
</template>

<script lang="ts" setup name="MerchantContractDetail">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Document } from '@element-plus/icons-vue';
import { saveAs } from 'file-saver';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';
import { exportMerchantContractAgreement, getMerchantContractAgreementDetail } from '@/api/dataManagement/contractManage/contractList';
import {
  CONTRACT_AGREEMENT_PARTY_TYPE,
  CONTRACT_AGREEMENT_SIGN_TYPE,
  type ContractAgreementDetailVo,
  type ContractAgreementPartyType
} from '@/api/dataManagement/contractManage/contractList/types';
import { blobValidate } from '@/utils/ruoyi';
import offlinePartyContractPanel from './offlinePartyContractPanel.vue';

const router = useRouter();
const route = useRoute();

const loading = ref(false);
const detail = ref<ContractAgreementDetailVo>({});

const exportDialogVisible = ref(false);
const exporting = ref(false);
/** 默认导出卖方合同（数商视角） */
const exportPartyType = ref<ContractAgreementPartyType>(CONTRACT_AGREEMENT_PARTY_TYPE.SELLER);

/** 是否线下合同 */
const isOffline = computed(() => String(detail.value.signType) === CONTRACT_AGREEMENT_SIGN_TYPE.OFFLINE);

// 合同/合约有效期改由模板中 TimeRangeText 直接渲染（起止字段 detail.validStartTime / detail.validEndTime、detail.digitalValidStartTime / detail.digitalValidEndTime）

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
 * 线上预览：数商视角优先卖方合同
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

/** 拉取数商合同详情（直接使用接口 VO） */
const loadDetail = async () => {
  const id = route.query.id as string;
  if (!id) {
    ElMessage.error('合同 ID 不存在');
    return;
  }

  loading.value = true;
  try {
    const res = await getMerchantContractAgreementDetail(id);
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
  router.push(`/merContractManage/digitalContractDetail/${encodeURIComponent(contractNo)}`);
};

const handlePreviewError = () => {
  ElMessage.warning('合同文件预览失败');
};

const openExportDialog = () => {
  exportPartyType.value = CONTRACT_AGREEMENT_PARTY_TYPE.SELLER;
  exportDialogVisible.value = true;
};

/** 组装导出文件名 */
const buildExportFileName = () => {
  const partyLabel = exportPartyType.value === CONTRACT_AGREEMENT_PARTY_TYPE.BUYER ? '买方' : '卖方';
  const no = detail.value.agreementNo || detail.value.id || 'contract';
  return `${no}_${partyLabel}合同.pdf`;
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
    const res = await exportMerchantContractAgreement({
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
.content-block {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;

  .section-title {
    flex-shrink: 0;
  }
}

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

.ellipsis-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}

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
}

.offline-preview-grid {
  padding: 24px 16px 16px;
  box-sizing: border-box;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  align-items: stretch;
}

.contract-content {
  display: flex;
  flex-direction: column;
  padding: 0 10px;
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

:deep(.el-dialog__header) {
  padding: 20px 24px 12px;
}
:deep(.el-dialog__title) {
  font-size: 18px;
  font-weight: 600;
}
:deep(.el-dialog__body) {
  padding: 0 24px 24px;
}
:deep(.el-dialog__footer) {
  padding: 12px 24px 20px;
}

.export-sub-title {
  font-size: 14px;
  font-weight: 500;
  color: #1f2937;
  margin: 0 0 16px;
}
.export-format-wrap {
  margin-bottom: 28px;
}
.format-btn-group {
  display: flex;
  gap: 20px;
}
.format-option {
  width: 180px;
  height: 100px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  &.active {
    border-color: #409eff;
    background: #f0f7ff;
  }
  .format-text {
    margin-top: 8px;
    font-size: 14px;
    font-weight: 500;
  }
}
.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 16px;
}
:deep(.dialog-footer .el-button) {
  width: 130px;
  height: 40px;
}
@media (max-width: 1200px) {
  .top-two-col-wrap {
    flex-direction: column;
    .sign-record-block {
      width: 100%;
    }
  }
  .offline-preview-grid {
    grid-template-columns: 1fr;
  }
}
</style>
