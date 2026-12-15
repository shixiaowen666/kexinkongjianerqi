<!--
  标题：ResponseAuditDetail.vue
  功能：响应方案审核详情页面（统一项目UI规范，移除el-card/el-descriptions，全局统一样式、三列网格布局）
  说明：顶部标题状态栏、需求概览、详细信息、需求方、承接信息区块；完整保留下载、标签、长文本展示逻辑
  当前版本：1.4
  创建信息：Created by 纪计伟 on 2026-06-11
  修改记录：
  修改人：       纪计伟
    - 2026-06-18：全局重构UI，删除el-card、el-descriptions，统一左侧蓝色竖线section标题、页面底色#f8f8fc、标准间距字体规范
  修改人：       anran
    - 2026-07-24：补充接口调用说明相关注释
    - 2026-09-10：新增审核记录时间轴，主表用 demandNo、响应子表用 demandResNo 查询 flowHisTaskList
    - 2026-09-10：删除页面内方案审核区块；子表审核记录用 demandResNo 查询，并额外传入列表带来的 responseId
  修改人：       郭旭东
    - 2026-09-17：除顶部状态卡外整页白底容器 + #FAFAFA 标题条，字段去独立白卡片
  修改人：       沈鑫
    -  2026-10-29：关联数字产品为空时接口返回 null，渲染抛 Cannot read properties of null；改为可选链 + “无”兜底
    -  2026-10-29：需求方信息「联系电话」改用 @trustspace/components 的 Desensitize 组件脱敏（默认脱敏、可切换明文）
    -  2026-11-13：删除 detail-card 内重复的「需求概览」头部区块（冲突合并遗留，仍调用已删除的 getDemandStatusClass/demandStatusDisplay 导致渲染报错），状态展示统一由顶部 head-wrap 的 dict-tag 承担
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回顶部栏：公共 BackBar（统一样式，返回逻辑沿用 $router.back()） -->
      <BackBar @click="$router.back()" />

      <div class="detail-card">
        <div class="section-title">基础信息</div>
        <div class="info-card basic-section head-wrap">
          <div class="header-row">
            <div class="title-left">
              {{ detailData?.demandTitle }}
            </div>
            <dict-tag :options="demand_status" :value="String(detailData?.demandStatus ?? '')" />
          </div>
          <div class="meta-line">
            <span>需求编号：{{ detailData?.demandNo }}</span>
            <span class="meta-gap">需求方：{{ detailData?.demandRequesterName }}</span>
            <span class="meta-gap">发布时间：{{ detailData?.createTime }}</span>
          </div>
          <!-- 需求概览 -->
          <div class="demand-overview-title">需求概览</div>
          <div class="demand-overview-content">
            {{ detailData?.demandOverview }}
          </div>
        </div>

        <div class="section-title">详细信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">需求类型：</span>
                <span class="info-value">{{ demandTypeDisplay }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品类型：</span>
                <span class="info-value">{{ productTypeDisplay }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">行业分类：</span>
                <span class="info-value">{{ industryDisplay }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">需求优先级：</span>
                <span class="info-value">
                  <el-tag type="danger" size="small">{{ demandPriorityDisplay }}</el-tag>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">需求预算：</span>
                <span class="info-value">{{ budgetDisplay }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">需求截止时间：</span>
                <span class="info-value">{{ detailData?.demandDeadline || '长期有效' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">交付方式：</span>
                <span class="info-value">{{ deliveryTypeDisplay }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">更新周期：</span>
                <span class="info-value">{{ updatePeriodDisplay }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">数据时间范围：</span>
                <span class="info-value">{{ dataTimeRangeDisplay }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">是否涉及个人信息：</span>
                <span class="info-value">{{ detailData?.demandPersonPrivacy === 1 ? '是' : '否' }}</span>
              </div>
              <div class="info-item info-item--top">
                <span class="info-label">补充材料：</span>
                <span class="info-value file-link-list">
                  <template v-if="!detailData?.fileList?.length">无</template>
                  <span v-for="file in detailData?.fileList || []" :key="file.fileId || file.ossId || file.fileName" class="file-link-wrap">
                    <el-icon><Document /></el-icon>
                    <el-link type="primary" :underline="false" @click="openFilePreview(file)">
                      {{ file.originalName || file.fileName || '无' }}
                    </el-link>
                  </span>
                </span>
              </div>
              <div class="info-item"></div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">其他：</span>
                <span class="info-value">{{ detailData?.demandOther || '无' }}</span>
              </div>
              <div class="info-item"></div>
              <div class="info-item"></div>
            </div>
            <div class="info-row">
              <div class="info-item info-item-full">
                <span class="info-label">需求背景：</span>
                <span class="info-value">{{ detailData?.demandBackground || '无' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item info-item-full">
                <span class="info-label">需求描述：</span>
                <span class="info-value">{{ detailData?.demandDescribe || '无' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item info-item-full">
                <span class="info-label">需求限制信息：</span>
                <span class="info-value">{{ detailData?.demandLimitInto || '无' }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="section-title">需求方信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">需求方名称：</span>
                <span class="info-value">{{ detailData?.demandRequesterName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系人：</span>
                <span class="info-value">{{ detailData?.demandContactName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系电话：</span>
                <span class="info-value">
                  <Desensitize :value="detailData?.demandContactPhone" type="phone" scene="detail" empty-text="无" />
                </span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">邮箱：</span>
                <span class="info-value">{{ detailData?.demandContactEmail || '无' }}</span>
              </div>
              <div class="info-item"></div>
              <div class="info-item"></div>
            </div>
          </div>
        </div>

        <template v-if="detailData?.responseList?.length">
          <div class="section-title">承接信息</div>
          <div class="accept-item-wrap" v-for="(item, index) in detailData.responseList" :key="item.responseId || index">
            <div class="accept-wrap">
              <div class="corner-badge">{{ String(index + 1) }}</div>
              <div v-if="item.responseStatusName || detailData?.responseStatusName" class="accept-status-tag">
                {{ item.responseStatusName || detailData?.responseStatusName }}
              </div>
              <div class="info-panel">
                <div class="info-row">
                  <div class="info-item">
                    <span class="info-label">承接方名称：</span>
                    <span class="info-value">
                      {{ item.companyName }}
                      <el-tag v-if="item.responseType == 1 || item.responseType == 2" size="small" type="success" class="tag-gap">
                        {{ item.responseType == 1 ? '主动响应' : '平台推送' }}
                      </el-tag>
                    </span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">承接时间：</span>
                    <span class="info-value">{{ item.createTime }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">承接评估：</span>
                    <span class="info-value">{{ item.acceptEvaluate }}</span>
                  </div>
                </div>
                <!-- 响应方案区域 -->
                <div class="sub-title">响应方案</div>
                <div class="plan-desc-rel-product">
                  <div class="plan-desc">
                    <div class="plan-desc-header">
                      <img src="@/assets/images/plan-desc-icon.png" alt="" class="plan-desc-header-icon" />
                      <div class="plan-desc-header-text">方案描述</div>
                    </div>
                    <div class="plan-desc-content">{{ item.solutionDesc }}</div>
                  </div>
                  <!-- 关联数字产品 -->
                  <div class="rel-product">
                    <span class="rel-label">关联数字产品</span>
                    <div class="product-card">
                      <img src="@/assets/images/product-card-icon.png" alt="" class="product-icon" />
                      <div class="product">
                        <!-- 接口在“未关联产品”时会返回 null，必须可选链 + 兜底，否则渲染时抛 Cannot read properties of null -->
                        <div class="product-name">{{ item.associatedDigitalProduct?.productName || '无' }}</div>
                        <div class="product-desc">{{ item.associatedDigitalProduct?.productDesc || '无' }}</div>
                      </div>
                      <el-link
                        v-if="item.productId"
                        type="primary"
                        :underline="false"
                        class="product-detail-link"
                        @click="handleViewProduct(item.productId)"
                      >
                        查看详情
                      </el-link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
        <!-- 审核记录 -->
        <div class="audit-timeline-wrapper">
          <AuditTimeline :nodes="auditNodes" title="审核记录" />
        </div>
      </div>
    </div>

    <!-- 底部操作栏 -->
    <div v-if="isAuditMode" class="detail-page-footer audit-plan-footer">
      <div class="audit-plan-footer__actions">
        <el-button class="reject-btn" type="danger" plain @click="openAuditDialog('reject')">驳回</el-button>
        <el-button type="primary" @click="openAuditDialog('pass')">通过</el-button>
      </div>
    </div>

    <el-dialog v-model="auditDialogVisible" title="审核" width="560px" class="approve-dialog" append-to-body destroy-on-close>
      <div class="approve-dialog__body">
        <div class="approve-dialog__label">审核意见</div>
        <el-input v-model="auditRemark" type="textarea" :rows="5" placeholder="请输入审核意见" resize="none" />
      </div>
      <template #footer>
        <div class="approve-dialog__footer">
          <el-button type="primary" plain @click="handleCloseAuditDialog">取消</el-button>
          <el-button :type="pendingAuditResult === 'reject' ? 'danger' : 'primary'" :loading="submitLoading" @click="handleConfirmAudit">
            {{ pendingAuditResult === 'reject' ? '确认驳回' : '确认通过' }}
          </el-button>
        </div>
      </template>
    </el-dialog>

    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="ResponseAuditDetail">
import { computed, ref, onMounted, onActivated, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Document } from '@element-plus/icons-vue';
import { AuditTimeline, BackBar, Desensitize } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
import { listIndustryCategory } from '@/api/industryCategory';
import { buyerConfirmResponse, fetchDemandDetail } from '@/api/userCenter/demandManage';
import type { DemandDetail } from '@/api/userCenter/demandManage/types';
import { flowHisTaskList } from '@/api/connector/auth';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, transformIndustryCategoryTopLevel } from '@/components/IndustryCategorySidebar/utils';
import { getDictLabelByValue } from '@/utils/dict';
import FileViewer from '@/components/FileViewer/index.vue';

const router = useRouter();
const route = useRoute();
// 需求ID：keep-alive 复用时路由参数可能变化，用 computed 保证读取最新值
const demandId = computed(() => route.params.id as string);
const isAuditMode = computed(() => route.query.mode === 'audit');

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { demand_status, product_type, delivery_type, trade_demand_type, demand_priority, update_period, wf_task_status } = toRefs<any>(
  proxy?.useDict('demand_status', 'product_type', 'delivery_type', 'trade_demand_type', 'demand_priority', 'update_period', 'wf_task_status')
);

const dictDisplay = (dict: any, value: any) => {
  return getDictLabelByValue(dict?.value || [], value);
};

const detailData = ref<DemandDetail | null>(null);
// 审核记录节点（使用公共组件类型）。
const auditNodes = ref<ApprovalProgressNode[]>([]);
const loading = ref(false);
const submitLoading = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

const demandTypeDisplay = computed(() => dictDisplay(trade_demand_type, detailData.value?.demandType));
const productTypeDisplay = computed(() => dictDisplay(product_type, detailData.value?.productType));
const demandPriorityDisplay = computed(() => dictDisplay(demand_priority, detailData.value?.demandPriority));
const deliveryTypeDisplay = computed(() => dictDisplay(delivery_type, detailData.value?.demandPrivateWay));
const updatePeriodDisplay = computed(() => dictDisplay(update_period, detailData.value?.demandUpdatePeriod));
const industryLabelMap = computed(() => {
  const map: Record<string, string> = {};
  (industryOptions.value || []).forEach((item) => {
    map[String(item.value)] = item.label;
  });
  return map;
});
const industryDisplay = computed(() => {
  const detail = detailData.value;
  const industryValue = detail?.industryCatId != null ? String(detail.industryCatId) : '';
  return industryLabelMap.value[industryValue] || detail?.industryCatName || industryValue || '无';
});

const auditDialogVisible = ref(false);
const auditRemark = ref('');
const pendingAuditResult = ref<'pass' | 'reject'>('pass');

/** 预算区间展示 */
const budgetDisplay = computed(() => {
  const d = detailData.value;
  if (d?.demandBudgetMin != null && d?.demandBudgetMax != null) {
    return `¥${d.demandBudgetMin.toLocaleString()} - ¥${d.demandBudgetMax.toLocaleString()}`;
  }
  return '面议';
});

/** 数据时间范围展示 */
const dataTimeRangeDisplay = computed(() => {
  const d = detailData.value;
  if (d?.demandDataStart && d?.demandDataEnd) {
    return `${d.demandDataStart}—${d.demandDataEnd}`;
  }
  return '无';
});

// 统一读取路由参数。
const getQueryString = (value: unknown) => {
  if (Array.isArray(value)) {
    return value[0] ? String(value[0]) : '';
  }
  return value ? String(value) : '';
};

// 流程历史 → AuditTimeline 节点。
const mapFlowTaskToAuditNode = (item: Record<string, any>): ApprovalProgressNode => ({
  nodeCode: String(item.id),
  nodeName: item.nodeName,
  status: item.flowStatus,
  statusText: getDictLabelByValue(wf_task_status.value, item.flowStatus),
  finishTime: item.createTime,
  approverText: item.approveName,
  message: item.message
});

// 获取流程审核记录：businessId 为业务主键，responseId 为响应子表场景的额外参数。
const loadFlowHistory = async (businessId?: number | string, responseId?: number | string) => {
  if (!businessId) {
    auditNodes.value = [];
    return;
  }
  try {
    const res = await flowHisTaskList(businessId, responseId);
    auditNodes.value = (res.data.list as Record<string, any>[]).map(mapFlowTaskToAuditNode);
  } catch {
    auditNodes.value = [];
  }
};

/** 拉取详情 */
const loadDetail = async () => {
  const id = demandId.value;
  if (!id) return;
  loading.value = true;
  auditNodes.value = [];
  try {
    const res = await fetchDemandDetail(id);
    const responseId = getQueryString(route.query.responseId);
    const detail = res.data as DemandDetail;
    // 若 URL 携带 responseId，则只保留 responseList 中与之匹配的那一条承接数据，避免展示其他响应记录
    if (responseId && Array.isArray(detail?.responseList)) {
      detail.responseList = detail.responseList.filter((item) => String((item as any)?.responseId) === String(responseId));
    }
    detailData.value = detail;
    // 响应子表详情：审核记录以响应编号 demandResNo 查询，responseId 作为额外参数（列表传入）
    const demandResNo = getQueryString(route.query.demandResNo);
    if (demandResNo) {
      await loadFlowHistory(demandResNo, responseId);
    } else {
      // 主表详情：审核记录以需求编号 demandNo 查询
      await loadFlowHistory(getQueryString(route.query.demandNo));
    }
  } finally {
    loading.value = false;
  }
};

const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = transformIndustryCategoryTopLevel(extractIndustryCategoryRows(res));
  } catch {
    industryOptions.value = [];
  }
};

const openAuditDialog = (result: 'pass' | 'reject') => {
  pendingAuditResult.value = result;
  auditRemark.value = '';
  auditDialogVisible.value = true;
};

const handleCloseAuditDialog = () => {
  auditDialogVisible.value = false;
  auditRemark.value = '';
};

const handleConfirmAudit = async () => {
  const responseId = route.query.responseId;
  if (!responseId) {
    ElMessage.error('缺少响应单ID');
    return;
  }

  try {
    submitLoading.value = true;
    await buyerConfirmResponse({
      responseId: String(responseId),
      buyerResult: pendingAuditResult.value === 'pass' ? 'confirm' : 'reject',
      buyerOpinion: auditRemark.value.trim() || undefined
    });
    ElMessage.success(pendingAuditResult.value === 'pass' ? '确认通过成功' : '驳回成功');
    handleCloseAuditDialog();
    router.back();
  } finally {
    submitLoading.value = false;
  }
};

// 查看详情
const handleViewProduct = (productId: string | number | undefined) => {
  if (productId === undefined || productId === null || productId === '') {
    ElMessage.warning('暂无关联产品');
    return;
  }
  router.push(`/userDemandManage/relatedProductDetail/${productId}`);
};

// 预览补充材料，下载由 FileViewer 弹窗统一处理。
const openFilePreview = (file: NonNullable<DemandDetail['fileList']>[number]) => {
  const fileName = file.originalName || file.fileName || '';
  const ossId = file.ossId ?? file.fileId ?? '';

  if (!file.fileUrl && !ossId) {
    ElMessage.warning('附件地址不存在');
    return;
  }

  previewFileName.value = fileName;
  previewOssId.value = ossId;
  // 无直链时用文件名辅助 FileViewer 识别后缀，实际预览/下载仍优先走 ossId。
  previewFileUrl.value = file.fileUrl || (fileName ? `/${fileName}` : '');
  previewVisible.value = true;
};

// 页面初始化
onMounted(() => {
  loadIndustryOptions();
  loadDetail();
});

/**
 * keep-alive 会缓存本页：从列表再次进入同一路由（如“详情”→“确认方案”）时只会触发 onActivated，
 * 不会再次 onMounted，导致页面停留在上一次的数据。首次挂载时 onMounted + onActivated 都会触发，
 * 用标记跳过首次，避免重复请求。
 */
let isFirstActivated = true;
onActivated(() => {
  if (isFirstActivated) {
    isFirstActivated = false;
    return;
  }
  loadDetail();
});
</script>

<style lang="scss" scoped>
.head-wrap {
  .demand-overview-title {
    height: 24px;
    margin-top: 20px;
    font-size: 16px;
    color: #333333;
    line-height: 23px;
  }

  .demand-overview-content {
    margin-top: 6px;
    font-size: 14px;
    color: #404040;
  }
}
.tag-gap {
  margin-left: 8px;
}
// 文件链接统一样式
.file-link-wrap {
  display: flex;
  align-items: center;
  gap: 4px;
  .el-icon {
    color: #177fff;
    font-size: 16px;
  }
}
// 顶部标题行
.header-row {
  display: flex;
  align-items: center;

  .title-left {
    margin-right: 20px;
    font-size: 18px;
    color: #262626;
    line-height: 23px;
  }
}

.meta-line {
  font-size: 14px;
  color: #999999;

  .meta-gap {
    margin-left: 20px;
  }
}
// 子标题（需求背景/描述）
.sub-title {
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 8px;
  color: #1f2937;
}
.accept-wrap {
  position: relative;
  overflow: visible;
  box-sizing: border-box;
  padding: 24px 16px 32px;
  border-radius: 4px;
  background: #f6faff;

  .info-panel {
    background: transparent;
    padding-top: 16px;
  }

  .corner-badge {
    position: absolute;
    top: -13px;
    left: -8px;
    width: 60px;
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2;
    background: url('@/assets/images/corner-badge-bg.png') no-repeat;
    font-size: 16px;
    color: #ffffff;
  }

  .accept-status-tag {
    position: absolute;
    top: 14px;
    right: 14px;
    max-width: 160px;
    padding: 2px 10px;
    overflow: hidden;
    border-radius: 4px;
    background: rgba(23, 127, 255, 0.1);
    color: #177fff;
    font-size: 14px;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

// 承接列表外层容器
.accept-item-wrap {
  margin-top: 12px;
  margin-left: 16px;

  & + .accept-item-wrap {
    margin-top: 44px;
  }
}

// 审核记录时间轴
.audit-timeline-wrapper {
  margin-top: 18px;
  margin-bottom: 24px;
}

.empty-response {
  color: #909399;
  text-align: center;
}

// 底部审核操作栏
.audit-plan-footer {
  justify-content: center;
  align-items: center;

  .audit-plan-footer__actions {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 16px;

    :deep(.el-button:not(.is-link):not(.is-text) + .el-button:not(.is-link):not(.is-text)) {
      margin-left: 0;
    }

    :deep(.reject-btn) {
      --el-button-hover-bg-color: #fff2f0;
      --el-button-hover-border-color: #f56c6c;
      --el-button-hover-text-color: #f56c6c;
    }
  }
}

:deep(.approve-dialog) {
  --el-dialog-padding-primary: 0;

  .el-dialog__header {
    margin-right: 0;
    padding: 24px 32px 18px;
    text-align: center;
    border-bottom: 1px solid #f0f2f5;
  }

  .el-dialog__title {
    font-size: 20px;
    font-weight: 500;
    color: #262626;
    line-height: 1;
  }

  .el-dialog__body {
    padding: 24px 32px 16px;
  }

  .el-dialog__footer {
    padding: 0 32px 28px;
  }
}

.approve-dialog__body {
  .approve-dialog__label {
    margin-bottom: 14px;
    font-size: 14px;
    font-weight: 500;
    color: #262626;
    line-height: 22px;
  }

  :deep(.el-textarea__inner) {
    min-height: 116px !important;
    padding: 12px 14px;
  }
}

.approve-dialog__footer {
  display: flex;
  justify-content: center;
  align-items: center;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

.plan-desc-rel-product {
  display: flex;
  align-items: stretch;
  margin-bottom: 4px;
  .plan-desc {
    flex: 1;
    min-width: 0;
    box-sizing: border-box;
    padding: 0 20px 20px;
    min-height: 114px;
    margin-right: 20px;
    background: #fff;
    border-radius: 6px;
    border: none;
  }
  .plan-desc-header {
    margin: 20px 0 11px;
    display: flex;
    align-items: center;
  }
  .plan-desc-header-icon {
    width: 22px;
    height: 22px;
    vertical-align: middle; /* 图片垂直居中 */
  }
  .plan-desc-header-text {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 14px;
    color: #333333;
    line-height: 23px;
    text-align: left;
    font-style: normal;
    text-transform: none;
    vertical-align: middle; /* 文字垂直居中 */
  }
  .plan-desc-content {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 14px;
    color: #404040;
    text-align: left;
    font-style: normal;
    text-transform: none;
  }

  // 关联数字产品
  .rel-product {
    flex: 1;
    min-width: 0;
    box-sizing: border-box;
    min-height: 114px;

    background: #fff;
    border-radius: 6px;
    border: none;
    padding: 20px 20px 0;
    .rel-label {
      font-family:
        Alibaba PuHuiTi 3,
        Alibaba PuHuiTi 30;
      font-weight: normal;
      font-size: 14px;
      color: #333333;
      line-height: 23px;
      text-align: left;
      font-style: normal;
      text-transform: none;
    }
    .product-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .product-icon {
      flex-shrink: 0;
      width: 57px;
      height: 57px;
    }
    .product-detail-link {
      flex-shrink: 0;
      white-space: nowrap;
    }
    .product {
      flex: 1;
      min-width: 0;
    }
    .product-name {
      font-family:
        Alibaba PuHuiTi 3,
        Alibaba PuHuiTi 30;
      font-weight: normal;
      font-size: 14px;
      color: #404040;
      text-align: left;
      font-style: normal;
      text-transform: none;
    }
    .product-desc {
      margin-top: 2px;
      overflow: hidden;
      color: #909399;
      font-size: 14px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}
</style>
