<!--
  标题：      DataResource.vue
  功能：      数据资源目录页面
  说明：      行业分类 + PageQueryForm 筛选 + 数据资源表格列表
  当前版本：   1.2
  开发信息：  Created by 白地海 2026-06-09
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-06-27
  修改内容：      接入 IndustryCategorySidebar 公共组件；侧栏收起时展开条对齐 list-page 左内边距，避免与全局 16px padding 叠加
  修改人：        李杰
  修改时间：      2026-06-24
  修改内容：      优化表格列宽，所有列均不换行，统一添加 show-overflow-tooltip；调整列宽使各列空白均衡；调整查询区域为响应式布局（大屏4列、中小屏3列）
  修改人：        黄斌斌
  修改时间：      2026-08-14
  修改内容：      查询区改用 PageQueryForm 公共组件
  修改人：        沈鑫
  修改时间：      2026-11-16
  修改内容：      登记状态列改用字典 resource_status_zh 渲染（dict-tag，接口直出中文、字典 value 配中文原文），移除中文类名圆点样式
-->
<template>
  <div class="list-page data-resource-page">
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
          @pagination="getList"
        >
          <template #toolbar>
            <el-button type="primary" class="export-btn" :loading="exportLoading" @click="handleExport">
              <svg-icon v-if="!exportLoading" icon-class="downloadBtn" class-name="export-btn-icon" />
              导出
            </el-button>
          </template>
          <template #registerStatus="{ row }">
            <dict-tag :options="resource_status_zh" :value="row.registerStatus" />
          </template>
          <template #actions="{ row }">
            <el-button link type="primary" @click="handleDetail(row)">详情</el-button>
          </template>
        </PageDataTable>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="DataResource">
import { computed, onMounted, reactive, ref, toRefs } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import FileSaver from 'file-saver';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import type { IndustryCategoryOption } from '@/types/industryCategory';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { exportDataResource, listDataResource } from '@/api/directory/DataResource';
import { ResourceOption, ResourceQueryParams, ResourceRecord } from '@/api/directory/DataResource/types';
import { errorCode } from '@/utils/errorCode';
import { displayText } from '@/utils/formatter';
import { blobValidate } from '@/utils/ruoyi';

/** 查询表单：在接口参数基础上增加仅用于日期范围控件的 submitTime */
type ResourceQueryForm = ResourceQueryParams & { submitTime: string[] };

const router = useRouter();
const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 登记状态列表回显：接口直出中文（已登记/待登记/已撤销），字典 resource_status_zh 的 value 配中文原文
const { registration_status, resource_status_zh } = toRefs<any>(proxy?.useDict('registration_status', 'resource_status_zh'));

const personalInfoOptions: ResourceOption[] = [
  { label: '是', value: '1' },
  { label: '否', value: '0' }
];

const initQuery = (): ResourceQueryForm => ({
  resourceOwner: '',
  registerSource: '',
  productName: '',
  sourceType: '',
  resourceName: '',
  resourceCode: '',
  hasPersonalInfo: '',
  registerStatus: '',
  pageNum: 1,
  pageSize: 10,
  industryIds: [],
  resourceNo: '',
  personalInformation: '',
  submitTime: [],
  beginSubmitTime: '',
  endSubmitTime: ''
});

const queryParams = reactive<ResourceQueryForm>(initQuery());
const loading = ref(false);
const exportLoading = ref(false);
const total = ref(0);
const tableList = ref<ResourceRecord[]>([]);

/** 重置时跳过侧栏 change 触发的列表请求，避免与 handleSearch 重复 */
let isResetting = false;

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'resourceOwner', label: '资源持有方', type: 'input', placeholder: '请输入资源持有方' },
  { prop: 'resourceName', label: '资源名称', type: 'input', placeholder: '请输入资源名称' },
  { prop: 'resourceNo', label: '资源标识码', type: 'input', placeholder: '请输入资源标识码' },
  {
    prop: 'personalInformation',
    label: '是否涉及个人信息',
    type: 'select',
    placeholder: '请选择是否涉及个人信息',
    options: personalInfoOptions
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

/** 表格列配置（PageDataTable 调用列 formatter 时入参为单元格值，因此使用单参的 displayText） */
const tableColumns = computed<PageTableColumn[]>(() => [
  { type: 'index', label: '序号', width: 70, fixed: 'left' },
  { prop: 'resourceName', label: '资源名称', minWidth: 132, showOverflowTooltip: true, formatter: displayText },
  { prop: 'resourceNo', label: '资源标识码', minWidth: 150, showOverflowTooltip: true, formatter: displayText },
  { prop: 'resourceOwner', label: '资源持有方', minWidth: 150, showOverflowTooltip: true, formatter: displayText },
  { prop: 'identityId', label: '节点身份标识', minWidth: 170, showOverflowTooltip: true, formatter: displayText },
  { prop: 'industry', label: '行业分类', minWidth: 118, showOverflowTooltip: true, formatter: displayText },
  { prop: 'personalInformationName', label: '是否涉及个人信息', width: 140, formatter: displayText },
  { prop: 'createTime', label: '提交时间', width: 180, showOverflowTooltip: true, formatter: displayText },
  { label: '登记状态', minWidth: 96, slot: 'registerStatus' },
  { label: '操作', width: 80, align: 'center', fixed: 'right', slot: 'actions' }
]);

const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};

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

/** 组装接口入参（去掉仅用于表单的 submitTime） */
const buildListQuery = () => {
  syncSubmitTime();
  queryParams.industryIds = [...selectedIndustries.value];
  const payload = { ...queryParams };
  delete payload.submitTime;
  return payload;
};

const handleIndustryChange = (options: string[]) => {
  queryParams.industryIds = options;
  queryParams.pageNum = 1;
  if (isResetting) return;
  getList();
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  getList();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  isResetting = true;
  industrySidebarRef.value?.reset();
  isResetting = false;
  handleSearch();
};

const handleDetail = (record: ResourceRecord) => {
  router.push({
    name: 'ResourceDetail',
    params: { id: record.resourceId }
  });
};

/** 导出当前筛选条件下的资源目录 */
const handleExport = async () => {
  if (exportLoading.value) return;
  if (!total.value) {
    ElMessage.warning('暂无数据可导出');
    return;
  }

  exportLoading.value = true;
  try {
    const blob = await exportDataResource(buildListQuery());
    if (blobValidate(blob)) {
      FileSaver.saveAs(blob, `数据资源目录_${Date.now()}.xlsx`);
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

/** 获取数据资源目录列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await listDataResource(buildListQuery());
    tableList.value = res.rows;
    total.value = res.total;
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.data-resource-page {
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

.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.export-btn-icon {
  font-size: 14px;
}
</style>
