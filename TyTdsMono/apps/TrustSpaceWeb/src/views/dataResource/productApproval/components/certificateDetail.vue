<!--
  标题：DataProductDetail.vue
  功能：数据产品登记详情页（统一基准UI规范，移除el-card，保留顶部横向流程时间线、驳回/撤回动态区块、自定义纵向审核记录时间线、通用分页）
  开发：纪计伟 2026-06-13
  修改记录：
    - 2026-10-22：基础信息「数据产品名称」改为「产品名称」
    - 2026-06-17：全局重构UI，删除el-card，统一左侧蓝色竖线标题、三列网格布局、页面底色#f8f8fc、统一表格/时间线样式
    - 2026-06-22：重构页面UI，审核步骤样式
    - 2026-07-25：详情直接使用后端 VO 字段，仅保留字典/枚举展示转换
    修改人：        郭旭东
    修改时间：      2026-08-06
    修改内容：      审核记录改用 @trustspace/components AuditTimeline
  修改人：        郭旭东
    修改时间：      2026-08-11
    修改内容：      审核记录改为调用 /workflow/instance/flowHisTaskList/{businessId}
  修改人：        郭旭东
    修改时间：      2026-08-26
    修改内容：      基础信息补充产品标签、产品图片展示
  修改人：        郭旭东
    修改时间：      2026-08-26
    修改内容：      产品图片文件名过长时省略展示，悬停显示完整名称
    修改人：        郭旭东
    修改时间：      2026-08-26
    修改内容：      产品标签改为字典枚举展示
  修改人：        郭旭东
    修改时间：      2026-09-01
    修改内容：      移除入参字段详情、出参字段详情
  修改人：        郭旭东
    修改时间：      2026-09-03
    修改内容：      交付方式按字典 delivery_type 展示（字段 deliveryMethod）
    修改人：        郭旭东
    修改时间：      2026-09-10
    修改内容：      页面字体统一为 14px
    修改人：        郭旭东
    修改时间：      2026-09-10
    修改内容：      覆盖时间范围超长省略，悬停 tooltip 展示全文
    修改人：        郭旭东
    修改时间：      2026-09-13
    修改内容：      「资源简介」文案改为「产品描述」
    修改人：        郭旭东
    修改时间：      2026-09-13
    修改内容：      产品图片改为缩略图展示，点击可预览
    修改人：        郭旭东
    修改时间：      2026-09-13
    修改内容：      产品图片按 dataProductOthersEntity.productImgOssId 走 oss/download 批量下载后展示缩略图
    修改人：        郭旭东
    修改时间：      2026-09-13
    修改内容：      产品图片缩略图尺寸调整为 28px×28px
    修改人：        郭旭东
    修改时间：      2026-09-13
    修改内容：      声明信息改取 *OssIdList 的 fileName 展示，预览强制按 ossId 鉴权下载
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-16：覆盖时间范围空值与 tooltip 对齐为「无」 (修改人：郭旭东)
    -  2026-09-21：详情分区标题收进白卡片并加浅灰底 (修改人：yaolei)
    -  2026-11-09：基础信息「产品描述」移位至末尾并独占一整行展示 (修改人：沈鑫)
    -  2026-11-09：覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；删除本地 timeRangeText 拼接 (修改人：沈鑫)
    -  2026-11-10：产品名称与产品图片合并为同一字段同行展示（缩略图前置、可预览），移除独立「产品图片」字段 (修改人：沈鑫)
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="handleBack" />

      <div class="detail-card">
        <!-- 顶部横向流程时间线 -->
        <div class="top-flow-timeline detail-section basic-section">
          <ProgressSteps :steps="progressSteps" />
        </div>

        <!-- 基础信息 -->
        <div class="section-title">基础信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">产品名称：</span>
              <!-- 产品名称与产品图片同行展示，交互与样式对齐数据产品审核详情（productAuditDetail.vue） -->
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
                <span>{{ detail.productName || '无' }}</span>
              </span>
            </div>
            <!-- <div class="info-item">
          <span class="info-label">数据产品标识码：</span>
          <span class="info-value">{{ detail.prodNo || '无' }}</span>
        </div> -->
            <div class="info-item">
              <span class="info-label">产品类型：</span>
              <span class="info-value">{{ formatDictLabel(product_type, detail.productType) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品标签：</span>
              <span class="info-value">{{ formatDictLabel(product_label, detail.productLabel) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ getIndustryDisplayValue(detail.industry) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">登记来源：</span>
              <span class="info-value">{{ formatDictLabel(register_source, detail.registerSource) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">登记类型：</span>
              <span class="info-value">{{ formatDictLabel(registration_type, registerType) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ formatYesNoLabel(detail.hasPersonalInfo) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">授权使用：</span>
              <span class="info-value">{{ formatAuthorizationUseLabel(detail.authorizationUse) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">覆盖时间范围：</span>
              <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
              <span class="info-value info-value--ellipsis">
                <TimeRangeText :start="detail.timeRangeStart ?? ''" :end="detail.timeRangeEnd ?? ''" placeholder="无" />
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">地域分类：</span>
              <span class="info-value">{{ detail.productRegion || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">使用限制：</span>
              <span class="info-value">{{ detail.useLimit || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ detail.createTime || detail.submitTime || '无' }}</span>
            </div>
            <div class="info-item info-item--desc">
              <span class="info-label">产品描述：</span>
              <div class="desc-right">
                <span class="info-value desc-text">{{ detail.description || '无' }}</span>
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

        <!-- 持有方信息 -->
        <div class="section-title">持有方信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">产品持有方：</span>
                <span class="info-value">{{ detail.providerName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">持有方类型：</span>
                <span class="info-value">{{ formatDictLabel(provider_type, detail.dataProviderType) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">持有方标识码：</span>
                <span class="info-value">{{ detail.identityId || detail.holderIdentifier || '无' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 声明信息 -->
        <div class="section-title">声明信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">数据样例：</span>
                <span class="info-value file-link-list">
                  <template v-if="dataSampleFileList.length">
                    <span v-for="file in dataSampleFileList" :key="file.ossId || file.fileUrl" class="file-link-wrap">
                      <el-link type="primary" :underline="false" @click="openFilePreview(file)">
                        {{ file.fileName || '无' }}
                      </el-link>
                    </span>
                  </template>
                  <span v-else>无</span>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">合法合规声明：</span>
                <span class="info-value file-link-list">
                  <template v-if="complianceLegalFileList.length">
                    <span v-for="file in complianceLegalFileList" :key="file.ossId || file.fileUrl" class="file-link-wrap">
                      <el-link type="primary" :underline="false" @click="openFilePreview(file)">
                        {{ file.fileName || '无' }}
                      </el-link>
                    </span>
                  </template>
                  <span v-else>无</span>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">数据源来源声明：</span>
                <span class="info-value file-link-list">
                  <template v-if="datasourceStatementFileList.length">
                    <span v-for="file in datasourceStatementFileList" :key="file.ossId || file.fileUrl" class="file-link-wrap">
                      <el-link type="primary" :underline="false" @click="openFilePreview(file)">
                        {{ file.fileName || '无' }}
                      </el-link>
                    </span>
                  </template>
                  <span v-else>无</span>
                </span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">安全分级分类：</span>
                <span class="info-value file-link-list">
                  <template v-if="safeLevelFileList.length">
                    <span v-for="file in safeLevelFileList" :key="file.ossId || file.fileUrl" class="file-link-wrap">
                      <el-link type="primary" :underline="false" @click="openFilePreview(file)">
                        {{ file.fileName || '无' }}
                      </el-link>
                    </span>
                  </template>
                  <span v-else>无</span>
                </span>
              </div>
              <div class="info-item" style="grid-column: span 2">
                <span class="info-label">数据质量、产品价值评估报告：</span>
                <span class="info-value file-link-list">
                  <template v-if="evaluationReportFileList.length">
                    <span v-for="file in evaluationReportFileList" :key="file.ossId || file.fileUrl" class="file-link-wrap">
                      <el-link type="primary" :underline="false" @click="openFilePreview(file)">
                        {{ file.fileName || '无' }}
                      </el-link>
                    </span>
                  </template>
                  <span v-else>无</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 数据概览 -->
        <div class="section-title">数据概览</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">选择关联数据：</span>
                <span class="info-value">{{ formatRelatedDataLabel(detail.relatedData) }}</span>
              </div>
              <!-- <div class="info-item">
            <span class="info-label">数据资源标识码：</span>
            <span class="info-value">{{ detail.dataResourceNo || '无' }}</span>
          </div> -->
              <div class="info-item">
                <span class="info-label">数据主体：</span>
                <span class="info-value">{{ formatDictLabel(data_subject, detail.dataSubject) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">数据规模：</span>
                <span class="info-value">{{ detail.dataScale || '无' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">更新频率：</span>
                <span class="info-value">{{ formatDictLabel(update_frequency, detail.updateFrequency) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">交付方式：</span>
                <span class="info-value">{{ formatDictLabel(delivery_type, detail.deliveryMethod) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 驳回信息区块（状态=审核驳回时显示） -->
        <template v-if="approvalStatus === 'back' || approvalStatus === '2'">
          <div class="section-title">驳回信息</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">驳回时间：</span>
                  <span class="info-value">{{ rejectNode?.finishTime || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">操作人：</span>
                  <span class="info-value">{{ rejectNode?.approverText || rejectNode?.approver || '无' }}</span>
                </div>
                <div class="info-item" style="grid-column: span 1"></div>
              </div>
              <div class="info-row">
                <div class="info-item" style="grid-column: span 3">
                  <span class="info-label">驳回原因：</span>
                  <span class="info-value">{{ rejectNode?.message || '无' }}</span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 审核记录 -->
        <AuditTimeline :nodes="auditNodes" title="审核记录" empty-text="暂无审核记录" />
      </div>
    </div>
    <FileViewer v-model="previewVisible" :file-name="previewFileName" :oss-id="previewOssId" :file-url="previewFileUrl" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="DataProductDetail">
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import { getProductApprovalDetail } from '@/api/dataResource/productApproval';
import { flowHisTaskList } from '@/api/workflow/instance';
import type { IndustryCategoryVO } from '@/api/industryCategory/types';
import {
  formatAuthorizationUseLabel,
  formatRelatedDataLabel,
  resolveProductApprovalStatus,
  resolveProductOthersFileList,
  resolveProductRegisterType,
  type ProductApprovalProgressNode,
  type ProductApprovalVO,
  type ProductOthersOssVO
} from '@/api/dataResource/productApproval/types';
import ProgressSteps from '@/components/ProgressSteps/index.vue';
import type { ProgressStepItem } from '@/components/ProgressSteps/types';
import FileViewer from '@/components/FileViewer/index.vue';
import { useIndustryCategoryDisplay } from '@/utils/useIndustryCategoryQueryField';
import { downloadOssImagesAsObjectUrls, parseOssIdList, revokeObjectUrls } from '@/utils/downloadOssImageUrls';
import { selectDictLabel } from '@/utils/ruoyi';
import { AuditTimeline, BackBar, TimeRangeText } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';

const props = withDefaults(
  defineProps<{
    /** 主列表页已加载的行业分类数据，传入后可避免重复请求 */
    categoryRows?: IndustryCategoryVO[];
  }>(),
  {
    categoryRows: undefined
  }
);

const route = useRoute();
const router = useRouter();
const emit = defineEmits(['back']);

// ========== 字典 / 行业分类 ==========
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const {
  registration_type,
  product_type,
  product_label,
  data_subject,
  register_source,
  update_frequency,
  delivery_type,
  provider_type,
  wf_task_status
} = toRefs<any>(
  proxy?.useDict(
    'registration_type',
    'product_type',
    'product_label',
    'data_subject',
    'register_source',
    'update_frequency',
    'delivery_type',
    'provider_type',
    'wf_task_status'
  )
);
const { getDisplayValue: getIndustryDisplayValue } = useIndustryCategoryDisplay(() => props.categoryRows);

const formatDictLabel = (dictOptions: DictDataOption[] = [], value?: unknown) => {
  if (value == null || value === '') {
    return '无';
  }
  return selectDictLabel(dictOptions, String(value));
};

const formatYesNoLabel = (value?: string | number | null) => {
  if (value == null || value === '') return '无';
  const key = String(value);
  if (key === '1' || key === '是') return '是';
  if (key === '0' || key === '否') return '否';
  return key;
};

/** 声明文件：弹窗预览（底部显示下载按钮）；强制走 ossId 鉴权下载 */
const previewVisible = ref(false);
const previewOssId = ref<string | number>('');
const previewFileName = ref('');
const previewFileUrl = ref('');

/** 打开声明附件预览：展示 list.fileName，内容按 ossId 下载后预览 */
const openFilePreview = (file?: ProductOthersOssVO) => {
  if (!file?.ossId) {
    ElMessage.warning('暂无可预览文件');
    return;
  }
  previewOssId.value = file.ossId;
  previewFileName.value = file.fileName || '';
  /** 不传外链，避免绕过鉴权下载 */
  previewFileUrl.value = '';
  previewVisible.value = true;
};

// ========== 详情数据（直接使用后端 VO） ==========
const loading = ref(false);
const detail = reactive<ProductApprovalVO>({});

const approvalStatus = computed(() => resolveProductApprovalStatus(detail));
const registerType = computed(() => resolveProductRegisterType(detail));
// 覆盖时间范围改由模板中 TimeRangeText 直接渲染（detail.timeRangeStart / detail.timeRangeEnd）
const others = computed(() => detail.dataProductOthersEntity);

const dataSampleFileList = computed(() => {
  const o = others.value;
  return resolveProductOthersFileList([o?.dataSampleOssIdList], {
    ossId: o?.dataSampleOssId,
    fileName: o?.dataSampleOssIdFileName || o?.dataSampleFileName || o?.dataSampleFilename,
    fileUrl: o?.dataSampleOssIdFileUrl
  });
});
const complianceLegalFileList = computed(() => {
  const o = others.value;
  return resolveProductOthersFileList([o?.complianceAndLegalStatementOssIdList, o?.complianceLegalStatementOssIdList], {
    ossId: o?.complianceAndLegalStatementOssId || o?.complianceLegalStatementOssId,
    fileName: o?.complianceAndLegalStatementFileName || o?.complianceLegalStatementOssIdFileName || o?.complianceLegalStatementFilename,
    fileUrl: o?.complianceLegalStatementOssIdFileUrl
  });
});
const datasourceStatementFileList = computed(() => {
  const o = others.value;
  return resolveProductOthersFileList([o?.dataSourceStatementOssIdList, o?.datasourceStatementOssIdList], {
    ossId: o?.dataSourceStatementOssId || o?.datasourceStatementOssId,
    fileName: o?.dataSourceStatementFileName || o?.datasourceStatementOssIdFileName || o?.datasourceStatementFilename,
    fileUrl: o?.datasourceStatementOssIdFileUrl
  });
});
const safeLevelFileList = computed(() => {
  const o = others.value;
  return resolveProductOthersFileList([o?.safeLevelOssIdList], {
    ossId: o?.safeLevelOssId,
    fileName: o?.safeLevelOssIdFileName || o?.safeLevelFileName || o?.safeLevelFilename,
    fileUrl: o?.safeLevelOssIdFileUrl
  });
});
const evaluationReportFileList = computed(() => {
  const o = others.value;
  return resolveProductOthersFileList([o?.evaluationReportOssIdList], {
    ossId: o?.evaluationReportOssId,
    fileName: o?.evaluationReportOssIdFileName || o?.evaluationReportFileName || o?.evaluationReportFilename,
    fileUrl: o?.evaluationReportOssIdFileUrl
  });
});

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

const progressSteps = computed<ProgressStepItem[]>(() =>
  (detail.approvalProgress?.nodes ?? []).map((node) => ({
    label: node.nodeName || node.statusText || '无',
    time: node.finishTime || '',
    status: node.status,
    key: node.nodeCode
  }))
);

/**
 * 审核记录传参对齐 AuditTimeline README：
 * nodes: { nodeCode, status, statusText, finishTime, approverText, message? }
 * 接口字段映射后原样交给组件，不做额外展示判断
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

/** 驳回信息取流程中最后一个驳回节点，否则取末节点 */
const rejectNode = computed<ApprovalProgressNode | ProductApprovalProgressNode | undefined>(() => {
  const nodes = auditNodes.value;
  if (!nodes.length) return undefined;
  return [...nodes].reverse().find((node) => node.status === 'back' || node.status === 'reject') || nodes[nodes.length - 1];
});

const loadDetail = async () => {
  const recordId = String(route.params.id ?? '');
  if (!recordId) {
    return;
  }

  loading.value = true;
  try {
    const res = await getProductApprovalDetail(recordId);
    Object.keys(detail).forEach((key) => delete (detail as Record<string, unknown>)[key]);
    Object.assign(detail, res.data || {});
    await Promise.all([loadFlowHistory(detail.recordId || recordId), loadProductImgThumbnails()]);
  } catch (error) {
    console.error('数据产品详情加载失败：', error);
    auditNodes.value = [];
    clearProductImgPreviewUrls();
  } finally {
    loading.value = false;
  }
};

// ========== 返回 ==========
const handleBack = () => {
  router.back();
  emit('back');
};

// ========== 生命周期 ==========
onMounted(() => {
  loadDetail();
});

onBeforeUnmount(() => {
  clearProductImgPreviewUrls();
});

// ========== 对外暴露 ==========
defineExpose({
  reload: loadDetail
});
</script>

<style lang="scss" scoped>
.recall-block {
  border: 1px solid #e5e7eb;
}

.info-item--desc {
  display: flex;
  grid-column: 1 / -1;
  align-items: flex-start;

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
  align-items: flex-start;
  white-space: normal;
  word-break: break-all;
}
.info-item--desc .desc-text {
  display: block;
}
.info-value--ellipsis {
  flex: 1;
  min-width: 0;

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
.product-img-list {
  display: inline-flex;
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
.file-link-wrap {
  display: flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  min-width: 0;
  .file-name-link {
    max-width: 360px;
    min-width: 0;
    overflow: hidden;
    word-break: keep-all;
    :deep(.el-link__inner) {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}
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
.w-full {
  width: 100%;
}
.mt-3 {
  margin-top: 12px;
}

// 顶部横向流程时间线
.top-flow-timeline {
  padding: 20px 0;
}
</style>
