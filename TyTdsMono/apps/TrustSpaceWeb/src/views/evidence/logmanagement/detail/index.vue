<!--
  标题：      index.vue
  功能：      日志存证详情
  说明：      展示关联对象详情及指定业务操作日志的存证信息
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-19
  修改内容：      补充详情页状态、数据加载及返回逻辑维护注释
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      存证信息改为读取接口数据，无数据时展示「无」
  修改人：        yaolei
  修改时间：      2026-09-21
  修改内容：      详情分区标题收进白卡片并加浅灰底
  修改人：        anran
  修改时间：      2026-09-23
  修改内容：      存证哈希值改为换行完整展示，不再被省略号截断
  修改人：        anran
  修改时间：      2026-09-23
  修改内容：      区块高度取值字段由 blockHeight 修正为接口实际返回的 blockNumber
  修改人：        沈鑫
  -  2026-11-23：数据产品详情嵌入时传入 fromLogEvidence，隐藏登记记录/上架记录；审批记录卡片（AuditTimeline）渲染在「存证信息」下方，节点来自 ProductDetail 的 approval-progress 事件；数据资源详情嵌入时同样传入 fromLogEvidence 隐藏登记记录卡片
  -  2026-11-24：对象类型为数据资源时，在「存证信息」下方展示审批流程卡片（AuditTimeline），节点取自流程历史接口 flowHisTaskList
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="goBack" />

      <div class="detail-card">
        <ResourceDetail v-if="isDataResource" :resource-id="businessId" embedded from-log-evidence />
        <ProductDetail
          v-else-if="isDataProduct"
          :product-id="businessId"
          embedded
          from-log-evidence
          @approval-progress="handleApprovalProgress"
        />
        <ConnectorAuthDetail v-else-if="isConnector" :apply-id="businessId" embedded />
        <UserAuthDetail v-else-if="isUser" :apply-id="businessId" embedded />

        <div class="section-title">存证信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">区块高度：</span>
                <span class="info-value">{{ formatEmptyText(detail.blockNumber) }}</span>
              </div>
              <div class="info-item info-item-hash">
                <span class="info-label">存证哈希值：</span>
                <span class="info-value info-value-hash" :title="formatEmptyText(detail.chainHash)">{{ formatEmptyText(detail.chainHash) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">存证时间：</span>
                <span class="info-value">{{ formatEmptyText(detail.chainTime) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 审批记录：数据产品详情组件加载后 emit 审批节点，在此渲染（存证信息下方） -->
      <AuditTimeline v-if="isDataProduct" :nodes="productApprovalNodes" title="审批记录" empty-text="暂无审批记录" :force-first-initiate="false" />

      <!-- 审批记录：对象类型为数据资源时，按业务主键拉取流程历史节点，在此渲染（存证信息下方） -->
      <AuditTimeline v-if="isDataResource" :nodes="resourceApprovalNodes" title="审批记录" empty-text="暂无审批记录" :force-first-initiate="false" />
    </div>
  </div>
</template>

<script lang="ts" setup name="EvidenceLogManagementDetail">
import { AuditTimeline, BackBar } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
import { computed, getCurrentInstance, onMounted, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { selectDictLabel } from '@/utils/ruoyi';
import ResourceDetail from '@/views/directory/DataResource/ResourceDetail.vue';
import ProductDetail from '@/views/directory/product/components/ProductDetail.vue';
import ConnectorAuthDetail from '@/views/connector/auth/components/connectorAuthDetail.vue';
import UserAuthDetail from '@/views/identity/UserAuthDetail/index.vue';
import { getEvDepositBizLogDetail } from '@/api/evidence/logmanagement';
import { flowHisTaskList } from '@/api/workflow/instance';
import type { EvDepositBizLogVo } from '@/api/evidence/logmanagement';

/** 当前路由，用于读取日志主键和关联对象参数。 */
const route = useRoute();
/** 路由实例，用于返回日志管理入口页。 */
const router = useRouter();
/** 日志详情接口加载状态。 */
const loading = ref(false);
/** 当前业务操作日志详情数据。 */
const detail = ref<EvDepositBizLogVo>({});
/** 优先使用路由传参的关联业务主键，缺失时回退到详情接口数据。 */
const businessId = computed(() => String(route.query.businessId ?? detail.value.businessId ?? ''));
/** 优先使用路由传参的关联对象类型，缺失时回退到详情接口数据。 */
const evObjectType = computed(() => String(route.query.evObjectType ?? detail.value.evObjectType ?? ''));
/** 是否展示数据资源详情组件。 */
const isDataResource = computed(() => evObjectType.value === '1');
/** 是否展示数据产品详情组件。 */
const isDataProduct = computed(() => evObjectType.value === '2');
/** 数据产品审批记录节点，由 ProductDetail 详情加载完成后 emit 上报。 */
const productApprovalNodes = ref<ApprovalProgressNode[]>([]);
/** 接收 ProductDetail 抛出的审批进度节点。 */
const handleApprovalProgress = (nodes: ApprovalProgressNode[]) => {
  productApprovalNodes.value = nodes || [];
};
/** 流程任务状态字典，用于将 flowStatus 转为状态文案。 */
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_task_status } = toRefs<any>(proxy?.useDict('wf_task_status'));
/** 数据资源审批流程节点，取自流程历史接口 flowHisTaskList。 */
const resourceApprovalNodes = ref<ApprovalProgressNode[]>([]);

/**
 * 将流程历史任务记录映射为 AuditTimeline 所需节点结构：
 * { nodeCode, nodeName, status, statusText, finishTime, approverText, message }
 */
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

/** 对象类型为数据资源时，按业务主键拉取审批流程历史节点；失败时展示空列表。 */
const loadResourceApprovalFlow = async () => {
  if (!isDataResource.value || !businessId.value) {
    resourceApprovalNodes.value = [];
    return;
  }
  try {
    const res = await flowHisTaskList(businessId.value);
    const list = (res.data?.list || []) as Record<string, any>[];
    resourceApprovalNodes.value = list.map(mapFlowTaskToAuditNode);
  } catch (error) {
    console.error('数据资源审批流程加载失败：', error);
    resourceApprovalNodes.value = [];
  }
};
/** 是否展示连接器授权详情组件。 */
const isConnector = computed(() => evObjectType.value === '3');
/** 是否展示用户授权详情组件。 */
const isUser = computed(() => evObjectType.value === '4');
/** 空值统一展示为「无」；0 属于有效数值，不能当作空值处理。 */
const formatEmptyText = (value?: string | number | null) => {
  if (value === null || value === undefined || value === '') {
    return '无';
  }
  return String(value);
};

/** 根据路由中的存证日志主键加载详情数据。 */
const loadDetail = async () => {
  const evLogId = route.query.evLogId;
  if (typeof evLogId !== 'string' || !evLogId) return;
  loading.value = true;
  try {
    const res = await getEvDepositBizLogDetail({ evLogId });
    detail.value = res.data ?? {};
  } finally {
    loading.value = false;
  }
};

/** 优先返回浏览历史；无历史记录时回到日志管理入口页。 */
const goBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }
  router.push('/evidence/logmanagement');
};

/** 页面挂载后读取路由参数并加载日志详情；数据资源时同步加载审批流程。 */
onMounted(() => {
  loadDetail();
  loadResourceApprovalFlow();
});
</script>

<style lang="scss" scoped>
/* 哈希值较长，换行完整展示 */
.info-item-hash {
  align-items: flex-start;
}

.info-value-hash {
  align-items: flex-start;
  overflow: visible;
  line-height: 22px;
  word-break: break-all;
  white-space: normal;
}
</style>
