<!--
  标题：productAuditPage.vue
  功能：数据产品登记审核——审批页（详情展示 + 通过/驳回）
  说明：
    1. 按路由 params.id（recordId）拉取登记审核详情，布局与详情页一致
    2. 底部弹窗录入审批意见：通过调用 approve，驳回调用 reject（驳回意见必填）
    3. 提交成功后返回列表；待审批单据从列表「审批」入口进入
  当前版本：1.6
  开发信息：Created by 纪计伟 2026-06-12
  修改记录：
    - 2026-08-11：审核记录改为调用 /workflow/instance/flowHisTaskList/{businessId} (修改人：郭旭东)
    - 2026-06-24：去除审批记录区域灰色背景 (修改人：李杰)
    - 2026-06-18：全局重构UI，删除el-card、el-descriptions，统一左侧蓝色竖线section标题、页面底色#f8f8fc、标准间距字体规范
    - 2026-07-25：联调详情/通过/驳回接口；文件名改为小写开头 (修改人：郭旭东)
    - 2026-07-28：声明附件改为 FileViewer 弹窗预览并支持下载 (修改人：郭旭东)
    - 2026-07-29：声明附件改为使用 *OssIdList (修改人：郭旭东)
    - 2026-08-06：审核记录改用 @trustspace/components AuditTimeline (修改人：郭旭东)
    - 2026-08-27：基础信息新增产品标签/产品图片，资源简介改为产品描述；持有方信息提供方主体类型改为持有方类型
    - 2026-09-01：移除产品标识码/登记来源与入参出参详情；基础信息增加状态 (修改人：郭旭东)
    - 2026-09-04：产品图片改取 dataProductOthersEntity.productImgOssIdList (修改人：郭旭东)
    - 2026-09-10：主内容字体统一 14px，返回栏 16px
    - 2026-09-13：产品图片按 productImgOssId 走 oss/download 批量下载后缩略图展示并可预览 (修改人：郭旭东)
    - 2026-09-13：产品图片缩略图尺寸调整为 28px×28px (修改人：郭旭东)
    - 2026-09-13：声明信息改取 *OssIdList 的 fileName 展示，预览强制按 ossId 鉴权下载 (修改人：郭旭东)
    - 2026-09-13：审核状态字典统一为 wf_business_status (修改人：郭旭东)
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-16：授权使用/覆盖时间范围空值 tooltip 与「无」对齐 (修改人：郭旭东)
    -  2026-10-22：声明附件文件名去掉文档小图标
    -  2026-10-22：基础信息「数据产品名称」改为「产品名称」
    -  2026-11-09：产品描述放下方增加缩略图 yaolei
    -  2026-11-09：覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间，保留超长省略 tooltip）（修改人：沈鑫）
    -  2026-11-24：状态改用字典 wf_business_status 渲染（dict-tag），移除 baseInfo.approvalStatus 文案函数 修改人：沈鑫
-->
<template>
  <div v-loading="pageLoading" class="detail-page-layout data-audit-page">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 handleBack） -->
      <BackBar @click="handleBack" />

      <div class="detail-card">
        <!-- 1、基础信息 -->
        <div class="section-title">基础信息</div>
        <div class="detail-section basic-section">
          <div class="info-panel info-panel--grid">
            <div class="info-item">
              <span class="info-label">产品名称：</span>
              <span class="info-value product-name-with-img">
                <span v-if="productImgLoading || productImgPreviewUrls.length" v-loading="productImgLoading" class="product-img-list">
                  <el-image
                    v-for="(url, index) in productImgPreviewUrls"
                    :key="`${url}-${index}`"
                    :src="url"
                    fit="cover"
                    class="product-img-thumb"
                    :preview-src-list="productImgPreviewUrls"
                    :initial-index="index"
                    preview-teleported
                  >
                    <template #error>
                      <div class="product-img-error">加载失败</div>
                    </template>
                  </el-image>
                </span>
                <span>{{ baseInfo.productName }}</span>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">产品类型：</span>
              <span class="info-value">{{ baseInfo.productType }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品标签：</span>
              <span class="info-value">{{ baseInfo.productLabel }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ baseInfo.industry }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">登记类型：</span>
              <span class="info-value">{{ baseInfo.registerType }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ baseInfo.hasPersonalInfo }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">授权使用：</span>
              <span class="info-value">{{ baseInfo.authUse }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">覆盖时间范围：</span>
              <span class="info-value info-value--ellipsis">
                <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间；外层 tooltip 兜底超长省略 -->
                <el-tooltip :content="baseInfo.timeRange" placement="top" :disabled="!baseInfo.timeRange || baseInfo.timeRange === '无'">
                  <span class="ellipsis-text">
                    <TimeRangeText :start="detail.timeRangeStart ?? ''" :end="detail.timeRangeEnd ?? ''" placeholder="无" />
                  </span>
                </el-tooltip>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">地域分类：</span>
              <span class="info-value">{{ baseInfo.areaType }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">使用限制：</span>
              <span class="info-value">{{ baseInfo.limitRule }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ baseInfo.submitTime }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <span class="info-value">
                <dict-tag :options="wf_business_status" :value="resolveProductApprovalStatus(detail)" />
              </span>
            </div>
            <div class="info-item info-item--desc">
              <span class="info-label">产品描述：</span>
              <div class="desc-right">
                <span class="info-value desc-text">{{ baseInfo.productDesc }}</span>
                <el-image
                  v-if="detail.imageIntroductionOssIdFileUrl"
                  :src="detail.imageIntroductionOssIdFileUrl"
                  fit="cover"
                  class="product-img-thumb"
                  :preview-src-list="[detail.imageIntroductionOssIdFileUrl]"
                  preview-teleported
                />
              </div>
            </div>
          </div>
        </div>

        <!-- 2、持有方信息 -->
        <div class="section-title">持有方信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">产品持有方：</span>
                <span class="info-value">{{ ownerInfo.ownerName }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">持有方类型：</span>
                <span class="info-value">{{ ownerInfo.subjectType }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">持有方标识码：</span>
                <span class="info-value">{{ ownerInfo.ownerCode }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 3、声明信息 -->
        <div class="section-title">声明信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item info-item--top">
                <span class="info-label">数据样例：</span>
                <span class="info-value file-link-list">
                  <template v-if="declareFiles.sample.length">
                    <span v-for="(file, idx) in declareFiles.sample" :key="`sample-${file.ossId}-${idx}`" class="file-link-item">
                      <el-link type="primary" :underline="false" @click="openFilePreview(file)">{{ file.fileName || '附件' }}</el-link>
                    </span>
                  </template>
                  <span v-else>无</span>
                </span>
              </div>
              <div class="info-item info-item--top">
                <span class="info-label">合法合规声明：</span>
                <span class="info-value file-link-list">
                  <template v-if="declareFiles.legal.length">
                    <span v-for="(file, idx) in declareFiles.legal" :key="`legal-${file.ossId}-${idx}`" class="file-link-item">
                      <el-link type="primary" :underline="false" @click="openFilePreview(file)">{{ file.fileName || '附件' }}</el-link>
                    </span>
                  </template>
                  <span v-else>无</span>
                </span>
              </div>
              <div class="info-item info-item--top">
                <span class="info-label">数据源来源声明：</span>
                <span class="info-value file-link-list">
                  <template v-if="declareFiles.source.length">
                    <span v-for="(file, idx) in declareFiles.source" :key="`source-${file.ossId}-${idx}`" class="file-link-item">
                      <el-link type="primary" :underline="false" @click="openFilePreview(file)">{{ file.fileName || '附件' }}</el-link>
                    </span>
                  </template>
                  <span v-else>无</span>
                </span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item info-item--top">
                <span class="info-label">安全分级分类：</span>
                <span class="info-value file-link-list">
                  <template v-if="declareFiles.security.length">
                    <span v-for="(file, idx) in declareFiles.security" :key="`security-${file.ossId}-${idx}`" class="file-link-item">
                      <el-link type="primary" :underline="false" @click="openFilePreview(file)">{{ file.fileName || '附件' }}</el-link>
                    </span>
                  </template>
                  <span v-else>无</span>
                </span>
              </div>
              <div class="info-item info-item--top" style="grid-column: span 2">
                <span class="info-label">数据质量、产品价值评估报告：</span>
                <span class="info-value file-link-list">
                  <template v-if="declareFiles.evalReport.length">
                    <span v-for="(file, idx) in declareFiles.evalReport" :key="`eval-${file.ossId}-${idx}`" class="file-link-item">
                      <el-link type="primary" :underline="false" @click="openFilePreview(file)">{{ file.fileName || '附件' }}</el-link>
                    </span>
                  </template>
                  <span v-else>无</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 4、数据概览 -->
        <div class="section-title">数据概览</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">选择关联数据：</span>
                <span class="info-value">{{ overviewInfo.relateData || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">数据资源标识码：</span>
                <span class="info-value">{{ overviewInfo.dataResourceNo }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">数据主体：</span>
                <span class="info-value">{{ overviewInfo.dataSubject }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">数据规模：</span>
                <span class="info-value">{{ overviewInfo.dataSize }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">更新频率：</span>
                <span class="info-value">{{ overviewInfo.updateRate }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">交付方式：</span>
                <span class="info-value">{{ overviewInfo.payType }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 5、审核记录 -->
        <div class="audit-timeline-wrapper">
          <AuditTimeline :nodes="auditNodes" title="审核记录" empty-text="暂无审核记录" />
        </div>
      </div>
    </div>

    <div class="detail-page-footer">
      <el-button plain type="primary" @click="openRejectDialog">驳回</el-button>
      <el-button type="primary" @click="openPassDialog">通过</el-button>
    </div>

    <!-- 审批意见弹窗 -->
    <el-dialog
      v-model="auditDialogVisible"
      :title="currentAuditType === 'reject' ? '审核驳回' : '审核通过'"
      width="560px"
      class="audit-dialog"
      append-to-body
      destroy-on-close
    >
      <el-form ref="auditFormRef" :model="auditForm" :rules="auditRules" label-width="68px" label-position="top">
        <el-form-item label="审批意见" prop="opinion">
          <el-input v-model="auditForm.opinion" type="textarea" :rows="5" placeholder="请输入审批意见" show-word-limit maxlength="200" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer-center">
          <el-button plain type="primary" @click="auditDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="submitAudit">确认</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 声明附件预览（弹窗模式，底部带下载） -->
    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="DataProductAuditPage">
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import FileViewer from '@/components/FileViewer/index.vue';
import { approveProductApproval, getProductApprovalDetail, rejectProductApproval } from '@/api/dataTrade/dataProductsReview';
import {
  formatAuthorizationUseLabel,
  formatProductTimeRange,
  formatStringListLabel,
  resolveProductApprovalStatus,
  resolveProductOthersFileList,
  resolveProductRegisterType,
  type DataProductOssFileItem,
  type ProductApprovalVO
} from '@/api/dataTrade/dataProductsReview/types';
import { flowHisTaskList } from '@/api/connector/auth';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';
import { downloadOssImagesAsObjectUrls, parseOssIdList, revokeObjectUrls } from '@/utils/downloadOssImageUrls';
import { selectDictLabel } from '@/utils/ruoyi';
import { AuditTimeline, BackBar, TimeRangeText } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';

const route = useRoute();
const router = useRouter();
const emit = defineEmits(['back', 'audit-pass', 'audit-reject']);
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 详情展示用字典（行业分类走公共行业分类树） */
const {
  registration_type,
  product_type,
  product_label,
  data_subject,
  delivery_type,
  provider_type,
  update_frequency,
  wf_business_status,
  wf_task_status
} = toRefs<any>(
  proxy?.useDict(
    'registration_type',
    'product_type',
    'product_label',
    'data_subject',
    'delivery_type',
    'provider_type',
    'update_frequency',
    'wf_business_status',
    'wf_task_status'
  )
);

/** 公共行业分类扁平选项（code → name） */
const industryOptions = ref<IndustryCategoryOption[]>([]);

/** 字典值转展示文案 */
const formatDictLabel = (dictOptions: DictDataOption[] = [], value?: unknown) => {
  if (value == null || value === '') return '无';
  return selectDictLabel(dictOptions, String(value)) || String(value);
};

/** 是否类字段：兼容 1/0 与 是/否 */
const formatYesNoLabel = (value?: string | number | null) => {
  if (value == null || value === '') return '无';
  const key = String(value);
  if (key === '1' || key === '是') return '是';
  if (key === '0' || key === '否') return '否';
  return key;
};

/** 行业分类 code 回显为名称（公共行业分类数据） */
const getIndustryLabel = (value?: string | number | null, fallback?: string) => {
  if (value === undefined || value === null || value === '') {
    return fallback || '无';
  }
  const matched = industryOptions.value.find((item) => String(item.value) === String(value));
  return matched?.label || fallback || String(value);
};

/** 加载公共行业分类树并扁平化，供审批页回显 */
const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

const pageLoading = ref(false);
const submitLoading = ref(false);
/** 详情原始数据 */
const detail = reactive<ProductApprovalVO>({});

/** 审批弹窗：通过 / 驳回共用，驳回时意见必填 */
const auditDialogVisible = ref(false);
const auditFormRef = ref<FormInstance>();
const auditForm = reactive({ opinion: '' });
const currentAuditType = ref<'pass' | 'reject'>('pass');

const auditRules = computed<FormRules>(() => ({
  opinion: currentAuditType.value === 'reject' ? [{ required: true, message: '请输入审批意见', trigger: 'blur' }] : []
}));

const others = computed(() => detail.dataProductOthersEntity);

/**
 * 审核记录传参对齐 AuditTimeline README：
 * nodes: { nodeCode, status, statusText, finishTime, approverText, message? }
 * 接口字段映射后原样交给组件，不做额外展示判断 / 排序
 */
const auditNodes = ref<ApprovalProgressNode[]>([]);

const mapFlowTaskToAuditNode = (item: Record<string, any>, index: number): ApprovalProgressNode => ({
  nodeCode: String(item.id ?? item.taskId ?? index),
  /** 非末节点展示 nodeName（组件 getDisplayName 规则） */
  nodeName: item.nodeName || '',
  status: item.flowStatus,
  statusText: selectDictLabel(wf_task_status.value || [], item.flowStatus) || undefined,
  finishTime: item.createTime,
  /** 末节点（发起申请）展示 approverText */
  approverText: item.approveName || item.nodeName || '',
  message: item.message
});

/** 拉取流程审核记录 */
const loadFlowHistory = async (businessId?: string | number) => {
  if (!businessId) {
    auditNodes.value = [];
    return;
  }
  try {
    const res = await flowHisTaskList(businessId);
    const list = (res.data?.list || []) as Record<string, any>[];
    auditNodes.value = list.map(mapFlowTaskToAuditNode);
  } catch (error) {
    console.error('流程审核记录加载失败：', error);
    auditNodes.value = [];
  }
};

/** 基础信息 / 持有方 / 声明材料 / 数据概览（与详情页一致） */
const baseInfo = computed(() => ({
  productName: detail.productName || '无',
  productType: formatDictLabel(product_type.value, detail.productType),
  productLabel: formatDictLabel(product_label.value, detail.productLabel),
  industry: getIndustryLabel(detail.industry, detail.industryCategoryName),
  registerType: formatDictLabel(registration_type.value, resolveProductRegisterType(detail)),
  hasPersonalInfo: formatYesNoLabel(detail.hasPersonalInfo),
  authUse: formatAuthorizationUseLabel(detail.authorizationUse),
  timeRange: formatProductTimeRange(detail.timeRangeStart, detail.timeRangeEnd),
  areaType: detail.productRegion || '无',
  limitRule: detail.useLimit || '无',
  /** 产品描述：优先 description，其次 resourceAbstractList */
  productDesc: detail.description || formatStringListLabel(detail.resourceAbstractList),
  submitTime: detail.createTime || detail.submitTime || '无'
}));

/** 产品图片缩略图：按 productImgOssId 走 /resource/oss/download 批量下载后的 blob URL */
const productImgPreviewUrls = ref<string[]>([]);
const productImgLoading = ref(false);

/** 释放产品图片 blob URL */
const clearProductImgPreviewUrls = () => {
  revokeObjectUrls(productImgPreviewUrls.value);
  productImgPreviewUrls.value = [];
};

/**
 * 从 dataProductOthersEntity.productImgOssId 解析 ID，批量鉴权下载后生成缩略图地址
 */
const loadProductImgThumbnails = async () => {
  clearProductImgPreviewUrls();
  const ossIds = parseOssIdList(others.value?.productImgOssId);
  if (!ossIds.length) return;

  productImgLoading.value = true;
  try {
    productImgPreviewUrls.value = await downloadOssImagesAsObjectUrls(ossIds);
  } finally {
    productImgLoading.value = false;
  }
};

const ownerInfo = computed(() => ({
  ownerName: detail.providerName || '无',
  subjectType: formatDictLabel(provider_type.value, detail.dataProviderType),
  ownerCode: detail.identityId || detail.holderIdentifier || '无'
}));

/** 声明材料：优先 *OssIdList（含接口字段别名）；展示 fileName，预览走 ossId */
const declareFiles = computed(() => {
  const o = others.value;
  return {
    sample: resolveProductOthersFileList([o?.dataSampleOssIdList], {
      ossId: o?.dataSampleOssId,
      fileName: o?.dataSampleOssIdFileName || o?.dataSampleFileName || o?.dataSampleFilename,
      fileUrl: o?.dataSampleOssIdFileUrl
    }),
    legal: resolveProductOthersFileList([o?.complianceAndLegalStatementOssIdList, o?.complianceLegalStatementOssIdList], {
      ossId: o?.complianceAndLegalStatementOssId || o?.complianceLegalStatementOssId,
      fileName: o?.complianceAndLegalStatementFileName || o?.complianceLegalStatementOssIdFileName || o?.complianceLegalStatementFilename,
      fileUrl: o?.complianceLegalStatementOssIdFileUrl
    }),
    source: resolveProductOthersFileList([o?.dataSourceStatementOssIdList, o?.datasourceStatementOssIdList], {
      ossId: o?.dataSourceStatementOssId || o?.datasourceStatementOssId,
      fileName: o?.dataSourceStatementFileName || o?.datasourceStatementOssIdFileName || o?.datasourceStatementFilename,
      fileUrl: o?.datasourceStatementOssIdFileUrl
    }),
    security: resolveProductOthersFileList([o?.safeLevelOssIdList], {
      ossId: o?.safeLevelOssId,
      fileName: o?.safeLevelOssIdFileName || o?.safeLevelFileName || o?.safeLevelFilename,
      fileUrl: o?.safeLevelOssIdFileUrl
    }),
    evalReport: resolveProductOthersFileList([o?.evaluationReportOssIdList], {
      ossId: o?.evaluationReportOssId,
      fileName: o?.evaluationReportOssIdFileName || o?.evaluationReportFileName || o?.evaluationReportFilename,
      fileUrl: o?.evaluationReportOssIdFileUrl
    })
  };
});

const overviewInfo = computed(() => ({
  /** 选择关联数据：relatedData 数组逗号拼接 */
  relateData: formatStringListLabel(detail.relatedData),
  /** 数据资源标识码：与关联数据相同，数组或字符串逗号拼接 */
  dataResourceNo: formatStringListLabel(detail.dataResourceNo),
  dataSubject: formatDictLabel(data_subject.value, detail.dataSubject) || '无',
  dataSize: detail.dataScale || '无',
  updateRate: formatDictLabel(update_frequency.value, detail.updateFrequency) || '无',
  /** 交付方式：字典 delivery_type */
  payType: formatDictLabel(delivery_type.value, detail.deliveryMethod) || '无'
}));

/** 声明附件预览弹窗 */
const previewVisible = ref(false);
const previewOssId = ref<string | number>('');
const previewFileName = ref('');
const previewFileUrl = ref('');

/**
 * 打开声明附件预览：展示 list.fileName，内容按 ossId 下载后预览
 */
const openFilePreview = (file?: DataProductOssFileItem | null) => {
  if (file?.ossId == null || file.ossId === '') {
    ElMessage.warning('暂无可预览文件');
    return;
  }
  previewOssId.value = file.ossId;
  previewFileName.value = file.fileName || '';
  /** 不传外链，避免绕过鉴权下载 */
  previewFileUrl.value = '';
  previewVisible.value = true;
};

/** 按路由 id（recordId）加载待审详情 */
const loadDetail = async () => {
  const recordId = String(route.params.id ?? '');
  if (!recordId) {
    ElMessage.error('审核记录 ID 不存在');
    return;
  }
  pageLoading.value = true;
  try {
    const res = await getProductApprovalDetail(recordId);
    Object.keys(detail).forEach((key) => delete (detail as Record<string, unknown>)[key]);
    Object.assign(detail, res.data || {});
    await Promise.all([loadFlowHistory(detail.recordId || recordId), loadProductImgThumbnails()]);
  } catch (error) {
    console.error('数据产品登记审核详情加载失败：', error);
    auditNodes.value = [];
    clearProductImgPreviewUrls();
  } finally {
    pageLoading.value = false;
  }
};

const handleBack = () => {
  router.back();
  emit('back');
};

/** 打开「审批通过」弹窗 */
const openPassDialog = () => {
  currentAuditType.value = 'pass';
  auditForm.opinion = '';
  auditDialogVisible.value = true;
  auditFormRef.value?.clearValidate();
};

/** 打开「审批驳回」弹窗（意见必填） */
const openRejectDialog = () => {
  currentAuditType.value = 'reject';
  auditForm.opinion = '';
  auditDialogVisible.value = true;
  auditFormRef.value?.clearValidate();
};

/**
 * 提交审批：通过 → approve；驳回 → reject
 * 入参：recordId / prodId / taskId / message
 */
const submitAudit = () => {
  auditFormRef.value?.validate(async (valid) => {
    if (!valid) return;
    if (!detail.recordId && !detail.prodId) {
      ElMessage.warning('审核记录不存在');
      return;
    }
    submitLoading.value = true;
    try {
      const payload = {
        recordId: detail.recordId,
        prodId: detail.prodId,
        taskId: detail.currentTaskId,
        message: auditForm.opinion || undefined
      };
      if (currentAuditType.value === 'pass') {
        await approveProductApproval(payload);
        emit('audit-pass', auditForm.opinion);
        ElMessage.success('审批通过提交成功');
      } else {
        await rejectProductApproval(payload);
        emit('audit-reject', auditForm.opinion);
        ElMessage.success('驳回操作提交成功');
      }
      auditDialogVisible.value = false;
      handleBack();
    } catch (error) {
      console.error('审批提交失败：', error);
    } finally {
      submitLoading.value = false;
    }
  });
};

onMounted(async () => {
  await loadIndustryOptions();
  loadDetail();
});

onBeforeUnmount(() => {
  clearProductImgPreviewUrls();
});
</script>

<style lang="scss" scoped>
// .data-audit-page {
//   background: #f8f8fc;
// }

.mb-6 {
  margin-bottom: 24px;
}

.audit-timeline-wrapper {
  margin-top: 16px;
  margin-bottom: 24px;
}
.info-item--desc {
  .info-label,
  .desc-text {
    line-height: 22px;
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
  white-space: normal;
  word-break: break-all;
}
.info-item--desc .desc-text {
  display: block;
}

.info-value--ellipsis {
  min-width: 0;
  flex: 1;

  :deep(.el-tooltip__trigger) {
    display: block;
    max-width: 100%;
    overflow: hidden;
  }
}

.ellipsis-text {
  display: block;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  word-break: keep-all;
}
.file-link-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
}

.file-name-link {
  display: inline-block;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}

.product-name-with-img {
  gap: 8px;
}

.product-img-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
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
// 通用表格样式
.common-table {
  width: 100%;
  :deep(.el-table__header th) {
    height: 44px;
    color: #303133;
    font-weight: 600;
    background: #f0f0f0;
  }
  :deep(.el-table__body td) {
    height: 58px;
    color: #303133;
  }
}
.pagination-wrap {
  margin-top: 12px;
}

.d-flex {
  display: flex;
}
.justify-content-center {
  justify-content: center;
}
.justify-content-end {
  justify-content: flex-end;
}
.mt-3 {
  margin-top: 12px;
}
.gap-5 {
  gap: 20px;
}
.gap-4 {
  gap: 16px;
}

// 弹窗样式
:deep(.audit-dialog) {
  --el-dialog-padding-primary: 0;
}

:deep(.audit-dialog .el-dialog__header) {
  position: relative;
  height: 40px;
  padding: 0;
  margin-right: 0;
  text-align: center;
  border-bottom: 1px solid #ebeef5;
}

:deep(.audit-dialog .el-dialog__title) {
  color: #111827;
  font-size: 16px;
  font-weight: 600;
  line-height: 40px;
}

:deep(.audit-dialog .el-dialog__headerbtn) {
  top: 0;
  width: 40px;
  height: 40px;
}

:deep(.audit-dialog .el-dialog__body) {
  padding: 16px 44px 18px;
}

:deep(.audit-dialog .el-dialog__footer) {
  padding: 0;
}

:deep(.audit-dialog .el-form-item__label) {
  color: #303133;
  font-size: 13px;
  font-weight: 600;
}

:deep(.audit-dialog .el-textarea__inner) {
  height: 74px;
  min-height: 74px !important;
  border-radius: 2px;
}

// .dialog-footer-center {
//   display: flex;
//   justify-content: center;
//   gap: 72px;
//   padding-bottom: 28px;

//   .el-button {
//     min-width: 64px;
//     height: 30px;
//   }
// }
</style>
