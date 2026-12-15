<!--
  标题：      detail/index.vue
  功能：      用户画像管理详情
  说明：      用户画像详情布局及基础信息、用户管理 Tab
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-04
  修改记录：
  修改人：        anran
  修改时间：      2026-08-04
  修改内容：      拆分基础信息、用户管理和编辑用户弹窗组件
  修改人：        沈鑫
  修改时间：      2026-11-09
  修改内容：      配合用户管理 Tab 分页固定底部：详情页改纵向 flex 占满视口，Tab 内容区撑满剩余高度（超长内容内部滚动）
  修改人：        yaolei
  修改时间：      2026-11-10
  修改内容：      状态为空时展示普通「无」文案，不渲染状态标签
-->
<template>
  <div v-hasPermi="['tenant:operation:info']" class="detail-page-layout">
    <div class="detail-page-body detail-page-body--user-persona">
      <BackBar @click="goBack" />
    <!-- 上方摘要：独立白卡片 -->
    <div class="tenant-summary-card">
      <div class="tenant-title">{{ detail.displayName || '无' }}</div>
      <div class="tenant-summary">
        <span class="summary-item"
          ><span class="summary-label">租户ID：</span><span class="summary-value">{{ detail.tenantId || '无' }}</span></span
        >
        <span class="summary-item"
          ><span class="summary-label">主体类型：</span><span class="summary-value">{{ subjectCategoryLabel }}</span></span
        >
        <span class="summary-item summary-status">
          <span class="summary-label">状态：</span>
          <!-- 状态与列表一致：bizStatus 码值 + biz_status 字典渲染 -->
          <dict-tag v-if="detail.bizStatus" :options="biz_status" :value="detail.bizStatus" />
          <span v-else class="summary-value">无</span>
        </span>
        <span class="summary-item"
          ><span class="summary-label">入驻时间：</span><span class="summary-value">{{ detail.submitTime || '无' }}</span></span
        >
      </div>
    </div>

    <!-- 下方 Tab + 内容：独立白卡片 -->
    <div class="detail-card">
      <el-tabs v-model="activeTab" class="detail-tabs">
        <el-tab-pane label="基本信息" name="basic">
          <BasicInfoTab :detail="detail" />
        </el-tab-pane>
        <el-tab-pane label="用户管理" name="users">
          <UserManagementTab :identity-id="detail.identityId" />
        </el-tab-pane>
      </el-tabs>
    </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="UserPersonaDetail">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getUserPersonaDetail, type TenantOperationDetailVo } from '@/api/dataTrade/userPersona';
import BasicInfoTab from '../components/BasicInfoTab.vue';
import UserManagementTab from '../components/UserManagementTab.vue';
import { BackBar } from '@trustspace/components';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 租户（业务）状态字典 biz_status：与列表页状态列一致 */
const { biz_status } = toRefs<any>(proxy?.useDict('biz_status'));

const route = useRoute();
const router = useRouter();
const activeTab = ref('basic');
const loading = ref(false);

/** 详情数据类型：在 VO 上显式扩展 bizStatus，供 biz_status 字典回显 */
type UserPersonaDetail = TenantOperationDetailVo & { bizStatus?: string };

// 详情数据使用响应式对象承接，便于接口返回后整体覆盖。
const detail = reactive<UserPersonaDetail>({
  tenantId: 0,
  subjectCategory: '',
  displayName: '',
  certNo: '',
  identityId: '',
  certText: '',
  submitTime: '',
  status: '',
  bizStatus: ''
});

const subjectCategoryLabelMap: Record<string, string> = {
  '0': '个人',
  '1': '法人或其他组织'
};

// 主体类型文案按后端真实枚举值直接转义。
const subjectCategoryLabel = computed(() => subjectCategoryLabelMap[detail.subjectCategory] || '无');

/** 根据路由中的 tenantId 获取详情 */
const getDetail = async () => {
  const tenantId = String(route.query.tenantId || route.query.id || '');
  if (!tenantId) return;

  loading.value = true;
  try {
    const response = await getUserPersonaDetail({ tenantId });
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
  router.push('/userpersona');
};

onMounted(getDetail);
</script>

<style lang="scss" scoped>
.tenant-summary-card {
  flex-shrink: 0;
  margin-bottom: 12px;
  padding: 12px 32px;
  border-radius: 8px;
  background: #fff;
  box-sizing: border-box;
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

.summary-item {
  display: inline-flex;
  align-items: center;
}

.summary-label {
  color: #404040;
  font-weight: 400;
}

.summary-value {
  color: #262626;
  font-weight: 600;
}

.summary-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.status-tag {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 4px;
  font-size: 12px;
  line-height: 20px;
}

.status-enabled {
  background: rgba(23, 127, 255, 0.1);
  color: #177fff;
}

.status-disabled {
  background: #fef0f0;
  color: #f04444;
}

.detail-card {
  background: #ffffff;
  border-radius: 4px;
  overflow: hidden;
  padding: 16px;
  box-sizing: border-box;
  // 撑满详情页剩余高度，内部纵向 flex 传递给 el-tabs
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.detail-tabs {
  padding: 0;
  background: transparent;
  // tab 区纵向 flex：内容区撑满，用户管理 Tab 里的表格卡片才能拿到剩余高度
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

:deep(.detail-tabs .el-tabs__header) {
  flex-shrink: 0;
  margin: 0 0 8px;
}

:deep(.detail-tabs .el-tabs__nav-wrap) {
  padding: 0;
  background: transparent;
}

:deep(.detail-tabs .el-tabs__nav-wrap::after) {
  height: 1px;
  background-color: #eef2f7;
}

:deep(.detail-tabs .el-tabs__item) {
  height: 44px;
  padding: 0 4px;
  margin-right: 28px;
  font-size: 16px;
  color: #333333;
}

:deep(.detail-tabs .el-tabs__item.is-active) {
  color: #000000;
  font-weight: 600;
}

:deep(.detail-tabs .el-tabs__active-bar) {
  height: 2px;
  background-color: #177fff;
}

:deep(.detail-tabs > .el-tabs__content) {
  padding: 0;
  // 内容区撑满 tab 剩余高度；基本信息超长时内部滚动，用户管理 Tab 根容器 height:100% 参照此高度
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
</style>
