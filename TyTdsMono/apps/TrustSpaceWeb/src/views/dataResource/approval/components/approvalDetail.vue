<!--
  标题：      approvalDetail.vue
  功能：      数据资源审核页
  说明：      对接详情 / 审核通过 / 审核驳回接口；字段对齐 DataResourceBaseVo
  当前版本：   1.2
  开发信息：   Created by 纪计伟 2026-06-09
  修改记录：
    修改人：        郭旭东
    修改时间：      2026-07-23
    修改内容：      联调数据资源审核详情与审核接口；迁入 components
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
    修改内容：      基础信息对齐原型（移除登记类型/操作说明/其他）；持有方拆分联系人
    修改人：        郭旭东
    修改时间：      2026-09-07
    修改内容：      信息项保留原布局标题；表格新增字段长度
    修改人：        郭旭东
    修改时间：      2026-09-10
    修改内容：      页面字体统一为 14px
    修改人：        郭旭东
    修改时间：      2026-09-13
    修改内容：      审核状态字典统一为 wf_business_status
    修改人：        郭旭东
    修改时间：      2026-09-14
    修改内容：      审核通过公示弹框增加审核意见填写
    修改人：        郭旭东
    修改时间：      2026-09-14
    修改内容：      审核意见标签与文本框顶部对齐
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-16：行业分类/数据来源/是否涉及个人信息/状态空值统一为「无」 (修改人：郭旭东)
    -  2026-09-16：信息项表格字段名称/类型/长度空值统一展示「无」 (修改人：郭旭东)
    -  2026-09-21：详情分区标题收进白卡片并加浅灰底 (修改人：yaolei)
-->
<template>
  <div class="detail-page-layout" v-loading="pageLoading">
    <div class="detail-page-body">
      <!-- 返回栏：公共 BackBar（统一样式，点击逻辑沿用 goBack） -->
      <BackBar @click="goBack" />

      <div class="detail-card">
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

        <!-- 信息项 -->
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
            <pagination v-show="itemTotal > 0" v-model:page="currentPage" v-model:limit="pageSize" :total="itemTotal" />
          </div>
        </div>

        <!-- 审核记录 -->
        <AuditTimeline :nodes="auditNodes" title="审核记录" empty-text="暂无审核记录" />
      </div>
    </div>

    <!-- 底部操作栏 -->
    <div class="detail-page-footer">
      <el-button type="primary" plain :loading="approveLoading" @click="openRejectDialog">驳回</el-button>
      <el-button type="primary" :loading="approveLoading" @click="handlePass">通过</el-button>
    </div>

    <!-- 审核弹窗：首次登记（公示配置） -->
    <el-dialog v-model="firstApproveDialogVisible" title="审核通过" width="680px" append-to-body destroy-on-close>
      <el-form
        ref="firstApproveFormRef"
        :model="firstApproveForm"
        :rules="firstApproveRules"
        label-width="110px"
        class="no-form-label-tooltip"
        :validate-on-rule-change="false"
      >
        <el-form-item label="是否需要公示">
          <el-switch v-model="firstApproveForm.needPublic" @change="handleNeedPublicChange" />
        </el-form-item>
        <el-form-item v-if="firstApproveForm.needPublic" label="公示天数" prop="publicDays" required class="publicDays">
          <el-input-number
            v-model="firstApproveForm.publicDays"
            :max="365"
            :precision="0"
            :value-on-clear="null"
            controls-position="right"
            placeholder="请输入公示天数"
            @change="validatePublicDays"
            @blur="validatePublicDays"
          />
        </el-form-item>
        <el-form-item label="审核意见" prop="message" class="approve-opinion-item">
          <el-input v-model="firstApproveForm.message" type="textarea" :rows="4" maxlength="200" show-word-limit placeholder="请输入审核意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer-center">
          <el-button plain @click="firstApproveDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitFirstApprove" :loading="approveLoading">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 审核弹窗：非首次登记 -->
    <el-dialog v-model="otherApproveDialogVisible" title="审核通过" width="400px" append-to-body destroy-on-close>
      <p class="confirm-text">您确定要通过该登记申请吗？</p>
      <template #footer>
        <div class="dialog-footer-center">
          <el-button plain @click="otherApproveDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitOtherApprove" :loading="approveLoading">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 驳回弹窗 -->
    <el-dialog v-model="rejectDialogVisible" title="驳回" width="680px" append-to-body destroy-on-close>
      <el-form :model="rejectForm" label-position="top">
        <el-form-item label="驳回原因" required>
          <el-input v-model="rejectForm.reason" type="textarea" :rows="4" placeholder="请输入驳回原因" maxlength="200" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer-center">
          <el-button type="primary" plain @click="rejectDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="approveLoading" @click="handleReject">确认</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup name="ApprovalDetail">
import { BackBar } from '@trustspace/components';
import { ref, reactive, computed, onMounted, getCurrentInstance, toRefs, nextTick } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { approveResourceApproval, getResourceApproval, rejectResourceApproval } from '@/api/dataResource/approval';
import { flowHisTaskList } from '@/api/workflow/instance';
import {
  DICT_TYPE_APPROVE_STATUS,
  DICT_TYPE_DATA_SOURCE,
  DICT_TYPE_REGISTER_TYPE,
  formatDataSourceLabel,
  formatPersonalInformationLabel,
  getApprovalStatusLabel,
  isFirstRegisterType,
  parseResourceItemList,
  type ResourceApprovalApproveBo,
  type ResourceApprovalVO,
  type ResourceItemVO
} from '@/api/dataResource/approval/types';
import { useIndustryCategoryDisplay } from '@/utils/useIndustryCategoryQueryField';
import { selectDictLabel } from '@/utils/ruoyi';
import { AuditTimeline } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';

// ========== 路由 / 字典 ==========
const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_register_type, data_resource_data_source, wf_business_status, wf_task_status } = toRefs<any>(
  proxy?.useDict(DICT_TYPE_REGISTER_TYPE, DICT_TYPE_DATA_SOURCE, DICT_TYPE_APPROVE_STATUS, 'wf_task_status')
);
const { getDisplayValue: getIndustryDisplayValue } = useIndustryCategoryDisplay();

const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'pass'): void;
  (e: 'reject', reason: string): void;
}>();

// ========== 详情与信息项分页 ==========
const pageLoading = ref(false);
const detail = reactive<ResourceApprovalVO>({});
const itemList = ref<ResourceItemVO[]>([]);
const currentPage = ref(1);
const pageSize = ref(10);
const itemTotal = computed(() => itemList.value.length);
const pagedItemList = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return itemList.value.slice(start, start + pageSize.value);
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

const isFirstRegister = computed(() => isFirstRegisterType(detail.registerType, data_resource_register_type.value));

// ========== 审核 / 驳回弹窗 ==========
const firstApproveDialogVisible = ref(false);
const firstApproveFormRef = ref<FormInstance>();
const firstApproveForm = reactive<{ needPublic: boolean; publicDays: number | null; message: string }>({
  needPublic: false,
  publicDays: null,
  message: ''
});

const firstApproveRules: FormRules<typeof firstApproveForm> = {
  publicDays: [
    {
      validator: (_rule, value, callback) => {
        if (!firstApproveForm.needPublic) {
          callback();
          return;
        }
        if (value == null || value === '') {
          callback(new Error('请输入公示天数'));
          return;
        }
        const days = Number(value);
        if (!Number.isFinite(days) || days <= 0) {
          callback(new Error('公示天数必须大于0'));
          return;
        }
        callback();
      },
      trigger: ['change', 'blur']
    }
  ]
};

/** el-input-number 需主动触发字段校验，否则表单规则不易命中 */
const validatePublicDays = () => {
  nextTick(() => firstApproveFormRef.value?.validateField('publicDays'));
};

const handleNeedPublicChange = (value: string | number | boolean) => {
  if (!value) {
    firstApproveForm.publicDays = null;
  }
  nextTick(() => firstApproveFormRef.value?.clearValidate('publicDays'));
};

const otherApproveDialogVisible = ref(false);
const rejectDialogVisible = ref(false);
const rejectForm = reactive({ reason: '' });
const approveLoading = ref(false);

// ========== 加载详情 ==========
const applyDetail = (data: ResourceApprovalVO) => {
  Object.keys(detail).forEach((key) => delete (detail as Record<string, any>)[key]);
  Object.assign(detail, {
    ...data,
    recordId: data.recordId != null ? String(data.recordId) : undefined,
    resourceId: data.resourceId != null ? String(data.resourceId) : undefined
  });
  itemList.value = parseResourceItemList(data.itemListStr);
  currentPage.value = 1;
};

const loadAuditData = async (id?: string) => {
  const recordId = String(id ?? route.params.id ?? '');
  if (!recordId) return;

  pageLoading.value = true;
  try {
    const res = await getResourceApproval(recordId);
    applyDetail(res.data || {});
    await loadFlowHistory(detail.recordId || recordId);
  } catch (err) {
    console.error('审核详情加载失败：', err);
    auditNodes.value = [];
  } finally {
    pageLoading.value = false;
  }
};

// ========== 返回 ==========
const goBack = () => {
  router.back();
  emit('back');
};

// ========== 审核通过 ==========
const handlePass = () => {
  firstApproveDialogVisible.value = false;
  otherApproveDialogVisible.value = false;
  if (isFirstRegister.value) {
    firstApproveForm.needPublic = false;
    firstApproveForm.publicDays = null;
    firstApproveForm.message = '';
    firstApproveDialogVisible.value = true;
    nextTick(() => firstApproveFormRef.value?.clearValidate());
  } else {
    otherApproveDialogVisible.value = true;
  }
};

const submitApprove = async (payload: { allowPublicity: string | number; publicityDays?: string | number; message?: string }) => {
  if (!detail.recordId) {
    ElMessage.warning('审批记录不存在');
    return;
  }
  approveLoading.value = true;
  try {
    const data: ResourceApprovalApproveBo = {
      recordId: String(detail.recordId),
      allowPublicity: payload.allowPublicity
    };
    // 仅需要公示时传天数；message 非必填，有值再传
    if (Number(payload.allowPublicity) === 1 && payload.publicityDays != null && payload.publicityDays !== '') {
      data.publicityDays = payload.publicityDays;
    }
    if (payload.message) {
      data.message = payload.message;
    }
    await approveResourceApproval(data);
    ElMessage.success('审核通过成功');
    firstApproveDialogVisible.value = false;
    otherApproveDialogVisible.value = false;
    emit('pass');
    goBack();
  } catch (err) {
    console.error('审核通过失败：', err);
  } finally {
    approveLoading.value = false;
  }
};

const submitFirstApprove = async () => {
  const valid = await firstApproveFormRef.value?.validate().catch(() => false);
  if (!valid) return;
  await submitApprove({
    allowPublicity: firstApproveForm.needPublic ? 1 : 0,
    ...(firstApproveForm.needPublic && firstApproveForm.publicDays != null ? { publicityDays: firstApproveForm.publicDays } : {}),
    ...(firstApproveForm.message.trim() ? { message: firstApproveForm.message.trim() } : {})
  });
};

const submitOtherApprove = async () => {
  await submitApprove({
    allowPublicity: 0
  });
};

// ========== 驳回 ==========
const openRejectDialog = () => {
  rejectForm.reason = '';
  rejectDialogVisible.value = true;
};

const handleReject = async () => {
  if (!rejectForm.reason.trim()) {
    ElMessage.warning('请输入驳回原因');
    return;
  }
  if (!detail.recordId) {
    ElMessage.warning('审批记录不存在');
    return;
  }

  approveLoading.value = true;
  try {
    await rejectResourceApproval({
      recordId: String(detail.recordId),
      message: rejectForm.reason.trim()
    });
    rejectDialogVisible.value = false;
    ElMessage.success('驳回已提交');
    emit('reject', rejectForm.reason);
    goBack();
  } catch (err) {
    console.error('审核驳回失败：', err);
  } finally {
    approveLoading.value = false;
  }
};

// ========== 生命周期 ==========
onMounted(() => {
  loadAuditData();
});

// ========== 对外暴露 ==========
defineExpose({
  loadAuditData
});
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
.source-tag {
  background: #f0f2f5;
  border: none;
  color: #606266;
  margin-right: 6px;
  margin-bottom: 4px;
}
.address-table {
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
// 弹窗底部居中
.dialog-footer-center {
  display: flex;
  justify-content: center;
  gap: 0;
}
:deep(.el-dialog__header) {
  margin-right: 0;
  text-align: center;
}
.confirm-text {
  text-align: center;
  color: #303133;
  margin: 20px 0;
}
// 状态标签
.status-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 14px;
  &.status-pending {
    background: #fff7e6;
    color: #e6a23c;
  }
}
.publicDays {
  :deep(.el-input-number) {
    width: 100%;
  }
}

/** 审核意见：标签与多行输入顶部对齐，避免相对 textarea 垂直居中错位 */
.approve-opinion-item {
  align-items: flex-start;

  :deep(.el-form-item__label) {
    height: auto;
    line-height: 32px;
    padding-top: 0;
  }
}
</style>
