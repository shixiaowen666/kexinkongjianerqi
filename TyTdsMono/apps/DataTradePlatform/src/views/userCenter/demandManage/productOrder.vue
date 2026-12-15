<!--
  标题：      ProductOrder.vue
  功能：      数据产品订购独立页面（非弹窗），左侧分步导航、订单填写表单、底部产品详情模块
  说明：      需求管理「订购」与收藏管理「立即订购」共用；底部详情字段与门户订购页 ProductDetailInfo 对齐
  当前版本：   1.4
  创建信息：   Created by jiwei on 2026-06-22
  修改记录：
  修改人：       jiwei
    - 2026-06-22：所有el-collapse折叠面板页面加载默认全部展开
    - 2026-06-23：产品选项卡选中状态的颜色修改
  修改人：       anran
    - 2026-07-24：补充接口调用说明相关注释
  修改人：       姚磊
    - 2026-08-18：收藏立即订购仅 prepareOrderDemand(productId)，隐藏左侧 tab
  修改人：       吴威振
    - 2026-09-15：底部详情区与门户 ProductDetailInfo 字段完全一致（不做旧字段兼容）
    - 2026-09-15：订单信息/购买信息表单与门户订购页完全一致
    - 2026-09-15：产品详情改调 dataProductManage/queryProductDetail/{prodId}
  修改人：       CodeBuddy
    - 2026-09-23：样式参照门户订购页 order/index.vue 调整（区块卡片与标题、订单信息排版、购买表单与按钮、详情网格、评价区）
    - 2026-09-23：交易协议改为点击时查询协议接口（status=1、configFileType=2）后预览，并兼容 PDF 已读判定
    - 2026-10-22：底部详情「数据产品名称」改为「产品名称」
  修改人：       沈鑫
    - 2026-11-09：底部详情「产品描述」改为独占一整行展示；覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）
  -->
<template>
  <div class="product-order-page">
    <!-- 返回顶部栏：公共 BackBar（统一样式，返回逻辑沿用 $router.back()） -->
    <BackBar @click="$router.back()" />

    <div class="page-main-wrap" :class="{ 'is-favorite-order': isFavoriteOrder }">
      <!-- 需求订购：左侧分步 tab；收藏订购不展示 -->
      <div v-if="!isFavoriteOrder" class="step-sidebar">
        <div
          v-for="item in orderableList"
          :key="String(item.responseId || item.tabLabel)"
          class="step-item"
          :class="{ active: selected === getStepValue(item) }"
          @click="selected = getStepValue(item)"
        >
          {{ item.tabLabel || '订购' }}
        </div>
      </div>

      <!-- 右侧主内容区域 -->
      <div class="order-content">
        <!-- 顶部产品头部（与门户一致） -->
        <div class="detail-section order-header-section">
          <div class="product-header">
            <h2 class="product-name">{{ prepareInfo?.productName || productDetailInfo.name || '无' }}</h2>
            <div class="product-meta-row">
              <span class="meta-provider">{{ prepareInfo?.dataProvider || productDetailInfo.dataProvider || '无' }}</span>
              <span class="meta-type">数据产品类型：{{ prepareInfo?.productTypeName || productTypeText }}</span>
            </div>
          </div>
        </div>

        <!-- 订单信息 + 购买信息（与门户订购页一致） -->
        <div class="detail-section purchase-section" v-loading="prepareLoading">
          <div class="section-sub-title">订单信息</div>
          <div class="order-info">
            <div v-for="item in orderInfoList" :key="item.label" class="order-info__item">
              <span class="order-info__icon" v-html="item.icon" />
              <div class="order-info__text">
                <span class="order-info__label">{{ item.label }}</span>
                <span class="order-info__value">{{ item.value }}</span>
              </div>
            </div>
          </div>

          <div class="section-sub-title">购买信息</div>
          <el-form ref="formRef" :model="buyForm" :rules="formRules" label-width="150px" class="purchase-form">
            <el-form-item label="应用行业" prop="industry">
              <el-select v-model="buyForm.industry" placeholder="请选择应用行业" clearable>
                <el-option v-for="item in industryOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="使用目的" prop="usage">
              <el-input v-model="buyForm.usage" type="textarea" autosize placeholder="请输入使用目的" />
            </el-form-item>
            <el-form-item label="需方连接器标识" prop="connectorIdentity">
              <el-select v-model="buyForm.connectorIdentity" placeholder="请选择需方连接器标识" clearable>
                <el-option
                  v-for="item in connectorOptions"
                  :key="String(item.identityId || item.connectorId)"
                  :label="item.connectorName || '无'"
                  :value="item.identityId"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="购买数量/周期" prop="quantity">
              <el-input v-model="buyForm.quantity" placeholder="请输入购买数量/周期" @input="handleQuantityInput" />
            </el-form-item>
            <el-form-item prop="isRead" class="purchase-form__agreement">
              <span class="purchase-form__agreement-text">
                <el-checkbox v-model="buyForm.isRead" @change="handleReadChange" />
                我已阅读并同意
                <a href="#" class="agreement-link" @click.stop.prevent="openAgreementDialog">《可信数据空间数据交易协议》</a>
              </span>
            </el-form-item>
            <div class="purchase-form__actions">
              <button type="button" class="action-btn action-btn--primary" :disabled="submitLoading" @click="handleSubmit">提交</button>
              <button type="button" class="action-btn" @click="$router.back()">取消</button>
            </div>
          </el-form>
        </div>

        <el-dialog
          v-model="agreementDialogVisible"
          width="900px"
          align-center
          :show-close="true"
          :close-on-click-modal="false"
          destroy-on-close
          class="agreement-dialog"
          @opened="handleAgreementOpened"
          @closed="handleAgreementClosed"
        >
          <template #header>
            <div class="agreement-dialog__title">可信数据空间数据交易协议</div>
          </template>
          <div ref="agreementContentRef" class="agreement-content">
            <FileViewer :is-dialog="false" :oss-id="agreementOssId" :file-url="agreementFileUrl" :file-name="agreementFileName" />
          </div>
          <template #footer>
            <div class="agreement-footer">
              <el-button @click="agreementDialogVisible = false">关闭</el-button>
              <el-tooltip content="请阅读至协议底部后再同意" :disabled="agreementRead" placement="top">
                <el-button type="primary" @click="handleAgree">我已阅读并同意</el-button>
              </el-tooltip>
            </div>
          </template>
        </el-dialog>

        <!-- 底部产品详情：字段与门户 ProductDetailInfo 对齐 -->
        <div class="detail-section">
          <div class="section-sub-title">基本信息</div>
          <div class="info-grid">
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">数据产品标识码：</span>
                <span class="info-row__value">{{ productDetailInfo.identifier || '无' }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">行业分类：</span>
                <span class="info-row__value">{{ productDetailInfo.industry || '无' }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">覆盖时间范围：</span>
                <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
                <span class="info-row__value">
                  <TimeRangeText :start="productDetailInfo.coverageStartTime ?? ''" :end="productDetailInfo.coverageEndTime ?? ''" placeholder="无" />
                </span>
              </div>
              <div class="info-row">
                <span class="info-row__label">地域分类：</span>
                <span class="info-row__value">{{ productDetailInfo.region || '无' }}</span>
              </div>
            </div>
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">产品名称：</span>
                <span class="info-row__value">{{ productDetailInfo.name || '无' }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">使用限制：</span>
                <span class="info-row__value">{{ productDetailInfo.usageLimit || '无' }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">是否涉及个人隐私：</span>
                <span class="info-row__value">{{ productDetailInfo.personalInformation == '0' ? '否' : '是' }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">首次上架时间：</span>
                <span class="info-row__value">{{ productDetailInfo.listTime || '无' }}</span>
              </div>
            </div>
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">产品类型：</span>
                <span class="info-row__value">{{ productTypeText }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">授权使用：</span>
                <span class="info-row__value">{{ productDetailInfo.authorization ? '是' : '否' }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">更新时间：</span>
                <span class="info-row__value">{{ productDetailInfo.updateTime || '无' }}</span>
              </div>
            </div>
            <!-- 产品描述文本较长，不参与三列网格，作为整行字段展示在末尾 -->
            <div class="info-row info-row--full">
              <span class="info-row__label">产品描述：</span>
              <span class="info-row__value">{{ productDetailInfo.desc || '无' }}</span>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <div class="section-sub-title">持有方信息</div>
          <div class="info-grid">
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">产品持有方：</span>
                <span class="info-row__value">{{ productDetailInfo.dataProvider || '无' }}</span>
              </div>
            </div>
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">提供方主体类型：</span>
                <span class="info-row__value">{{ dataProviderTypeText }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <div class="section-sub-title">数据概览</div>
          <div class="info-grid">
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">数据主体：</span>
                <span class="info-row__value">{{ dataSubjectText }}</span>
              </div>
            </div>
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">数据规模：</span>
                <span class="info-row__value">{{ dataSizeText }}</span>
              </div>
            </div>
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">更新频率：</span>
                <span class="info-row__value">{{ productDetailInfo.updateFrequencyDesc || '无' }}</span>
              </div>
            </div>
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">交付方式：</span>
                <span class="info-row__value">{{ getDeliveryTypeLabel(productDetailInfo.deliveryMethod) }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <div class="section-sub-title">计量信息</div>
          <div class="info-grid">
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">计量方式：</span>
                <span class="info-row__value">{{ pricingWayText }}</span>
              </div>
            </div>
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">单价：</span>
                <span class="info-row__value">{{ productDetailInfo.price || '无' }}</span>
              </div>
            </div>
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">计量单位：</span>
                <span class="info-row__value">{{ pricingUnitText }}</span>
              </div>
            </div>
            <div class="info-grid__col">
              <div class="info-row">
                <span class="info-row__label">交付方式说明文件：</span>
                <el-link
                  type="primary"
                  :underline="false"
                  class="info-link"
                  @click="
                    openFilePreview({
                      url: productDetailInfo.deliveryMethodDescriptionFileOssIdFileUrl,
                      ossId: productDetailInfo.deliveryMethodDescriptionFileOssId,
                      fileName: productDetailInfo.deliveryMethodDescriptionFileOssIdFileName
                    })
                  "
                >
                  {{ productDetailInfo.deliveryMethodDescriptionFileOssIdFileName || '无' }}
                </el-link>
              </div>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <div class="section-sub-title">评价信息</div>
          <div class="evaluate-list">
            <template v-if="productComments.length">
              <article class="evaluate-item" v-for="item in productComments" :key="item.id">
                <el-icon class="evaluate-item__icon"><User /></el-icon>
                <div class="evaluate-item__body">
                  <div class="evaluate-item__head">
                    <span class="evaluate-item__name">{{ item.userName || '无' }}</span>
                    <span class="evaluate-item__date">{{ item.commentTime || '无' }}</span>
                  </div>
                  <el-rate
                    class="evaluate-item__rate"
                    :model-value="Number(item.grade || 0)"
                    disabled
                    :colors="RATE_COLORS"
                    void-color="#C6D1DE"
                    disabled-void-color="#C6D1DE"
                  />
                  <p class="evaluate-item__content">{{ item.content }}</p>
                </div>
              </article>
            </template>
            <el-empty v-else description="暂无评价数据" :image-size="80" />
          </div>
        </div>

        <FileViewer v-if="previewVisible" v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="ProductOrder">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage, ElMessageBox } from 'element-plus';
import { User } from '@element-plus/icons-vue';
import dataProductIconRaw from '@/assets/icons/svg/chanpinmingcheng.svg?raw';
import timeIconRaw from '@/assets/icons/svg/time.svg?raw';
import serverIconRaw from '@/assets/icons/svg/server.svg?raw';
import moneyIconRaw from '@/assets/icons/svg/money.svg?raw';
import serviceIconRaw from '@/assets/icons/svg/serviceIcon.svg?raw';
import { orderDemand, prepareOrderDemand, queryProductDetail } from '@/api/userCenter/demandManage';
import { listIndustryCategory } from '@/api/industryCategory';
import type {
  DemandOrderConnectorOptionVO,
  DemandOrderPrepareVO,
  DemandOrderableResponseVO,
  ProductCommentVO,
  RemoteDataProductDetail
} from '@/api/userCenter/demandManage/types';
import { extractIndustryCategoryRows, transformIndustryCategoryTopLevel } from '@/components/IndustryCategorySidebar/utils';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { getWebsiteAgreement } from '@/api/dataProperty/websiteManage';
import type { WebsiteAgreementVO } from '@/api/dataProperty/websiteManage/types';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';

/** 与门户 Element Plus 默认星级色一致 */
const RATE_COLORS = ['#F7BA2A', '#F7BA2A', '#F7BA2A'] as const;

interface OrderInfoItem {
  label: string;
  value: string;
  icon: string;
}

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const {
  delivery_type,
  product_type,
  provider_type,
  data_product_pricing_way,
  data_product_pricing_unit,
  update_frequency_unit,
  data_subject,
  data_size_unit,
  listing_pricing_way,
  listing_pricing_unit
} = toRefs<any>(
  proxy?.useDict(
    'delivery_type',
    'product_type',
    'provider_type',
    'data_product_pricing_way',
    'data_product_pricing_unit',
    'update_frequency_unit',
    'data_subject',
    'data_size_unit',
    'listing_pricing_way',
    'listing_pricing_unit'
  )
);

/** 字典值转展示文案：匹配不到时回退原值，空值显示 '无' */
const formatDictLabel = (dictOptions: any[] = [], value?: unknown) => {
  if (value == null || value === '') return '无';
  const matched = dictOptions.find((item) => String(item.value) === String(value));
  if (matched) return matched.label;
  const normalize = (v: unknown) => {
    const s = String(v).trim();
    const n = Number(s);
    return Number.isNaN(n) ? s : String(n);
  };
  const target = normalize(value);
  const loose = dictOptions.find((item) => normalize(item.value) === target);
  return loose?.label ?? String(value);
};

/** 我的收藏「立即订购」入口：只按 productId 拉展示，不走需求订购原链路 */
const isFavoriteOrder = computed(() => String(route.query.source || '') === 'favorite');
const favoriteProductId = computed(() => String(route.query.productId || ''));

const parseOrderableList = () => {
  const raw = route.query.orderableList;
  if (!raw || typeof raw !== 'string') return [] as DemandOrderableResponseVO[];
  try {
    return JSON.parse(decodeURIComponent(raw)) as DemandOrderableResponseVO[];
  } catch {
    return [] as DemandOrderableResponseVO[];
  }
};

const orderableList = ref<DemandOrderableResponseVO[]>(parseOrderableList());
const getStepValue = (item: DemandOrderableResponseVO) => String(item.responseId || item.tabLabel || '');
const selected = ref(getStepValue(orderableList.value[0] || {}));
const currentOrderableItem = computed(() => orderableList.value.find((item) => getStepValue(item) === selected.value) || orderableList.value[0]);
const prepareLoading = ref(false);
const submitLoading = ref(false);
const prepareInfo = ref<DemandOrderPrepareVO | null>(null);
const connectorOptions = ref<DemandOrderConnectorOptionVO[]>([]);
/** 订购详情：独立走 queryProductDetail，不再使用 prepare 内嵌 productDetail */
const productDetail = ref<RemoteDataProductDetail>({});
const productDetailInfo = computed<RemoteDataProductDetail>(() => productDetail.value);
const productComments = computed<ProductCommentVO[]>(() => prepareInfo.value?.productComments || []);
const formRef = ref<FormInstance>();

const getDeliveryTypeLabel = (value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  return delivery_type.value?.find((item: any) => String(item.value) === String(value))?.label || String(value);
};

/** 订单信息图标行（与门户一致） */
const orderInfoList = computed<OrderInfoItem[]>(() => {
  const detail = productDetailInfo.value;
  const prepare = prepareInfo.value;
  const pricingWay = prepare?.pricingWay ?? detail.pricingWay;
  const price = prepare?.unitPrice ?? detail.price;
  const hasPrice = Boolean(price && pricingWay);
  const priceValue = hasPrice ? `${price}${formatDictLabel(data_product_pricing_unit.value, detail.pricingUnit)}` : '面议';

  return [
    { label: '产品名称', value: prepare?.productName || detail.name || '无', icon: dataProductIconRaw },
    {
      label: '交付方式',
      value: getDeliveryTypeLabel(prepare?.deliveryMethod ?? detail.deliveryMethod),
      icon: serverIconRaw
    },
    {
      label: '更新频率',
      value: formatDictLabel(update_frequency_unit.value, detail.updateFrequencyDesc || prepare?.updateFrequencyText),
      icon: timeIconRaw
    },
    {
      label: '计量方式',
      value: hasPrice ? formatDictLabel(data_product_pricing_way.value, pricingWay) : '无',
      icon: moneyIconRaw
    },
    { label: '单价', value: priceValue, icon: serviceIconRaw }
  ];
});

const productTypeText = computed(() => formatDictLabel(product_type.value, productDetailInfo.value.type));
const dataProviderTypeText = computed(() => formatDictLabel(provider_type.value, productDetailInfo.value.dataProviderType));
const pricingWayText = computed(() => formatDictLabel(listing_pricing_way.value, productDetailInfo.value.pricingWay));
const pricingUnitText = computed(() => formatDictLabel(listing_pricing_unit.value, productDetailInfo.value.pricingUnit));
const dataSubjectText = computed(() => formatDictLabel(data_subject.value, productDetailInfo.value.dataSubject));

/** 购买表单（字段与门户一致） */
const buyForm = reactive({
  industry: '',
  usage: '',
  connectorIdentity: '',
  quantity: '',
  isRead: false
});
const industryOptions = ref<IndustryCategoryOption[]>([]);

const formRules: FormRules = {
  industry: [{ required: true, message: '请选择应用行业', trigger: 'change' }],
  usage: [{ required: true, message: '请输入使用目的', trigger: 'blur' }],
  connectorIdentity: [{ required: true, message: '请选择需方连接器标识', trigger: 'change' }],
  quantity: [
    { required: true, message: '请输入购买数量/周期', trigger: 'blur' },
    { pattern: /^[1-9]\d*$/, message: '购买数量须为正整数', trigger: 'blur' }
  ]
};

/** 文件预览弹窗（详情声明文件） */
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

const dataSizeText = computed(
  () => `${productDetailInfo.value.dataSize || '无'}${formatDictLabel(data_size_unit.value, productDetailInfo.value.dataSizeUnit)}`
);

const openFilePreview = (file?: { url?: string; ossId?: string | number; fileName?: string }) => {
  const fileName = file?.fileName || '';
  const ossId = file?.ossId ?? '';
  const fileUrl = file?.url || '';
  if (!fileUrl && (ossId === '' || ossId == null)) {
    ElMessage.warning('暂无可预览文件');
    return;
  }
  previewFileName.value = fileName;
  previewOssId.value = ossId;
  previewFileUrl.value = fileUrl || (fileName ? `/${fileName}` : '');
  previewVisible.value = true;
};

/** 协议弹窗（阅读逻辑与门户订购页一致：须滚至底部才可同意） */
const agreementDialogVisible = ref(false);
/** 是否已阅读协议到底部（弹窗内滚动到底后置 true，本次会话内保持） */
const agreementRead = ref(false);
/** 协议内容容器，用于捕获内部滚动事件 */
const agreementContentRef = ref<HTMLElement | null>(null);
/** 监听预览渲染变化：内容不足以滚动时视为已读 */
let agreementObserver: MutationObserver | null = null;
/** 协议文件（点击时查询协议接口获取，不再使用 public 静态文件） */
const agreementOssId = ref<string | number>('');
const agreementFileUrl = ref('');
const agreementFileName = ref('');
/** 协议查询中：避免重复点击重复请求 */
const agreementQuerying = ref(false);

/** 从协议接口返回中安全提取列表，兼容 数组 / { data } / { rows } 三种返回形式 */
const extractAgreementList = (res: unknown): WebsiteAgreementVO[] => {
  if (Array.isArray(res)) return res as WebsiteAgreementVO[];
  if (res && typeof res === 'object') {
    const obj = res as { data?: unknown; rows?: unknown };
    if (Array.isArray(obj.data)) return obj.data as WebsiteAgreementVO[];
    if (Array.isArray(obj.rows)) return obj.rows as WebsiteAgreementVO[];
  }
  return [];
};

/** 接口协议行 → 可预览文件信息（兼容 fileName / ossIdFileName / file.originalName 三种文件名来源） */
const toAgreementFileInfo = (row: WebsiteAgreementVO) => ({
  ossId: row.ossId as string | number,
  fileName: row.fileName || row.ossIdFileName || row.file?.originalName || '可信数据空间数据交易协议',
  fileUrl: row.ossIdFileUrl || row.file?.url || ''
});

/**
 * 打开协议弹窗：点击时查询协议接口（status=1、configFileType=2 数据产品交易协议），
 * 取回已上传的协议文件后交给 FileViewer 预览
 */
const openAgreementDialog = async () => {
  if (agreementQuerying.value) return;
  agreementQuerying.value = true;
  try {
    const res = await getWebsiteAgreement({ status: 1, configFileType: 2 });
    const rows = extractAgreementList(res);
    // 后端若忽略查询条件返回全量数据，此处再兜底过滤一次
    const matched = rows.find(
      (row) =>
        (row.configFileType == null || Number(row.configFileType) === 2) &&
        (row.status == null || Number(row.status) === 1) &&
        row.ossId != null &&
        row.ossId !== ''
    );
    if (!matched) {
      ElMessage.warning('《可信数据空间数据交易协议》暂未上传或未启用，请联系平台管理员');
      return;
    }
    const file = toAgreementFileInfo(matched);
    agreementOssId.value = file.ossId;
    agreementFileUrl.value = file.fileUrl;
    agreementFileName.value = file.fileName;
    agreementDialogVisible.value = true;
  } catch (err) {
    console.error('查询数据产品交易协议失败：', err);
    ElMessage.warning('《可信数据空间数据交易协议》查询失败，请稍后重试');
  } finally {
    agreementQuerying.value = false;
  }
};

/** 内部滚动到底部视为已读完 */
const handleAgreementScroll = (e: Event) => {
  const el = e.target as HTMLElement;
  if (!el || !el.scrollHeight) return;
  if (el.scrollHeight - el.scrollTop - el.clientHeight <= 10) {
    agreementRead.value = true;
  }
};

/** 预览是否已渲染完成：加载中不做「无需滚动」判定，避免误判已读 */
const isAgreementViewerReady = (viewer: HTMLElement): boolean => {
  // PDF 预览：加载 / 错误提示消失后才算渲染完成
  if (viewer.classList.contains('pdf-viewer')) {
    return !viewer.querySelector('.pdf-status');
  }
  // Word 预览：渲染出 docx-preview / msdoc / iframe 任一内容后算完成
  return !!viewer.querySelector('.docx-wrapper, .msdoc-root, .msdoc-viewer, iframe');
};

/**
 * 文档未超出可视高度（无需滚动）时视为已读（Word 与 PDF 预览均适用）
 * 平台 FileViewer 由 .agreement-content 滚动，同时兼容门户 .docx-viewer 内滚动
 */
const checkAgreementScrollable = () => {
  const wrapper = agreementContentRef.value;
  if (!wrapper) return;
  const inner = wrapper.querySelector<HTMLElement>('.docx-viewer');
  const scroller = inner && inner.scrollHeight > inner.clientHeight + 10 ? inner : wrapper;
  // 内容尚未渲染时不判定，避免空壳直接算已读
  if (scroller.scrollHeight < 80) return;
  if (scroller.scrollHeight - scroller.clientHeight <= 10) {
    agreementRead.value = true;
  }
};

/** 弹窗打开后：捕获内部滚动 + 监听 docx 渲染完成 */
const handleAgreementOpened = () => {
  const wrapper = agreementContentRef.value;
  if (!wrapper) return;
  wrapper.addEventListener('scroll', handleAgreementScroll, true);
  agreementObserver = new MutationObserver(checkAgreementScrollable);
  agreementObserver.observe(wrapper, { childList: true, subtree: true });
  checkAgreementScrollable();
};

/** 弹窗关闭后：解绑监听 */
const handleAgreementClosed = () => {
  agreementContentRef.value?.removeEventListener('scroll', handleAgreementScroll, true);
  agreementObserver?.disconnect();
  agreementObserver = null;
};

/** 表单勾选框：未读完协议前不允许勾选，取消勾选不受限制 */
const handleReadChange = (val: string | number | boolean) => {
  if (val && !agreementRead.value) {
    buyForm.isRead = false;
    void openAgreementDialog();
    ElMessage.warning('请先阅读《可信数据空间数据交易协议》');
  }
};

/** 点击“我已阅读并同意”后勾选并关闭弹窗 */
const handleAgree = () => {
  if (!agreementRead.value) {
    ElMessage.warning('请阅读至协议底部后再同意');
    return;
  }
  buyForm.isRead = true;
  agreementDialogVisible.value = false;
};

/** 购买数量仅允许正整数 */
const handleQuantityInput = (value: string) => {
  buyForm.quantity = value.replace(/\D/g, '').replace(/^0+/, '');
};

/** 加载订购产品详情（字段结构不变，仅换接口） */
const loadProductDetail = async (prodId?: string | number | null) => {
  if (prodId == null || prodId === '') {
    productDetail.value = {};
    return;
  }
  try {
    const res: any = await queryProductDetail(prodId);
    productDetail.value = ((res?.data ?? res) || {}) as RemoteDataProductDetail;
  } catch {
    productDetail.value = {};
    ElMessage.error('加载产品详情失败');
  }
};

const loadFavoritePrepareInfo = async () => {
  if (!favoriteProductId.value) {
    prepareInfo.value = null;
    connectorOptions.value = [];
    productDetail.value = {};
    return;
  }
  try {
    prepareLoading.value = true;
    const res: any = await prepareOrderDemand({ productId: favoriteProductId.value });
    const data = (res?.data ?? res) as DemandOrderPrepareVO | undefined;
    prepareInfo.value = data || null;
    connectorOptions.value = data?.buyerConnectors || [];
    await loadProductDetail(favoriteProductId.value);
  } finally {
    prepareLoading.value = false;
  }
};

const loadPrepareInfo = async () => {
  if (!route.params.id || !currentOrderableItem.value?.responseId) {
    prepareInfo.value = null;
    connectorOptions.value = [];
    productDetail.value = {};
    return;
  }
  try {
    prepareLoading.value = true;
    const res: any = await prepareOrderDemand({
      demandId: String(route.params.id),
      responseId: currentOrderableItem.value.responseId
    });
    const data = (res?.data ?? res) as DemandOrderPrepareVO | undefined;
    prepareInfo.value = data || null;
    connectorOptions.value = data?.buyerConnectors || [];
    const prodId = data?.productId || currentOrderableItem.value?.productId;
    await loadProductDetail(prodId);
  } finally {
    prepareLoading.value = false;
  }
};

const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = transformIndustryCategoryTopLevel(extractIndustryCategoryRows(res));
  } catch {
    ElMessage.error('加载应用行业选项失败');
  }
};

/** 组装并提交订购（需求 / 收藏共用校验） */
const submitOrderPayload = async (payloadExtra: { demandId?: string; responseId?: string | number; productId?: string }) => {
  const selectedIndustry = industryOptions.value.find((item) => String(item.value) === String(buyForm.industry));
  const selectedConnector = connectorOptions.value.find((item) => String(item.identityId) === String(buyForm.connectorIdentity));
  const quantity = Number(buyForm.quantity);
  const unitPrice = Number(prepareInfo.value?.unitPrice ?? productDetailInfo.value.price ?? 0);
  let totalAmount = unitPrice * quantity;

  if (!selectedIndustry) {
    ElMessage.error('请选择应用行业');
    return;
  }
  if (!selectedConnector?.identityId) {
    ElMessage.error('需方连接器标识无效');
    return;
  }
  if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
    totalAmount = 0;
  }

  submitLoading.value = true;
  try {
    await orderDemand({
      ...payloadExtra,
      totalAmount,
      usage: buyForm.usage.trim(),
      industryCatCode: String(selectedIndustry.value),
      industryCatName: selectedIndustry.label,
      buyerConnNo: selectedConnector.identityId,
      isRead: buyForm.isRead,
      quantity,
      orderType: '1'
    });
    ElMessage.success('订购申请提交成功');
    router.back();
  } finally {
    submitLoading.value = false;
  }
};

const handleSubmit = async () => {
  if (!formRef.value) return;
  await formRef.value.validate(async (valid) => {
    if (!valid) return;
    if (!buyForm.isRead) {
      ElMessage.error('请先阅读并同意用户协议');
      return;
    }

    try {
      await ElMessageBox.confirm('确认购买该数字产品吗？订单提交后将立即生效，请确认信息无误', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      });
    } catch {
      return;
    }

    if (isFavoriteOrder.value) {
      await submitOrderPayload({ productId: favoriteProductId.value });
      return;
    }
    if (!route.params.id) {
      ElMessage.error('缺少需求ID');
      return;
    }
    if (!currentOrderableItem.value?.responseId) {
      ElMessage.error('缺少响应ID');
      return;
    }
    await submitOrderPayload({
      demandId: String(route.params.id),
      responseId: currentOrderableItem.value.responseId
    });
  });
};

watch(
  selected,
  () => {
    if (isFavoriteOrder.value) return;
    loadPrepareInfo();
  },
  { immediate: true }
);

watch(
  orderableList,
  (list) => {
    if (isFavoriteOrder.value) return;
    if (!list.length) {
      selected.value = '';
      return;
    }
    const currentExists = list.some((item) => getStepValue(item) === selected.value);
    if (!currentExists) {
      selected.value = getStepValue(list[0]);
    }
  },
  { immediate: true }
);

onMounted(() => {
  if (isFavoriteOrder.value) {
    loadFavoritePrepareInfo();
  }
  loadIndustryOptions();
});
</script>

<style lang="scss" scoped>
.product-order-page {
  min-height: calc(100vh - 84px);
  padding: 14px 18px 40px;
  // background: #f8f8fc;
  font-family: 'Alibaba PuHuiTi 3', system-ui, sans-serif;
}

.page-main-wrap {
  display: flex;
  gap: 24px;
  position: relative;
  padding-left: 100px;

  &.is-favorite-order {
    padding-left: 0;
  }
}

// 左侧分步侧边栏
.step-sidebar {
  position: absolute;
  left: 0;
  top: 0;
  width: 90px;
  flex-shrink: 0;
  .step-item {
    height: 42px;
    line-height: 42px;
    text-align: center;
    margin-bottom: 8px;
    border-radius: 4px;
    color: #666;
    cursor: pointer;
    &.active {
      background: #edf3fe;
      color: #3964fe;
      font-weight: 500;
      position: relative;
      &::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        width: 3px;
        height: 100%;
        background: #3964fe;
        border-radius: 0 2px 2px 0;
      }
    }
  }
}

.order-content {
  flex: 1;
  height: calc(100vh - 160px);
  overflow-y: auto;
}

// 区块容器：参照门户订购页 .order-section（白卡 / 24px 内边距 / 12px 圆角）
.detail-section {
  margin-bottom: 20px;
  padding: 24px;
  border-radius: 12px;
  background: #fff;
}
// 区块标题：参照门户订购页 .order-section__title（浅灰底 + 蓝色竖条）
.section-sub-title {
  position: relative;
  margin: 20px 0;
  padding: 11px 30px;
  border-radius: 8px;
  background: #fafafa;
  color: #262626;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.4;
  &::before {
    position: absolute;
    top: 50%;
    left: 16px;
    width: 4px;
    height: 18px;
    border-radius: 2px;
    background: #177fff;
    transform: translateY(-50%);
    content: '';
  }
  &:first-child {
    margin-top: 0;
  }
}

.product-header {
  .product-name {
    margin: 0 0 16px;
    font-size: 20px;
    font-weight: 600;
    color: #262626;
    line-height: 1.4;
  }

  .product-meta-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 24px;
    font-size: 14px;
    color: #999999;

    .meta-provider {
      font-weight: 500;
    }

    .meta-type {
      font-weight: 400;
    }
  }
}

.order-info {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 16px 24px;

  &__item {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    max-width: calc(25% - 18px);
    flex: 1 1 160px;
  }

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex: none;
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
    min-width: 0;
    flex: 1;
    overflow: hidden;
  }

  &__label {
    font-weight: 400;
    font-size: 14px;
    color: #999999;
    line-height: 1.4;
  }

  &__value {
    display: block;
    font-weight: 600;
    font-size: 16px;
    color: #262626;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.purchase-form {
  max-width: 720px;
  width: 100%;
  margin-left: auto;
  margin-right: auto;
  --el-form-label-font-weight: 400;

  :deep(.el-form-item__label) {
    font-weight: 400;
    font-size: 14px;
    color: #262626;
    white-space: nowrap;
    overflow: visible;
    text-overflow: unset;
  }

  :deep(.el-select),
  :deep(.el-input),
  :deep(.el-date-editor) {
    width: 100%;
    font-size: 14px;
  }

  // 输入框外观：与门户订购页保持一致（浅灰底 / 小圆角 / 去阴影）
  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper),
  :deep(.el-textarea__inner),
  :deep(.el-range-input) {
    min-height: 34px !important;
    border-radius: 2px !important;
    background: #f7f8fa !important;
    box-shadow: none !important;
    font-size: 14px;
  }

  &__agreement {
    :deep(.el-form-item__content) {
      display: flex;
      justify-content: center;
      min-height: 32px;
    }
  }

  &__agreement-text {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px;
    font-size: 14px;
    color: #262626;
    text-align: center;

    .agreement-link {
      color: #177fff;
      text-decoration: none;
      font-size: 14px;
    }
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

    &:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }
  }
}

/* 协议预览容器（Word / PDF）：与门户一致给定明确高度；平台 FileViewer 内不滚动，由本容器承接滚动以触发读完判定 */
.agreement-content {
  height: 65vh;
  min-height: 400px;
  overflow: auto;
}

.agreement-dialog__title {
  position: relative;
  margin: 0;
  padding-left: 12px;
  font-weight: 600;
  font-size: 18px;
  color: #262626;
  line-height: 1.4;

  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 3px;
    height: 16px;
    border-radius: 2px;
    background: #177fff;
    transform: translateY(-50%);
    content: '';
  }
}

.agreement-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

// 基础信息三列网格（与门户 ProductDetailInfo 一致）
.info-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px 80px;
  padding: 12px;
}

.info-grid__col {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.info-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 14px;
  line-height: 1.5;

  &__label {
    flex-shrink: 0;
    font-weight: 400;
    font-size: 14px;
    color: #262626;
  }

  &__value {
    display: block;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
    font-size: 14px;
    color: #404040;
  }
}

// 独占整行的字段（如产品描述）：跨满三列，长文本顶部对齐
.info-row--full {
  grid-column: 1 / -1;
  align-items: flex-start;
}

.info-link {
  display: block;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 400;
  font-size: 14px;
  line-height: 1.5;
  color: #177fff;
  text-decoration: none;
}

// 产品评价（布局与门户 ProductDetailInfo 评价区一致）
.evaluate-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.evaluate-item {
  display: flex;
  gap: 16px;

  &__icon {
    flex-shrink: 0;
    margin-top: 2px;
    font-size: 24px;
    color: #177fff;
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
</style>

<!-- 协议弹框 + 评价星级：非 scoped，覆盖平台主题把 rate 染成主色蓝 -->
<style lang="scss">
.product-order-page .purchase-form {
  .el-form-item__label {
    width: 150px !important;
    min-width: 150px !important;
    max-width: none !important;
    flex: 0 0 150px !important;
    overflow: visible !important;
    text-overflow: unset !important;
    white-space: nowrap !important;
  }
}

.product-order-page .evaluate-item__rate.el-rate {
  --el-rate-fill-color: #f7ba2a;
  --el-rate-void-color: #c6d1de;
  --el-rate-disabled-void-color: #c6d1de;
  height: 20px;

  .el-rate__icon {
    margin-right: 4px;
    /* 覆盖平台主题主色，与门户默认星级黄一致 */
    color: var(--el-rate-fill-color, #f7ba2a) !important;
  }

  /* 空星：禁用态 void 色 */
  .el-rate__item .el-rate__icon.is-disabled[style*='rgb(198'],
  .el-rate__item .el-rate__icon.is-disabled[style*='#C6'],
  .el-rate__item .el-rate__icon.is-disabled[style*='#c6'] {
    color: #c6d1de !important;
  }
}

.agreement-dialog.el-dialog {
  border-radius: 12px;
  overflow: hidden;

  .el-dialog__header {
    margin-right: 0;
    padding: 24px 32px 0;
    border-bottom: none;
  }

  .el-dialog__body {
    padding: 16px 32px 32px;
  }

  .el-dialog__footer {
    padding: 0 32px 24px;
  }

  .el-dialog__headerbtn {
    top: 20px;
    right: 20px;
  }
}
</style>
