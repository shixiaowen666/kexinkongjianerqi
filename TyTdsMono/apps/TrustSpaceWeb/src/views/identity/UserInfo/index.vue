<!--
  标题：      UserInfo.vue
  功能：      [用户信息管理页面]
  说明：
  当前版本：   1.0
  开发信息：   Created by 李杰 2026-06-09
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-06-22
  修改内容：      修改页面样式、优化数据展示，便于后续接口开发
  修改人：        郭旭东
  修改时间：      2026-06-24
  修改内容：      使用 PageQueryForm、PageDataTable 组件重构查询与表格区域
  修改人：        李杰
  修改时间：      2026-07-14
  修改内容：      对接真实后端接口
  修改人：        郭旭东
  修改时间：      2026-08-13
  修改内容：      去掉查询区 label 140px 覆盖，展开后与其他列表页一行 4 项对齐
  修改人：        yaolei
  修改时间：      2026-12-10
  修改内容：      列表操作列注释隐藏重置密码、禁用、强制注销（代码保留）
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      actions-inline
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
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
      :border="false"
      table-class="order-table"
      toolbar-inside
      @pagination="changePage"
    >
      <template #toolbar>
        <el-button type="primary" icon="Download" @click="handleExport">导出</el-button>
      </template>
      <template #status="{ row }">
        <dict-tag :options="account_status" :value="row.status" />
      </template>
      <template #actions="{ row }">
        <div>
          <el-button type="primary" link @click="goDetail(row as TradeUserManageVo)">详情</el-button>
          <!-- 2026-12-10 按要求暂隐藏
          <el-button v-if="canOperateNormalAccount(row as TradeUserManageVo)" type="primary" link @click="resetPwd(row as TradeUserManageVo)">
            重置密码
          </el-button>
          <el-button v-if="canOperateNormalAccount(row as TradeUserManageVo)" type="primary" link @click="disableAccount(row as TradeUserManageVo)">
            禁用
          </el-button>
          -->
          <el-button v-if="isDisabledAccount(row as TradeUserManageVo)" type="primary" link @click="enableAccount(row as TradeUserManageVo)">
            启用
          </el-button>
          <!-- 2026-12-10 按要求暂隐藏
          <el-button v-if="canEditAccount(row as TradeUserManageVo)" type="primary" link @click="forceCancel(row as TradeUserManageVo)">
            强制注销
          </el-button>
          -->
        </div>
      </template>
      <!-- 列表场景：固定脱敏（无切换按钮） -->
      <template #certNo="{ row }">
        <Desensitize :value="row.certNo" type="idCard" scene="list" empty-text="无" />
      </template>
      <template #phonenumber="{ row }">
        <Desensitize :value="row.phonenumber" type="phone" scene="list" empty-text="无" />
      </template>
    </PageDataTable>
  </div>
</template>

<script lang="ts" setup name="UserInfo">
import { ref, reactive, onMounted, getCurrentInstance, toRefs, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm, Desensitize } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import {
  fetchUserInfoList,
  // postUserInfoResetPwd,
  // postUserInfoDisable,
  postUserInfoEnable,
  // postUserInfoForceCancel,
  type UserInfoQuery,
  type TradeUserManageVo
} from '@/api/identity/userinfo';
import { download } from '@/utils/request';
import {
  AGENT_OPTIONS,
  AGENT_QUERY_MAP,
  SUBJECT_CATEGORY_OPTIONS,
  SUBJECT_CATEGORY_QUERY_MAP,
  getAgentLabel,
  getSubjectCategoryLabel
} from '@/utils/identityDisplay';
import { useIndustryCategoryQueryField } from '@/utils/useIndustryCategoryQueryField';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 账号状态字典 account_status（0 正常 / 1 禁用 / 2 注销）
const { dt_industry_type, account_status } = toRefs<any>(proxy?.useDict('dt_industry_type', 'account_status'));

/** 行业分类级联展示层数：暂用一层 */
const {
  categoryRows,
  queryField: industryQueryField,
  getQueryValue: getIndustryQueryValue,
  getDisplayValue: getIndustryDisplayValue
} = useIndustryCategoryQueryField('industryPath', { maxLevel: 1, label: '所属行业领域' });

// 固定选项和查询编码统一由身份管理展示工具维护
const mainTypeOptions = [...SUBJECT_CATEGORY_OPTIONS];
const mainTypeMap = SUBJECT_CATEGORY_QUERY_MAP;

const isAgentOptions = [...AGENT_OPTIONS];
const isAgentMap = AGENT_QUERY_MAP;

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'keyword', label: '法人或其他组织名称', type: 'input', placeholder: '请输入法人或其他组织名称或证件号' },
  { prop: 'status', label: '账号状态', type: 'select', options: account_status.value || [], placeholder: '请选择账号状态' },
  { prop: 'subjectCategory', label: '所属主体类型', type: 'select', options: mainTypeOptions, placeholder: '请选择所属主体类型' },
  industryQueryField.value,
  {
    prop: 'registerDateRange',
    label: '注册时间',
    type: 'daterange',
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期'
  },
  { prop: 'isAgent', label: '是否为经办人', type: 'select', options: isAgentOptions, placeholder: '请选择是否为经办人' }
]);

const tableColumns = computed<PageTableColumn[]>(() => {
  void categoryRows.value;
  void dt_industry_type.value;

  return [
    { type: 'index', label: '序号', width: 70, fixed: 'left' },
    { prop: 'displayName', label: '法人或其他组织名称', minWidth: 150, showOverflowTooltip: true, formatter: (value) => formatEmpty(value) },
    { prop: 'certNo', label: '证件号', minWidth: 180, showOverflowTooltip: true, slot: 'certNo' },
    { prop: 'identityId', label: '主体身份标识', minWidth: 200, showOverflowTooltip: true, formatter: (value) => formatEmpty(value) },
    {
      prop: 'businessIdentity',
      label: '业务身份',
      minWidth: 180,
      showOverflowTooltip: true,
      formatter: (value) => formatEmpty(value)
    },
    { prop: 'registerTime', label: '注册时间', width: 180, showOverflowTooltip: true, formatter: (value) => formatEmpty(value) },
    {
      prop: 'status',
      label: '账号状态',
      minWidth: 90,
      slot: 'status'
    },
    { prop: 'subjectCategory', label: '所属主体类型', minWidth: 110, formatter: (value) => getSubjectCategoryLabel(value) },
    {
      prop: 'industryType',
      label: '所属行业领域',
      minWidth: 110,
      showOverflowTooltip: true,
      formatter: (value) => getIndustryDisplayValue(value)
    },
    { prop: 'phonenumber', label: '手机号', width: 145, showOverflowTooltip: true, slot: 'phonenumber' },
    { prop: 'isAgent', label: '是否为经办人', width: 120, formatter: (value) => getAgentLabel(value) },
    { label: '操作', width: 120, fixed: 'right', className: 'action-column', slot: 'actions' }
  ];
});

// 页面查询参数附加字段：registerDateRange 仅用于日期组件绑定，提交时拆成 begin/endRegisterTime
type UserInfoQueryForm = UserInfoQuery & {
  industryPath?: string[] | null;
  isAgent?: string;
  registerDateRange?: string[] | null;
};

// 初始化查询参数
const initQuery = (): UserInfoQueryForm => ({
  keyword: '',
  status: undefined,
  subjectCategory: undefined,
  industryType: '',
  industryPath: null,
  registerDateRange: null,
  isAgent: undefined,
  pageNum: 1,
  pageSize: 10
});

const loading = ref<boolean>(true);
const total = ref<number>(0);
const queryParams = reactive<UserInfoQueryForm>(initQuery());
const tableList = ref<TradeUserManageVo[]>([]);
const router = useRouter();

const formatEmpty = (value?: unknown) => (value == null || value === '' ? '无' : String(value));

const isDisabledAccount = (row: TradeUserManageVo) => String(row.status) === '1';

/* 2026-12-10 操作列按钮暂隐藏，逻辑保留
const isNormalAccount = (row: TradeUserManageVo) => String(row.status) === '0';

const canEditAccount = (row: TradeUserManageVo) => isNormalAccount(row) || isDisabledAccount(row);

const canOperateNormalAccount = (row: TradeUserManageVo) => isNormalAccount(row);
*/

// 根据日期范围数组构建 begin/end 时间字符串（含边界的整日）
const buildRegisterTimeParams = () => {
  const range = queryParams.registerDateRange;
  if (!range || range.length !== 2) return { beginRegisterTime: undefined, endRegisterTime: undefined };
  return {
    beginRegisterTime: `${range[0]} 00:00:00`,
    endRegisterTime: `${range[1]} 23:59:59`
  };
};

const loadData = async () => {
  loading.value = true;
  try {
    const industry = getIndustryQueryValue(queryParams.industryPath) || undefined;
    const { beginRegisterTime, endRegisterTime } = buildRegisterTimeParams();
    const params: UserInfoQuery = {
      keyword: queryParams.keyword,
      status: queryParams.status || undefined,
      subjectCategory: queryParams.subjectCategory ? mainTypeMap[queryParams.subjectCategory] : undefined,
      industryType: industry,
      beginRegisterTime,
      endRegisterTime,
      isAgent: queryParams.isAgent ? isAgentMap[queryParams.isAgent] : undefined,
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    };

    const response = await fetchUserInfoList(params);
    // 响应拦截器返回的是 res.data,结构为 { code, msg, total, rows }
    total.value = response.total;
    tableList.value = response.rows || [];
  } catch (err) {
    console.error('数据请求失败：', err);
    tableList.value = [];
    total.value = 0;
    ElMessage.error('数据加载失败');
  } finally {
    loading.value = false;
  }
};

const handleExport = async () => {
  try {
    const industry = getIndustryQueryValue(queryParams.industryPath) || undefined;
    const { beginRegisterTime, endRegisterTime } = buildRegisterTimeParams();
    const params: UserInfoQuery = {
      keyword: queryParams.keyword,
      status: queryParams.status || undefined,
      subjectCategory: queryParams.subjectCategory ? mainTypeMap[queryParams.subjectCategory] : undefined,
      industryType: industry,
      beginRegisterTime,
      endRegisterTime,
      isAgent: queryParams.isAgent ? isAgentMap[queryParams.isAgent] : undefined
    };

    download('/basic-support/user/export', params, '用户信息管理列表.xlsx');
  } catch (err) {
    console.error('导出失败：', err);
    ElMessage.error('导出失败');
  }
};

const goDetail = (row: TradeUserManageVo) => {
  router.push({
    path: '/userInfoDetail',
    query: {
      userId: String(row.userId), // userId可能是大整数,用字符串传递
      mainType: row.subjectCategory
    }
  });
};

/* 2026-12-10 操作列按钮暂隐藏，逻辑保留
const resetPwd = async (row: TradeUserManageVo) => {
  try {
    await proxy?.$modal.confirm(`是否确认重置「${row.displayName}」的密码？`);

    await postUserInfoResetPwd({
      userId: String(row.userId) // userId用字符串传递,避免精度丢失
    });

    ElMessage.success('密码重置成功');
  } catch (err) {
    if (err !== 'cancel') {
      console.error('重置密码失败：', err);
      ElMessage.error('重置密码失败');
    }
  }
};

const disableAccount = async (row: TradeUserManageVo) => {
  try {
    await proxy?.$modal.confirm(`是否确认禁用「${row.displayName}」的账号？`);

    await postUserInfoDisable(String(row.userId)); // userId用字符串传递,避免精度丢失

    ElMessage.success('账号已禁用');
    // 刷新列表
    loadData();
  } catch (err) {
    if (err !== 'cancel') {
      console.error('禁用账号失败：', err);
      ElMessage.error('禁用账号失败');
    }
  }
};
*/

const enableAccount = async (row: TradeUserManageVo) => {
  try {
    await proxy?.$modal.confirm(`是否确认启用「${row.displayName}」的账号？`);

    await postUserInfoEnable(String(row.userId)); // userId用字符串传递,避免精度丢失

    ElMessage.success('账号已启用');
    // 刷新列表
    loadData();
  } catch (err) {
    if (err !== 'cancel') {
      console.error('启用账号失败：', err);
      ElMessage.error('启用账号失败');
    }
  }
};

/* 2026-12-10 操作列按钮暂隐藏，逻辑保留
const forceCancel = async (row: TradeUserManageVo) => {
  try {
    await proxy?.$modal.confirm(`是否确认强制注销「${row.displayName}」的账号？`);

    await postUserInfoForceCancel(String(row.userId)); // userId用字符串传递,避免精度丢失

    ElMessage.success('账号已强制注销');
    // 刷新列表
    loadData();
  } catch (err) {
    if (err !== 'cancel') {
      console.error('强制注销失败：', err);
      ElMessage.error('强制注销失败');
    }
  }
};
*/

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadData();
};

const handleSearch = () => {
  // 清除输入框中的空格
  if (queryParams.keyword) queryParams.keyword = queryParams.keyword.trim();
  queryParams.pageNum = 1;
  loadData();
};

const changePage = () => {
  loadData();
};

onMounted(() => {
  loadData();
});
</script>

<style lang="scss" scoped>
:deep(.query-form .el-form-item__label) {
  color: #1f2d3d;
}

:deep(.action-column .cell) {
  white-space: normal;
}
</style>
