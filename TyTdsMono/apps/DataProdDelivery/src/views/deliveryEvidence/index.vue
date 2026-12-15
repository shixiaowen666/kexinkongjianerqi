<!--
  标题：         deliveryEvidence/index.vue
  功能：         交付存证列表
  说明：         数据产品交付平台-交付存证；对接 depositOrder 真实接口
  当前版本：     2.4
  创建信息：     Created by 郭旭东 on 2026-08-03
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-21
  修改内容：      联调列表/详情/下载；字段对齐后端 VO
  修改人：        郭旭东
  修改时间：      2026-08-21
  修改内容：      按蓝湖优化查询区与列表字段
  修改人：        郭旭东
  修改时间：      2026-08-26
  修改内容：      按原型对齐：处理中橙色、失败可重新上链；哈希仅蓝色文案
  修改人：        郭旭东
  修改时间：      2026-09-10
  修改内容：      存证状态改用 @/utils/statusTone + list-status-tone 全局样式
  修改人：        郭旭东
  修改时间：      2026-09-10
  修改内容：      数字合约标识点击跳转数字合约详情（对齐交易平台）
  修改人：        郭旭东
  修改时间：      2026-09-16
  修改内容：      空值兜底兼容接口返回的“-”/“--”
  修改人：        郭旭东
  修改时间：      2026-09-15
  修改内容：      重新上链入参改为 evOrderId
    -  2026-09-15：空值展示由“-”改为“无”
  修改人：        沈鑫
  修改时间：      2026-11-16
  修改内容：      存证状态列改用字典 ev_cert_status 渲染（dict-tag），移除 statusTone 五色体系
-->
<template>
  <div class="list-page">
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      actions-inline
      :actions-col-span="6"
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="handleReset"
    />

    <PageDataTable
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      row-key="evOrderId"
      table-class="evidence-table"
      @pagination="handlePagination"
    >
      <template #contractNo="{ row }">
        <el-button
          v-if="(row as DeliveryEvidenceVO).contractNo"
          link
          type="primary"
          class="link-cell"
          @click="handleViewContract(row as DeliveryEvidenceVO)"
        >
          {{ (row as DeliveryEvidenceVO).contractNo }}
        </el-button>
        <span v-else>无</span>
      </template>

      <template #chainHash="{ row }">
        <span v-if="(row as DeliveryEvidenceVO).chainHash" class="link-text" :title="(row as DeliveryEvidenceVO).chainHash">
          {{ (row as DeliveryEvidenceVO).chainHash }}
        </span>
        <span v-else>无</span>
      </template>

      <template #evCertStatus="{ row }">
        <dict-tag :options="ev_cert_status" :value="row.evCertStatus" />
      </template>

      <template #actions="{ row }">
        <el-button link type="primary" @click="handleViewPackage(row as DeliveryEvidenceVO)">详情</el-button>
        <el-button v-if="canDownloadPackage(row as DeliveryEvidenceVO)" link type="primary" @click="handleDownloadPackage(row as DeliveryEvidenceVO)">
          下载存证包
        </el-button>
        <el-button v-if="canReChain(row as DeliveryEvidenceVO)" link type="primary" @click="handleReChain(row as DeliveryEvidenceVO)">
          重新上链
        </el-button>
      </template>
    </PageDataTable>

    <EvidencePackageDialog ref="packageDialogRef" />
  </div>
</template>

<script lang="ts" setup name="DeliveryEvidence">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageQueryFieldConfig } from '@trustspace/components';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { downloadDeliveryEvidencePackage, listDeliveryEvidence, reChainDeliveryEvidence } from '@/api/deliveryEvidence';
import type { DeliveryEvidenceQuery, DeliveryEvidenceVO } from '@/api/deliveryEvidence/types';
import { useIndustryCategoryQueryField } from '@/utils/useIndustryCategoryQueryField';
import { blobValidate } from '@/utils/ruoyi';
import FileSaver from 'file-saver';
import EvidencePackageDialog from './components/evidencePackageDialog.vue';

/** 表单查询模型（含日期范围 / 行业级联路径，提交前再拆） */
interface DeliveryEvidenceFormQuery extends DeliveryEvidenceQuery {
  evidenceTimeRange?: string[] | null;
  industryPath?: string[] | null;
}

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ev_cert_status } = toRefs<any>(proxy?.useDict('ev_cert_status'));

const {
  queryField: industryQueryField,
  getQueryValue: getIndustryQueryValue,
  getDisplayValue: getIndustryDisplayValue
} = useIndustryCategoryQueryField('industryPath', {
  label: '行业分类',
  placeholder: '请选择行业分类',
  row: 1,
  span: 6,
  maxLevel: 1
});

const DELIVERY_METHOD_OPTIONS = [
  { label: '文件交付', value: '01' },
  { label: '数据流交付', value: '02' },
  { label: 'API交付', value: '03' }
];

const DELIVERY_METHOD_LABEL: Record<string, string> = {
  '01': '文件交付',
  '02': '数据流交付',
  '03': 'API交付'
};

const loading = ref(false);
const total = ref(0);
const tableList = ref<DeliveryEvidenceVO[]>([]);
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const packageDialogRef = ref<InstanceType<typeof EvidencePackageDialog>>();

const initQuery = (): DeliveryEvidenceFormQuery => ({
  certNo: '',
  orderId: '',
  productName: '',
  industryPath: null,
  sellerCompanyName: '',
  buyerName: '',
  deliveryMethod: '',
  evCertStatus: '',
  evidenceTimeRange: null,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<DeliveryEvidenceFormQuery>(initQuery());

const dictOptions = (dictRef: { value?: Array<{ label: string; value: string }> }) =>
  (dictRef.value || []).map((item) => ({ label: item.label, value: item.value }));

/**
 * 原型查询区：
 * 行1 存证凭证号/订单编号/数据产品名称/行业分类
 * 行2 提供方/使用方/交付方式/存证状态
 * 行3 存证时间 + 重置/查询
 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'certNo', label: '存证凭证号', type: 'input', placeholder: '请输入存证凭证号', row: 1, span: 6 },
  { prop: 'orderId', label: '订单编号', type: 'input', placeholder: '请输入订单编号', row: 1, span: 6 },
  { prop: 'productName', label: '数据产品名称', type: 'input', placeholder: '请输入数据产品名称', row: 1, span: 6 },
  industryQueryField.value,
  { prop: 'sellerCompanyName', label: '提供方', type: 'input', placeholder: '请输入提供方', row: 2, span: 6 },
  { prop: 'buyerName', label: '使用方', type: 'input', placeholder: '请输入使用方', row: 2, span: 6 },
  {
    prop: 'deliveryMethod',
    label: '交付方式',
    type: 'select',
    options: DELIVERY_METHOD_OPTIONS,
    placeholder: '请选择交付方式',
    row: 2,
    span: 6
  },
  {
    prop: 'evCertStatus',
    label: '存证状态',
    type: 'select',
    options: dictOptions(ev_cert_status),
    placeholder: '请选择状态',
    row: 2,
    span: 6
  },
  {
    prop: 'evidenceTimeRange',
    label: '存证时间',
    type: 'daterange',
    row: 3,
    span: 6,
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 空值（含接口占位 - / --）统一展示为「无」 */
const emptyCell = (value: unknown) => {
  if (value == null || value === '') return '无';
  const text = String(value).trim();
  if (!text || text === '-' || text === '--') return '无';
  return text;
};

/**
 * 原型列表列：
 * 存证凭证号/订单编号/数据产品名称/行业分类/提供方/使用方/
 * 数字合约标识/交付方式/存证包联合哈希/存证状态/存证时间/操作
 */
const tableColumns = computed<PageTableColumn[]>(() => [
  { prop: 'certNo', label: '存证凭证号', minWidth: 160, fixed: 'left', showOverflowTooltip: true, formatter: (v) => emptyCell(v) },
  { prop: 'orderId', label: '订单编号', minWidth: 160, showOverflowTooltip: true, formatter: (v) => emptyCell(v) },
  { prop: 'productName', label: '数据产品名称', minWidth: 140, showOverflowTooltip: true, formatter: (v) => emptyCell(v) },
  {
    prop: 'industryCatName',
    label: '行业分类',
    minWidth: 120,
    showOverflowTooltip: true,
    formatter: (_value, row) =>
      emptyCell(
        (row as DeliveryEvidenceVO).industryCatName ||
          getIndustryDisplayValue((row as DeliveryEvidenceVO).industryCatCode) ||
          (row as DeliveryEvidenceVO).industryCatCode
      )
  },
  { prop: 'sellerCompanyName', label: '提供方', minWidth: 160, showOverflowTooltip: true, formatter: (v) => emptyCell(v) },
  { prop: 'buyerName', label: '使用方', minWidth: 160, showOverflowTooltip: true, formatter: (v) => emptyCell(v) },
  { prop: 'contractNo', label: '数字合约标识', minWidth: 160, showOverflowTooltip: true, slot: 'contractNo' },
  {
    prop: 'deliveryMethod',
    label: '交付方式',
    minWidth: 110,
    formatter: (value) => emptyCell(DELIVERY_METHOD_LABEL[String(value)] || value)
  },
  { prop: 'chainHash', label: '存证包联合哈希', minWidth: 200, showOverflowTooltip: true, slot: 'chainHash' },
  {
    prop: 'evCertStatus',
    label: '存证状态',
    minWidth: 120,
    slot: 'evCertStatus'
  },
  { prop: 'chainTime', label: '存证时间', minWidth: 168, formatter: (v) => emptyCell(v) },
  { label: '操作', width: 220, fixed: 'right', slot: 'actions' }
]);

/**
 * 组装接口查询参数（日期范围 / 行业分类拆分，空串剔除）
 */
const buildQueryParams = (): DeliveryEvidenceQuery => {
  const { evidenceTimeRange, industryPath, ...rest } = queryParams;
  const params: DeliveryEvidenceQuery = {
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };

  Object.entries(rest).forEach(([key, value]) => {
    if (key === 'pageNum' || key === 'pageSize') return;
    if (value === '' || value == null) return;
    (params as any)[key] = value;
  });

  const industryValue = getIndustryQueryValue(industryPath);
  if (industryValue) {
    params.industryCatCode = industryValue;
  }

  if (evidenceTimeRange?.length === 2) {
    params.beginCreateTime = evidenceTimeRange[0];
    params.endCreateTime = evidenceTimeRange[1];
  }

  return params;
};

/** 加载列表 */
const loadListData = async () => {
  loading.value = true;
  try {
    const res = await listDeliveryEvidence(buildQueryParams());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } catch {
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleQuery = () => {
  queryParams.pageNum = 1;
  loadListData();
};

const handleReset = () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, initQuery());
  handleQuery();
};

const handlePagination = () => {
  loadListData();
};

/** 已上链：可下载存证包 */
const canDownloadPackage = (row: DeliveryEvidenceVO) => String(row.evCertStatus) === '2';

/** 存证失败：可重新上链 */
const canReChain = (row: DeliveryEvidenceVO) => String(row.evCertStatus) === '3';

const handleViewPackage = (row: DeliveryEvidenceVO) => {
  packageDialogRef.value?.open(row);
};

/** 跳转数字合约详情（对齐交易平台：按 contractNo 打开详情页） */
const handleViewContract = (row: DeliveryEvidenceVO) => {
  const contractNo = String(row.contractNo || '').trim();
  if (!contractNo) {
    ElMessage.warning('未找到关联数字合约');
    return;
  }
  router.push(`/digitalContractDetail/${contractNo}`);
};

/**
 * 下载存证包（列表快捷入口）
 */
const handleDownloadPackage = async (row: DeliveryEvidenceVO) => {
  if (!row.evOrderId) {
    ElMessage.warning('缺少存证订单 ID');
    return;
  }
  try {
    const blob = await downloadDeliveryEvidencePackage({
      evOrderId: row.evOrderId,
      evOrderLogId: row.evOrderLogId,
      orderId: row.orderId
    });
    if (!blobValidate(blob)) {
      const text = await blob.text();
      const rsp = JSON.parse(text);
      ElMessage.error(rsp.msg || '下载失败');
      return;
    }
    FileSaver.saveAs(blob, `存证包_${row.certNo || row.evOrderId}.zip`);
    ElMessage.success('开始下载存证包');
  } catch {
    ElMessage.error('下载存证包失败');
  }
};

/**
 * 重新上链（存证失败）
 */
const handleReChain = async (row: DeliveryEvidenceVO) => {
  const evOrderId = row.evOrderId;
  if (!evOrderId) {
    ElMessage.warning('缺少存证订单 ID，无法重新上链');
    return;
  }
  try {
    await ElMessageBox.confirm('确认重新发起上链操作吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
  } catch {
    return;
  }

  try {
    await reChainDeliveryEvidence(evOrderId);
    ElMessage.success('已发起重新上链');
    loadListData();
  } catch {
    // 错误由请求拦截器统一提示
  }
};

onMounted(() => {
  loadListData();
});
</script>

<style scoped lang="scss">
.link-cell {
  display: inline-block;
  max-width: 100%;
  height: auto;
  padding: 0;
  overflow: hidden;
  font-size: 14px;
  line-height: 22px;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;

  :deep(span) {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: middle;
  }
}

.link-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  color: #177fff;
  font-size: 14px;
  line-height: 22px;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
  cursor: default;
}
</style>
