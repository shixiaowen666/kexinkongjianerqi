<!--
  标题：         dataAnalysis/participant/detail/index.vue
  功能：         参与主体分析-主体类型分布详情（认证信息列表）
  说明：         蓝湖「参与主体分析-详情」；PageQueryForm + PageDataTable；返回分析看板
  当前版本：     1.3
  创建信息：     Created by 郭旭东 on 2026-08-10
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-09-16
  修改内容：      表格空值统一展示为“无”
  修改人：        郭旭东
  修改时间：      2026-08-18
  修改内容：      查询区改为默认收起
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      初始接入认证信息分页查询与导出
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      对齐蓝湖：通栏标题栏、默认展开查询、消除查询区横向滚动
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      查询区对齐资源审核：字段不写 span、同行自然换行，actions-col-span=12
-->
<template>
  <div class="list-page participant-auth-detail">
    <div class="detail-title-bar" @click="handleGoBack">
      <img src="@/assets/images/back.png" alt="返回" />
      <span class="page-title">返回</span>
    </div>

    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="95px"
      actions-inline
      :actions-col-span="12"
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
      :default-expanded="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <PageDataTable
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      stripe
      toolbar-inside
      table-class="data-table"
      @pagination="handlePagination"
    >
      <template #toolbar>
        <el-button type="primary" class="export-btn" :loading="exportLoading" @click="handleExport">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn"></use>
          </svg>
          导出
        </el-button>
      </template>
    </PageDataTable>
  </div>
</template>

<script lang="ts" setup name="ParticipantAuthDetail">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { exportParticipantAuthPage, listParticipantAuthPage } from '@/api/dataAnalysis/participant';
import type { ParticipantAuthFormQuery, ParticipantAuthPageQuery, ParticipantAuthVO } from '@/api/dataAnalysis/participant/types';
import { useIndustryCategoryQueryField } from '@/utils/useIndustryCategoryQueryField';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { dt_org_type } = toRefs<any>(proxy?.useDict('dt_org_type'));

/** 行业分类级联：一层展示 */
const {
  categoryRows,
  queryField: industryQueryField,
  getQueryValue: getIndustryQueryValue,
  getDisplayValue: getIndustryDisplayValue
} = useIndustryCategoryQueryField('industryPath', { maxLevel: 1, label: '所属行业领域' });

/** 所属主体类型：企业 / 个人 */
const MAIN_BODY_TYPE_OPTIONS = [
  { label: '企业', value: '企业' },
  { label: '个人', value: '个人' }
];

/** 认证状态：正常 / 禁用 / 注销 */
const AUTH_STATUS_OPTIONS = [
  { label: '正常', value: '正常' },
  { label: '禁用', value: '禁用' },
  { label: '注销', value: '注销' }
];

const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const loading = ref(false);
const exportLoading = ref(false);
const total = ref(0);
const tableList = ref<ParticipantAuthVO[]>([]);

const initQuery = (): ParticipantAuthFormQuery => ({
  orgName: '',
  mainBodyType: '',
  orgTypeName: '',
  industryCode: '',
  industryPath: null,
  authShowStatus: '',
  certTime: null,
  certTimeStart: undefined,
  certTimeEnd: undefined,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<ParticipantAuthFormQuery>(initQuery());

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  {
    prop: 'orgName',
    label: '法人或其他组织名称',
    type: 'input',
    placeholder: '请输入法人或其他组织名称',
    row: 1
  },
  {
    prop: 'mainBodyType',
    label: '所属主体类型',
    type: 'select',
    options: MAIN_BODY_TYPE_OPTIONS,
    placeholder: '请选择所属主体类型',
    row: 1
  },
  {
    prop: 'orgTypeName',
    label: '法人或其他组织类型',
    type: 'select',
    options: dt_org_type.value,
    placeholder: '请选择法人或其他组织类型',
    row: 1
  },
  {
    ...industryQueryField.value,
    row: 1
  },
  {
    prop: 'authShowStatus',
    label: '认证状态',
    type: 'select',
    options: AUTH_STATUS_OPTIONS,
    placeholder: '请选择认证状态',
    row: 1
  },
  {
    prop: 'certTime',
    label: '认证时间',
    type: 'daterange',
    row: 1,
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 空值展示为「无」 */
const formatCellText = (value: unknown) => {
  if (value === undefined || value === null || value === '') return '无';
  return String(value);
};

const tableColumns = computed<PageTableColumn[]>(() => {
  void categoryRows.value;
  void dt_org_type.value;
  return [
    { type: 'index', label: '序号', width: 70, fixed: 'left' },
    {
      prop: 'orgName',
      label: '法人或其他组织名称',
      minWidth: 160,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'identityId',
      label: '主体身份标识',
      minWidth: 180,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    { prop: 'certTime', label: '认证时间', minWidth: 170, formatter: (value) => formatCellText(value) },
    { prop: 'authShowStatusName', label: '认证状态', width: 100, formatter: (value) => formatCellText(value) },
    { prop: 'mainBodyTypeName', label: '所属主体类型', width: 120, formatter: (value) => formatCellText(value) },
    {
      prop: 'businessIdentityName',
      label: '业务身份',
      minWidth: 120,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'orgTypeName',
      label: '法人或其他组织类型',
      minWidth: 160,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'industryCategoryName',
      label: '所属行业领域',
      minWidth: 120,
      showOverflowTooltip: true,
      formatter: (value, row) => formatCellText((row as ParticipantAuthVO).industryCategoryName || getIndustryDisplayValue(value))
    }
  ];
});

/** 组装列表/导出请求参数 */
const buildListQuery = (): ParticipantAuthPageQuery => {
  const industryCode = getIndustryQueryValue(queryParams.industryPath) || undefined;
  const certTime = queryParams.certTime;
  return {
    orgName: queryParams.orgName || undefined,
    mainBodyType: queryParams.mainBodyType || undefined,
    orgTypeName: queryParams.orgTypeName || undefined,
    industryCode,
    authShowStatus: queryParams.authShowStatus || undefined,
    certTimeStart: certTime?.length === 2 ? certTime[0] : undefined,
    certTimeEnd: certTime?.length === 2 ? certTime[1] : undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listParticipantAuthPage(buildListQuery());
    tableList.value = res?.rows || [];
    total.value = res?.total || 0;
  } catch {
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

const handlePagination = () => {
  loadTableData();
};

const handleExport = async () => {
  exportLoading.value = true;
  try {
    const { pageNum: _pageNum, pageSize: _pageSize, ...exportQuery } = buildListQuery();
    await exportParticipantAuthPage(exportQuery);
  } finally {
    exportLoading.value = false;
  }
};

const handleGoBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }
  router.push({ path: '/dataAnalysis/participant' });
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.participant-auth-detail {
  /* 标题栏贴顶，取消 list-page 默认顶部留白观感 */
  padding-top: 0;

  .detail-title-bar {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    width: 100%;
    height: 56px;
    margin-bottom: 16px;
    padding: 0 20px;
    box-sizing: border-box;
    background: #fff;
    border-radius: 8px;
    cursor: pointer;
    user-select: none;

    img {
      width: 16px;
      height: 16px;
      margin-right: 8px;
    }

    .page-title {
      color: #333;
      font-size: 16px;
      font-weight: 500;
      line-height: 24px;
    }
  }

  .export-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .svg-icon {
    width: 16px;
    height: 16px;
    fill: currentColor;
  }

  /* 查询卡片圆角与蓝湖白底块一致，并裁切 gutter 负边距溢出 */
  :deep(.query-card) {
    overflow: hidden;
    border-radius: 8px !important;
  }
}
</style>
