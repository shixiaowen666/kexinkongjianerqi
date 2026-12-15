<!--
  标题：      index.vue
  功能：      证书管理
  说明：      包含证书筛选、状态统计、列表、详情、下载、续期
  当前版本：   1.2
  开发信息：   Created by 杨一良 2026-06-12
  修改人：        周鹤松
    -  2026-07-03：数据产权登记系统筛选卡片筛选项改为自适应，大屏4列，小屏3列
  修改人：        杨一良
    -  2026-07-21：证书管理页面接口联调相关调整
    -  2026-07-24：接入证书列表接口，queryType=0（用户查询）
    -  2026-08-19：「更多」操作与产权登记页对齐（含转让登记）
    -  2026-08-19：下载证书对接 certificate/download（propertyTransId）
    -  2026-08-20：查询区改用 PageQueryForm
    -  2026-08-20：取消证书管理「更多」操作
    -  2026-08-28：状态 Tab 接入 statusCount 接口展示数量统计
    -  2026-09-23：颁证日期筛选补齐起止时分秒
  修改人：        沈鑫
    -  2026-11-24：状态列改用字典 certificate_status 渲染（dict-tag），移除本地 LABEL_MAP 文案函数与圆点色阶样式
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="72px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    >
      <template #header>
        <el-tabs v-model="activeStatusTab" class="status-filter-tabs" @tab-change="handleStatusTabChange">
          <el-tab-pane v-for="tab in statusTabs" :key="tab.value" :name="tab.value">
            <template #label>
              <span>{{ tab.label }}</span>
              <span class="status-tab-count">{{ getStatusCount(tab.value) }}</span>
            </template>
          </el-tab-pane>
        </el-tabs>
      </template>
    </PageQueryForm>

    <el-card class="table-card" shadow="never">
      <el-table v-loading="loading" :data="tableList" class="certificate-table" row-key="certificateId">
        <el-table-column type="index" label="序号" width="70" fixed="left" />
        <el-table-column label="证书编号" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row.certificateNo || '无' }}</template>
        </el-table-column>
        <el-table-column label="数据名称" min-width="190" show-overflow-tooltip>
          <template #default="{ row }">{{ row.dataName || '无' }}</template>
        </el-table-column>
        <el-table-column label="登记类型" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            {{ registrationTypeLabel(row.registrationType) }}
          </template>
        </el-table-column>
        <el-table-column label="颁证日期" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ row.certStartTime || '无' }}</template>
        </el-table-column>
        <el-table-column label="有效期至" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatValidUntil(row) }}
          </template>
        </el-table-column>
        <el-table-column prop="certificateStatus" label="状态" min-width="110" align="center" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag v-if="row.certificateStatus != null && row.certificateStatus !== ''" :options="certificate_status" :value="row.certificateStatus" />
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right" align="center">
          <template #default="{ row }">
            <el-button type="primary" link @click="openDetail(row)">详情</el-button>
            <!-- 有效：certificate_status = 0 -->
            <el-button v-if="isCertValid(row.certificateStatus)" type="primary" link @click="downloadCertificate(row)">下载</el-button>
            <!-- 已过期：certificate_status = 1 -->
            <!-- <el-button v-if="isCertExpired(row.certificateStatus) && hasOwnership(row)" type="primary" link @click="handleRenew(row)">续期</el-button> -->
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

    <property ref="propertyRef" @success="loadTableData" />
  </div>
</template>

<script lang="ts" setup name="CertificateManage">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { useRouter } from 'vue-router';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import property from '../registration/components/index.vue';
import {
  countCertificateByStatus,
  listCertificate,
  type CertificateListQuery,
  type CertificateListResult,
  type CertificatePageVo,
  type CertificateStatus,
  type CertificateStatusCountQuery,
  type CertificateStatusCountResult
} from '@/api/dataProperty/certificate';
import { CERTIFICATE_STATUS_OPTIONS } from './constants';
import { triggerCertificatePdfDownload } from '@/utils/certificateDownload';

const router = useRouter();
const { proxy } = getCurrentInstance() as any;
/** 字典：登记类型 / 证书状态 */
const { registration_type, certificate_status } = toRefs<any>(proxy?.useDict('registration_type', 'certificate_status'));

/** 持有权为 1 才可续期（接口未返回时默认可操作） */
const hasOwnership = (row: CertificatePageVo) => {
  if (row.ownership === undefined || row.ownership === null || row.ownership === '') return true;
  return String(row.ownership) === '1';
};

const statusTabs = [
  { label: '全部状态', value: 'all' },
  ...CERTIFICATE_STATUS_OPTIONS.map((item) => ({
    label: item.tabLabel,
    value: item.value
  }))
];

/** 查询区字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'certificateNo', label: '证书编号', type: 'input', placeholder: '请输入证书编号' },
  { prop: 'dataName', label: '数据名称', type: 'input', placeholder: '请输入数据名称' },
  { prop: 'registrationType', label: '登记类型', type: 'select', placeholder: '请选择登记类型', options: registration_type.value },
  {
    prop: 'certificateDate',
    label: '颁证日期',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 字典回显 */
const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const hit = (dict || []).find((item) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);

/** certificate_status：0有效 1已过期 2已注销 */
const isCertValid = (status?: string | number) => String(status ?? '') === '0';
const isCertExpired = (status?: string | number) => String(status ?? '') === '1';

const initQuery = () => ({
  certificateNo: '',
  dataName: '',
  registrationType: '',
  certificateStatus: '',
  certificateDate: [] as string[],
  params: {
    startTime: '',
    endTime: ''
  },
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive(initQuery());
const activeStatusTab = ref('all');
/** 各状态统计数量，key 为 certificateStatus */
const statusCountMap = ref<Record<string, number>>({});
const loading = ref(false);
const tableList = ref<CertificatePageVo[]>([]);
const total = ref(0);
const propertyRef = ref<InstanceType<typeof property>>();

/** 组装列表查询参数（用户端 queryType=0） */
const buildListQuery = (): CertificateListQuery => {
  const dateRange = queryParams.certificateDate;
  const startTime = dateRange?.length === 2 ? `${dateRange[0]} 00:00:00` : '';
  const endTime = dateRange?.length === 2 ? `${dateRange[1]} 23:59:59` : '';
  return {
    dataName: queryParams.dataName || '',
    registrationType: queryParams.registrationType || '',
    applicantName: '',
    certificateNo: queryParams.certificateNo || '',
    certStartTime: startTime || '',
    certEndTime: endTime || '',
    queryType: '0',
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize,
    certificateStatus: queryParams.certificateStatus as CertificateStatus
  };
};

/** 组装状态统计查询参数（不含分页与状态筛选） */
const buildStatusCountQuery = (): CertificateStatusCountQuery => {
  const { pageNum: _pageNum, pageSize: _pageSize, certificateStatus: _certificateStatus, ...rest } = buildListQuery();
  return rest;
};

/** 获取 Tab 对应状态的数量 */
const getStatusCount = (status: string) => {
  if (status === 'all') {
    return Object.values(statusCountMap.value).reduce((sum, count) => sum + count, 0);
  }
  return statusCountMap.value[status] ?? 0;
};

/** 加载各状态统计数量 */
const loadStatusCount = async () => {
  try {
    const res = (await countCertificateByStatus(buildStatusCountQuery())) as unknown as CertificateStatusCountResult;
    const nextMap: Record<string, number> = {};
    (res.data ?? []).forEach((item) => {
      if (item.certificateStatus === undefined || item.certificateStatus === null || item.certificateStatus === '') return;
      nextMap[String(item.certificateStatus)] = Number(item.total) || 0;
    });
    statusCountMap.value = nextMap;
  } catch {
    statusCountMap.value = {};
  }
};

/** 有效期展示：长期有效优先 */
const formatValidUntil = (row: CertificatePageVo) => {
  if (row.longTermFlag === '1') return row.longTermFlagText || '长期有效';
  return row.certEndTime || '无';
};

const loadTableData = async () => {
  loading.value = true;
  try {
    const [listRes] = await Promise.all([listCertificate(buildListQuery()) as unknown as Promise<CertificateListResult>, loadStatusCount()]);
    tableList.value = listRes.rows ?? [];
    total.value = listRes.total ?? 0;
  } catch (err) {
    console.error('证书列表请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleStatusTabChange = () => {
  queryParams.certificateStatus = activeStatusTab.value === 'all' ? '' : activeStatusTab.value;
  queryParams.pageNum = 1;
  loadTableData();
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  activeStatusTab.value = 'all';
  loadTableData();
};

const changePage = () => {
  loadTableData();
};

const buildDetailRoute = (row: CertificatePageVo) => ({
  path: `/dataPropertyCertificateDetail/dataPropertyCertificateDetail/${row.certificateId}`
});

const openDetail = (row: CertificatePageVo) => {
  router.push(buildDetailRoute(row));
};

const downloadCertificate = (row: CertificatePageVo) => {
  const fileName = `${row.certificateNo || row.dataName || '登记证书'}.pdf`;
  triggerCertificatePdfDownload(row.propertyTransId, fileName);
};

const handleRenew = (row: CertificatePageVo) => {
  propertyRef.value?.openRenewal(row as unknown as Record<string, unknown>);
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.certificate-table {
  color: #334155;
  font-size: 14px;
}

.status-tab-count {
  margin-left: 6px;
  color: #404040;
  font-size: 14px;
  font-weight: normal;
}

:deep(.el-tabs__item.is-active) .status-tab-count,
:deep(.el-tabs__item:hover) .status-tab-count {
  color: inherit;
}
</style>
