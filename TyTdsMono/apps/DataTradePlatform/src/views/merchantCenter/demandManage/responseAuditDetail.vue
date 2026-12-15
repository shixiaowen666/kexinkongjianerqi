<!--
  标题：         responseAuditDetail.vue
  功能：         响应方案审核详情页面
  说明：         路径保持 /merDemandManage/responseAuditDetail，通过 query.id 调用同一个需求详情接口
  当前版本：     1.4
  创建信息：     Created by 黄斌斌 on 2026-06-24
  修改记录：
  修改人：        黄斌斌
    -  2026-06-24：初始版本
    -  2026-06-27：按设计稿重构页面布局与样式
  修改人：        anran
    -  2026-07-16：切换至 /trade/demand/flow/merchantDetail/{demandId}
    -  2026-09-10：新增审核记录时间轴，业务参数取列表页透传的 demandResNo，responseId 作为额外参数；onActivated 复用刷新
    -  2026-09-10：删除页面内方案审核区块
   修改人：       郭旭东
    - 2026-09-17：除顶部状态卡外整页白底容器 + #FAFAFA 标题条，字段去独立白卡片
  修改人：       沈鑫
    -  2026-10-29：关联数字产品为空时接口返回 null，渲染抛 Cannot read properties of null；改为可选链 + “无”兜底
    -  2026-10-29：需求方信息「手机号」改用 @trustspace/components 的 Desensitize 组件脱敏（默认脱敏、可切换明文）
    -  2026-11-13：删除 detail-card 内重复的「需求概览」区块（仍调用已删除的 getDemandStatusClass，渲染报 is not a function），状态展示统一由顶部 head-wrap 的 dict-tag 承担
-->
<template>
  <div class="detail-page-layout response-audit-page" v-loading="loading">
    <div class="detail-page-body">
      <!-- 返回顶部栏：公共 BackBar（统一样式，返回逻辑沿用 $router.back()） -->
      <BackBar @click="$router.back()" />

      <div class="detail-card">
        <!-- 顶部标题+状态卡片 -->
        <div class="section-title">基础信息</div>
        <div class="info-card basic-section head-wrap">
          <div class="header-row">
            <div class="title-left">{{ detailData.demandTitle || '-' }}</div>
            <dict-tag :options="demand_status" :value="String(detailData.demandStatus ?? '')" />
          </div>
          <div class="meta-line">
            <span>需求编号：{{ detailData.demandNo || '-' }}</span>
            <span class="meta-gap">需求方：{{ detailData.demandRequesterName || '-' }}</span>
            <span class="meta-gap">发布时间：{{ detailData.createTime || '-' }}</span>
          </div>
          <div class="demand-overview-title">需求概览</div>
          <div class="demand-overview-content">{{ detailData.demandOverview || '-' }}</div>
        </div>

        <!-- 详细信息 -->
        <div class="section-title">详细信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">需求类型：</span>
                <span class="info-value">{{ getOptionLabel(detailData.demandType, trade_demand_type || []) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品类型：</span>
                <span class="info-value">{{ getOptionLabel(detailData.productType, product_type || []) }}</span>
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
                  <el-tag type="danger" size="small">{{ getOptionLabel(detailData.demandPriority, demand_priority || []) }}</el-tag>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">需求预算：</span>
                <span class="info-value amount">{{ formatBudget(detailData.demandBudgetMin, detailData.demandBudgetMax) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">需求截止时间：</span>
                <span class="info-value">{{ detailData.demandDeadline || '长期有效' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">交付方式：</span>
                <span class="info-value">{{ getOptionLabel(detailData.demandPrivateWay, delivery_type || []) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">更新周期：</span>
                <span class="info-value">{{ getOptionLabel(detailData.demandUpdatePeriod, update_period || []) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">数据时间范围：</span>
                <span class="info-value">{{ formatDataRange(detailData.demandDataStart, detailData.demandDataEnd) }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">是否涉及个人信息：</span>
                <span class="info-value">{{ getPrivacyLabel(detailData.demandPersonPrivacy) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">需求限制信息：</span>
                <span class="info-value">{{ detailData.demandLimitInto || '-' }}</span>
              </div>
              <div class="info-item info-item--top">
                <span class="info-label">补充材料：</span>
                <span class="info-value file-link-list">
                  <template v-if="!detailData.fileList?.length">无</template>
                  <span v-for="file in detailData.fileList || []" :key="file.fileId || file.ossId || file.fileName" class="file-link-wrap">
                    <el-icon><Document /></el-icon>
                    <el-link type="primary" :underline="false" @click="openFilePreview(file)">
                      {{ file.originalName || file.fileName || '无' }}
                    </el-link>
                  </span>
                </span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">其他：</span>
                <span class="info-value">{{ detailData.demandOther || '—' }}</span>
              </div>
              <div class="info-item"></div>
            </div>
            <div class="info-row">
              <div class="info-item info-item-full">
                <span class="info-label">需求背景：</span>
                <span class="info-value">{{ detailData.demandBackground || '无' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item info-item-full">
                <span class="info-label">需求描述：</span>
                <span class="info-value">{{ detailData.demandDescribe || '无' }}</span>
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
                <span class="info-value">{{ detailData.demandRequesterName || '-' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系人：</span>
                <span class="info-value">{{ detailData.demandContactName || '-' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">手机号：</span>
                <span class="info-value">
                  <Desensitize :value="detailData.demandContactPhone" type="phone" scene="detail" empty-text="-" />
                </span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">邮箱：</span>
                <span class="info-value">{{ detailData.demandContactEmail || '-' }}</span>
              </div>
              <div class="info-item"></div>
              <div class="info-item"></div>
            </div>
          </div>
        </div>

        <template v-if="detailData.responseList?.length">
          <div class="section-title">承接信息</div>
          <div class="accept-item-wrap" v-for="(item, index) in detailData.responseList" :key="item.responseId || index">
            <div class="accept-wrap">
              <!-- 左上角蓝色角标 -->
              <div class="corner-badge">{{ String(index + 1) }}</div>
              <div v-if="item.responseStatusName" class="accept-status-tag">{{ item.responseStatusName }}</div>
              <div class="info-panel">
                <div class="info-row t18">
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
                    <span class="info-value">{{ item.acceptEvaluate || '-' }}</span>
                  </div>
                </div>
                <div class="sub-title">响应方案</div>
                <div class="plan-desc-rel-product">
                  <div class="plan-desc">
                    <div class="plan-desc-header">
                      <img src="@/assets/images/plan-desc-icon.png" alt="" class="plan-desc-header-icon" />
                      <div class="plan-desc-header-text">方案描述</div>
                    </div>
                    <div class="plan-desc-content">{{ item.solutionDesc }}</div>
                  </div>
                  <div class="rel-product">
                    <span class="rel-label">关联数字产品</span>
                    <div class="product-card">
                      <img src="@/assets/images/product-card-icon.png" alt="" class="product-icon" />
                      <div class="product">
                        <!-- 接口在“未关联产品”时会返回 null，必须可选链 + 兜底，否则渲染时抛 Cannot read properties of null -->
                        <div class="product-name">{{ item.associatedDigitalProduct?.productName || '无' }}</div>
                        <div class="product-desc">{{ item.associatedDigitalProduct?.productDesc || '无' }}</div>
                      </div>
                      <el-link v-if="item.productId" type="primary" :underline="false" @click="handleViewProduct(item.productId)"> 查看详情 </el-link>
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

    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="ResponseAuditDetail">
import { computed, getCurrentInstance, onMounted, onActivated, reactive, ref, toRefs, type ComponentInternalInstance } from 'vue';
import { Document } from '@element-plus/icons-vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { listIndustryCategory } from '@/api/industryCategory';
import { getPlatformAdminDemandDetail, type DemandDetailFileVO, type PlatformAdminDemandDetailResponse } from '@/api/dataTrade/demandManage';
import { flowHisTaskList } from '@/api/connector/auth';
import { AuditTimeline, BackBar, Desensitize } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
import { getDictLabelByValue } from '@/utils/dict';
import FileViewer from '@/components/FileViewer/index.vue';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, transformIndustryCategoryTopLevel } from '@/components/IndustryCategorySidebar/utils';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, demand_status, delivery_type, trade_demand_type, update_period, demand_priority, wf_task_status } = toRefs<any>(
  proxy?.useDict('product_type', 'demand_status', 'delivery_type', 'trade_demand_type', 'update_period', 'demand_priority', 'wf_task_status')
);

const loading = ref(false);
// 审核记录节点（使用公共组件类型）。
const auditNodes = ref<ApprovalProgressNode[]>([]);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');
const detailData = reactive<PlatformAdminDemandDetailResponse>({
  fileList: [],
  responseList: []
});

// 根据选项值返回展示文案。
const getOptionLabel = (value: string | number | undefined, options: Array<{ label: string; value: string | number }> = []) => {
  if (value === undefined || value === null || value === '') return '-';
  const matched = options.find((item) => String(item.value) === String(value));
  return matched?.label || String(value);
};

const industryLabelMap = computed(() => {
  const map: Record<string, string> = {};
  industryOptions.value.forEach((item) => {
    map[String(item.value)] = item.label;
  });
  return map;
});

const industryDisplay = computed(() => {
  const industryValue = detailData.industryCatId != null ? String(detailData.industryCatId) : '';
  return industryLabelMap.value[industryValue] || detailData.industryCatName || industryValue || '-';
});

// 是否涉及个人信息文案。
const getPrivacyLabel = (value?: number) => {
  if (value === undefined || value === null) return '-';
  return value === 1 ? '是' : '否';
};

// 预算显示。
const formatBudget = (min?: number, max?: number) => {
  if (min == null && max == null) return '-';
  if (min != null && max != null) return `¥${min} - ¥${max}`;
  if (min != null) return `¥${min}起`;
  return `不超过¥${max}`;
};

// 数据时间范围显示。
const formatDataRange = (start?: string, end?: string) => {
  if (!start && !end) return '-';
  return [start, end].filter(Boolean).join('—');
};

// 兼容详情接口返回结构。
const unwrapDetailResponse = (payload: PlatformAdminDemandDetailResponse | { data?: PlatformAdminDemandDetailResponse }) => {
  if (payload && typeof payload === 'object' && 'data' in payload && payload.data) {
    return payload.data;
  }
  return payload as PlatformAdminDemandDetailResponse;
};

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

// 获取流程审核记录：业务主键取列表页透传的响应编号 demandResNo，responseId 作为额外参数。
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

// 加载行业分类选项。
const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = transformIndustryCategoryTopLevel(extractIndustryCategoryRows(res));
  } catch {
    industryOptions.value = [];
  }
};

// 加载详情数据。
const loadDetail = async () => {
  const demandId = route.query.id as string;
  if (!demandId) {
    ElMessage.warning('缺少需求ID');
    return;
  }
  loading.value = true;
  auditNodes.value = [];
  try {
    const res = await getPlatformAdminDemandDetail(demandId);
    Object.assign(detailData, {
      fileList: [],
      responseList: [],
      ...unwrapDetailResponse(res as PlatformAdminDemandDetailResponse | { data?: PlatformAdminDemandDetailResponse })
    });
    // 响应子表详情：审核记录以响应编号 demandResNo 查询，responseId 作为额外参数（列表传入）。
    await loadFlowHistory(getQueryString(route.query.demandResNo), getQueryString(route.query.responseId));
  } finally {
    loading.value = false;
  }
};

// 预览补充材料，下载由 FileViewer 弹窗统一处理。
const openFilePreview = (file: DemandDetailFileVO) => {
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

// 查看关联产品详情。
const handleViewProduct = (productId: string | number | undefined) => {
  router.push(`/merDemandManage/relatedProductDetail/${productId}`);
};

onMounted(() => {
  loadIndustryOptions();
  loadDetail();
});

/**
 * keep-alive 会缓存本页：从列表再次进入详情时只会触发 onActivated，不会再次 onMounted，
 * 导致页面停留在上一次的数据。首次挂载时 onMounted + onActivated 都会触发，用标记跳过首次。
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
// 审核记录时间轴
.audit-timeline-wrapper {
  margin-top: 18px;
  margin-bottom: 24px;
}

.info-card {
  padding: 24px 16px 32px;
  background: #fff;
  box-sizing: border-box;
}

.basic-section {
  padding-top: 24px;
}

.head-wrap {
  background: #fff;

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

.file-link-wrap {
  display: flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;

  .el-icon {
    color: #177fff;
    font-size: 16px;
  }
}

.accept-wrap {
  position: relative;
  overflow: visible;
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

.accept-item-wrap {
  margin-top: 12px;
  margin-left: 16px;

  & + .accept-item-wrap {
    margin-top: 44px;
  }
}

.t18 {
  margin-top: 18px;
}

.empty-response {
  color: #909399;
  text-align: center;
}

.plan-desc-rel-product {
  display: flex;
  align-items: stretch;
  margin-bottom: 4px;

  .plan-desc {
    flex: 1;
    min-width: 0;
    padding: 0 20px 20px;
    min-height: 114px;
    margin-right: 20px;
    background: #fff;
    border: none;
    border-radius: 6px;
  }

  .plan-desc-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 20px 0 11px;
  }

  .plan-desc-header-icon {
    width: 22px;
    height: 22px;
  }

  .plan-desc-header-text {
    font-size: 14px;
    color: #333;
  }

  .plan-desc-content {
    font-size: 14px;
    color: #404040;
    line-height: 1.7;
    text-align: justify;
  }

  .rel-product {
    /* 与左侧方案描述均分剩余空间 */
    flex: 1;
    min-width: 0;
    box-sizing: border-box;
    min-height: 114px;
    padding: 20px 20px 0;
    background: #fff;
    border: none;
    border-radius: 6px;
  }

  .rel-label {
    display: block;
    font-size: 14px;
    line-height: 23px;
    color: #333;
  }

  .product-card {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .el-link {
      flex: 0 0 auto;
      margin-left: 12px;
      white-space: nowrap;
    }
  }

  .product-icon {
    flex-shrink: 0;
    width: 57px;
    height: 57px;
  }

  .product {
    flex: 1;
    min-width: 0;
  }

  .product-name {
    font-size: 14px;
    color: #404040;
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
</style>
