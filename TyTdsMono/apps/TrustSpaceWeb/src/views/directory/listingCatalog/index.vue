<!--
  标题：      listingCatalog/index.vue
  功能：      产品上架目录列表页
  说明：      查询区使用 PageQueryForm，调用 productListingDirectory
  当前版本：   1.3
  开发信息：   Created by 黄斌斌 2026-08-11
  修改记录：
    2026-08-11  按设计稿实现查询区与列表，接入上架目录接口
    2026-08-14  查询区改用 PageQueryForm 公共组件
    2026-10-22  检索框与列表「数据产品名称」改为「产品名称」
  修改人：        沈鑫
  修改时间：      2026-11-16
  修改内容：      上架状态列改用字典 data_product_list_status_zh 渲染（dict-tag，接口直出中文、字典 value 配中文原文），移除中文类名圆点样式
-->
<template>
  <div class="list-page listing-catalog-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="100px"
      input-background="#f7f8fa"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <PageDataTable
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      :loading="loading"
      row-key="id"
      toolbar-inside
      @pagination="loadTableData"
    >
      <template #toolbar>
        <el-button type="primary" class="export-btn" :loading="exportLoading" @click="handleExport">
          <svg-icon v-if="!exportLoading" icon-class="downloadBtn" class-name="export-btn-icon" />
          导出
        </el-button>
      </template>
      <template #listStatus="{ row }">
        <dict-tag :options="data_product_list_status_zh" :value="row.listStatus" />
      </template>
      <template #actions="{ row }">
        <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
      </template>
    </PageDataTable>
  </div>
</template>

<script lang="ts" setup name="ListingCatalog">
import { computed, onMounted, reactive, ref, toRefs } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import FileSaver from 'file-saver';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { exportProductListingDirectory, productListingDirectory } from '@/api/directory/listingCatalog';
import type { ListingCatalogItem, ListingCatalogPageQuery } from '@/api/directory/listingCatalog/types';
import { errorCode } from '@/utils/errorCode';
import { displayText } from '@/utils/formatter';
import { blobValidate } from '@/utils/ruoyi';

interface QueryParam {
  productName: string;
  prodNo: string;
  listingNodeName: string;
  pricingWay: string;
  pricingUnit: string;
  /** 提交时间范围，同步到 beginSubmitTime / endSubmitTime */
  submitTime: string[];
  beginSubmitTime: string;
  endSubmitTime: string;
  pageNum: number;
  pageSize: number;
}

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_product_pricing_way } = toRefs<any>(proxy?.useDict('data_product_pricing_way'));
const { data_product_pricing_unit } = toRefs<any>(proxy?.useDict('data_product_pricing_unit'));
// 上架状态列表回显：接口直出中文（未上架/待审核/已审核/已驳回/已撤回），字典 data_product_list_status_zh 的 value 配中文原文
const { data_product_list_status_zh } = toRefs<any>(proxy?.useDict('data_product_list_status_zh'));

const loading = ref(false);
const exportLoading = ref(false);
const tableList = ref<ListingCatalogItem[]>([]);
const total = ref(0);

const initQuery = (): QueryParam => ({
  productName: '',
  prodNo: '',
  listingNodeName: '',
  pricingWay: '',
  pricingUnit: '',
  submitTime: [],
  beginSubmitTime: '',
  endSubmitTime: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'prodNo', label: '数据产品标识码', type: 'input', placeholder: '请输入数据产品标识码' },
  { prop: 'listingNodeName', label: '上架业务节点名称', type: 'input', placeholder: '请输入上架业务节点名称' },
  {
    prop: 'pricingWay',
    label: '计量方式',
    type: 'select',
    placeholder: '请选择计量方式',
    options: data_product_pricing_way.value,
    componentProps: { filterable: true }
  },
  {
    prop: 'pricingUnit',
    label: '计量单位',
    type: 'select',
    placeholder: '请选择计量单位',
    options: data_product_pricing_unit.value,
    componentProps: { filterable: true }
  },
  {
    prop: 'submitTime',
    label: '提交时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 表格列配置（PageDataTable 调用列 formatter 时入参为单元格值，因此使用单参的 displayText） */
const tableColumns = computed<PageTableColumn[]>(() => [
  { prop: 'productName', label: '产品名称', minWidth: 160, showOverflowTooltip: true, formatter: displayText },
  { prop: 'prodNo', label: '数据产品标识码', minWidth: 150, showOverflowTooltip: true, formatter: displayText },
  { prop: 'listingNodeName', label: '上架业务节点名称', minWidth: 140, showOverflowTooltip: true, formatter: displayText },
  { prop: 'listingNodeId', label: '上架业务节点标识', minWidth: 140, showOverflowTooltip: true, formatter: displayText },
  { prop: 'pricingWay', label: '计量方式', minWidth: 100, showOverflowTooltip: true, formatter: displayText },
  { prop: 'pricingAmount', label: '价格', minWidth: 100, showOverflowTooltip: true, formatter: displayText },
  { prop: 'pricingUnit', label: '计量单位', minWidth: 100, showOverflowTooltip: true, formatter: displayText },
  { prop: 'createTime', label: '提交时间', minWidth: 180, showOverflowTooltip: true, formatter: displayText },
  { label: '状态', minWidth: 100, showOverflowTooltip: true, slot: 'listStatus' },
  { label: '操作', width: 80, align: 'center', fixed: 'right', slot: 'actions' }
]);

/** 同步提交时间到查询参数 */
const syncSubmitTime = () => {
  if (queryParams.submitTime?.length === 2) {
    queryParams.beginSubmitTime = queryParams.submitTime[0];
    queryParams.endSubmitTime = queryParams.submitTime[1];
  } else {
    queryParams.beginSubmitTime = '';
    queryParams.endSubmitTime = '';
  }
};

/** 组装列表请求参数 */
const buildListQuery = (): ListingCatalogPageQuery => {
  syncSubmitTime();
  return {
    productName: queryParams.productName || undefined,
    prodNo: queryParams.prodNo || undefined,
    listingNodeName: queryParams.listingNodeName || undefined,
    pricingWay: queryParams.pricingWay || undefined,
    pricingUnit: queryParams.pricingUnit || undefined,
    beginSubmitTime: queryParams.beginSubmitTime || undefined,
    endSubmitTime: queryParams.endSubmitTime || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

/** 加载上架目录列表 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await productListingDirectory(buildListQuery());
    tableList.value = (res as any).rows ?? res.data ?? [];
    total.value = (res as any).total ?? 0;
  } catch (err) {
    console.error('上架目录列表加载失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 列表查询 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 重置查询条件 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

/** 导出 */
const handleExport = async () => {
  if (exportLoading.value) return;
  if (!total.value) {
    ElMessage.warning('暂无数据可导出');
    return;
  }

  exportLoading.value = true;
  try {
    const blob = await exportProductListingDirectory(buildListQuery());
    if (blobValidate(blob)) {
      FileSaver.saveAs(blob, `产品上架目录_${Date.now()}.xlsx`);
      ElMessage.success('导出成功');
      return;
    }

    const responseText = await blob.text();
    const response = JSON.parse(responseText);
    const message = errorCode[response.code] || response.msg || errorCode.default;
    ElMessage.error(message);
  } catch {
    // 错误提示由请求拦截器处理
  } finally {
    exportLoading.value = false;
  }
};

const handleDetail = (row: ListingCatalogItem) => {
  const id = row.prodId ?? row.id;
  if (id == null || id === '') {
    ElMessage.warning('缺少产品标识，无法查看详情');
    return;
  }
  router.push({
    path: `/ListingCatalogDetail/ListingDetail/${id}`
  });
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.export-btn-icon {
  font-size: 14px;
}
</style>
