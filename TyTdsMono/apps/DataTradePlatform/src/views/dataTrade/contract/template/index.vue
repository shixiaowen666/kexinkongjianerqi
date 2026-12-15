<!--
  标题：         合同模板管理
  功能：         查询并展示合同模板列表
  说明：         包含多条件筛选、列表分页、新增、详情跳转和编辑/发布/下架能力
  当前版本：     1.4
  创建信息：     Created by 姚磊 on 2026-06-11
  修改记录：
  修改人：        李杰
    - 2026-06-24：优化状态显示样式（添加圆点+颜色）
  修改人：        姚磊
    - 2026-06-11：完成合同模板列表页面
  修改人：       周鹤松
    -  2026-07-01 列表筛选区域按大屏4列，小屏3列优化
  修改人：       郭旭东
    -  2026-07-14：对接 GET /data-trade/contractTemplate/list
    -  2026-07-14：对接 DELETE /data-trade/contractTemplate/{ids}
    -  2026-07-14：对接 PUT /data-trade/contractTemplate/changeStatus/{id}
    -  2026-07-15：来源 Tab 改用字典 dt_contract_template_sourcetype
    -  2026-07-15：对接 GET /data-trade/contractTemplate/count 统计顶部 Tab 数量
    -  2026-07-20：移除接口字段映射，前端字段对齐接口（templateName/templateType）
    -  2026-07-20：使用 PageQueryForm、PageDataTable 改造页面
    -  2026-08-14：列表类型列按字典 dt_contract_template_type 转换展示
    -  2026-09-09：列表状态色改用 @/utils/statusTone + list-status-tone 全局样式
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-17：查询区（Tab+表单）业务页统一整体内边距 16px，label-width 140px 避免标签截断（不改公共组件）
    -  2026-10-15：筛选条件标签与上方来源 Tab 左对齐
    -  2026-10-16：标签左对齐改由 PageQueryForm 统一处理
-->
<template>
  <div class="list-page">
    <div class="contract-template-query">
      <PageQueryForm
        :model="queryParams"
        :fields="queryFields"
        :loading="false"
        label-width="95px"
        input-background="#f7f8fa"
        reset-button-type="primary"
        :actions-inline="true"
        :reset-fields-on-reset="false"
        @search="handleSearch"
        @reset="handleReset"
      >
        <template #header>
          <el-tabs v-model="queryParams.sourceType" @tab-change="handleCategoryChange">
            <el-tab-pane v-for="item in categoryOptions" :key="item.value" :name="item.value">
              <template #label>
                <span>{{ item.label }}</span>
                <span class="status-tab-count">{{ categoryCountMap[item.value] ?? 0 }}</span>
              </template>
            </el-tab-pane>
          </el-tabs>
        </template>
      </PageQueryForm>
    </div>

    <PageDataTable
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      :loading="loading"
      table-class="template-table"
      @pagination="changePage"
    >
      <template #toolbar>
        <el-button type="primary" icon="Plus" @click="handleAdd">新建</el-button>
      </template>
      <template #column-templateType="{ row }">
        {{ getTypeLabel(row.templateType) }}
      </template>
      <template #column-status="{ row }"><dict-tag :options="contract_template_status" :value="row.status" /></template>
      <template #actions="{ row }">
        <el-button type="primary" link @click="openDetail(row)">详情</el-button>
        <template v-if="isDraft(row)">
          <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
          <el-button type="primary" link @click="handleDelete(row)">删除</el-button>
          <el-button type="primary" link @click="handlePublish(row)">发布</el-button>
        </template>
        <template v-else-if="isPublished(row)">
          <el-button type="primary" link @click="handleUnpublish(row)">下架</el-button>
        </template>
      </template>
    </PageDataTable>

    <TemplateFormDialog ref="formDialogRef" @success="handleFormSuccess" />
  </div>
</template>

<script lang="ts" setup name="DataTradeContractTemplate">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageQueryFieldConfig } from '@trustspace/components';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import {
  changeContractTemplateStatus,
  countContractTemplate,
  delContractTemplate,
  listDataTradeContractTemplate
} from '@/api/dataTrade/contract/template';
import {
  CONTRACT_TEMPLATE_SHELF_ACTION,
  CONTRACT_TEMPLATE_STATUS,
  type ContractTemplateListQuery,
  type DtContractTemplateVo
} from '@/api/dataTrade/contract/template/types';
import TemplateFormDialog from './components/templateFormDialog.vue';
import { selectDictLabel } from '@/utils/ruoyi';

/** 单元格空值统一展示「无」 */
const emptyCellText = (value: unknown) => (value == null || value === '' ? '无' : String(value));

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { dt_contract_template_sourcetype, dt_contract_template_type, contract_template_status } = toRefs<any>(
  proxy?.useDict('dt_contract_template_sourcetype', 'dt_contract_template_type', 'contract_template_status')
);

interface QueryParam extends ContractTemplateListQuery {
  /** 来源 Tab：all 表示全部，其余为字典 dt_contract_template_sourcetype 的 value */
  sourceType: string;
  pageNum: number;
  pageSize: number;
}

const queryFields: PageQueryFieldConfig[] = [
  {
    prop: 'templateName',
    label: '合同名称',
    type: 'input',
    placeholder: '请输入合同名称'
  },
  {
    prop: 'templateNo',
    label: '合同模板编号',
    type: 'input',
    placeholder: '请输入合同模板编号'
  },
  {
    prop: 'status',
    label: '状态',
    type: 'select',
    options: contract_template_status.value || [],
    placeholder: '请选择状态'
  }
];

const tableColumns: PageTableColumn[] = [
  { prop: 'templateNo', label: '合同模板编号', minWidth: 150, fixed: 'left', showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'templateName', label: '合同名称', minWidth: 120, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'templateType', label: '类型', minWidth: 100, showOverflowTooltip: true, slot: 'column-templateType' },
  { prop: 'fileName', label: '文件', minWidth: 150, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'status', label: '状态', width: 90, align: 'center', showOverflowTooltip: true, slot: 'column-status' },
  { prop: 'createByName', label: '创建人', minWidth: 110, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { prop: 'createTime', label: '创建时间', width: 180, showOverflowTooltip: true, formatter: (v) => emptyCellText(v) },
  { label: '操作', minWidth: 180, fixed: 'right', align: 'center', slot: 'actions' }
];

/** Tab：全部 + 字典来源类型 */
const categoryOptions = computed(() => {
  const dictOptions = (dt_contract_template_sourcetype.value || []) as Array<{
    label: string;
    value: string | number;
  }>;
  return [
    { label: '全部', value: 'all' },
    ...dictOptions.map((item) => ({
      label: item.label,
      value: String(item.value)
    }))
  ];
});

const initQuery = (): QueryParam => ({
  templateNo: '',
  templateName: '',
  status: '',
  sourceType: 'all',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
const tableList = ref<DtContractTemplateVo[]>([]);
const total = ref(0);
const loading = ref(false);
const categoryCountMap = ref<Record<string, number>>({
  all: 0
});
const formDialogRef = ref<InstanceType<typeof TemplateFormDialog>>();

const buildListQuery = (): ContractTemplateListQuery => ({
  templateName: queryParams.templateName || undefined,
  templateNo: queryParams.templateNo || undefined,
  status: queryParams.status || undefined,
  sourceType: queryParams.sourceType === 'all' ? undefined : queryParams.sourceType,
  pageNum: queryParams.pageNum,
  pageSize: queryParams.pageSize
});

/** 通过 count 接口获取顶部 Tab 数量：value=全部，value${枚举}=对应来源 */
const loadCategoryCounts = async () => {
  try {
    const res = await countContractTemplate({
      templateName: queryParams.templateName || undefined,
      templateNo: queryParams.templateNo || undefined,
      status: queryParams.status || undefined
    });
    const data = (res?.data || {}) as Record<string, number | undefined>;
    const next: Record<string, number> = {
      all: Number(data.value ?? 0)
    };
    categoryOptions.value.forEach((item) => {
      if (item.value === 'all') return;
      next[item.value] = Number(data[`value${item.value}`] ?? 0);
    });
    categoryCountMap.value = next;
  } catch (err) {
    console.error('合同模板来源 Tab 统计失败：', err);
  }
};

const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listDataTradeContractTemplate(buildListQuery());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } catch (err) {
    console.error('合同模板列表请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const refreshPageData = async () => {
  await Promise.all([loadTableData(), loadCategoryCounts()]);
};

/** 列表状态：按 dictValue 解析色阶（已下架 / 已发布） */

/** 类型：字典 value -> label */
const getTypeLabel = (value?: string | number) => {
  if (value == null || value === '') return '无';
  return selectDictLabel(dt_contract_template_type.value || [], value) || String(value);
};

const isDraft = (row: DtContractTemplateVo) => String(row.status ?? '') === CONTRACT_TEMPLATE_STATUS.DRAFT;

const isPublished = (row: DtContractTemplateVo) => String(row.status ?? '') === CONTRACT_TEMPLATE_STATUS.PUBLISHED;

const getRowId = (row: DtContractTemplateVo) => (row.id != null && row.id !== '' ? String(row.id) : '');

const handleCategoryChange = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

const openDetail = (row: DtContractTemplateVo) => {
  const id = getRowId(row);
  if (!id) {
    ElMessage.warning('未找到合同模板 ID');
    return;
  }
  router.push(`/dataTradeTemplateDetail/templateDetail/${id}`);
};

const handleAdd = () => {
  formDialogRef.value?.open('add');
};

const handleEdit = (row: DtContractTemplateVo) => {
  formDialogRef.value?.open('edit', row);
};

const handleFormSuccess = () => {
  refreshPageData();
};

const handleDelete = (row: DtContractTemplateVo) => {
  const id = getRowId(row);
  if (!id) {
    ElMessage.warning('未找到可删除的合同模板');
    return;
  }

  ElMessageBox.confirm(`确认删除模板「${row.templateName || ''}」吗？`, '提示', {
    type: 'warning'
  })
    .then(async () => {
      try {
        await delContractTemplate(id);
        ElMessage.success('删除成功');
        await refreshPageData();
      } catch (err) {
        console.error('删除合同模板失败：', err);
      }
    })
    .catch(() => undefined);
};

const handlePublish = (row: DtContractTemplateVo) => {
  const id = getRowId(row);
  if (!id) {
    ElMessage.warning('未找到可发布的合同模板');
    return;
  }

  ElMessageBox.confirm(`确认发布合同模板「${row.templateName || ''}」吗？发布后该模板将可供用户使用。`, '发布确认', {
    confirmButtonText: '确认发布',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        await changeContractTemplateStatus(id, CONTRACT_TEMPLATE_SHELF_ACTION.SHELF_ON);
        ElMessage.success('发布成功');
        await refreshPageData();
      } catch (err) {
        console.error('发布合同模板失败：', err);
      }
    })
    .catch(() => undefined);
};

const handleUnpublish = (row: DtContractTemplateVo) => {
  const id = getRowId(row);
  if (!id) {
    ElMessage.warning('未找到可下架的合同模板');
    return;
  }

  ElMessageBox.confirm(`确认下架合同模板「${row.templateName || ''}」吗？下架后该模板将不再可供用户使用。`, '下架确认', {
    confirmButtonText: '确认下架',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        await changeContractTemplateStatus(id, CONTRACT_TEMPLATE_SHELF_ACTION.SHELF_OFF);
        ElMessage.success('下架成功');
        await refreshPageData();
      } catch (err) {
        console.error('下架合同模板失败：', err);
      }
    })
    .catch(() => undefined);
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  refreshPageData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  refreshPageData();
};

const changePage = () => {
  loadTableData();
};

/** 字典异步加载完成后补一次统计，确保各来源 Tab 数量齐全 */
watch(
  () => (dt_contract_template_sourcetype.value || []).length,
  (len, prevLen) => {
    if (len > 0 && len !== prevLen) {
      loadCategoryCounts();
    }
  }
);

onMounted(() => {
  refreshPageData();
});
</script>

<style lang="scss" scoped>
/*
 * 查询区（Tab + 表单）整体内边距 16px，仅本页覆盖，不改 PageQueryForm。
 * card body 统一 16px；header/form 自身 padding 清零，避免与公共组件叠加。
 */
.contract-template-query {
  margin-bottom: 16px;

  :deep(.page-query-form.query-card.el-card) {
    padding: 0 !important;
    height: auto !important;
    overflow: visible !important;
    margin-bottom: 0 !important;
  }

  :deep(.page-query-form.query-card.el-card > .el-card__body) {
    padding: 16px !important;
    box-sizing: border-box;
    overflow: visible !important;
  }

  :deep(.query-form-header) {
    padding: 0 !important;
  }

  :deep(.query-form) {
    padding: 0 !important;
    overflow: visible !important;
  }
}

.status-tab-count {
  margin-left: 6px;
  color: #404040;
  font-size: 13px;
  font-weight: normal;
}

:deep(.el-tabs__item.is-active) .status-tab-count,
:deep(.el-tabs__item:hover) .status-tab-count {
  color: inherit;
}

.template-table {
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
    height: 44px;
  }

  :deep(.el-table__body-wrapper td) {
    white-space: nowrap;
  }
}
</style>
