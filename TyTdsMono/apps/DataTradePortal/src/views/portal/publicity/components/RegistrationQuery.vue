<!--
  标题: registrationQuery.vue
  功能: 登记查询页面（公示入口）
  说明: 提供用户根据条件查询已登记的数据。
  当前版本: 1.0
  开发信息: Created by 李春雷 2026-07-22
  修改记录：
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
-->
<template>
  <div class="registration-query-page">
    <div class="query-container">
      <!-- 标题 -->
      <div :class="!hasSearched ? 'initial-state' : ''">
        <div class="query-title">登记查询</div>
        <div v-if="!hasSearched" class="query-hint">请在下方输入条件后查询</div>

        <!-- 搜索栏 -->
        <div class="search-wrapper">
          <div class="search-form-inner">
            <span class="search-label">搜索想要的数据:</span>
            <el-input v-model="keyword" placeholder="请输入内容" class="search-input" @input="handleKeywordInput" @keyup.enter="handleQuery">
              <template #suffix>
                <div class="suffix-actions">
                  <span v-if="keyword" class="clear-btn" @click="handleClear">✕</span>
                  <el-button type="primary" class="query-btn" @click="handleQuery" :disabled="!canQuery"> 查询 </el-button>
                </div>
              </template>
            </el-input>
          </div>
        </div>
      </div>

      <!-- 查询结果 -->
      <template v-if="hasSearched">
        <div v-if="dataList.length === 0 && !loading" class="empty-container">
          <div class="empty-data">
            <img src="@/assets/images/EmptyStateImg.png" class="empty-data__icon" />
            <div class="empty-data__title">资产不存在</div>
            <div class="empty-data__desc">未找到该资产，请核对相关信息是否正确</div>
          </div>
        </div>

        <div v-else class="card-list-wrapper">
          <ul class="card-list">
            <li v-for="item in dataList" :key="item.assetId" class="card-item">
              <div class="card-item__main">
                <div class="card-item__title">资产名称：{{ item.assetName }}</div>
                <div class="card-item__info">
                  <span class="card-item__meta">
                    <span class="meta-label">资产类型</span>
                    <span class="meta-value">{{ item.assetTypeName }}</span>
                  </span>
                  <span class="card-item__meta">
                    <span class="meta-label">数据来源</span>
                    <span class="meta-value">{{ item.dataSource }}</span>
                  </span>
                  <span class="card-item__meta">
                    <span class="meta-label">持有人</span>
                    <span class="meta-value">{{ item.holderName }}</span>
                  </span>
                  <span class="card-item__meta">
                    <span class="meta-label">提交时间</span>
                    <span class="meta-value">{{ item.submitTime }}</span>
                  </span>
                </div>
              </div>
              <span class="card-item__badge">资源标识码：{{ item.assetNo }}</span>
            </li>
          </ul>

          <pagination
            v-show="total > 0"
            v-model:page="queryParams.pageNum"
            v-model:limit="queryParams.pageSize"
            :page-sizes="[5, 10, 20, 50]"
            :total="total"
            @pagination="getList()"
          />
        </div>
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { getRegistrations } from '@/api/portal/publicity';
import type { DataAssetRegistrationVo } from '@/api/portal/publicity/types';

const hasSearched = ref(false); // 查询状态

const loading = ref(false); // 是否加载中

const keyword = ref(''); // 查询参数

const canQuery = computed(() => keyword.value.trim() !== '');

// 分页参数
const queryParams = reactive({
  pageNum: 1,
  pageSize: 5
});

// 列表数据
const total = ref(0);

const dataList = ref<DataAssetRegistrationVo[]>([]);

const handleClear = () => {
  keyword.value = '';
};

const handleKeywordInput = (value: string) => {
  keyword.value = value.replace(/\s+/g, '');
};

const handleQuery = () => {
  if (!canQuery.value) return;
  queryParams.pageNum = 1;
  hasSearched.value = true;
  getList();
};

// 获取登记列表
const getList = async () => {
  loading.value = true;
  try {
    const res = await getRegistrations({
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize,
      keyword: keyword.value.trim() || undefined
    });
    dataList.value = (res as any).rows ?? [];
    total.value = (res as any).total ?? 0;
  } catch {
    ElMessage.error('查询失败，请稍后重试');
    dataList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};
</script>

<style lang="scss" scoped>
.registration-query-page {
  width: 100%;
  min-height: calc(100vh - 70px);
  background: #f8f5fe;
  padding: 40px 24px 60px;
  background-image: url('@/assets/images/publicityListBg.png');
}

.query-container {
  max-width: 1200px;
  margin: 0 auto;
}

.query-title {
  margin: 0 0 48px;
  text-align: center;
  font-size: 28px;
  font-weight: 600;
  color: #303133;
}

.initial-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 210px;

  .query-title {
    font-weight: normal;
    font-size: 52px;
    color: #404040;
    line-height: 54px;
    margin-bottom: 0;
  }
}

.query-hint {
  font-size: 42px;
  color: #404040;
  line-height: 54px;
  margin-top: 100px;
  margin-bottom: 48px;
}

.search-wrapper {
  width: 1034px;
  margin: 0 auto 32px;
}

.search-form-inner {
  display: flex;
  align-items: center;
  width: 1034px;
  padding: 0 16px;
  gap: 8px;
  background: #fff;
  border: 1px solid transparent;
  border-radius: 8px;
  box-sizing: border-box;
  transition: border-color 0.3s;

  &:hover,
  &:focus-within {
    border-color: #7c32ae;
  }

  &--initial {
    background: #fff url('@/assets/images/publicityListBg.png') center / cover no-repeat;
    border-color: #e4e7ed;
  }
}

.search-label {
  flex-shrink: 0;
  font-size: 14px;
  color: #404040;
  line-height: 50px;
  white-space: nowrap;
}

.search-input {
  flex: 1;

  :deep(.el-input__wrapper) {
    height: 50px;
    padding-left: 12px;
    border: none;
    border-radius: 0;
    box-shadow: none;
    background: #fff;
  }

  :deep(.el-input__inner) {
    height: 50px;
    line-height: 50px;
    padding-right: 100px;
    font-size: 14px;
    color: #2b2b26;

    &::placeholder {
      color: #999;
    }
  }

  :deep(.el-input__suffix) {
    position: absolute;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
  }

  .suffix-actions {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .clear-btn {
    display: flex;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #f2f2f2;
    color: #404040;
    font-size: 12px;
    line-height: 19px;
    cursor: pointer;
    flex-shrink: 0;

    &:hover {
      background: #909399;
    }
  }

  .query-btn {
    width: 84px;
    height: 38px;
    padding: 0;
    background: #7c32ae;
    border-color: #7c32ae;
    border-radius: 8px;
    color: #fff;
    font-size: 16px;

    &:hover {
      background: #7c32ae;
      border-color: #7c32ae;
    }
  }
}

.empty-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
}

.empty-data {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 110px 24px;
}

.empty-data__icon {
  width: 200px;
  height: 200px;
  margin-bottom: 24px;
  object-fit: contain;
}

.empty-data__title {
  margin: 0 0 24px;
  font-size: 16px;
  font-weight: 500;
  color: #000;
}

.empty-data__desc {
  margin: 0;
  font-size: 13px;
  color: #909399;
}

.card-list-wrapper {
  display: flex;
  flex-direction: column;
  width: 1034px;
  margin: 0 auto;
}

.card-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.card-item {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  height: 122px;
  padding: 24px 24px 20px;
  background: #fff;
  border: 1px solid transparent;
  border-radius: 12px;
  cursor: pointer;
  overflow: hidden;

  & + & {
    margin-top: 16px;
  }

  &:hover {
    border-color: var(--el-color-primary);

    .card-item__badge {
      background-image: url('@/assets/images/cardBadgeBg.png');
      color: #fff;
    }
  }
}

.card-item__main {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  min-width: 0;
}

.card-item__title {
  margin: 0 0 16px;
  padding-right: 200px;
  color: #262626;
  font-size: 20px;
  font-weight: 400;
  line-height: 34px;
}

.card-item__badge {
  position: absolute;
  top: 0;
  right: 0;
  box-sizing: border-box;
  width: 330px;
  height: 46px;
  padding-right: 24px;
  background: url('@/assets/images/cardBadgeBg_12.png') center / 100% 100% no-repeat;
  font-size: 16px;
  color: #404040;
  line-height: 46px;
  text-align: right;
}

.card-item__info {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-item__meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.meta-label {
  color: #404040;
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
  white-space: nowrap;

  &::after {
    content: '：';
  }
}

.meta-value {
  color: #909399;
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
}

/* 分页样式对齐 Platform 上架管理，避免被上方筛选框灰底样式覆盖 */
:deep(.pagination-container) {
  margin-top: 20px;
  padding: 10px 0 0 !important;

  .el-pagination {
    --el-pagination-hover-color: #7c32ae;
    --el-pagination-button-bg-color: #f3f4f5;
    --el-disabled-bg-color: #f3f4f5;

    .el-select__wrapper,
    .el-input__wrapper {
      min-height: 32px !important;
      background-color: #f3f4f5 !important;
      border-radius: 4px !important;
      // border: 1px solid #dadde6 !important;
      box-shadow: none !important;
      color: var(--el-input-text-color, var(--el-text-color-regular)) !important;
    }

    .btn-prev,
    .btn-next,
    .el-pager li {
      border-radius: 4px;
    }

    &.is-background {
      .btn-prev,
      .btn-next,
      .el-pager li:not(.is-active) {
        background-color: #f3f4f5;
      }

      .el-pager li.is-active {
        background-color: #7c32ae;
        color: #ffffff;
        font-weight: 600;
        border-radius: 6px;
      }
    }

    .number {
      margin-right: 4px;
    }
  }
}
</style>
