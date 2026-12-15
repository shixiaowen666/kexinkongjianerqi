<!--
  标题：      index.vue
  功能：      用户画像管理
  说明：
  当前版本：   1.2
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-03
  修改内容：
  修改人：        沈鑫
  修改时间：      2026-10-13
  修改内容：      列表「联系电话」改用 @trustspace/components 的 Desensitize 组件脱敏
  修改人：        沈鑫
  修改时间：      2026-11-09
  修改内容：      分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
  修改人：        yaolei
  修改时间：      2026-11-10
  修改内容：      列表状态色按 bizStatusName 判断启用/停用，避免仅依赖状态码导致启用显示成红色
  修改人：        沈鑫
  修改时间：      2026-11-16
  修改内容：      状态列与查询下拉统一改用字典 biz_status（dict-tag 按码值 bizStatus 回显），移除本地状态下拉与中文关键词判色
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
          <el-table-column prop="tenantId" label="租户ID" min-width="180" :formatter="emptyCellFormatter" />
          <el-table-column prop="tenantName" label="租户名称" min-width="180" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column prop="subjectTypeName" label="主体类型" min-width="130" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column prop="contactName" label="联系人" min-width="100" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column prop="contactPhone" label="联系电话" min-width="130">
            <template #default="{ row }">
              <Desensitize :value="row.contactPhone" type="phone" scene="list" empty-text="无" />
            </template>
          </el-table-column>
          <el-table-column prop="userCount" label="用户数" width="90" :formatter="emptyCellFormatter" />
          <el-table-column prop="bizStatusName" label="状态" min-width="100">
            <template #default="{ row }">
              <dict-tag :options="biz_status" :value="row.bizStatus" />
            </template>
          </el-table-column>
          <el-table-column prop="submitTime" label="入驻时间" min-width="170" :formatter="emptyCellFormatter" />
          <el-table-column label="操作" width="90" fixed="right" align="center">
            <template #default="{ row }">
              <el-button v-hasPermi="['tenant:operation:info']" type="primary" link @click="handleDetail(row)">详情</el-button>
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

<script lang="ts" setup name="Statisticalmanagement">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { useRouter } from 'vue-router';
import type { ComponentInternalInstance } from 'vue';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { Desensitize, PageQueryForm } from '@trustspace/components';
import { getUserPersonaList, type TenantOperationListQuery, type TenantOperationListVo } from '@/api/dataTrade/userPersona';

interface TenantOperationQuery extends TenantOperationListQuery {
  orgName: string;
  subjectType: string;
  authStatus: string;
  bizStatus: string;
  submitTime: string[] | null;
  beginSubmitTime: string;
  endSubmitTime: string;
  pageNum: number;
  pageSize: number;
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 租户（业务）状态字典 biz_status：列表回显与查询下拉统一取值 */
const { biz_status } = toRefs<any>(proxy?.useDict('biz_status'));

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
  { prop: 'bizStatus', label: '租户状态', type: 'select', options: biz_status.value, placeholder: '请选择租户状态' },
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

/** 单元格空值占位：无值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

const router = useRouter();
const tableList = ref<TenantOperationListVo[]>([]);
const total = ref(0);
const queryParams = reactive<TenantOperationQuery>({
  orgName: '',
  subjectType: '',
  authStatus: '',
  bizStatus: '',
  submitTime: null,
  beginSubmitTime: '',
  endSubmitTime: '',
  pageNum: 1,
  pageSize: 10
});

/** 拉取租户运营分页列表，并同步表格数据与总数 */
const getList = async () => {
  loading.value = true;
  try {
    const [beginSubmitTime = '', endSubmitTime = ''] = queryParams.submitTime ?? [];
    const response = await getUserPersonaList({
      orgName: queryParams.orgName,
      subjectType: queryParams.subjectType,
      authStatus: queryParams.authStatus,
      bizStatus: queryParams.bizStatus,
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
    bizStatus: '',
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
  router.push({ path: '/userPersonaDetail', query: { tenantId: String(row.tenantId) } });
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
</style>
