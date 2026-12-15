<!--
  标题：         ListingDetail.vue
  功能：         数据产品上架详情页面
  创建信息：     Created by  黄斌斌 on 2026-07-10
  当前版本：     1.4
  修改记录：
  修改人：        黄斌斌
    -  2026-07-10：接口联调
    -  2026-07-24：审核状态样式更改
    -  2026-08-05：基础信息等字段超出省略，悬浮展示全文
    -  2026-08-05：未溢出时不展示 tooltip
    -  2026-08-05：审核时间轴改用 @trustspace/components
    -  2026-09-16：审核时间轴改为页面私有副本，便于单独改版
  修改人：        郭旭东
    -  2026-09-17：整页白底容器 + #FAFAFA 标题条，字段去独立白卡片
    -  2026-09-22：数据概览「支付方式」文案改为「交付方式」
    -  2026-10-22：基础信息「数据产品名称」改为「产品名称」
    -  2026-11-09：产品描述下方增加缩略图 yaolei
  修改人：        沈鑫
    -  2026-11-09：基础信息「产品描述」移位至末尾并独占一整行展示；覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间，保留超长省略 tooltip）
    -  2026-11-10：产品名称与产品图片合并为同一字段同行展示（缩略图前置、可预览，名称保留省略 tooltip），移除独立「产品图片」字段（修改人：沈鑫）
 -->
<script setup lang="ts" name="ListingDetail">
import { getListingApprovalsDetail } from '@/api/dataManagement/listingManagement/index';
import type { ApprovalProgressNode, DataProductOthersEntity, DetailResponse } from '@/api/dataManagement/listingManagement/types';
import { getDictLabel } from '@/utils/dict';
import { useRoute } from 'vue-router';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';
import EllipsisTooltip from '@/components/EllipsisTooltip/index.vue';
import AuditTimeline from './components/auditTimeline/index.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 产品类型
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
// 交付方式
const { delivery_type } = toRefs<any>(proxy?.useDict('delivery_type'));
// 提供方类型
const { provider_type } = toRefs<any>(proxy?.useDict('provider_type'));
// 数据主体
const { data_subject } = toRefs<any>(proxy?.useDict('data_subject'));
// 数据主体
const { update_frequency } = toRefs<any>(proxy?.useDict('update_frequency'));
// 产品标签
const { product_label } = toRefs<any>(proxy?.useDict('product_label'));
const emptyOthersEntity = (): DataProductOthersEntity => ({
  dataProductId: undefined,
  dataProductOthers: '',
  dataSampleFilename: '',
  dataSampleOssIdFileUrl: '',
  complianceAndLegalStatementFileName: '',
  complianceLegalStatementOssIdFileUrl: '',
  datasourceStatementFilename: '',
  datasourceStatementOssIdFileUrl: '',
  safeLevelFilename: '',
  safeLevelOssIdFileUrl: '',
  evaluationReportFilename: '',
  evaluationReportOssIdFileUrl: '',
  productImgOssIdList: []
});

const route = useRoute();
const baseInfo = ref<DetailResponse>({
  productName: '',
  prodNo: '',
  listingNodeName: '',
  listingNodeId: '',
  submitTime: '',
  pricingWay: '',
  pricingUnit: '',
  pricingAmount: null,
  deliveryFileOssIds: [],
  productType: '',
  industryCategoryName: '',
  coverStartTime: '',
  coverEndTime: '',
  hasPersonalInfo: '',
  authorizationUse: '',
  useLimit: '',
  productRegion: '',
  firstListTime: '',
  updateTime: '',
  productDescription: '',
  imageIntroductionOssIdFileUrl: '',
  productLabel: '',
  holderName: '',
  providerSubjectType: '',
  holderIdentifier: '',
  relatedData: '',
  dataResourceNo: '',
  dataSubject: '',
  dataScale: '',
  updateFrequency: '',
  deliveryMethod: '',
  dataProductOthersEntity: emptyOthersEntity(),
  approvalProgress: { nodes: [] },
  pricingWayName: '',
  pricingUnitName: '',
  listingOssIds: '',
  listingOssIdsFileName: '',
  listingOssIdsFileUrl: ''
});
/** 文件预览弹窗 */
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

/**
 * 打开文件预览
 * 无 fileUrl 时用 fileName 识别图片类型，再用 ossId 鉴权下载
 */
const openFilePreview = (file?: string | { url?: string; ossId?: string | number; fileName?: string }) => {
  if (typeof file === 'string') {
    if (!file) {
      ElMessage.warning('暂无可预览文件');
      return;
    }
    previewFileUrl.value = file;
    previewFileName.value = '';
    previewOssId.value = '';
    previewVisible.value = true;
    return;
  }

  const fileName = file?.fileName || '';
  const ossId = file?.ossId ?? '';
  const fileUrl = file?.url || '';
  if (!fileUrl && (ossId === '' || ossId == null)) {
    ElMessage.warning('暂无可预览文件');
    return;
  }

  previewFileName.value = fileName;
  previewOssId.value = ossId;
  // 无真实 url 时拼伪路径，保证 FileViewer 能解析 jpg/png 后缀并走 ImageViewer
  previewFileUrl.value = fileUrl || (fileName ? `/${fileName}` : '');
  previewVisible.value = true;
};

/** 空值统一展示「无」 */
const displayText = (value?: string | number | null) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** 覆盖时间范围文案（TimeRangeText tooltip 兜底：超长省略时展示全文） */
const coverTimeText = computed(() => {
  const { coverStartTime, coverEndTime } = baseInfo.value;
  if (!coverStartTime && !coverEndTime) return '无';
  return `${coverStartTime || '无'} ~ ${coverEndTime || '无'}`;
});

/** 是否涉及个人信息 */
const personalInfoText = computed(() => {
  const val = String(baseInfo.value.hasPersonalInfo ?? '');
  if (val === '0' || val === '否') return '否';
  if (val === '1' || val === '是') return '是';
  return displayText(baseInfo.value.hasPersonalInfo);
});

/** 是否授权使用 */
const authorizationUseText = computed(() => {
  const val = String(baseInfo.value.authorizationUse ?? '');
  if (val === '0' || val === '否') return '否';
  if (val === '1' || val === '是') return '是';
  return displayText(baseInfo.value.authorizationUse);
});

/** 审批节点列表 */
const auditNodes = computed<ApprovalProgressNode[]>(() => baseInfo.value.approvalProgress?.nodes || []);

/**
 * 产品图片列表：过滤出有可用 URL 的图片，避免空 src 触发 Element Plus 图片查看器异常
 */
const productImgList = computed(() =>
  (baseInfo.value.dataProductOthersEntity?.productImgOssIdList ?? []).filter(
    (item): item is { ossId?: string | number; fileName?: string; fileUrl: string } => Boolean(item.fileUrl)
  )
);
/** el-image 预览使用的 URL 列表 */
const productImgPreviewList = computed(() => productImgList.value.map((item) => item.fileUrl));

// 获取数据
const getList = async () => {
  const prodId = route.params.id as string;
  const res = await getListingApprovalsDetail(prodId);
  baseInfo.value = {
    ...res.data,
    dataProductOthersEntity: res.data.dataProductOthersEntity || emptyOthersEntity(),
    approvalProgress: res.data.approvalProgress || { nodes: [] }
  };
};

// 初始化
onMounted(() => {
  getList();
});
</script>

<template>
  <div class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，返回逻辑沿用 $router.back()） -->
      <BackBar @click="$router.back()" />

      <div class="detail-card">
        <!-- 基础信息 -->
        <div class="card-title">基础信息</div>
        <div class="info-panel info-panel--grid">
          <div class="info-item">
            <span class="info-label">产品名称：</span>
            <!-- 产品名称与产品图片同行展示，交互与样式对齐数据产品审核详情（productAuditDetail.vue） -->
            <div class="info-value product-name-with-img">
              <span v-if="productImgList.length" class="product-img-list">
                <el-image
                  v-for="(item, index) in productImgList"
                  :key="item.ossId ?? item.fileUrl ?? index"
                  :src="item.fileUrl"
                  fit="cover"
                  class="product-img-thumb"
                  :preview-src-list="productImgPreviewList"
                  :initial-index="index"
                  preview-teleported
                >
                  <template #error>
                    <div class="product-img-error">加载失败</div>
                  </template>
                </el-image>
              </span>
              <EllipsisTooltip :content="displayText(baseInfo.productName)" placement="top">
                <span class="product-name-text">{{ displayText(baseInfo.productName) }}</span>
              </EllipsisTooltip>
            </div>
          </div>
          <div class="info-item">
            <span class="info-label">数据产品标识码：</span>
            <EllipsisTooltip :content="displayText(baseInfo.prodNo)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.prodNo) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">产品类型：</span>
            <EllipsisTooltip :content="getDictLabel(baseInfo.productType, product_type) || '无'" placement="top">
              <span class="info-value">{{ getDictLabel(baseInfo.productType, product_type) || '无' }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">行业分类：</span>
            <EllipsisTooltip :content="displayText(baseInfo.industryCategoryName)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.industryCategoryName) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">覆盖时间范围：</span>
            <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
            <EllipsisTooltip :content="coverTimeText" placement="top">
              <span class="info-value">
                <TimeRangeText :start="baseInfo.coverStartTime ?? ''" :end="baseInfo.coverEndTime ?? ''" placeholder="无" />
              </span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">是否涉及个人信息：</span>
            <EllipsisTooltip :content="personalInfoText" placement="top">
              <span class="info-value">{{ personalInfoText }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">是否授权使用：</span>
            <EllipsisTooltip :content="authorizationUseText" placement="top">
              <span class="info-value">{{ authorizationUseText }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">使用限制：</span>
            <EllipsisTooltip :content="displayText(baseInfo.useLimit)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.useLimit) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">地域分类：</span>
            <EllipsisTooltip :content="displayText(baseInfo.productRegion)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.productRegion) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">首次上架时间：</span>
            <EllipsisTooltip :content="displayText(baseInfo.firstListTime)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.firstListTime) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">更新时间：</span>
            <EllipsisTooltip :content="displayText(baseInfo.updateTime)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.updateTime) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">产品标签：</span>
            <EllipsisTooltip :content="getDictLabel(baseInfo.productLabel, product_label) || '无'" placement="top">
              <span class="info-value">{{ getDictLabel(baseInfo.productLabel, product_label) || '无' }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item info-item--desc">
            <span class="info-label">产品描述：</span>
            <div class="desc-right">
              <span class="info-value desc-text">{{ displayText(baseInfo.productDescription) }}</span>
              <el-image
                v-if="baseInfo.imageIntroductionOssIdFileUrl"
                :src="baseInfo.imageIntroductionOssIdFileUrl"
                fit="cover"
                class="product-img-thumb"
                :preview-src-list="[baseInfo.imageIntroductionOssIdFileUrl]"
                preview-teleported
              />
            </div>
          </div>
        </div>

        <!-- 持有方信息 -->
        <div class="card-title">持有方信息</div>
        <div class="info-panel info-panel--grid">
          <div class="info-item">
            <span class="info-label">产品持有方：</span>
            <EllipsisTooltip :content="displayText(baseInfo.holderName)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.holderName) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">持有方类型：</span>
            <EllipsisTooltip :content="getDictLabel(baseInfo.providerSubjectType, provider_type) || '无'" placement="top">
              <span class="info-value">{{ getDictLabel(baseInfo.providerSubjectType, provider_type) || '无' }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">持有方标识码：</span>
            <EllipsisTooltip :content="displayText(baseInfo.holderIdentifier)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.holderIdentifier) }}</span>
            </EllipsisTooltip>
          </div>
        </div>

        <!-- 声明信息 -->
        <div class="card-title">声明信息</div>
        <div class="info-panel info-panel--grid">
          <div class="info-item">
            <span class="info-label">数据样例：</span>
            <EllipsisTooltip :content="displayText(baseInfo.dataProductOthersEntity?.dataSampleFilename)" placement="top">
              <span
                type="primary"
                class="info-link"
                @click="
                  openFilePreview({
                    url: baseInfo.dataProductOthersEntity?.dataSampleOssIdFileUrl,
                    ossId: baseInfo.dataProductOthersEntity?.dataSampleOssId,
                    fileName: baseInfo.dataProductOthersEntity?.dataSampleFilename
                  })
                "
              >
                {{ displayText(baseInfo.dataProductOthersEntity?.dataSampleFilename) }}
              </span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">合法合规声明：</span>
            <EllipsisTooltip :content="displayText(baseInfo.dataProductOthersEntity?.complianceAndLegalStatementFileName)" placement="top">
              <span
                class="info-link"
                @click="
                  openFilePreview({
                    url: baseInfo.dataProductOthersEntity?.complianceLegalStatementOssIdFileUrl,
                    ossId: baseInfo.dataProductOthersEntity?.complianceAndLegalStatementOssId,
                    fileName: baseInfo.dataProductOthersEntity?.complianceAndLegalStatementFileName
                  })
                "
              >
                {{ displayText(baseInfo.dataProductOthersEntity?.complianceAndLegalStatementFileName) }}
              </span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">数据源来源声明：</span>
            <EllipsisTooltip :content="displayText(baseInfo.dataProductOthersEntity?.datasourceStatementFilename)" placement="top">
              <span
                class="info-link"
                @click="
                  openFilePreview({
                    url: baseInfo.dataProductOthersEntity?.datasourceStatementOssIdFileUrl,
                    ossId: baseInfo.dataProductOthersEntity?.datasourceStatementOssId,
                    fileName: baseInfo.dataProductOthersEntity?.datasourceStatementFilename
                  })
                "
              >
                {{ displayText(baseInfo.dataProductOthersEntity?.datasourceStatementFilename) }}
              </span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">安全分类分级：</span>
            <EllipsisTooltip :content="displayText(baseInfo.dataProductOthersEntity?.safeLevelFilename)" placement="top">
              <span
                class="info-link"
                @click="
                  openFilePreview({
                    url: baseInfo.dataProductOthersEntity?.safeLevelOssIdFileUrl,
                    ossId: baseInfo.dataProductOthersEntity?.safeLevelOssId,
                    fileName: baseInfo.dataProductOthersEntity?.safeLevelFilename
                  })
                "
              >
                {{ displayText(baseInfo.dataProductOthersEntity?.safeLevelFilename) }}
              </span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">数据质量、产品价值评估报告：</span>
            <EllipsisTooltip :content="displayText(baseInfo.dataProductOthersEntity?.evaluationReportFilename)" placement="top">
              <span
                class="info-link"
                @click="
                  openFilePreview({
                    url: baseInfo.dataProductOthersEntity?.evaluationReportOssIdFileUrl,
                    ossId: baseInfo.dataProductOthersEntity?.evaluationReportOssId,
                    fileName: baseInfo.dataProductOthersEntity?.evaluationReportFilename
                  })
                "
              >
                {{ displayText(baseInfo.dataProductOthersEntity?.evaluationReportFilename) }}
              </span>
            </EllipsisTooltip>
          </div>
        </div>

        <!-- 数据概览 -->
        <div class="card-title">数据概览</div>
        <div class="info-panel info-panel--grid">
          <div class="info-item">
            <span class="info-label">选择关联数据：</span>
            <EllipsisTooltip :content="displayText(baseInfo.relatedData)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.relatedData) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">数据资源标识码：</span>
            <EllipsisTooltip :content="displayText(baseInfo.dataResourceNo)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.dataResourceNo) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">数据主体：</span>
            <EllipsisTooltip :content="getDictLabel(baseInfo.dataSubject, data_subject) || '无'" placement="top">
              <span class="info-value">{{ getDictLabel(baseInfo.dataSubject, data_subject) || '无' }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">数据规模：</span>
            <EllipsisTooltip :content="displayText(baseInfo.dataScale)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.dataScale) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">更新频率：</span>
            <EllipsisTooltip :content="getDictLabel(baseInfo.updateFrequency, update_frequency) || '无'" placement="top">
              <span class="info-value">{{ getDictLabel(baseInfo.updateFrequency, update_frequency) || '无' }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">交付方式：</span>
            <EllipsisTooltip :content="getDictLabel(baseInfo.deliveryMethod, delivery_type) || '无'" placement="top">
              <span class="info-value">{{ getDictLabel(baseInfo.deliveryMethod, delivery_type) || '无' }}</span>
            </EllipsisTooltip>
          </div>
        </div>

        <!-- 计量信息 -->
        <div class="card-title">计量信息</div>
        <div class="info-panel info-panel--grid">
          <div class="info-item">
            <span class="info-label">计量方式：</span>
            <EllipsisTooltip :content="displayText(baseInfo.pricingWayName)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.pricingWayName) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">单价：</span>
            <EllipsisTooltip :content="displayText(baseInfo.pricingAmount)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.pricingAmount) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">计量单位：</span>
            <EllipsisTooltip :content="displayText(baseInfo.pricingUnitName)" placement="top">
              <span class="info-value">{{ displayText(baseInfo.pricingUnitName) }}</span>
            </EllipsisTooltip>
          </div>
          <div class="info-item">
            <span class="info-label">交付方式说明文件：</span>
            <EllipsisTooltip :content="displayText(baseInfo.listingOssIdsFileName)" placement="top">
              <span
                class="info-link"
                @click="
                  openFilePreview({
                    url: baseInfo.listingOssIdsFileUrl,
                    ossId: baseInfo.listingOssIds,
                    fileName: baseInfo.listingOssIdsFileName
                  })
                "
              >
                {{ displayText(baseInfo.listingOssIdsFileName) }}
              </span>
            </EllipsisTooltip>
          </div>
        </div>

        <!-- 审核状态 -->
        <AuditTimeline :nodes="auditNodes" title="审核记录" />
      </div>

      <!-- 文件预览弹窗：仅打开时挂载，避免空 fileUrl / 预览依赖过早加载 -->
      <FileViewer v-if="previewVisible" v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" />
    </div>
  </div>
</template>

<style scoped lang="scss">
/* detail-card / card-title / info-panel / info-item / info-label / info-value 的基础样式
   已由公共类提供（assets/styles/index.scss 中 .detail-page-layout .detail-page-body > .detail-card），
   与平台方详情页统一；此处只保留本页特有样式 */
.info-item {
  padding-right: 24px;
  box-sizing: border-box;
  overflow: hidden;

  :deep(.ellipsis-tooltip) {
    flex: 1;
    min-width: 0;
    overflow: hidden;
  }

  &--desc {
    .info-label,
    .desc-text {
      line-height: 22px;
    }
  }
}

.desc-right {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.desc-text {
  display: block;
  width: 100%;
  overflow: visible;
  text-overflow: unset;
  white-space: normal;
  word-break: break-all;
}

.info-label {
  white-space: nowrap;
}

/* 字段值超长省略（配合 EllipsisTooltip 悬浮展示全文）：
   公共类把 .info-value 设为 inline-flex，省略号需块级容器才生效，故带足层级覆盖 */
.detail-page-layout .detail-page-body .detail-card .info-panel .info-item .ellipsis-tooltip .info-value {
  display: block;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 产品名称 + 产品图片同行：图片在前、名称在后，与数据产品审核详情保持一致 */
.info-value.product-name-with-img {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
}

/* 名称文本单独承担省略，避免 flex 容器触发整块省略（block 才能生效 scrollWidth/clientWidth 判定） */
.product-name-text {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.info-link-list {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-link {
  cursor: pointer;
  color: #177fff;
  display: block;
  width: 100%;
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 产品图片缩略图列表：与审核详情页（approvalDetail.vue）样式保持一致 */
.product-img-list {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
  min-height: 28px;
  min-width: 28px;
}

.product-img-thumb {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  border: 1px solid #e5e6eb;
  background: #f5f7fa;
  cursor: pointer;
  overflow: hidden;

  :deep(.el-image__inner) {
    transition: transform 0.2s ease;
  }

  &:hover :deep(.el-image__inner) {
    transform: scale(1.06);
  }
}

.product-img-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  font-size: 12px;
  color: #909399;
  background: #f5f7fa;
}

/* 审核状态时间轴 */
.audit-timeline-card {
  border-radius: 8px;
  background: #fff;
  padding: 24px 28px 12px;
  margin-bottom: 13px;
}

.audit-empty {
  padding: 24px 0 36px;
  color: #909399;
  font-size: 14px;
  text-align: center;
}

.audit-timeline {
  display: flex;
  flex-direction: column;
}

.audit-step {
  position: relative;
  display: flex;
  align-items: stretch;
  gap: 14px;
  margin-bottom: 16px;
}

.audit-axis {
  position: relative;
  background: #dcecff;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  width: 34px;
  flex: none;
  box-sizing: border-box;
  .down-arrow {
    position: absolute;
    bottom: -18px;
    left: 50%;
    transform: translateX(-50%);

    .arrow-icon {
      width: 27px;
      height: 13px;
    }
  }
}

.audit-axis__icon {
  z-index: 1;
  display: inline-block;
  width: 24px !important;
  height: 24px !important;
  font-size: 24px;
  flex: none;
  vertical-align: middle;
}

.audit-panel {
  flex: 1;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-height: 72px;
  padding: 16px 18px;
  border-radius: 8px;
  box-sizing: border-box;
}

.audit-avatar {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
  color: #fff;
  background: #177fff;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.audit-main {
  flex: 1;
  min-width: 0;
}

.audit-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 6px;
}

.audit-name {
  color: #262626;
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
}

.audit-node {
  color: #8c8c8c;
  font-size: 12px;
  line-height: 20px;
}

.audit-time {
  color: #909399;
  font-size: 12px;
  line-height: 20px;
}

.audit-reason {
  display: flex;
  margin-top: 8px;
  color: #595959;
  font-size: 13px;
  line-height: 22px;
}

.audit-reason__label {
  flex: none;
  color: #8c8c8c;
}

.audit-reason__text {
  flex: 1;
  word-break: break-all;
}

/* 发起 / 通过 */
.audit-step.is-initiate,
.audit-step.is-pass {
  .audit-axis__icon {
    color: #177fff;
  }

  &:not(.is-last)::after {
    border-top-color: #177fff;
  }

  .audit-panel {
    background: rgba(23, 127, 255, 0.06);
  }
}

/* 驳回 */
.audit-step.is-reject {
  .audit-axis__icon {
    color: #f5222d;
  }

  &:not(.is-last)::after {
    border-top-color: #ffb3b3;
  }

  .audit-panel {
    background: rgba(245, 34, 45, 0.06);
  }

  .audit-avatar {
    background: #f5222d;
  }
}

/* 待审批 */
.audit-step.is-pending {
  .audit-axis__icon {
    color: #bfbfbf;
  }

  &:not(.is-last)::after {
    border-top-color: #d9d9d9;
  }

  .audit-panel {
    background: #fafafa;
    border: 1px solid #f0f0f0;
  }

  .audit-avatar {
    background: #bfbfbf;
  }
}
</style>
