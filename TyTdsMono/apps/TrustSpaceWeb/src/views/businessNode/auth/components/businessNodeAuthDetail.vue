<!--
  标题：         业务节点认证详情
  功能：         展示业务节点认证信息并支持审核操作
  说明：         通过路由参数 id 查询详情，query.mode=approve 时展示审核按钮
  当前版本：     1.2
  创建信息：     Created by 曹奇虎 on 2026-06-10
  修改记录：
  修改人：        曹奇虎
    - 2026-06-10：新增业务节点认证详情和审核页面
    - 2026-08-07：审核记录改用 @trustspace/components AuditTimeline
    - 2026-08-24：平台地址信息"类型"列接入 service_node_type 字典展示 label
    - 2026-09-21：详情分区标题收进白卡片并加浅灰底
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
   -  2026-11-25：审核意见校验规则提示字段由误写的 approveRemark 改为 message，修复英文默认校验提示
-->
<template>
  <div class="detail-page-layout" v-loading="loading">
    <div class="detail-page-body">
      <BackBar @click="goBack" />
      <div class="detail-card">
        <div class="section-title">基础信息</div>
        <div class="detail-section basic-section">
          <div class="info-panel">
            <div class="info-row">
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`业务节点标识码：${detail.srvnodeIdentityid || '无'}`"
                :visible="activeInfoTooltip === 'srvnodeIdentityid'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('srvnodeIdentityid', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">业务节点标识码：</span>
                  <span class="info-value">{{ detail.srvnodeIdentityid || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`业务节点名称：${detail.entryName || '无'}`"
                :visible="activeInfoTooltip === 'entryName'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('entryName', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">业务节点名称：</span>
                  <span class="info-value">{{ detail.entryName || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`所属法人或其他组织名称：${detail.enterpriseName || '无'}`"
                :visible="activeInfoTooltip === 'enterpriseName'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('enterpriseName', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">所属法人或其他组织名称：</span>
                  <span class="info-value">{{ detail.enterpriseName || '无' }}</span>
                </div>
              </el-tooltip>
            </div>
            <div class="info-row">
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`所属法人或其他组织标识码：${detail.enterpriseIdentityid || '无'}`"
                :visible="activeInfoTooltip === 'enterpriseIdentityid'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('enterpriseIdentityid', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">所属法人或其他组织标识码：</span>
                  <span class="info-value">{{ detail.enterpriseIdentityid || '无' }}</span>
                </div>
              </el-tooltip>
              <el-tooltip effect="dark" placement="top" :content="`版本：${detail.version || '无'}`" :visible="activeInfoTooltip === 'version'">
                <div class="info-item" @mouseenter="handleInfoMouseEnter('version', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">版本：</span>
                  <span class="info-value">{{ detail.version || '无' }}</span>
                </div>
              </el-tooltip>
              <div class="info-item">
                <span class="info-label">业务功能证明材料：</span>
                <span v-if="supportingDocumentUrl" class="info-value">
                  <el-tooltip effect="dark" placement="top" :content="supportingDocumentName" :visible="activeInfoTooltip === 'supportingDocument'">
                    <el-link
                      class="document-link"
                      type="primary"
                      :underline="false"
                      href="#"
                      @click.prevent="openSupportingDocumentPreview"
                      @mouseenter="handleInfoMouseEnter('supportingDocument', $event)"
                      @mouseleave="hideInfoTooltip"
                    >
                      {{ supportingDocumentName }}
                    </el-link>
                  </el-tooltip>
                  <!-- <el-link class="document-action" type="primary" :underline="false" href="#" @click.prevent="openSupportingDocumentPreview">
                  预览
                </el-link>
                <el-link class="document-action" type="primary" :underline="false" href="#" @click.prevent="downloadSupportingDocument">
                  下载
                </el-link> -->
                </span>
                <span v-else class="info-value">无</span>
              </div>
            </div>
            <div class="info-row">
              <el-tooltip
                effect="dark"
                placement="top"
                :content="`业务功能简介：${detail.introduction || '无'}`"
                :visible="activeInfoTooltip === 'introduction'"
              >
                <div class="info-item" @mouseenter="handleInfoMouseEnter('introduction', $event)" @mouseleave="hideInfoTooltip">
                  <span class="info-label">业务功能简介：</span>
                  <span class="info-value">{{ detail.introduction || '无' }}</span>
                </div>
              </el-tooltip>
            </div>
          </div>
        </div>
        <div class="section-title">平台地址信息</div>
        <div class="detail-section">
          <el-table class="address-table" :data="platformAddressList" border>
            <el-table-column prop="serviceUrl" label="IP地址" min-width="180" show-overflow-tooltip :formatter="emptyCellFormatter" />
            <el-table-column prop="apiUrl" label="域名" min-width="260" show-overflow-tooltip :formatter="emptyCellFormatter" />
            <el-table-column prop="type" label="类型" min-width="160" show-overflow-tooltip>
              <template #default="{ row }">
                {{ getTypeLabel(row.type) || '无' }}
              </template>
            </el-table-column>
          </el-table>
          <pagination
            v-show="platformAddressList.length > 0"
            v-model:page="addressQueryParams.pageNum"
            v-model:limit="addressQueryParams.pageSize"
            :total="platformAddressList.length"
            @pagination="handleAddressPageChange"
          />
        </div>
        <!-- 审核记录 -->
        <AuditTimeline :nodes="auditRecords" title="审核记录" empty-text="暂无审核记录" />
      </div>
    </div>

    <div v-if="isApproveMode" class="detail-page-footer">
      <el-button type="primary" plain :loading="auditDialog.loading" @click="openAuditDialog('reject')">驳回</el-button>
      <el-button type="primary" :loading="auditDialog.loading" @click="openAuditDialog('approve')">通过</el-button>
    </div>

    <el-dialog v-model="auditDialog.visible" :title="getTitle" width="560px" append-to-body destroy-on-close>
      <el-form ref="auditFormRef" :model="auditForm" :rules="auditRules" label-position="top">
        <!-- <el-form-item v-if="auditDialog.action === 'reject'" label="驳回原因" prop="approveRemark">
          <el-input v-model="auditForm.approveRemark" type="textarea" :rows="5" placeholder="请输入驳回原因" />
        </el-form-item> -->
        <el-form-item label="审核意见" prop="approveRemark">
          <el-input v-model="auditForm.approveRemark" maxlength="200" show-word-limit type="textarea" :rows="5" placeholder="请输入审核意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer-center">
          <el-button type="primary" plain @click="auditDialog.visible = false">取消</el-button>
          <el-button type="primary" :loading="auditDialog.loading" @click="submitAudit">确认</el-button>
        </div>
      </template>
    </el-dialog>

    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :oss-id="previewOssId" />
  </div>
</template>

<script lang="ts" setup name="BusinessNodeAuthDetail">
import { computed, reactive, ref, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';

import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { approveBusinessNodeAuth, getBusinessNodeAuth, rejectBusinessNodeAuth } from '@/api/businessNode/auth';
import { AuditTimeline, BackBar } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { service_node_type } = toRefs<any>(proxy?.useDict('service_node_type'));

// 初始化业务节点认证详情数据
const initDetail = () => ({
  nodeId: route.params.id,
  srvnodeIdentityid: '',
  entryName: '',
  enterpriseName: '',
  enterpriseIdentityid: '',
  version: '',
  supportingDocuments: '',
  supportingDocumentsFilename: '',
  supDocOssId: '',
  supDocOssIdFileUrl: '',
  supDocOssIdOssIdFileName: '',
  supDocOssIdOssIdFileUrl: '',
  introduction: '',
  serviceUrl: '',
  apiUrl: '',
  type: '',
  approvalProgress: {
    nodes: [] as ApprovalProgressNode[]
  }
});

// 初始化平台地址列表
const initPlatformAddressList = () => [
  {
    serviceUrl: '',
    apiUrl: '',
    type: ''
  }
];

const detail = reactive<Record<string, any>>(initDetail());
const platformAddressList = ref<Record<string, any>[]>(initPlatformAddressList());
// 当前激活的详情项 tooltip（仅文本溢出时显示）
const activeInfoTooltip = ref('');
const auditFormRef = ref<FormInstance>();
const auditDialog = reactive({
  visible: false,
  loading: false,
  action: 'approve'
});
const addressQueryParams = reactive({
  pageNum: 1,
  pageSize: 10
});
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewOssId = ref<string | number>('');

const auditForm = reactive({
  approveRemark: ''
});
// 根据当前审核动作生成弹窗标题
const getTitle = computed(() => (auditDialog.action === 'approve' ? '通过申请' : '驳回'));

// 判断当前页面是否处于审核模式
const isApproveMode = computed(() => route.query.mode === 'approve');

// 鼠标移入时检测文本是否溢出（优先测量值元素），溢出才激活对应 tooltip
const handleInfoMouseEnter = (key: string, event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement;
  const measureTarget = (target.querySelector('.info-value, .el-link__inner') as HTMLElement) || target;
  activeInfoTooltip.value = measureTarget.scrollWidth > measureTarget.clientWidth ? key : '';
};

const hideInfoTooltip = () => {
  activeInfoTooltip.value = '';
};

// 审核记录节点（保持接口原始顺序，对接 AuditTimeline）
const auditRecords = computed<ApprovalProgressNode[]>(() => {
  return Array.isArray(detail.approvalProgress?.nodes) ? (detail.approvalProgress.nodes as ApprovalProgressNode[]) : [];
});

// 获取证明材料的 OSS ID，URL 类型不作为 OSS ID 使用
const supportingDocumentOssId = computed(() => {
  const rawValue = String(detail.supDocOssId || '');
  if (!rawValue || /^https?:\/\//i.test(rawValue)) return '';
  return rawValue;
});

// 按新旧接口字段生成证明材料预览地址
const supportingDocumentUrl = computed(() => {
  const fileUrl = String(detail.supDocOssIdFileUrl || detail.supDocOssIdOssIdFileUrl || detail.supportingDocuments || '');
  if (fileUrl) return fileUrl;

  const rawValue = String(detail.supDocOssId || '');
  if (/^https?:\/\//i.test(rawValue)) return rawValue;

  const fileName = detail.supDocOssIdOssIdFileName || detail.supportingDocumentsFilename;
  return rawValue && fileName ? `/resource/oss/download/${rawValue}/${fileName}` : '';
});

// 获取证明材料展示文件名，缺失时从预览地址解析
const supportingDocumentName = computed(() => {
  if (detail.supDocOssIdOssIdFileName || detail.supportingDocumentsFilename) {
    return detail.supDocOssIdOssIdFileName || detail.supportingDocumentsFilename;
  }
  const fileName = supportingDocumentUrl.value.split('/').pop()?.split('?')[0];
  if (!fileName) return '点击预览';
  try {
    return decodeURIComponent(fileName);
  } catch {
    return fileName;
  }
});

// 驳回时审核意见必填，通过时审核意见可选（提示文案必须写在 message 字段，否则 Element Plus 会回退为英文默认提示）
const auditRules = computed<FormRules>(() => ({
  approveRemark: auditDialog.action === 'reject' ? [{ required: true, message: '请输入审核意见', trigger: 'blur' }] : []
}));

// 打开业务功能证明材料预览弹窗
const openSupportingDocumentPreview = () => {
  previewFileUrl.value = supportingDocumentUrl.value;
  previewOssId.value = supportingDocumentOssId.value;
  previewVisible.value = true;
};

// 下载业务功能证明材料：有 ossId 走全局 $download.oss 带鉴权下载，否则用文件直链兜底
// const downloadSupportingDocument = () => {
//   if (supportingDocumentOssId.value) {
//     proxy?.$download.oss(supportingDocumentOssId.value);
//     return;
//   }

//   const downloadUrl = supportingDocumentUrl.value;
//   if (!downloadUrl) {
//     ElMessage.warning('暂无可下载的业务功能证明材料');
//     return;
//   }
//   window.open(downloadUrl, '_blank', 'noopener');
// };

/** 单元格空值占位：无值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

// 业务功能类型为多选，后端以逗号分隔字符串存储；逐个映射字典 label 后拼接展示
const getTypeLabel = (value?: string | number) => {
  if (value === undefined || value === null || value === '') return '';
  return String(value)
    .split(',')
    .filter(Boolean)
    .map((item) => service_node_type.value?.find((option: any) => String(option.value) === item)?.label || item)
    .join('、');
};

// 归一化详情数据并补充路由中的业务节点主键
const normalizeDetail = (data: Record<string, any> = {}) => ({
  ...initDetail(),
  ...data,
  nodeId: data.nodeId ?? route.params.id
});

// 详情加载状态（配合 v-loading）
const loading = ref(false);

// 加载业务节点认证详情和平台地址数据
const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) return;

  loading.value = true;
  try {
    const res = await getBusinessNodeAuth(id);
    const data = res.data || {};
    Object.assign(detail, normalizeDetail(data));
    // 地址项自身不带 type 时，继承节点根级业务功能类型，保证"类型"列有值可映射字典
    // const addressList = data.platformAddressList || data.addressList || [{ serviceUrl: data.serviceUrl, apiUrl: data.apiUrl }];
    platformAddressList.value = data.addresses;
  } catch {
    Object.assign(detail, initDetail());
    platformAddressList.value = initPlatformAddressList();
  } finally {
    loading.value = false;
  }
};

// 返回上一页
const goBack = () => {
  router.back();
};

// 根据审核动作打开审核弹窗并重置表单
const openAuditDialog = (action: string) => {
  auditDialog.action = action;
  auditForm.approveRemark = '';
  auditDialog.visible = true;
  auditFormRef.value?.clearValidate();
};

// 组装审核接口请求参数
const buildAuditData = () => ({
  // ...detail,
  nodeId: detail.nodeId,
  recordId: detail.recordId,
  approveId: detail.approveId,
  serviceNodeType: detail.serviceNodeType,
  approveRemark: auditForm.approveRemark
});

// 校验审核表单并调用通过或驳回接口
const submitAudit = () => {
  auditFormRef.value?.validate(async (valid) => {
    if (!valid) return;
    auditDialog.loading = true;
    try {
      const submitData = buildAuditData();
      auditDialog.action === 'approve' ? await approveBusinessNodeAuth(submitData) : await rejectBusinessNodeAuth(submitData);
      ElMessage.success('审核成功');
      auditDialog.visible = false;
      router.back();
    } finally {
      auditDialog.loading = false;
    }
  });
};

// 响应平台地址分页变化，页码和每页条数由 v-model 自动更新
const handleAddressPageChange = () => {
  // 分页组件已通过 v-model 更新查询参数
};

// 页面初始化时加载认证详情
onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.info-panel .info-item .info-value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.document-link {
  max-width: calc(100% - 200px);
  color: #177fff;
  cursor: pointer;

  :deep(.el-link__inner) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

// 预览/下载操作：与文件名链接同一套蓝色文字链样式
.document-action {
  margin-left: 12px;
  color: #177fff;
  cursor: pointer;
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

:deep(.el-dialog__header) {
  margin-right: 0;
  text-align: center;
}
</style>
