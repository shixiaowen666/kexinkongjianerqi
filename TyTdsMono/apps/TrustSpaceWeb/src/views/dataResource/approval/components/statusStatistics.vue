<!--
  标题：      statusStatistics.vue
  功能：      数据资源审核状态 Tab 统计
  说明：      Tab 文案来自字典 wf_business_status；数量由父组件回写
  当前版本：   1.3
  开发信息：   Created by 纪计伟 2026-06-09
  修改记录：
    修改人：        郭旭东
    修改时间：      2026-07-23
    修改内容：      使用 register_approval_status；Tab key 对齐 approveStatus
    修改人：        郭旭东
    修改时间：      2026-09-10
    修改内容：      页面字体统一为 14px
    修改人：        郭旭东
    修改时间：      2026-09-13
    修改内容：      状态 Tab 字典改用 wf_business_status
-->
<template>
  <!-- 审核状态 Tab 统计 -->
  <div class="status-statistics">
    <el-tabs v-model="activeStatus" @tab-change="handleTabChange">
      <el-tab-pane v-for="item in statusList" :key="item.key" :name="item.key">
        <template #label>
          <span>{{ item.label }}</span>
          <span class="status-tab-count">{{ item.count }}</span>
        </template>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script lang="ts" setup>
import { computed, getCurrentInstance, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';

interface StatusItem {
  key: string;
  label: string;
  count: number;
}

interface Emits {
  (e: 'change', key: string, label: string): void;
}

const emit = defineEmits<Emits>();

// ========== 字典 ==========
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status } = toRefs<any>(proxy?.useDict('wf_business_status'));

const activeStatus = ref<string>('all');
const countMap = reactive<Record<string, number>>({ all: 0 });

// ========== Tab 列表 ==========
const statusList = computed<StatusItem[]>(() => {
  const dictTabs = (wf_business_status.value ?? []).map((item: { label?: string; value?: string | number }) => {
    const key = String(item.value ?? '');
    return {
      key,
      label: item.label || key,
      count: countMap[key] ?? 0
    };
  });

  return [{ key: 'all', label: '全部状态', count: countMap.all ?? 0 }, ...dictTabs];
});

// ========== Tab 切换 ==========
const handleTabChange = (key: string | number) => {
  const tabKey = String(key);
  const selectedItem = statusList.value.find((item) => item.key === tabKey);
  if (selectedItem) {
    emit('change', tabKey, selectedItem.label);
  }
};

/** 按 approveStatus（及 all）回写数量 */
const updateStatistics = (data: Record<string, number> | StatusItem[]) => {
  if (Array.isArray(data)) {
    data.forEach((item) => {
      countMap[item.key] = item.count;
    });
    return;
  }
  Object.keys(countMap).forEach((key) => {
    delete countMap[key];
  });
  Object.assign(countMap, data);
};

/** 重置当前选中 Tab（如列表重置查询） */
const setActiveStatus = (key: string) => {
  activeStatus.value = key;
};

// ========== 对外暴露 ==========
defineExpose({
  updateStatistics,
  setActiveStatus
});
</script>

<style lang="scss" scoped>
.status-statistics {
  margin-bottom: 8px;
  padding: 4px 0 0;
}

.status-tab-count {
  margin-left: 6px;
  color: #404040;
  font-size: 14px;
  font-weight: normal;
}

:deep(.el-tabs__item.is-active) .status-tab-count,
:deep(.el-tabs__item:hover) .status-tab-count {
  color: inherit;
}
</style>
