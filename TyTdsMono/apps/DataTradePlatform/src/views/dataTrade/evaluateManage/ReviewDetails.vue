<!--
  标题：         ReviewDetails.vue
  功能：         评价详情弹框
  当前版本：     1.1
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：     2026-07-13  姚磊  接口联调

 -->

<template>
  <el-dialog v-model="dialogVisible" class="review-details-dialog" title="评价详情" width="560px" align-center :close-on-click-modal="false">
    <div v-loading="loading" class="review-content">
      <div class="form-row">
        <span class="form-label">关联订单</span>
        <span class="form-value">{{ formatDetailCell(reviewData.productNo) }}</span>
      </div>
      <div class="form-row">
        <span class="form-label">产品名称</span>
        <span class="form-value">{{ formatDetailCell(reviewData.productName) }}</span>
      </div>
      <div class="form-row">
        <span class="form-label">提供方</span>
        <span class="form-value">{{ formatDetailCell(reviewData.dataProvider) }}</span>
      </div>
      <div class="form-row form-row--score">
        <span class="form-label">评分</span>
        <div class="form-value score-row">
          <el-rate v-model="reviewData.score" disabled :colors="['#FF9900', '#FF9900', '#FF9900']" void-color="#C0C4CC" :max="5" />
          <span v-if="!loading" class="score-text">{{ reviewData.score }} 分（{{ reviewData.gradeDesc }}）</span>
        </div>
      </div>
      <div class="form-row">
        <span class="form-label">使用方</span>
        <span class="form-value">{{ formatDetailCell(reviewData.user) }}</span>
      </div>
      <div class="form-row form-row--content">
        <span class="form-label">评价内容</span>
        <div class="form-value content-box">
          {{ formatDetailCell(reviewData.content) }}
        </div>
      </div>
      <div class="form-row">
        <span class="form-label">评价状态</span>
        <span class="form-value"><dict-tag :options="evaluate_show_status" :value="reviewData.status" /></span>
      </div>
      <div class="form-row">
        <span class="form-label">评价时间</span>
        <span class="form-value">{{ formatDetailCell(reviewData.commentTime) }}</span>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer-close">
        <el-button type="primary" @click="handleClose">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="MerchantReviewDetails">
import { getComment } from '@/api/userCenter/evaluateManage';

interface ReviewData {
  id: number | string;
  productNo: string;
  productName: string;
  dataProvider: string;
  /** 使用方名称 */
  user: string;
  score: number;
  gradeDesc: string;
  content: string;
  /** 评价状态：0-隐藏，1-发布 */
  status: number;
  commentTime: string;
}

const dialogVisible = ref(false);
const loading = ref(false);
const reviewData = ref<ReviewData>({
  id: 0,
  productNo: '',
  productName: '',
  dataProvider: '',
  user: '',
  score: 0,
  gradeDesc: '',
  content: '',
  status: 1,
  commentTime: ''
});

const mapDetail = (item: Record<string, any>): ReviewData => ({
  id: item.id ?? item.commentId,
  productNo: item.productNo ?? '',
  productName: item.productName ?? '',
  dataProvider: item.dataProvider ?? '',
  user: item.user ?? '',
  score: Number(item.score ?? item.grade ?? 0),
  gradeDesc: item.gradeDesc ?? '',
  content: item.content ?? item.commentContent ?? '',
  status: Number(item.status ?? 1),
  commentTime: item.commentTime ?? item.evaluateTime ?? item.createTime ?? ''
});

/** 评价显示状态字典（0 隐藏 / 1 展示） */
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { evaluate_show_status } = toRefs<any>(proxy?.useDict('evaluate_show_status'));

/** 空值占位文本（详情字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 详情文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

/** 详情加载期间不展示「无」，避免接口请求时先看到空值占位 */
const formatDetailCell = (value?: string | number | null) => {
  if (loading.value) return '';
  return formatCell(value);
};

const open = async (row: { id: number | string }) => {
  dialogVisible.value = true;
  loading.value = true;
  try {
    const res = await getComment(row.id);
    reviewData.value = mapDetail(res.data ?? res);
  } catch (err) {
    console.error('详情请求失败：', err);
    dialogVisible.value = false;
  } finally {
    loading.value = false;
  }
};

const handleClose = () => {
  dialogVisible.value = false;
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.review-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

:deep(.review-details-dialog .el-dialog__body) .form-row {
  align-items: center;
}

.form-row {
  display: flex;
  align-items: center;

  .form-label {
    width: 100px;
    min-width: 100px;
    flex-shrink: 0;
    padding-right: 12px;
    box-sizing: border-box;
    text-align: right;
    font-size: 14px;
    font-weight: 600;
    color: #606266;
    line-height: 22px;
  }

  .form-value {
    flex: 1;
    min-width: 0;
    font-size: 14px;
    color: #303133;
    word-break: break-all;
    line-height: 22px;
  }
}

.form-row--score,
.form-row--content {
  .form-label {
    align-self: center;
    padding-top: 4px;
  }
}

.score-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 24px;

  :deep(.el-rate) {
    display: flex;
    align-items: center;
    height: 24px;
  }

  :deep(.el-rate__icon) {
    font-size: 18px;
    margin-right: 2px;
  }

  .score-text {
    font-size: 14px;
    color: #303133;
    line-height: 24px;
  }
}

.content-box {
  padding: 12px 16px;
  background-color: #f5f7fa;
  border-radius: 4px;
  line-height: 22px;
}

:deep(.review-details-dialog .el-dialog__footer) {
  justify-content: flex-end !important;
}

.dialog-footer-close {
  display: flex;
  justify-content: flex-end;
  width: 100%;

  .el-button {
    min-width: 72px;
    height: 34px;
    border-radius: 2px;
  }
}
</style>
