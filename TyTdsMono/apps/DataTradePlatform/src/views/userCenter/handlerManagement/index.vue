<!--
  标题：         index.vue
  功能：         经办人管理
  说明：         联调 GET /data-trade/personCompanyAgent/list
  当前版本：     1.3
  创建信息：     Created by 姚磊 on 2026-08-08
  修改记录：          
  -  2026-08-08：接口联调 yaolei
  -  2026-08-14：查询区改用 PageQueryForm guoxudong
  -  2026-09-01：操作栏增加下载凭证 yaolei
  -  2026-09-17：「添加经办人」按钮移入表格卡片内 guoxudong
  -  2026-10-13：列表「手机号」改用 @trustspace/components 的 Desensitize 组件脱敏 shenxin
  修改人：       沈鑫
  -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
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
    />

    <AddHandlerDialog v-model="addDialogVisible" :agent-id="editAgentId" @success="loadTableData" />

    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <div class="table-card fixed-pagination-card">
      <div class="table-toolbar">
        <el-button type="primary" @click="handleAdd">
          <svg-icon icon-class="add" />
          添加经办人
        </el-button>
      </div>
      <el-table v-loading="loading" :data="tableList" class="data-table" row-key="agentId" stripe height="100%">
        <el-table-column type="index" label="序号" width="60" fixed="left" />
        <el-table-column prop="personName" label="经办人名称" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.personName) }}</template>
        </el-table-column>
        <el-table-column prop="identityId" label="经办人标识" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.identityId) }}</template>
        </el-table-column>
        <el-table-column prop="personPhone" label="手机号" width="130" show-overflow-tooltip>
          <template #default="{ row }">
            <Desensitize :value="row.personPhone" type="phone" scene="list" empty-text="无" />
          </template>
        </el-table-column>
        <el-table-column label="菜单权限" min-width="260" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatMenuPerms(row.menuPerms) }}
          </template>
        </el-table-column>
        <el-table-column label="数据权限" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatDataScope(row.dataScope) }}
          </template>
        </el-table-column>
        <el-table-column prop="updateTime" label="更新时间" width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.updateTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="primary" link @click="handleCancel(row)">注销</el-button>
            <el-button type="primary" link :loading="downloadAgentId === row.agentId" @click="handleDownloadCredential(row)"> 下载凭证 </el-button>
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
    </div>
  </div>
</template>

<script setup lang="ts" name="UserHandlerManagement">
import { getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { saveAs } from 'file-saver';
import { delPersonCompanyAgent, downloadPersonCompanyAgentCredential, listPersonCompanyAgent } from '@/api/userCenter/handlerManagement';
import type { PersonCompanyAgentQuery, PersonCompanyAgentVO } from '@/api/userCenter/handlerManagement/types';
import { blobValidate } from '@/utils/ruoyi';
import { getDictLabelByValue } from '@/utils/dict';
import AddHandlerDialog from './components/AddHandlerDialog.vue';
import { Desensitize, PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { dt_agent_menu_perms, dt_agent_menu_dataScope } = toRefs<any>(proxy?.useDict('dt_agent_menu_perms', 'dt_agent_menu_dataScope'));

/** 空值占位文本（列表字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 单元格文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

interface QueryParam {
  personName: string;
  userName: string;
  pageNum: number;
  pageSize: number;
}

const initQuery = (): QueryParam => ({
  personName: '',
  userName: '',
  pageNum: 1,
  pageSize: 10
});

const queryFields: PageQueryFieldConfig[] = [
  { prop: 'personName', label: '经办人名称', type: 'input', placeholder: '请输入用户名称' },
  { prop: 'userName', label: '登录账号', type: 'input', placeholder: '请输入登录账号' }
];

const queryParams = reactive<QueryParam>(initQuery());
const tableList = ref<PersonCompanyAgentVO[]>([]);
const total = ref(0);
const loading = ref(false);
const addDialogVisible = ref(false);
/** 编辑主键；为空表示新增 */
const editAgentId = ref<string | number | null>(null);
/** 当前正在下载凭证的经办人主键 */
const downloadAgentId = ref<string | number | null>(null);

/** 组装列表查询参数（空值不传） */
const buildListQuery = (): PersonCompanyAgentQuery => ({
  personName: queryParams.personName || undefined,
  userName: queryParams.userName || undefined,
  pageNum: queryParams.pageNum,
  pageSize: queryParams.pageSize
});

/** 菜单权限：逗号分隔字典值 → 字典标签，展示用中文逗号分隔 */
const formatMenuPerms = (value?: string) => {
  if (!value) return EMPTY_PLACEHOLDER;
  const labels = String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => getDictLabelByValue(dt_agent_menu_perms.value || [], item, item));
  return labels.length ? labels.join('，') : EMPTY_PLACEHOLDER;
};

/** 数据权限字典回显 */
const formatDataScope = (value?: string) => {
  return getDictLabelByValue(dt_agent_menu_dataScope.value || [], value, value || EMPTY_PLACEHOLDER);
};

/** 查询列表 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res: any = await listPersonCompanyAgent(buildListQuery());
    tableList.value = res?.rows ?? [];
    total.value = res?.total ?? 0;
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

const changePage = () => {
  loadTableData();
};

/** 添加经办人 */
const handleAdd = () => {
  editAgentId.value = null;
  addDialogVisible.value = true;
};

/** 编辑经办人：打开弹窗并按详情回显 */
const handleEdit = (row: PersonCompanyAgentVO) => {
  if (row.agentId == null || row.agentId === '') {
    ElMessage.warning('缺少经办人主键，无法编辑');
    return;
  }
  editAgentId.value = row.agentId;
  addDialogVisible.value = true;
};

/** 下载经办人凭证 ZIP */
const handleDownloadCredential = async (row: PersonCompanyAgentVO) => {
  if (row.agentId == null || row.agentId === '') {
    ElMessage.warning('缺少经办人主键，无法下载凭证');
    return;
  }
  if (downloadAgentId.value != null) return;
  downloadAgentId.value = row.agentId;
  try {
    const res = await downloadPersonCompanyAgentCredential(row.agentId);
    if (!blobValidate(res)) {
      const text = await (res as unknown as Blob).text();
      const rsp = JSON.parse(text);
      ElMessage.error(rsp?.msg || '下载失败');
      return;
    }
    const fileName = `${row.personName || row.identityId || '经办人'}_身份凭证.zip`;
    saveAs(new Blob([res as unknown as Blob], { type: 'application/zip' }), fileName);
  } catch {
    ElMessage.error('下载凭证失败');
  } finally {
    downloadAgentId.value = null;
  }
};

/** 注销经办人 */
const handleCancel = async (row: PersonCompanyAgentVO) => {
  if (row.agentId == null || row.agentId === '') {
    ElMessage.warning('缺少经办人主键，无法注销');
    return;
  }
  try {
    await ElMessageBox.confirm(`确认注销经办人「${row.personName || row.identityId || ''}」吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    await delPersonCompanyAgent(row.agentId);
    ElMessage.success('注销成功');
    loadTableData();
  } catch {
    // 取消或失败不打断
  }
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 16px;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}

.data-table {
  color: #334155;
  font-size: 13px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: #111827;
    font-weight: 600;
    background: #fbfcfe;
  }

  :deep(.el-table__cell) {
    padding-top: 10px;
    padding-bottom: 10px;
  }
}
</style>
