<!--
  标题：         acceptEvaluation.vue
  功能：         数商承接评估页面
  说明：         基于 responseAuditDetail 布局，增加承接评估表单与底部提交
  当前版本：     1.1
  创建信息：     Created on 纪计伟 2026-06-29
  修改记录：
  修改人：       沈鑫
    -  2026-10-29：需求方信息「手机号」改用 @trustspace/components 的 Desensitize 组件脱敏（默认脱敏、可切换明文）
    -  2026-11-24：清理需求状态改用 dict-tag 后遗留的色阶死样式
 -->
<template>
  <div class="detail-page-layout accept-evaluation-page">
    <div class="detail-page-body">
      <div class="p-2">
        <!-- 顶部返回栏：公共 BackBar（统一样式，返回逻辑沿用 $router.back()） -->
        <BackBar @click="$router.back()" />
        <!-- 头部标题区域 -->
        <div class="detail-section head-wrap">
          <div class="header-row">
            <div class="title-left">{{ detailData.demandTitle || '-' }}</div>
            <div class="status-tag">
              <dict-tag :options="demand_status" :value="String(detailData.demandStatus ?? '')" />
            </div>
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
                <span class="info-value budget-value">{{ formatBudget(detailData.demandBudgetMin, detailData.demandBudgetMax) }}</span>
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
              <div class="info-item">
                <span class="info-label">补充材料：</span>
                <div class="file-list">
                  <span v-if="!detailData.fileList?.length" class="info-value">无</span>
                  <span v-for="file in detailData.fileList || []" :key="file.fileId || file.ossId || file.fileName" class="info-value file-link-wrap">
                    <el-icon><Document /></el-icon>
                    <el-link type="primary" :underline="false" @click="openFilePreview(file)">
                      {{ file.originalName || file.fileName || '-' }}
                    </el-link>
                  </span>
                </div>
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
              <div class="info-item full-row detail-text-row">
                <span class="info-label">需求背景</span>
                <span class="info-value">{{ detailData.demandBackground || '-' }}</span>
              </div>
            </div>
            <div class="info-row">
              <div class="info-item full-row detail-text-row">
                <span class="info-label">需求描述</span>
                <span class="info-value">{{ detailData.demandDescribe || '-' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 需求方信息 -->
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

        <!-- 承接信息 -->
        <div class="section-title">承接信息</div>
        <div class="detail-section accept-form-section">
          <el-form ref="formRef" :model="acceptForm" :rules="formRules" label-width="100px" class="accept-form">
            <el-form-item label="是否承接" prop="acceptResult">
              <el-radio-group v-model="acceptForm.acceptResult">
                <el-radio value="accept">接受</el-radio>
                <el-radio value="reject">拒绝</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="承接评估" prop="acceptRemark">
              <el-input
                v-model="acceptForm.acceptRemark"
                type="textarea"
                :rows="5"
                placeholder="请输入承接评估"
                resize="none"
                class="accept-textarea"
              />
            </el-form-item>
          </el-form>
        </div>
      </div>
    </div>

    <!-- 底部操作栏 -->
    <div class="detail-page-footer">
      <el-button type="primary" plain @click="handleBack">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="handleSubmit">提交</el-button>
    </div>

    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="AcceptEvaluation">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs, type ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Document } from '@element-plus/icons-vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import {
  auditMatchSupplier,
  getPlatformAdminDemandDetail,
  type DemandDetailFileVO,
  type AuditMatchSupplierPayload,
  type PlatformAdminDemandDetailResponse
} from '@/api/dataTrade/demandManage';
import { useUserStore } from '@/store/modules/user';
import { BackBar, Desensitize } from '@trustspace/components';
import { getInfo, getTenantList } from '@/api/login';
import FileViewer from '@/components/FileViewer/index.vue';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';

interface AcceptForm {
  acceptResult: 'accept' | 'reject';
  acceptRemark: string;
}

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, demand_status, delivery_type, trade_demand_type, update_period, demand_priority } = toRefs<any>(
  proxy?.useDict('product_type', 'demand_status', 'delivery_type', 'trade_demand_type', 'update_period', 'demand_priority')
);
const formRef = ref<FormInstance>();
const submitLoading = ref(false);
const loading = ref(false);
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');
const industryOptions = ref<IndustryCategoryOption[]>([]);
const submitContext = reactive({
  companyName: '',
  contactName: '',
  contactPhone: ''
});

const acceptForm = reactive<AcceptForm>({
  acceptResult: 'accept',
  acceptRemark: ''
});

const formRules = reactive<FormRules<AcceptForm>>({
  acceptResult: [{ required: true, message: '请选择是否承接', trigger: 'change' }],
  acceptRemark: [{ required: true, message: '请输入承接评估', trigger: 'blur' }]
});

const detailData = reactive<PlatformAdminDemandDetailResponse>({
  fileList: [],
  responseList: []
});

const industryDisplay = computed(() => {
  const detail = detailData as PlatformAdminDemandDetailResponse & {
    industryCategoryName?: string;
    industryName?: string;
    industry?: string;
  };
  const industryValue = detail.industryCatId != null ? String(detail.industryCatId) : '';
  const industryLabel = industryOptions.value.find((item) => String(item.value) === industryValue)?.label;
  return industryLabel || detail.industryCatName || detail.industryCategoryName || detail.industryName || detail.industry || industryValue || '-';
});

// 根据选项值返回展示文案。
const getOptionLabel = (value?: string | number, options: Array<{ label: string; value: string | number }> = []) => {
  if (value === undefined || value === null || value === '') return '-';
  const matched = options.find((item) => String(item.value) === String(value));
  return matched?.label || String(value);
};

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

// 加载需求详情。
const getDetail = async () => {
  const id = route.query.id as string;
  if (!id) {
    ElMessage.warning('缺少需求ID');
    return;
  }
  loading.value = true;
  try {
    const res = await getPlatformAdminDemandDetail(id);
    Object.assign(detailData, {
      fileList: [],
      responseList: [],
      ...unwrapDetailResponse(res as PlatformAdminDemandDetailResponse | { data?: PlatformAdminDemandDetailResponse })
    });
  } finally {
    loading.value = false;
  }
};

// 加载提交信息。
const loadSubmitContext = async () => {
  const [userRes, tenantRes] = await Promise.all([getInfo(), getTenantList(true)]);
  const currentUser = userRes?.data?.user;
  const currentTenant = (tenantRes?.data?.voList || []).find((item) => String(item.tenantId) === String(userStore.tenantId));
  submitContext.companyName = currentTenant?.companyName || '';
  submitContext.contactName = currentUser?.nickName || currentUser?.userName || '';
  submitContext.contactPhone = currentUser?.phonenumber || '';
};

// 加载行业分类选项，用于将行业分类 ID/code 转成名称。
const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

// 返回上一页。
const handleBack = () => {
  router.back();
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

// 提交承接评估。
const handleSubmit = async () => {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  const demandId = route.query.id as string;
  if (!demandId) {
    ElMessage.warning('缺少需求ID');
    return;
  }

  submitLoading.value = true;
  try {
    const payload: AuditMatchSupplierPayload = {
      auditResult: acceptForm.acceptResult === 'accept' ? 'pass' : 'back',
      remark: acceptForm.acceptRemark,
      acceptEvaluate: acceptForm.acceptRemark,
      companyName: submitContext.companyName || undefined,
      contactName: submitContext.contactName || undefined,
      contactPhone: submitContext.contactPhone || undefined
    };
    await auditMatchSupplier(demandId, payload);
    ElMessage.success(acceptForm.acceptResult === 'accept' ? '审核通过成功' : '驳回成功');
    router.back();
  } finally {
    submitLoading.value = false;
  }
};

onMounted(() => {
  loadIndustryOptions();
  loadSubmitContext();
  getDetail();
});
</script>

<style lang="scss" scoped>
.detail-section {
  padding: 24px 20px;
  border-radius: 8px;
  background: #fff;
  margin-bottom: 12px;
  box-shadow: 0 4px 16px rgba(20, 46, 92, 0.04);
}

.head-wrap {
  background: url('@/assets/images/head-wrap.png') no-repeat;
  background-size: 100% 100%;

  .header-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .title-left {
    font-size: 18px;
    font-weight: 600;
    color: #262626;
    line-height: 24px;
  }

  .status-tag {
    flex-shrink: 0;
    padding: 4px 12px;
    background: rgba(253, 204, 9, 0.1);
    border-radius: 16px;
    font-size: 14px;
    color: #c29b00;
    line-height: 21px;
    white-space: nowrap;
  }

  .meta-line {
    margin-top: 12px;
    font-size: 14px;
    color: #999;

    .meta-gap {
      margin-left: 20px;
    }
  }

  .demand-overview-title {
    margin-top: 20px;
    font-size: 16px;
    color: #333;
    line-height: 24px;
  }

  .demand-overview-content {
    margin-top: 6px;
    font-size: 14px;
    color: #404040;
    line-height: 1.7;
    text-align: justify;
  }
}

.section-title {
  position: relative;
  margin: 18px 0 12px;
  padding-left: 10px;
  color: #1f2937;
  font-size: 16px;
  font-weight: 600;

  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 3px;
    height: 16px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

.info-panel {
  padding: 0 4px;
}

.info-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px 48px;
  margin-bottom: 24px;
  align-items: flex-start;

  &:last-child {
    margin-bottom: 0;
  }
}

.info-item {
  display: flex;
  min-height: 24px;
  font-size: 14px;
  line-height: 24px;
  word-break: break-all;
}

.full-row {
  grid-column: span 3;
}

.detail-text-row {
  flex-direction: column;

  .info-value {
    overflow: visible;
    text-overflow: clip;
    white-space: normal;
    line-height: 1.7;
    text-align: justify;
  }
}

.info-label {
  flex: none;
  color: #666;
  white-space: nowrap;
}

.info-value {
  color: #262626;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &.budget-value {
    color: #177ffe;
    font-weight: 600;
  }
}

.file-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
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

.accept-form-section {
  padding-bottom: 28px;
}

.accept-form {
  max-width: 720px;

  :deep(.el-form-item) {
    align-items: flex-start;
  }

  :deep(.el-form-item__label) {
    color: #303133;
    // 下移与文本域首行文字对齐（覆盖全局 padding-top: 0）
    padding-top: 6px !important;
  }

  :deep(.el-radio__label) {
    color: #303133;
  }
}

.accept-textarea {
  :deep(.el-textarea__inner) {
    border-radius: 4px;
  }
}
</style>
