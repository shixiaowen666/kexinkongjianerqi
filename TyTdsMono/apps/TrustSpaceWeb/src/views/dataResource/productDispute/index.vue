<!--
  标题：      index.vue
  功能：      产品异议列表
  说明：
  当前版本：   1.1
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：
  修改人：        anran
    - 2026-07-22：接入数据产品公示列表接口、状态字典与详情跳转
    - 2026-09-09：状态列颜色改为按状态值分组（0/1 绿 #2fc0a8、2 灰 #888888、3/4 蓝 #177fff），不再使用 PRODUCT_PUBLICITY_STATUS_CLASS_MAP
  修改人：        郭旭东
  修改时间：      2026-09-14
  修改内容：      操作列新增结束公示（canEndPublicity 控制显隐）
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      列表无数据处统一展示「无」（空表格占位与空单元格）
  -  2026-10-22：检索框与列表「数据产品名称」改为「产品名称」
  -  2026-11-13：状态列改用字典 data_resource_publicity_status 渲染（dict-tag），移除本地圆点配色样式与文案/判色函数 (修改人：沈鑫)
-->
<template>
  <div class="list-page">
    <!-- 查询条件组件 -->
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      label-width="108px"
      :loading="loading"
      actions-inline
      :actions-col-span="8"
      :actions-row="1"
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <!-- 表格列表卡片 -->
    <div class="table-card">
      <el-table :data="tableList" class="dispute-table" row-key="publicityId" v-loading="loading">
        <el-table-column type="index" label="序号" width="60" fixed="left" />
        <el-table-column prop="productName" label="产品名称" min-width="240" show-overflow-tooltip :formatter="emptyTextFormatter" />
        <el-table-column prop="prodNo" label="数据产品编码" min-width="120" show-overflow-tooltip :formatter="emptyTextFormatter" />
        <el-table-column prop="providerName" label="产品持有方" min-width="150" show-overflow-tooltip :formatter="emptyTextFormatter" />
        <el-table-column prop="objectionCount" label="异议数" min-width="70" :formatter="emptyTextFormatter" />
        <el-table-column prop="unhandledCount" label="待处理" min-width="70" :formatter="emptyTextFormatter" />
        <el-table-column prop="status" label="状态" min-width="90">
          <template #default="{ row }">
            <dict-tag :options="data_resource_publicity_status" :value="row.status" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="openDisputeList(row)"> 查看异议 </el-button>
            <el-button type="primary" link @click="openDetail(row)">详情</el-button>
            <el-button v-if="canShowEndPublicity(row)" type="primary" link @click="handleEndPublicity(row)"> 结束公示 </el-button>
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

    <!-- 异议明细弹窗 -->
    <DisputeDetailDialog ref="disputeDetailRef" />
  </div>
</template>

<script lang="ts" setup name="ResourceDispute">
import { computed, getCurrentInstance, ref, reactive, onUnmounted, toRefs, useTemplateRef } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import { listProductPublicity, endProductPublicity } from '@/api/dataResource/productDispute';
import type { ProductPublicityFormQuery, ProductPublicityListVo } from '@/api/dataResource/productDispute/types';
import DisputeDetailDialog from './components/DisputeDetail.vue';

type TableRow = ProductPublicityListVo;
interface DictOption {
  label: string;
  value: string;
}

const { proxy } = getCurrentInstance() as any;
const { data_resource_publicity_status } = toRefs(
  proxy?.useDict('data_resource_publicity_status') as { data_resource_publicity_status: DictOption[] }
);
const router = useRouter();
const statusOptions = data_resource_publicity_status;
const disputeDetailRef = ref<{ open: (row?: TableRow) => void } | null>(null);

// 查询字段配置（表单渲染、重置都由 PageQueryForm 组件接管）
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称', row: 1, span: 8 },
  { prop: 'productCode', label: '数据产品编码', type: 'input', placeholder: '请输入数据产品编码', row: 1, span: 8 },
  { prop: 'holderName', label: '产品持有方', type: 'input', placeholder: '请输入产品持有方', row: 1, span: 8 },
  {
    prop: 'status',
    label: '状态',
    type: 'select',
    options: statusOptions.value ?? [],
    placeholder: '请选择状态',
    row: 1,
    span: 8
  }
]);
const queryFormRef = useTemplateRef('queryFormRef');

/**
 * 初始化查询参数
 * 页面字段名保持可读性，请求前再转换为接口字段，避免模板直接耦合后端命名。
 */
const initQuery = (): ProductPublicityFormQuery => ({
  productName: '',
  productCode: '',
  holderName: '',
  status: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<ProductPublicityFormQuery>(initQuery());
const tableList = ref<TableRow[]>([]);
const total = ref(0);
const loading = ref(false);

/**
 * 构造列表查询参数
 * 页面筛选项使用业务表达，接口调用时统一转换为后端字段。
 */
const buildQueryParams = () => ({
  productName: queryParams.productName,
  prodNo: queryParams.productCode,
  providerName: queryParams.holderName,
  status: queryParams.status,
  pageNum: queryParams.pageNum,
  pageSize: queryParams.pageSize
});

/**
 * 加载列表数据
 * 该页直接使用公示列表接口，异议数和待处理数由后端聚合返回。
 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listProductPublicity(buildQueryParams());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } catch (err) {
    console.error('数据请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/**
 * 空值统一展示为「无」
 * 0 属于有效数值，不能当作空值处理。
 */
const emptyTextFormatter = (_row: unknown, _column: unknown, cellValue: unknown) => {
  if (cellValue === null || cellValue === undefined || cellValue === '') {
    return '无';
  }
  return String(cellValue);
};

/**
 * 是否展示「结束公示」：以后端 canEndPublicity === true 为准
 */
const canShowEndPublicity = (row: TableRow) => row.canEndPublicity === true;

/**
 * 打开异议明细列表弹窗
 */
const openDisputeList = (row: TableRow) => {
  disputeDetailRef.value?.open(row);
};

/**
 * 打开详情页
 */
const openDetail = (row: TableRow) => {
  router.push({
    path: `/productDispute/maindetail/${row.publicityId || ''}`,
    query: {
      status: row.status
    }
  });
};

/**
 * 结束公示：二次确认后调用接口并下发产品证书
 */
const handleEndPublicity = async (row: TableRow) => {
  const publicityId = row.publicityId;
  if (publicityId == null || publicityId === '') {
    ElMessage.warning('公示信息不存在');
    return;
  }
  try {
    await ElMessageBox.confirm('是否确认结束公示，提前结束将直接下发证书', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
  } catch {
    return;
  }

  try {
    await endProductPublicity(publicityId);
    ElMessage.success('已结束公示并下发证书');
    await loadTableData();
  } catch (err) {
    console.error('结束产品公示失败：', err);
  }
};

/**
 * 查询
 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/**
 * 重置
 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, initQuery());
  handleQuery();
};

/**
 * 分页切换
 */
const changePage = () => {
  loadTableData();
};

loadTableData();

onUnmounted(() => {
  tableList.value = [];
  Object.assign(queryParams, initQuery());
});
</script>

<style lang="scss" scoped>
/* 卡片基础样式 */
.table-card {
  border: 0;
  border-radius: 4px;
  background-color: #fff;
  padding: 16px;
}

.el-button {
  margin-left: 0;
}

/* 表格卡片内边距 */
.table-card {
  height: auto;
  :deep(.el-card__body) {
    padding: 0;
  }
}

/* 表格样式 */
.dispute-table {
  color: #334155;
  font-size: 14px;
}
</style>
