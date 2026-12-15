<!--
  标题: index.vue
  功能: 专区管理
  说明: 包含多条件筛选、列表分页、新建/编辑/详情/上架/下架/删除、排序操作
  当前版本: 1.1
  开发信息: Created by 李春雷 2026-07-23
  修改记录:
   - 2026-08-14：查询区改用 PageQueryForm  郭旭东 
   - 2026-09-11：列表拖拽排序完成 yaolei
  修改人: 沈鑫
   - 2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动，移除页内重复的卡片 flex 样式
   - 2026-11-10：背景缩略图、状态为空展示「无」时改为左对齐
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

    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="table-card fixed-pagination-card" shadow="never">
      <div class="table-toolbar">
        <el-button type="primary" icon="Plus" @click="handleAdd">新建专区</el-button>
      </div>
      <el-table
        v-loading="loading"
        :data="tableList"
        class="zone-table"
        row-key="zoneId"
        height="100%"
        :row-class-name="rowClassName"
        stripe
        @dragstart="handleDragStart"
        @dragover.prevent
        @drop="handleDrop"
        @dragend="handleDragEnd"
      >
        <el-table-column label="序号" width="120" align="center" fixed="left">
          <template #default="{ $index }">
            <div class="sort-cell" draggable="true" title="拖动排序">
              <img v-if="$index === 0" src="@/assets/images/drag.png" class="drag-handle" alt="拖动" />
              <img v-else-if="$index % 2 === 1" src="@/assets/images/drag-arrow.png" class="drag-handle" alt="拖动" />
              <img v-else src="@/assets/images/drag-lines.png" class="drag-handle" alt="拖动" />
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="zoneTitle" label="专区标题" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.zoneTitle) }}</template>
        </el-table-column>
        <el-table-column label="背景缩略图" min-width="140" align="left" header-align="left">
          <template #default="{ row }">
            <el-image
              v-if="row.backgroundUrl"
              :src="row.backgroundUrl"
              fit="cover"
              class="thumb-image"
              :preview-src-list="[row.backgroundUrl]"
              preview-teleported
            />
            <template v-else>无</template>
          </template>
        </el-table-column>
        <el-table-column prop="publishStatus" label="状态" min-width="120" align="left" header-align="left">
          <template #default="{ row }"><dict-tag :options="special_zone_status" :value="row.publishStatus" /></template>
        </el-table-column>
        <el-table-column prop="createByName" label="创建人" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.createByName) }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" min-width="190" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="发布时间" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatCell(row.publishTime) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" min-width="160" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="openDetail(row)">详情</el-button>
            <template v-if="row.publishStatus === '1'">
              <el-button type="primary" link @click="handleTakeDown(row)">下架</el-button>
            </template>
            <template v-else>
              <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
              <el-button type="primary" link @click="handleDelete(row)">删除</el-button>
              <el-button type="primary" link @click="handlePublish(row)">上架</el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>
      <Pagination v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getTableData" />
    </el-card>

    <ContentFormDialog ref="zoneFormDialogRef" @success="handleFormSuccess" />
  </div>
</template>

<script lang="ts" setup name="GeoSpatialZoneManage">
import { computed, getCurrentInstance, reactive, ref, onMounted, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import Pagination from '@/components/Pagination/index.vue';
import ContentFormDialog from './components/ContentFormDialog.vue';
import {
  listSpecialZone,
  addSpecialZone,
  updateSpecialZone,
  delSpecialZone,
  changePublishStatus,
  type DtSpecialZoneVo,
  type DtSpecialZoneBo
} from '@/api/dataTrade/specialZone/geoSpatial';

type TableRow = DtSpecialZoneVo;

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 专区状态字典（0 待上架 / 1 已上架 / 2 已下架） */
const { special_zone_status } = toRefs<any>(proxy?.useDict('special_zone_status'));

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'zoneTitle', label: '专区标题', type: 'input', placeholder: '请输入专区标题' },
  {
    prop: 'publishStatus',
    label: '状态',
    type: 'select',
    options: special_zone_status.value || [],
    placeholder: '请选择状态'
  },
  { prop: 'createByName', label: '创建人', type: 'input', placeholder: '请输入创建人' },
  {
    prop: 'createTimeQuery',
    label: '创建时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  },
  {
    prop: 'publishTimeQuery',
    label: '发布时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

interface QueryParam {
  zoneTitle: string;
  publishStatus: string;
  createByName: string;
  createTimeQuery: string[];
  publishTimeQuery: string[];
  pageNum: number;
  pageSize: number;
}

const router = useRouter();

const zoneFormDialogRef = ref<InstanceType<typeof ContentFormDialog>>(); // 弹窗实例引用

// 初始化查询参数
const initQuery = (): QueryParam => ({
  zoneTitle: '',
  publishStatus: '',
  createByName: '',
  createTimeQuery: [],
  publishTimeQuery: [],
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery()); // 查询参数

const tableList = ref<TableRow[]>([]); // 表格数据

const total = ref(0); // 总记录数

const loading = ref(false); // 加载状态

const dragIndex = ref(-1); // 当前拖动的行下标

onMounted(() => {
  getTableData();
});

const handleSearch = () => {
  queryParams.pageNum = 1;
  getTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  getTableData();
};

// 格式化日期范围为查询字符串，结束日期补齐为 23:59:59
const formatDateRange = (dates: string[] | undefined): string | undefined => {
  if (!dates || dates.length !== 2) return undefined;
  return `${dates[0]} 00:00:00,${dates[1]} 23:59:59`;
};

// 加载表格数据
const getTableData = async () => {
  loading.value = true;
  try {
    const { createTimeQuery, publishTimeQuery, ...rest } = queryParams;
    const res = await listSpecialZone({
      ...rest,
      // 按排序号升序返回，保证拖动后的顺序与列表一致
      orderByColumn: 'sortOrder',
      isAsc: 'asc',
      createTimeQuery: formatDateRange(createTimeQuery),
      publishTimeQuery: formatDateRange(publishTimeQuery)
    });
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

// 组装排序更新参数
const buildSortPayload = (
  { zoneId, zoneTitle, zoneDesc, backgroundUrl, bannerUrl, publishStatus }: TableRow,
  sortOrder: number
): DtSpecialZoneBo => ({
  zoneId,
  zoneTitle,
  zoneDesc,
  backgroundUrl,
  bannerUrl,
  publishStatus,
  sortOrder
});

// 拖动后仅提交排序号发生变化的记录；排序号按全局连续编号计算，避免第二页覆盖第一页
const syncSortOrder = async (list: TableRow[]) => {
  const pageOffset = (queryParams.pageNum - 1) * queryParams.pageSize;
  const changedList = list
    .map((item, index) => ({ item, sortOrder: pageOffset + index + 1 }))
    .filter(({ item, sortOrder }) => Number(item.sortOrder) !== sortOrder);

  if (!changedList.length) return;

  try {
    await Promise.all(changedList.map(({ item, sortOrder }) => updateSpecialZone(buildSortPayload(item, sortOrder))));
    changedList.forEach(({ item, sortOrder }) => (item.sortOrder = sortOrder)); // 同步本地排序号
    ElMessage.success('排序已保存');
  } catch (error) {
    console.error('更新排序失败:', error);
    ElMessage.error('排序保存失败，请重试');
    getTableData(); // 失败后重新加载，恢复原始排序
  }
};

// 事件源所在表格行的下标（非表格行返回 -1）
const rowIndexOf = (target: EventTarget | null) => {
  const tr = (target as HTMLElement)?.closest?.('tr');
  return tr ? Array.from(tr.parentElement?.children ?? []).indexOf(tr) : -1;
};

// 拖动中的行高亮
const rowClassName = ({ rowIndex }: { rowIndex: number }) => (rowIndex === dragIndex.value ? 'dragging' : '');

// 开始拖动：仅响应序号列手柄，记录起始行
const handleDragStart = (event: DragEvent) => {
  if ((event.target as HTMLElement)?.closest?.('.sort-cell')) dragIndex.value = rowIndexOf(event.target);
};

// 拖动结束（含取消）：清除高亮
const handleDragEnd = () => {
  dragIndex.value = -1;
};

// 放开：移动到目标行并保存排序
const handleDrop = (event: DragEvent) => {
  event.preventDefault();
  const targetIndex = rowIndexOf(event.target);
  if (dragIndex.value < 0 || targetIndex < 0 || dragIndex.value === targetIndex) return;

  const list = [...tableList.value];
  list.splice(targetIndex, 0, ...list.splice(dragIndex.value, 1));
  tableList.value = list;
  syncSortOrder(list);
};

/** 空值占位文本（列表字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 判断单元格是否有有效值（用于状态/图片空态走左对齐「无」） */
const hasCellValue = (value?: string | number | null) => {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string' && value.trim() === '') return false;
  return true;
};

/** 列表文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

// 打开专区数据产品列表（面包屑：专区管理/专区名称）
const openDetail = (row: DtSpecialZoneVo) => {
  router.push({
    path: `/geoSpatialDetail/${row.zoneId}`,
    query: { zoneTitle: row.zoneTitle || '' }
  });
};

// 打开添加弹窗
const handleAdd = () => {
  zoneFormDialogRef.value?.open();
};

// 打开编辑弹窗
const handleEdit = (row: DtSpecialZoneVo) => {
  zoneFormDialogRef.value?.open(row);
};

// 处理表单提交
const handleFormSuccess = async (data: Record<string, any>, isEdit: boolean) => {
  if (isEdit) {
    await updateSpecialZone(data);
    ElMessage.success('编辑成功');
  } else {
    await addSpecialZone(data);
    ElMessage.success('添加成功');
  }
  getTableData();
};

// 上架专区
const handlePublish = async (row: DtSpecialZoneVo) => {
  try {
    await ElMessageBox.confirm(`确认上架专区「${row.zoneTitle}」吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    await changePublishStatus({ zoneId: row.zoneId, publishStatus: '1' });
    ElMessage.success('上架成功');
    getTableData();
  } catch {
    // 用户取消
  }
};

// 下架专区
const handleTakeDown = async (row: DtSpecialZoneVo) => {
  try {
    await ElMessageBox.confirm(`确认下架专区「${row.zoneTitle}」吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    await changePublishStatus({ zoneId: row.zoneId, publishStatus: '2' });
    ElMessage.success('下架成功');
    getTableData();
  } catch {
    // 用户取消
  }
};

// 删除专区
const handleDelete = async (row: DtSpecialZoneVo) => {
  try {
    await ElMessageBox.confirm(`确认删除专区「${row.zoneTitle}」吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    await delSpecialZone([row.zoneId]);
    ElMessage.success('删除成功');
    getTableData();
  } catch {
    // 用户取消
  }
};
</script>

<style lang="scss" scoped>
.query-card {
  border: 0;
  border-radius: 2px;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担；保留卡片内容区零内边距以维持原列表宽度 */
.table-card {
  :deep(.el-card__body) {
    padding: 0;
  }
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

.zone-table {
  color: #334155;
  font-size: 13px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: #111827;
    font-weight: 600;
    background: #fbfcfe;
    white-space: nowrap;
  }

  :deep(.el-table__row) {
    height: 56px;
  }

  :deep(.el-table__body-wrapper td) {
    white-space: nowrap;
  }
}

.thumb-image {
  width: 72px;
  height: 44px;
  border-radius: 4px;
  cursor: pointer;

  :deep(.el-image__inner) {
    width: 100%;
    height: 100%;
  }
}

.sort-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: move;
}

.drag-handle {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

:deep(.el-table__row.dragging) {
  opacity: 0.6;
}
</style>
