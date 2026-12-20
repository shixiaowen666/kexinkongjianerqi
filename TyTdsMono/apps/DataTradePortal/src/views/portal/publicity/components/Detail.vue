<!--
  标题: detail.vue
  功能: 公示详情页面（公示入口）
  说明: 通过路由参数 id 查询公示数据详情
  当前版本: 1.0
  开发信息: Created by 李春雷 2026-07-22
  修改记录：
  修改人：       沈鑫
  -  2026-12-15：浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
-->
<template>
  <div class="publicity-detail-page" v-loading="loading">
    <div class="detail-section">
      <el-button type="primary" link class="order-back" @click="() => router.back()">
        <el-icon class="order-back__icon"><Back /></el-icon>
        <span class="order-back__text">返回</span>
      </el-button>
      <div class="section-title">基础信息</div>
      <div class="info-panel">
        <div class="info-row">
          <span class="info-label">数据资源名称</span>
          <span class="info-value">{{ detail.name }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">公示期</span>
          <span class="info-value">{{ detail.publicityPeriod }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">资源描述</span>
          <span class="info-value">{{
            detail.description || '该数据集涵盖相关领域的核心数据，经过严格的质量审核和脱敏处理，可用于数据分析、模型训练等场景。'
          }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">数据来源</span>
          <span class="info-value">{{ detail.dataSourceName }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">数据持有方</span>
          <span class="info-value">{{ detail.holder }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">所属行业</span>
          <span class="info-value">{{ detail.industryName || '信息技术' }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Back } from '@element-plus/icons-vue';
import { getResourceDetail, getProductDetail } from '@/api/portal/publicity';

const route = useRoute();
const router = useRouter();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_data_source } = toRefs<any>(proxy?.useDict('data_resource_data_source'));

interface PublicityDetail {
  name: string;
  holder: string;
  publicityPeriod: string;
  description?: string;
  industryName?: string;
  dataSourceName?: string;
}

const detail = reactive<Partial<PublicityDetail>>({});
const loading = ref(false);

onMounted(() => {
  getDetail();
});

const getDetail = async () => {
  const id = (route.params.id as string) || '';
  const type = (route.query.type as string) || 'dataResource';
  if (!id) return;

  loading.value = true;
  try {
    const isResource = type === 'dataResource';
    const res = isResource ? await getResourceDetail(id) : await getProductDetail(id);

    const data = (res as any).data;
    if (data) {
      const startAt = data.publicityStartAt || '';
      const endAt = data.publicityEndAt || '';
      const dataSourceLabel = data_resource_data_source.value?.find((item: DictDataOption) => item.value === data.dataSource)?.label || '';
      Object.assign(detail, {
        name: isResource ? data.resourceName : data.productName,
        holder: isResource ? data.resourceOwner : data.providerName,
        publicityPeriod: startAt && endAt ? `${startAt} 至 ${endAt}` : startAt || endAt || '',
        description: data.resourceAbstract || '',
        industryName: data.industryName || '',
        dataSourceName: dataSourceLabel
      });
    }
  } finally {
    loading.value = false;
  }
};
</script>

<style lang="scss" scoped>
.publicity-detail-page {
  background: #f8f5fe;
  min-height: calc(100vh - 70px);
  padding: 24px 0;
}

.section-title {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 20px;
  color: #000000;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  border-left: 3px solid var(--el-color-primary);
  padding-left: 10px;
  margin-left: 3px;
  margin-bottom: 20px;
  &::before {
    display: none;
  }
}

.detail-section {
  width: 856px;
  margin: 0 auto 24px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: #fff;
  padding-left: 19px;
  padding-top: 24px;
  padding-bottom: 34px;
}

.order-back {
  margin-bottom: 18px;
  padding: 0;
  color: #262626;
  font-size: 14px;

  &__icon {
    margin-right: 4px;
    font-size: 14px;
  }

  &__text {
    line-height: 20px;
  }
}
.info-panel {
  padding: 0;
}

.info-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 16px;
  gap: 24px 0px;
  &:last-child {
    margin-bottom: 0;
  }
}

.info-label {
  flex-shrink: 0;
  width: 140px;
  font-size: 14px;
  color: #404040;
  line-height: 24px;
  text-align: left;
  padding-right: 12px;
}

.info-value {
  flex: 1;
  font-size: 14px;
  color: var(--table-header-text-color);
  line-height: 24px;
  word-break: break-all;
}
</style>
