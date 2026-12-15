<!--
  标题：      index.vue
  功能：      新闻管理
  说明：      包含多条件筛选、列表分页、新增/编辑/详情/上架/下架/删除操作
  当前版本：   1.1
  开发信息：   Created by 郭旭东 2026-06-11
  修改记录：
  修改人：        郭旭东
    -  2026-06-11：按新闻管理原型重构列表页与统一弹窗组件
    -  2026-06-24：使用 PageQueryForm、PageDataTable 组件优化
  修改人：        郭旭东
    -  2026-08-14：查询区改用 PageQueryForm
  修改人：        yaolei
    -  2026-10-24：上架状态文案改为未上架、已上架
  修改人：        沈鑫
    -  2026-11-09：分页器统一固定底部：表格卡片（div.table-card）套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
  修改人：        yaolei
    -  2026-11-10：删除/上下架确认弹窗标题由「警告」改为「提示」
-->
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

    <!-- 表格列表卡片 -->
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <div class="table-card fixed-pagination-card">
      <div class="table-toolbar">
        <el-button type="primary" icon="Plus" @click="handleAdd">新增新闻</el-button>
      </div>
      <el-table :data="tableList" class="data-table" v-loading="loading" height="100%">
        <el-table-column prop="newsTitle" label="新闻标题" min-width="160" show-overflow-tooltip :formatter="emptyCellFormatter" />
        <el-table-column prop="status" label="状态" min-width="100">
          <template #default="{ row }"><dict-tag :options="info_publish_status" :value="row.publishStatus" /></template>
        </el-table-column>
        <el-table-column prop="category" label="类别" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">
            {{ news_category.find((item) => item.value === row.category)?.label || '无' }}
          </template>
        </el-table-column>
        <el-table-column prop="createUserName" label="创建人" min-width="100" show-overflow-tooltip :formatter="emptyCellFormatter" />
        <el-table-column prop="createTime" label="创建时间" min-width="160" :formatter="emptyCellFormatter" />
        <el-table-column prop="publishTime" label="发布时间" min-width="160" :formatter="emptyCellFormatter" />
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleDetails(row)">详情</el-button>
            <el-button type="primary" link @click="handleEdit(row)" v-if="row.publishStatus !== '1'">编辑</el-button>
            <el-button type="primary" link @click="handleDelete(row)" v-if="row.publishStatus !== '1'">删除</el-button>
            <el-button type="primary" link @click="handlePublishStatus(row)" v-if="row.publishStatus !== '1'">上架</el-button>
            <el-button type="primary" link @click="handlePublishStatus(row)" v-if="row.publishStatus === '1'">下架</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </div>

    <!-- 新增/编辑/详情新闻弹窗 -->
    <NewsDialog ref="newsDialogRef" @success="handleAddSuccess" :options="news_category" />
  </div>
</template>

<script lang="ts" setup name="DataTradeInfoManage">
import { listDataTradeNews, updateDataTradeNewsStatus, deleteDataTradeNews } from '@/api/dataTrade/infoManage';
import type { QueryParam, TableRow } from '@/api/dataTrade/infoManage/types';
import NewsDialog from './NewsDialog.vue';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

type NewsQueryForm = QueryParam & { createTime: string[]; publishTime: string[] };

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
// 上架状态
const { news_category, info_publish_status } = toRefs<any>(proxy?.useDict('news_category', 'info_publish_status'));
const initQuery = (): NewsQueryForm => ({
  newsTitle: '',
  category: '',
  publishStatus: '',
  createBeginTime: '',
  createEndTime: '',
  publishBeginTime: '',
  publishEndTime: '',
  createTime: [],
  publishTime: [],
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<NewsQueryForm>(initQuery());
const tableList = ref<TableRow[]>([]);
const total = ref<number>(0);
const loading = ref<boolean>(false);
const newsDialogRef = ref<InstanceType<typeof NewsDialog>>();

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'newsTitle', label: '新闻标题', type: 'input', placeholder: '请输入新闻标题' },
  {
    prop: 'publishStatus',
    label: '状态',
    type: 'select',
    options: info_publish_status.value || [],
    placeholder: '请选择状态'
  },
  {
    prop: 'createTime',
    label: '创建时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  },
  {
    prop: 'publishTime',
    label: '发布时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  },
  { prop: 'category', label: '类别', type: 'select', options: news_category.value, placeholder: '请选择类别' }
]);

/** 将日期区间转为接口所需起止时间 */
const formatDateRange = (range: string[]) => {
  const [start = '', end = ''] = range ?? [];
  return {
    beginTime: start ? `${start} 00:00:00` : '',
    endTime: end ? `${end} 23:59:59` : ''
  };
};

// 查询
const handleSearch = () => {
  queryParams.pageNum = 1;
  const createRange = formatDateRange(queryParams.createTime);
  const publishRange = formatDateRange(queryParams.publishTime);
  queryParams.createBeginTime = createRange.beginTime;
  queryParams.createEndTime = createRange.endTime;
  queryParams.publishBeginTime = publishRange.beginTime;
  queryParams.publishEndTime = publishRange.endTime;
  getList();
};

// 重置
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  handleSearch();
};

/** 单元格空值占位：无值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

/** 打开新增新闻弹窗 */
const handleAdd = () => {
  newsDialogRef.value?.open();
};

/** 新增成功后刷新列表 */
const handleAddSuccess = () => {
  getList();
};

// 详情
const handleDetails = (row: TableRow) => {
  router.push({ name: 'infoDetail', params: { id: row.infoId } });
};

// 编辑
const handleEdit = (row: TableRow) => {
  newsDialogRef.value?.open(row, 'edit');
};

// 删除
const handleDelete = (row: TableRow) => {
  ElMessageBox.confirm(`确定要删除新闻标题为 "${row.newsTitle}" 的数据吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    deleteDataTradeNews(row.infoId).then(() => {
      ElMessage.success('删除成功');
      // 刷新列表数据
      getList();
    });
  });
};

// 上下架
const handlePublishStatus = (row: TableRow) => {
  const status = row.publishStatus === '1' ? '2' : '1';
  const publishStatus = status === '1' ? '上架' : '下架';
  ElMessageBox.confirm(`确定要${publishStatus}新闻 "${row.newsTitle}" 吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(() => {
      updateDataTradeNewsStatus(row.infoId, status).then(() => {
        ElMessage.success(publishStatus + '成功');
        // 刷新列表数据
        getList();
      });
    })
    .catch(() => {});
};

// 获取列表
const getList = async () => {
  loading.value = true;
  // 剔除仅用于日期控件的字段，不传给接口
  const params: Partial<NewsQueryForm> = { ...queryParams };
  delete params.createTime;
  delete params.publishTime;
  const res = await listDataTradeNews(params);
  tableList.value = res.rows;
  total.value = res.total;
  loading.value = false;
};

// 初始化
onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
/* 卡片基础样式 */
.query-card,
.table-card {
  border: 0;
  border-radius: 4px;
}

.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 16px;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}

/* 表格样式 */
.data-table {
  color: #334155;
  font-size: 13px;
}

/* 蓝色链接文字 */
.link-text {
  color: #409eff;
  cursor: pointer;
}

/* 状态圆点 + 文字样式 */
</style>
