<!--
  标题：         数商合同模版列表
  功能：         查询并展示数商侧合同模版，支持详情、编辑、删除
  说明：         对接 /data-trade/contractTemplateByDataProvided 系列接口；前端字段与接口 VO 对齐
  当前版本：     1.4
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：
  修改人：       郭旭东
    -  2026-07-15：对接 GET /data-trade/contractTemplateByDataProvided/list
    -  2026-07-15：对接 PUT changeStatus / DELETE 上架下架与删除
    -  2026-07-15：对接弹窗 POST/PUT 新增与修改合同模版
    -  2026-07-20：移除接口字段映射，查询/表格字段对齐接口；补充关键功能注释
    -  2026-07-22：操作改为详情/编辑/删除；去掉上下架与状态列；管理员来源仅可查看
  修改人：       郭旭东
    -  2026-08-14：查询区改用 PageQueryForm
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-16：列表普通列空值补「无」
    -  2026-09-17：「新增模版」按钮移入表格卡片内
  修改人：       沈鑫
    -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
-->
<template>
  <!-- 列表页根容器：筛选区 + 表格区 -->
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

    <!-- 表格区：工具栏 + 直接绑定接口 VO，不做字段二次映射 -->
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <div class="table-card fixed-pagination-card">
      <div class="table-toolbar">
        <el-button type="primary" class="add-btn" @click="handleAdd">
          <svg-icon icon-class="add" />
          新增模版
        </el-button>
      </div>
      <el-table v-loading="loading" :data="tableList" class="data-table" row-key="id" height="100%">
        <el-table-column prop="templateNo" label="合同模版编号" min-width="170" fixed="left" show-overflow-tooltip>
          <template #default="{ row }">{{ row.templateNo || '无' }}</template>
        </el-table-column>
        <el-table-column prop="templateName" label="合同名称" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ row.templateName || '无' }}</template>
        </el-table-column>
        <!-- 类型：接口返回字典 value，展示时转成 label -->
        <el-table-column label="类型" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">
            {{ getTypeLabel(row.templateType) }}
          </template>
        </el-table-column>
        <el-table-column prop="fileName" label="文件" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ row.fileName || '无' }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.createTime || '无' }}</template>
        </el-table-column>
        <el-table-column prop="createByName" label="创建人" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ row.createByName || '无' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
            <!-- sourceType=0 为管理员下发模版，数商侧仅可查看 -->
            <template v-if="canOperate(row)">
              <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
              <el-button type="primary" link @click="handleDelete(row)">删除</el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页：与 queryParams.pageNum / pageSize 双向绑定 -->
      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="changePage"
      />
    </div>

    <!-- 新增/编辑弹窗：成功后刷新列表 -->
    <AddContractTemplate ref="contractTemplateRef" @success="handleFormSuccess" />
  </div>
</template>

<script setup lang="ts" name="ContractTemplate">
import { getCurrentInstance, onMounted, onUnmounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { delMerchantContractTemplate, listMerchantContractTemplate } from '@/api/dataManagement/contractManage/contractTemplate';
import {
  MERCHANT_CONTRACT_TEMPLATE_SOURCE,
  type MerchantContractTemplateListQuery,
  type MerchantContractTemplateVo
} from '@/api/dataManagement/contractManage/contractTemplate/types';
import AddContractTemplate from './components/addContractTemplate.vue';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 合同模版类型字典：dt_contract_template_type */
const { dt_contract_template_type } = toRefs<any>(proxy?.useDict('dt_contract_template_type'));

/** 列表筛选：字段名与接口查询入参保持一致 */
interface QueryParam extends MerchantContractTemplateListQuery {
  pageNum: number;
  pageSize: number;
}

/** 初始化筛选条件 */
const initQuery = (): QueryParam => ({
  templateNo: '',
  templateName: '',
  createByName: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
/** 表格数据直接使用接口 VO，不做字段映射 */
const tableList = ref<MerchantContractTemplateVo[]>([]);
const total = ref(0);
const loading = ref(false);
const contractTemplateRef = ref<InstanceType<typeof AddContractTemplate>>();

const queryFields: PageQueryFieldConfig[] = [
  { prop: 'templateNo', label: '合同模版编号', type: 'input', placeholder: '请输入合同模版编号' },
  { prop: 'templateName', label: '合同名称', type: 'input', placeholder: '请输入合同名称' },
  { prop: 'createByName', label: '创建人', type: 'input', placeholder: '请输入创建人' }
];

/** 类型文案：字典 value -> label，找不到则回退原值 */
const getTypeLabel = (value?: string | number) => {
  if (value == null || value === '') return '无';
  const options = (dt_contract_template_type.value || []) as Array<{ label: string; value: string | number }>;
  const hit = options.find((item) => String(item.value) === String(value));
  return hit?.label || String(value);
};

/** 取行主键（统一转 string，避免大整数精度问题） */
const getRowId = (row: MerchantContractTemplateVo) => (row.id != null && row.id !== '' ? String(row.id) : '');

/** 是否管理员来源模版（数商侧不可编辑/删除） */
const isAdminSource = (row: MerchantContractTemplateVo) => String(row.sourceType ?? '') === MERCHANT_CONTRACT_TEMPLATE_SOURCE.ADMIN;

/** 数商侧是否可编辑/删除当前行 */
const canOperate = (row: MerchantContractTemplateVo) => !isAdminSource(row);

/** 组装列表查询参数（空字符串转 undefined，避免无效筛选） */
const buildListQuery = (): MerchantContractTemplateListQuery => ({
  templateNo: queryParams.templateNo || undefined,
  templateName: queryParams.templateName || undefined,
  createByName: queryParams.createByName || undefined,
  pageNum: queryParams.pageNum,
  pageSize: queryParams.pageSize
});

/** 加载列表：直接使用 res.rows / res.total */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listMerchantContractTemplate(buildListQuery());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } catch (err) {
    console.error('数商合同模版列表请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 查询：回到第一页再刷新 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 重置筛选并刷新 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

/** 分页变更 */
const changePage = () => {
  loadTableData();
};

/** 打开新增弹窗 */
const handleAdd = () => {
  contractTemplateRef.value?.open('add');
};

/** 弹窗提交成功后刷新列表 */
const handleFormSuccess = () => {
  loadTableData();
};

/** 查看详情 */
const handleDetail = (row: MerchantContractTemplateVo) => {
  const id = getRowId(row);
  if (!id) {
    ElMessage.warning('未找到合同模版 ID');
    return;
  }
  router.push(`/merContractManage/templateDetail/${id}`);
};

/** 打开编辑弹窗（弹窗内会按 id 拉详情回显） */
const handleEdit = (row: MerchantContractTemplateVo) => {
  const id = getRowId(row);
  if (!id) {
    ElMessage.warning('未找到可编辑的合同模版');
    return;
  }
  contractTemplateRef.value?.open('edit', row);
};

/** 删除合同模版 */
const handleDelete = (row: MerchantContractTemplateVo) => {
  const id = getRowId(row);
  if (!id) {
    ElMessage.warning('未找到可删除的合同模版');
    return;
  }

  ElMessageBox.confirm(`确认删除模版「${row.templateName || ''}」吗？`, '提示', {
    type: 'warning'
  })
    .then(async () => {
      try {
        await delMerchantContractTemplate(id);
        ElMessage.success('删除成功');
        await loadTableData();
      } catch (err) {
        console.error('删除合同模版失败：', err);
      }
    })
    .catch(() => undefined);
};

onMounted(() => {
  loadTableData();
});

/** 卸载时清理列表与筛选，避免残留状态 */
onUnmounted(() => {
  tableList.value = [];
  Object.assign(queryParams, initQuery());
});
</script>

<style lang="scss" scoped>
.table-card {
  border: 0;
  border-radius: 4px;
}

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
</style>
