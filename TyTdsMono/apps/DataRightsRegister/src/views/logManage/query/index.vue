<!--
  标题：         logManage/query/index.vue
  功能：         日志查询
  说明：         基础支撑平台-日志管理-日志查询；布局复用 list-page 公共样式
  当前版本：     1.5
  创建信息：     Created by  郭旭东 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-03：列表/详情/导出
    -  2026-08-13：联调真实接口 /operLog/*
    -  2026-08-15：协议类型/来源系统改用 agreement_type、log_source 字典
    -  2026-08-15：日志类型改用 log_type 字典
    -  2026-08-17：查询区改用 PageQueryForm
    -  2026-09-07：日志摘要空值展示 --（访问/操作日志本身无摘要）
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="72px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <PageDataTable
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="operId"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="changePage"
    >
      <template #toolbar>
        <el-button type="primary" class="export-btn" :loading="exporting" @click="handleExport">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn"></use>
          </svg>
          导出记录
        </el-button>
      </template>

      <template #logType="{ row }">
        <dict-tag v-if="row.logType !== undefined && row.logType !== null && row.logType !== ''" :options="log_type" :value="row.logType" />
        <span v-else>无</span>
      </template>

      <template #agreementType="{ row }">
        <dict-tag
          v-if="row.agreementType !== undefined && row.agreementType !== null && row.agreementType !== ''"
          :options="agreement_type"
          :value="row.agreementType"
        />
        <span v-else>无</span>
      </template>

      <template #source="{ row }">
        <dict-tag v-if="row.source" :options="log_source" :value="row.source" />
        <span v-else>无</span>
      </template>

      <template #operTime="{ row }">{{ row.operTime || '无' }}</template>
      <template #content="{ row }">{{ row.content || '无' }}</template>
      <template #operName="{ row }">{{ row.operName || '无' }}</template>

      <template #actions="{ row }">
        <el-button link type="primary" @click="handleOpenDetail(row)">详情</el-button>
      </template>
    </PageDataTable>

    <LogQueryDetailDialog :visible="detailDialog.visible" :detail="detailDialog.data" :loading="detailDialog.loading" @close="handleCloseDetail" />
  </div>
</template>

<script setup lang="ts" name="LogQuery">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { getLogQuery, listLogQuery, OPER_LOG_EXPORT_URL, type LogQueryVo } from '@/api/logManage/query';
import LogQueryDetailDialog from './components/logQueryDetailDialog.vue';
import { AGREEMENT_TYPE_DICT, LOG_SOURCE_DICT, LOG_TYPE_DICT } from './constants';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { log_type, agreement_type, log_source } = toRefs<any>(proxy?.useDict(LOG_TYPE_DICT, AGREEMENT_TYPE_DICT, LOG_SOURCE_DICT));

const defaultTimeRange: [Date, Date] = [new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)];

const loading = ref(false);
const exporting = ref(false);
const total = ref(0);
const tableList = ref<LogQueryVo[]>([]);

const queryParams = reactive({
  content: '',
  logType: undefined as string | number | undefined,
  agreementType: undefined as string | number | undefined,
  source: '',
  dateRange: [] as string[],
  pageNum: 1,
  pageSize: 10,
  params: {} as Record<string, any>
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'content', label: '关键字', type: 'input', placeholder: '请输入关键字' },
  { prop: 'logType', label: '日志类型', type: 'select', placeholder: '请选择日志类型', options: log_type.value },
  { prop: 'agreementType', label: '协议类型', type: 'select', placeholder: '请选择协议类型', options: agreement_type.value },
  { prop: 'source', label: '来源系统', type: 'select', placeholder: '请选择来源系统', options: log_source.value },
  {
    prop: 'dateRange',
    label: '发生时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间',
    componentProps: { defaultTime: defaultTimeRange }
  }
]);

const detailDialog = reactive<{ visible: boolean; loading: boolean; data: LogQueryVo | null }>({
  visible: false,
  loading: false,
  data: null
});

/** 表格列配置 */
const tableColumns = computed<PageTableColumn[]>(() => [
  { prop: 'logType', label: '日志类型', minWidth: 110, showOverflowTooltip: true, slot: 'logType' },
  { prop: 'agreementType', label: '协议类型', minWidth: 110, showOverflowTooltip: true, slot: 'agreementType' },
  { prop: 'operTime', label: '发生时间', minWidth: 170, showOverflowTooltip: true, slot: 'operTime' },
  { prop: 'source', label: '来源系统', minWidth: 120, showOverflowTooltip: true, slot: 'source' },
  { prop: 'content', label: '日志摘要', minWidth: 240, showOverflowTooltip: true, slot: 'content' },
  { prop: 'operName', label: '操作人', width: 100, showOverflowTooltip: true, slot: 'operName' },
  { label: '操作', align: 'center', width: 90, fixed: 'right', slot: 'actions' }
]);

/** 组装查询参数（含日期范围） */
const buildQueryParams = () => {
  const params = proxy?.addDateRange(
    {
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize,
      content: queryParams.content.trim() || undefined,
      logType: queryParams.logType,
      agreementType: queryParams.agreementType,
      source: queryParams.source || undefined
    },
    queryParams.dateRange
  );
  return params;
};

/** 重置查询条件 */
const resetQueryParams = () => {
  queryParams.content = '';
  queryParams.logType = undefined;
  queryParams.agreementType = undefined;
  queryParams.source = '';
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
  queryParams.params = {};
  queryParams.dateRange = [];
};

/** 查询列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = (await listLogQuery(buildQueryParams())) as unknown as { rows?: LogQueryVo[]; total?: number };
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
};

/** 分页变更 */
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  getList();
};

/** 点击查询 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  getList();
};

/** 重置查询并刷新列表 */
const handleReset = () => {
  resetQueryParams();
  getList();
};

/** 导出记录 */
const handleExport = async () => {
  exporting.value = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { pageNum: _pageNum, pageSize: _pageSize, ...exportParams } = buildQueryParams() as Record<string, any>;
    await proxy?.download(OPER_LOG_EXPORT_URL, exportParams, `oper_log_${new Date().getTime()}.xlsx`);
  } finally {
    exporting.value = false;
  }
};

/** 打开详情 */
const handleOpenDetail = async (row: LogQueryVo) => {
  detailDialog.data = { ...row };
  detailDialog.visible = true;
  if (row.operId === undefined || row.operId === null || row.operId === '') return;
  detailDialog.loading = true;
  try {
    const res = (await getLogQuery(row.operId)) as unknown as { data?: LogQueryVo } & LogQueryVo;
    detailDialog.data = (res?.data ?? res) as LogQueryVo;
  } catch {
    detailDialog.data = { ...row };
  } finally {
    detailDialog.loading = false;
  }
};

/** 关闭详情 */
const handleCloseDetail = () => {
  detailDialog.visible = false;
  detailDialog.data = null;
};

onMounted(() => {
  getList();
});
</script>

<style scoped lang="scss"></style>
