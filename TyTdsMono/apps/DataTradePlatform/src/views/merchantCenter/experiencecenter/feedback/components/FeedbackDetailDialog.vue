<!--
  标题：      FeedbackDetailDialog.vue
  功能：      体验产品反馈详情弹窗
  说明：      按评论 ID 查询并展示体验产品反馈详情
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-21
  修改记录：
  修改人：        anran
  - 2026-08-21：接入体验产品反馈详情真实接口，删除本地 mock 类型依赖
-->
<template>
  <el-dialog v-model="visible" title="评价详情" width="620px" align-center :close-on-click-modal="false" class="feedback-detail-dialog">
    <section v-if="feedback" v-loading="loading" class="detail-content">
      <div class="rating-row">
        <span class="detail-label">用户评分</span>
        <el-rate :model-value="feedback.grade ?? 0" :max="5" disabled :colors="['#fd7031', '#fd7031', '#fd7031']" />
        <span class="score-text">{{ feedback.grade ?? 0 }}分{{ feedback.gradeDesc ? `（${feedback.gradeDesc}）` : '' }}</span>
      </div>

      <div class="feedback-card">
        <p>{{ feedback.content }}</p>
        <div class="feedback-meta">
          <span><img src="@/assets/images/Icons_person.png" class="meta-icon" />用户：{{ feedback.buyerName || '-' }}</span>
          <span><img src="@/assets/images/Icons_clock.png" class="meta-icon" />提交时间：{{ feedback.commentTime || '-' }}</span>
        </div>
      </div>

      <div class="related-title"><img src="@/assets/images/Group_121.png" class="title-icon" />关联产品</div>
      <div class="product-card">
        <div class="product-main">
          <strong>{{ feedback.productName }}</strong>
          <span>{{ providerText }}</span>
        </div>
        <div class="product-meta">
          <span><img src="@/assets/images/briefcase-fill.png" class="meta-icon" />体验次数：{{ feedback.experienceCount?.toLocaleString() ?? '-' }}次</span>
          <span><img src="@/assets/images/heart-fill.png" class="meta-icon" />评分：{{ feedback.rating ?? '-' }}</span>
          <span><img src="@/assets/images/Icons_clock.png" class="meta-icon" />首次上架时间：{{ feedback.listingTime || '-' }}</span>
        </div>
      </div>
    </section>
    <template #footer>
      <el-button type="primary" @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="FeedbackDetailDialog">
import { computed, getCurrentInstance, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { getMerchantFeedbackDetail, type FeedbackDetailVo } from '@/api/merchantCenter/feedback';
import { getDictLabel } from '@/utils/dict';

/** 控制详情弹窗显示。 */
const visible = ref(false);
/** 当前详情数据，直接使用接口返回字段。 */
const feedback = ref<FeedbackDetailVo>();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 产品类型字典。 */
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
/** 数据商名称与产品类型组合文案。 */
const providerText = computed(() => {
  const provider = feedback.value?.dataProvider || '-';
  const typeText = feedback.value?.productType ? getDictLabel(feedback.value.productType, product_type.value) : '';
  return typeText ? `${provider}（${typeText}）` : provider;
});
/** 详情接口请求加载状态。 */
const loading = ref(false);

/** 按评论 ID 查询并展示反馈详情。 */
const open = async (commentId: string | number) => {
  visible.value = true;
  loading.value = true;
  try {
    const response = await getMerchantFeedbackDetail(commentId);
    feedback.value = response.data;
  } finally {
    loading.value = false;
  }
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.detail-content {
  color: #30343b;
}
.rating-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}
.detail-label {
  color: #4e5969;
  font-size: 14px;
}
.rating-row :deep(.el-rate__icon) {
  margin-right: 3px;
}
.score-text {
  color: #4e5969;
  font-size: 14px;
}
.feedback-card,
.product-card {
  overflow: hidden;
  background: #f7f9fc;
  border-radius: 4px;
}
.feedback-card p {
  min-height: 64px;
  margin: 0;
  padding: 14px 16px;
  line-height: 24px;
}
.feedback-meta,
.product-meta {
  padding: 10px 16px;
  color: #7a8494;
  font-size: 14px;
  border-top: 1px solid #e9edf2;
}
.feedback-meta {
  display: flex;
  align-items: center;
  gap: 20px;
}
.feedback-meta span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: 0;
}
.feedback-meta .meta-icon,
.product-meta .meta-icon {
  width: 12px;
  height: 12px;
}
.product-meta {
  display: flex;
  align-items: center;
}
.product-meta span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  margin-left: 20px;
}
.product-meta span:first-child {
  margin-left: 0;
}
.related-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 24px 0 12px;
  color: #30343b;
  font-size: 16px;
  font-weight: 600;
}
.related-title .title-icon {
  width: 18px;
  height: 18px;
}
.product-main {
  display: flex;
  align-items: center;
  gap: 55px;
  padding: 14px 16px;
}
.product-main strong {
  flex: 0 0 221px;
  min-width: 0;
  overflow: hidden;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.product-main span {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: #7a8494;
  font-size: 14px;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.feedback-detail-dialog :deep(.el-dialog__title) {
  &::before {
    display: none;
  }
}
.feedback-detail-dialog :deep(.el-dialog__footer) {
  text-align: center;
}
.feedback-detail-dialog :deep(.el-button) {
  min-width: 72px;
}
</style>
