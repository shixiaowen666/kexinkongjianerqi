<!--
  标题：      index.vue
  功能：      登记查询
  说明：      门户登记查询，列表使用数据产权登记 list 接口
  当前版本：   1.1
  开发信息：   Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-06-12：初版
    -  2026-07-24：去掉 mock，接入 listDataProperty
    -  2026-10-10：列表去掉所属行业、数据来源、状态
    -  2026-10-10：列表最前增加登记单位（applicantName）
-->
<template>
  <PortalPageShell title="登记查询">
    <!-- 查询表单 -->
    <div class="search-wrapper">
      <el-form :model="queryParams" class="search-form">
        <div class="search-form-inner">
          <el-form-item class="search-input-item">
            <el-input
              v-model="queryParams.keyword"
              placeholder="请输入数据产权名称"
              class="search-input"
              clearable
              @keyup.enter="handleQuery"
              @clear="handleQuery"
            >
              <template #suffix>
                <el-button type="primary" class="query-btn" @click="handleQuery"> 查询 </el-button>
              </template>
            </el-input>
          </el-form-item>
          <el-form-item class="reset-btn-item">
            <el-button class="reset-btn" @click="handleReset"> 重置 </el-button>
          </el-form-item>
        </div>
      </el-form>
    </div>

    <!-- 数据表格 -->
    <div class="table-wrapper">
      <!-- 空状态 -->
      <div v-if="tableList.length === 0 && !loading" class="empty-container">
        <div class="empty-data">
          <div class="empty-data__icon"></div>
          <h2 class="empty-data__title">产权不存在</h2>
          <p class="empty-data__desc">未找到该产权，请核对相关信息是否正确</p>
        </div>
      </div>

      <!-- 表格 -->
      <el-table v-else v-loading="loading" :data="tableList" class="registration-table" row-key="propertyId" border>
        <el-table-column label="登记单位" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.applicantName || '无' }}</template>
        </el-table-column>
        <el-table-column label="申请编号" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.propertyNo || '无' }}</template>
        </el-table-column>
        <el-table-column label="数据名称" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ row.dataName || '无' }}</template>
        </el-table-column>
        <el-table-column label="登记类型" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.registrationTypeText || registrationTypeLabel(row.registrationType) }}
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="" min-width="170" show-overflow-tooltip>
          <template #header>
            <div class="custom-header">
              <span class="header-text">提交时间</span>
              <img src="@/assets/icons/svg/submit-time.png" alt="排序" class="sort-icon" @click="handleTimeSort" />
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页组件 -->
      <el-pagination
        v-show="total > 0"
        v-model:current-page="queryParams.pageNum"
        v-model:page-size="queryParams.pageSize"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        :background="true"
        layout="prev, pager, next, jumper, sizes"
        class="pagination"
        @size-change="handleSizeChange"
        @current-change="handlePageChange"
      />
    </div>
  </PortalPageShell>
</template>

<script lang="ts" setup name="PortalRegistrationQuery">
import { getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import PortalPageShell from '../components/PortalPageShell.vue';
import { listDataProperty, type DataPropertyListQuery, type DataPropertyListResult, type DataPropertyListVo } from '@/api/dataProperty/registration';

const { proxy } = getCurrentInstance() as any;
const { registration_type } = toRefs<any>(proxy?.useDict('registration_type'));

const loading = ref(false);
const tableList = ref<DataPropertyListVo[]>([]);
const total = ref(0);

const queryParams = reactive({
  keyword: '',
  pageNum: 1,
  pageSize: 10
});

/** 当前页提交时间排序：asc | desc */
const currentSort = ref<'asc' | 'desc'>('asc');

/** 组装列表查询参数（与登记列表同一接口） */
const buildListQuery = (): DataPropertyListQuery => ({
  propertyStatus: '',
  propertyNo: '',
  dataName: queryParams.keyword.trim() || '',
  registrationType: '',
  industryId: null,
  dataSource: '',
  updateFrequency: '',
  submitStartTime: '',
  submitEndTime: '',
  pageNum: queryParams.pageNum,
  pageSize: queryParams.pageSize
});

/** 字典回显 */
const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const hit = (dict || []).find((item) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);

/** 当前页按提交时间排序（接口暂无排序参数） */
const sortByCreateTime = () => {
  const factor = currentSort.value === 'asc' ? 1 : -1;
  tableList.value = [...tableList.value].sort((a, b) => {
    const left = a.createTime || '';
    const right = b.createTime || '';
    if (left === right) return 0;
    return left > right ? factor : -factor;
  });
};

/** 切换提交时间排序 */
const handleTimeSort = () => {
  currentSort.value = currentSort.value === 'asc' ? 'desc' : 'asc';
  sortByCreateTime();
};

/** 查询列表数据 */
const getList = async () => {
  loading.value = true;
  try {
    const res = (await listDataProperty(buildListQuery())) as unknown as DataPropertyListResult;
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
    sortByCreateTime();
  } catch (err) {
    console.error('登记查询列表请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 点击查询 / 回车 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};

/** 重置 */
const handleReset = () => {
  queryParams.keyword = '';
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
  currentSort.value = 'asc';
  getList();
};

/** 分页条数变更 */
const handleSizeChange = () => {
  queryParams.pageNum = 1;
  getList();
};

/** 页码变更 */
const handlePageChange = () => {
  getList();
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.search-wrapper {
  margin-bottom: 54px;
}

.search-form {
  .el-form-item {
    margin-bottom: 0;
  }

  .search-form-inner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
  }

  .search-input-item {
    margin-bottom: 0;
  }

  .reset-btn-item {
    margin-bottom: 0;
  }

  .search-input {
    width: 706px;

    // 使用更高优先级覆盖全局样式
    &.el-input :deep(.el-input__wrapper) {
      height: 50px !important;
      background: #ffffff !important;
      border-radius: 8px !important;
      padding: 0 16px !important;
      box-shadow: none !important;
      border: 1px solid transparent !important;
      transition: all 0.3s;

      &:hover {
        border-color: #177fff !important;
      }

      &.is-focus {
        border-color: #177fff !important;
      }
    }

    :deep(.el-input__inner) {
      font-family:
        'Alibaba PuHuiTi 3.0',
        'Alibaba PuHuiTi 30',
        -apple-system,
        BlinkMacSystemFont,
        sans-serif;
      font-size: 14px;
      color: #2b2b26;
      line-height: 50px;
      height: 50px;
      background: transparent;
      padding-right: 100px; // 给查询按钮留出空间
      padding-left: 0; // 移除前置图标的空间

      &::placeholder {
        font-family:
          'Alibaba PuHuiTi 3.0',
          'Alibaba PuHuiTi 30',
          -apple-system,
          BlinkMacSystemFont,
          sans-serif;
        font-weight: normal;
        font-size: 14px;
        color: #999999;
        line-height: 19px;
      }
    }

    :deep(.el-input__suffix) {
      position: absolute;
      right: 6px;
      top: 50%;
      transform: translateY(-50%);
    }

    .query-btn {
      width: 84px;
      height: 38px;
      padding: 0;
      background: #177fff;
      border-color: #177fff;
      border-radius: 8px;
      color: #ffffff;
      font-family:
        'Alibaba PuHuiTi 3.0',
        'Alibaba PuHuiTi 30',
        -apple-system,
        BlinkMacSystemFont,
        sans-serif;
      font-size: 16px;
      font-weight: normal;
      line-height: 19px;
      text-align: left;

      &:hover {
        background: #409eff;
        border-color: #409eff;
      }

      &:active {
        background: #0066cf;
        border-color: #0066cf;
      }
    }
  }

  .reset-btn {
    width: 80px;
    height: 38px;
    border-radius: 4px;
    border: 1px solid #177fff;
    background: transparent;
    color: #177fff;
    font-family:
      'Alibaba PuHuiTi 3.0',
      'Alibaba PuHuiTi 30',
      -apple-system,
      BlinkMacSystemFont,
      sans-serif;
    font-size: 16px;
    font-weight: normal;
    line-height: 22px;
    text-align: center;
    padding: 0;

    &:hover {
      background: transparent;
      border-color: #409eff;
      color: #409eff;
    }

    &:active {
      background: transparent;
      border-color: #0066cf;
      color: #0066cf;
    }
  }
}

.table-wrapper {
  background: transparent;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.empty-container {
  width: 1470px;
  min-height: 400px;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 0;
}

.empty-data {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 24px;
}

.empty-data__icon {
  width: 160px;
  height: 160px;
  background: url('@/assets/images/empty-status.png') no-repeat center center;
  background-size: contain;
  margin-bottom: 20px;
}

.empty-data__title {
  margin: 0 0 8px;
  font-family:
    'Alibaba PuHuiTi 3.0',
    -apple-system,
    BlinkMacSystemFont,
    sans-serif;
  font-size: 16px;
  font-weight: 500;
  color: #000000;
  line-height: 22px;
}

.empty-data__desc {
  margin: 0;
  font-family:
    'Alibaba PuHuiTi 3.0',
    -apple-system,
    BlinkMacSystemFont,
    sans-serif;
  font-size: 13px;
  color: #909399;
  line-height: 18px;
}

.registration-table {
  width: 1470px !important;
  max-width: 1470px !important;

  :deep(.el-table) {
    font-family:
      'Alibaba PuHuiTi 3.0',
      -apple-system,
      BlinkMacSystemFont,
      'Segoe UI',
      Roboto,
      sans-serif;
    background: transparent;
    width: 1470px !important;
    max-width: 1470px !important;

    &.el-table--border {
      border: 1px solid #e5e7eb;

      &::before,
      &::after {
        background-color: #e5e7eb;
      }
    }

    .el-table__border-left-patch {
      background-color: rgba(23, 127, 255, 0.1) !important;
    }
  }

  :deep(.el-table__header) {
    th {
      height: 50px !important;
      background: rgba(23, 127, 255, 0.1) !important;
      border-radius: 0 !important;
      padding: 0 !important;
    }
  }

  .custom-header {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 14px;

    .header-text {
      pointer-events: none; // 禁止文字触发点击
      user-select: none; // 禁止文字选中
    }

    .sort-icon {
      width: 16px;
      height: 16px;
      cursor: pointer;
      transition: opacity 0.3s;

      &:hover {
        opacity: 0.8;
      }

      &:active {
        opacity: 0.6;
      }
    }
  }

  // 隐藏 Element Plus 默认的排序图标
  :deep(.el-table__column-filter-trigger),
  :deep(.caret-wrapper) {
    display: none !important;
  }

  :deep(.el-table__body) {
    tr {
      background: #ffffff;

      &:nth-child(odd) {
        background: #f5f8fd;
      }

      &:hover > td {
        background: #f5fafe !important;
      }
    }

    td {
      color: #2b2b26;
      font-size: 16px;
      line-height: 20px;
      padding: 16px 0;
      border-color: #e5e7eb;

      .cell {
        padding: 0 16px;
        white-space: nowrap;
      }
    }
  }

  :deep(.el-table__empty-block) {
    min-height: 400px;
    background: #ffffff;
  }

  // 排序图标样式
  :deep(.caret-wrapper) {
    .sort-caret {
      border-color: #999999 transparent transparent;

      &.ascending {
        border-bottom-color: #177fff;
      }

      &.descending {
        border-top-color: #177fff;
      }
    }
  }
}

.pagination {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  width: 1470px;
  margin-top: 80px;
  padding: 0;
  background: transparent;
  border: none;

  :deep(.el-pagination) {
    font-family:
      'Alibaba PuHuiTi 3.0',
      -apple-system,
      BlinkMacSystemFont,
      'Segoe UI',
      Roboto,
      sans-serif;

    .el-pagination__total {
      color: #606266;
      font-size: 14px;
    }

    .el-pagination__sizes {
      .el-select .el-input__wrapper {
        background: #ffffff !important;
        box-shadow: 0 0 0 1px #dddbd8 inset;

        &:hover {
          box-shadow: 0 0 0 1px #177fff inset;
        }
      }
    }

    .btn-prev,
    .btn-next {
      background: #fff;
      border: 1px solid #dddbd8;
      color: #606266;
      min-width: 32px;
      height: 32px;
      border-radius: 4px;

      &:hover:not(:disabled) {
        color: #177fff;
        border-color: #177fff;
      }

      &:disabled {
        color: #999999;
        border-color: #dddbd8;
        background: #f5f7fb;
      }
    }

    .el-pager {
      li {
        background: #fff;
        border: 1px solid #dddbd8;
        color: #606266;
        min-width: 32px;
        height: 32px;
        line-height: 30px;
        border-radius: 4px;
        font-size: 14px;
        margin: 0 4px;

        &:hover {
          color: #177fff;
          border-color: #177fff;
        }

        &.is-active {
          background: #177fff;
          border-color: #177fff;
          color: #fff;
        }
      }
    }

    .el-pagination__jump {
      color: #606266;
      font-size: 14px;
      margin-left: 16px;

      .el-input__wrapper {
        width: 50px;
        background: #ffffff !important;
        box-shadow: 0 0 0 1px #dddbd8 inset;

        &:hover {
          box-shadow: 0 0 0 1px #177fff inset;
        }
      }
    }
  }
}
</style>
