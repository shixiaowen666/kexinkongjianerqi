<!--
  标题：      certificateDetail.vue
  功能：      数据资源申请详情
  说明：      对接 GET /basic-support/api/data-resource/detail/{id}；字段对齐 DataResourceBaseVo
  当前版本：   1.2
  开发信息：   Created by 纪计伟 2026-06-09
  修改记录：
    修改人：        郭旭东
    修改时间：      2026-07-23
    修改内容：      联调详情接口；迁入 components
    修改人：        郭旭东
    修改时间：      2026-08-06
    修改内容：      审核记录改用 @trustspace/components AuditTimeline
    修改人：        郭旭东
    修改时间：      2026-08-11
    修改内容：      审核记录改为调用 /workflow/instance/flowHisTaskList/{businessId}
    修改人：        郭旭东
    修改时间：      2026-08-27
    修改内容：      移除资源标识码、登记来源字段
    修改人：        郭旭东
    修改时间：      2026-09-07
    修改内容：      基础信息对齐原型（移除登记类型/操作说明/其他，状态文案调整）；持有方拆分联系人
    修改人：        郭旭东
    修改时间：      2026-09-07
    修改内容：      信息项保留原布局标题；表格新增字段长度
    修改人：        郭旭东
    修改时间：      2026-09-10
    修改内容：      页面字体统一为 14px
    修改人：        郭旭东
    修改时间：      2026-09-13
    修改内容：      审核状态字典统一为 wf_business_status
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-16：行业分类/数据来源/是否涉及个人信息/状态空值统一为「无」 (修改人：郭旭东)
    -  2026-09-16：信息项表格字段名称/类型/长度空值统一展示「无」 (修改人：郭旭东)
    -  2026-09-21：详情分区标题收进白卡片并加浅灰底 (修改人：yaolei)
-->
<template>
  <div v-loading="pageLoading" class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 goBack） -->
      <BackBar @click="goBack" />

      <div class="detail-card">
        <!-- 顶部流程步骤时间线 -->
        <div class="section-title">申请流程进度</div>
        <div class="detail-section timeline-top-section">
          <ProgressSteps :steps="progressSteps" />
        </div>

        <!-- 基础信息 -->
        <div class="section-title">基础信息</div>
        <div class="detail-section basic-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">资源名称：</span>
              <span class="info-value">{{ detail.resourceName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源摘要：</span>
              <span class="info-value">{{ detail.resourceAbstract || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ detail.industryName || getIndustryDisplayValue(detail.industry) || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据来源：</span>
              <span class="info-value">{{ formatDataSourceLabel(data_resource_data_source, detail.dataSource) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ formatPersonalInformationLabel(detail.personalInformation) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源格式：</span>
              <span class="info-value">{{ detail.resourceFormat || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ detail.createTime || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <span class="info-value">{{ getApprovalStatusLabel(detail, wf_business_status) }}</span>
            </div>
          </div>
        </div>

        <!-- 持有方信息 -->
        <div class="section-title">持有方信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">资源持有方：</span>
                <span class="info-value">{{ detail.resourceOwner || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">持有方标识码：</span>
                <span class="info-value">{{ detail.identityId || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系人：</span>
                <span class="info-value">{{ detail.contacter || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系方式：</span>
                <span class="info-value">{{ detail.contactInformation || '无' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 信息项字段列表 -->
        <div class="section-title">信息项</div>
        <div class="detail-section">
          <div class="field-table-wrap">
            <el-table :data="pagedItemList" border stripe class="address-table">
              <el-table-column prop="name" label="字段名称">
                <template #default="{ row }">{{ row.name || '无' }}</template>
              </el-table-column>
              <el-table-column prop="type" label="字段类型">
                <template #default="{ row }">{{ row.type || '无' }}</template>
              </el-table-column>
              <el-table-column prop="length" label="字段长度">
                <template #default="{ row }">{{ row.length == null || row.length === '' ? '无' : row.length }}</template>
              </el-table-column>
            </el-table>
            <pagination v-show="itemTotal > 0" v-model:page="fieldPage" v-model:limit="fieldPageSize" :total="itemTotal" />
          </div>
        </div>

        <!-- 驳回信息 -->
        <template v-if="String(detail.status) === '3'">
          <div class="section-title">驳回信息</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item" style="grid-column: span 3">
                  <span class="info-label">驳回原因：</span>
                  <span class="info-value">{{ detail.approveRemark || detail.operationDesc || '无' }}</span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 审核记录 -->
        <AuditTimeline :nodes="auditNodes" title="审核记录" empty-text="暂无审核记录" />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="ApplicationDetail">
import { BackBar } from '@trustspace/components';
import { computed, reactive, ref, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getResourceApproval } from '@/api/dataResource/approval';
import { flowHisTaskList } from '@/api/workflow/instance';
import {
  DICT_TYPE_APPROVE_STATUS,
  DICT_TYPE_DATA_SOURCE,
  formatDataSourceLabel,
  formatPersonalInformationLabel,
  getApprovalStatusLabel,
  parseResourceItemList,
  type ResourceApprovalVO,
  type ResourceItemVO
} from '@/api/dataResource/approval/types';
import ProgressSteps from '@/components/ProgressSteps/index.vue';
import type { ProgressStepItem } from '@/components/ProgressSteps/types';
import { useIndustryCategoryDisplay } from '@/utils/useIndustryCategoryQueryField';
import { selectDictLabel } from '@/utils/ruoyi';
import { AuditTimeline } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';

// ========== 路由 / 字典 ==========
const route = useRoute();
const router = useRouter();
const emit = defineEmits<{ (e: 'back'): void }>();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_data_source, wf_business_status, wf_task_status } = toRefs<any>(
  proxy?.useDict(DICT_TYPE_DATA_SOURCE, DICT_TYPE_APPROVE_STATUS, 'wf_task_status')
);
const { getDisplayValue: getIndustryDisplayValue } = useIndustryCategoryDisplay();

// ========== 详情与信息项分页 ==========
const pageLoading = ref(false);
const detail = reactive<ResourceApprovalVO>({});
const itemList = ref<ResourceItemVO[]>([]);
const fieldPage = ref(1);
const fieldPageSize = ref(10);

/** 列表入口：详情 → view，审核 → approve（顶部标题固定「返回」） */
const itemTotal = computed(() => itemList.value.length);
const pagedItemList = computed(() => {
  const start = (fieldPage.value - 1) * fieldPageSize.value;
  return itemList.value.slice(start, start + fieldPageSize.value);
});

// ========== 流程进度 ==========
const progressSteps = computed<ProgressStepItem[]>(() => {
  const nodes = detail.progress?.nodes ?? [];
  return nodes.map((node) => ({
    label: node.nodeName || '无',
    time: node.finishTime || '',
    status: node.status,
    key: node.nodeCode
  }));
});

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

// ========== 返回 ==========
const goBack = () => {
  router.back();
  emit('back');
};

// ========== 加载详情 ==========
const applyDetail = (data: ResourceApprovalVO) => {
  Object.keys(detail).forEach((key) => delete (detail as Record<string, any>)[key]);
  Object.assign(detail, {
    ...data,
    recordId: data.recordId != null ? String(data.recordId) : undefined,
    resourceId: data.resourceId != null ? String(data.resourceId) : undefined
  });
  itemList.value = parseResourceItemList(data.itemListStr);
  fieldPage.value = 1;
};

const loadDetail = async (id?: string | number) => {
  const recordId = String(id ?? route.params.id ?? '');
  if (!recordId) return;

  pageLoading.value = true;
  try {
    const res = await getResourceApproval(recordId);
    applyDetail(res.data || {});
    await loadFlowHistory(detail.recordId || recordId);
  } catch (err) {
    console.error('申请详情加载失败：', err);
    auditNodes.value = [];
  } finally {
    pageLoading.value = false;
  }
};

// ========== 生命周期 ==========
onMounted(() => {
  loadDetail();
});

// ========== 对外暴露 ==========
defineExpose({ loadDetail });
</script>

<style lang="scss" scoped>
.file-link-wrap {
  display: flex;
  align-items: center;
  gap: 4px;
  .el-icon {
    color: #409eff;
    font-size: 16px;
  }
}
// 顶部横向流程时间线
.timeline-top-section {
  padding: 24px 10px;
}
</style>
