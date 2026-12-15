<!-- 标题：         index.vue
  功能：         身份审核页面
  当前版本：     1.0
  创建信息：     Created by  黄斌斌 on 2026-06-12
  修改记录：     郭旭东
  2026-06-22 郭旭东 修改查询条件卡片样式
  2026-06-24 郭旭东 使用 PageQueryForm、PageDataTable 组件优化
  2026-06-24 郭旭东 抽取 mock 数据并通过模拟接口加载
    修改人：       周鹤松
      -  2026-07-01：列表区域高度优化 审核状态字段添加的圆点
    修改人：       李杰
      -  2026-07-08：对接身份审核列表接口，替换mock数据
      -  2026-07-08：更新字段映射：orgName→displayName, idCard→certNo, 
                     registerTime→submitTime, auditStatus→authStatus
      -  2026-07-08：更新枚举值：使用后端返回的枚举（waiting/finish/back等）
      -  2026-07-08：添加审批按钮权限控制（canAudit字段）
      -  2026-07-08：对接导出身份审核列表接口，实现文件下载功能
      -  2026-07-08：修复审核状态显示样式问题，支持中文状态值
      -  2026-07-15：将所属行业领域改为级联选择器，对接行业分类API
      -  2026-07-16：新增审核单号搜索字段和表格列
      -  2026-07-27：统一导出按钮图标样式（使用SVG图标#icon-downloadBtn）
    修改人：       郭旭东
      -  2026-09-14：审核状态后新增「总流程状态」
      -  2026-09-14：审核状态改取 tradeApprovalStatus；总流程状态改取 authStatus
      -  2026-09-14：删除「总流程状态」；审核状态后新增「身份状态」（currentNodeName / current_approval_node_type）
      -  2026-09-14：列表「审核状态」改取原总流程状态字段 authStatus（字典仍为 wf_business_status）
      -  2026-09-14：查询区审核状态筛选入参改为 authStatus
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-10-13：列表「证件号」「手机号」改用 @trustspace/components 的 Desensitize 组件脱敏（沈鑫）
  修改人：        沈鑫
    -  2026-10-23：新增批量审核（通用组件 BatchAudit），列表支持多选，仅审核中（canAudit）的数据可选
    -  2026-10-27：批量审核组件迁入公共包 @trustspace/components，导入改为统一包入口
-->

<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      input-background="#f7f8fa"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    >
      <!-- 行业类型级联选择器插槽 -->
      <template #field-industryType>
        <el-cascader
          v-model="queryParams.industryType"
          :options="industryTypeCascaderOptions"
          :props="industryCascaderProps"
          placeholder="请选择所属行业领域"
          clearable
          filterable
          :loading="industryTypeLoading"
          class="query-item-width"
        />
      </template>
    </PageQueryForm>

    <PageDataTable
      ref="batchTableRef"
      :data="tableList"
      :columns="tableColumns"
      row-key="approveNo"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      :loading="loading"
      :border="false"
      table-class="identity-table"
      @pagination="changePage"
      @selection-change="handleBatchSelectionChange"
    >
      <template #toolbar>
        <el-button type="primary" class="export-btn" @click="handleExport">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn"></use>
          </svg>
          导出
        </el-button>
        <BatchAuditButton :count="batchSelectedCount" item-name="申请" @click="openBatchAudit" />
      </template>
      <template #column-approveType="{ row }">
        {{ getApproveTypeText(row.approveType) }}
      </template>
      <template #column-certNo="{ row }">
        <Desensitize :value="row.certNo" type="idCard" scene="list" empty-text="无" />
      </template>
      <template #column-phonenumber="{ row }">
        <Desensitize :value="row.phonenumber" type="phone" scene="list" empty-text="无" />
      </template>
      <template #column-auditStatus="{ row }"><dict-tag :options="wf_business_status_zh" :value="row.authStatus" /></template>
      <template #column-identityStatus="{ row }"><dict-tag :options="current_approval_node_type" :value="row.currentNodeName" /></template>
      <template #column-subjectCategory="{ row }">
        {{ getSubjectCategoryText(row.subjectCategory) }}
      </template>
      <template #column-industryType="{ row }">
        {{ getIndustryTypeName(row.industryType) }}
      </template>
      <template #actions="{ row }">
        <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
        <el-button v-if="row.canAudit" type="primary" link @click="handleApprove(row)">审核</el-button>
      </template>
    </PageDataTable>

    <BatchAuditDialog
      v-model="batchDialogVisible"
      :rows="batchSelectedRows"
      :columns="batchAuditColumns"
      :loading="batchSubmitting"
      row-key="approveNo"
      @confirm="handleBatchConfirm"
    />
  </div>
</template>

<script lang="ts" setup name="IdentityVerification">
import { ref, reactive, onMounted, watch, getCurrentInstance, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter, useRoute } from 'vue-router';
import { PageQueryForm, Desensitize } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageQueryFieldConfig } from '@trustspace/components';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { BatchAuditButton, BatchAuditDialog, useBatchAudit } from '@trustspace/components';
import type { BatchAuditColumn } from '@trustspace/components';
import { fetchIdentityAuditList, exportIdentityAuditList, batchAuditIdentity } from '@/api/dataTrade/identityAudit';
import type { IdentityAuditQueryParams, AuthAuditVo } from '@/api/dataTrade/identityAudit/types';
import { SubjectCategory, ApproveType } from '@/api/dataTrade/identityAudit/types';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryCodeCascaderOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, transformIndustryCategoryCodeCascaderOptions } from '@/components/IndustryCategorySidebar/utils';
import type { ComponentInternalInstance } from 'vue';
import { toRefs } from 'vue';

interface QueryParam extends IdentityAuditQueryParams {
  approveNo: string;
  keyword: string;
  authStatus: string;
  subjectCategory: string;
  industryType: string;
  approveType: string;
  registerTime: string[];
  pageNum: number;
  pageSize: number;
}

// 获取字典数据
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status, current_approval_node_type, wf_business_status_zh } = toRefs<any>(
  proxy?.useDict('wf_business_status', 'current_approval_node_type', 'wf_business_status_zh')
);

const subjectTypeOptions = [
  { label: '个人', value: SubjectCategory.PERSON }, // '0'
  { label: '企业', value: SubjectCategory.COMPANY } // '1'
];
const applyTypeOptions = [
  { label: '注册', value: ApproveType.REGISTER },
  { label: '更新', value: ApproveType.UPDATE },
  { label: '注销', value: ApproveType.CANCEL }
];

// 行业分类级联选择器选项
const industryTypeCascaderOptions = ref<IndustryCategoryCodeCascaderOption[]>([]);
const industryTypeLoading = ref(false);

// 级联选择器配置（与企业认证页面保持一致）
const industryCascaderProps = {
  value: 'value',
  label: 'label',
  children: 'children',
  emitPath: false // 只返回最后一级的值
} as const;

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  {
    prop: 'approveNo',
    label: '审核单号',
    type: 'input',
    placeholder: '请输入审核单号'
  },
  {
    prop: 'keyword',
    label: '法人或其他组织名称/证件号',
    type: 'input',
    placeholder: '请输入法人或其他组织名称或证件号'
  },
  {
    prop: 'authStatus',
    label: '审核状态',
    type: 'select',
    options: wf_business_status?.value || [],
    placeholder: '请选择审核状态'
  },
  {
    prop: 'subjectCategory',
    label: '所属主体类型',
    type: 'select',
    options: subjectTypeOptions,
    placeholder: '请选择所属主体类型'
  },
  {
    prop: 'industryType',
    label: '所属行业领域',
    slot: 'field-industryType' // 使用自定义插槽
  },
  {
    prop: 'approveType',
    label: '申请类型',
    type: 'select',
    options: applyTypeOptions,
    placeholder: '请选择申请类型'
  },
  {
    prop: 'registerTime',
    label: '注册时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 批量审核：仅审核中（canAudit）的数据可被选中，提交成功后刷新列表 */
const {
  selectedRows: batchSelectedRows,
  selectedCount: batchSelectedCount,
  dialogVisible: batchDialogVisible,
  submitting: batchSubmitting,
  tableRef: batchTableRef,
  selectable: batchSelectable,
  handleSelectionChange: handleBatchSelectionChange,
  clearSelection,
  openBatchAudit,
  handleBatchConfirm
} = useBatchAudit({
  /** 批量提交：身份审核批量办理（明细需携带 applyId + subjectCategory） */
  submitFn: ({ rows, result, opinion }) =>
    batchAuditIdentity({
      items: rows
        .filter((row) => row.applyId != null && row.applyId !== '')
        .map((row) => ({ applyId: row.applyId, subjectCategory: row.subjectCategory })),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => loadTableData()
});

/** 批量审核弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'approveNo', label: '审核单号', minWidth: 160 },
  { prop: 'displayName', label: '法人或其他组织名称', minWidth: 160 },
  { prop: 'subjectCategory', label: '所属主体类型', minWidth: 110, formatter: (row) => getSubjectCategoryText(row.subjectCategory) },
  { prop: 'approveType', label: '申请类型', minWidth: 90, formatter: (row) => getApproveTypeText(row.approveType) }
];

const tableColumns: PageTableColumn[] = [
  { type: 'selection', label: '选择', width: 50, align: 'center', fixed: 'left', selectable: batchSelectable },
  { type: 'index', label: '序号', width: 55, fixed: 'left' },
  { prop: 'approveNo', label: '审核单号', minWidth: 180, showOverflowTooltip: true, formatter: (value) => (value ? String(value) : '无') },
  {
    prop: 'displayName',
    label: '法人或其他组织名称',
    minWidth: 160,
    showOverflowTooltip: true,
    formatter: (value) => (value ? String(value) : '无')
  },
  { prop: 'certNo', label: '证件号', minWidth: 140, showOverflowTooltip: true, slot: 'column-certNo' },
  { prop: 'submitTime', label: '注册时间', minWidth: 140, showOverflowTooltip: true, formatter: (value) => (value ? String(value) : '无') },
  { prop: 'approveType', label: '申请类型', minWidth: 80, showOverflowTooltip: true, slot: 'column-approveType' },
  { prop: 'authStatus', label: '审核状态', minWidth: 90, showOverflowTooltip: true, slot: 'column-auditStatus' },
  { prop: 'currentNodeName', label: '身份状态', minWidth: 180, showOverflowTooltip: true, slot: 'column-identityStatus' },
  { prop: 'subjectCategory', label: '所属主体类型', minWidth: 110, showOverflowTooltip: true, slot: 'column-subjectCategory' },
  { prop: 'industryType', label: '所属行业领域', minWidth: 110, showOverflowTooltip: true, slot: 'column-industryType' },
  { prop: 'phonenumber', label: '手机号', minWidth: 110, showOverflowTooltip: true, slot: 'column-phonenumber' },
  { prop: 'email', label: '电子邮箱', minWidth: 150, showOverflowTooltip: true, formatter: (value) => (value ? String(value) : '无') },
  { label: '操作', width: 120, fixed: 'right', slot: 'actions' }
];

const initQuery = (): QueryParam => ({
  approveNo: '',
  keyword: '',
  authStatus: '',
  subjectCategory: '',
  industryType: '',
  approveType: '',
  registerTime: [],
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
const tableList = ref<AuthAuditVo[]>([]);
const total = ref(0);
const loading = ref(false);
const router = useRouter();
const route = useRoute();

const loadTableData = async () => {
  loading.value = true;
  try {
    // 构建API查询参数，进行字段映射
    const params: any = {
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    };

    // 审核单号
    if (queryParams.approveNo) {
      params.approveNo = queryParams.approveNo.trim();
    }

    // 关键词（法人或其他组织名称/证件号）
    if (queryParams.keyword) {
      params.keyword = queryParams.keyword.trim();
    }

    // 审核状态（本平台）
    if (queryParams.authStatus) {
      params.authStatus = queryParams.authStatus;
    }

    // 所属主体类型
    if (queryParams.subjectCategory) {
      params.subjectCategory = queryParams.subjectCategory;
    }

    // 所属行业领域
    if (queryParams.industryType) {
      params.industryType = queryParams.industryType;
    }

    // 申请类型
    if (queryParams.approveType) {
      params.approveType = queryParams.approveType;
    }

    // 注册时间范围映射
    if (queryParams.registerTime && queryParams.registerTime.length === 2) {
      params.beginSubmitTime = `${queryParams.registerTime[0]} 00:00:00`;
      params.endSubmitTime = `${queryParams.registerTime[1]} 23:59:59`;
    }

    const res = await fetchIdentityAuditList(params);
    tableList.value = res.rows;
    total.value = res.total;
  } catch (err) {
    console.error('数据请求失败：', err);
    ElMessage.error('查询失败');
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  // 清除输入框中的空格
  if (queryParams.approveNo) queryParams.approveNo = queryParams.approveNo.trim();
  if (queryParams.keyword) queryParams.keyword = queryParams.keyword.trim();
  queryParams.pageNum = 1;
  loadTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

const changePage = () => {
  clearSelection();
  loadTableData();
};

const handleExport = async () => {
  try {
    loading.value = true;

    // 构建导出参数，使用与查询相同的字段映射
    const params: any = {
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    };

    if (queryParams.approveNo) {
      params.approveNo = queryParams.approveNo.trim();
    }
    if (queryParams.keyword) {
      params.keyword = queryParams.keyword.trim();
    }
    if (queryParams.authStatus) {
      params.authStatus = queryParams.authStatus;
    }
    if (queryParams.subjectCategory) {
      params.subjectCategory = queryParams.subjectCategory;
    }
    if (queryParams.industryType) {
      params.industryType = queryParams.industryType;
    }
    if (queryParams.approveType) {
      params.approveType = queryParams.approveType;
    }
    if (queryParams.registerTime && queryParams.registerTime.length === 2) {
      params.beginSubmitTime = `${queryParams.registerTime[0]} 00:00:00`;
      params.endSubmitTime = `${queryParams.registerTime[1]} 23:59:59`;
    }

    const blob = await exportIdentityAuditList(params);

    // 创建下载链接
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `身份审核列表_${new Date().getTime()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    ElMessage.success('导出成功');
  } catch (err) {
    console.error('导出失败：', err);
    ElMessage.error('导出失败');
  } finally {
    loading.value = false;
  }
};

const buildDetailRoute = (row: AuthAuditVo, mode: 'view' | 'approve') => {
  // 根据后端返回的 subjectCategory 值判断类型
  // 后端可能返回: '0'、'1'、'person'、'company' 等不同格式
  let type: 'personal' | 'enterprise' = 'personal';

  // 兼容多种格式
  if (row.subjectCategory === '1' || row.subjectCategory === 'company' || row.subjectCategory === '企业') {
    type = 'enterprise';
  } else if (row.subjectCategory === '0' || row.subjectCategory === 'person' || row.subjectCategory === '个人') {
    type = 'personal';
  }

  return {
    path: '/dataTrade/identityVerificationDetails',
    query: {
      id: String(row.applyId), // ⚠️ 强制转为字符串,避免精度丢失
      type,
      mode,
      authStatus: row.authStatus
    }
  };
};

const handleDetail = (row: AuthAuditVo) => {
  router.push(buildDetailRoute(row, 'view'));
};

const handleApprove = (row: AuthAuditVo) => {
  router.push(buildDetailRoute(row, 'approve'));
};

/**
 * 获取申请类型显示文本
 */
const getApproveTypeText = (type: string) => {
  switch (type) {
    case ApproveType.REGISTER:
      return '注册';
    case ApproveType.UPDATE:
      return '更新';
    case ApproveType.CANCEL:
      return '注销';
    default:
      return type;
  }
};

/**
 * 获取主体类别显示文本
 */
const getSubjectCategoryText = (category: string | undefined | null) => {
  // 处理空值（注意：0是合法值，不能用!category判断）
  if (category === undefined || category === null || category === '') {
    return '无';
  }

  // 兼容后端可能返回的多种格式
  const categoryStr = String(category).trim();
  switch (categoryStr) {
    case '0':
    case 'person':
    case '个人':
      return '个人';
    case '1':
    case 'company':
    case '企业':
      return '企业';
    default:
      return categoryStr || '无';
  }
};

/**
 * 根据行业分类code查找名称
 * @param code 行业分类code
 * @returns 行业分类名称，找不到返回code本身或'无'
 */
const getIndustryTypeName = (code: string | null | undefined): string => {
  if (!code) {
    return '无';
  }

  // 递归查找行业分类名称
  const findLabel = (options: IndustryCategoryCodeCascaderOption[], targetCode: string): string | null => {
    for (const option of options) {
      if (option.value === targetCode) {
        return option.label;
      }
      if (option.children && option.children.length > 0) {
        const found = findLabel(option.children, targetCode);
        if (found) {
          return found;
        }
      }
    }
    return null;
  };

  const label = findLabel(industryTypeCascaderOptions.value, code);
  return label || code; // 找不到时返回code本身
};

onMounted(() => {
  fetchIndustryTypeOptions();
  loadTableData();
});

/**
 * 加载行业分类选项
 */
const fetchIndustryTypeOptions = async () => {
  industryTypeLoading.value = true;
  try {
    const res = await listIndustryCategory();
    const rows = extractIndustryCategoryRows(res);
    // 使用 transformIndustryCategoryCodeCascaderOptions，value为code而不是id
    industryTypeCascaderOptions.value = transformIndustryCategoryCodeCascaderOptions(rows);
  } catch (err) {
    console.error('加载行业分类失败：', err);
  } finally {
    industryTypeLoading.value = false;
  }
};

// 监听路由query变化,审批后返回时刷新数据
watch(
  () => route.query.refresh,
  (newVal) => {
    if (newVal) {
      loadTableData();
    }
  }
);
</script>

<style lang="scss" scoped>
/* page-query-card-fix: 消除查询卡竖向滚动条（不改公共样式） */
:deep(.query-card.el-card),
.query-card.el-card {
  padding: 0 !important;
  height: auto !important;
  overflow: visible !important;
}

:deep(.query-card > .el-card__body) {
  overflow: visible !important;
}

/* 纯 div 查询容器：仅去掉 overflow-x 引发的竖向滚动条，保留全局 16px 内边距 */
div.query-card:not(.el-card) {
  overflow: visible !important;
}

/* el-card 去掉误加的根 padding 后，由 form 承担 16px 内边距 */
:deep(.query-card.el-card .query-form),
.query-card.el-card .query-form {
  padding: 16px;
  box-sizing: border-box;
  overflow: visible !important;
}

:deep(.query-card .el-form-item__label),
.query-card :deep(.el-form-item__label) {
  height: 34px !important;
  line-height: 34px !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

:deep(.query-card .el-form-item__label) {
  color: #1f2d3d;
}

.identity-table {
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
    height: 48px;
  }

  :deep(.el-table__body-wrapper td) {
    white-space: nowrap;
  }
}

/* 状态圆点和文字样式（基于实际返回的中文状态值） */
/* 审核中 - 处理中 */
/* 已完成 - 正常 */
/* 已退回 - 异常 */
/* 已撤销 - 注销 */
/* 已作废 - 注销 */
/* 草稿 - 注销 */
/* 已失效 - 注销 */
/* 已终止 - 注销 */
/* 级联选择器样式 */
.query-item-width {
  width: 220px !important;

  :deep(.el-input__wrapper) {
    background-color: #f7f8fa;
  }
}

:deep(.el-cascader) {
  width: 220px !important;
}

/* 导出按钮样式 */
.export-btn {
  /* 关键弹性布局，一键垂直居中 */
  display: inline-flex;
  align-items: center;
  gap: 8px; /* 图标和文字横向间距，6~10px可调 */
  background: #1677ff;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 10px 28px;
  font-size: 16px;
}

/* 修复SVG图标基线偏移 */
.export-btn svg {
  display: block; /* 消除svg行内空白基线偏移 */
  width: 16px;
  height: 16px;
  margin-right: 4px;
}
</style>
