<!--
  标题：      PublicHallDetail.vue
  功能：      公示大厅 - 详情
-->
<template>
  <div class="hall-detail">
    <div class="hall-detail__inner">
      <!-- <button type="button" class="hall-detail__back" @click="emit('back')">
        <el-icon><ArrowLeft /></el-icon>
        返回
      </button> -->

      <div class="hall-detail__card">
        <div class="hall-detail__title">
          <span class="hall-detail__title-bar" />
          <span>基本信息</span>
        </div>

        <dl class="hall-detail__list">
          <div class="hall-detail__row">
            <dt>数据资源名称</dt>
            <dd>{{ data.title }}</dd>
          </div>
          <div class="hall-detail__row">
            <dt>公示期</dt>
            <dd>{{ data.periodStart }} 至 {{ data.periodEnd }}</dd>
          </div>
          <div class="hall-detail__row">
            <dt>数据描述</dt>
            <dd>{{ data.description }}</dd>
          </div>
          <div class="hall-detail__row">
            <dt>数据持有方</dt>
            <dd>{{ data.dataHolder }}</dd>
          </div>
          <div class="hall-detail__row">
            <dt>所属行业</dt>
            <dd>{{ industryLabel(data.industryCode, data.industryText) }}</dd>
          </div>
          <div class="hall-detail__row">
            <dt>数据用途</dt>
            <dd>{{ data.dataUsage }}</dd>
          </div>
        </dl>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="PublicHallDetail">
import { getCurrentInstance, toRefs } from 'vue';
import type { PublicHallItem } from '@/api/dataProperty/publicHall';

defineProps<{
  data: PublicHallItem;
}>();

defineEmits<{
  back: [];
}>();

const { proxy } = getCurrentInstance() as any;
const { trade_industry_cat } = toRefs<any>(proxy?.useDict('trade_industry_cat'));

const industryLabel = (value?: string | number, text?: string) => {
  if (text) return text;
  if (value === undefined || value === null || value === '') return '无';
  const hit = (trade_industry_cat.value || []).find((item: DictDataOption) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};
</script>

<style lang="scss" scoped>
.hall-detail {
  box-sizing: border-box;
  width: 100%;
  padding: 20px 0 300px;
  background: #f5f8fd;
}

.hall-detail__inner {
  width: 858px;
  max-width: calc(100% - 48px);
  margin: 0 auto;
}

.hall-detail__back {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 24px;
  padding: 0;
  border: none;
  background: transparent;
  color: #606266;
  font-size: 14px;
  line-height: 22px;
  cursor: pointer;
  transition: color 0.2s ease;

  &:hover {
    color: #177fff;
  }
}

.hall-detail__card {
  box-sizing: border-box;
  width: 100%;
  min-height: 377px;
  padding: 25px;
  border-radius: 8px;
  background: #ffffff;
}

.hall-detail__title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 32px;
  font-family: Alibaba PuHuiTi 3.0, Alibaba PuHuiTi 30;
  font-size: 20px;
  font-weight: 500;
  color: #000000;
  line-height: 27px;
}

.hall-detail__title-bar {
  flex-shrink: 0;
  width: 3px;
  height: 22px;
  border-radius: 0;
  background: #177fff;
}

.hall-detail__list {
  margin: 0;
}

.hall-detail__row {
  display: flex;
  gap: 24px;
  margin-bottom: 20px;
  font-size: 16px;
  line-height: 22px;

  &:last-child {
    margin-bottom: 0;
  }

  dt {
    flex-shrink: 0;
    font-family: Alibaba PuHuiTi 3.0, Alibaba PuHuiTi 30;
    font-weight: normal;
    width: 140px;
    font-size: 14px;
    color: #404040;
    line-height: 24px;
    text-align: left;
    font-style: normal;
    text-transform: none;
  }

  dd {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-family: Alibaba PuHuiTi 3.0, Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 14px;
    color: #262626;
    line-height: 24px;
    text-align: left;
    font-style: normal;
    text-transform: none;
  }
}

</style>
