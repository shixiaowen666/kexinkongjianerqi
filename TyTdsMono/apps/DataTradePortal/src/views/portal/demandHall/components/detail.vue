<!--
  标题：         index.vue
  功能：         需求详情页面
  说明：         [补充说明（如使用场景、注意事项等）]
  当前版本：     1.0
  创建信息：     Created by  黄斌斌 on 2026-06-27
  修改记录：
  修改人：        XXX
    -  2026-06-27：[修改内容]
    - [可继续添加多条记录]
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
    -  2026-12-16：需求概述限制最多两行超出省略，高度固定为两行（2 × 28.8px），与产品详情描述对齐；截止时间只保留年月日
    -  2026-12-17：下方详情信息区样式与产品详情对齐：各信息标题改为浅灰底圆角 + 左侧竖条（竖条 left 16px、标题 margin 20px 0），信息网格加 12px 内边距，行标签常规灰、值改加粗深灰并以省略号单行展示；详情信息区上边距由 24px 调为 6px（padding: 6px 24px 24px），与产品详情保持一致
 -->
<template>
  <div class="demand-detail">
    <div v-loading="loading" class="demand-detail__inner" element-loading-text="加载中...">
      <template v-if="demand">
        <article class="detail-header">
          <el-button type="primary" link class="order-back" @click="() => router.back()">
            <el-icon class="order-back__icon"><Back /></el-icon>
            <span class="order-back__text">返回</span>
          </el-button>
          <div class="detail-header__top-bar">
            <div class="detail-header__title-row">
              <div class="detail-header__title">{{ displayText(demand.demandTitle) }}</div>
              <span class="detail-header__badge">{{ demandStatusText }}</span>
            </div>
            <div class="detail-header__meta">
              <span>发布时间：{{ displayText(demand.createTime) }}</span>
              <span>{{ Number(demand.viewCount ?? 0) }}次浏览</span>
            </div>
          </div>

          <div class="detail-header__company">
            <img class="detail-header__company-icon" :src="titleIcon" alt="" />
            <span class="detail-header__company-name">{{ displayText(demand.demandRequesterName) }}</span>
          </div>

          <p class="detail-header__desc">{{ displayText(demand.demandOverview) }}</p>

          <div class="detail-header__metrics">
            <div v-for="item in metrics" :key="item.label" class="metric-item">
              <span class="metric-item__icon" v-html="item.icon" />
              <div class="metric-item__text">
                <span class="metric-item__label">{{ item.label }}</span>
                <span class="metric-item__value">{{ item.value }}</span>
              </div>
            </div>
          </div>

          <div v-if="shouldShowResponseBtn" class="detail-header__actions">
            <button type="button" class="action-btn action-btn--primary" @click="handleRespond">响应需求</button>
          </div>
        </article>

        <section class="detail-section">
          <h2 class="detail-section__title">需求背景</h2>
          <p class="detail-section__text">{{ displayText(demand.demandBackground) }}</p>

          <h2 class="detail-section__title">需求详细描述</h2>
          <p class="detail-section__text">{{ displayText(demand.demandDescribe) }}</p>

          <h2 class="detail-section__title">需求方信息</h2>
          <div class="info-grid">
            <div class="info-row">
              <span class="info-row__label">需求方名称：</span>
              <span class="info-row__value">{{ displayText(demand.demandRequesterName) }}</span>
            </div>
            <div class="info-row">
              <span class="info-row__label">需求方联系人：</span>
              <span class="info-row__value">{{ displayText(demand.demandContactName) }}</span>
            </div>
            <div class="info-row">
              <span class="info-row__label">需求方电话：</span>
              <span class="info-row__value">{{ displayText(demand.demandContactPhone) }}</span>
            </div>
            <div class="info-row">
              <span class="info-row__label">需求方邮箱：</span>
              <span class="info-row__value">{{ displayText(demand.demandContactEmail) }}</span>
            </div>
            <div class="info-row">
              <span class="info-row__label">需求方地址：</span>
              <span class="info-row__value">{{ displayText(demand.demandContactAddress) }}</span>
            </div>
            <!-- <div class="info-row">
              <span class="info-row__label">其他：</span>
              <span class="info-row__value">{{ demand.demandRequesterName }}</span>
            </div> -->
          </div>
        </section>
      </template>
    </div>

    <demand-response-dialog ref="demandResponseDialogRef" @success="getData" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import titleIcon from '@/assets/images/titleIcon.png';
import moneyIconRaw from '@/assets/icons/svg/yusuan.svg?raw';
import timeIconRaw from '@/assets/icons/svg/jiezhishijian.svg?raw';
import serverIconRaw from '@/assets/icons/svg/renci.svg?raw';
import { getDemandDetail } from '@/api/portal/demandHall';
import { DemandItem } from '@/api/portal/demandHall/types';
import demandResponseDialog from './respond.vue';

interface MetricItem {
  label: string;
  value: string;
  icon: string;
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 需求状态
const { demand_status } = toRefs<any>(proxy?.useDict('demand_status'));
const route = useRoute();
const router = useRouter();
const loading = ref(true);
const demand = ref<DemandItem | null>(null);
const demandResponseDialogRef = ref<InstanceType<typeof demandResponseDialog>>();

/** 空值统一展示「无」 */
const displayText = (value?: string | number | null) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** 需求状态文案 */
const demandStatusText = computed(() => {
  const status = demand_status.value?.find((item: DictDataOption) => String(item.value) === String(demand.value?.demandStatus))?.label;
  return status || '未知';
});

const isBlank = (value?: string | number | null) => value === undefined || value === null || value === '';

const formatBudget = (item: DemandItem) => {
  const { demandBudgetMin: min, demandBudgetMax: max } = item;
  if (isBlank(min) && isBlank(max)) return '面议';
  if (isBlank(min)) return `¥${max}以内`;
  if (isBlank(max)) return `¥${min}以上`;
  return `¥${min}-${max}`;
};

/** 截止时间只保留年月日，兼容空格 / T 分隔的时间后缀，空值显示「长期有效」 */
const formatDeadline = (deadline: string) => {
  if (!deadline) return '长期有效';
  return String(deadline).trim().split(/[ T]/)[0];
};

const metrics = computed<MetricItem[]>(() => {
  if (!demand.value) {
    return [];
  }

  const item = demand.value;
  return [
    { label: '预算', value: formatBudget(item), icon: moneyIconRaw },
    { label: '截止时间', value: formatDeadline(item.demandDeadline), icon: timeIconRaw },
    { label: '响应人次', value: String(item.responseCount ?? 0), icon: serverIconRaw }
  ];
});

/**
 * 是否显示「响应需求」按钮
 * 依次判断：demandStatus → hasResponse → showResponseBtn
 */
const shouldShowResponseBtn = computed(() => {
  if (!demand.value) return false;
  if (Number(demand.value.demandStatus) === 1) return false;
  if (route.query.hasResponse === 'true') return false;
  if (route.query.showResponseBtn !== 'true') return false;
  return true;
});

// 响应需求
const handleRespond = () => {
  if (!demand.value?.demandId) return;
  demandResponseDialogRef.value?.open(demand.value.demandId);
};

// 获取需求详情
const getData = async () => {
  loading.value = true;
  try {
    const id = route.params.id as string;
    const res = (await getDemandDetail(id)) as { data: DemandItem };
    demand.value = res.data;
  } finally {
    loading.value = false;
  }
};

// 初始化
onMounted(() => {
  getData();
});
</script>

<style lang="scss" scoped>
.demand-detail {
  flex: 1;
  box-sizing: border-box;
  padding: 28px 24px 40px;
  background: #f8f5fe;
}

.demand-detail__inner {
  max-width: 1550px;
  margin: 0 auto;
  min-height: 400px;
}

.detail-header {
  padding: 24px;
  margin-bottom: 20px;
  border-radius: 12px;
  background: #ffffff;

  &__top-bar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24px;
    margin-bottom: 12px;
  }

  &__title-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
  }

  &__title {
    margin: 0;
    font-weight: 600;
    font-size: 28px;
    color: #262626;
    line-height: 1.4;
  }

  &__badge {
    padding: 4px 10px;
    border-radius: 4px;
    background: #ffeede;
    font-weight: 400;
    font-size: 12px;
    color: #ff8d1a;
    line-height: 1.4;
  }

  &__meta {
    display: flex;
    flex-shrink: 0;
    gap: 24px;
    font-size: 14px;
    color: #999999;
    line-height: 1.4;
    white-space: nowrap;
  }

  &__company {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
  }

  &__company-icon {
    width: 24px;
    height: 24px;
    border-radius: 4px;
    object-fit: cover;
  }

  &__company-name {
    font-weight: 500;
    font-size: 16px;
    color: #999999;
  }

  &__desc {
    margin: 0 0 20px;
    font-weight: 400;
    font-size: 16px;
    color: #404040;
    line-height: 1.8;
    /* 需求概述最多展示两行，超出省略；高度固定为两行（2 × 28.8px） */
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    height: 57.6px;
    overflow: hidden;
  }

  &__metrics {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 32px 24px;
    margin-bottom: 20px;
  }

  &__actions {
    display: flex;
    gap: 12px;
  }
}

.metric-item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;

    :deep(svg) {
      width: 36px;
      height: 36px;
    }
  }

  &__text {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  &__label {
    font-weight: 400;
    font-size: 14px;
    color: #999999;
    line-height: 1.4;
  }

  &__value {
    font-weight: 500;
    font-size: 16px;
    color: #262626;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.action-btn {
  height: 44px;
  padding: 0 32px;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
  background: #ffffff;
  font-weight: 500;
  font-size: 16px;
  color: #404040;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #7c32ae;
    color: #7c32ae;
  }

  &--primary {
    border-color: #7c32ae;
    background: #7c32ae;
    color: #ffffff;

    &:hover {
      background: #5629cb;
      border-color: #5629cb;
      color: #ffffff;
    }
  }
}

.detail-section {
  /* 上边距改为 6px，与产品详情信息区（padding: 6px 24px 24px）保持一致 */
  padding: 6px 24px 24px;
  border-radius: 12px;
  background: #ffffff;

  &__title {
    position: relative;
    margin: 20px 0;
    font-weight: 600;
    font-size: 20px;
    color: #262626;
    line-height: 1.4;
    /* 与产品详情信息标题一致：浅灰底、圆角、内部左侧竖条 */
    background: #fafafa;
    padding: 11px 30px;
    border-radius: 8px;

    &::before {
      content: '';
      position: absolute;
      left: 16px;
      top: 50%;
      transform: translateY(-50%);
      width: 4px;
      height: 18px;
      border-radius: 2px;
      background: #7c32ae;
    }
  }

  &__text {
    margin: 0;
    font-weight: 400;
    font-size: 14px;
    color: #404040;
    line-height: 1.8;
  }
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px 80px;
  padding: 12px;
}

.info-row {
  display: flex;
  align-items: center;
  gap: 8px;
  line-height: 1.5;
  min-width: 0;

  &__label {
    flex-shrink: 0;
    font-weight: 400;
    font-size: 14px;
    color: #262626;
  }

  &__value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
    font-size: 14px;
    color: #404040;
  }
}

@media (max-width: 992px) {
  .detail-header__top-bar {
    flex-direction: column;
    gap: 12px;
  }

  .info-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
}
</style>
