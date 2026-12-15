<!--
  标题：         DigitalContractDetail.vue
  功能：         数字合约详情组件
  说明：         展示数字合约的完整信息,包括合约基本信息、参与方与标的物、行为类策略、约束类策略
  修改记录：     2026-10-13 约束类策略交付方式 value 使用字典 delivery_type 转换展示
  
  属性说明：
  @param {string} contractNo - 合约标识（必填）
  @param {boolean} showBackBar - 是否显示返回栏（可选，默认 true）
  
  插槽说明：
  @slot actions - 自定义操作按钮区域
  
  事件说明：
  @emit back - 点击返回按钮时触发
  @emit load-success - 数据加载成功时触发，参数：合约数据
  @emit load-error - 数据加载失败时触发，参数：错误信息
  
  使用示例：
  <DigitalContractDetail 
    :contractNo="contractNo"
    @back="handleBack"
    @load-success="handleLoadSuccess"
  />
  
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-08-05
  修改记录：
    - 2026-09-16：空值展示由“-”改为“无”
    - 2026-10-12：右上角新增下载数字合约，按 contractOssId 走 oss/download -yaolei
    - 2026-11-10：yaolei 详情区块包入白底 detail-card，标题条对齐其它详情页
 -->
<template>
  <div class="digital-contract-detail p-2">
    <!-- 返回栏：整栏可点返回；右侧下载按钮 stop 避免误触返回 -->
    <div v-if="showBackBar" class="back-bar" @click="handleBack">
      <div class="back-bar__left">
        <img src="@/assets/images/back.png" alt="返回" />
        <span class="page-title">返回</span>
      </div>
      <el-button type="primary" class="download-btn" :loading="downloading" @click.stop="handleDownloadContract">下载数字合约</el-button>
    </div>
    <div v-else class="back-bar back-bar--actions-only">
      <el-button type="primary" class="download-btn" :loading="downloading" @click="handleDownloadContract">下载数字合约</el-button>
    </div>

    <div class="detail-card">
    <!-- 1. 合约基本信息 -->
    <div class="card-title">合约基本信息</div>
    <div v-loading="loading" class="info-card">
      <div class="info-row">
        <div class="info-item">
          <span class="info-label">合约模板：</span>
          <span class="info-value">{{ getContractTemplate() }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">合约标识：</span>
          <span class="info-value">{{ contractData.contractCode || contractDetail.contractNo || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">合约名称：</span>
          <span class="info-value">{{ contractData.contractName || contractDetail.contractName || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">有效期：</span>
          <span class="info-value">{{ getValidPeriod() }}</span>
        </div>
        <div class="info-item info-item-full contract-description-item">
          <span class="info-label">合约简介：</span>
          <span class="info-value info-value-description">{{ contractData.description || '无' }}</span>
        </div>
      </div>
    </div>

    <!-- 2. 参与方与标的物 -->
    <div class="card-title">参与方与标的物</div>
    <div v-loading="loading" class="info-card">
      <div class="info-row">
        <div class="info-item">
          <span class="info-label">买方：</span>
          <span class="info-value">{{ contractData.parties?.buyer || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">买方连接器：</span>
          <span class="info-value">{{ contractData.buyerConnectorCode || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">卖方：</span>
          <span class="info-value">{{ contractData.parties?.seller || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">卖方连接器：</span>
          <span class="info-value">{{ contractData.sellerConnectorCode || '无' }}</span>
        </div>
        <div class="info-item info-item-full">
          <span class="info-label">关联数据产品：</span>
          <span class="info-value">{{ getProductInfo() }}</span>
        </div>
      </div>
    </div>

    <!-- 3. 行为类策略 -->
    <div class="card-title">行为类策略</div>
    <div v-loading="loading" class="info-card">
      <div class="info-row behavior-policy-row">
        <!-- 允许策略 -->
        <div class="behavior-policy-item">
          <div class="policy-title">允许策略</div>
          <div class="policy-tags">
            <div v-for="behavior in contractData.authorizedBehaviors?.permitActions" :key="behavior" class="policy-tag policy-tag-permit">
              {{ getBehaviorText(behavior) }}
            </div>
            <span v-if="!contractData.authorizedBehaviors?.permitActions || contractData.authorizedBehaviors.permitActions.length === 0"> - </span>
          </div>
        </div>

        <!-- 禁止策略 -->
        <div class="behavior-policy-item">
          <div class="policy-title">禁止策略</div>
          <div class="policy-tags">
            <div v-for="behavior in contractData.authorizedBehaviors?.prohibitActions" :key="behavior" class="policy-tag policy-tag-prohibit">
              {{ getBehaviorText(behavior) }}
            </div>
            <span v-if="!contractData.authorizedBehaviors?.prohibitActions || contractData.authorizedBehaviors.prohibitActions.length === 0">
              -
            </span>
          </div>
        </div>

        <!-- 义务策略 -->
        <div class="behavior-policy-item">
          <div class="policy-title">义务策略</div>
          <div class="policy-tags">
            <div v-for="behavior in contractData.authorizedBehaviors?.obligationActions" :key="behavior" class="policy-tag policy-tag-obligation">
              {{ getBehaviorText(behavior) }}
            </div>
            <span v-if="!contractData.authorizedBehaviors?.obligationActions || contractData.authorizedBehaviors.obligationActions.length === 0">
              -
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. 约束类策略 -->
    <div class="card-title">约束类策略</div>
    <div v-loading="loading" class="info-card">
      <!-- 允许策略约束 -->
      <div v-if="hasPermitConstraints()" class="constraint-section">
        <div class="constraint-section-title permit-title">允许策略约束</div>
        <el-table :data="getPermitConstraintsList()" class="constraint-table" border stripe>
          <el-table-column prop="name" label="约束名称" width="200" show-overflow-tooltip />
          <el-table-column prop="operator" label="操作符" width="150" show-overflow-tooltip />
          <el-table-column prop="value" label="值" min-width="300" show-overflow-tooltip />
        </el-table>
      </div>

      <!-- 禁止策略约束 -->
      <div v-if="hasProhibitConstraints()" class="constraint-section">
        <div class="constraint-section-title prohibit-title">禁止策略约束</div>
        <el-table :data="getProhibitConstraintsList()" class="constraint-table" border stripe>
          <el-table-column prop="name" label="约束名称" width="200" show-overflow-tooltip />
          <el-table-column prop="operator" label="操作符" width="150" show-overflow-tooltip />
          <el-table-column prop="value" label="值" min-width="300" show-overflow-tooltip />
        </el-table>
      </div>

      <!-- 义务策略约束 -->
      <div v-if="hasObligationConstraints()" class="constraint-section">
        <div class="constraint-section-title obligation-title">义务策略约束</div>
        <el-table :data="getObligationConstraintsList()" class="constraint-table" border stripe>
          <el-table-column prop="name" label="约束名称" width="200" show-overflow-tooltip />
          <el-table-column prop="operator" label="操作符" width="150" show-overflow-tooltip />
          <el-table-column prop="value" label="值" min-width="300" show-overflow-tooltip />
        </el-table>
      </div>

      <!-- 空状态 -->
      <div v-if="!hasPermitConstraints() && !hasProhibitConstraints() && !hasObligationConstraints()" class="empty-constraint">暂无约束条件</div>
    </div>

    <!-- 自定义操作区域 -->
    <slot name="actions"></slot>
    </div>
  </div>
</template>

<script setup lang="ts" name="DigitalContractDetail">
import { ref, reactive, onMounted, watch, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { getContractByNo } from '@/api/digitalContract';
import type { TraderOrderContractVo, Constraint } from '@/api/digitalContract/types';
import { useLoading } from '@/composables/useLoading';
import { getDictLabel } from '@/utils/dict';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 交付方式字典，约束 delivery_method 的 value 展示用 */
const { delivery_type } = toRefs<any>(proxy?.useDict('delivery_type'));
const downloading = ref(false);

// Props 定义
interface Props {
  contractNo: string; // 合约标识（必填）
  showBackBar?: boolean; // 是否显示返回栏（可选，默认 true）
}

const props = withDefaults(defineProps<Props>(), {
  showBackBar: true
});

// Emit 定义
interface Emits {
  (e: 'back'): void;
  (e: 'load-success', data: TraderOrderContractVo): void;
  (e: 'load-error', error: any): void;
}

const emit = defineEmits<Emits>();

const { loading, withLoading } = useLoading();

// 合约详情数据（API 响应）
const contractDetail = ref<TraderOrderContractVo>({});

// 解析后的合约JSON数据
const contractData = reactive<{
  contractNo: string;
  contractName: string;
  contractStatus: string;
  negotiateChannel: string;
  version: string;
  filingTime: string;
  templateName: string;
  orderNo: string;
  parties: Record<string, string>;
  terms: Record<string, string>;
  authorizedBehaviors: {
    permitActions: string[];
    prohibitActions: string[];
    obligationActions: string[];
  };
  restraintConditions: {
    permitConstraints: Constraint[];
    prohibitConstraints: Constraint[];
    obligationConstraints: Constraint[];
  };
  signatures: any[];
  [key: string]: any;
}>({
  contractNo: '',
  contractName: '',
  contractStatus: '',
  negotiateChannel: '',
  version: '',
  filingTime: '',
  templateName: '',
  orderNo: '',
  parties: {
    buyer: '',
    seller: ''
  },
  terms: {
    subject: '',
    validStartTime: '',
    validEndTime: ''
  },
  authorizedBehaviors: {
    permitActions: [],
    prohibitActions: [],
    obligationActions: []
  },
  restraintConditions: {
    permitConstraints: [] as Constraint[],
    prohibitConstraints: [] as Constraint[],
    obligationConstraints: [] as Constraint[]
  },
  signatures: []
});

// 行为类型映射（支持中英文）
const behaviorMap: Record<string, string> = {
  // 英文
  download: '下载',
  process_raw: '原始数据加工',
  compute: '计算',
  process: '加工',
  joint_develop: '联合开发',
  result_download: '结果下载',
  access: '访问',
  secondary_auth: '二次认证',
  // 中文（直接返回）
  下载: '下载',
  加工: '加工',
  计算: '计算',
  处理: '处理',
  联合开发: '联合开发',
  结果下载: '结果下载',
  访问: '访问',
  使用通知: '使用通知'
};

// 约束类型映射
const constraintMap: Record<string, string> = {
  time_range: '时间范围',
  use_count: '使用次数',
  delivery_connector: '交付连接器',
  use_connector: '使用连接器',
  runtime_env: '运行环境',
  delivery_method: '交付方式'
};

/**
 * 转换后端扁平结构为前端嵌套结构
 * @description 后端返回的 contractJson 是扁平结构，需要转换为前端期望的嵌套对象结构
 * @param source 后端返回的扁平数据
 * @returns 转换后的嵌套结构
 */
const transformContractData = (source: any) => {
  if (!source || typeof source !== 'object') {
    return {};
  }

  // 解析行为字段（JSON 字符串格式）
  const parseJsonArray = (value: string | any[]): string[] => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return [];
      }
    }
    return [];
  };

  // 解析约束字段，兼容数组和 JSON 字符串格式
  const parseConstraintArray = (value: unknown): Constraint[] => {
    let parsed = value;
    if (typeof value === 'string') {
      try {
        parsed = JSON.parse(value);
      } catch {
        return [];
      }
    }
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is Constraint => item && typeof item === 'object' && typeof item.constraint === 'string');
  };

  // 兼容历史合约中使用的扁平约束字段
  const parseLegacyConstraints = (constraints: Record<string, any> | undefined): Constraint[] => {
    if (!constraints || typeof constraints !== 'object' || Array.isArray(constraints)) return [];
    return Object.entries(constraints)
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([constraint, value]) => ({
        constraint,
        operator: inferOperator(constraint),
        value: String(value),
        unit: ''
      }));
  };

  const allowConstraints = parseConstraintArray(source.allowConstraints);
  const denyConstraints = parseConstraintArray(source.denyConstraints || source.prohibitConstraints);
  const dutyConstraints = parseConstraintArray(source.dutyConstraints);

  return {
    // 基本信息
    contractCode: source.contractCode || source.contractNo,
    contractName: source.contractName,
    contractStatus: source.status || source.contractStatus,
    negotiateChannel: source.negotiateChannel,
    version: source.version,
    filingTime: source.filingTime,
    templateName: source.templateName,
    orderNo: source.orderNo,
    description: source.description || '',

    // 参与方信息（转换为嵌套对象）
    parties: {
      buyer: source.buyer || '',
      buyerIdentityCode: source.buyerIdentityCode || '',
      seller: source.seller || '',
      sellerIdentityCode: source.sellerIdentityCode || ''
    },

    // 合约条款（转换为嵌套对象）
    terms: {
      subject: source.productName || '',
      validStartTime: source.validStartTime || '',
      validEndTime: source.validEndTime || ''
    },

    // 授权行为（转换为嵌套对象）
    authorizedBehaviors: {
      permitActions: parseJsonArray(source.allowBehaviors || source.permitActions || []),
      prohibitActions: parseJsonArray(source.denyBehaviors || source.prohibitActions || []),
      obligationActions: parseJsonArray(source.dutyBehaviors || source.obligationActions || [])
    },

    // 约束条件按允许、禁止、义务三类分别保留后端数组
    restraintConditions: {
      permitConstraints: allowConstraints.length
        ? allowConstraints
        : parseLegacyConstraints({
            timeRange: source.validStartTime && source.validEndTime ? `${source.validStartTime} ~ ${source.validEndTime}` : '',
            usageFrequency: source.usageFrequency,
            usageConnector: source.buyerConnector,
            runtimeEnv: source.runtimeEnv,
            deliveryMethod: source.deliveryMethod
          }),
      prohibitConstraints: denyConstraints.length ? denyConstraints : parseLegacyConstraints(source.prohibitConstraints),
      obligationConstraints: dutyConstraints.length ? dutyConstraints : parseLegacyConstraints(source.obligationConstraints)
    },

    // 连接器信息（扁平字段，保留供显示使用）
    buyerConnector: source.buyerConnector || '',
    buyerConnectorCode: source.buyerConnectorCode || '',
    sellerConnector: source.sellerConnector || '',
    sellerConnectorCode: source.sellerConnectorCode || '',

    // 产品信息
    productCode: source.productCode || '',
    productName: source.productName || '',

    // 策略实例
    policyInstanceCode: source.policyInstanceCode || ''
  };
};

// 获取合约详情
const fetchContractDetail = async () => {
  if (!props.contractNo) {
    ElMessage.error('合约标识不能为空');
    return;
  }

  await withLoading(async () => {
    try {
      const res = await getContractByNo(props.contractNo);
      contractDetail.value = res.data || res;

      // 解析 contractJson 字段
      if (contractDetail.value.contractJson) {
        try {
          const jsonData = JSON.parse(contractDetail.value.contractJson);

          // 将后端扁平结构转换为前端嵌套结构
          const transformedData = transformContractData(jsonData);

          // 合并到 contractData
          Object.assign(contractData, transformedData);

          emit('load-success', contractDetail.value);
        } catch (err) {
          console.error('解析合约JSON失败:', err);
          ElMessage.error('解析合约数据失败');
          emit('load-error', err);
        }
      } else {
        emit('load-success', contractDetail.value);
      }
    } catch (err) {
      console.error('获取合约详情失败:', err);
      ElMessage.error('获取合约详情失败');
      emit('load-error', err);
    }
  }, '加载合约详情...');
};

// 获取合约模板
const getContractTemplate = () => {
  // 优先使用 templateName
  if (contractData.templateName) {
    return contractData.templateName;
  }
  // 根据合约版本判断模板类型
  if (contractData.version) {
    return `文件传输（${contractData.version}）`;
  }
  return '无';
};

// 获取有效期
const getValidPeriod = () => {
  // 优先从 terms 中获取
  const startTime = contractData.terms?.validStartTime || contractDetail.value.validStartTime;
  const endTime = contractData.terms?.validEndTime || contractDetail.value.validEndTime;
  if (startTime && endTime) {
    return `${startTime} ~ ${endTime}`;
  }
  if (startTime || endTime) {
    return `${startTime || '无'} ~ ${endTime || '无'}`;
  }
  return '无';
};

// 获取产品信息
const getProductInfo = () => {
  // 从 terms.subject 获取产品名称
  const productName = contractData.terms?.subject;
  if (productName) {
    return productName;
  }
  return '无';
};

// 获取行为文本
const getBehaviorText = (behavior: string) => {
  return behaviorMap[behavior] || behavior;
};

// 约束名称映射
const constraintNameMap: Record<string, string> = {
  time_range: '时间范围',
  use_count: '使用次数',
  delivery_connector: '交付连接器',
  use_connector: '使用连接器',
  runtime_env: '运行环境',
  delivery_method: '交付方式',
  // 兼容历史扁平字段
  timeRange: '时间范围',
  usageFrequency: '使用频次',
  usageConnector: '使用连接器',
  runtimeEnv: '运行环境',
  deliveryMethod: '交付方式'
};

// 操作符映射
const operatorMap: Record<string, string> = {
  eq: '等于',
  ne: '不等于',
  gt: '大于',
  lt: '小于',
  ge: '大于等于',
  le: '小于等于',
  between: '区间'
};

// 根据约束类型推断操作符（仅用于兼容历史扁平字段）
const inferOperator = (constraintKey: string): string => {
  if (constraintKey === 'timeRange') return 'between';
  if (constraintKey === 'usageFrequency') return 'le';
  return 'eq';
};

// 获取操作符文本
const getOperatorText = (operatorCode: string): string => {
  return operatorMap[operatorCode] || operatorCode;
};

/**
 * 约束值展示：交付方式走字典 delivery_type，其余原样（有 unit 则拼接）
 */
const formatConstraintValue = (item: Constraint) => {
  let displayValue = item.value == null ? '' : String(item.value);

  if (item.constraint === 'delivery_method' || item.constraint === 'deliveryMethod') {
    const options = (delivery_type.value || []) as { value: string; label: string }[];
    displayValue = getDictLabel(displayValue, options);
    // 未命中时再按两位补零匹配（兼容字典 value 为 "01" / "1"）
    if (displayValue === String(item.value ?? '') && item.value != null && item.value !== '') {
      displayValue = getDictLabel(String(item.value).padStart(2, '0'), options);
    }
  }

  if (item.unit) {
    return `${displayValue} ${item.unit}`;
  }
  return displayValue;
};

const getConstraintList = (constraints: Constraint[] | undefined) => {
  if (!Array.isArray(constraints)) return [];
  return constraints.map((item) => ({
    name: constraintMap[item.constraint] || constraintNameMap[item.constraint] || item.constraint,
    operator: getOperatorText(item.operator),
    value: formatConstraintValue(item)
  }));
};

// 判断是否有允许策略约束
const hasPermitConstraints = () => {
  return contractData.restraintConditions?.permitConstraints?.length > 0;
};

// 判断是否有禁止策略约束
const hasProhibitConstraints = () => {
  return contractData.restraintConditions?.prohibitConstraints?.length > 0;
};

// 判断是否有义务策略约束
const hasObligationConstraints = () => {
  return contractData.restraintConditions?.obligationConstraints?.length > 0;
};

// 获取允许策略约束列表（转换为表格数据）
const getPermitConstraintsList = () => {
  return getConstraintList(contractData.restraintConditions?.permitConstraints);
};

// 获取禁止策略约束列表（转换为表格数据）
const getProhibitConstraintsList = () => {
  return getConstraintList(contractData.restraintConditions?.prohibitConstraints);
};

// 获取义务策略约束列表（转换为表格数据）
const getObligationConstraintsList = () => {
  return getConstraintList(contractData.restraintConditions?.obligationConstraints);
};

// 返回按钮点击事件
const handleBack = () => {
  emit('back');
};

/** 用 contractName 作为下载文件名，后缀取原 fileName 或默认 .pdf */
const buildContractDownloadName = () => {
  const rawName = contractData.contractName || contractDetail.value.contractName || contractDetail.value.contractNo || '数字合约';
  const baseName = String(rawName)
    .trim()
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ');
  const sourceFileName = String(contractDetail.value.fileName || '');
  const extMatch = sourceFileName.match(/(\.[a-zA-Z0-9]+)$/);
  const ext = extMatch?.[1] || '.pdf';
  if (baseName.toLowerCase().endsWith(ext.toLowerCase())) {
    return baseName;
  }
  return `${baseName}${ext}`;
};

/** 下载数字合约：取详情接口 contractOssId，走 /resource/oss/download/{ossId} */
const handleDownloadContract = async () => {
  const ossId = contractDetail.value.contractOssId;
  if (ossId == null || String(ossId).trim() === '') {
    ElMessage.warning('暂无可下载的数字合约文件');
    return;
  }
  if (downloading.value) return;
  downloading.value = true;
  try {
    await (proxy as any)?.$download?.oss?.(ossId, buildContractDownloadName());
  } catch (error) {
    console.error('下载数字合约失败:', error);
    ElMessage.error('下载失败，请稍后重试');
  } finally {
    downloading.value = false;
  }
};

// 监听 contractNo 变化，重新加载数据
watch(
  () => props.contractNo,
  (newVal) => {
    if (newVal) {
      fetchContractDetail();
    }
  }
);

// 组件挂载时加载数据
onMounted(() => {
  fetchContractDetail();
});
</script>

<style scoped lang="scss">
.digital-contract-detail {
  // padding 由 p-2 类提供
}

.back-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  height: 56px;
  margin-bottom: 12px;
  padding: 0 20px;
  box-sizing: border-box;
  background: #ffffff;
  border-radius: 8px;
  cursor: pointer;

  &--actions-only {
    justify-content: flex-end;
    cursor: default;
  }

  &__left {
    display: flex;
    align-items: center;
    min-width: 0;
  }

  img {
    width: 24px;
    height: 24px;
    margin-right: 8px;
  }

  .page-title {
    font-size: 16px;
    color: #333333;
    font-weight: normal;
  }
}

.download-btn {
  flex-shrink: 0;
  height: 36px;
  padding: 0 16px;
  border-radius: 4px;
}

/* 与其它详情页一致：白底容器 + 浅灰标题条 */
.detail-card {
  background: #ffffff;
  border-radius: 4px;
  overflow: hidden;
  padding: 16px;
  box-sizing: border-box;
}

.card-title {
  position: relative;
  margin: 0;
  padding: 16px 20px 16px 30px;
  color: #333333;
  font-size: 18px;
  font-weight: 600;
  line-height: 24px;
  background: #fafafa;

  &::before {
    position: absolute;
    top: 50%;
    left: 16px;
    width: 3px;
    height: 16px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }

  .card-subtitle {
    font-size: 14px;
    color: #666666;
    font-weight: normal;
    margin-left: 8px;
  }
}

.info-card {
  margin: 0;
  padding: 24px 16px 32px;
  box-sizing: border-box;
  background: transparent;
  border-radius: 0;

  .info-row {
    display: flex;
    flex-wrap: wrap;
    gap: 36px 12px;
  }

  .info-item {
    flex: 0 0 calc(25% - 12px);
    min-width: 200px;
    display: flex;
    align-items: center;

    &.info-item-full {
      flex: 0 0 100%;
    }

    &.info-item-three {
      flex: 0 0 calc(33.33% - 12px);
    }

    .info-label {
      font-size: 14px;
      color: #262626;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .info-value {
      font-size: 14px;
      color: #262626;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;

      &.info-value-description {
        flex: 1;
        min-width: 0;
        overflow: visible;
        text-overflow: clip;
        white-space: normal;
        line-height: 22px;
        word-break: break-word;
      }

      &.amount {
        color: #177fff;
        font-weight: 600;
      }
    }

    &.contract-description-item {
      display: block;
      line-height: 24px;
      word-break: break-all;

      .info-value-description {
        display: inline;
        white-space: normal;
        overflow-wrap: anywhere;
        word-break: break-all;
        line-height: 24px;
      }
    }
  }
}

.info-link {
  font-size: 14px;
  color: #177fff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    text-decoration: underline;
  }

  &.file-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: calc(100% - 120px);
  }
}

// 行为类策略：三列均分通栏宽度
.behavior-policy-row {
  flex-wrap: nowrap;
  gap: 12px;
}

.behavior-policy-item {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;

  .policy-title {
    font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30';
    font-weight: normal;
    font-size: 14px;
    color: #404040;
    line-height: 25px;
    text-align: left;
    font-style: normal;
    text-transform: none;
  }

  .policy-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: flex-start;

    span {
      font-size: 14px;
      color: #999999;
    }
  }

  .policy-tag {
    box-sizing: border-box;
    height: auto;
    padding: 5px 16px;
    border-radius: 4px;
    font-size: 14px;
    line-height: 1.4;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    white-space: nowrap;

    &.policy-tag-permit {
      background: rgba(23, 127, 255, 0.1);
      color: #177fff;
    }

    &.policy-tag-prohibit {
      background: rgba(216, 52, 55, 0.1);
      color: #d83437;
    }

    &.policy-tag-obligation {
      font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30';
      font-weight: normal;
      color: #00de0f;
      background: rgba(0, 222, 15, 0.1);
    }
  }
}

// 约束类策略样式
.constraint-section {
  margin-top: 24px;

  &:first-child {
    margin-top: 0;
  }

  .constraint-section-title {
    width: 102px;
    height: 32px;
    border-radius: 16px 16px 16px 16px;
    font-size: 14px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 12px;

    &.permit-title {
      background: rgba(23, 127, 255, 0.1);
      color: #177fff;
    }

    &.prohibit-title {
      background: rgba(216, 52, 55, 0.1);
      color: #d83437;
    }

    &.obligation-title {
      background: rgba(0, 222, 15, 0.1);
      color: #00de0f;
    }
  }

  .constraint-table {
    font-size: 13px;
    color: #334155;

    :deep(.el-table__header-wrapper th) {
      height: 44px;
      color: #111827;
      font-weight: 600;
      background: #f0f0f0;
    }

    :deep(.el-table__row) {
      height: 48px;
    }

    :deep(.el-table__row:nth-child(even)) {
      background: #fafafa;
    }

    :deep(.el-table__cell) {
      padding-top: 10px;
      padding-bottom: 10px;
    }
  }
}

.empty-constraint {
  text-align: center;
  padding: 40px 0;
  color: #999999;
  font-size: 14px;
}
</style>
