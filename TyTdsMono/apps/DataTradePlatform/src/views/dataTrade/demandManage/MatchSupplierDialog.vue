<!--
  标题：         MatchSupplierDialog.vue
  功能：         平台侧需求匹配数商弹窗
  说明：         提供候选数商查询、筛选、分页选择与确认匹配能力
  当前版本：     1.1
  创建信息：     Created by anran on 2026-07-24
  修改记录：
  修改人：       沈鑫
    -  2026-10-16：弹窗标题、列表圆角、按钮颜色对齐平台其他弹窗
    -  2026-11-09：分页器固定底部改造：弹窗 body 固定高度纵向 flex，表格区 flex:1 内部滚动（el-table height=100%），筛选区、已选与分页行、底部按钮行不参与高度分配
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    title="匹配数商"
    width="1220px"
    append-to-body
    destroy-on-close
    :show-close="true"
    class="match-supplier-dialog"
    @closed="handleClosed"
  >

    <div class="match-supplier-dialog__toolbar">
      <el-form :inline="true" class="match-supplier-dialog__form">
        <el-form-item label="主体名称">
          <el-input v-model="orgName" class="query-item-width" clearable placeholder="请输入主体名称" />
        </el-form-item>
        <el-form-item label-width="0" class="match-supplier-dialog__form-actions">
          <el-button type="primary" icon="Search" :loading="loading" @click="handleSearch">查找</el-button>
          <el-button type="primary" plain icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>

        <el-form-item label-width="0" class="match-supplier-dialog__filters-item">
          <span class="match-supplier-dialog__filters-label">筛选:</span>
          <button
            v-for="item in identityOptions"
            :key="item.value"
            type="button"
            class="match-supplier-dialog__filter-chip"
            :class="{ 'is-active': identityFilter === item.value }"
            @click="handleFilterChange(item.value)"
          >
            {{ item.label }}
          </button>
        </el-form-item>
      </el-form>
    </div>

    <div class="match-supplier-dialog__table-wrap" v-loading="loading">
      <el-table :data="pagedSupplierList" class="match-supplier-dialog__table" row-key="userId" height="100%" @row-click="handleRowClick">
        <el-table-column width="56" align="center">
          <template #header>
            <el-checkbox :model-value="isCurrentPageAllSelected" :indeterminate="isCurrentPageIndeterminate" @change="handleToggleCurrentPage" />
          </template>
          <template #default="{ row }">
            <el-checkbox :model-value="isRowChecked(row)" @change="handleCheckboxChange(row, $event)" @click.stop />
          </template>
        </el-table-column>
        <el-table-column prop="supplierCode" label="数商ID" width="190" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.supplierCode" class="supplier-id-pill">{{ row.supplierCode }}</span>
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column prop="orgName" label="主体名称" width="170" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.orgName || '无' }}
          </template>
        </el-table-column>
        <el-table-column prop="creditCode" label="统一社会信用代码" width="140" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.creditCode || '无' }}
          </template>
        </el-table-column>
        <el-table-column prop="subjectTypeName" label="主体类型" width="140" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.subjectTypeName" class="type-pill">{{ row.subjectTypeName }}</span>
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column prop="tags" label="标签" width="140" show-overflow-tooltip>
          <template #default="{ row }">
            <div v-if="tagLabels(row).length" class="tag-pill-list">
              <span v-for="(tag, index) in tagLabels(row)" :key="index" class="tag-pill">{{ tag }}</span>
            </div>
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column prop="contactName" label="联系人" width="100" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.contactName || '无' }}
          </template>
        </el-table-column>
        <el-table-column prop="contactPhone" label="联系电话" width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.contactPhone || '无' }}
          </template>
        </el-table-column>
        <el-table-column prop="settleTime" label="入驻时间" width="110" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.settleTime || '无' }}
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="match-supplier-dialog__meta">
      <div class="match-supplier-dialog__selected">
        已选 <span>{{ selectedCount }}</span> 个数商
      </div>
      <pagination
        v-if="supplierList.length > pageSize"
        v-model:page="currentPage"
        v-model:limit="pageSize"
        :total="supplierList.length"
        :page-sizes="[5, 10, 20, 50]"
      />
    </div>

    <div class="match-supplier-dialog__footer">
      <div class="match-supplier-dialog__tip">点击复选框选择数商，确认已匹配需求</div>
      <div class="match-supplier-dialog__actions">
        <el-button v-hasPermi="['trade:response:adminMatch']" type="primary" :loading="submitLoading" @click="handleConfirm">
          确认匹配
        </el-button>
      </div>
    </div>
  </el-dialog>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { adminMatchSupplier, listAvailableSupplier, type AvailableSupplierListItem } from '@/api/dataTrade/demandManage';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';

type IdentityFilterValue = 'all' | '1' | '0' | '2';

const props = defineProps<{
  modelValue: boolean;
  demandId?: number | string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  success: [];
}>();

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const identityOptions: Array<{ label: string; value: IdentityFilterValue }> = [
  { label: '全部', value: 'all' },
  { label: '法人或其他组织', value: '1' },
  { label: '个人', value: '0' }
  // { label: '法人或其他组织的经办人', value: '2' }
];

const loading = ref(false);
const submitLoading = ref(false);
const supplierList = ref<AvailableSupplierListItem[]>([]);
const selectedSupplierIds = ref<Array<number | string>>([]);
const orgName = ref('');
const identityFilter = ref<IdentityFilterValue>('all');
const currentPage = ref(1);
const pageSize = ref(5);
const industryOptions = ref<IndustryCategoryOption[]>([]);

// 标签（行业分类code）转换为行业名称，未匹配到时展示原值。
const tagLabels = (row: AvailableSupplierListItem): string[] => {
  const tags = row.tags || [];
  return tags
    .filter((tag) => tag !== undefined && tag !== null && tag !== '')
    .map((tag) => industryOptions.value.find((item) => String(item.value) === String(tag))?.label || String(tag));
};

// 加载行业分类选项。
const loadIndustryOptions = async () => {
  if (industryOptions.value.length) {
    return;
  }
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

// 加载可选供方列表。
const loadSupplierList = async () => {
  if (!props.demandId) {
    supplierList.value = [];
    return;
  }
  loading.value = true;
  try {
    const trimmedOrgName = orgName.value.trim();
    const personOrCompany = identityFilter.value === 'all' ? undefined : identityFilter.value;
    const res = await listAvailableSupplier({
      demandId: props.demandId,
      pageNum: 1,
      pageSize: 999,
      ...(trimmedOrgName ? { orgName: trimmedOrgName } : {}),
      ...(personOrCompany !== undefined ? { personOrCompany } : {})
    });
    supplierList.value = res.rows || [];
  } finally {
    loading.value = false;
  }
};

// 当前页数据。
const pagedSupplierList = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return supplierList.value.slice(start, start + pageSize.value);
});

// 已选数量。
const selectedCount = computed(() => selectedSupplierIds.value.length);

// 判断当前行是否选中。
const isRowChecked = (row: AvailableSupplierListItem) => {
  return selectedSupplierIds.value.some((item) => String(item) === String(row.userId || ''));
};

// 当前页是否全选。
const isCurrentPageAllSelected = computed(() => {
  const rows = pagedSupplierList.value.filter((item) => item.userId);
  return !!rows.length && rows.every((row) => isRowChecked(row));
});

// 当前页是否半选。
const isCurrentPageIndeterminate = computed(() => {
  const rows = pagedSupplierList.value.filter((item) => item.userId);
  if (!rows.length) return false;
  const checkedCount = rows.filter((row) => isRowChecked(row)).length;
  return checkedCount > 0 && checkedCount < rows.length;
});

// 修正当前页码。
const syncPageWithinRange = () => {
  const maxPage = Math.max(1, Math.ceil(supplierList.value.length / pageSize.value));
  if (currentPage.value > maxPage) {
    currentPage.value = maxPage;
  }
};

// 执行查询。
const handleSearch = () => {
  currentPage.value = 1;
  loadSupplierList();
};

// 重置筛选条件。
const handleReset = () => {
  orgName.value = '';
  identityFilter.value = 'all';
  currentPage.value = 1;
  loadSupplierList();
};

// 切换主体筛选。
const handleFilterChange = (value: IdentityFilterValue) => {
  identityFilter.value = value;
  currentPage.value = 1;
  loadSupplierList();
};

// 切换单行选中状态。
const toggleRowSelection = (row: AvailableSupplierListItem) => {
  if (!row.userId) return;
  if (isRowChecked(row)) {
    selectedSupplierIds.value = selectedSupplierIds.value.filter((item) => String(item) !== String(row.userId));
    return;
  }
  selectedSupplierIds.value = [...selectedSupplierIds.value, row.userId];
};

// 处理勾选框变化。
const handleCheckboxChange = (row: AvailableSupplierListItem, checked: string | number | boolean) => {
  if (!row.userId) return;
  if (checked) {
    if (!isRowChecked(row)) {
      selectedSupplierIds.value = [...selectedSupplierIds.value, row.userId];
    }
    return;
  }
  selectedSupplierIds.value = selectedSupplierIds.value.filter((item) => String(item) !== String(row.userId));
};

// 点击行切换选中。
const handleRowClick = (row: AvailableSupplierListItem) => {
  toggleRowSelection(row);
};

// 切换当前页全选。
const handleToggleCurrentPage = (checked: string | number | boolean) => {
  const currentPageIds = pagedSupplierList.value.map((item) => item.userId).filter(Boolean) as Array<number | string>;
  if (checked) {
    const merged = new Map<string, number | string>();
    [...selectedSupplierIds.value, ...currentPageIds].forEach((item) => {
      merged.set(String(item), item);
    });
    selectedSupplierIds.value = Array.from(merged.values());
    return;
  }
  selectedSupplierIds.value = selectedSupplierIds.value.filter((item) => !currentPageIds.some((id) => String(id) === String(item)));
};

// 提交匹配结果。
const handleConfirm = async () => {
  if (!props.demandId) {
    ElMessage.warning('需求ID不存在');
    return;
  }
  if (!selectedSupplierIds.value.length) {
    ElMessage.warning('请选择匹配数商');
    return;
  }
  submitLoading.value = true;
  try {
    await adminMatchSupplier({
      demandId: props.demandId!,
      supplierUserIds: selectedSupplierIds.value
    });
    ElMessage.success('匹配成功');
    emit('success');
    dialogVisible.value = false;
  } finally {
    submitLoading.value = false;
  }
};

// 重置弹窗状态。
const resetState = () => {
  selectedSupplierIds.value = [];
  orgName.value = '';
  identityFilter.value = 'all';
  currentPage.value = 1;
  pageSize.value = 5;
  supplierList.value = [];
};

// 弹窗关闭后清空状态。
const handleClosed = () => {
  resetState();
};

watch([() => props.modelValue, () => props.demandId], ([visible, demandId], [prevVisible, prevDemandId]) => {
  if (!visible || !demandId) {
    return;
  }
  const openedNow = visible && !prevVisible;
  const demandChangedWhileOpen = visible && prevVisible && demandId !== prevDemandId;
  if (openedNow || demandChangedWhileOpen) {
    loadIndustryOptions();
    loadSupplierList();
  }
});

watch([supplierList, pageSize], () => {
  syncPageWithinRange();
});

onMounted(() => {
  loadIndustryOptions();
});
</script>

<style lang="scss" scoped>
.match-supplier-dialog {
  // 弹窗 body 固定高度纵向 flex：表格区 flex:1 内部滚动，筛选/已选分页行/底部按钮行 flex-shrink:0 常驻
  :deep(.el-dialog__body) {
    height: 70vh;
    padding: 16px 24px 20px;
    background: #fff;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
}

.match-supplier-dialog__toolbar {
  padding: 0 0 18px;
  flex-shrink: 0;
}

.match-supplier-dialog__form {
  :deep(.el-form-item) {
    margin-bottom: 12px;
    margin-right: 16px;
  }

  .query-item-width {
    width: 220px;
  }
}

.match-supplier-dialog__filters-item {
  :deep(.el-form-item__content) {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }
}

.match-supplier-dialog__filters-label {
  color: #667a96;
  font-size: 14px;
}

.match-supplier-dialog__filter-chip {
  height: 32px;
  padding: 0 14px;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
  background: #fff;
  color: #606266;
  font-size: 14px;
  cursor: pointer;

  &.is-active {
    border-color: #177fff;
    background: #177fff;
    color: #fff;
  }
}

.match-supplier-dialog__table-wrap {
  padding: 0;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.match-supplier-dialog__table {
  border: 1px solid #e7eef8;
  border-radius: 4px;
  overflow: hidden;
  flex: 1;
  min-height: 0;

  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }

  :deep(th.el-table__cell) {
    height: 48px;
    background: #f7faff;
    color: #71839c;
    font-size: 14px;
    font-weight: 500;
  }

  :deep(td.el-table__cell) {
    height: 56px;
    color: #23324b;
    font-size: 14px;
  }

  :deep(.el-table__row) {
    cursor: pointer;
  }
}

.supplier-id-pill,
.type-pill,
.tag-pill {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 4px;
  font-size: 14px;
}

.supplier-id-pill {
  background: #eef4ff;
  color: #2f63b9;
}

.type-pill {
  background: #edf4ff;
  color: #6081c6;
}

.tag-pill-list {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.tag-pill {
  background: #f3f5f8;
  color: #677991;
}

.match-supplier-dialog__empty {
  padding: 26px 0;
  color: #96a3b6;
  text-align: center;
}

.match-supplier-dialog__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 0 0;
  color: #607089;
  font-size: 14px;
  flex-shrink: 0; // 已选数与分页行常驻表格区底部，不随内容浮动

  :deep(.pagination-container) {
    margin: 0;
    padding: 0;
    background: transparent;
  }
}

.match-supplier-dialog__selected span {
  color: #2e7bff;
  font-weight: 700;
}

.match-supplier-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
  margin: 16px 0 0;
  padding: 16px 0 0;
  border-top: 1px solid #edf2f8;
  flex-shrink: 0; // 底部按钮行常驻弹窗底部
}

.match-supplier-dialog__tip {
  color: #606266;
  font-size: 14px;
  white-space: nowrap;
}

.match-supplier-dialog__actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
</style>
