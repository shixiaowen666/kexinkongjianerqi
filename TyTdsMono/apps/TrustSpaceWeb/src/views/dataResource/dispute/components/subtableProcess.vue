<!--
  标题：      subtableProcess.vue
  功能：      数据资源公示异议处理页
  说明：      展示待处理异议详情，并提交审定（有效/无效）
  当前版本：   1.2
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-06-24
  修改内容：      审定按钮接入 ReviewConfirmDialog 确认弹窗，调整底部按钮顺序
  修改人：        郭旭东
  修改时间：      2026-07-20
  修改内容：      联调异议详情与 PUT /resource-publicity/objections/handle
    -  2026-09-15：空值展示由“-”改为“无”
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      处理状态改用字典 data_resource_publicity_objection_status 渲染（dict-tag），移除本地圆点配色
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="$router.back()" />

      <div class="detail-card">
        <!-- 被异议的数据资源 -->
        <div class="card-title">被异议的数据资源</div>
        <div class="info-card">
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">资源名称：</span>
              <span class="info-value">{{ publicity.resourceName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源标识码：</span>
              <span class="info-value">{{ publicity.resourceNo || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源持有人：</span>
              <span class="info-value">{{ publicity.resourceOwner || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <span class="info-value">
                <dict-tag :options="data_resource_publicity_status" :value="publicity.status" />
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">发布时间：</span>
              <span class="info-value">{{ publicity.publishAt || '无' }}</span>
            </div>
          </div>
        </div>

        <!-- 异议申请人信息 -->
        <div class="card-title">异议申请人信息</div>
        <div class="info-card">
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">申请人：</span>
              <span class="info-value">{{ objection.objectorName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">联系电话：</span>
              <span class="info-value">{{ objection.contactPhone || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ objection.submitTime || '无' }}</span>
            </div>
          </div>
        </div>

        <!-- 异议说明 -->
        <div class="card-title">异议说明与证据材料</div>
        <div class="info-card">
          <div class="info-grid">
            <div class="info-item2">
              <span class="info-label">异议内容：</span>
              <span class="info-value">{{ objection.objectionContent || '无' }}</span>
            </div>
            <div class="info-item2">
              <span class="info-label">处理状态：</span>
              <span class="info-value">
                <dict-tag :options="data_resource_publicity_objection_status" :value="objection.handleStatus" />
              </span>
            </div>
          </div>
        </div>

        <!-- 审定操作栏 -->
        <div class="info-card">
          <div class="action-bar">
            <el-button type="primary" plain :loading="submitLoading" @click="handleValid">审定有效（撤销登记）</el-button>
            <el-button type="primary" class="action-btn" :loading="submitLoading" @click="handleInvalid">审定无效（保留登记）</el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- 审核确认弹窗 -->
    <review-confirm-dialog ref="reviewDialogRef" v-model="reviewDialogVisible" :loading="submitLoading" @confirm="handleReviewConfirm" />
  </div>
</template>

<script lang="ts" setup name="DisputeSubtableProcess">
import { reactive, ref, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { BackBar } from '@trustspace/components';
import { ElMessage } from 'element-plus';
import ReviewConfirmDialog from './reviewConfirmDialog.vue';
import type { ReviewConfirmForm } from './reviewConfirmDialog.vue';
import { getResourcePublicity, getResourcePublicityObjection, handleResourcePublicityObjections } from '@/api/dataResource/dispute';
import type { ResourcePublicityObjectionVO, ResourcePublicityVO } from '@/api/dataResource/dispute/types';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_publicity_status, data_resource_publicity_objection_status } = toRefs<any>(
  proxy?.useDict('data_resource_publicity_status', 'data_resource_publicity_objection_status')
);

const loading = ref(false);
const submitLoading = ref(false);
const objection = reactive<ResourcePublicityObjectionVO>({});
const publicity = reactive<ResourcePublicityVO>({});
const reviewDialogVisible = ref(false);
const reviewDialogRef = ref<InstanceType<typeof ReviewConfirmDialog>>();

// ========== 打开审定确认 ==========
/** 打开审定有效确认（handleStatus=1） */
const handleValid = () => {
  reviewDialogRef.value?.open('1');
};

/** 打开审定无效确认（handleStatus=2） */
const handleInvalid = () => {
  reviewDialogRef.value?.open('2');
};

// ========== 提交审定 ==========
/** 提交审定 */
const handleReviewConfirm = async (form: ReviewConfirmForm) => {
  if (objection.objectionId == null) {
    ElMessage.warning('异议信息不存在');
    return;
  }

  submitLoading.value = true;
  try {
    await handleResourcePublicityObjections({
      objectionIds: [String(objection.objectionId)],
      handleStatus: form.handleStatus,
      handleOpinion: form.handleOpinion
    });
    ElMessage.success('处理成功');
    reviewDialogRef.value?.close();
    router.back();
  } catch (err) {
    console.error('异议处理失败：', err);
  } finally {
    submitLoading.value = false;
  }
};

// ========== 详情加载 ==========
/** 加载异议详情（含关联公示信息） */
const loadDetail = async () => {
  const objectionId = (route.query.objectionId || route.params.id) as string;
  if (!objectionId) return;

  loading.value = true;
  try {
    const res = await getResourcePublicityObjection(objectionId);
    Object.keys(objection).forEach((key) => delete (objection as Record<string, any>)[key]);
    Object.assign(objection, res.data || {});

    if (objection.publicityId != null && objection.publicityId !== '') {
      const pubRes = await getResourcePublicity(String(objection.publicityId));
      Object.keys(publicity).forEach((key) => delete (publicity as Record<string, any>)[key]);
      Object.assign(publicity, pubRes.data || {});
    }
  } catch (err) {
    console.error('异议处理页加载失败：', err);
  } finally {
    loading.value = false;
  }
};

// ========== 生命周期 ==========
onMounted(() => {
  loadDetail();
});
</script>

<style lang="scss" scoped>
.info-item2 {
  grid-column: 1 / -1;
  display: flex;
  align-items: flex-start;
  min-width: 0;
}

.status-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 8px;
  vertical-align: middle;
  border-radius: 50%;
}
.status-dot-0 {
  background: #409eff;
}
.status-dot-1 {
  background: #67c23a;
}
.status-dot-2 {
  background: #f56c6c;
}
.status-dot-3 {
  background: #909399;
}
.status-text-0 {
  color: #409eff;
}
.status-text-1 {
  color: #67c23a;
}
.status-text-2 {
  color: #f56c6c;
}
.status-text-3 {
  color: #909399;
}

.action-bar {
  display: flex;
  justify-content: center;
}
</style>
