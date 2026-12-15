<!--
  标题：         registrationQuery.vue
  功能：         登记查询
  说明：         用于查询已登记的数据资源信息
  当前版本：     1.0
  创建信息：     Created by 纪计伟 XXX on 2026-06-10
  修改记录：
 -->
<template>
  <div class="query-page">
    <!-- 搜索栏 -->
    <div class="search-bar">
      <el-input v-model="searchKeyword" placeholder="请输入数据资产名称或持有人" style="width: 70%" clearable @keyup.enter="handleSearch">
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-button type="primary" @click="handleSearch">搜索</el-button>
      <el-button @click="handleReset">重置</el-button>
    </div>

    <!-- 结果区域 -->
    <div class="result-area">
      <!-- 有数据时显示表格 -->
      <template v-if="tableData.length">
        <el-table :data="tableData" border stripe style="width: 100%">
          <el-table-column prop="owner" label="持有人" />
          <el-table-column prop="assetType" label="资产类型" />
          <el-table-column prop="resourceName" label="资源名称" />
          <el-table-column prop="resourceCode" label="资源编号" />
          <el-table-column prop="dataSource" label="数据来源" />
          <el-table-column prop="submitTime" label="提交时间" />
        </el-table>
      </template>

      <!-- 无数据时显示提示 -->
      <template v-else>
        <div class="empty-tip">
          <h3 class="empty-title">资产不存在</h3>
          <p class="empty-desc">未找到该资产，请核对相关信息是否正确</p>
        </div>
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';

interface AssetItem {
  owner: string;
  assetType: string;
  resourceName: string;
  resourceCode: string;
  dataSource: string;
  submitTime: string;
}

const searchKeyword = ref('');
const tableData = ref<AssetItem[]>([]);

// 模拟数据
const mockData: AssetItem[] = [
  {
    owner: '北京数据科技有限公司',
    assetType: '数据资源',
    resourceName: '全国企业工商数据集',
    resourceCode: 'DR-20260527-0001',
    dataSource: '自采数据',
    submitTime: '2026-05-27 14:12:45'
  },
  {
    owner: '北京数据科技有限公司',
    assetType: '数据产品',
    resourceName: '教育机构数据',
    resourceCode: 'DR-20260527-0003',
    dataSource: '公开数据',
    submitTime: '2026-05-27 14:12:45'
  },
  {
    owner: '北京数据科技有限公司',
    assetType: '数据资源',
    resourceName: '全国企业工商数据集',
    resourceCode: 'DR-20260527-0005',
    dataSource: '第三方授权',
    submitTime: '2026-05-27 14:12:45'
  },
  {
    owner: '上海云数据股份有限公司',
    assetType: '数据产品',
    resourceName: '全国企业工商数据集',
    resourceCode: 'DR-20260527-0006',
    dataSource: '公开数据',
    submitTime: '2026-05-27 14:12:45'
  }
];

const handleSearch = () => {
  if (!searchKeyword.value.trim()) {
    ElMessage.warning('请输入搜索关键词');
    return;
  }
  // 模拟：当关键词为“不存在”时返回空数据，否则返回全部数据
  if (searchKeyword.value === '不存在') {
    tableData.value = [];
  } else {
    tableData.value = mockData;
  }
  ElMessage.success('搜索完成');
};

const handleReset = () => {
  searchKeyword.value = '';
  tableData.value = [];
};
</script>

<style lang="scss" scoped>
.query-page {
  padding: 20px;
  // background: #f5f5f5;
  min-height: 100vh;

  .search-bar {
    background: #fff;
    padding: 16px 20px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 20px;
  }

  .result-area {
    background: #fff;
    border-radius: 8px;
    padding: 20px;
    min-height: 200px;

    .empty-tip {
      max-width: 600px;
      margin: 60px auto;
      text-align: left;
      padding: 20px;
      border: 1px solid #ebeef5;
      border-radius: 4px;

      .empty-title {
        font-size: 20px;
        font-weight: 600;
        color: #303133;
        margin: 0 0 10px 0;
      }

      .empty-desc {
        font-size: 14px;
        color: #909399;
        margin: 0;
      }
    }
  }
}
</style>
