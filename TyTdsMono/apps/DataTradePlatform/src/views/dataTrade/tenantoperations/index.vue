<!--
  标题：      index.vue
  功能：      租户运营管理
  说明：      租户列表查询、分页展示及详情占位入口
  当前版本：   1.2
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-04
  修改内容：      接入租户运营列表接口，完成查询区、列表区和服务端分页
  修改人：        姚磊
  修改时间：      2026-10-11
  修改内容：      列表去掉用户数
  修改人：        沈鑫
  修改时间：      2026-10-13
  修改内容：      列表「联系电话」改用 @trustspace/components 的 Desensitize 组件脱敏
  修改人：        沈鑫
  修改时间：      2026-11-09
  修改内容：      分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      业务身份状态标签判色改按 biz_status 字典码值（0-停用）反查，移除中文关键词判色
-->
<template>
  <div class="list-page tenant-operations-page">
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
      <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
      <el-card class="table-card fixed-pagination-card" shadow="never">
        <el-table :data="tableList" class="tenant-table" row-key="tenantId" border stripe v-loading="loading" height="100%">
          <el-table-column prop="tenantId" label="租户ID" min-width="180">
            <template #default="{ row }">{{ formatTableValue(row.tenantId) }}</template>
          </el-table-column>
          <el-table-column prop="tenantName" label="租户名称" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ formatTableValue(row.tenantName) }}</template>
          </el-table-column>
          <el-table-column prop="subjectTypeName" label="主体类型" min-width="130" show-overflow-tooltip>
            <template #default="{ row }">{{ formatTableValue(row.subjectTypeName) }}</template>
          </el-table-column>
          <el-table-column prop="contactName" label="联系人" min-width="100" show-overflow-tooltip>
            <template #default="{ row }">{{ formatTableValue(row.contactName) }}</template>
          </el-table-column>
          <el-table-column prop="contactPhone" label="联系电话" min-width="130">
            <template #default="{ row }">
              <Desensitize :value="row.contactPhone" type="phone" scene="list" empty-text="无" />
            </template>
          </el-table-column>
          <el-table-column prop="businessIdentityStatus" label="业务身份状态" min-width="250">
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
          <el-table-column prop="submitTime" label="入驻时间" min-width="170">
            <template #default="{ row }">{{ formatTableValue(row.submitTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right" align="center">
            <template #default="{ row }">
              <el-button v-hasPermi="['tenant:operation:info']" type="primary" link @click="handleDetail(row)">详情</el-button>
              <el-button v-hasPermi="['tenant:operation:info']" type="primary" link @click="openEditDialog(row)">编辑</el-button>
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
    <EditTenantDialog
      v-model="editDialogVisible"
      :tenant-id="editingTenantId"
      :business-identity-status="editingBusinessIdentityStatus"
      @saved="getList"
    />
  </div>
</template>

<script lang="ts" setup name="Statisticalmanagement">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { useRouter } from 'vue-router';
import type { ComponentInternalInstance } from 'vue';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { Desensitize, PageQueryForm } from '@trustspace/components';
import { getTenantOperationList, type TenantOperationListQuery, type TenantOperationListVo } from '@/api/dataTrade/tenantOperations';
import EditTenantDialog from './components/EditTenantDialog.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 业务身份状态字典 biz_status（0-停用，1-启用），用于标签判色 */
const { biz_status } = toRefs<any>(proxy?.useDict('biz_status'));

interface TenantOperationQuery extends TenantOperationListQuery {
  orgName: string;
  subjectType: string;
  authStatus: string;
  submitTime: string[] | null;
  beginSubmitTime: string;
  endSubmitTime: string;
  pageNum: number;
  pageSize: number;
}

/** 主体类型下拉选项 */
const subjectTypeOptions = [
  { label: '全部', value: '' },
  { label: '个人', value: '0' },
  { label: '法人或其他组织', value: '1' }
];

// 查询区字段与参考页保持统一风格，由 PageQueryForm 负责布局和按钮。
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'orgName', label: '租户名称', type: 'input', placeholder: '请输入租户名称' },
  { prop: 'subjectType', label: '主体类型', type: 'select', options: subjectTypeOptions, placeholder: '请选择主体类型' },
  {
    prop: 'submitTime',
    label: '入驻时间',
    type: 'daterange',
    format: 'YYYY-MM-DD HH:mm:ss',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const loading = ref(false);
const router = useRouter();
const tableList = ref<TenantOperationListVo[]>([]);
const total = ref(0);
const editDialogVisible = ref(false);
const editingTenantId = ref<number | string | null>(null);
const editingBusinessIdentityStatus = ref('');
const queryParams = reactive<TenantOperationQuery>({
  orgName: '',
  subjectType: '',
  authStatus: '',
  submitTime: null,
  beginSubmitTime: '',
  endSubmitTime: '',
  pageNum: 1,
  pageSize: 10
});

/** 表格字段统一处理接口空值，避免页面出现空白单元格。 */
const formatTableValue = (value: unknown) => {
  return value === undefined || value === null || value === '' ? '无' : value;
};

/** 业务身份状态按逗号拆分为多个标签，并统一展示文案。 */
const getBusinessIdentityStatusList = (row: TenantOperationListVo) => {
  const status = row.businessIdentityStatus || '';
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

const getList = async () => {
  loading.value = true;
  try {
    const [beginSubmitTime = '', endSubmitTime = ''] = queryParams.submitTime ?? [];
    const response = await getTenantOperationList({
      orgName: queryParams.orgName,
      subjectType: queryParams.subjectType,
      authStatus: queryParams.authStatus,
      beginSubmitTime,
      endSubmitTime,
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    });
    tableList.value = response.rows;
    total.value = response.total;
  } finally {
    loading.value = false;
  }
};

// 查询后回到第一页，保证结果和分页位置一致。
const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};

/** 重置查询条件并回到第一页 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, {
    orgName: '',
    subjectType: '',
    authStatus: '',
    submitTime: null,
    beginSubmitTime: '',
    endSubmitTime: '',
    pageNum: 1,
    pageSize: 10
  });
  getList();
};

/** 切换分页时复用同一套查询参数 */
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  getList();
};

/** 进入详情页时仅传后端真实租户 ID */
const handleDetail = (row: TenantOperationListVo) => {
  router.push({ path: '/tenantOperationsDetail', query: { tenantId: String(row.tenantId) } });
};

/** 打开租户编辑弹框 */
const openEditDialog = (row: TenantOperationListVo) => {
  if (row.tenantId === undefined || row.tenantId === null) return;
  editingTenantId.value = row.tenantId;
  editingBusinessIdentityStatus.value = row.businessIdentityStatus || row.bizStatusName || '';
  editDialogVisible.value = true;
};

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

.tenant-operations-page {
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

:deep(.tenant-table .el-table__header th) {
  height: 48px;
  color: #333;
  font-weight: 500;
  background: #fafafa;
}

:deep(.tenant-table .el-table__row td) {
  height: 56px;
}

:deep(.tenant-table .el-table__body-wrapper),
:deep(.tenant-table .el-scrollbar__wrap) {
  overflow: auto;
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
</style>
