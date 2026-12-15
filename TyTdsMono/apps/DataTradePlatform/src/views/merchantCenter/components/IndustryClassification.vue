<!--
  标题：         IndustryClassification.vue
  功能：         行业分类侧边栏
  说明：         
  当前版本：     1.0
  创建信息：     Created by  黄斌斌 on 2026-06-10
  修改记录：     2026-06-10  黄斌斌  创建文件
  修改记录：     2026-06-25  黄斌斌  优化复选框逻辑
 -->
<script setup lang="ts">
import { ref, watch } from 'vue';

// 行业分类列表
const industryList = [
  { label: '全部', value: '' },
  { label: '农、林、牧、渔业', value: 'A' },
  { label: '采矿业', value: 'B' },
  { label: '制造业', value: 'C' },
  { label: '电力、热力、燃气及水生产和供应业', value: 'D' },
  { label: '建筑业', value: 'E' },
  { label: '批发和零售业', value: 'F' },
  { label: '交通运输、仓储和邮政业', value: 'G' },
  { label: '住宿和餐饮业', value: 'H' },
  { label: '信息传输、软件和信息技术服务业', value: 'I' },
  { label: '金融业', value: 'J' },
  { label: '房地产业', value: 'K' },
  { label: '租赁和商务服务业', value: 'L' },
  { label: '科学研究和技术服务业', value: 'M' }
];

// 获取所有行业值（排除"全部"）
const getAllIndustryValues = () => {
  return industryList.filter((item) => item.value !== '').map((item) => item.value);
};

// 选中的行业分类
const checkList = ref<string[]>([]);
// 当前激活的菜单项
const activeIndustry = ref('');

const emit = defineEmits<{
  (e: 'select', value: string): void;
  (e: 'change', values: string[]): void;
}>();

// 监听选中变化，触发 change 事件
watch(
  checkList,
  (newValues) => {
    emit('select', newValues.length == 1 ? newValues[0] : '');
    console.log('选中的行业值:', newValues);
  },
  { deep: true }
);

// 复选框变化处理
const handleCheckboxChange = (value: string, checked: boolean) => {
  if (value === '') {
    // 点击"全部"复选框
    if (checked) {
      // 选中全部
      checkList.value = getAllIndustryValues();
    } else {
      // 取消全部
      checkList.value = [];
    }
  } else {
    // 点击其他行业复选框
    if (checked) {
      // 添加选中
      if (!checkList.value.includes(value)) {
        checkList.value.push(value);
      }
    } else {
      // 移除选中
      checkList.value = checkList.value.filter((item) => item !== value);
    }
  }

  // 更新激活状态（如果有选中的第一个作为激活项）
  if (checkList.value.length > 0) {
    activeIndustry.value = checkList.value[0];
  } else {
    activeIndustry.value = '';
  }
};

// 判断是否全选
const isAllSelected = () => {
  const allValues = getAllIndustryValues();
  return allValues.length > 0 && allValues.every((value) => checkList.value.includes(value));
};
</script>

<template>
  <div class="sidebar left-tree-card">
    <div class="sidebar-title">行业分类</div>
    <div class="industry-checkbox-group">
      <el-menu :default-active="activeIndustry" class="industry-menu">
        <el-menu-item v-for="item in industryList" :key="item.value" :index="item.value">
          <div class="menu-item-row" @click.stop>
            <el-checkbox
              :model-value="item.value === '' ? isAllSelected() : checkList.includes(item.value)"
              @change="(checked: boolean) => handleCheckboxChange(item.value, checked)"
            />
            <span class="menu-label-text" :title="item.label">{{ item.label }}</span>
          </div>
        </el-menu-item>
      </el-menu>
    </div>

    <!-- 调试信息：显示当前选中的值 -->
    <!-- <div v-if="checkList.length > 0" class="selected-info">已选：{{ checkList.length }} 个行业</div> -->
  </div>
</template>

<style lang="scss" scoped>
/* ====== 左侧行业分类侧边栏 ====== */
.sidebar {
  width: 220px;
  flex-shrink: 0;
  height: 100%;
  overflow-y: auto;
  background: #fff;
  border-radius: 2px;
  padding: 0 10px;

  .sidebar-title {
    padding: 16px 16px 8px;
    font-size: 14px;
    font-weight: 600;
    color: #1f2937;
  }

  .industry-checkbox-group {
    width: 100%;
  }

  .industry-menu {
    border-right: none;
    padding: 4px 0;

    :deep(.el-menu-item) {
      height: 38px;
      line-height: 38px;
      font-size: 13px;
      color: #4b5563;
      border-left: 3px solid transparent;
      padding-left: 18px !important;
      margin: 1px 0;
      display: flex;
      align-items: center;
      gap: 6px;

      &.is-active {
        background-color: #dff2ff;
        color: #101010;
        font-weight: 500;
        border-radius: 4px;
      }

      &:hover:not(.is-active) {
        background-color: #f5f7fa;
      }
    }

    .menu-item-row {
      display: flex;
      align-items: center;
      gap: 6px;
      width: 100%;
      overflow: hidden;
      cursor: pointer;
    }

    .menu-label-text {
      flex: 1;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
  }

  .selected-info {
    padding: 12px 16px;
    font-size: 12px;
    color: #6b7280;
    border-top: 1px solid #f0f0f0;
    margin-top: 8px;
  }
}
</style>
