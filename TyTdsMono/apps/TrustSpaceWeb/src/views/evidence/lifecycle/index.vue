<!--
  标题：      index.vue
  功能：      存证生命周期管理
  说明：      存证目录查询和详情入口
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-03
  修改内容：      按设计稿完成存证目录查询、筛选和分页
  修改人：        anran
  修改时间：      2026-08-19
  修改内容：      补充页面维护备注并整理生命周期详情组件职责
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      列表空单元格与空表格占位统一展示「无」
-->
<template>
  <div class="list-page lifecycle-page">
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      actions-inline
      :actions-col-span="6"
      reset-button-type="primary"
      :actions-row="2"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <div class="table-section">
      <el-card class="table-card" shadow="never">
        <el-table :data="tableList" class="evidence-table" row-key="evId" border stripe v-loading="loading">
          <el-table-column type="index" label="序号" width="60" fixed="left" align="left" />
          <el-table-column
            prop="businessName"
            label="产品/资源/连接器/主体名称"
            min-width="210"
            align="left"
            show-overflow-tooltip
            :formatter="emptyTextFormatter"
          />
          <el-table-column label="关联对象" min-width="90" align="left" show-overflow-tooltip>
            <template #default="{ row }">{{ getDictLabel(row.evObjectType, evObjectTypeDict) }}</template>
          </el-table-column>
          <el-table-column prop="certNo" label="唯一标识码" min-width="180" align="left" show-overflow-tooltip :formatter="emptyTextFormatter" />
          <el-table-column prop="evSource" label="行业分类" min-width="250" align="left" show-overflow-tooltip :formatter="emptyTextFormatter" />
          <el-table-column label="最近一次存证类型" min-width="150" align="left" show-overflow-tooltip>
            <template #default="{ row }">{{ getDictLabel(row.evCertType, evCertTypeDict) }}</template>
          </el-table-column>
          <el-table-column prop="chainTime" label="存证时间" min-width="180" align="left" show-overflow-tooltip :formatter="emptyTextFormatter" />
          <!-- <el-table-column label="存证审核" min-width="110" align="center">
            <template #default="{ row }">{{ getDictLabel(row.status, auditStatusDict) }}</template>
          </el-table-column> -->
          <el-table-column label="操作" width="90" fixed="right" align="left">
            <template #default="{ row }">
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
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
    </div>
  </div>
</template>

<script lang="ts" setup name="EvidenceLifecycle">
import { computed, getCurrentInstance, reactive, ref, toRefs, type ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import { queryEvDepositMainList } from '@/api/evidence/lifecycle';
import type { EvDepositMainPageQuery, EvDepositMainVo } from '@/api/evidence/lifecycle/types';
import { getDictLabel } from '@/utils/dict';

interface EvidenceQuery {
  businessName: string;
  evObjectType: string;
  certNo: string;
  evCertType: string;
  chainTime: string[];
  pageNum: number;
  pageSize: number;
}

const evObjectTypeOptions = computed(() => [{ label: '全部', value: '' }, ...(evObjectTypeDict.value || [])]);
const latestEvidenceTypeOptions = computed(() => [{ label: '全部', value: '' }, ...(evCertTypeDict.value || [])]);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'businessName', label: '产品/资源/连接器/主体名称', type: 'input', placeholder: '请输入产品/资源/连接器/主体名称', row: 1, span: 6 },
  { prop: 'evObjectType', label: '关联对象', type: 'select', options: evObjectTypeOptions.value, placeholder: '请选择关联对象', row: 1, span: 6 },
  { prop: 'certNo', label: '唯一标识码', type: 'input', placeholder: '请输入唯一标识码', row: 1, span: 6 },
  {
    prop: 'evCertType',
    label: '最近一次存证类型',
    type: 'select',
    options: latestEvidenceTypeOptions.value,
    placeholder: '请选择最近一次存证类型',
    row: 1,
    span: 6
  },
  {
    prop: 'chainTime',
    label: '申请时间',
    type: 'daterange',
    row: 2,
    span: 6,
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

// 查询表单实例，用于重置组件内部的校验和字段状态。
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const {
  ev_object_type: evObjectTypeDict,
  ev_cert_type: evCertTypeDict,
  wf_business_status: auditStatusDict
} = toRefs<any>(proxy?.useDict('ev_object_type', 'ev_cert_type', 'wf_business_status'));
// 详情页路由实例，用于从列表跳转到独立详情页。
const router = useRouter();
// 页面接口请求加载状态。
const loading = ref(false);
// 接口返回的列表数据，字段保持服务端原命名。
const tableList = ref<EvDepositMainVo[]>([]);
// 接口返回的总记录数。
const total = ref(0);
// 当前查询条件和分页参数；默认每页 10 条以保持列表分页行为。
const queryParams = reactive<EvidenceQuery>({
  businessName: '',
  evObjectType: '',
  certNo: '',
  evCertType: '',
  chainTime: [],
  pageNum: 1,
  pageSize: 10
});

/** 单元格空值统一展示为「无」；0 属于有效数值，不能当作空值处理。 */
const emptyTextFormatter = (_row: unknown, _column: unknown, cellValue: unknown) => {
  if (cellValue === null || cellValue === undefined || cellValue === '') {
    return '无';
  }
  return String(cellValue);
};

// 将页面筛选字段映射为查询存证全生命周期列表2的接口参数。
const buildListQuery = (): EvDepositMainPageQuery => {
  const [beginChainTime, endChainTime] = queryParams.chainTime;
  return {
    businessName: queryParams.businessName || undefined,
    evObjectType: queryParams.evObjectType || undefined,
    certNo: queryParams.certNo || undefined,
    evCertType: queryParams.evCertType || undefined,
    beginChainTime: beginChainTime || undefined,
    endChainTime: endChainTime || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

// 加载服务端分页数据，失败时清空列表避免保留旧数据。
const loadListData = async () => {
  loading.value = true;
  try {
    const res = await queryEvDepositMainList(buildListQuery());
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (error) {
    console.error('存证生命周期列表加载失败：', error);
    tableList.value = [];
    total.value = 0;
    ElMessage.error('数据加载失败');
  } finally {
    loading.value = false;
  }
};

// 执行查询时回到第一页，避免新条件下当前页超出结果范围。
const handleQuery = async () => {
  queryParams.pageNum = 1;
  await loadListData();
};

// 清空表单字段并恢复默认分页后重新查询。
const resetQuery = async () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, {
    businessName: '',
    evObjectType: '',
    certNo: '',
    evCertType: '',
    chainTime: [],
    pageNum: 1,
    pageSize: 10
  });
  await loadListData();
};

// 接收分页组件事件，同步当前页码和每页条数。
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  loadListData();
};

// 携带关联业务主键和对象类型跳转独立详情页，由详情页按字典值加载对应关联对象。
const openDetail = (row: EvDepositMainVo) => {
  if (!row.businessId) {
    ElMessage.error('关联业务主键不能为空');
    return;
  }
  router.push({
    path: '/evidenceLifecycleDetail',
    query: {
      businessId: row.businessId,
      evObjectType: row.evObjectType ?? ''
    }
  });
};

loadListData();
</script>

<style lang="scss" scoped>
.lifecycle-page {
  position: relative;
}

.breadcrumb {
  height: 36px;
  color: #777;
  font-size: 14px;
  line-height: 36px;

  span {
    margin: 0 5px;
    color: #aaa;
  }
}

.table-section {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  position: relative;
  overflow: hidden;
}

.table-card {
  border: 0;
  border-radius: 2px;
}

:deep(.query-card .query-form .el-form-item:not(.page-actions) .el-form-item__content) {
  flex: 1 1 auto;
  min-width: 0;
}

:deep(.query-card .query-form .query-item-width),
:deep(.query-card .query-form .query-item-width.el-input),
:deep(.query-card .query-form .query-item-width.el-select) {
  width: min(220px, 100%) !important;
  max-width: 100%;
}

:deep(.evidence-table .el-table__header th) {
  height: 48px;
  color: #333;
  font-weight: 500;
  background: #fafafa;
}

:deep(.evidence-table .el-table__row td) {
  height: 56px;
}

:deep(.evidence-table .el-table__cell .cell) {
  white-space: nowrap;
}

:deep(.evidence-table .el-table__body-wrapper),
:deep(.evidence-table .el-scrollbar__wrap) {
  overflow: auto;
}
</style>
