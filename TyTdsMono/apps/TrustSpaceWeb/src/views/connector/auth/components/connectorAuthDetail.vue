<!--
  标题：         认证申请资料查看
  功能：         展示连接器认证申请资料并支持审核操作
  说明：         通过路由参数 id 查询详情，query.mode=approve 时展示审核按钮；
                 凭证文件通过 csrFileUrl 直链下载
  当前版本：     1.5
  创建信息：     Created by 曹奇虎 on 2026-06-09
  修改记录：
  修改人：        曹奇虎
    - 2026-06-09：新增认证申请资料详情页和审核弹窗
    - 2026-06-17：审核记录卡片设置100%宽度，添加背景图 authBackImg.png
    - 2026-08-07：审核记录改用 @trustspace/components AuditTimeline
    - 2026-08-10：凭证文件内容改为仅审核通过时请求
    - 2026-08-10：凭证文件改为 csrFileUrl 直链下载（点击"下载"）
    - 2026-09-21：详情分区标题收进白卡片并加浅灰底
  修改人：        沈鑫
    -  2026-11-27：嵌入模式下去除 detail-page-layout/detail-page-body/detail-card 布局类，修复嵌入后外部存证记录被顶出容器的问题；新增 fromLogEvidence 入参，从日志存证详情进入时隐藏审核记录卡片
-->
<template>
<!-- 嵌入时不再挂 detail-page-layout/detail-page-body/detail-card 布局类，避免 height:100% + 内部滚动把外部存证记录顶出容器（对齐 ResourceDetail 做法） -->
  <div :class="['auth-detail-page', { 'detail-page-layout': !embedded }]">
    <div :class="{ 'detail-page-body': !embedded }">
      <BackBar v-if="!embedded" @click="goBack" />
      <div :class="{ 'detail-card': !embedded }">
        <div class="section-title">申请信息</div>
        <div class="detail-section basic-section">
          <div class="info-panel">
            <div class="info-row">
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`连接器名称：${detail.connectorName || '无'}`"
                :visible="activeInfoTooltip === 'connectorName'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorName', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">连接器名称：</span>
                  <span class="info-value">{{ detail.connectorName || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`网络接入类型：${getConnectorJoinTypeText(detail.connectorJoinType) || '无'}`"
                :visible="activeInfoTooltip === 'connectorJoinType'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorJoinType', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">网络接入类型：</span>
                  <span class="info-value">{{ getConnectorJoinTypeText(detail.connectorJoinType) || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`接入主体名称：${detail.ownerIdentityName || '无'}`"
                :visible="activeInfoTooltip === 'ownerIdentityName'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('ownerIdentityName', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">接入主体名称：</span>
                  <span class="info-value">{{ detail.ownerIdentityName || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`接入主体身份标识：${detail.ownerIdentityId || '无'}`"
                :visible="activeInfoTooltip === 'ownerIdentityId'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('ownerIdentityId', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">接入主体身份标识：</span>
                  <span class="info-value">{{ detail.ownerIdentityId || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`供应商名称：${detail.supplierName || '无'}`"
                :visible="activeInfoTooltip === 'supplierName'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('supplierName', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">供应商名称：</span>
                  <span class="info-value">{{ detail.supplierName || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`供应商统一社会信用代码：${detail.supplierCode || '无'}`"
                :visible="activeInfoTooltip === 'supplierCode'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('supplierCode', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">供应商统一社会信用代码：</span>
                  <span class="info-value">{{ detail.supplierCode || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`SN号：${detail.connectorSN || '无'}`"
                :visible="activeInfoTooltip === 'connectorSN'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorSN', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">SN号：</span>
                  <span class="info-value">{{ detail.connectorSN || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`版本号：${detail.connectorVersion || '无'}`"
                :visible="activeInfoTooltip === 'connectorVersion'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorVersion', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">版本号：</span>
                  <span class="info-value">{{ detail.connectorVersion || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`连接器类型：${getConnectorTypeText(detail.connectorType) || '无'}`"
                :visible="activeInfoTooltip === 'connectorType'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorType', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">连接器类型：</span>
                  <span class="info-value">{{ getConnectorTypeText(detail.connectorType) || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`物理设备唯一标识：${detail.connectorMac || '无'}`"
                :visible="activeInfoTooltip === 'connectorMac'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorMac', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">物理设备唯一标识：</span>
                  <span class="info-value">{{ detail.connectorMac || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`接入连接器地址：${detail.accessAddr || '无'}`"
                :visible="activeInfoTooltip === 'accessAddr'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('accessAddr', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">接入连接器地址：</span>
                  <span class="info-value">{{ detail.accessAddr || '无' }}</span>
                </div>
              </el-tooltip>
              <div class="info-item info-item--file">
                <span class="info-label">凭证文件：</span>
                <span class="info-value">
                  <el-tooltip effect="dark" placement="top" :content="detail.csrFileName || '无'" :visible="activeInfoTooltip === 'csrFileName'">
                    <el-link
                      v-if="detail.csrFileUrl"
                      class="info-link"
                      type="primary"
                      :underline="false"
                      @click="handleDownloadCert"
                      @mouseenter="handleInfoMouseEnter('csrFileName', $event)"
                      @mouseleave="hideInfoTooltip"
                      >{{ detail.csrFileName }}</el-link
                    >
                  </el-tooltip>
                  <span v-if="!detail.csrFileUrl">无</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 审核记录；从日志存证详情进入时隐藏该卡片，仅展示存证记录 -->
        <template v-if="!fromLogEvidence">
          <div v-if="auditRecordsLoading" class="detail-section record-section">
            <div class="section-title">审核记录</div>
            <div class="audit-record-loading">
              <Loading :visible="true" text="审批记录加载中..." />
            </div>
          </div>
          <!-- statusText 已按接口列表最后一条精确标记「发起申请」，关闭组件首节点强制文案 -->
          <AuditTimeline v-else :nodes="detail.auditRecords" title="审核记录" empty-text="暂无审核记录" :force-first-initiate="false" />
        </template>
      </div>
    </div>

    <div v-if="isApproveMode" class="detail-page-footer">
      <el-button type="primary" plain @click="openAuditDialog('reject')">驳回</el-button>
      <el-button type="primary" @click="openAuditDialog('approve')">通过</el-button>
    </div>

    <el-dialog
      v-model="auditDialog.visible"
      :title="auditDialog.action === 'approve' ? '审核通过' : '审核驳回'"
      width="560px"
      class="audit-dialog"
      append-to-body
      destroy-on-close
    >
      <el-form ref="auditFormRef" :model="auditForm" :rules="auditRules" label-width="68px" label-position="top">
        <!-- <el-form-item v-if="auditDialog.action === 'reject'" label="驳回原因" prop="auditOpinion">
          <el-input v-model="auditForm.auditOpinion" type="textarea" :rows="5" placeholder="请输入驳回原因" />
        </el-form-item> -->
        <el-form-item label="审核意见" prop="auditOpinion">
          <el-input v-model="auditForm.auditOpinion" type="textarea" :rows="5" maxlength="200" show-word-limit placeholder="请输入审核意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer-center">
          <el-button plain type="primary" @click="auditDialog.visible = false">取消</el-button>
          <el-button type="primary" :loading="auditDialog.loading" @click="submitAudit">确认</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup name="ConnectorAuthDetail">
import { computed, reactive, ref, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { backProcess, completeTask, flowHisTaskList } from '@/api/connector/auth';
import { getConnectorInfo } from '@/api/connector/info';
import { AuditTimeline, BackBar } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';

const props = withDefaults(
  defineProps<{
    /** 外部嵌入时使用关联业务主键查询详情。 */
    applyId?: string;
    /** 嵌入生命周期详情时隐藏自身返回栏。 */
    embedded?: boolean;
    /** 日志存证详情页嵌入时：隐藏审核记录卡片。 */
    fromLogEvidence?: boolean;
  }>(),
  { applyId: '', embedded: false, fromLogEvidence: false }
);

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { network_access_type, connector_type, wf_task_status } = toRefs<any>(
  proxy?.useDict('network_access_type', 'connector_type', 'wf_task_status')
);

const detail = reactive<Record<string, any>>({
  auditRecords: []
});
const activeInfoTooltip = ref('');
const auditRecordsLoading = ref(true);
const auditFormRef = ref<FormInstance>();
const auditDialog = reactive({
  visible: false,
  loading: false,
  action: 'approve'
});
const auditForm = reactive({
  auditOpinion: ''
});

const isApproveMode = computed(() => route.query.mode === 'approve');

const auditRules = computed<FormRules>(() => ({
  auditOpinion: auditDialog.action === 'reject' ? [{ required: true, message: '请输入审核意见', trigger: 'blur' }] : []
}));

const getDictLabel = (dictList: any[] = [], value?: number | string) => {
  return dictList.find((item) => item.value === String(value))?.label || value || '';
};

const getConnectorTypeText = (value?: number | string) => getDictLabel(connector_type.value, value);
const getConnectorJoinTypeText = (value?: number | string) => getDictLabel(network_access_type.value, value);

const getFlowStatusText = (flowStatus: string) => {
  return getDictLabel(wf_task_status.value, flowStatus) || flowStatus || '';
};

/** 流程历史节点归一化为 AuditTimeline 的审批节点结构 */
const normalizeFlowTask = (item: Record<string, any>, index: number, list: Record<string, any>[]): ApprovalProgressNode => ({
  nodeCode: String(item.id || item.taskId || index),
  nodeName: item.nodeName || '',
  statusText: index === list.length - 1 ? '发起申请' : getFlowStatusText(item.flowStatus) || item.flowStatusName || '',
  finishTime: item.createTime,
  // 最后一个节点展示审批人姓名，其余节点展示节点名称
  approverText: index === list.length - 1 ? item.approveName : item.nodeName,
  message: item.message
});

const getFlowTaskList = (data: Record<string, any> = {}) => {
  return data.list || [];
};

// 获取流程历史
const getFlowHistory = async (businessId?: string | number) => {
  auditRecordsLoading.value = true;
  if (!businessId) {
    auditRecordsLoading.value = false;
    return;
  }
  try {
    const res = await flowHisTaskList(businessId);
    // 时间轴按完成时间升序展示
    detail.auditRecords = getFlowTaskList(res.data || {})
      .map(normalizeFlowTask)
      .sort((a: ApprovalProgressNode, b: ApprovalProgressNode) => {
        if (!a.finishTime) return 1;
        if (!b.finishTime) return -1;
        return new Date(a.finishTime).getTime() - new Date(b.finishTime).getTime();
      });
  } finally {
    auditRecordsLoading.value = false;
  }
};

// 获取详情信息
const getDetail = async () => {
  const id = props.applyId || (route.params.id as string);
  if (!id) {
    auditRecordsLoading.value = false;
    return;
  }

  try {
    const res = await getConnectorInfo(id);
    Object.assign(detail, {
      auditRecords: detail.auditRecords,
      ...(res.data || {})
    });
    await getFlowHistory(res.data?.applyId || id);
  } catch {
    auditRecordsLoading.value = false;
  }
};

// 下载凭证文件：先拉取为 Blob 再下载，确保使用 csrFileName 作为文件名
// （直链跨域时浏览器会忽略 a.download，只能通过 Blob 方式强制文件名）
const handleDownloadCert = async () => {
  const downloadUrl = String(detail.csrFileUrl || '').trim();
  if (!downloadUrl) {
    ElMessage.warning('暂无可下载的凭证文件');
    return;
  }
  const fileName = detail.csrFileName || decodeURIComponent(downloadUrl.split('/').pop()?.split('?')[0] || '凭证文件');
  try {
    const resp = await fetch(downloadUrl);
    const blob = await resp.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(objectUrl);
  } catch {
    ElMessage.error('凭证文件下载失败，请稍后重试');
  }
};

// 返回列表
const goBack = () => {
  router.back();
};

const handleInfoMouseEnter = (key: string, event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement;
  // 链接类内容的文本在 .el-link__inner 内截断，需测量内部元素才能正确判断溢出
  const measureTarget = (target.querySelector('.el-link__inner') as HTMLElement) || target;
  activeInfoTooltip.value = measureTarget.scrollWidth > measureTarget.clientWidth ? key : '';
};

const hideInfoTooltip = () => {
  activeInfoTooltip.value = '';
};

// 打开审核弹窗
const openAuditDialog = (action: string) => {
  auditDialog.action = action;
  auditForm.auditOpinion = '';
  auditDialog.visible = true;
  auditFormRef.value?.clearValidate();
};

// 提交审核
const submitAudit = () => {
  auditFormRef.value?.validate(async (valid) => {
    if (!valid) return;
    auditDialog.loading = true;
    try {
      const params = {
        taskId: detail.currentTaskId,
        message: auditForm.auditOpinion
      };
      if (auditDialog.action === 'approve') {
        await completeTask(params);
      } else {
        await backProcess(params);
      }
      ElMessage.success('审核成功');
      auditDialog.visible = false;
      router.back();
    } finally {
      auditDialog.loading = false;
    }
  });
};

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.auth-detail-page {
  // background: #f8f8fc;
  width: 100%;

  .detail-page-body {
    padding: 0px 18px 16px;
  }
}

.basic-section {
  margin-top: 0;
  margin-bottom: 0;
}

.info-panel .info-item .info-value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.info-row :deep(.el-tooltip__trigger) {
  min-width: 0;
}

/* 凭证文件：链接在 info-value 内截断 */
.info-item--file .info-value {
  display: flex;
  align-items: center;
  min-width: 0;

  :deep(.el-tooltip__trigger) {
    flex: 1;
    min-width: 0;
  }
}

.info-link {
  width: 100%;
  min-width: 0;

  :deep(.el-link__inner) {
    display: block;
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.record-section {
  min-height: 560px;
  background: transparent;
}

.audit-record-loading {
  width: 100%;
  height: 360px;

  :deep(.kiro-loading) {
    height: 100%;
  }
}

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
</style>
