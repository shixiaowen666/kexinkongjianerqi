<!--
  标题：         DigitalContractDetail.vue
  功能：         数字合约详情组件
  说明：         展示数字合约的完整信息,包括合约基本信息、参与方与标的物、行为类策略、约束类策略
  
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
  
  当前版本：     1.2
  创建信息：     Created by 李杰 on 2026-08-05
  修改记录：
    - 2026-09-10：迁移至数据产品交付平台，供存证等列表跳转使用
    - 2026-11-09 沈鑫：有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；删除本地 getValidPeriod 拼接
 -->
<template>
  <div class="digital-contract-detail p-2">
    <!-- 返回栏：公共 BackBar 统一样式 -->
    <BackBar v-if="showBackBar" @click="handleBack" />

    <!-- 整体白色容器：包裹所有区块（标题条 + 内容） -->
    <div class="detail-wrap">
      <!-- 1. 合约基本信息 -->
      <div v-loading="loading" class="info-card">
        <div class="card-title">合约基本信息</div>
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
            <span class="info-value">{{ contractData.contractName || contractDetail.contractName || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">有效期：</span>
            <!-- 有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
            <span class="info-value">
              <TimeRangeText :start="validStart" :end="validEnd" />
            </span>
          </div>
          <div class="info-item info-item-full">
            <span class="info-label">合约简介：</span>
            <span class="info-value">{{ contractData.description || '-' }}</span>
          </div>
        </div>
      </div>

      <!-- 2. 参与方与标的物 -->
      <div v-loading="loading" class="info-card">
        <div class="card-title">参与方与标的物</div>
        <div class="info-row">
          <div class="info-item">
            <span class="info-label">买方：</span>
            <span class="info-value">{{ contractData.parties?.buyer || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">买方连接器：</span>
            <span class="info-value">{{ contractData.buyerConnector || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">卖方：</span>
            <span class="info-value">{{ contractData.parties?.seller || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">卖方连接器：</span>
            <span class="info-value">{{ contractData.sellerConnector || '-' }}</span>
          </div>
          <div class="info-item info-item-full">
            <span class="info-label">关联数据产品：</span>
            <span class="info-value">{{ getProductInfo() }}</span>
          </div>
        </div>
      </div>

      <!-- 3. 行为类策略 -->
      <div v-loading="loading" class="info-card">
        <div class="card-title">行为类策略</div>
        <div class="info-row info-row--policy">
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
      <div v-loading="loading" class="info-card">
        <div class="card-title">约束类策略</div>
        <!-- 允许策略约束 -->
        <div v-if="hasPermitConstraints()" class="constraint-section">
          <div class="constraint-section-title permit-title">允许策略约束</div>
          <el-table :data="getPermitConstraintsList()" class="constraint-table" border stripe>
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
        <div v-if="!hasPermitConstraints() && !hasObligationConstraints()" class="empty-constraint">暂无约束条件</div>
      </div>

      <!-- 自定义操作区域 -->
      <slot name="actions"></slot>
    </div>
  </div>
</template>

<script setup lang="ts" name="DigitalContractDetail">
import { computed, ref, reactive, onMounted, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { getContractByNo } from '@/api/digitalContract';
import type { TraderOrderContractVo } from '@/api/digitalContract/types';
import { useLoading } from '@/composables/useLoading';
import { BackBar, TimeRangeText } from '@trustspace/components';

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
const contractData = reactive<any>({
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
    permitConstraints: {},
    obligationConstraints: {}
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

    // 约束条件（转换为嵌套对象）
    restraintConditions: {
      permitConstraints: {
        timeRange: source.validStartTime && source.validEndTime ? `${source.validStartTime} ~ ${source.validEndTime}` : '',
        usageFrequency: source.usageFrequency || '',
        usageConnector: source.buyerConnector || '',
        runtimeEnv: source.runtimeEnv || '',
        deliveryMethod: source.deliveryMethod || ''
      },
      obligationConstraints: source.obligationConstraints || {}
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
  return '文件传输';
};

// 有效期起止值（优先从 terms 中获取），交由 TimeRangeText 渲染
const validStart = computed(() => contractData.terms?.validStartTime || contractDetail.value.validStartTime || '');
const validEnd = computed(() => contractData.terms?.validEndTime || contractDetail.value.validEndTime || '');

// 获取产品信息
const getProductInfo = () => {
  // 从 terms.subject 获取产品名称
  const productName = contractData.terms?.subject;
  if (productName) {
    return productName;
  }
  return '-';
};

// 获取行为文本
const getBehaviorText = (behavior: string) => {
  return behaviorMap[behavior] || behavior;
};

// 约束名称映射
const constraintNameMap: Record<string, string> = {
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

// 根据约束类型推断操作符
const inferOperator = (constraintKey: string): string => {
  // 时间范围使用"区间"
  if (constraintKey === 'timeRange') {
    return 'between';
  }
  // 使用频次使用"小于等于"
  if (constraintKey === 'usageFrequency') {
    return 'le';
  }
  // 其他使用"等于"
  return 'eq';
};

// 获取操作符文本
const getOperatorText = (operatorCode: string): string => {
  return operatorMap[operatorCode] || operatorCode;
};

// 判断是否有允许策略约束
const hasPermitConstraints = () => {
  const constraints = contractData.restraintConditions?.permitConstraints;
  if (!constraints) return false;
  return Object.keys(constraints).some((key) => constraints[key]);
};

// 判断是否有义务策略约束
const hasObligationConstraints = () => {
  const constraints = contractData.restraintConditions?.obligationConstraints;
  if (!constraints) return false;
  return Object.keys(constraints).some((key) => constraints[key]);
};

// 获取允许策略约束列表（转换为表格数据）
const getPermitConstraintsList = () => {
  const constraints = contractData.restraintConditions?.permitConstraints;
  if (!constraints) return [];

  const list: Array<{ name: string; operator: string; value: string }> = [];

  // 遍历所有约束字段
  Object.keys(constraints).forEach((key) => {
    const value = constraints[key];
    if (value) {
      const operatorCode = inferOperator(key);
      list.push({
        name: constraintNameMap[key] || key,
        operator: getOperatorText(operatorCode),
        value: value
      });
    }
  });

  return list;
};

// 获取义务策略约束列表（转换为表格数据）
const getObligationConstraintsList = () => {
  const constraints = contractData.restraintConditions?.obligationConstraints;
  if (!constraints) return [];

  const list: Array<{ name: string; operator: string; value: string }> = [];

  // 遍历所有约束字段
  Object.keys(constraints).forEach((key) => {
    const value = constraints[key];
    if (value) {
      const operatorCode = inferOperator(key);
      list.push({
        name: constraintNameMap[key] || key,
        operator: getOperatorText(operatorCode),
        value: value
      });
    }
  });

  return list;
};

// 返回按钮点击事件
const handleBack = () => {
  emit('back');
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
  // 根容器透明，仅提供外层间距；返回栏与下方整体白容器各自独立
  padding: 14px 18px 16px;
}

/* 整体白色容器：包裹所有区块，与上方返回栏之间由 back-bar margin-bottom 留间距 */
.detail-wrap {
  background: #fff;
  border-radius: 8px;
  padding: 18px 14px 22px;

  .info-card:last-child {
    margin-bottom: 0;
  }
}

/* 区块标题对齐统计分析详情 section-title：灰底标题条 + 左侧蓝条 */
.card-title {
  position: relative;
  margin-bottom: 24px;
  padding: 16px 26px;
  font-size: 18px !important;
  color: #333333;
  background: #fafafa;
  border-radius: 8px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: 600 !important;

  &::before {
    position: absolute;
    top: 50%;
    left: 16px;
    width: 3px;
    height: 14px;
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

/* 区块容器：不再独立白卡，融入整体白色容器；仅保留区块间距 */
.info-card {
  padding: 0;
  background: transparent;
  margin-bottom: 18px;
  border-radius: 0;

  /* 内容区对齐统计 info-panel：内边距 10px 12px 4px */
  .info-row {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 26px 48px;
    margin-bottom: 26px;
    padding: 10px 12px 4px;
    align-items: flex-start;
  }

  .info-row:last-child {
    margin-bottom: 0;
  }

  /* 行为类策略、约束类策略内容非网格项：退回块级布局 */
  .info-row--policy {
    display: flex;
    flex-wrap: wrap;
    gap: 36px 12px;
  }

  .info-row--block {
    display: block;
  }

  .info-item {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    min-width: 0;
    overflow: hidden;
    font-size: 14px;
    color: #404040;
    line-height: 24px;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: flex;
    align-items: center;

    &.info-item-full {
      grid-column: 1 / -1;
    }

    &.info-item-three {
      grid-column: span 1;
    }

    .info-label {
      color: #404040;
      font-weight: 400;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .info-value {
      color: #262626;
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;

      &.amount {
        color: #177fff;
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

// 行为类策略样式
.behavior-policy-item {
  flex: 0 0 calc(25% - 12px);
  min-width: 200px;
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
    height: 32px;
    padding: 0 16px;
    border-radius: 16px 16px 16px 16px;
    font-size: 14px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    white-space: nowrap;

    &.policy-tag-permit {
      width: 102px;
      background: rgba(23, 127, 255, 0.1);
      color: #177fff;
    }

    &.policy-tag-prohibit {
      width: 102px;
      background: rgba(216, 52, 55, 0.1);
      color: #d83437;
    }

    &.policy-tag-obligation {
      width: 102px;
      height: 32px;
      font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30';
      font-weight: normal;
      font-size: 14px;
      color: #00de0f;
      line-height: 25px;
      text-align: left;
      background: rgba(0, 222, 15, 0.1);
      border-radius: 16px 16px 16px 16px;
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
