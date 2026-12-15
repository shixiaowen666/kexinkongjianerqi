<!--
  标题：         index.vue
  功能：         标识解析页
  说明：         标识码查询与解析结果展示；查询区使用 PageQueryForm
  当前版本：     1.8
  创建信息：     Created by  姚磊 on 2026-06-09
  修改记录：
  修改人：        姚磊
    - 2026-06-09：页面绘制
    - 2026-07-22：对接标识解析接口（业务节点、连接器、数据产品、数据资源）
    - 2026-07-24：根据代码评审后的问题 进行代码优化
    - 2026-07-29：精确对接各种类型对应字段
  修改人：        郭旭东
    - 2026-09-17：查询区改用 PageQueryForm 公共组件，保留查询提示文案
    - 2026-09-17：提示文案通过本页绝对定位放在输入框右侧（不改公共组件）
  修改人：        沈鑫
    - 2026-11-09：覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；FieldSchema 新增 range 取值器，删除 formatProductCoverRange 拼接
 -->
<template>
  <div v-loading="loading" class="identifier-page">
    <!-- 查询区：提示文案仅本页叠在输入框右侧 -->
    <div class="identifier-query-wrap">
      <PageQueryForm
        :model="queryParams"
        :fields="queryFields"
        :loading="loading"
        label-width="72px"
        input-background="#f7f8fa"
        reset-button-type="primary"
        actions-inline
        :reset-fields-on-reset="false"
        :enable-query-cache="false"
        @search="handleSearch"
        @reset="handleReset"
      />
      <span class="search-tip">输入标识码，快速定位标识信息，支持查询数据产品、数据资源、业务节点、接入连接器</span>
    </div>

    <!-- 空态 -->
    <div v-show="!resultVisible" class="empty-panel">
      <img src="@/assets/images/biaoshi.png" alt="" class="empty-image" />
      <div class="empty-title">暂无标识解析</div>
    </div>

    <!-- 解析结果：按 sections 渲染 -->
    <div v-show="resultVisible" class="result-area">
      <section v-for="section in sections" :key="section.key" class="detail-section">
        <div class="section-title">
          {{ section.title }}
          <span v-if="section.subTitle" class="section-sub-title">{{ section.subTitle }}</span>
        </div>
        <!-- 字段区 -->
        <div v-if="section.fields" class="info-panel">
          <div :class="section.rowClass || 'info-row info-row--wrap'">
            <div v-for="item in section.fields" :key="item.label" class="info-item">
              <span class="info-label">{{ item.label }}：</span>
              <!-- 覆盖时间范围等时间范围字段：走公共组件 TimeRangeText 统一格式与 tooltip -->
              <span v-if="item.range" class="info-value">
                <TimeRangeText :start="item.range.start" :end="item.range.end" placeholder="无" />
              </span>
              <span v-else class="info-value">{{ item.value }}</span>
            </div>
          </div>
        </div>
        <!-- 表格区 -->
        <div v-else-if="section.table" class="info-panel info-panel--table">
          <el-table :data="section.table.data" class="info-table" :border="section.table.border" :row-key="section.table.rowKey">
            <el-table-column
              v-for="col in section.table.columns"
              :key="col.prop"
              :prop="col.prop"
              :label="col.label"
              :min-width="col.minWidth || 180"
              show-overflow-tooltip
            >
              <template #default="{ row }">{{ emptyPlaceholder(row[col.prop]) }}</template>
            </el-table-column>
          </el-table>
          <pagination
            v-if="section.table.showPagination"
            v-show="resourceInfoItemTotal > 0"
            v-model:page="resourceInfoItemQuery.pageNum"
            v-model:limit="resourceInfoItemQuery.pageSize"
            :total="resourceInfoItemTotal"
            @pagination="changeResourceInfoItemPage"
          />
        </div>
      </section>
    </div>
  </div>
</template>

<script lang="ts" setup name="Identifier">
import { ref, reactive, onUnmounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { PageQueryForm, TimeRangeText } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { queryIdentifier } from '@/api/identifier';
import type { IdentifierResolvePayload, IdentifierResolveVo } from '@/api/identifier/types';

// ======================== 类型定义 ========================
/** 模板字段展示项：label 为中文名，value 为已解析后的展示值；range 命中时由 TimeRangeText 渲染 */
interface InfoField {
  label: string;
  value: string;
  range?: { start: string; end: string };
}

/** 表格列配置 */
interface TableColumn {
  prop: string;
  label: string;
  minWidth?: number;
}

/** 表格区块：数据 + 列；可选边框、rowKey、是否展示分页 */
interface TableBlock {
  data: Record<string, any>[];
  columns: TableColumn[];
  border?: boolean;
  rowKey?: string;
  showPagination?: boolean;
}

/**
 * 结果分区（模板遍历单元）
 * fields 与 table 二选一：有 fields 渲染信息面板，有 table 渲染表格
 */
interface DetailSection {
  key: string;
  title: string;
  /** 标题旁副文案，如资源「数据格式：暂无」 */
  subTitle?: string;
  /** 信息行布局 class，如 info-row / info-row--cols-3 */
  rowClass?: string;
  fields?: InfoField[];
  table?: TableBlock;
}

/** 字段 schema */
interface FieldSchema {
  label: string;
  key?: string;
  placeholder?: boolean;
  get?: (data: IdentifierResolvePayload) => string;
  /** 时间范围取值器：返回起止原始值（供 TimeRangeText 渲染），无值时返回 null */
  range?: (data: IdentifierResolvePayload) => { start: string; end: string } | null;
}

/** 数据资源信息项行（由 itemListStr JSON 解析） */
interface InfoItemRow {
  id: number;
  fieldName: string;
  fieldType: string;
}

// ======================== 常量 / 状态 ========================

/** 空值占位文本（字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 空值占位：null/undefined/空字符串统一显示「无」 */
const emptyPlaceholder = (value: unknown) => (value === undefined || value === null || value === '' ? EMPTY_PLACEHOLDER : String(value));

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 连接器 / 数据资源 / 数据产品相关字典 */
const { connector_type, network_access_type, personal_information, product_type, delivery_type } = toRefs<any>(
  proxy?.useDict('connector_type', 'network_access_type', 'personal_information', 'product_type', 'delivery_type')
);

const queryParams = reactive({ identifierCode: '' });
const loading = ref(false);
const resultVisible = ref(false);
const currentType = ref('');
const currentData = ref<IdentifierResolvePayload>({});
const sections = ref<DetailSection[]>([]);
/** 资源信息项分页 */
const resourceAllInfoItems = ref<InfoItemRow[]>([]);
const resourceInfoItemTotal = ref(0);
const resourceInfoItemQuery = reactive({ pageNum: 1, pageSize: 10 });

/** 查询字段配置 */
const queryFields: PageQueryFieldConfig[] = [
  {
    prop: 'identifierCode',
    label: '标识码',
    type: 'input',
    placeholder: '请输入标识码',
    clearable: true
  }
];

// ======================== 解析结果构建工具 ========================
// 供各 type 组装 sections 复用：取值、字典翻译、字段列表解析、字段/表格分区构造

/** 字典值转标签 */
const getDictLabel = (dictList: any[] = [], value?: number | string) => {
  if (value === undefined || value === null || value === '') return '';
  return dictList.find((item) => item.value === String(value))?.label || String(value);
};

/** 取单个字段值 */
const pickValue = (data: IdentifierResolvePayload, key?: string): string => {
  if (!key) return '';
  const value = data?.[key];
  if (value === undefined || value === null || value === '') return '';
  return String(value);
};

/** 解析 JSON 列表 */
const parseJsonList = (raw: unknown): any[] => {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

/** 按 schema 生成字段列表（空值统一展示「无」） */
const resolveFields = (data: IdentifierResolvePayload, schemas: FieldSchema[]): InfoField[] =>
  schemas.map((item) => {
    if (item.placeholder) return { label: item.label, value: EMPTY_PLACEHOLDER };
    // 时间范围字段：挂起止原始值，由 TimeRangeText 渲染（value 仅作兜底文案，不再参与展示）
    if (item.range) {
      const range = item.range(data) || { start: '', end: '' };
      const text = [range.start, range.end].filter(Boolean).join(' ~ ');
      return { label: item.label, value: text || EMPTY_PLACEHOLDER, range };
    }
    if (item.get) return { label: item.label, value: emptyPlaceholder(item.get(data)) };
    return { label: item.label, value: emptyPlaceholder(pickValue(data, item.key)) };
  });

/** 构造字段分区 */
const fieldsSection = (key: string, title: string, schemas: FieldSchema[], data: IdentifierResolvePayload, rowClass?: string): DetailSection => ({
  key,
  title,
  rowClass,
  fields: resolveFields(data, schemas)
});

/** 构造表格分区 */
const tableSection = (key: string, title: string, table: TableBlock, subTitle?: string): DetailSection => ({
  key,
  title,
  subTitle,
  table
});

// ======================== 业务节点 ========================

const CIRCULATION_BASIC: FieldSchema[] = [
  { label: '业务节点名称', key: 'entryName' },
  { label: '业务节点版本', key: 'version' },
  {
    label: '业务节点标识码',
    get: (data) => pickValue(data, 'srvnodeIdentityId') || pickValue(data, 'srvnodeIdentityid')
  },
  { label: '所属法人或其他组织名称', key: 'enterpriseName' },
  {
    label: '所属法人或其他组织统一标识',
    get: (data) => pickValue(data, 'enterpriseIdentityId') || pickValue(data, 'enterpriseIdentityid')
  },
  { label: '凭证颁发日期', key: 'certIssueTime' },
  { label: '核心业务简介', key: 'introduction' },
  { label: '备注', key: 'reserveNotes' }
];

/** 组装业务节点地址行 */
const buildCirculationAddressRows = (data: IdentifierResolvePayload) => {
  const list = parseJsonList(data?.addressList);
  return list.map((item) => ({
    platformAddress: item?.ipAddress != null && item?.ipAddress !== '' ? String(item.ipAddress) : '',
    serviceAddress: item?.apiUrl != null && item?.apiUrl !== '' ? String(item.apiUrl) : '',
    type: '业务节点'
  }));
};

/** 组装业务节点分区 */
const buildCirculationSections = (data: IdentifierResolvePayload): DetailSection[] => [
  fieldsSection('circulation-basic', '基本信息', CIRCULATION_BASIC, data),
  tableSection('circulation-address', '业务节点地址信息', {
    data: buildCirculationAddressRows(data),
    border: true,
    columns: [
      { prop: 'platformAddress', label: 'IP地址', minWidth: 220 },
      { prop: 'serviceAddress', label: '域名', minWidth: 220 },
      { prop: 'type', label: '类型', minWidth: 140 }
    ]
  })
];

// ======================== 连接器 ========================

const CONNECTOR_BASIC: FieldSchema[] = [
  { label: '连接器名称', key: 'connectorName' },
  { label: '连接器类型', get: (data) => getDictLabel(connector_type.value, data?.connectorType) },
  { label: '设备MAC地址', key: 'connectorMac' },
  { label: '产品SN', key: 'connectorSN' },
  { label: '产品版本号', key: 'connectorVersion' },
  { label: '网络接入类型', get: (data) => getDictLabel(network_access_type.value, data?.connectorJoinType) },
  { label: '供应商名称', key: 'supplierName' },
  { label: '供应商统一社会信用代码', key: 'supplierCode' }
];

/** 组装连接器分区 */
const buildConnectorSections = (data: IdentifierResolvePayload): DetailSection[] => [
  fieldsSection('connector-basic', '接入连接器信息', CONNECTOR_BASIC, data, 'info-row info-row--cols-3'),
  tableSection('connector-address', '连接器地址信息', {
    data: [{ apiAddress: pickValue(data, 'accessAddr') }],
    border: true,
    columns: [{ prop: 'apiAddress', label: 'API地址', minWidth: 220 }]
  })
];

// ======================== 数据产品 ========================

/** 覆盖时间范围起止原始值（供 TimeRangeText 渲染，带时分秒时 hover 显示完整时间） */
const pickProductCoverRange = (data: IdentifierResolvePayload) => ({
  start: pickValue(data, 'timeRangeStart') || '',
  end: pickValue(data, 'timeRangeEnd') || ''
});

const PRODUCT_REGISTER: FieldSchema[] = [
  { label: '上报区域节点名称', get: () => '基础支撑平台' },
  { label: '上报区域节点ID', get: () => '88' },
  { label: '初始登记时间', key: 'registerTime' },
  { label: '登记更新时间', key: 'changeTime' }
];

const PRODUCT_BASIC: FieldSchema[] = [
  { label: '数据产品名称', key: 'productName' },
  { label: '数据产品标识', key: 'prodNo' },
  { label: '产品类型', get: (data) => getDictLabel(product_type.value, data?.productType) },
  { label: '行业分类', key: 'industryName' },
  { label: '交付方式', get: (data) => getDictLabel(delivery_type.value, data?.deliveryMethod) },
  { label: '覆盖时间范围', range: pickProductCoverRange },
  { label: '产品简介', key: 'description' }
];

const PRODUCT_HOLDER: FieldSchema[] = [
  { label: '产品持有方', key: 'providerName' },
  { label: '持有方标识', key: 'identityId' },
  { label: '联系人', key: 'contactName' },
  { label: '联系方式', key: 'contactPhone' }
];

/** 组装数据产品分区 */
const buildProductSections = (data: IdentifierResolvePayload): DetailSection[] => [
  fieldsSection('product-register', '登记信息', PRODUCT_REGISTER, data, 'info-row'),
  fieldsSection('product-basic', '产品基本信息', PRODUCT_BASIC, data),
  fieldsSection('product-holder', '产品持有方信息', PRODUCT_HOLDER, data, 'info-row')
];

// ======================== 数据资源 ========================

/** 资源状态：0待登记 1已登记 2已注销 */
const RESOURCE_REGISTER_STATUS_MAP: Record<string, string> = {
  '0': '待登记',
  '1': '已登记',
  '2': '已注销'
};

const formatResourceRegisterStatus = (value: unknown): string => {
  if (value === undefined || value === null || value === '') return '';
  return RESOURCE_REGISTER_STATUS_MAP[String(value)] || String(value);
};

const RESOURCE_REGISTER: FieldSchema[] = [
  { label: '上报区域节点名称', get: () => '基础支撑平台' },
  { label: '上报区域节点ID', get: () => '88' },
  { label: '登记时间', key: 'registerTime' },
  { label: '更新时间', key: 'changeTime' }
];

const RESOURCE_BASIC: FieldSchema[] = [
  { label: '资源名称', key: 'resourceName' },
  { label: '数据资源标识', key: 'resourceNo' },
  { label: '资源状态', get: (data) => formatResourceRegisterStatus(data?.registerStatus) },
  { label: '资源摘要', key: 'resourceAbstract' },
  { label: '行业分类', key: 'industryName' },
  { label: '是否涉及个人信息', get: (data) => getDictLabel(personal_information.value, data?.personalInformation) },
  { label: '资源格式', key: 'resourceFormat' },
  { label: '数据来源', key: 'dataSource' }
];

const RESOURCE_HOLDER: FieldSchema[] = [
  { label: '资源持有方', key: 'resourceOwner' },
  { label: '资源持有方代码', key: 'identityId' },
  { label: '联系人', key: 'contacter' },
  { label: '联系方式', key: 'contactInformation' }
];

/** 解析资源信息项（itemListStr：name/type） */
const parseResourceInfoItems = (data: IdentifierResolvePayload): InfoItemRow[] => {
  const list = parseJsonList(data?.itemListStr);
  return list.map((item, index) => {
    const fieldName = item?.name ?? item?.fieldName;
    const fieldType = item?.type ?? item?.fieldType;
    return {
      id: Number(item?.id ?? index + 1),
      fieldName: fieldName != null && fieldName !== '' ? String(fieldName) : '',
      fieldType: fieldType != null && fieldType !== '' ? String(fieldType) : ''
    };
  });
};

/** 信息项分页切片 */
const getPagedResourceItems = () => {
  const start = (resourceInfoItemQuery.pageNum - 1) * resourceInfoItemQuery.pageSize;
  return resourceAllInfoItems.value.slice(start, start + resourceInfoItemQuery.pageSize);
};

/** 组装数据资源分区 */
const buildResourceSections = (data: IdentifierResolvePayload): DetailSection[] => [
  fieldsSection('resource-register', '登记信息', RESOURCE_REGISTER, data, 'info-row'),
  fieldsSection('resource-basic', '资源基本信息', RESOURCE_BASIC, data),
  fieldsSection('resource-holder', '资源持有方信息', RESOURCE_HOLDER, data, 'info-row'),
  tableSection(
    'resource-items',
    '信息项',
    {
      data: getPagedResourceItems(),
      rowKey: 'id',
      showPagination: true,
      columns: [
        { prop: 'fieldName', label: '字段名称', minWidth: 180 },
        { prop: 'fieldType', label: '字段类型', minWidth: 180 }
      ]
    },
    `数据格式：`
  )
];

// ======================== 页面流程 ========================

/** 按 type 生成 sections */
const buildSectionsByType = (type: string, data: IdentifierResolvePayload): DetailSection[] => {
  switch (type) {
    case 'DATA_CIRCULATION':
      return buildCirculationSections(data);
    case 'CONNECTOR':
      return buildConnectorSections(data);
    case 'DATA_PRODUCT':
      return buildProductSections(data);
    case 'DATA_RESOURCE':
      return buildResourceSections(data);
    default:
      return [];
  }
};

/** 清空展示状态 */
const resetView = (hideResult = true) => {
  currentType.value = '';
  currentData.value = {};
  sections.value = [];
  resourceAllInfoItems.value = [];
  resourceInfoItemTotal.value = 0;
  resourceInfoItemQuery.pageNum = 1;
  resourceInfoItemQuery.pageSize = 10;
  if (hideResult) resultVisible.value = false;
};

/** 落地接口结果到页面 */
const applyResult = (payload: IdentifierResolveVo) => {
  const type = String(payload?.type || '');
  const data = (payload?.data || {}) as IdentifierResolvePayload;
  resetView(false);
  currentType.value = type;
  currentData.value = data;
  if (type === 'DATA_RESOURCE') {
    resourceAllInfoItems.value = parseResourceInfoItems(data);
    resourceInfoItemTotal.value = resourceAllInfoItems.value.length;
  }
  sections.value = buildSectionsByType(type, data);
  resultVisible.value = true;
};

/** 信息项翻页 */
const changeResourceInfoItemPage = () => {
  if (currentType.value !== 'DATA_RESOURCE') return;
  sections.value = buildSectionsByType(currentType.value, currentData.value);
};

/** 查询标识 */
const loadData = async () => {
  const code = queryParams.identifierCode?.trim();
  if (!code) {
    ElMessage.warning('请输入标识码');
    return;
  }
  loading.value = true;
  try {
    const res = await queryIdentifier(code);
    if (!res?.data) {
      resetView();
      ElMessage.warning(res?.msg || '未查询到标识信息');
      return;
    }
    applyResult(res.data);
  } catch (err) {
    console.error('标识查询失败：', err);
    resetView();
  } finally {
    loading.value = false;
  }
};

/** 查询 */
const handleSearch = () => {
  loadData();
};

/** 重置 */
const handleReset = () => {
  queryParams.identifierCode = '';
  resetView();
};

/** 卸载清理 */
onUnmounted(() => {
  queryParams.identifierCode = '';
  resetView();
});
</script>

<style lang="scss" scoped>
.identifier-page {
  min-height: calc(100vh - 84px);
  padding: 0 16px 16px;
  background: #f5f6f8;
}

/* 查询卡相对定位，提示叠在输入框右侧空白处 */
.identifier-query-wrap {
  position: relative;
  margin-bottom: 16px;

  :deep(.query-card) {
    margin-bottom: 0 !important;
  }
}

/*
 * 左缘 = 卡片内边距 16 + label 72 + label 右间距 8 + 控件 220 + 间距 12
 * 右缘预留操作区宽度，避免与查询/重置重叠
 */
.search-tip {
  position: absolute;
  top: 16px;
  left: 328px;
  right: 320px;
  z-index: 1;
  display: flex;
  align-items: center;
  height: 32px;
  margin: 0;
  color: var(--el-text-color-secondary);
  font-size: 14px;
  line-height: 20px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  pointer-events: none;
}

@media (max-width: 1100px) {
  .search-tip {
    display: none;
  }
}

.result-area {
  margin-top: 16px;
}

.empty-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 200px);
  margin-top: 16px;
  padding: 80px 24px;
  background: #fff;
  border-radius: 8px;
}

.empty-image {
  width: 112px;
  height: 112px;
}

.empty-title {
  margin-top: 20px;
  color: #1f2937;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}

.detail-section {
  margin-bottom: 16px;

  &:last-child {
    margin-bottom: 0;
  }
}

.section-title {
  position: relative;
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 12px;
  padding-left: 10px;
  color: #1f2937;
  font-size: 16px;
  font-weight: 600;

  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 3px;
    height: 14px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

.section-sub-title {
  font-size: 16px;
  font-weight: normal;
}

.info-panel {
  padding: 20px 24px;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
}

.info-panel--table {
  padding-bottom: 12px;
}

.info-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px 24px;
}

.info-row--wrap {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.info-row--cols-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.info-item {
  display: flex;
  align-items: flex-start;
  min-height: 32px;
  line-height: 22px;
}

.info-label {
  flex-shrink: 0;
  color: var(--form-label-color);
  font-size: 14px;
  white-space: nowrap;
}

.info-value {
  flex: 1;
  color: var(--table-body-text-color);
  font-size: 14px;
  word-break: break-all;
}

.info-table {
  color: var(--table-body-text-color);
  font-size: 14px;

  :deep(.el-table__header-wrapper th) {
    color: var(--table-header-text-color);
    background: var(--table-header-bg);
  }

  :deep(.el-table__inner-wrapper::before) {
    height: 0;
  }
}

@media (max-width: 1200px) {
  .info-row,
  .info-row--wrap,
  .info-row--cols-3 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .info-row,
  .info-row--wrap,
  .info-row--cols-3 {
    grid-template-columns: 1fr;
  }
}
</style>
