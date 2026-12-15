<!--
  标题：         数据产权登记
  功能：         数据产权登记列表页，包含多条件筛选、表格展示、分页、状态标签、操作功能
  当前版本：     1.3
  创建信息：     Created by 吴威振 on 2026-06-12
  修改人：        周鹤松
    -  2026-07-03：数据产权登记系统筛选卡片筛选项改为自适应，大屏4列，小屏3列
  修改人：        杨一良
    -  2026-07-15：按原型调整筛选字段、表格列、状态文案及新增按钮文案
    -  2026-07-16：接入分页查询数据资产信息列表接口
  修改人：        杨一良
    -  2026-07-21：数据产权登记接口联调（列表/详情/首次登记/变更/续期/注销）；流程步骤按状态动态展示
    -  2026-07-28：筛选项与状态回显改为系统字典（registration_type / trade_industry_cat / data_source / update_frequency / property_status）
    -  2026-08-06：新增弹窗内按登记类型切换首次登记 / 转让登记
    -  2026-08-12：转让登记改由已登记记录「更多」操作入口
    -  2026-08-18：转让登记对接 transferRegister
    -  2026-08-18：变更 / 转让 / 注销 / 续期打开与提交前制单校验
    -  2026-08-18：持有权 ownership=1 才展示撤回 / 变更 / 转让 / 注销 / 续期 / 删除
    -  2026-08-18：ownership=0 且转让待审批时展示上传按钮（仅展示，暂无接口）
    -  2026-08-19：受让方上传对接 transferee/updateFile
    -  2026-08-19：下载证书对接 certificate/download（propertyTransId）
    -  2026-08-20：查询区改用 PageQueryForm
    -  2026-09-15：状态 Tab 接入 statusCount 接口展示数量统计
    -  2026-09-20：列表栏新增按钮高度对齐其他平台 32px
    -  2026-09-20：中间操作按钮移入表格卡片
    -  2026-09-23：所属行业筛选写入 industryId；提交时间补齐时分秒；操作按钮状态统一按字符串比较
    -  2026-10-10：数据量列拼接单位字典 data_volume_unit
    -  2026-10-15：受让方处理入口改为状态 9（待受让方处理），按钮文案改为处理
    -  2026-10-15：产权状态 9 圆点与文字颜色对齐待审批
    -  2026-10-15：待受让方处理（状态 9）持有人展示撤回
    -  2026-10-21：产权状态 3、9 撤回/删除走 dataProperty/revoke，其余状态仍走流程撤销
  修改人：        沈鑫
    -  2026-11-24：状态列改用字典 property_status 渲染（dict-tag），移除本地圆点色阶样式与 propertyStatusLabel 文案函数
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
      <div class="table-actions">
        <el-button type="primary" class="add-btn" @click="handleAdd">
          <SvgIcon icon-class="plus" class="btn-plus-icon" />
          新增产权登记
        </el-button>
      </div>
      <el-table v-loading="loading" :data="tableList" class="property-table" row-key="propertyId">
        <el-table-column type="index" label="序号" width="55" fixed="left" />
        <el-table-column label="申请编号" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.propertyNo || '无' }}</template>
        </el-table-column>
        <el-table-column label="数据名称" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">{{ row.dataName || '无' }}</template>
        </el-table-column>
        <el-table-column label="所属行业" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ row.industryText || industryLabel(row.industryCode) || '无' }}</template>
        </el-table-column>
        <el-table-column label="数据来源" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.dataSourceText || dataSourceLabel(row.dataSource) || '无' }}</template>
        </el-table-column>
        <el-table-column label="更新频率" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.updateFrequencyText || updateFrequencyLabel(row.updateFrequency) || '无' }}</template>
        </el-table-column>
        <el-table-column label="数据量" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{
            formatDataVolume(row.dataVolume, row.dataVolumeUnitText || dataVolumeUnitLabel(row.dataVolumeUnit))
          }}</template>
        </el-table-column>
        <el-table-column label="登记类型" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.registrationTypeText || registrationTypeLabel(row.registrationType) || '无' }}
          </template>
        </el-table-column>
        <el-table-column label="提交时间" width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row.createTime || '无' }}</template>
        </el-table-column>
        <el-table-column label="状态" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag v-if="row.propertyStatus != null && row.propertyStatus !== ''" :options="property_status" :value="row.propertyStatus" />
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleView(row)">详情</el-button>
            <template v-if="String(row.propertyStatus) === '5'">
              <el-button type="primary" link @click="handleDownload(row)">下载证书</el-button>
              <el-dropdown v-if="hasOwnership(row)" trigger="click" @command="(command) => handleMoreService(command, row)">
                <el-button type="primary" link>更多</el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item v-for="item in moreServiceOptions" :key="item.value" :command="item.value">
                      {{ item.label }}
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </template>
            <el-button v-if="canShowWithdraw(row)" type="primary" link @click="handleWithdraw(row)">撤回</el-button>
            <el-button v-if="canShowUpload(row)" type="primary" link @click="handleUpload(row)">处理</el-button>
            <!-- <el-button v-if="String(row.propertyStatus) === '6'" type="primary" link @click="handleResubmit(row)">重新提交</el-button>
            <el-button v-if="String(row.propertyStatus) === '3'" type="primary" link @click="handleEdit(row)">编辑</el-button> -->
            <el-button v-if="String(row.propertyStatus) === '3' && hasOwnership(row)" type="primary" link @click="handleDelete(row)">删除</el-button>
            <el-button v-if="String(row.propertyStatus) === '7' && hasOwnership(row)" type="primary" link @click="handleRenewal(row)">续期</el-button>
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

<script lang="ts" setup name="DataPropertyRegistration">
import { computed, getCurrentInstance, reactive, ref, toRefs } from 'vue';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import { warningConfirm } from '@/utils/warningConfirm';
import { ElMessage } from 'element-plus';
import SvgIcon from '@/components/SvgIcon/index.vue';
import property from './components/index.vue';
import { cancelProcessApply } from '@/api/dataProperty/approval';
import {
  countDataPropertyByStatus,
  listDataProperty,
  revokeDataProperty,
  type DataPropertyListQuery,
  type DataPropertyListResult,
  type DataPropertyListVo,
  type DataPropertyStatusCountQuery,
  type DataPropertyStatusCountResult
} from '@/api/dataProperty/registration';
import { triggerCertificatePdfDownload } from '@/utils/certificateDownload';
import { formatDataVolume } from './constants';

const router = useRouter();
const { proxy } = getCurrentInstance() as any;
/** 字典：登记类型 / 所属行业 / 数据来源 / 更新频率 / 产权状态 / 数据量单位（与系统字典管理一致） */
const { registration_type, trade_industry_cat, data_source, update_frequency, property_status, data_volume_unit } = toRefs<any>(
  proxy?.useDict('registration_type', 'trade_industry_cat', 'data_source', 'update_frequency', 'property_status', 'data_volume_unit')
);

interface QueryParam {
  applicationNo: string;
  dataName: string;
  registrationType: string;
  industry: string;
  dataSource: string;
  updateFrequency: string;
  status: string;
  submitTime: string[];
  params: {
    startTime: string;
    endTime: string;
  };
  pageNum: number;
  pageSize: number;
}

/** 「更多」：registration_type 排除首次登记(0)；1转让 2变更 3续期 4注销 */
const moreServiceOptions = computed(() => (registration_type.value || []).filter((item: DictDataOption) => String(item.value) !== '0'));

/** 持有权为 1 才可撤回 / 变更登记 / 转让 / 注销 / 续期 / 删除 */
const hasOwnership = (row: DataPropertyListVo) => String(row.ownership) === '1';

/** 待审批、待受让方处理：持有人可撤回 */
const canShowWithdraw = (row: DataPropertyListVo) => hasOwnership(row) && ['0', '9'].includes(String(row.propertyStatus));

/** 无持有权的转让登记待受让方处理：展示处理入口 */
const canShowUpload = (row: DataPropertyListVo) =>
  String(row.ownership) === '0' && String(row.registrationType) === '1' && String(row.propertyStatus) === '9';

const statusTabs = computed(() => [
  { label: '全部状态', value: 'all' },
  ...(property_status.value || []).map((item: DictDataOption) => ({
    label: item.label,
    value: item.value
  }))
]);

/** 查询区字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'applicationNo', label: '申请编号', type: 'input', placeholder: '请输入申请编号' },
  { prop: 'dataName', label: '数据名称', type: 'input', placeholder: '请输入数据名称' },
  { prop: 'registrationType', label: '登记类型', type: 'select', placeholder: '请选择登记类型', options: registration_type.value },
  { prop: 'industry', label: '所属行业', type: 'select', placeholder: '请选择所属行业', options: trade_industry_cat.value },
  { prop: 'dataSource', label: '数据来源', type: 'select', placeholder: '请选择数据来源', options: data_source.value },
  { prop: 'updateFrequency', label: '更新频率', type: 'select', placeholder: '请选择更新频率', options: update_frequency.value },
  {
    prop: 'submitTime',
    label: '提交时间',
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

/** 登记类型字典回显 */
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);

/** 所属行业字典回显 */
const industryLabel = (value?: string | number) => dictLabel(trade_industry_cat.value, value);

/** 数据来源字典回显 */
const dataSourceLabel = (value?: string | number) => dictLabel(data_source.value, value);

/** 更新频率字典回显 */
const updateFrequencyLabel = (value?: string | number) => dictLabel(update_frequency.value, value);

/** 数据量单位字典回显 */
const dataVolumeUnitLabel = (value?: string | number) => dictLabel(data_volume_unit.value, value);

/** 初始化查询条件 */
const initQuery = (): QueryParam => ({
  applicationNo: '',
  dataName: '',
  registrationType: '',
  industry: '',
  dataSource: '',
  updateFrequency: '',
  status: '',
  submitTime: [],
  params: {
    startTime: '',
    endTime: ''
  },
  pageNum: 1,
  pageSize: 10
});

const activeStatusTab = ref('all');
const queryParams = reactive<QueryParam>(initQuery());
/** 各状态统计数量，key 为 propertyStatus */
const statusCountMap = ref<Record<string, number>>({});
const tableList = ref<DataPropertyListVo[]>([]);
const total = ref(0);
const loading = ref(false);
const propertyRef = ref<InstanceType<typeof property>>();

/** 从日期范围同步 params（查询参数组装用，补齐时分秒） */
const syncDateParams = () => {
  const val = queryParams.submitTime;
  if (val && val.length === 2) {
    queryParams.params = {
      startTime: `${val[0]} 00:00:00`,
      endTime: `${val[1]} 23:59:59`
    };
    return;
  }
  queryParams.params = { startTime: '', endTime: '' };
};

/** 组装列表查询参数（字段与接口一致） */
const buildListQuery = (): DataPropertyListQuery => {
  syncDateParams();
  const industryValue = queryParams.industry;
  const industryId = industryValue === '' || industryValue == null ? null : Number(industryValue);
  return {
    propertyStatus: queryParams.status || '',
    propertyNo: queryParams.applicationNo || '',
    dataName: queryParams.dataName || '',
    registrationType: queryParams.registrationType || '',
    industryId: Number.isNaN(industryId) ? null : industryId,
    dataSource: queryParams.dataSource || '',
    updateFrequency: queryParams.updateFrequency || '',
    submitStartTime: queryParams.params.startTime || '',
    submitEndTime: queryParams.params.endTime || '',
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

/** 组装状态统计查询参数（不含分页与状态筛选） */
const buildStatusCountQuery = (): DataPropertyStatusCountQuery => {
  const { pageNum: _pageNum, pageSize: _pageSize, propertyStatus: _propertyStatus, ...rest } = buildListQuery();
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
    const res = (await countDataPropertyByStatus(buildStatusCountQuery())) as unknown as DataPropertyStatusCountResult;
    const nextMap: Record<string, number> = {};
    (res.data ?? []).forEach((item) => {
      if (item.propertyStatus === undefined || item.propertyStatus === null || item.propertyStatus === '') return;
      nextMap[String(item.propertyStatus)] = Number(item.total) || 0;
    });
    statusCountMap.value = nextMap;
  } catch {
    statusCountMap.value = {};
  }
};

/** 加载登记列表 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const [listRes] = await Promise.all([listDataProperty(buildListQuery()) as unknown as Promise<DataPropertyListResult>, loadStatusCount()]);
    tableList.value = listRes.rows ?? [];
    total.value = listRes.total ?? 0;
  } catch (err) {
    console.error('数据请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 状态 Tab 切换 */
const handleStatusTabChange = () => {
  queryParams.pageNum = 1;
  queryParams.status = activeStatusTab.value === 'all' ? '' : activeStatusTab.value;
  loadTableData();
};

/** 打开新增登记 */
const handleAdd = () => {
  propertyRef.value?.openAdd();
};

/** 点击查询 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 重置查询 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  activeStatusTab.value = 'all';
  loadTableData();
};

/** 分页变更 */
const changePage = () => {
  loadTableData();
};

/** 组装详情路由 */
const buildDetailRoute = (row: DataPropertyListVo) => ({
  path: `/dataPropertyRegistrationDetail/dataPropertyRegistrationDetail/${row.propertyId}`,
  query: {
    registrationType: row.registrationType,
    status: row.propertyStatus
  }
});

/** 查看详情 */
const handleView = (row: DataPropertyListVo) => {
  router.push(buildDetailRoute(row));
};

/** 下载证书 */
const handleDownload = (row: DataPropertyListVo) => {
  const fileName = `${row.dataName || row.propertyNo || '登记证书'}.pdf`;
  triggerCertificatePdfDownload(row.propertyTransId, fileName);
};

/** 「更多」服务操作（command 为 registration_type 字典键值） */
const handleMoreService = (command: string, row: DataPropertyListVo) => {
  const payload = row as unknown as Record<string, unknown>;
  switch (String(command)) {
    case '1':
      propertyRef.value?.openTransfer(payload);
      break;
    case '2':
      propertyRef.value?.openChange(payload);
      break;
    case '3':
      handleRenewal(row);
      break;
    case '4':
      propertyRef.value?.openCancel(payload);
      break;
    default:
      break;
  }
};

/**
 * 撤回登记。
 * 产权状态 3、9 调用 /dataProperty/revoke，其余状态仍撤销流程。
 */
const handleWithdraw = (row: DataPropertyListVo) => {
  if (row.propertyId == null || row.propertyId === '') {
    ElMessage.warning('缺少业务编号，无法撤回');
    return;
  }
  const propertyStatus = String(row.propertyStatus ?? '');
  warningConfirm({ message: '确认要撤回该产权登记吗？' })
    .then(async () => {
      if (propertyStatus === '3' || propertyStatus === '9') {
        await revokeDataProperty({
          propertyId: row.propertyId as string | number,
          propertyStatus
        });
      } else {
        await cancelProcessApply({
          businessId: row.propertyId as string | number,
          message: '用户撤回'
        });
      }
      ElMessage.success('撤回成功');
      loadTableData();
    })
    .catch(() => undefined);
};

/** 打开受让方上传弹窗 */
const handleUpload = (row: DataPropertyListVo) => {
  propertyRef.value?.openUpload(row as unknown as Record<string, unknown>);
};

/** 重新提交 */
const handleResubmit = (row: DataPropertyListVo) => {
  propertyRef.value?.openResubmit(row as unknown as Record<string, unknown>);
};

/** 编辑已撤回记录 */
const handleEdit = (row: DataPropertyListVo) => {
  propertyRef.value?.openResubmit(row as unknown as Record<string, unknown>);
};

/** 删除已撤回记录 */
const handleDelete = (row: DataPropertyListVo) => {
  warningConfirm({ message: '确认要删除该产权登记吗？删除后不可恢复。' })
    .then(async () => {
      await revokeDataProperty({
        propertyId: row.propertyId as string | number,
        propertyStatus: String(row.propertyStatus ?? '0')
      });
      ElMessage.success('删除成功');
      loadTableData();
    })
    .catch(() => undefined);
};

/** 打开续期 */
const handleRenewal = (row: DataPropertyListVo) => {
  propertyRef.value?.openRenewal(row as unknown as Record<string, unknown>);
};

loadTableData();
</script>

<style lang="scss" scoped>
.add-btn {
  // 覆盖全局操作按钮 36px，列表栏新增仅 32px
  height: 32px !important;
  min-height: 32px !important;
  border-radius: 4px;
  margin-left: 0;
}

.property-table {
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
