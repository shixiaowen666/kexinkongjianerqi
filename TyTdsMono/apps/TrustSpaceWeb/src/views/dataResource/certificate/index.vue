<!--
  标题：      certificate/index.vue
  功能：      资源证书管理
  说明：      证书列表查询、详情、注销证书
  当前版本：   1.3
  开发信息：   Created by 纪计伟 2026-06-09
  修改记录：
    修改人：        纪计伟
      -  2026-06-13：吊销改为注销
    修改人：        郭旭东
    修改时间：      2026-07-20
    修改内容：      联调 /basic-support/resource-certificate/page、cancel，字段对齐 DataResourceCertificateListVo
    修改人：        郭旭东
    修改时间：      2026-08-10
    修改内容：      查询/表格改为 PageQueryForm、PageDataTable
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-11-13：状态列改用字典 data_resource_certificate 渲染（dict-tag），移除 statusTone 五色体系 (修改人：沈鑫)
-->
<template>
  <div class="list-page">
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      actions-inline
      :actions-col-span="6"
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="handleReset"
    />

    <PageDataTable
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="certificateId"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      stripe
      table-class="data-table"
      @pagination="handlePagination"
    >
      <template #status="{ row }">
        <dict-tag :options="data_resource_certificate" :value="row.certificateStatus" />
      </template>
      <template #actions="{ row }">
        <el-button type="primary" link @click="openDetail(row as TableRow)">详情</el-button>
        <el-button v-if="canCancelCertificate((row as TableRow).certificateStatus)" type="primary" link @click="handleRevoke(row as TableRow)">
          注销
        </el-button>
      </template>
    </PageDataTable>

    <RevokeCertificateDialog v-model="revokeDialogVisible" :certificate-id="currentCertificateId" @success="handleRevokeSuccess" />
  </div>
</template>

<script lang="ts" setup name="CertificateManagement">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { pageResourceCertificate } from '@/api/dataResource/certificate';
import type { ResourceCertificateFormQuery, ResourceCertificateListVO, ResourceCertificateQuery } from '@/api/dataResource/certificate/types';
import { canCancelCertificate } from '@/api/dataResource/certificate/types';
import type { PageQueryFieldConfig } from '@trustspace/components';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import RevokeCertificateDialog from './components/revokeCertificateDialog.vue';

type TableRow = ResourceCertificateListVO;

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_certificate } = toRefs<any>(proxy?.useDict('data_resource_certificate'));

const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const loading = ref(false);
const revokeDialogVisible = ref(false);
const currentCertificateId = ref<string>();
const tableList = ref<TableRow[]>([]);
const total = ref(0);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'certificateNo', label: '证书编号', type: 'input', placeholder: '请输入证书编号', row: 1 },
  { prop: 'resourceName', label: '资源名称', type: 'input', placeholder: '请输入资源名称', row: 1 },
  { prop: 'resourceOwner', label: '资源持有方', type: 'input', placeholder: '请输入资源持有方', row: 1 },
  {
    prop: 'issueDateRange',
    label: '颁证日期',
    type: 'daterange',
    row: 1,
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  },
  {
    prop: 'certificateStatus',
    label: '状态',
    type: 'select',
    options: data_resource_certificate.value,
    placeholder: '请选择状态',
    row: 1
  }
]);

const tableColumns: PageTableColumn[] = [
  { type: 'index', label: '序号', width: 70, fixed: 'left' },
  { prop: 'certificateNo', label: '证书编号', showOverflowTooltip: true },
  { prop: 'resourceName', label: '资源名称', showOverflowTooltip: true },
  { prop: 'resourceOwner', label: '资源持有方', showOverflowTooltip: true },
  { prop: 'issueTime', label: '颁证日期', minWidth: 120 },
  { prop: 'expireTime', label: '有效期至', minWidth: 120 },
  { prop: 'certificateStatus', label: '状态', minWidth: 90, slot: 'status' },
  { label: '操作', fixed: 'right', slot: 'actions' }
];

const initQuery = (): ResourceCertificateFormQuery => ({
  certificateNo: '',
  resourceName: '',
  resourceOwner: '',
  issueDateRange: null,
  issueStartDate: undefined,
  issueEndDate: undefined,
  certificateStatus: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<ResourceCertificateFormQuery>(initQuery());

/** 组装列表查询参数（空字符串不传；日期区间拆为起止字段） */
const buildListQuery = (): ResourceCertificateQuery => {
  const range = queryParams.issueDateRange;
  return {
    certificateNo: queryParams.certificateNo || undefined,
    resourceName: queryParams.resourceName || undefined,
    resourceOwner: queryParams.resourceOwner || undefined,
    issueStartDate: range?.length === 2 ? range[0] : undefined,
    issueEndDate: range?.length === 2 ? range[1] : undefined,
    certificateStatus: queryParams.certificateStatus || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

const loadData = async () => {
  loading.value = true;
  try {
    const res = await pageResourceCertificate(buildListQuery());
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch {
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleQuery = () => {
  queryParams.pageNum = 1;
  loadData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadData();
};

const openDetail = (row: TableRow) => {
  router.push(`/certificateManageDetail/${String(row.certificateId ?? '')}`);
};

const handleRevoke = (row: TableRow) => {
  currentCertificateId.value = row.certificateId != null ? String(row.certificateId) : undefined;
  revokeDialogVisible.value = true;
};

const handleRevokeSuccess = () => {
  loadData();
};

const handlePagination = () => {
  loadData();
};

onMounted(() => {
  loadData();
});
</script>

<style lang="scss" scoped></style>
