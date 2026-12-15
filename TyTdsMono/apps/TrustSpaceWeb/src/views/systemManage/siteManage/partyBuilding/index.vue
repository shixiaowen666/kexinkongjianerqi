<!--
  标题：         党建管理
  功能：         查询并展示党建列表
  说明：         包含多条件筛选、列表分页、排序和删除功能；查询区使用 PageQueryForm
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-06-24
  修改记录：
  修改人：        李杰
    - 2026-06-24：参考党建管理页面完成党建列表
    - 2026-06-24：优化序号列图标显示规律,实现动态图标切换
    - 2026-06-24：将渐变色Logo替换为真实风景图片
    - 2026-06-24：对接真实 API 接口（列表查询、删除、拖拽排序、状态切换）
  修改人：        郭旭东
    - 2026-09-17：查询区改用 PageQueryForm 公共组件
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="80px"
      actions-inline
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <el-card class="table-card" shadow="never">
      <el-table ref="tableRef" v-loading="loading" :data="tableList" class="party-table" row-key="id">
        <el-table-column label="序号" width="70" fixed="left">
          <template #default="{ $index }">
            <div class="sort-cell">
              <img v-if="$index === 0" src="@/assets/images/drag.png" class="drag-handle" title="拖动排序" alt="拖动" />
              <img v-else-if="$index % 2 === 1" src="@/assets/images/drag-arrow.png" class="drag-handle" title="拖动排序" alt="拖动" />
              <img v-else src="@/assets/images/drag-lines.png" class="drag-handle" title="拖动排序" alt="拖动" />
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="buildingTitle" label="党建标题" min-width="220" show-overflow-tooltip />
        <el-table-column label="Logo" min-width="120" align="center">
          <template #default="{ row }">
            <div v-if="row.logoUrl" class="logo-cell">
              <el-image :src="row.logoUrl" fit="cover" style="width: 88px; height: 50px" :preview-src-list="[row.logoUrl]" preview-teleported>
                <template #error>
                  <div class="image-slot">
                    <el-icon><Picture /></el-icon>
                  </div>
                </template>
              </el-image>
            </div>
            <div v-else class="logo-placeholder" />
          </template>
        </el-table-column>
        <el-table-column prop="buildingName" label="名称" min-width="120" show-overflow-tooltip />
        <el-table-column prop="jumpUrl" label="跳转链接" min-width="200" show-overflow-tooltip />
        <el-table-column label="状态" min-width="90" align="center">
          <template #default="{ row }">
            <el-switch v-model="row.status" active-value="1" inactive-value="0" @change="handleStatusChange(row)" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right" align="center">
          <template #default="{ row }">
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
    </el-card>

    <!-- 编辑弹窗 -->
    <PartyEditDialog ref="editDialogRef" @success="handleEditSuccess" />
  </div>
</template>

<script lang="ts" setup name="PartyBuilding">
import { nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Picture } from '@element-plus/icons-vue';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import PartyEditDialog from './PartyEditDialog.vue';
import { fetchPartyBuildingList, batchDeletePartyBuilding, putPartyBuilding } from '@/api/systemManage/partyBuilding';
import type { PartyBuildingVO, PartyBuildingQuery } from '@/api/systemManage/partyBuilding/types';

interface TableRow extends PartyBuildingVO {}

interface QueryParam extends PartyBuildingQuery {}

const statusOptions = [
  { label: '启用', value: '1' },
  { label: '禁用', value: '0' }
];

/** 初始化查询参数 */
const initQuery = (): QueryParam => ({
  buildingTitle: '',
  buildingName: '',
  status: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
const tableList = ref<TableRow[]>([]);
const total = ref(0);
const loading = ref(false);
const tableRef = ref();
const editDialogRef = ref<InstanceType<typeof PartyEditDialog>>();

/** 查询字段配置 */
const queryFields: PageQueryFieldConfig[] = [
  {
    prop: 'buildingTitle',
    label: '党建标题',
    type: 'input',
    placeholder: '请输入党建标题',
    clearable: true
  },
  {
    prop: 'buildingName',
    label: '党建名称',
    type: 'input',
    placeholder: '请输入党建名称',
    clearable: true
  },
  {
    prop: 'status',
    label: '状态',
    type: 'select',
    placeholder: '请选择状态',
    clearable: true,
    options: statusOptions
  }
];

let dragIndex = -1;
let dragListeners: Array<{ el: HTMLElement; handlers: Record<string, EventListener> }> = [];

/** 加载党建列表 */
const loadTableData = async () => {
  loading.value = true;
  try {
    // 添加排序参数，按sortOrder升序排列
    const params = {
      ...queryParams,
      orderByColumn: 'sortOrder',
      isAsc: 'asc'
    };

    const data = await fetchPartyBuildingList(params);

    if (data.rows) {
      tableList.value = data.rows;
      total.value = data.total || 0;
    } else {
      tableList.value = [];
      total.value = 0;
    }
  } catch (err) {
    console.error('数据请求失败:', err);
    ElMessage.error('数据加载失败');
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
    initRowDrag();
  }
};

/** 同步拖拽后的排序号到后端 */
const syncSortOrder = async (list: TableRow[]) => {
  try {
    // 准备批量更新的数据
    const updatePromises = list.map((item, index) => {
      const newSortOrder = index + 1;
      // 只更新排序号改变的记录
      if (item.sortOrder !== newSortOrder) {
        return putPartyBuilding({
          buildingId: item.buildingId,
          buildingTitle: item.buildingTitle,
          buildingName: item.buildingName,
          logoUrl: item.logoUrl,
          jumpUrl: item.jumpUrl,
          sortOrder: newSortOrder,
          status: item.status
        });
      }
      return Promise.resolve();
    });

    // 等待所有更新完成
    await Promise.all(updatePromises);

    // 更新本地数据的sortOrder
    list.forEach((item, index) => {
      item.sortOrder = index + 1;
    });

    ElMessage.success('排序已保存');
  } catch (error) {
    console.error('更新排序失败:', error);
    ElMessage.error('排序保存失败，请重试');
    // 失败后重新加载数据，恢复原始排序
    loadTableData();
  }
};

/** 清理行拖拽事件监听 */
const clearDragListeners = () => {
  dragListeners.forEach(({ el, handlers }) => {
    Object.entries(handlers).forEach(([event, handler]) => {
      el.removeEventListener(event, handler);
    });
  });
  dragListeners = [];
};

/** 初始化表格行拖拽排序 */
const initRowDrag = () => {
  nextTick(() => {
    clearDragListeners();
    const tbody = tableRef.value?.$el?.querySelector('.el-table__body-wrapper tbody') as HTMLElement | null;
    if (!tbody) return;

    const rows = Array.from(tbody.querySelectorAll('tr')) as HTMLElement[];
    rows.forEach((row, index) => {
      row.classList.add('drag-row');

      const onDragStart = () => {
        dragIndex = index;
        row.classList.add('dragging');
      };
      const onDragEnd = () => {
        dragIndex = -1;
        row.classList.remove('dragging');
      };
      const onDragOver = (event: Event) => {
        event.preventDefault();
      };
      const onDrop = async (event: Event) => {
        event.preventDefault();
        if (dragIndex < 0 || dragIndex === index) return;

        const currentList = [...tableList.value];
        const [moved] = currentList.splice(dragIndex, 1);
        currentList.splice(index, 0, moved);
        tableList.value = currentList;

        // 调用批量更新保存排序
        await syncSortOrder(currentList);

        // 重新初始化拖拽
        initRowDrag();
      };

      const handlers: Record<string, EventListener> = {
        dragstart: onDragStart,
        dragend: onDragEnd,
        dragover: onDragOver,
        drop: onDrop
      };

      Object.entries(handlers).forEach(([event, handler]) => {
        row.addEventListener(event, handler);
      });
      row.setAttribute('draggable', 'true');
      dragListeners.push({ el: row, handlers });
    });
  });
};

/** 查询 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 重置查询条件 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

/** 分页切换 */
const changePage = () => {
  loadTableData();
};

/** 打开编辑弹窗 */
const handleEdit = (row: TableRow) => {
  editDialogRef.value?.open(row);
};

/** 编辑成功后刷新列表 */
const handleEditSuccess = () => {
  loadTableData();
};

/** 切换启用/禁用状态 */
const handleStatusChange = async (row: TableRow) => {
  const originalStatus = row.status;
  try {
    await putPartyBuilding({
      buildingId: row.buildingId,
      buildingTitle: row.buildingTitle,
      buildingName: row.buildingName,
      logoUrl: row.logoUrl,
      jumpUrl: row.jumpUrl,
      sortOrder: row.sortOrder,
      status: row.status
    });
    ElMessage.success(row.status === '1' ? '已启用' : '已禁用');
  } catch (error) {
    console.error('状态切换失败:', error);
    row.status = originalStatus;
    ElMessage.error('状态切换失败');
  }
};

/** 删除党建记录 */
const handleDelete = async (row: TableRow) => {
  await ElMessageBox.confirm(`是否确认删除「${row.buildingName}」？`, '提示', {
    type: 'warning'
  });

  try {
    await batchDeletePartyBuilding([row.buildingId]);
    ElMessage.success('删除成功');
    loadTableData();
  } catch (error) {
    console.error('删除失败:', error);
    ElMessage.error('删除失败');
  }
};

watch(
  () => tableList.value.length,
  () => initRowDrag()
);

onMounted(() => {
  loadTableData();
});

onUnmounted(() => {
  clearDragListeners();
  tableList.value = [];
  Object.assign(queryParams, initQuery());
});
</script>

<style lang="scss" scoped>
.table-card {
  border: 0;
  border-radius: 2px;
  height: auto;

  :deep(.el-card__body) {
    padding: 0;
  }
}

.party-table {
  color: #334155;
  font-size: 13px;
}

.sort-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  span {
    font-size: 13px;
    color: #334155;
  }
}

.drag-handle {
  width: 16px;
  height: 16px;
  color: #94a3b8;
  cursor: move;
  flex-shrink: 0;
}

:deep(.drag-row.dragging) {
  opacity: 0.6;
}

.logo-cell {
  display: flex;
  justify-content: center;

  .el-image {
    border-radius: 4px;
    cursor: pointer;
  }
}

.image-slot {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  background: #f5f7fa;
  color: #909399;
  font-size: 24px;
}

.logo-placeholder {
  width: 88px;
  height: 50px;
  margin: 0;
  background: #e5e7eb;
  border-radius: 2px;
}
</style>
