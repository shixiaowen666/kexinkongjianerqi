<!--
  标题：      detail/index.vue
  功能：      租户运营管理详情
  说明：      租户详情布局对齐数商运营详情，仅展示摘要与基本信息
  当前版本：   1.2
  开发信息：   Created by anran 2026-08-04
  修改记录：
  修改人：        anran
  修改时间：      2026-08-04
  修改内容：      拆分基础信息、用户管理和编辑用户弹窗组件
  修改人：        姚磊
  修改时间：      2026-10-11
  修改内容：      隐藏用户管理，取消基本信息页签，布局对齐数商运营详情
  修改人：        沈鑫
  修改时间：      2026-11-17
  修改内容：      状态改为展示 businessIdentityList 业务身份标签（identityName，status 0-正常 1-禁用），标签样式对齐列表页
-->
<template>
  <div v-hasPermi="['tenant:operation:info']" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="goBack" />
      <div class="tenant-summary-card">
        <div class="tenant-title">{{ formatValue(detail.displayName) }}</div>
        <div class="tenant-summary">
          <span
            ><span class="summary-label">租户ID：</span><span class="summary-value">{{ formatValue(detail.tenantId) }}</span></span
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
            ><span class="summary-label">入驻时间：</span><span class="summary-value">{{ formatValue(detail.submitTime) }}</span></span
          >
        </div>
      </div>

      <div class="detail-card">
        <BasicInfoTab :detail="detail" />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="TenantOperationsDetail">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getTenantOperationDetail, type TenantOperationDetailVo } from '@/api/dataTrade/tenantOperations';
import BasicInfoTab from '../components/BasicInfoTab.vue';
import { BackBar } from '@trustspace/components';

const route = useRoute();
const router = useRouter();
const loading = ref(false);
type TenantDetail = TenantOperationDetailVo;
// 详情数据使用响应式对象承接，便于接口返回后整体覆盖。
const detail = reactive<TenantDetail>({
  tenantId: 0,
  subjectCategory: '',
  displayName: '',
  certNo: '',
  identityId: '',
  certText: '',
  submitTime: '',
  status: ''
});

const subjectCategoryLabelMap: Record<string, string> = {
  '0': '个人',
  '1': '法人或其他组织'
};

/** 详情页统一处理接口空值。 */
const formatValue = (value: unknown) => {
  return value === undefined || value === null || value === '' ? '无' : value;
};

// 主体类型文案按后端真实枚举值直接转义。
const subjectCategoryLabel = computed(() => subjectCategoryLabelMap[detail.subjectCategory] || '无');

/**
 * 业务身份状态标签：status 0-正常（蓝色标签），1-禁用（灰色标签），样式对齐列表页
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

/** 根据路由中的 tenantId 获取详情 */
const getDetail = async () => {
  const tenantId = String(route.query.tenantId || route.query.id || '');
  if (!tenantId) return;

  loading.value = true;
  try {
    const response = await getTenantOperationDetail({ tenantId });
    Object.assign(detail, response.data);
  } finally {
    loading.value = false;
  }
};

/** 返回上一级；无历史记录时兜底回列表页 */
const goBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }
  router.push('/tenantoperations');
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

/* 业务身份状态标签，样式对齐列表页 biz-status-tag */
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

/* 禁用态灰色标签，颜色与列表页保持一致 */
.biz-status-tag--disabled {
  background: #ebebeb;
  color: #999999;
}
</style>
