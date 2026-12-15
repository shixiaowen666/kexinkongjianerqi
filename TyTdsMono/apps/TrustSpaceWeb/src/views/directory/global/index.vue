<!--
  标题：      DataGlobal.vue
  功能：      全域目录页面 - 顶栏双Tab切换（全域数据资源 / 全域数据产品）
  说明：      左侧行业分类树 + 右侧双Tab内容区，查询区使用 PageQueryForm
  当前版本：   1.2
  开发信息：   Created by 黄斌斌 2026-06-09
  修改记录：
    2026-06-09  基础页面绘制
  修改人：        郭旭东
  修改时间：      2026-06-27
  修改内容：      接入 IndustryCategorySidebar 公共组件，支持行业多选筛选与侧栏折叠
  修改人：        李杰
  修改时间：      2026-06-24
  修改内容：      调整查询区域为响应式布局（大屏4列、中小屏3列）
  修改人：        黄斌斌
  修改时间：      2026-08-06
  修改内容：      资源/产品列表改为接口数据，去除本地 mock
  修改人：        黄斌斌
  修改时间：      2026-08-14
  修改内容：      查询区改用 PageQueryForm 公共组件
  -  2026-10-22：数据产品检索框与列表「数据产品名称」改为「产品名称」
  修改人：        沈鑫
  修改时间：      2026-11-16
  修改内容：      两个 Tab 的登记状态列改用字典 resource_status_zh 渲染（dict-tag，接口直出中文、字典 value 配中文原文），移除中文类名圆点样式
-->
<template>
  <div class="list-page data-global-page">
    <el-tabs v-model="activeTab" @tab-change="handleTabChange">
      <el-tab-pane label="全域数据资源" name="resource" />
      <el-tab-pane label="全域数据产品" name="product" />
    </el-tabs>
    <div class="list-page--split" :class="{ 'is-sidebar-collapsed': sidebarCollapsed }">
      <IndustryCategorySidebar
        ref="industrySidebarRef"
        v-model="selectedIndustries"
        v-model:collapsed="sidebarCollapsed"
        auto-fetch
        variant="page"
        :expand-gutter="16"
        :max-level="1"
        @change="handleIndustryChange"
        @loaded="handleIndustryOptionsLoaded"
      />

      <div class="list-page__main">
        <PageQueryForm
          v-if="activeTab === 'resource'"
          :model="resourceQuery"
          :fields="resourceQueryFields"
          :loading="loading"
          label-width="100px"
          input-background="#f7f8fa"
          reset-button-type="primary"
          :actions-inline="true"
          :reset-fields-on-reset="false"
          @search="handleResourceSearch"
          @reset="handleResourceReset"
        />
        <PageQueryForm
          v-else
          :model="productQuery"
          :fields="productQueryFields"
          :loading="loading"
          label-width="100px"
          input-background="#f7f8fa"
          reset-button-type="primary"
          :actions-inline="true"
          :reset-fields-on-reset="false"
          @search="handleProductSearch"
          @reset="handleProductReset"
        />

        <div class="table-card">
          <div v-if="activeTab === 'resource'">
            <el-table :data="resourceTableList" class="data-table" row-key="resourceId" v-loading="loading">
              <el-table-column type="index" label="序号" width="70" fixed="left" />
              <el-table-column prop="resourceName" label="资源名称" min-width="150" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="resourceNo" label="资源标识码" min-width="160" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="regionNodeName" label="区域节点名称" min-width="140" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="bizNodeName" label="业务节点名称" min-width="140" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="resourceOwner" label="资源持有方" min-width="140" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="identityId" label="节点身份标识" min-width="180" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="industryName" label="行业分类" min-width="160" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column label="是否涉及个人信息" min-width="140" show-overflow-tooltip>
                <template #default="{ row }">
                  {{
                    row.personalInformation === 0 || row.personalInformation === '0'
                      ? '否'
                      : row.personalInformation === 1 || row.personalInformation === '1'
                        ? '是'
                        : row.hasPersonalInfo || '无'
                  }}
                </template>
              </el-table-column>
              <el-table-column prop="createTime" label="提交时间" min-width="180" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="registerStatus" label="登记状态" min-width="100" show-overflow-tooltip>
                <template #default="{ row }">
                  <dict-tag :options="resource_status_zh" :value="row.registerStatus" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="120" align="center" fixed="right">
                <template #default="{ row }">
                  <el-button type="primary" link @click="openDetail(row)">详情</el-button>
                </template>
              </el-table-column>
            </el-table>

            <pagination
              v-show="resourceTotal > 0"
              v-model:page="resourceQuery.pageNum"
              v-model:limit="resourceQuery.pageSize"
              :total="resourceTotal"
              @pagination="changeResourcePage"
            />
          </div>

          <div v-else>
            <el-table :data="productTableList" class="data-table" row-key="prodId" v-loading="loading">
              <el-table-column type="index" label="序号" width="70" fixed="left" />
              <el-table-column prop="productName" label="产品名称" min-width="150" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="prodNo" label="数据产品标识码" min-width="160" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="areaNodeName" label="区域节点名称" min-width="140" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="listingNodeName" label="业务节点名称" min-width="140" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="productType" label="产品类型" width="100" show-overflow-tooltip>
                <template #default="{ row }">
                  {{ getDictLabel(row.productType, product_type) || row.productType || '无' }}
                </template>
              </el-table-column>
              <el-table-column prop="holderName" label="持有方名称" min-width="140" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="holderIdentifier" label="节点身份标识" min-width="180" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="industryCategoryName" label="行业分类" min-width="160" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="submitTime" label="提交时间" min-width="180" show-overflow-tooltip :formatter="emptyFormatter" />
              <el-table-column prop="registerStatus" label="登记状态" min-width="100" show-overflow-tooltip>
                <template #default="{ row }">
                  <dict-tag :options="resource_status_zh" :value="row.registerStatus" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="80" align="center" fixed="right">
                <template #default="{ row }">
                  <el-button type="primary" link @click="openDetail(row)">详情</el-button>
                </template>
              </el-table-column>
            </el-table>

            <pagination
              v-show="productTotal > 0"
              v-model:page="productQuery.pageNum"
              v-model:limit="productQuery.pageSize"
              :total="productTotal"
              @pagination="changeProductPage"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="DataGlobal">
import { computed, onMounted, onUnmounted, reactive, ref, toRefs } from 'vue';
import { useRouter } from 'vue-router';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import type { IndustryCategoryOption } from '@/types/industryCategory';
import { listDataProduct, listDataResource } from '@/api/directory/global';
import { getDictLabel } from '@/utils/dict';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import { emptyFormatter } from '@/utils/formatter';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 登记状态列表回显：接口直出中文（待登记/已登记/已撤销），字典 resource_status_zh 的 value 配中文原文
const { registration_status, resource_status_zh } = toRefs<any>(proxy?.useDict('registration_status', 'resource_status_zh'));
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));

const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();
const loading = ref(false);
/** 重置时跳过侧栏 change 触发的列表请求 */
let isResetting = false;

const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};

const activeTab = ref<'resource' | 'product'>('resource');

const handleTabChange = (name: string | number) => {
  if (name === 'resource') {
    loadResourceData();
  } else {
    loadProductData();
  }
};

const handleIndustryChange = (options: string[]) => {
  if (activeTab.value === 'resource') {
    resourceQuery.industryIds = options;
    resourceQuery.pageNum = 1;
    if (isResetting) return;
    loadResourceData();
  } else {
    productQuery.industryIds = options;
    productQuery.pageNum = 1;
    if (isResetting) return;
    loadProductData();
  }
};

const router = useRouter();

// ========== Tab 1: 全域数据资源 ======
interface ResourceQueryParam {
  resourceOwner: string;
  registerSource: string;
  resourceName: string;
  resourceNo: string;
  personalInformation: string;
  registerStatus: string;
  /** 提交时间范围，同步到 beginSubmitTime / endSubmitTime */
  submitTime: string[];
  beginSubmitTime: string;
  endSubmitTime: string;
  industryIds: string[];
  pageNum: number;
  pageSize: number;
}

const initResourceQuery = (): ResourceQueryParam => ({
  resourceOwner: '',
  registerSource: '',
  resourceName: '',
  resourceNo: '',
  personalInformation: '',
  registerStatus: '',
  submitTime: [],
  beginSubmitTime: '',
  endSubmitTime: '',
  industryIds: [],
  pageNum: 1,
  pageSize: 10
});

const resourceQuery = reactive<ResourceQueryParam>(initResourceQuery());
const resourceTableList = ref<Record<string, any>[]>([]);
const resourceTotal = ref(0);

const resourceQueryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'resourceOwner', label: '资源持有方', type: 'input', placeholder: '请输入资源持有方' },
  { prop: 'resourceName', label: '资源名称', type: 'input', placeholder: '请输入资源名称' },
  { prop: 'resourceNo', label: '资源标识码', type: 'input', placeholder: '请输入资源标识码' },
  {
    prop: 'personalInformation',
    label: '是否涉及个人信息',
    type: 'select',
    placeholder: '请选择是否涉及个人信息',
    options: [
      { label: '是', value: '1' },
      { label: '否', value: '0' }
    ]
  },
  {
    prop: 'registerStatus',
    label: '登记状态',
    type: 'select',
    placeholder: '请选择登记状态',
    options: registration_status.value,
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

/** 同步资源查询时间范围 */
const syncResourceSubmitTime = () => {
  if (resourceQuery.submitTime?.length === 2) {
    resourceQuery.beginSubmitTime = resourceQuery.submitTime[0];
    resourceQuery.endSubmitTime = resourceQuery.submitTime[1];
  } else {
    resourceQuery.beginSubmitTime = '';
    resourceQuery.endSubmitTime = '';
  }
};

/** 组装资源列表入参（去掉仅用于表单的 submitTime） */
const buildResourceQuery = () => {
  syncResourceSubmitTime();
  resourceQuery.industryIds = [...selectedIndustries.value];
  const payload = { ...resourceQuery };
  delete payload.submitTime;
  return payload;
};

const loadResourceData = async () => {
  loading.value = true;
  try {
    const res = await listDataResource(buildResourceQuery());
    resourceTableList.value = res.rows ?? [];
    resourceTotal.value = res.total ?? 0;
  } catch (err) {
    console.error('数据请求失败：', err);
    resourceTableList.value = [];
    resourceTotal.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleResourceSearch = () => {
  resourceQuery.pageNum = 1;
  loadResourceData();
};

const handleResourceReset = () => {
  Object.assign(resourceQuery, initResourceQuery());
  isResetting = true;
  industrySidebarRef.value?.reset();
  isResetting = false;
  loadResourceData();
};

const changeResourcePage = () => {
  loadResourceData();
};

// ========== Tab 2: 全域数据产品 ======
interface ProductQueryParam {
  holderName: string;
  registerSource: string;
  productName: string;
  prodNo: string;
  productType: string;
  registerStatus: string;
  /** 提交时间范围，同步到 beginSubmitTime / endSubmitTime */
  submitTime: string[];
  beginSubmitTime: string;
  endSubmitTime: string;
  industryIds: string[];
  pageNum: number;
  pageSize: number;
}

const initProductQuery = (): ProductQueryParam => ({
  holderName: '',
  registerSource: '',
  productName: '',
  prodNo: '',
  productType: '',
  registerStatus: '',
  submitTime: [],
  beginSubmitTime: '',
  endSubmitTime: '',
  industryIds: [],
  pageNum: 1,
  pageSize: 10
});

const productQuery = reactive<ProductQueryParam>(initProductQuery());
const productTableList = ref<Record<string, any>[]>([]);
const productTotal = ref(0);

const productQueryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'holderName', label: '持有方名称', type: 'input', placeholder: '请输入持有方名称' },
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'prodNo', label: '数据产品标识码', type: 'input', placeholder: '请输入数据产品标识码' },
  {
    prop: 'productType',
    label: '产品类型',
    type: 'select',
    placeholder: '请选择产品类型',
    options: product_type.value,
    componentProps: { filterable: true }
  },
  {
    prop: 'registerStatus',
    label: '登记状态',
    type: 'select',
    placeholder: '请选择登记状态',
    options: registration_status.value,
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

/** 同步产品查询时间范围 */
const syncProductSubmitTime = () => {
  if (productQuery.submitTime?.length === 2) {
    productQuery.beginSubmitTime = productQuery.submitTime[0];
    productQuery.endSubmitTime = productQuery.submitTime[1];
  } else {
    productQuery.beginSubmitTime = '';
    productQuery.endSubmitTime = '';
  }
};

/** 组装产品列表入参（去掉仅用于表单的 submitTime） */
const buildProductQuery = () => {
  syncProductSubmitTime();
  productQuery.industryIds = [...selectedIndustries.value];
  const payload = { ...productQuery };
  delete payload.submitTime;
  return payload;
};

const loadProductData = async () => {
  loading.value = true;
  try {
    const res = await listDataProduct(buildProductQuery());
    productTableList.value = res.rows ?? [];
    productTotal.value = res.total ?? 0;
  } catch {
    productTableList.value = [];
    productTotal.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleProductSearch = () => {
  productQuery.pageNum = 1;
  loadProductData();
};

const handleProductReset = () => {
  Object.assign(productQuery, initProductQuery());
  isResetting = true;
  industrySidebarRef.value?.reset();
  isResetting = false;
  loadProductData();
};

const changeProductPage = () => {
  loadProductData();
};

onMounted(() => {
  loadResourceData();
});

const openDetail = (row: Record<string, any>) => {
  if (activeTab.value === 'resource') {
    const id = row.resourceId ?? row.id;
    router.push({ name: 'dataresources', params: { id: String(id) } });
  } else {
    const id = row.prodId ?? row.id;
    router.push({ name: 'dataproduct', params: { id: String(id) } });
  }
};

onUnmounted(() => {
  resourceTableList.value = [];
  productTableList.value = [];
  Object.assign(resourceQuery, initResourceQuery());
  Object.assign(productQuery, initProductQuery());
});
</script>

<style lang="scss" scoped>
.data-global-page {
  .list-page--split.is-sidebar-collapsed {
    overflow: visible;
    gap: 0;
  }

  :deep(.industry-category-sidebar.is-collapsed) {
    overflow: visible;
  }
}

.list-page--split {
  position: relative;

  :deep(.industry-category-sidebar) {
    height: 100%;
  }
}

.table-card > div {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.data-table {
  flex: 1;
  min-height: 0;
  color: #334155;
  font-size: 13px;
}
</style>
