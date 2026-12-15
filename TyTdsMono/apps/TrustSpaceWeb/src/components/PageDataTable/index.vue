<!--
  标题：      PageDataTable/index.vue
  功能：      列表页数据表格封装组件
  说明：      支持配置化列、状态列、toolbar/actions 插槽、分页
  当前版本：   1.0
  开发信息：   Created by 郭旭东 2026-06-24
-->
<template>
  <div class="page-data-table">
    <div v-if="!toolbarInside && $slots.toolbar" class="table-top-bar">
      <slot name="toolbar" />
    </div>
    <el-card class="table-card" :class="{ 'table-card--toolbar-inside': toolbarInside }" shadow="never">
      <div v-if="toolbarInside && $slots.toolbar" class="table-top-bar table-top-bar--inside">
        <slot name="toolbar" />
      </div>
      <el-table
        ref="tableRef"
        :data="data"
        :row-key="rowKey"
        :border="border"
        :stripe="stripe"
        :class="tableClass"
        :empty-text="emptyText"
        v-loading="loading"
        @selection-change="handleSelectionChange"
      >
        <template v-for="column in columns" :key="getColumnKey(column)">
          <el-table-column
            v-if="column.type === 'index'"
            type="index"
            :label="column.label"
            :width="column.width"
            :align="column.align"
            :fixed="column.fixed"
            :class-name="column.className"
          />
          <el-table-column
            v-else-if="column.type === 'selection'"
            type="selection"
            :label="column.label"
            :width="column.width"
            :align="column.align"
            :fixed="column.fixed"
            :class-name="column.className"
            :selectable="column.selectable"
            :reserve-selection="column.reserveSelection"
          />
          <el-table-column
            v-else-if="column.type === 'image'"
            :prop="column.prop"
            :label="column.label"
            :width="column.width"
            :min-width="column.minWidth"
            :align="column.align || 'center'"
            :fixed="column.fixed"
            :show-overflow-tooltip="column.showOverflowTooltip"
            :class-name="column.className"
          >
            <template #default="{ row }">
              <ImagePreview
                v-if="row[column.prop!]"
                :src="String(row[column.prop!])"
                :width="column.imageWidth || 60"
                :height="column.imageHeight || 60"
              />
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column
            v-else-if="column.type === 'status'"
            :prop="column.prop"
            :label="column.label"
            :width="column.width"
            :min-width="column.minWidth"
            :align="column.align"
            :fixed="column.fixed"
            :class-name="column.className"
          >
            <template #default="{ row }">
              <slot v-if="$slots[getColumnSlotName(column)]" :name="getColumnSlotName(column)" :row="row" :value="row[column.prop!]" />
              <span v-else :class="getStatusClass(column, row[column.prop!])">
                <i class="status-dot"></i>
                {{ getStatusLabel(column, row[column.prop!], row) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column
            v-else-if="column.slot"
            :prop="column.prop"
            :label="column.label"
            :width="column.width"
            :min-width="column.minWidth"
            :align="column.align"
            :fixed="column.fixed"
            :show-overflow-tooltip="column.showOverflowTooltip"
            :class-name="column.className"
          >
            <template #default="scope">
              <slot :name="column.slot" v-bind="scope" />
            </template>
          </el-table-column>
          <el-table-column
            v-else
            :prop="column.prop"
            :label="column.label"
            :width="column.width"
            :min-width="column.minWidth"
            :align="column.align"
            :fixed="column.fixed"
            :show-overflow-tooltip="column.showOverflowTooltip"
            :formatter="getColumnFormatter(column)"
            :class-name="column.className"
          />
        </template>
        <slot />
      </el-table>

      <pagination
        v-if="showPagination"
        v-show="total > 0"
        v-model:page="currentPage"
        v-model:limit="pageSize"
        :total="total"
        @pagination="handlePagination"
      />
    </el-card>
  </div>
</template>

<script lang="ts" setup name="PageDataTable">
import { computed, ref } from 'vue';
import type { TableInstance } from 'element-plus';
import ImagePreview from '@/components/ImagePreview/index.vue';
import type { PageDataTableProps, PageTableColumn } from './types';

const props = withDefaults(defineProps<PageDataTableProps>(), {
  total: 0,
  page: 1,
  limit: 10,
  loading: false,
  rowKey: 'id',
  border: true,
  stripe: false,
  tableClass: '',
  showPagination: true,
  toolbarInside: false
});

const emit = defineEmits<{
  'update:page': [value: number];
  'update:limit': [value: number];
  pagination: [payload: { page: number; limit: number }];
  'selection-change': [selection: Record<string, unknown>[]];
}>();

const tableRef = ref<TableInstance>();

const currentPage = computed({
  get: () => props.page,
  set: (val: number) => emit('update:page', val)
});

const pageSize = computed({
  get: () => props.limit,
  set: (val: number) => emit('update:limit', val)
});

const getColumnKey = (column: PageTableColumn) => column.prop || column.label;

const getColumnSlotName = (column: PageTableColumn) => column.slot || `column-${column.prop}`;

const getStatusType = (column: PageTableColumn, value: unknown) => {
  const statusValue = value == null ? '' : String(value);
  return column.statusTypeMap?.[statusValue] || 'pending';
};

const getStatusClass = (column: PageTableColumn, value: unknown) => {
  const prefix = column.statusClassPrefix || 'table-status';
  return [`${prefix}`, `${prefix}-${getStatusType(column, value)}`];
};

const getStatusLabel = (column: PageTableColumn, value: unknown, row: Record<string, unknown>) => {
  if (column.statusFormatter) {
    return column.statusFormatter(value, row);
  }
  return value == null ? '' : String(value);
};

const getColumnFormatter = (column: PageTableColumn) => {
  if (!column.formatter) {
    return undefined;
  }
  return (row: Record<string, unknown>, _column: unknown, cellValue: unknown) => {
    return column.formatter!(cellValue, row);
  };
};

const handlePagination = (payload: { page: number; limit: number }) => {
  emit('pagination', payload);
};

const handleSelectionChange = (selection: Record<string, unknown>[]) => {
  emit('selection-change', selection);
};

const clearSelection = () => {
  tableRef.value?.clearSelection();
};

const toggleRowSelection = (row: Record<string, unknown>, selected?: boolean) => {
  tableRef.value?.toggleRowSelection(row, selected);
};

const toggleAllSelection = () => {
  tableRef.value?.toggleAllSelection();
};

const getSelectionRows = () => {
  return tableRef.value?.getSelectionRows() ?? [];
};

defineExpose({
  tableRef,
  clearSelection,
  toggleRowSelection,
  toggleAllSelection,
  getSelectionRows
});
</script>

<style lang="scss" scoped>
.table-top-bar {
  margin: 0 16px 16px;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}

.table-top-bar--inside {
  margin: 0 0 16px;
  padding: 0;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}

.table-card {
  border: 0;
  border-radius: 2px;
}

.table-card--toolbar-inside {
  :deep(.el-card__body) {
    padding: 16px 16px 0 !important;
  }
}

.table-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  line-height: 1;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
</style>
