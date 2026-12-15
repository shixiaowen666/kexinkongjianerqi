<!--
  标题: DataResourceAuditPage.vue
  功能: 数据资源登记审核操作页面
  说明: 返回头部、基础信息/持有方/字段表格/审核记录、底部驳回/通过按钮、审核意见弹窗，完整保留审核业务交互
  当前版本: 1.3
  开发信息: Created by 李春雷 2026-07-30
  修改记录:
    - 2026-08-27：详情基础信息移除登记来源、关联数据产品、资源描述字段
    - 2026-08-27：基础信息改与数据产品登记审核一致的三列网格排布
  修改人：郭旭东 2026-09-09
    - 2026-09-09：审核记录改为调用 /workflow/instance/flowHisTaskList/{businessId}，与数据产品登记审核一致
  修改人：郭旭东 2026-09-13
    - 2026-09-13：审核状态字典统一为 wf_business_status，移除本地 approveStatusMap
    -  2026-09-15：空值展示由“-”改为“无”
  修改人：沈鑫 2026-11-09
    -  2026-11-09：分页器固定底部改造：detail-page-body 改纵向 flex，信息项表格 flex:1 内部滚动（height=100%），分页常驻表格底部，审核记录区内部滚动防裁切
  修改人：沈鑫 2026-11-24
    -  2026-11-24：状态改用字典 wf_business_status 渲染（dict-tag），移除 approveStatusText 文案函数
-->

<template>
  <div v-loading="pageLoading" class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 返回头部：公共 BackBar（统一样式，点击逻辑沿用 handleBack） -->
      <BackBar @click="handleBack" />
      <div class="detail-card">
        <!-- 1. 基础信息区块（三列网格，与数据产品登记审核一致） -->
        <div class="section-title">基础信息</div>
        <div class="detail-section basic-section">
          <div class="info-panel info-panel--grid">
            <div class="info-item">
              <span class="info-label">资源名称：</span>
              <span class="info-value">{{ detailData?.resourceName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ detailData?.industryName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据来源：</span>
              <span class="info-value">{{ dataSourceMap[detailData?.dataSource] || detailData?.dataSource || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ hasPersonalInfoText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源格式：</span>
              <span class="info-value">{{ detailData?.resourceFormat || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ detailData?.createTime || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <span class="info-value">
                <dict-tag :options="wf_business_status" :value="detailData?.approveStatus ?? detailData?.status" />
              </span>
            </div>
            <div class="info-item info-item-full">
              <span class="info-label">资源摘要：</span>
              <span class="info-value">{{ detailData?.resourceAbstract || '无' }}</span>
            </div>
          </div>
        </div>

        <!-- 2. 持有方信息区块 -->
        <div class="section-title">持有方信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">资源持有方：</span>
                <span class="info-value">{{ detailData?.resourceOwner || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">持有方标识码：</span>
                <span class="info-value">{{ detailData?.identityId || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系人：</span>
                <span class="info-value">{{ detailData?.contacter || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">联系方式：</span>
                <span class="info-value">{{ detailData?.contactInformation || '无' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. 信息项字段表格 -->
        <div class="section-title">
          <span>信息项</span>
          <span class="sub-desc">数据格式：{{ fieldTable.formatType || '无' }}</span>
        </div>
        <div class="detail-section field-table-card">
          <el-table :data="displayFieldList" border stripe class="standard-table" height="100%">
            <el-table-column label="字段名称" prop="name" min-width="180">
              <template #default="{ row }">{{ row.name || '无' }}</template>
            </el-table-column>
            <el-table-column label="字段类型" prop="type" min-width="180">
              <template #default="{ row }">{{ row.type || '无' }}</template>
            </el-table-column>
          </el-table>
          <div class="pagination-row">
            <pagination v-model:page="fieldTable.pageNum" v-model:limit="fieldTable.pageSize" :total="fieldTable.total" @pagination="changePage" />
          </div>
        </div>

        <!-- 4. 驳回信息（仅详情页已驳回时展示） -->
        <template v-if="isViewMode && isRejected">
          <div class="section-title">驳回信息</div>
          <div class="detail-section">
            <div class="info-panel info-panel--grid">
              <div class="info-item">
                <span class="info-label">驳回时间：</span>
                <span class="info-value">{{ rejectInfo.time || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">驳回原因：</span>
                <span class="info-value">{{ rejectInfo.reason || '无' }}</span>
              </div>
            </div>
          </div>
        </template>

        <!-- 5. 审核记录 -->
        <div class="section-title">审核记录</div>
        <div v-if="auditRecordsLoading" class="detail-section record-section">
          <Loading visible text="审批记录加载中..." />
        </div>
        <div v-else class="detail-section audit-timeline-wrapper">
          <AuditTimeline :nodes="auditNodes" title="" empty-text="暂无审核记录" />
        </div>
      </div>
    </div>
    <div v-if="!isViewMode" class="detail-page-footer">
      <el-button plain type="primary" @click="openRejectDialog">驳回</el-button>
      <el-button type="primary" @click="openPassDialog">通过</el-button>
    </div>
    <!-- 审核意见弹窗 -->
    <el-dialog
      v-model="auditDialogVisible"
      :title="currentAuditType === 'reject' ? '审核驳回' : '审核通过'"
      width="560px"
      class="audit-dialog"
      append-to-body
      destroy-on-close
    >
      <el-form ref="auditFormRef" :model="auditForm" :rules="auditRules" label-width="68px" label-position="top">
        <el-form-item label="审核意见" prop="opinion">
          <el-input v-model="auditForm.opinion" type="textarea" :rows="5" placeholder="请输入审核意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer-center">
          <el-button plain type="primary" :disabled="submitting" @click="auditDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="submitAudit">确认</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup name="DataResourceAuditPage">
import { reactive, ref, computed, onMounted, onActivated, watch, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { getDataResourceDetail, approveDataResource, rejectDataResource } from '@/api/dataTrade/dataResourcesReview';
import type { DataResourceBaseVo } from '@/api/dataTrade/dataResourcesReview';
import { flowHisTaskList } from '@/api/connector/auth';
import { selectDictLabel } from '@/utils/ruoyi';
import Loading from '@/components/Loading/index.vue';
import { AuditTimeline, BackBar } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
const route = useRoute();
const router = useRouter();
const emit = defineEmits(['back', 'audit-pass', 'audit-reject']);

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_data_source, wf_business_status, wf_task_status } = toRefs<any>(
  proxy?.useDict('data_resource_data_source', 'wf_business_status', 'wf_task_status')
);

/** 数据来源编码 → 中文映射 */
const dataSourceMap = computed(() => {
  const map: Record<string, string> = {};
  (data_resource_data_source.value || []).forEach((item: any) => {
    map[item.value] = item.label;
  });
  return map;
});

/** 是否为仅查看模式（详情页点击进入，隐藏审核按钮） */
const isViewMode = computed(() => route.query.mode === 'view');

const currentResourceId = ref<string>(route.params.id as string);
const currentRecordId = ref<string>(route.query.recordId as string);
const auditDialogVisible = ref<boolean>(false);
const auditFormRef = ref<FormInstance>();
const auditForm = reactive({ opinion: '' });
const currentAuditType = ref<'pass' | 'reject'>('pass');
const pageLoading = ref(false);
const submitting = ref(false);
const detailRequestId = ref(0);

const auditRules = computed<FormRules>(() => ({
  opinion: currentAuditType.value === 'reject' ? [{ required: true, message: '请输入审核意见', trigger: 'blur' }] : []
}));

// ==================== 详情数据（直接使用接口返回的 DataResourceBaseVo） ====================
const detailData = ref<DataResourceBaseVo | null>(null);

/** 是否涉及个人信息 展示文案 */
const hasPersonalInfoText = computed(() => (detailData.value?.personalInformation === 1 ? '是' : '否'));

// 审核记录（时间轴节点，与数据产品登记审核一致：flowHisTaskList）
const auditNodes = ref<ApprovalProgressNode[]>([]);
const auditRecordsLoading = ref(true);

/**
 * 审核记录传参对齐 AuditTimeline：
 * nodes: { nodeCode, status, statusText, finishTime, approverText, message? }
 */
const mapFlowTaskToAuditNode = (item: Record<string, any>, index: number): ApprovalProgressNode => ({
  nodeCode: String(item.id ?? item.taskId ?? index),
  nodeName: item.nodeName || '',
  status: item.flowStatus,
  statusText: selectDictLabel(wf_task_status.value || [], item.flowStatus) || undefined,
  finishTime: item.createTime,
  approverText: item.approveName || item.nodeName || '',
  message: item.message
});

/** 拉取流程审核记录（businessId = 审批记录 recordId） */
const loadFlowHistory = async (businessId?: string | number, requestId?: number) => {
  if (!businessId) {
    auditNodes.value = [];
    auditRecordsLoading.value = false;
    return;
  }
  auditRecordsLoading.value = true;
  try {
    const res = await flowHisTaskList(businessId);
    if (requestId !== undefined && requestId !== detailRequestId.value) return;
    const list = (res.data?.list || []) as Record<string, any>[];
    auditNodes.value = list.map(mapFlowTaskToAuditNode);
  } catch {
    if (requestId === undefined || requestId === detailRequestId.value) {
      auditNodes.value = [];
    }
  } finally {
    if (requestId === undefined || requestId === detailRequestId.value) {
      auditRecordsLoading.value = false;
    }
  }
};

/** 已驳回时展示的驳回节点信息：取流程中最后一个驳回节点 */
const rejectInfo = computed(() => {
  const nodes = auditNodes.value;
  const rejectedNode = [...nodes].reverse().find((node) => node.status === 'back' || node.status === 'reject') || nodes[nodes.length - 1];
  return {
    time: rejectedNode?.finishTime || '',
    reason: rejectedNode?.message || ''
  };
});

const isRejected = computed(
  () =>
    detailData.value?.approveStatus === '2' ||
    detailData.value?.status === '3' ||
    auditNodes.value.some((node) => node.status === 'back' || node.status === 'reject')
);
// 字段列表（虚拟分页）
const allFieldList = ref<{ fieldName: string; fieldType: string }[]>([]);

// 字段列表（虚拟分页）
const fieldTable = reactive({
  formatType: '',
  pageNum: 1,
  pageSize: 10,
  total: computed(() => allFieldList.value.length)
});

const isFirstActivation = ref(true);

onMounted(() => {
  loadDetail();
});

// 详情页可能被 keep-alive 复用，重新激活时必须重新拉取状态和审批记录
onActivated(() => {
  if (isFirstActivation.value) {
    isFirstActivation.value = false;
    return;
  }
  loadDetail();
});

/** 当前页展示的字段数据 */
const displayFieldList = computed(() => {
  const start = (fieldTable.pageNum - 1) * fieldTable.pageSize;
  const end = start + fieldTable.pageSize;
  return allFieldList.value.slice(start, end);
});

// ==================== 加载详情 ====================
const loadDetail = async () => {
  const requestId = ++detailRequestId.value;
  const id = route.params.id as string;
  if (!id) return;
  currentResourceId.value = id;
  currentRecordId.value = (route.query.recordId as string) || '';

  pageLoading.value = true;
  try {
    const res: any = await getDataResourceDetail(id, { recordId: currentRecordId.value });
    if (requestId !== detailRequestId.value) return;
    const data: DataResourceBaseVo = res?.data || res;

    detailData.value = data;

    fieldTable.formatType = data.resourceFormat || '';
    if (data.itemListStr) {
      try {
        allFieldList.value = JSON.parse(data.itemListStr);
      } catch {
        allFieldList.value = [];
      }
    } else {
      allFieldList.value = [];
    }
    fieldTable.pageNum = 1;

    // 审核记录：与数据产品登记审核一致，按 recordId 调 flowHisTaskList
    const businessId = data.recordId || currentRecordId.value;
    await loadFlowHistory(businessId, requestId);
  } catch {
    if (requestId === detailRequestId.value) {
      auditNodes.value = [];
    }
  } finally {
    if (requestId === detailRequestId.value) {
      pageLoading.value = false;
    }
  }
};

watch(
  () => [route.params.id, route.query.recordId, route.query.mode],
  () => {
    loadDetail();
  }
);

// ==================== 返回 ====================
const handleBack = () => {
  router.back();
  emit('back');
};

// ==================== 分页切换 ====================
const changePage = () => {
  // 虚拟分页：v-model 已自动更新 pageNum/pageSize，无需额外请求
};

// 审核通过
const openPassDialog = () => {
  currentAuditType.value = 'pass';
  auditForm.opinion = '';
  auditDialogVisible.value = true;
  auditFormRef.value?.clearValidate();
};

// 审核驳回
const openRejectDialog = () => {
  currentAuditType.value = 'reject';
  auditForm.opinion = '';
  auditDialogVisible.value = true;
  auditFormRef.value?.clearValidate();
};

// 提交审核操作
const submitAudit = async () => {
  const valid = await auditFormRef.value?.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    let res: any;
    if (currentAuditType.value === 'pass') {
      // 审核通过 → POST /data-resource/approve
      res = await approveDataResource({
        resourceId: currentResourceId.value,
        recordId: currentRecordId.value,
        message: auditForm.opinion
      });
    } else {
      // 审核驳回 → POST /data-resource/reject
      res = await rejectDataResource({
        resourceId: currentResourceId.value,
        recordId: currentRecordId.value,
        message: auditForm.opinion
      });
    }
    // 仅在接口返回 code=200 时才提示成功，其余情况由拦截器统一处理错误
    if (res?.code === 200) {
      ElMessage.success(currentAuditType.value === 'pass' ? '审核通过提交成功' : '驳回操作提交成功');
      auditDialogVisible.value = false;
      router.push({
        path: '/dataTradeAudit/dataResourcesReview',
        query: { refresh: Date.now().toString() }
      });
    }
  } catch {
    // 错误由拦截器统一处理
  } finally {
    submitting.value = false;
  }
};
</script>

<style lang="scss" scoped>
.detail-section {
  flex-shrink: 0;
}

// 信息项表格卡：撑满剩余高度，表格内部滚动、分页常驻底部
.field-table-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  .standard-table {
    flex: 1;
    min-height: 0;
  }

  .pagination-row {
    flex-shrink: 0;
  }
}

.last-section {
  margin-bottom: 24px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 16px;
}
.sub-desc {
  font-size: 14px;
  color: #666666;
  font-weight: normal;
}

// 标准表格统一样式
.standard-table {
  width: 100%;
  :deep(.el-table__header th) {
    height: 44px;
    background: #f0f0f0;
    color: #303133;
    font-weight: 600;
  }
  :deep(.el-table__body td) {
    height: 58px;
    color: #303133;
  }
}

// 分页靠右
.pagination-row {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}

// 审核记录时间轴（公共组件 AuditTimeline 自带标题与卡片样式）；body 已不整体滚动，这里限制最大高度内部滚动，避免记录过长被裁切
.audit-timeline-wrapper {
  margin-top: 15px;
  margin-bottom: 24px;
  max-height: 260px;
  overflow-y: auto;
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
  font-size: 14px;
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
