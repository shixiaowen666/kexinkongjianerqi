<!--
  标题：         index.vue
  功能：         合同目录页面
  说明：
  当前版本：     1.1
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：
  修改人：        郭旭东
  -  2026-08-14：查询区改用 PageQueryForm
  -  2026-09-16：列表空值展示「无」
  修改人：       沈鑫
  -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
 -->
<script setup lang="ts" name="ContractCatalog">
import { ref, reactive, onUnmounted } from 'vue';
import IndustryForm from './components/industryForm.vue';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

interface TableRow {
  id: number;
  year: string;
  type: string;
  industry: string;
  createTime: string;
}

type DialogType = 'add' | 'edit' | 'view';

const dialogVisible = ref(false);
const dialogType = ref<DialogType>('add');
const currentRow = ref<Partial<TableRow>>({});

// 年份选项
const yearOptions = ['2025', '2026', '2027'];

// 类型选项
const typeOptions = ['数据采买'];

// 部门选项（图片placeholder为“请选择合同类型”，但标签是“部门”，这里用部门）
const departmentOptions = ['数据产品部', '技术部', '市场部'];

// 初始查询参数
const initQuery = () => ({
  year: '',
  type: '',
  department: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive(initQuery());
const tableList = ref<TableRow[]>([]);
const total = ref(0);
const allData = ref<TableRow[]>([]);
const loading = ref(false);

const queryFields: PageQueryFieldConfig[] = [
  { prop: 'year', label: '年份', type: 'select', options: yearOptions, placeholder: '请选择年份' },
  { prop: 'type', label: '类型', type: 'select', options: typeOptions, placeholder: '请选择类型' },
  { prop: 'department', label: '部门', type: 'select', options: departmentOptions, placeholder: '请选择合同类型' }
];

// 模拟初始全量数据
const initMockData = () => {
  allData.value = [
    {
      id: 1,
      year: '2026',
      type: '数据采买',
      industry: '农、林、牧、渔业',
      createTime: '2025-12-11 00:49:20'
    },
    {
      id: 2,
      year: '2026',
      type: '数据采买',
      industry: '采矿业',
      createTime: '2025-12-11 00:49:20'
    },
    {
      id: 3,
      year: '2026',
      type: '数据采买',
      industry: '农、林、牧、渔业',
      createTime: '2025-12-11 00:49:20'
    },
    {
      id: 4,
      year: '2026',
      type: '数据采买',
      industry: '农、林、牧、渔业',
      createTime: '2025-12-11 00:49:20'
    }
  ];
};

// 本地筛选逻辑
const filterLocalData = () => {
  return allData.value.filter((item) => {
    let match = true;
    if (queryParams.year && item.year !== queryParams.year) match = false;
    if (queryParams.type && item.type !== queryParams.type) match = false;
    if (queryParams.department && item.industry !== queryParams.department) match = false;
    return match;
  });
};

// 加载列表数据
const loadTableData = async () => {
  loading.value = true;
  try {
    const filterList = filterLocalData();
    total.value = filterList.length;
    const start = (queryParams.pageNum - 1) * queryParams.pageSize;
    const end = start + queryParams.pageSize;
    tableList.value = filterList.slice(start, end);
  } catch (err) {
    console.error('数据请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// 查询
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

// 重置
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

// 分页切换
const changePage = () => {
  loadTableData();
};

// 新增目录
const handleAdd = () => {
  dialogType.value = 'add';
  currentRow.value = {};
  dialogVisible.value = true;
};

// 查看
const handleView = (row: TableRow) => {
  dialogType.value = 'view';
  currentRow.value = { ...row };
  dialogVisible.value = true;
};

// 编辑
const handleEdit = (row: TableRow) => {
  dialogType.value = 'edit';
  currentRow.value = { ...row };
  dialogVisible.value = true;
};

// 删除
const handleDelete = (row: TableRow) => {
  ElMessageBox.confirm('确认删除该目录吗？', '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(() => {
      const idx = allData.value.findIndex((item) => item.id === row.id);
      if (idx > -1) {
        allData.value.splice(idx, 1);
        loadTableData();
        ElMessage.success('删除成功');
      }
    })
    .catch(() => {});
};

// 弹框确认
const handleDialogConfirm = (data: any) => {
  if (dialogType.value === 'add') {
    const newId = allData.value.length > 0 ? Math.max(...allData.value.map((i) => i.id)) + 1 : 1;
    allData.value.unshift({
      id: newId,
      year: data.year,
      type: data.type,
      industry: data.industry,
      createTime: new Date().toLocaleString().replace(/\//g, '-')
    });
    ElMessage.success('新增成功');
  } else if (dialogType.value === 'edit' && data.id) {
    const idx = allData.value.findIndex((item) => item.id === data.id);
    if (idx > -1) {
      allData.value[idx] = { ...allData.value[idx], ...data };
      ElMessage.success('编辑成功');
    }
  }
  loadTableData();
};

// 页面初始化
initMockData();
loadTableData();

// 组件卸载
onUnmounted(() => {
  allData.value = [];
  tableList.value = [];
  Object.assign(queryParams, initQuery());
});
</script>

<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      input-background="#f7f8fa"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <div class="table-header-bar">
      <el-button type="primary" class="add-btn" @click="handleAdd">
        <svg-icon icon-class="add" />
        新增目录
      </el-button>
    </div>

    <!-- 表格列表卡片 -->
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <div class="table-card fixed-pagination-card">
      <el-table :data="tableList" class="data-table" row-key="id" height="100%">
        <el-table-column type="index" label="序号" width="80" fixed="left" />
        <el-table-column prop="year" label="年份" min-width="120">
          <template #default="{ row }">{{ row.year || '无' }}</template>
        </el-table-column>
        <el-table-column prop="type" label="类型" min-width="140">
          <template #default="{ row }">{{ row.type || '无' }}</template>
        </el-table-column>
        <el-table-column prop="industry" label="行业" min-width="180">
          <template #default="{ row }">{{ row.industry || '无' }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" min-width="160">
          <template #default="{ row }">{{ row.createTime || '无' }}</template>
        </el-table-column>
        <el-table-column label="操作" min-width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleView(row)">查看</el-button>
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="primary" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="changePage"
      />
    </div>

    <IndustryForm v-model="dialogVisible" :type="dialogType" :row="currentRow" @confirm="handleDialogConfirm" />
  </div>
</template>

<style lang="scss" scoped>
.table-card {
  border: 0;
  border-radius: 4px;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

/* 表格头部 */
.table-header-bar {
  padding-bottom: 16px;
  padding-left: 16px;

  .add-btn {
    min-width: 90px;
    height: 34px;
    border-radius: 2px;
  }
}

/* 表格样式 */
.data-table {
  color: #334155;
  font-size: 13px;
}
</style>
