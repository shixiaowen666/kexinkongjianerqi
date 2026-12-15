<!--
  标题：      index.vue
  功能：      新增公示大厅
  说明：
  当前版本：   1.0
  开发信息：   Created by 纪计伟 2026-06-10
-->
<template>
  <div class="public-portal">
    <!-- 顶部导航栏 -->
    <header class="portal-header">
      <div class="header-left">
        <el-button type="text" @click="handleBack">
          <el-icon><ArrowLeft /></el-icon>
        </el-button>
        <span class="header-title">数据资产公示门户</span>
      </div>
      <div class="header-right">
        <el-button :type="activeTab === 'hall' ? 'primary' : 'default'" size="small" @click="activeTab = 'hall'">公示大厅</el-button>
        <el-button :type="activeTab === 'query' ? 'primary' : 'default'" size="small" @click="activeTab = 'query'">登记查询</el-button>
        <el-button :type="activeTab === 'cert' ? 'primary' : 'default'" size="small" @click="activeTab = 'cert'">证书验证</el-button>
        <span class="user-info">欢迎, {{ store.nickname }}</span>
      </div>
    </header>

    <!-- Banner -->
    <div class="portal-banner" v-if="activeTab === 'hall'">
      <h1 class="banner-title">数据资产公示门户</h1>
      <p class="banner-desc">公开透明，接受公众监督。如有异议，请及时提交。</p>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar" v-if="activeTab === 'hall'">
      <el-input v-model="searchKeyword" placeholder="请输入数据资源名称或持有人" style="width: 70%" clearable @keyup.enter="handleSearch">
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-button type="primary" @click="handleSearch">搜索</el-button>
    </div>

    <!-- 公示列表 -->
    <div class="public-list" v-if="activeTab === 'hall'">
      <div v-for="(item, index) in publicList" :key="index" class="public-card">
        <div class="card-tags">
          <el-tag size="small" type="info">数据资源</el-tag>
          <el-tag size="small" type="success">公示中</el-tag>
        </div>
        <h3 class="card-title">{{ item.name }}</h3>
        <div class="card-info">
          <p>数据来源：{{ item.source }}</p>
          <p>持有人：{{ item.owner }}</p>
          <p>公示期：{{ item.startDate }} - {{ item.endDate }}</p>
        </div>
        <div class="card-footer">
          <el-tag size="small" type="warning">公示中 剩余{{ item.remainDays }}天</el-tag>
          <el-button type="primary" size="small" @click="viewDetail(item)">查看详情</el-button>
        </div>
      </div>
    </div>
    <!-- 登记查询 -->
    <RegistrationQuery v-if="activeTab === 'query'" />
    <CertificateVerification v-if="activeTab === 'cert'" />
  </div>
  <PublicHallDetail v-if="showDetail" @back="showDetail = false" />
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowLeft, Search } from '@element-plus/icons-vue';
import PublicHallDetail from './publicHallDetail.vue';
import RegistrationQuery from './registrationQuery.vue';
import CertificateVerification from './certificateVerification.vue';
import { useUserStore } from '@/store/modules/user.ts';
const store = useUserStore();

interface PublicItem {
  name: string;
  source: string;
  owner: string;
  startDate: string;
  endDate: string;
  remainDays: number;
}

const activeTab = ref('hall');
const searchKeyword = ref('');
const showDetail = ref(false);
const publicRow = ref<PublicItem | null>(null);
const publicList = ref<PublicItem[]>([]);

const mockPublicList: PublicItem[] = [
  {
    name: '政务数据开放共享平台接口',
    source: '第三方数据提供',
    owner: '北京科技有限公司',
    startDate: '2026-05-24',
    endDate: '2026-06-01',
    remainDays: 3
  },
  {
    name: '政务数据开放共享平台接口',
    source: '第三方数据提供',
    owner: '北京科技有限公司',
    startDate: '2026-05-24',
    endDate: '2026-06-01',
    remainDays: 3
  },
  {
    name: '政务数据开放共享平台接口',
    source: '第三方数据提供',
    owner: '北京科技有限公司',
    startDate: '2026-05-24',
    endDate: '2026-06-01',
    remainDays: 3
  },
  {
    name: '政务数据开放共享平台接口',
    source: '第三方数据提供',
    owner: '北京科技有限公司',
    startDate: '2026-05-24',
    endDate: '2026-06-01',
    remainDays: 3
  },
  {
    name: '政务数据开放共享平台接口',
    source: '第三方数据提供',
    owner: '北京科技有限公司',
    startDate: '2026-05-24',
    endDate: '2026-06-01',
    remainDays: 3
  },
  {
    name: '政务数据开放共享平台接口',
    source: '第三方数据提供',
    owner: '北京科技有限公司',
    startDate: '2026-05-24',
    endDate: '2026-06-01',
    remainDays: 3
  }
];

const handleBack = () => {
  ElMessage.info('返回上一页');
};

const handleSearch = () => {
  ElMessage.info(`搜索关键词：${searchKeyword.value || '全部'}`);
  // TODO: 调用搜索接口
};

const viewDetail = (item: PublicItem) => {
  publicRow.value = item;
  showDetail.value = true;
};

onMounted(() => {
  publicList.value = mockPublicList;
});
</script>

<style lang="scss" scoped>
.public-portal {
  min-height: 100vh;
  background: #f0f0f0;
  padding: 20px;
  box-sizing: border-box;

  .portal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #fff;
    padding: 0 20px;
    height: 50px;
    border: 1px solid #e4e7ed;
    margin-bottom: 20px;

    .header-left {
      display: flex;
      align-items: center;
      gap: 10px;

      .header-title {
        font-size: 16px;
        font-weight: 500;
        color: #303133;
      }
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 12px;

      .user-info {
        font-size: 14px;
        color: #606266;
      }
    }
  }

  .portal-banner {
    background: #409eff;
    color: #fff;
    padding: 30px 40px;
    border-radius: 8px;
    margin-bottom: 20px;

    .banner-title {
      font-size: 24px;
      margin: 0 0 10px 0;
    }

    .banner-desc {
      font-size: 16px;
      margin: 0;
      opacity: 0.9;
    }
  }

  .search-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    margin-bottom: 30px;
  }

  .public-list {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 24px;

    .public-card {
      background: #fff;
      border-radius: 8px;
      padding: 16px;
      border: 1px solid #ebeef5;
      display: flex;
      flex-direction: column;
      gap: 12px;

      .card-tags {
        display: flex;
        gap: 8px;
      }

      .card-title {
        font-size: 15px;
        font-weight: 500;
        color: #303133;
        margin: 0;
      }

      .card-info {
        p {
          margin: 6px 0;
          font-size: 13px;
          color: #606266;
        }
      }

      .card-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: auto;
      }
    }
  }
}

@media (max-width: 1200px) {
  .public-portal .public-list {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .public-portal .public-list {
    grid-template-columns: 1fr;
  }

  .public-portal .search-bar {
    flex-direction: column;
    align-items: stretch;

    .el-input {
      width: 100% !important;
    }
  }
}
</style>
