<!--
  标题：      index.vue
  功能：      数商运营管理
  说明：      数商列表查询、服务端分页展示及操作占位
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-04
  修改记录：
  修改人：        anran
  修改时间：      2026-08-05
  修改内容：      接入数商运营列表接口，严格按文档字段展示
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      导出改为 blobValidate 校验 + file-saver 保存，补充空数据提示与失败信息解析，导出按钮补下载图标并移至表格卡片上方左对齐
  修改人：        沈鑫
  修改时间：      2026-10-13
  修改内容：      列表「联系电话」改用 @trustspace/components 的 Desensitize 组件脱敏
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      业务身份状态标签判色改按 biz_status 字典码值（0-停用）反查，移除中文关键词判色
-->
<template>
  <div class="list-page driven-operations-page">
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <div class="table-section">
      <el-card class="table-card" shadow="never">
        <div class="table-toolbar">
          <el-button v-hasPermi="['merchant:operation:info']" type="primary" class="export-btn" :loading="exporting" @click="handleExport">
            <svg v-if="!exporting" class="svg-icon" aria-hidden="true">
              <use xlink:href="#icon-downloadBtn"></use>
            </svg>
            导出
          </el-button>
        </div>
        <el-table :data="tableList" class="driven-table" row-key="id" border stripe v-loading="loading">
          <el-table-column prop="id" label="数商ID" min-width="180" :formatter="emptyCellFormatter" />
          <el-table-column prop="name" label="主体名称" min-width="180" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column prop="socialCreditCode" label="统一社会信用代码" min-width="180" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column label="主体类型" width="130">
            <template #default="{ row }">
              {{ subjectTypeLabelMap[row.subjectType] || '无' }}
            </template>
          </el-table-column>
          <el-table-column label="标签" min-width="150" show-overflow-tooltip>
            <template #default="{ row }">
              {{ getTagLabel(row.tag) }}
            </template>
          </el-table-column>
          <el-table-column prop="contactName" label="联系人" width="80" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column prop="contactPhone" label="联系电话" width="120">
            <template #default="{ row }">
              <Desensitize :value="row.contactPhone" type="phone" scene="list" empty-text="无" />
            </template>
          </el-table-column>
          <el-table-column label="审核状态" width="80">
            <template #default="{ row }">
              <dict-tag :options="wf_business_status" :value="row.status" />
            </template>
          </el-table-column>
          <el-table-column prop="businessIdentityStatus" label="业务身份状态" min-width="300">
            <template #default="{ row }">
              <template v-if="getBusinessIdentityStatusList(row).length > 2">
                <el-tooltip :content="getBusinessIdentityStatusList(row).join('、')" placement="top">
                  <div class="biz-status-list">
                    <span
                      v-for="status in getBusinessIdentityStatusList(row).slice(0, 2)"
                      :key="status"
                      class="biz-status-tag"
                      :class="{ 'biz-status-tag--disabled': isDisabledBusinessIdentityStatus(status) }"
                    >
                      {{ status }}
                    </span>
                    <span class="biz-status-tag biz-status-tag--more">+{{ getBusinessIdentityStatusList(row).length - 2 }}</span>
                  </div>
                </el-tooltip>
              </template>
              <div v-else-if="getBusinessIdentityStatusList(row).length" class="biz-status-list">
                <span
                  v-for="status in getBusinessIdentityStatusList(row)"
                  :key="status"
                  class="biz-status-tag"
                  :class="{ 'biz-status-tag--disabled': isDisabledBusinessIdentityStatus(status) }"
                >
                  {{ status }}
                </span>
              </div>
              <span v-else>无</span>
            </template>
          </el-table-column>
          <el-table-column prop="isRecommendName" label="是否推荐" width="80" :formatter="emptyCellFormatter" />
          <el-table-column prop="submitTime" label="入驻时间" min-width="180" :formatter="emptyCellFormatter" />
          <el-table-column label="操作" width="160" fixed="right">
            <template #default="{ row }">
              <el-button v-hasPermi="['merchant:operation:info']" type="primary" link @click="handleDetail(row)">详情</el-button>
              <el-button v-hasPermi="['merchant:operation:info']" type="primary" link @click="openEditDialog(row)">编辑</el-button>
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
    <EditDrivenOperationDialog v-model="editDialogVisible" :merchant-id="editingMerchantId" :tag-options="merchant_tag || []" @saved="getList" />
  </div>
</template>

<script lang="ts" setup name="DrivenOperations">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { saveAs } from 'file-saver';
import { useRouter } from 'vue-router';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { Desensitize, PageQueryForm } from '@trustspace/components';
import {
  exportDrivenOperationList,
  getDrivenOperationList,
  type DrivenOperationListQuery,
  type MerchantBizVO
} from '@/api/dataTrade/drivenOperations';
import { errorCode } from '@/utils/errorCode';
import { blobValidate } from '@/utils/ruoyi';
import EditDrivenOperationDialog from './components/EditDrivenOperationDialog.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status, merchant_tag, biz_status } = toRefs<any>(proxy?.useDict('wf_business_status', 'merchant_tag', 'biz_status'));

/**
 * 页面查询参数
 * 说明：在接口分页参数基础上补充日期范围组件绑定字段
 */
interface DrivenOperationQuery extends DrivenOperationListQuery {
  /** 主体名称 */
  orgName: string;
  /** 统一社会信用代码 */
  socialCreditCode: string;
  /** 主体类型 */
  subjectType: string;
  /** 审核状态 */
  authStatus: string;
  /** 是否推荐 */
  isRecommend: string;
  /** 入驻时间范围 */
  submitTime: string[] | null;
  /** 入驻开始时间 */
  startDate: string;
  /** 入驻结束时间 */
  endDate: string;
  /** 当前页 */
  pageNum: number;
  /** 每页条数 */
  pageSize: number;
}

/** 主体类型下拉选项 */
const subjectTypeOptions = [
  { label: '全部', value: '' },
  { label: '个人', value: '0' },
  { label: '法人或其他组织', value: '1' }
];

/** 主体类型文案与租户运营保持一致。 */
const subjectTypeLabelMap: Record<string, string> = {
  '0': '个人',
  '1': '法人或其他组织'
};

/** 单元格空值占位：无值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

/** 数商标签由 merchant_tag 字典转义。 */
const getTagLabel = (value?: string) => {
  if (!value) return '无';
  return value
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => merchant_tag.value?.find((option: any) => String(option.value) === item)?.label || item)
    .join('、');
};

/** 业务身份状态按逗号拆分为多个标签。 */
const getBusinessIdentityStatusList = (row: MerchantBizVO) => {
  const status = row.businessIdentityStatus || row.bizStatusName || '';
  return String(status)
    .split(/[,，]/)
    .map((item) => item.trim().replace(/停用/g, '禁用'))
    .filter(Boolean);
};

/** 业务身份禁用态使用灰色标签：优先按 biz_status 字典反查码值（0-停用），字典未命中时中文兜底。 */
const isDisabledBusinessIdentityStatus = (status: string) => {
  const raw = status.replace(/禁用/g, '停用');
  const hit = (biz_status.value || []).find((item: any) => String(item.label) === raw);
  return hit ? String(hit.value) === '0' : /禁用|停用/.test(status);
};

/** 审核状态下拉选项 */
const auditStatusOptions = [
  { label: '全部', value: '' },
  { label: '审核中', value: 'waiting' },
  { label: '审核通过', value: 'finish' }
];

/** 是否推荐下拉选项 */
const isRecommendOptions = [
  { label: '全部', value: '' },
  { label: '是', value: '1' },
  { label: '否', value: '0' }
];

/** 查询表单字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'orgName', label: '主体名称', type: 'input', placeholder: '请输入主体名称' },
  { prop: 'socialCreditCode', label: '统一社会信用代码', type: 'input', placeholder: '请输入统一社会信用代码' },
  { prop: 'subjectType', label: '主体类型', type: 'select', options: subjectTypeOptions, placeholder: '请选择主体类型' },
  { prop: 'authStatus', label: '审核状态', type: 'select', options: auditStatusOptions, placeholder: '请选择审核状态' },
  { prop: 'isRecommend', label: '是否推荐', type: 'select', options: isRecommendOptions, placeholder: '请选择是否推荐' },
  {
    prop: 'submitTime',
    label: '入驻时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 查询表单实例 */
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
/** 列表加载状态 */
const loading = ref(false);
const router = useRouter();
/** 导出加载状态 */
const exporting = ref(false);
/** 表格数据 */
const tableList = ref<MerchantBizVO[]>([]);
/** 列表总数 */
const total = ref(0);
const editingMerchantId = ref<number | string | null>(null);
const editDialogVisible = ref(false);
/** 查询参数 */
const queryParams = reactive<DrivenOperationQuery>({
  orgName: '',
  socialCreditCode: '',
  subjectType: '',
  authStatus: '',
  isRecommend: '',
  submitTime: null,
  startDate: '',
  endDate: '',
  pageNum: 1,
  pageSize: 10
});

/**
 * 组装列表与导出共用的筛选条件（不含分页）
 * 说明：将日期范围拆分为开始时间和结束时间后传给后端，避免列表与导出字段漂移
 */
const buildBaseQuery = (): Omit<DrivenOperationListQuery, 'pageNum' | 'pageSize'> => {
  const [startDate = '', endDate = ''] = queryParams.submitTime ?? [];
  return {
    orgName: queryParams.orgName,
    socialCreditCode: queryParams.socialCreditCode,
    subjectType: queryParams.subjectType,
    authStatus: queryParams.authStatus,
    isRecommend: queryParams.isRecommend,
    startDate,
    endDate
  };
};

/**
 * 获取数商运营列表
 * 说明：筛选条件复用 buildBaseQuery，分页按当前页码传入
 */
const getList = async () => {
  loading.value = true;
  try {
    const response = await getDrivenOperationList({
      ...buildBaseQuery(),
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    });
    tableList.value = response.rows || [];
    total.value = response.total || 0;
  } finally {
    loading.value = false;
  }
};

/** 执行查询并回到第一页 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};

/** 重置查询条件并重新拉取列表 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, {
    orgName: '',
    socialCreditCode: '',
    subjectType: '',
    authStatus: '',
    isRecommend: '',
    submitTime: null,
    startDate: '',
    endDate: '',
    pageNum: 1,
    pageSize: 10
  });
  getList();
};

/** 切换分页后按当前条件重新查询 */
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  getList();
};

/** 导出当前查询条件下的数商列表 */
const handleExport = async () => {
  if (exporting.value) return;
  if (!total.value) {
    ElMessage.warning('暂无数据可导出');
    return;
  }

  exporting.value = true;
  try {
    const blob = await exportDrivenOperationList(buildBaseQuery());
    if (blobValidate(blob)) {
      saveAs(blob, `数商列表_${Date.now()}.xlsx`);
      ElMessage.success('导出成功');
      return;
    }

    // 某些失败场景接口仍返回 blob，需要自行转成 JSON 再提取错误信息。
    const responseText = await blob.text();
    const response = JSON.parse(responseText);
    const message = errorCode[response.code] || response.msg || errorCode.default;
    ElMessage.error(message);
  } catch (error) {
    console.error('数商列表导出失败：', error);
  } finally {
    exporting.value = false;
  }
};

/** 进入数商详情页 */
const handleDetail = (row: MerchantBizVO) => {
  if (row.id === undefined || row.id === null) return;
  router.push({ path: '/drivenOperationsDetail', query: { merchantId: String(row.id) } });
};

/** 打开数商运营编辑弹窗 */
const openEditDialog = (row: MerchantBizVO) => {
  if (row.id === undefined || row.id === null) return;
  editingMerchantId.value = row.id;
  editDialogVisible.value = true;
};

/** 页面初始化时加载列表 */
onMounted(getList);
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

.driven-operations-page {
  position: relative;
}

.table-section {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.table-card {
  border: 0;
  border-radius: 2px;
}

.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 16px;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}

.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #1677ff;
  color: #fff;
  border: none;
  border-radius: 8px;
}

/* 修复 svg 图标基线偏移 */
.export-btn svg {
  display: block;
  width: 16px;
  height: 16px;
  margin-right: 4px;
}

/* 业务身份状态标签 */
.biz-status-list {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  overflow: hidden;
}

.biz-status-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 4px;
  background: #ebf3ff;
  color: #177fff;
  font-size: 14px;
  line-height: 20px;
  white-space: nowrap;
}

.biz-status-tag--disabled {
  background: #ebebeb;
  color: #999999;
}

.biz-status-tag--more {
  background: #f3f3f3;
  color: #606266;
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

:deep(.query-card .query-form .el-date-editor.query-date-picker) {
  width: 220px !important;
  max-width: 220px;
  flex-shrink: 0;
  --el-date-editor-width: 220px;
  --el-date-editor-daterange-width: 220px;
}

:deep(.driven-table .el-table__header th) {
  height: 48px;
  color: #333;
  font-weight: 500;
  background: #fafafa;
}

:deep(.driven-table .el-table__row td) {
  height: 56px;
}

:deep(.driven-table .el-table__body-wrapper),
:deep(.driven-table .el-scrollbar__wrap) {
  overflow: auto;
}

.driven-status {
  font-size: 14px;
  white-space: nowrap;
}
</style>
