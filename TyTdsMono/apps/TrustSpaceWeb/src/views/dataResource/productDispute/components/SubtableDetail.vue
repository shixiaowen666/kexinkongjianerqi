<!--
  标题：      MainDetail.vue
  功能：      [异议详情页]
  说明：      展示单条异议详情：被异议数据产品/申请人信息/说明与证据材料/审定结果
  当前版本：   1.1
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：
  修改人：        anran
    - 2026-07-22：接入数据产品公示异议详情接口并回填查看页
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-16：产品标识码为空时不再走蓝色链接样式
    -  2026-10-22：详情「数据产品名称」改为「产品名称」
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      状态改用字典 objection_handle_status 渲染（dict-tag），移除 getStatusText 文案函数
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="$router.back()" />

      <div class="detail-card">
    <!-- 被异议的数据产品 -->
    <div class="card-title">被异议的数据产品</div>
    <div class="info-card">
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">产品名称：</span>
          <span class="info-value">{{ productInfo.productName }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">数据产品标识码：</span>
          <span class="info-value">{{ productInfo.productCode || '无' }}</span>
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
    <div class="card-title">异议提出人信息</div>
    <div class="info-card">
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">提出人：</span>
          <span class="info-value">{{ applicantInfo.name }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">手机号：</span>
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
          <span class="info-label">证明材料：</span>
          <span class="info-value evidence-files">
            <span
              v-for="(file, idx) in disputeContent.evidenceFiles"
              :key="`${file.ossId ?? file.fileUrl ?? file.fileName}-${idx}`"
              class="evidence-file-item"
            >
              <el-button type="primary" link class="evidence-file-link" @click="previewEvidenceFile(file)">
                <el-icon class="file-icon"><Document /></el-icon>
                {{ file.fileName || '未命名文件' }}
              </el-button>
            </span>
          </span>
          <span v-if="!disputeContent.evidenceFiles.length" class="info-value">无</span>
        </div>
      </div>
    </div>

    <!-- 审定结果列表 -->
    <div v-for="(item, idx) in reviewResults" :key="idx">
      <div class="card-title" :class="item.resultType">{{ item.resultTitle }}</div>
      <div class="info-card">
        <div class="info-grid">
          <div class="info-item2">
            <span class="info-label">处理说明：</span>
            <span class="info-value">{{ item.handleDesc }}</span>
          </div>
          <div class="info-item2">
            <span class="info-label">处理时间：</span>
            <span class="info-value">{{ item.handleTime }}</span>
          </div>
        </div>
      </div>
    </div>
      </div>
    </div>

    <FileViewer
      v-if="previewVisible && previewFile"
      v-model="previewVisible"
      show-download
      :file-name="previewFile.fileName || ''"
      :file-url="previewFile.fileUrl || ''"
      :oss-id="previewFile.ossId || ''"
    />
  </div>
</template>

<script lang="ts" setup name="DisputeMainDetail">
import { computed, getCurrentInstance, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Document } from '@element-plus/icons-vue';
import { BackBar } from '@trustspace/components';
import { getProductPublicityObjectionDetail } from '@/api/dataResource/productDispute';
import type { ProductPublicityObjectionFileVo, ProductPublicityObjectionVo } from '@/api/dataResource/productDispute/types';
import FileViewer from '@/components/FileViewer/index.vue';

interface ReviewResult {
  resultTitle: string;
  resultType: string;
  handleDesc: string;
  handleTime: string;
}

const route = useRoute();
const objectionId = computed(() => String(route.params.id || ''));
const loading = ref(false);
const detail = ref<ProductPublicityObjectionVo>({});
const previewVisible = ref(false);
const previewFile = ref<ProductPublicityObjectionFileVo | null>(null);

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

const disputeContent = computed(() => ({
  description: detail.value.objectionContent || '无',
  evidenceFiles: detail.value.evidenceOssIdsList || []
}));

const hasPreviewFile = (file: ProductPublicityObjectionFileVo) => Boolean(file.fileUrl || file.ossId);

const previewEvidenceFile = (file: ProductPublicityObjectionFileVo) => {
  if (!hasPreviewFile(file)) {
    ElMessage.info('暂无文件预览');
    return;
  }
  previewFile.value = file;
  previewVisible.value = true;
};

/**
 * 查看页只展示当前异议的处理结果，因此结果区最多一条。
 */
const reviewResults = computed<ReviewResult[]>(() => {
  if (!detail.value.handleStatus || detail.value.handleStatus === 'SUBMITTED') {
    return [];
  }

  return [
    {
      resultTitle: detail.value.handleStatus === 'VALID' ? '审定结果：异议有效 — 登记撤销' : '审定结果：异议无效 — 登记继续有效',
      resultType: detail.value.handleStatus === 'VALID' ? 'valid' : 'invalid',
      handleDesc: detail.value.handleOpinion || '无',
      handleTime: detail.value.handleTime || '无'
    }
  ];
});

const loadDetail = async () => {
  if (!objectionId.value) {
    return;
  }
  loading.value = true;
  try {
    const res = await getProductPublicityObjectionDetail({ objectionId: objectionId.value });
    detail.value = res.data || {};
  } finally {
    loading.value = false;
  }
};

loadDetail();
</script>

<style lang="scss" scoped>
.card-title.invalid {
  color: #44ba09 !important;
}

.card-title.valid {
  color: #e33c64 !important;
}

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

.evidence-file-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.file-icon {
  margin-right: 4px;
  vertical-align: -2px;
}

:deep(.evidence-file-link) {
  color: #177fff;
  padding: 0;

  &:hover,
  &:focus {
    color: #177fff;
  }
}

:deep(.evidence-preview-link) {
  padding: 0;
}
</style>
