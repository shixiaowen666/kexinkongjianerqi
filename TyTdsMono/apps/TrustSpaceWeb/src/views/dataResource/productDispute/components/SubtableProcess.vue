<!--
  标题：      SubtableProcess.vue
  功能：      [待处理异议详情页]
  说明：      展示待处理异议详情：被异议数据产品/申请人信息/说明与证据材料 + 底部审定按钮
  当前版本：   1.1
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：
  修改人：        郭旭东
    - 2026-06-24：接入 ReviewConfirmDialog 审定确认弹窗，调整底部按钮顺序
  修改人：        anran
    - 2026-07-22：接入异议详情接口与单条处理接口，复用预取详情避免重复请求
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-16：无证明材料时展示「无」（保持默认文字色，非蓝色链接）
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      状态改用字典 objection_handle_status 渲染（dict-tag），移除字典文案拼装逻辑
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="$router.back()" />

      <div class="detail-card">
        <!-- 被异议的数据产品 -->
        <div class="card-title">被异议的数据资源</div>
        <div class="info-card">
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">产品名称：</span>
              <span class="info-value">{{ productInfo.productName }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品编号：</span>
              <span class="info-value">{{ productInfo.productCode }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品持有方：</span>
              <span class="info-value">{{ productInfo.holder }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <span class="info-value">
                <dict-tag :options="objection_handle_status" :value="detail.handleStatus" />
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ productInfo.submitTime }}</span>
            </div>
          </div>
        </div>

        <!-- 异议申请人信息 -->
        <div class="card-title">异议申请人信息</div>
        <div class="info-card">
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">申请人：</span>
              <span class="info-value">{{ applicantInfo.name }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">联系电话：</span>
              <span class="info-value">{{ applicantInfo.phone }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ applicantInfo.submitTime }}</span>
            </div>
          </div>
        </div>

        <!-- 异议说明与证据材料 -->
        <div class="card-title">异议说明与证据材料</div>
        <div class="info-card">
          <div class="info-grid">
            <div class="info-item2">
              <span class="info-label">异议内容：</span>
              <span class="info-value">{{ disputeContent.description }}</span>
            </div>
            <div class="info-item2">
              <span class="info-label">证据材料：</span>
              <span v-if="disputeContent.evidenceFiles.length" class="info-value evidence-files">
                <el-button v-for="(file, idx) in disputeContent.evidenceFiles" :key="idx" type="primary" link class="evidence-file-link">
                  {{ file }}
                </el-button>
              </span>
              <span v-else class="info-value">无</span>
            </div>
          </div>
        </div>
        <div class="info-card">
          <!-- 操作按钮 -->
          <div class="action-bar">
            <el-button type="primary" plain class="action-btn" @click="handleValid">审定有效（撤销登记）</el-button>
            <el-button type="primary" class="action-btn" @click="handleInvalid">审定无效（驳回异议）</el-button>
          </div>
        </div>
      </div>
    </div>

    <review-confirm-dialog ref="reviewDialogRef" v-model="reviewDialogVisible" :loading="submitLoading" @confirm="handleReviewConfirm" />
  </div>
</template>

<script lang="ts" setup name="DisputeSubtableDetail">
import { computed, getCurrentInstance, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { BackBar } from '@trustspace/components';
import { ElMessage } from 'element-plus';
import { getProductPublicityObjectionDetail, handleProductPublicityObjection } from '@/api/dataResource/productDispute';
import type { ProductPublicityHandleBody, ProductPublicityObjectionVo } from '@/api/dataResource/productDispute/types';
import ReviewConfirmDialog from './ReviewConfirmDialog.vue';
import type { ReviewConfirmForm } from './ReviewConfirmDialog.vue';

const PROCESS_DETAIL_CACHE_KEY = 'product-publicity-objection-process-detail';
const route = useRoute();
const router = useRouter();
const objectionId = computed(() => String(route.query.objectionId || ''));
const loading = ref(false);
const submitLoading = ref(false);
const detail = ref<ProductPublicityObjectionVo>({});

/**
 * 处理页直接按 objectionId 拉详情，避免依赖上个页面透传字段。
 */
const loadDetail = async () => {
  if (!objectionId.value) {
    return;
  }
  const cachedText = sessionStorage.getItem(PROCESS_DETAIL_CACHE_KEY);
  if (cachedText) {
    try {
      const cached = JSON.parse(cachedText) as { objectionId?: string; data?: ProductPublicityObjectionVo };
      if (cached.objectionId === objectionId.value && cached.data) {
        detail.value = cached.data;
        sessionStorage.removeItem(PROCESS_DETAIL_CACHE_KEY);
        return;
      }
    } catch {
      sessionStorage.removeItem(PROCESS_DETAIL_CACHE_KEY);
    }
  }
  loading.value = true;
  try {
    const res = await getProductPublicityObjectionDetail({ objectionId: objectionId.value });
    detail.value = res.data || {};
  } finally {
    loading.value = false;
  }
};

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 异议处理状态字典 objection_handle_status（SUBMITTED 待处理 / VALID 已审定（有效） / INVALID 已审定（无效） / WITHDRAWN 已撤回）
const { objection_handle_status } = toRefs<any>(proxy?.useDict('objection_handle_status'));

const productInfo = computed(() => ({
  productName: detail.value.productName || '无',
  productCode: detail.value.prodNo || '无',
  holder: detail.value.providerName || '无',
  submitTime: detail.value.productSubmitTime || '无'
}));

const applicantInfo = computed(() => ({
  name: detail.value.objectorName || '无',
  phone: detail.value.contactPhone || '无',
  submitTime: detail.value.submitTime || '无'
}));

/**
 * 证据材料当前接口只返回 OSS ID 字符串，先按占位列表展示，后续接文件服务时再替换为真实文件名。
 */
const disputeContent = computed(() => ({
  description: detail.value.objectionContent || '无',
  evidenceFiles: detail.value.evidenceOssIds ? String(detail.value.evidenceOssIds).split(',').filter(Boolean) : []
}));

const reviewDialogVisible = ref(false);
const reviewDialogRef = ref<InstanceType<typeof ReviewConfirmDialog>>();

const handleValid = () => {
  reviewDialogRef.value?.open('valid');
};

const handleInvalid = () => {
  reviewDialogRef.value?.open('invalid');
};

const handleReviewConfirm = async (form: ReviewConfirmForm) => {
  if (!objectionId.value) {
    return;
  }
  submitLoading.value = true;
  const data: ProductPublicityHandleBody = {
    objectionIds: [objectionId.value],
    handleStatus: form.type === 'valid' ? 'VALID' : 'INVALID',
    handleOpinion: form.remark
  };
  try {
    await handleProductPublicityObjection(data);
    reviewDialogVisible.value = false;
    reviewDialogRef.value?.close();
    ElMessage.success('处理成功');
    router.back();
  } finally {
    submitLoading.value = false;
  }
};

loadDetail();
</script>

<style lang="scss" scoped>
.info-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 22px 0;

  .info-item {
    flex: 0 0 25%;
    min-width: 200px;
    display: flex;
    align-items: center;
  }
}

.info-item2 {
  flex: 0 0 100%;
  width: 100%;
  display: flex;
  align-items: flex-start;
}

.evidence-files {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
}

:deep(.evidence-file-link) {
  color: #177fff;
  padding: 0;

  &:hover,
  &:focus {
    color: #177fff;
  }
}

.action-bar {
  display: flex;
  justify-content: center;
}
</style>
