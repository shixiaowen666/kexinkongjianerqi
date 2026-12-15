<!--
  标题：      detail/index.vue
  功能：      数商运营管理详情
  说明：      展示数商主体信息、业务身份状态及基础信息
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-12
  修改记录：
  修改人：        anran
  修改时间：      2026-08-12
  修改内容：      接入数商详情接口并按业务状态展示状态标签
  修改人：        沈鑫
  修改时间：      2026-11-17
  修改内容：      状态改为展示 businessIdentityList 业务身份标签（identityName，status 0-正常 1-禁用），标签样式对齐租户运营详情页
-->
<template>
  <div v-hasPermi="['merchant:operation:info']" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="goBack" />
      <div class="tenant-summary-card">
        <div class="tenant-title">{{ detail.displayName || '无' }}</div>
        <div class="tenant-summary">
          <span
            ><span class="summary-label">租户ID：</span><span class="summary-value">{{ detail.tenantId || '无' }}</span></span
          >
          <span
            ><span class="summary-label">主体类型：</span><span class="summary-value">{{ subjectCategoryLabel }}</span></span
          >
          <span
            ><span class="summary-label">状态：</span
            ><template v-if="businessIdentityTags.length"
              ><span
                v-for="tag in businessIdentityTags"
                :key="tag.key"
                class="biz-status-tag"
                :class="{ 'biz-status-tag--disabled': tag.disabled }"
                >{{ tag.label }}</span
              ></template
            ><template v-else><span class="summary-value">无</span></template></span
          >
          <span
            ><span class="summary-label">入驻时间：</span><span class="summary-value">{{ detail.submitTime || '无' }}</span></span
          >
        </div>
      </div>

      <div class="detail-card">
        <BasicInfoTab :detail="detail" />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="DrivenOperationsDetail">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getDrivenOperationDetail, type MerchantBizDetailVO } from '@/api/dataTrade/drivenOperations';
import type { TenantOperationDetailVo } from '@/api/dataTrade/tenantOperations';
import BasicInfoTab from '../../tenantoperations/components/BasicInfoTab.vue';
import { BackBar } from '@trustspace/components';

/** 当前路由，用于获取数商标识。 */
const route = useRoute();
/** 路由实例，用于返回列表页。 */
const router = useRouter();
/** 详情接口加载状态。 */
const loading = ref(false);
/** 数商详情展示数据，在租户详情字段基础上扩展业务状态字段。 */
type DrivenOperationDetail = TenantOperationDetailVo & {
  bizStatus?: string;
  bizStatusText?: string;
};

/** 数商详情响应式数据。 */
const detail = reactive<DrivenOperationDetail>({
  tenantId: 0,
  subjectCategory: '',
  displayName: '',
  certNo: '',
  identityId: '',
  certText: '',
  submitTime: '',
  status: ''
});

/** 主体类型值与展示文案映射。 */
const subjectCategoryLabelMap: Record<string, string> = {
  '0': '个人',
  '1': '法人或其他组织'
};

/** 当前主体类型展示文案。 */
const subjectCategoryLabel = computed(() => subjectCategoryLabelMap[detail.subjectCategory] || '无');

/**
 * 业务身份状态标签：status 0-正常（蓝色标签），1-禁用（灰色标签），样式对齐租户运营详情页
 * key 取 roleId/identityType 组合，保证 v-for 渲染稳定
 */
const businessIdentityTags = computed(() => {
  const list = detail.businessIdentityList || [];
  return list
    .filter((item) => item.identityName)
    .map((item, index) => ({
      key: `${item.roleId ?? item.identityType ?? ''}-${index}`,
      label: `${String(item.identityName)}(${String(item.status) === '0' ? '正常' : '禁用'})`,
      // status: 0-正常，1-禁用（其他值按禁用兜底展示）
      disabled: String(item.status) === '0' ? false : true
    }));
});

/** 根据路由 merchantId 获取数商详情。 */
const getDetail = async () => {
  const merchantId = String(route.query.merchantId || '');
  if (!merchantId) return;

  loading.value = true;
  try {
    const response = await getDrivenOperationDetail({ merchantId });
    Object.assign(detail, response.data as MerchantBizDetailVO as DrivenOperationDetail);
  } finally {
    loading.value = false;
  }
};

/** 返回上一级；无历史记录时兜底回数商运营列表页。 */
const goBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }
  router.push('/drivenoperations');
};

onMounted(getDetail);
</script>

<style lang="scss" scoped>
.tenant-summary-card {
  margin-bottom: 12px;
  padding: 12px 32px;
  border-radius: 8px;
  background: #fff;
}

.tenant-title {
  color: #404040;
  font-size: 14px;
  font-weight: 600;
  line-height: 26px;
}

.tenant-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 6px;
  font-size: 14px;
  line-height: 22px;
}

.summary-label {
  color: #404040;
  font-weight: 400;
}

.summary-value {
  color: #262626;
  font-weight: 600;
}

/* 业务身份状态标签，样式对齐租户运营详情页 biz-status-tag */
.biz-status-tag {
  background: rgba(23, 127, 255, 0.1) !important;
  color: #177fff;
  margin-left: 10px;

  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  height: 24px;
  padding: 0 8px;
  border-radius: 3px;
  font-size: 12px;
  line-height: 18px;
  font-weight: 400;
  white-space: nowrap;
  vertical-align: middle;
}

/* 禁用态灰色标签，颜色与租户运营详情页保持一致 */
.biz-status-tag--disabled {
  background: #ebebeb;
  color: #999999;
}
</style>
