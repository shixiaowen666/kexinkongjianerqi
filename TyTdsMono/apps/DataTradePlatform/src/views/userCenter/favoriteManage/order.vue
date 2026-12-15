<!--
  标题：         index.vue
  功能：         订单页面
  说明：         [补充说明（如使用场景、注意事项等）]
  当前版本：     1.1
  创建信息：     Created by  黄斌斌 on 2026-06-27
  修改记录：
  修改人：        XXX
    -  2026-06-27：[修改内容]
  修改人：        沈鑫
    -  2026-11-09：基本信息「覆盖时间范围」改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），mock 数据拆分起止字段
 -->
<template>
  <div class="product-order">
    <div class="product-order__inner">
      <template v-if="product">
        <!-- 顶部返回栏：公共 BackBar（统一样式，点击逻辑沿用 handleBack） -->
        <BackBar @click="handleBack" />
        <article class="order-header">
          <h1 class="order-header__title">{{ product.name }}</h1>
          <div class="order-header__meta">
            <div class="order-header__company">
              <img class="order-header__company-icon" :src="titleIcon" alt="" />
              <span class="order-header__company-name">{{ product.company }}</span>
            </div>
            <span class="order-header__type">数据产品类型：{{ product.productType }}</span>
          </div>
        </article>

        <section class="order-section">
          <h2 class="order-section__title">订单信息</h2>
          <div class="order-info">
            <div v-for="item in product.orderInfo" :key="item.label" class="order-info__item">
              <span class="order-info__icon" v-html="item.icon" />
              <div class="order-info__text">
                <span class="order-info__label">{{ item.label }}</span>
                <span class="order-info__value">{{ item.value }}</span>
              </div>
            </div>
          </div>
        </section>

        <section class="order-section order-section--purchase">
          <h2 class="order-section__title">购买信息</h2>
          <el-form ref="formRef" :model="form" :rules="rules" label-width="140px" class="purchase-form">
            <el-form-item label="应用行业" prop="industry">
              <el-select v-model="form.industry" placeholder="请选择应用行业" clearable>
                <el-option v-for="item in industryOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
            <el-form-item label="使用目的" prop="purpose">
              <el-input v-model="form.purpose" type="textarea" :rows="4" placeholder="请填写数据使用目的" />
            </el-form-item>
            <el-form-item label="需方连接器标识" prop="connectorId">
              <el-select v-model="form.connectorId" placeholder="请选择需方连接器标识" clearable>
                <el-option v-for="item in connectorOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="使用期限" prop="usagePeriod">
              <el-date-picker
                v-model="form.usagePeriod"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
            <div class="purchase-form__actions">
              <button type="button" class="action-btn action-btn--primary" @click="handleSubmit">提交</button>
              <button type="button" class="action-btn" @click="handleCancel">取消</button>
            </div>
          </el-form>
        </section>

        <section class="order-section">
          <h2 class="order-section__title">基本信息</h2>
          <div class="info-grid">
            <div v-for="(col, colIndex) in product.basicInfo" :key="colIndex" class="info-grid__col">
              <div v-for="item in col" :key="item.label" class="info-row">
                <span class="info-row__label">{{ item.label }}：</span>
                <!-- 覆盖时间范围等时间范围字段：走公共组件 TimeRangeText 统一格式与 tooltip -->
                <span v-if="item.range" class="info-row__value">
                  <TimeRangeText :start="item.range.start" :end="item.range.end" placeholder="无" />
                </span>
                <span v-else class="info-row__value">{{ item.value }}</span>
              </div>
            </div>
          </div>

          <h2 class="order-section__title">入参字段</h2>
          <el-table :data="product.inputFields" class="order-table">
            <el-table-column prop="fieldName" label="字段英文名" min-width="140" />
            <el-table-column prop="paramType" label="参数类型" width="100" align="center" />
            <el-table-column prop="fieldType" label="字段类型" width="120" align="center" />
            <el-table-column prop="fieldCnName" label="字段中文名" min-width="120" align="center" />
            <el-table-column prop="fieldDesc" label="字段描述" min-width="160" align="center" />
          </el-table>

          <h2 class="order-section__title">出参字段</h2>
          <el-table :data="product.outputFields" class="order-table">
            <el-table-column prop="fieldName" label="字段英文名" min-width="140" />
            <el-table-column prop="paramType" label="参数类型" width="100" align="center" />
            <el-table-column prop="fieldType" label="字段类型" width="120" align="center" />
            <el-table-column prop="fieldCnName" label="字段中文名" min-width="120" align="center" />
            <el-table-column prop="fieldDesc" label="字段描述" min-width="160" align="center" />
          </el-table>

          <h2 class="order-section__title">字段配置表</h2>
          <el-table :data="product.fieldConfig" class="order-table">
            <el-table-column prop="fieldName" label="字段信息" min-width="140" />
            <el-table-column prop="allowNull" label="是否允许空值" width="120" align="center" />
            <el-table-column prop="example" label="示例数据" min-width="140" align="center" />
            <el-table-column prop="securityRule" label="安全加工规则" min-width="140" align="center" />
            <el-table-column prop="securityPolicy" label="安全加工策略配置" min-width="160" align="center" />
            <el-table-column prop="sceneRule" label="场景字段规则" min-width="140" align="center" />
          </el-table>

          <h2 class="order-section__title">声明信息</h2>
          <div class="info-grid">
            <div v-for="(col, colIndex) in product.statements" :key="colIndex" class="info-grid__col">
              <div v-for="item in col" :key="item.label" class="info-row">
                <span class="info-row__label">{{ item.label }}：</span>
                <a v-if="item.link" :href="item.link" class="info-row__link">{{ item.value }}</a>
                <span v-else class="info-row__value">{{ item.value }}</span>
              </div>
            </div>
          </div>

          <div class="order-section__head">
            <h2 class="order-section__title" style="margin-top: 12px">评价信息</h2>
            <button type="button" class="order-section__more" @click="handleViewAllReviews">查看全部</button>
          </div>
          <div class="review-list">
            <article v-for="review in product.reviews" :key="review.id" class="review-item">
              <img class="review-item__avatar" :src="review.avatar" :alt="review.userName" />
              <div class="review-item__body">
                <div class="review-item__head">
                  <span class="review-item__name">{{ review.userName }}</span>
                  <span class="review-item__date">{{ review.date }}</span>
                </div>
                <el-rate v-model="review.rating" disabled />
                <p class="review-item__content">{{ review.content }}</p>
              </div>
            </article>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import titleIcon from '@/assets/images/titleIcon.png';
import profileImg from '@/assets/images/profile.jpg';
import dataProductIconRaw from '@/assets/icons/svg/chanpinmingcheng.svg?raw';
import timeIconRaw from '@/assets/icons/svg/time.svg?raw';
import serverIconRaw from '@/assets/icons/svg/server.svg?raw';
import moneyIconRaw from '@/assets/icons/svg/money.svg?raw';
import serviceIconRaw from '@/assets/icons/svg/serviceIcon.svg?raw';
import { BackBar, TimeRangeText } from '@trustspace/components';

interface InfoItem {
  label: string;
  value: string;
  link?: string;
  /** 时间范围：命中时由公共组件 TimeRangeText 渲染（带时分秒 hover 显示完整时间） */
  range?: { start: string; end: string };
}

interface OrderInfoItem {
  label: string;
  value: string;
  icon: string;
}

interface ParamField {
  fieldName: string;
  paramType: string;
  fieldType: string;
  fieldCnName: string;
  fieldDesc: string;
}

interface FieldConfig {
  fieldName: string;
  allowNull: string;
  example: string;
  securityRule: string;
  securityPolicy: string;
  sceneRule: string;
}

interface Review {
  id: number;
  userName: string;
  date: string;
  rating: number;
  content: string;
  avatar: string;
}

interface ProductOrder {
  id: number;
  name: string;
  company: string;
  productType: string;
  orderInfo: OrderInfoItem[];
  basicInfo: InfoItem[][];
  inputFields: ParamField[];
  outputFields: ParamField[];
  fieldConfig: FieldConfig[];
  statements: InfoItem[][];
  reviews: Review[];
}

const defaultInputFields: ParamField[] = [
  { fieldName: 'satellite', paramType: '入参', fieldType: 'STRING', fieldCnName: '-', fieldDesc: '-' },
  { fieldName: 'resolution', paramType: '入参', fieldType: 'FLOAT', fieldCnName: '-', fieldDesc: '-' },
  { fieldName: 'bands', paramType: '入参', fieldType: 'STRING', fieldCnName: '-', fieldDesc: '-' },
  { fieldName: 'acquisition_date', paramType: '入参', fieldType: 'DATETIME', fieldCnName: '-', fieldDesc: '-' },
  { fieldName: 'cloud_cover', paramType: '入参', fieldType: 'STRING', fieldCnName: '-', fieldDesc: '-' },
  { fieldName: 'coverage_area', paramType: '入参', fieldType: 'STRING', fieldCnName: '-', fieldDesc: '-' },
  { fieldName: 'file_size', paramType: '入参', fieldType: 'STRING', fieldCnName: '-', fieldDesc: '-' },
  { fieldName: 'format', paramType: '入参', fieldType: 'STRING', fieldCnName: '-', fieldDesc: '-' }
];

const defaultOutputFields: ParamField[] = [
  { fieldName: 'region', paramType: '出参', fieldType: 'STRING', fieldCnName: '-', fieldDesc: '-' },
  { fieldName: 'ndvi_mean', paramType: '出参', fieldType: 'FLOAT', fieldCnName: '-', fieldDesc: '-' },
  { fieldName: 'vegetation_coverage', paramType: '出参', fieldType: 'PERCENT', fieldCnName: '-', fieldDesc: '-' },
  { fieldName: 'crop_type_distribution', paramType: '出参', fieldType: 'STRING', fieldCnName: '-', fieldDesc: '-' },
  { fieldName: 'date', paramType: '出参', fieldType: 'DATETIME', fieldCnName: '-', fieldDesc: '-' }
];

const defaultFieldConfig: FieldConfig[] = [
  { fieldName: 'satellite', allowNull: '是', example: 'GF-2', securityRule: '-', securityPolicy: '-', sceneRule: '-' },
  { fieldName: 'resolution', allowNull: '是', example: '0.8m', securityRule: '-', securityPolicy: '-', sceneRule: '-' },
  { fieldName: 'acquisition_date', allowNull: '否', example: '2026-05-20', securityRule: '-', securityPolicy: '-', sceneRule: '-' },
  { fieldName: 'coverage_area', allowNull: '否', example: '北京市朝阳区', securityRule: '-', securityPolicy: '-', sceneRule: '-' },
  { fieldName: 'format', allowNull: '是', example: 'GeoTIFF', securityRule: '-', securityPolicy: '-', sceneRule: '-' }
];

const defaultStatements: InfoItem[][] = [
  [
    { label: '数据样例', value: '数据样例.pdf', link: '#' },
    { label: '安全分级分类', value: '-' },
    { label: '数据质量 / 产品价值评估报告', value: '-' }
  ],
  [
    { label: '合法合规声明', value: '合法合规声明.doc', link: '#' },
    { label: '合规自查手册', value: '-' }
  ],
  [
    { label: '数据来源声明', value: '数据来源声明.doc', link: '#' },
    { label: '其他', value: '-' }
  ]
];
// 返回页面
const handleBack = () => {
  router.back();
};
const defaultReviews: Review[] = [
  {
    id: 1,
    userName: '李亦彤',
    date: '2026-05-20',
    rating: 5,
    content: '健康数据监测全面，设备适配性好，接口响应稳定，满足日常业务分析需求。',
    avatar: profileImg
  },
  {
    id: 2,
    userName: '李亦彤',
    date: '2026-05-20',
    rating: 5,
    content: '健康数据监测全面，设备适配性好，接口响应稳定，满足日常业务分析需求。',
    avatar: profileImg
  }
];

// mock 覆盖时间范围起止原始值（供 TimeRangeText 渲染）
const MOCK_COVER_START = '2026-05-13';
const MOCK_COVER_END = '2026-06-26';

const createBasicInfo = (name: string, overrides: Partial<Record<string, string>> = {}): InfoItem[][] => {
  const info: Record<string, string> = {
    标识码: '643454387f3769064a06100j73',
    行业分类: '水利、环境和公共设施管理业',
    覆盖时间范围: `${MOCK_COVER_START} ~ ${MOCK_COVER_END}`,
    产品来源: '天眼数据',
    授权使用: '需要',
    产品名称: name,
    使用限制: '不可进行二次加工或转卖',
    地域分类: '北京市-市辖区-东城区',
    更新频率: '1次/周',
    所属专区: '地理专区',
    产品类型: '数据集',
    数据类型: '公共数据',
    数据规模: '26MB',
    是否涉及个人隐私: '否',
    交付方式: 'API',
    ...overrides
  };

  return [
    [
      { label: '标识码', value: info['标识码'] },
      { label: '行业分类', value: info['行业分类'] },
      { label: '覆盖时间范围', value: info['覆盖时间范围'], range: { start: MOCK_COVER_START, end: MOCK_COVER_END } },
      { label: '产品来源', value: info['产品来源'] },
      { label: '授权使用', value: info['授权使用'] }
    ],
    [
      { label: '产品名称', value: info['产品名称'] },
      { label: '使用限制', value: info['使用限制'] },
      { label: '地域分类', value: info['地域分类'] },
      { label: '更新频率', value: info['更新频率'] },
      { label: '所属专区', value: info['所属专区'] }
    ],
    [
      { label: '产品类型', value: info['产品类型'] },
      { label: '数据类型', value: info['数据类型'] },
      { label: '数据规模', value: info['数据规模'] },
      { label: '是否涉及个人隐私', value: info['是否涉及个人隐私'] },
      { label: '交付方式', value: info['交付方式'] }
    ]
  ];
};

const createOrderInfo = (name: string, price: string, updateFreq = '1次/天'): OrderInfoItem[] => [
  { label: '产品名称', value: name, icon: dataProductIconRaw },
  { label: '支付方式', value: 'API', icon: serverIconRaw },
  { label: '更新频率', value: updateFreq, icon: timeIconRaw },
  { label: '计量方式', value: '按次数', icon: moneyIconRaw },
  { label: '单价', value: '10元/次', icon: serviceIconRaw }
];

const productMap: Record<number, ProductOrder> = {
  1: {
    id: 1,
    name: '全国POI兴趣点数据',
    company: '星辰数据科技',
    productType: '数据集',
    orderInfo: createOrderInfo('全国POI兴趣点数据', '998元/次'),
    basicInfo: createBasicInfo('全国POI兴趣点数据', { 行业分类: '信息传输、软件和信息技术服务业', 所属专区: '地理时空' }),
    inputFields: defaultInputFields,
    outputFields: defaultOutputFields,
    fieldConfig: defaultFieldConfig,
    statements: defaultStatements,
    reviews: defaultReviews
  },
  2: {
    id: 2,
    name: '气象历史数据集',
    company: '云象气象科技',
    productType: '数据集',
    orderInfo: createOrderInfo('气象历史数据集', '680元/次', '1次/月'),
    basicInfo: createBasicInfo('气象历史数据集', { 行业分类: '气象服务', 所属专区: '气象服务', 数据规模: '1.2GB' }),
    inputFields: defaultInputFields,
    outputFields: defaultOutputFields,
    fieldConfig: defaultFieldConfig,
    statements: defaultStatements,
    reviews: defaultReviews
  },
  3: {
    id: 3,
    name: '企业信用数据查询',
    company: '信联征信服务',
    productType: '数据API',
    orderInfo: createOrderInfo('企业信用数据查询', '面议'),
    basicInfo: createBasicInfo('企业信用数据查询', { 行业分类: '金融业', 所属专区: '金融服务' }),
    inputFields: defaultInputFields,
    outputFields: defaultOutputFields,
    fieldConfig: defaultFieldConfig,
    statements: defaultStatements,
    reviews: defaultReviews
  },
  4: {
    id: 4,
    name: '文旅客流数据',
    company: '智游数据',
    productType: '数据集',
    orderInfo: createOrderInfo('文旅客流数据', '500元/次'),
    basicInfo: createBasicInfo('文旅客流数据', { 行业分类: '文化旅游', 所属专区: '文化旅游' }),
    inputFields: defaultInputFields,
    outputFields: defaultOutputFields,
    fieldConfig: defaultFieldConfig,
    statements: defaultStatements,
    reviews: defaultReviews
  },
  5: {
    id: 5,
    name: '实时金融行情数据',
    company: '联金数据',
    productType: '数据API',
    orderInfo: createOrderInfo('实时金融行情数据', '998元/次'),
    basicInfo: createBasicInfo('实时金融行情数据'),
    inputFields: defaultInputFields,
    outputFields: defaultOutputFields,
    fieldConfig: defaultFieldConfig,
    statements: defaultStatements,
    reviews: defaultReviews
  },
  6: {
    id: 6,
    name: '城市POI变更监测',
    company: '地脉数据',
    productType: '数据集',
    orderInfo: createOrderInfo('城市POI变更监测', '1580元/次'),
    basicInfo: createBasicInfo('城市POI变更监测', { 所属专区: '地理时空' }),
    inputFields: defaultInputFields,
    outputFields: defaultOutputFields,
    fieldConfig: defaultFieldConfig,
    statements: defaultStatements,
    reviews: defaultReviews
  },
  7: {
    id: 7,
    name: '电商用户行为数据',
    company: '数聚电商',
    productType: '数据集',
    orderInfo: createOrderInfo('电商用户行为数据', '2200元/次'),
    basicInfo: createBasicInfo('电商用户行为数据', { 行业分类: '批发和零售业' }),
    inputFields: defaultInputFields,
    outputFields: defaultOutputFields,
    fieldConfig: defaultFieldConfig,
    statements: defaultStatements,
    reviews: defaultReviews
  },
  8: {
    id: 8,
    name: '医疗健康脱敏数据集',
    company: '康护数据',
    productType: '数据集',
    orderInfo: createOrderInfo('医疗健康脱敏数据集', '3500元/次'),
    basicInfo: createBasicInfo('医疗健康脱敏数据集', { 所属专区: '医疗健康', 是否涉及个人隐私: '是' }),
    inputFields: defaultInputFields,
    outputFields: defaultOutputFields,
    fieldConfig: defaultFieldConfig,
    statements: defaultStatements,
    reviews: defaultReviews
  }
};

const industryOptions = [
  '农、林、牧、渔业',
  '采矿业',
  '制造业',
  '金融业',
  '信息传输、软件和信息技术服务业',
  '水利、环境和公共设施管理业',
  '科学研究和技术服务业',
  '文化、体育和娱乐业'
];

const connectorOptions = [
  { label: '连接器-001', value: 'connector-001' },
  { label: '连接器-002', value: 'connector-002' },
  { label: '连接器-003', value: 'connector-003' }
];

const route = useRoute();
const router = useRouter();
const formRef = ref<FormInstance>();

const form = reactive({
  industry: '',
  purpose: '',
  connectorId: '',
  usagePeriod: null as [string, string] | null
});

const rules: FormRules = {
  industry: [{ required: true, message: '请选择应用行业', trigger: 'change' }],
  purpose: [{ required: true, message: '请填写使用目的', trigger: 'blur' }],
  connectorId: [{ required: true, message: '请选择需方连接器标识', trigger: 'change' }],
  usagePeriod: [{ required: true, message: '请选择使用期限', trigger: 'change' }]
};

const product = computed(() => {
  const id = Number(route.params.id);
  return productMap[id] ?? null;
});

const handleSubmit = async () => {
  if (!formRef.value) return;
  await formRef.value.validate((valid) => {
    if (valid) {
      ElMessage.success('订单提交成功');
    }
  });
};

const handleCancel = () => {
  router.back();
};

const handleViewAllReviews = () => {
  console.log('查看全部评价', product.value?.id);
};
</script>

<style lang="scss" scoped>
.product-order {
  min-height: 100%;
  padding: 28px 24px 64px;
  background: #f5f8fc;
}

.product-order__inner {
  margin: 0 auto;
}

.order-header {
  padding: 24px;
  margin-bottom: 20px;
  border-radius: 12px;
  background: #ffffff;

  &__title {
    margin: 0 0 16px;
    font-weight: 600;
    font-size: 28px;
    color: #262626;
    line-height: 1.4;
  }

  &__meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 24px;
  }

  &__company {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__company-icon {
    width: 24px;
    height: 24px;
    border-radius: 4px;
    object-fit: cover;
  }

  &__company-name {
    font-weight: 500;
    font-size: 14px;
    color: #999999;
  }

  &__type {
    font-weight: 400;
    font-size: 14px;
    color: #999999;
  }
}

.order-section {
  padding: 24px;
  margin-bottom: 20px;
  border-radius: 12px;
  background: #ffffff;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20px;
  }

  &__title {
    position: relative;
    margin: 20px 0;
    padding-left: 12px;
    font-weight: 600;
    font-size: 20px;
    color: #262626;
    line-height: 1.4;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      transform: translateY(-50%);
      width: 4px;
      height: 18px;
      border-radius: 2px;
      background: #177fff;
    }

    &:first-child {
      margin-top: 0;
    }
  }

  &__head &__title {
    margin-bottom: 0;
  }

  &__more {
    padding: 0;
    border: none;
    background: none;
    font-weight: 400;
    font-size: 14px;
    color: #177fff;
    cursor: pointer;

    &:hover {
      text-decoration: underline;
    }
  }

  &--purchase {
    .purchase-form {
      max-width: 720px;
      margin-left: auto;
      margin-right: auto;
    }
  }
}

.order-info {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;

  &__item {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 160px;
  }

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 8px;

    :deep(svg) {
      width: 40px;
      height: 40px;
    }
  }

  &__text {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  &__label {
    font-weight: 400;
    font-size: 14px;
    color: #999999;
    line-height: 1.4;
  }

  &__value {
    font-weight: 500;
    font-size: 16px;
    color: #262626;
    line-height: 1.4;
  }
}

.purchase-form {
  width: 100%;

  :deep(.el-select),
  :deep(.el-date-editor) {
    width: 100%;
  }

  &__actions {
    display: flex;
    justify-content: center;
    gap: 16px;
    margin-top: 8px;
  }
}

.action-btn {
  min-width: 120px;
  height: 44px;
  padding: 0 32px;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
  background: #ffffff;
  font-weight: 500;
  font-size: 16px;
  color: #404040;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #177fff;
    color: #177fff;
  }

  &--primary {
    border-color: #177fff;
    background: #177fff;
    color: #ffffff;

    &:hover {
      background: #0f6fe0;
      border-color: #0f6fe0;
      color: #ffffff;
    }
  }
}

.info-grid {
  padding: 12px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px 80px;
  background: #fafafa;

  &__col {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
}

.info-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  line-height: 1.5;

  &__label {
    flex-shrink: 0;
    font-size: 14px;
    color: #262626;
  }

  &__value {
    font-size: 14px;
    color: #404040;
    word-break: break-all;
  }

  &__link {
    font-weight: 400;
    font-size: 14px;
    color: #177fff;
    text-decoration: none;
    word-break: break-all;

    &:hover {
      text-decoration: underline;
    }
  }
}

.order-table {
  width: 100%;
  border: none;
  border-radius: 0;
  --el-table-border-color: transparent;

  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }

  :deep(th.el-table__cell),
  :deep(td.el-table__cell) {
    border: none;
  }
}

.review-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.review-item {
  display: flex;
  gap: 16px;

  &__avatar {
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    object-fit: cover;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
  }

  &__name {
    font-weight: 500;
    font-size: 16px;
    color: #262626;
  }

  &__date {
    font-weight: 400;
    font-size: 14px;
    color: #999999;
  }

  &__content {
    margin: 8px 0 0;
    font-weight: 400;
    font-size: 14px;
    color: #404040;
    line-height: 1.6;
  }
}

@media (max-width: 992px) {
  .info-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .order-info {
    flex-direction: column;
    gap: 20px;
  }
}
</style>
