<!--
  标题：      auditListPanel.vue
  功能：      日志审计列表面板
  说明：      审计筛选、导出、列表与详情入口；对齐 /operLog/audit/list
  当前版本：  1.6
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：    杨一良
    -  2026-08-05：query-card 支持 query-header 插槽，供 Tab 与表单同盒
    -  2026-08-14：联调对齐 RemoteOperLogVo 字段
    -  2026-08-15：操作类型/结果改用 sys_oper_type、sys_common_status 字典
    -  2026-08-17：查询区改用 PageQueryForm
    -  2026-09-09：操作结果改为圆点+文案
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口前缀适配 /data-trade；按目标平台规范格式化并补充 lint 兼容注释；面板容器改为 display:contents，使查询卡与列表卡与日志查询页一致分离；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <div class="panel">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="72px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    >
      <template v-if="$slots['query-header']" #header>
        <slot name="query-header" />
      </template>
    </PageQueryForm>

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
          导出日志
        </el-button>
      </template>

      <template #operId="{ row }">{{ row.operId ?? '无' }}</template>

      <template #businessType="{ row }">
        <dict-tag
          v-if="row.businessType !== undefined && row.businessType !== null && row.businessType !== ''"
          :options="sys_oper_type"
          :value="row.businessType"
        />
        <span v-else>无</span>
      </template>

      <template #operTime="{ row }">{{ row.operTime || '无' }}</template>
      <template #operIp="{ row }">{{ row.operIp || '无' }}</template>

      <template #detail="{ row }">{{ row.content || row.title || '无' }}</template>

      <template #status="{ row }">
        <dict-tag :options="sys_common_status" :value="row.status" />
      </template>

      <template #operName="{ row }">{{ row.operName || '无' }}</template>

      <template #actions="{ row }">
        <el-button link type="primary" @click="emit('detail', row)">详情</el-button>
      </template>
    </PageDataTable>
  </div>
</template>

<script setup lang="ts" name="AuditListPanel">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { AUDIT_LOG_EXPORT_URL, listAuditLog, type AuditLogVo } from '@/api/logManage/audit';
import { SYS_COMMON_STATUS_DICT, SYS_OPER_TYPE_DICT } from '../constants';

const emit = defineEmits<{
  detail: [row: AuditLogVo];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_oper_type, sys_common_status } = toRefs<any>(proxy?.useDict(SYS_OPER_TYPE_DICT, SYS_COMMON_STATUS_DICT));
const defaultTimeRange: [Date, Date] = [new Date(2000, 0, 1, 0, 0, 0), new Date(2000, 0, 1, 23, 59, 59)];

const loading = ref(false);
const exporting = ref(false);
const total = ref(0);
const tableList = ref<AuditLogVo[]>([]);

const queryParams = reactive({
  operName: '',
  businessType: undefined as string | number | undefined,
  status: undefined as string | number | undefined,
  dateRange: [] as string[],
  pageNum: 1,
  pageSize: 10
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'operName', label: '操作人', type: 'input', placeholder: '请输入操作人' },
  { prop: 'businessType', label: '操作类型', type: 'select', placeholder: '请选择操作类型', options: sys_oper_type.value },
  { prop: 'status', label: '操作结果', type: 'select', placeholder: '请选择操作结果', options: sys_common_status.value },
  {
    prop: 'dateRange',
    label: '操作时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间',
    componentProps: { defaultTime: defaultTimeRange }
  }
]);

const buildQueryParams = () =>
  proxy?.addDateRange(
    {
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize,
      operName: queryParams.operName.trim() || undefined,
      businessType: queryParams.businessType,
      status: queryParams.status
    },
    queryParams.dateRange
  );

/** 表格列配置 */
const tableColumns = computed<PageTableColumn[]>(() => [
  { prop: 'operId', label: '审计编号', minWidth: 130, showOverflowTooltip: true, slot: 'operId' },
  { prop: 'businessType', label: '操作类型', minWidth: 110, showOverflowTooltip: true, slot: 'businessType' },
  { prop: 'operTime', label: '操作时间', width: 170, showOverflowTooltip: true, slot: 'operTime' },
  { prop: 'operIp', label: 'IP地址', minWidth: 130, showOverflowTooltip: true, slot: 'operIp' },
  { prop: 'detail', label: '操作详情', minWidth: 220, showOverflowTooltip: true, slot: 'detail' },
  { prop: 'status', label: '结果', width: 90, align: 'center', showOverflowTooltip: true, slot: 'status' },
  { prop: 'operName', label: '操作人', width: 110, showOverflowTooltip: true, slot: 'operName' },
  { label: '操作', align: 'center', width: 90, fixed: 'right', slot: 'actions' }
]);

const getList = async () => {
  loading.value = true;
  try {
    const res = (await listAuditLog(buildQueryParams())) as unknown as {
      data?: { rows?: AuditLogVo[]; total?: number };
      rows?: AuditLogVo[];
      total?: number;
    };
    const page = res?.data ?? res;
    tableList.value = page?.rows ?? [];
    total.value = page?.total ?? 0;
  } finally {
    loading.value = false;
  }
};

const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  getList();
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  getList();
};

const handleReset = () => {
  queryParams.operName = '';
  queryParams.businessType = undefined;
  queryParams.status = undefined;
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
  queryParams.dateRange = [];
  getList();
};

const handleExport = async () => {
  exporting.value = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { pageNum: _pageNum, pageSize: _pageSize, ...exportParams } = (buildQueryParams() || {}) as Record<string, any>;
    await proxy?.download(AUDIT_LOG_EXPORT_URL, exportParams, `audit_log_${new Date().getTime()}.xlsx`);
  } finally {
    exporting.value = false;
  }
};

onMounted(() => {
  getList();
});

defineExpose({ getList });
</script>

<style scoped lang="scss">
// 不生成独立布局盒：让查询卡与列表卡直接成为 .list-page 的子项，与日志查询页结构一致
.panel {
  display: contents;
}
</style>
