<!--
  标题：      UserAuth.vue
  功能：      [用户认证管理页面]
  说明：      用户认证审核列表，包含认证信息查询、导出、批量审批、状态操作入口
  当前版本：  1.4
  开发信息：  Created by 李杰 2026-06-09
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-06-22
  修改内容：      修改页面样式
  修改人：        郭旭东
  修改时间：      2026-06-24
  修改内容：      使用 PageQueryForm、PageDataTable 组件重构查询与表格区域
  修改人：        李杰
  修改时间：      2026-07-14
  修改内容：      对接真实后端接口
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      查询与列表新增审核单号（approveNo）
  修改人：        郭旭东
  修改时间：      2026-08-13
  修改内容：      查询区 label-width 与其他列表页对齐，展开后一行 4 项
  修改人：        沈鑫
  修改时间：      2026-10-13
  修改内容：      表格证件号 / 手机号 走 Desensitize 列表场景脱敏展示
  修改时间：      2026-10-27
  修改内容：      新增批量审批：列表勾选（仅 canAudit 的行可选）+ 工具栏批量审批按钮 + 审批弹窗，接入 POST /basic-support/authAudit/batch-audit
  修改人：        沈鑫
  修改时间：      2026-11-13
  修改内容：      审核状态列改用字典 wf_business_status 渲染（dict-tag），移除本地圆点配色样式与判色函数
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      清理列配置残留的 type/statusClassPrefix/statusFormatter，改显式插槽渲染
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
      @search="handleSearch"
      @reset="handleReset"
    />

    <PageDataTable
      ref="batchTableRef"
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="applyId"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      table-class="auth-table"
      toolbar-inside
      @pagination="changePage"
      @selection-change="handleBatchSelectionChange"
    >
      <template #toolbar>
        <el-button type="primary" icon="Download" @click="handleExport">导出</el-button>
        <BatchAuditButton :count="batchSelectedCount" item-name="认证申请" text="批量审批" @click="openBatchAudit" />
      </template>
      <template #authStatus="{ row }">
        <dict-tag :options="wf_business_status_zh" :value="row.authStatus" />
      </template>
      <template #actions="{ row }">
        <el-button type="primary" link @click="handleDetail(row as UserAuthVo)">详情</el-button>
        <!-- <el-button v-if="showIdentityVerify(row as UserAuthVo)" type="primary" link @click="handleIdentityVerify(row as UserAuthVo)">
          身份校验
        </el-button> -->
        <el-button v-if="showApproval(row as UserAuthVo)" type="primary" link @click="handleApproval(row as UserAuthVo)">审核</el-button>
      </template>
      <!-- 列表场景：固定脱敏（无切换按钮） -->
      <template #certNo="{ row }">
        <Desensitize v-if="row.subjectCategory === '0'" :value="row.certNo" type="idCard" scene="list" empty-text="无" />
        <span v-else>{{ row.certNo }}</span>
      </template>
      <template #phonenumber="{ row }">
        <Desensitize :value="row.phonenumber" type="phone" scene="list" empty-text="无" />
      </template>
    </PageDataTable>

    <!-- 身份校验弹窗 -->
    <!-- 新版详情绑定已回退停用,恢复时需同步放开 :detail 与 handleIdentityVerify 中的详情拉取 -->
    <identity-verification-dialog
      ref="identityDialogRef"
      v-model="identityDialogVisible"
      :user-name="currentVerifyRow?.displayName"
      :cert-no="currentVerifyRow?.certNo"
      :apply-id="currentVerifyRow?.applyId"
      :subject-category="currentVerifyRow?.subjectCategory"
      @approve="handleApprove"
      @close="handleDialogClose"
    />
    <!-- 审批弹窗 -->
    <approval-auth-dialog ref="approvalAuthDialogRef" v-model="approvalAuthDialogVisible" />
    <!-- 批量审批弹窗：预览已勾选的认证申请，统一提交审批结果与意见 -->
    <BatchAuditDialog
      v-model="batchAuditVisible"
      :rows="batchSelectedRows"
      :columns="batchAuditColumns"
      :loading="batchSubmitting"
      row-key="applyId"
      title="批量审批"
      @confirm="handleBatchConfirm"
    />
  </div>
</template>

<script lang="ts" setup name="UserAuth">
import { ref, reactive, onMounted, getCurrentInstance, toRefs, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import IdentityVerificationDialog from '@/components/IdentityVerificationDialog/index.vue';
import ApprovalAuthDialog from './ApprovalAuthDialog.vue';
import type { BatchAuditColumn, PageQueryFieldConfig } from '@trustspace/components';
import { BatchAuditButton, BatchAuditDialog, PageQueryForm, Desensitize, useBatchAudit } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
// getUserAuthDetail、UserAuthDetailVo 为新版详情拉取使用(已回退停用)
import { batchAuditUserAuth, fetchUserAuthList, type UserAuthQuery, type UserAuthVo } from '@/api/identity/userauth';
import { download } from '@/utils/request';
import { selectDictLabel } from '@/utils/ruoyi';
import {
  APPROVE_TYPE_OPTIONS,
  APPROVE_TYPE_QUERY_MAP,
  SUBJECT_CATEGORY_OPTIONS,
  SUBJECT_CATEGORY_QUERY_MAP,
  getApproveTypeLabel,
  getSubjectCategoryLabel
} from '@/utils/identityDisplay';
import { useIndustryCategoryQueryField } from '@/utils/useIndustryCategoryQueryField';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { dt_industry_type, wf_business_status, wf_business_status_zh } = toRefs<any>(
  proxy?.useDict('dt_industry_type', 'wf_business_status', 'wf_business_status_zh')
);

/** 行业分类级联展示层数：暂用一层 */
const {
  categoryRows,
  queryField: industryQueryField,
  getQueryValue: getIndustryQueryValue,
  getDisplayValue: getIndustryDisplayValue
} = useIndustryCategoryQueryField('industryPath', { maxLevel: 1, label: '所属行业领域' });

// 列表页当前未使用该取值函数(仅详情页 UserAuthDetail 使用),暂时停用以免触发未使用变量告警
// const getAuditStatusValue = (value?: unknown) => (value == null || value === '' ? '' : String(value));

// 取消身份认证功能
// const getVerificationValue = (value?: unknown) => (value == null || value === '' ? '0' : String(value));

// const isUnverified = (value?: unknown) => ['0', 'false', '未核验', '未校验'].includes(getVerificationValue(value).toLowerCase());

// const isVerified = (value?: unknown) => ['1', 'true', '已核验', '已校验'].includes(getVerificationValue(value).toLowerCase());

const getAuditStatusLabel = (value?: unknown) => {
  if (value == null || value === '') return '';
  return String(selectDictLabel(wf_business_status.value || [], String(value)) || value);
};

// 固定选项和查询编码统一由身份管理展示工具维护
const subjectTypeMap = SUBJECT_CATEGORY_QUERY_MAP;
const applyTypeMap = APPROVE_TYPE_QUERY_MAP;
const subjectTypeOptions = [...SUBJECT_CATEGORY_OPTIONS];
const applyTypeOptions = [...APPROVE_TYPE_OPTIONS];

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'approveNo', label: '审核单号', type: 'input', placeholder: '请输入审核单号' },
  { prop: 'keyword', label: '法人或其他组织名称', type: 'input', placeholder: '请输入法人或其他组织名称或证件号' },
  { prop: 'authStatus', label: '审核状态', type: 'select', options: wf_business_status.value || [], placeholder: '请选择审核状态' },
  { prop: 'subjectCategory', label: '所属主体类型', type: 'select', options: subjectTypeOptions, placeholder: '请选择所属主体类型' },
  industryQueryField.value,
  { prop: 'approveType', label: '申请类型', type: 'select', options: applyTypeOptions, placeholder: '请选择申请类型' },
  {
    prop: 'registerDateRange',
    label: '注册时间',
    type: 'daterange',
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期'
  }
]);

/**
 * 批量审批：勾选管理 + 弹窗开关 + 提交
 * submitFn 为适配层：把通用 payload 映射为后端 Bo（applyId 用字符串传递，避免大整数精度丢失）
 */
const {
  selectedRows: batchSelectedRows,
  selectedCount: batchSelectedCount,
  dialogVisible: batchAuditVisible,
  submitting: batchSubmitting,
  tableRef: batchTableRef,
  selectable: batchSelectable,
  handleSelectionChange: handleBatchSelectionChange,
  clearSelection: clearBatchSelection,
  openBatchAudit,
  handleBatchConfirm
} = useBatchAudit({
  rowKey: 'applyId',
  submitFn: ({ rows, result, opinion }) =>
    batchAuditUserAuth({
      items: rows.map((row) => ({ applyId: String(row.applyId), subjectCategory: String(row.subjectCategory ?? '') })),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => loadData()
});

/** 批量审批弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'approveNo', label: '审核单号', minWidth: 160 },
  { prop: 'displayName', label: '法人或其他组织名称', minWidth: 160 },
  { prop: 'authStatus', label: '审核状态', width: 100, formatter: (row) => getAuditStatusLabel(row.authStatus) || '无' },
  { prop: 'subjectCategory', label: '所属主体类型', width: 110, formatter: (row) => getSubjectCategoryLabel(row.subjectCategory) }
];

const tableColumns = computed<PageTableColumn[]>(() => {
  void categoryRows.value;
  void dt_industry_type.value;

  return [
    // 勾选列：仅后端判定可审批（canAudit）的行可选，配合批量审批弹窗使用
    { type: 'selection', label: '', width: 50, align: 'center', fixed: 'left', selectable: batchSelectable },
    { type: 'index', label: '序号', width: 70, fixed: 'left' },
    { prop: 'approveNo', label: '审核单号', minWidth: 160, showOverflowTooltip: true, formatter: (value) => formatEmpty(value) },
    { prop: 'displayName', label: '法人或其他组织名称', minWidth: 150, showOverflowTooltip: true, formatter: (value) => formatEmpty(value) },
    { prop: 'certNo', label: '证件号', minWidth: 180, showOverflowTooltip: true, slot: 'certNo' },
    {
      prop: 'businessIdentity',
      label: '业务身份',
      minWidth: 180,
      showOverflowTooltip: true,
      formatter: (value) => formatEmpty(value)
    },
    { prop: 'submitTime', label: '注册时间', width: 180, formatter: (value) => formatEmpty(value) },
    { prop: 'approveType', label: '申请类型', width: 85, formatter: (value) => getApproveTypeLabel(value) },
    {
      prop: 'authStatus',
      label: '审核状态',
      width: 100,
      slot: 'authStatus'
    },
    {
      prop: 'subjectCategory',
      label: '所属主体类型',
      minWidth: 110,
      showOverflowTooltip: true,
      formatter: (value) => getSubjectCategoryLabel(value)
    },
    {
      prop: 'industryType',
      label: '所属行业领域',
      minWidth: 124,
      showOverflowTooltip: true,
      formatter: (value) => getIndustryDisplayValue(value)
    },
    { prop: 'phonenumber', label: '手机号', minWidth: 120, slot: 'phonenumber' },
    { prop: 'email', label: '电子邮箱', minWidth: 138, showOverflowTooltip: true, formatter: (value) => formatEmpty(value) },
    { label: '操作', minWidth: 128, fixed: 'right', slot: 'actions' }
  ];
});

type UserAuthQueryForm = UserAuthQuery & {
  industryPath?: string[] | null;
  registerDateRange?: string[] | null;
};

const initQuery = (): UserAuthQueryForm => ({
  approveNo: '',
  keyword: '',
  authStatus: '',
  subjectCategory: '',
  industryType: '',
  industryPath: null,
  approveType: '',
  registerDateRange: null,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<UserAuthQueryForm>(initQuery());
const loading = ref(true);
const total = ref(0);
const tableList = ref<UserAuthVo[]>([]);
const router = useRouter();
const identityDialogVisible = ref(false);
const approvalAuthDialogVisible = ref(false);
const identityDialogRef = ref<InstanceType<typeof IdentityVerificationDialog>>();
const approvalAuthDialogRef = ref<InstanceType<typeof ApprovalAuthDialog>>();
const currentVerifyRow = ref<UserAuthVo | null>(null);
// 新版详情缓存(已回退停用): const currentVerifyDetail = ref<UserAuthDetailVo | null>(null);
type VerificationResult = 'success' | 'fail';
const verifiedRowIds = ref<Set<string>>(new Set());

const formatEmpty = (value?: unknown) => (value == null || value === '' ? '无' : String(value));

// 根据日期范围构建 begin/end 时间字符串（含边界整日）
const buildSubmitTimeParams = () => {
  const range = queryParams.registerDateRange;
  if (!range || range.length !== 2) return { beginSubmitTime: undefined, endSubmitTime: undefined };
  return {
    beginSubmitTime: `${range[0]} 00:00:00`,
    endSubmitTime: `${range[1]} 23:59:59`
  };
};

const loadData = async () => {
  // 列表刷新（查询/重置/翻页/初始化）时清空勾选，避免带着旧数据提交批量审批
  clearBatchSelection();
  loading.value = true;
  try {
    const { beginSubmitTime, endSubmitTime } = buildSubmitTimeParams();
    const industry = getIndustryQueryValue(queryParams.industryPath) || undefined;

    const params: UserAuthQuery = {
      approveNo: queryParams.approveNo || undefined,
      keyword: queryParams.keyword,
      authStatus: queryParams.authStatus || undefined,
      subjectCategory: queryParams.subjectCategory ? subjectTypeMap[queryParams.subjectCategory] : undefined,
      industryType: industry,
      approveType: queryParams.approveType ? applyTypeMap[queryParams.approveType] : undefined,
      beginSubmitTime,
      endSubmitTime,
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    };

    const response = await fetchUserAuthList(params);
    // 响应拦截器返回的是 res.data,结构为 { code, msg, total, rows }
    total.value = response.total;
    tableList.value = response.rows || [];
  } catch (err) {
    console.error('数据请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// 取消身份认证功能
// const showIdentityVerify = (row: UserAuthVo) => {
//   return getAuditStatusType(row.authStatus) === 'processing' && isUnverified(row.verification) && !verifiedRowIds.value.has(String(row.applyId));
// };

const showApproval = (row: UserAuthVo) => {
  // 审批入口优先看后端按当前用户和流程节点计算出的权限，核验通过后才展示。
  return Boolean(row.canAudit);
};

/** 关闭身份校验弹窗回调：校验成功后将该行标记为已核验，按钮从"身份校验"变为"审批" */
const handleDialogClose = (result: VerificationResult) => {
  if (result === 'success' && currentVerifyRow.value) {
    verifiedRowIds.value.add(String(currentVerifyRow.value.applyId));
    verifiedRowIds.value = new Set(verifiedRowIds.value);
  }
};

const handleSearch = () => {
  // 清除输入框中的空格
  if (queryParams.approveNo) queryParams.approveNo = queryParams.approveNo.trim();
  if (queryParams.keyword) queryParams.keyword = queryParams.keyword.trim();
  queryParams.pageNum = 1;
  loadData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadData();
};

const changePage = () => {
  loadData();
};

const handleExport = async () => {
  try {
    const { beginSubmitTime, endSubmitTime } = buildSubmitTimeParams();
    const industry = getIndustryQueryValue(queryParams.industryPath) || undefined;

    const params: UserAuthQuery = {
      approveNo: queryParams.approveNo || undefined,
      keyword: queryParams.keyword,
      authStatus: queryParams.authStatus || undefined,
      subjectCategory: queryParams.subjectCategory ? subjectTypeMap[queryParams.subjectCategory] : undefined,
      industryType: industry,
      approveType: queryParams.approveType ? applyTypeMap[queryParams.approveType] : undefined,
      beginSubmitTime,
      endSubmitTime
    };

    download('/basic-support/authAudit/export', params, '用户认证管理列表.xlsx');
  } catch (err) {
    console.error('导出失败：', err);
    ElMessage.error('导出失败');
  }
};

const handleDetail = (row: UserAuthVo) => {
  router.push({
    path: '/userAuthDetail',
    query: {
      // applyId是大整数,直接用字符串传递
      applyId: String(row.applyId),
      subjectCategory: row.subjectCategory,
      identityOpen: row.identityOpen
    }
  });
};
// 取消身份认证功能
// const handleIdentityVerify = (row: UserAuthVo) => {
//   // 保存当前行数据,供核验回调使用
//   currentVerifyRow.value = row;
//   identityDialogVisible.value = true;
// };

/*
 * ❌ 新版实现（已回退停用，保留备查，来源 commit bad786db）
 * 恢复方式：把上面 handleIdentityVerify 换回下方实现，并放开模板中的 :detail 绑定、
 * currentVerifyDetail 声明及 getUserAuthDetail / UserAuthDetailVo 导入。
 *
 * const handleIdentityVerify = async (row: UserAuthVo) => {
 *   currentVerifyRow.value = row;
 *   currentVerifyDetail.value = null;
 *   try {
 *     // 先拉取详情,获取核验所需的姓名/证件号/企业四要素等字段
 *     const { data } = await getUserAuthDetail(String(row.applyId), row.subjectCategory);
 *     currentVerifyDetail.value = data;
 *     // 详情加载完成后再打开 dialog,避免 @open 时 detail 尚未就绪
 *     identityDialogVisible.value = true;
 *   } catch (err) {
 *     console.error('获取详情失败:', err);
 *     ElMessage.error('获取详情失败,无法进行身份核验');
 *   }
 * };
 */

const handleApprove = async (status: VerificationResult) => {
  identityDialogVisible.value = false;

  if (status === 'success') {
    ElMessage.success('身份核验成功');
    // ✅ 核验成功后跳转到审批页面
    if (currentVerifyRow.value) {
      router.push({
        path: '/userAuthDetail',
        query: {
          // applyId是大整数,直接用字符串传递
          applyId: String(currentVerifyRow.value.applyId),
          subjectCategory: currentVerifyRow.value.subjectCategory,
          identityOpen: currentVerifyRow.value.identityOpen,
          mode: 'approve'
        }
      });
    }
  } else {
    ElMessage.error('身份核验失败');
  }
};

const handleApproval = (row: UserAuthVo) => {
  router.push({
    path: '/userAuthDetail',
    query: {
      // applyId是大整数,直接用字符串传递
      applyId: String(row.applyId),
      subjectCategory: row.subjectCategory,
      identityOpen: row.identityOpen,
      mode: 'approve'
    }
  });
};

onMounted(() => {
  loadData();
});
</script>

<style lang="scss" scoped></style>
