<!--
  标题：         index.vue
  功能：         订单页面
  说明：         [补充说明（如使用场景、注意事项等）]
  当前版本：     1.1
  创建信息：     Created by  黄斌斌 on 2026-06-27
  修改记录：
  修改人：        XXX
    -  2026-06-27：[修改内容]
    -  2026-08-06：订单页顶部增加返回按钮
    -  2026-08-24：支持体验下单（隐藏购买数量，单价取 experiencePrice）
               CodeBuddy - 2026-09-22：交易协议改为点击时查询协议接口（status=1、configFileType=2）后预览，并兼容 PDF 已读判定
    -  2026-10-15：使用目的最多 500 字；购买数量/周期最多 6 位
  修改人：       沈鑫
    -  2026-12-17：提交订单成功后跳转目标由已废弃的 PortalTradeHall 改为 PortalDataProduct（数据产品列表页）
 -->
<template>
  <div class="product-order">
    <div v-loading="loading" class="product-order__inner">
      <template v-if="product">
        <article class="order-header">
          <el-button type="primary" link class="order-back" @click="() => router.back()">
            <el-icon class="order-back__icon"><Back /></el-icon>
            <span class="order-back__text">返回</span>
          </el-button>
          <p class="order-header__title">{{ product.name }}</p>
          <div class="order-header__meta">
            <div class="order-header__company">
              <span class="order-header__company-name">{{ product.dataProvider }}</span>
            </div>
            <span class="order-header__type">数据产品类型：{{ getDictLabel(product.type, product_type) }}</span>
          </div>
        </article>

        <section class="order-section order-section--purchase">
          <p class="order-section__title">订单信息</p>
          <div class="order-info">
            <div v-for="item in orderInfo" :key="item.label" class="order-info__item">
              <span class="order-info__icon" v-html="item.icon" />
              <div class="order-info__text">
                <span class="order-info__label">{{ item.label }}</span>
                <span class="order-info__value">{{ item.value }}</span>
              </div>
            </div>
          </div>
          <p class="order-section__title">购买信息</p>
          <el-form ref="formRef" :model="form" :rules="rules" label-width="140px" class="purchase-form">
            <el-form-item label="应用行业" prop="industryCatCode">
              <el-select v-model="form.industryCatCode" placeholder="请选择应用行业" clearable>
                <el-option v-for="item in industryOptions" :key="item.code" :label="item.name" :value="item.code" />
              </el-select>
            </el-form-item>
            <el-form-item label="使用目的" prop="usage">
              <el-input
                v-model="form.usage"
                type="textarea"
                :autosize="{ minRows: 3, maxRows: 6 }"
                maxlength="500"
                show-word-limit
                placeholder="请输入使用目的"
              />
            </el-form-item>
            <el-form-item label="需方连接器标识" prop="connectorIdentity">
              <el-select v-model="form.connectorIdentity" placeholder="请选择需方连接器标识" clearable>
                <el-option v-for="item in connectorOptions" :key="item.identityId" :label="item.name" :value="item.identityId" />
              </el-select>
            </el-form-item>
            <el-form-item v-if="!isExperienceOrder" label="购买数量/周期" prop="quantity">
              <el-input v-model="form.quantity" maxlength="6" placeholder="请输入购买数量/周期" @input="handleQuantityInput" />
            </el-form-item>

            <el-form-item label="" prop="isRead" class="purchase-form__agreement">
              <span class="purchase-form__agreement-text">
                <el-checkbox v-model="form.isRead" @change="handleReadChange"></el-checkbox>
                我已阅读并同意
                <a href="#" class="agreement-link" @click.stop.prevent="openAgreementDialog">《可信数据空间数据交易协议》</a>
              </span>
            </el-form-item>
            <div class="purchase-form__actions">
              <button type="button" class="action-btn action-btn--primary" @click="handleSubmit">提交</button>
              <button type="button" class="action-btn" @click="handleCancel">取消</button>
            </div>
          </el-form>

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
                  <el-button type="primary" style="padding: 0 12px" @click="handleAgree">我已阅读并同意</el-button>
                </el-tooltip>
              </div>
            </template>
          </el-dialog>

          <!-- 基本信息 -->
          <ProductDetailInfo
            :product="product"
            :reviews="reviews"
            :review-total="reviewTotal"
            :review-loading="reviewLoading"
            @load-more="handleLoadMoreReviews"
          />
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { Back } from '@element-plus/icons-vue';
import dataProductIconRaw from '@/assets/icons/svg/chanpinmingcheng.svg?raw';
import timeIconRaw from '@/assets/icons/svg/time.svg?raw';
import serverIconRaw from '@/assets/icons/svg/server.svg?raw';
import moneyIconRaw from '@/assets/icons/svg/money.svg?raw';
import serviceIconRaw from '@/assets/icons/svg/serviceIcon.svg?raw';
import { getlistComment, submitOrder, getDataProductDetail, getConnectors, calculatePrice } from '@/api/portal/tradingfloor';
import type { CommentItem } from '@/api/portal/tradingfloor/types';
import { ProductDetailData } from '@/api/portal/tradingfloor/detail/types';
import { OrderInfoItem } from '@/api/portal/tradingfloor/order/types';
import { getIndustryClassification } from '@/utils/industryClassification';
import { getDictLabel } from '@/utils/dict';
import { useWebsiteStore } from '@/store/modules/website';
import ProductDetailInfo from '../productDetailInfo/index.vue';
import FileViewer from '@/components/FileViewer/index.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
const { data_product_pricing_way } = toRefs<any>(proxy?.useDict('data_product_pricing_way'));
const { data_product_pricing_unit } = toRefs<any>(proxy?.useDict('data_product_pricing_unit'));
const { delivery_type } = toRefs<any>(proxy?.useDict('delivery_type'));
const { update_frequency_unit } = toRefs<any>(proxy?.useDict('update_frequency_unit'));

const createOrderInfo = (data: ProductDetailData, isExperience: boolean): OrderInfoItem[] => {
  const hasPrice = Boolean(data.price && data.pricingWay);
  const priceValue = isExperience
    ? data.experiencePrice != null && data.experiencePrice !== ''
      ? `${data.experiencePrice}元`
      : '-'
    : hasPrice
      ? `${data.price}${getDictLabel(data.pricingUnit, data_product_pricing_unit.value)}`
      : '面议';

  return [
    { label: '产品名称', value: data.name, icon: dataProductIconRaw },
    { label: '交付方式', value: getDictLabel(data.deliveryMethod, delivery_type.value), icon: serverIconRaw },
    { label: '更新频率', value: getDictLabel(data.updateFrequencyDesc, update_frequency_unit.value), icon: timeIconRaw },
    {
      label: '计量方式',
      value: isExperience ? '-' : hasPrice ? getDictLabel(data.pricingWay, data_product_pricing_way.value) : '-',
      icon: moneyIconRaw
    },
    { label: '单价', value: priceValue, icon: serviceIconRaw }
  ];
};

// 应用行业
const industryOptions = ref([]);
// 连接器
const connectorOptions = ref([]);
const route = useRoute();
const router = useRouter();
const formRef = ref<FormInstance>();

/** 是否为申请体验下单 */
const isExperienceOrder = computed(() => route.query.orderType === 'experience');

const form = reactive({
  itemId: '',
  isRead: false,
  industryCatCode: '',
  usage: '',
  connectorIdentity: '',
  quantity: '',
  price: ''
});

/** 是否为固定定价（非体验、非面议），可调用计价接口 */
const hasFixedPrice = computed(() => {
  if (isExperienceOrder.value) return false;
  const data = product.value;
  return Boolean(data?.price && data?.pricingWay);
});

const rules = computed<FormRules>(() => ({
  ...(isExperienceOrder.value
    ? {}
    : {
        quantity: [
          { required: true, message: '请输入购买数量/周期', trigger: 'blur' },
          { pattern: /^[1-9]\d{0,5}$/, message: '购买数量/周期须为不超过6位的正整数', trigger: 'blur' }
        ]
      }),
  industryCatCode: [{ required: true, message: '请选择应用行业', trigger: 'change' }],
  usage: [
    { required: true, message: '请输入使用目的', trigger: 'blur' },
    { max: 500, message: '使用目的不能超过500个字符', trigger: 'blur' }
  ],
  connectorIdentity: [{ required: true, message: '请选择需方连接器标识', trigger: 'change' }]
}));

const product = ref<ProductDetailData | null>(null);
const loading = ref(true);
const reviews = ref<CommentItem[]>([]);
const reviewTotal = ref(0);
const reviewPageNum = ref(1);
const reviewLoading = ref(false);
const REVIEW_PAGE_SIZE = 10;

// 站点 store：协议文件查询
const websiteStore = useWebsiteStore();

// 协议弹窗显隐
const agreementDialogVisible = ref(false);
/** 是否已阅读协议到底部（弹窗内滚动到底后置 true，本次会话内保持） */
const agreementRead = ref(false);
/** 协议内容容器，用于捕获内部滚动事件 */
const agreementContentRef = ref<HTMLElement | null>(null);
/** 监听 docx 渲染变化：内容不足以滚动时视为已读 */
let agreementObserver: MutationObserver | null = null;
/** 协议文件（点击时查询协议接口获取） */
const agreementOssId = ref<string | number>('');
const agreementFileUrl = ref('');
const agreementFileName = ref('');
/** 协议查询中：避免重复点击重复请求 */
const agreementQuerying = ref(false);

/**
 * 打开协议弹窗：点击时查询协议接口（status=1、configFileType=2 数据产品交易协议），
 * 取回已上传的协议文件后交给 FileViewer 预览
 */
const openAgreementDialog = async () => {
  if (agreementQuerying.value) return;
  agreementQuerying.value = true;
  try {
    const agreement = await websiteStore.queryAgreementFile(2, 1);
    if (!agreement) {
      ElMessage.warning('《可信数据空间数据交易协议》暂未上传或未启用，请联系平台管理员');
      return;
    }
    agreementOssId.value = agreement.ossId;
    agreementFileUrl.value = agreement.fileUrl;
    agreementFileName.value = agreement.fileName;
    agreementDialogVisible.value = true;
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
const isAgreementViewerReady = (scroller: HTMLElement): boolean => {
  // PDF 预览：加载 / 错误提示消失后才算渲染完成
  if (scroller.classList.contains('pdf-viewer')) {
    return !scroller.querySelector('.pdf-status');
  }
  // Word 预览：渲染出 docx-preview / msdoc / iframe 任一内容后算完成
  return !!scroller.querySelector('.docx-wrapper, .msdoc-root, .msdoc-viewer, iframe');
};

/** 文档未超出可视高度（无需滚动）时视为已读（Word 与 PDF 预览均适用） */
const checkAgreementScrollable = () => {
  const scroller = agreementContentRef.value?.querySelector<HTMLElement>('.docx-viewer, .pdf-viewer');
  if (!scroller || !isAgreementViewerReady(scroller)) return;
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
    form.isRead = false;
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
  form.isRead = true;
  agreementDialogVisible.value = false;
};

const orderInfo = computed(() => (product.value ? createOrderInfo(product.value, isExperienceOrder.value) : []));
// 数量变化时自动计算价格（异步接口不能用 computed）
watch(
  () => [product.value?.id, form.quantity] as const,
  async ([productId, quantity]) => {
    // if (!canCalculate) {
    //   form.price = '';
    //   return;
    // }
    const qty = Number(quantity);
    if (!productId || !quantity || Number.isNaN(qty) || qty <= 0) {
      form.price = '';
      return;
    }
    const res = await calculatePrice({
      productId,
      quantity: qty
    });
    form.price = res.data || '';
  }
);

// 提交订单
const handleSubmit = async () => {
  if (!formRef.value) return;
  await formRef.value.validate(async (valid) => {
    if (valid) {
      if (form.isRead) {
        ElMessageBox.confirm(
          isExperienceOrder.value
            ? `确认申请体验该数字产品吗？提交后将立即生效，请确认信息无误`
            : `确认购买该数字产品吗？订单提交后将立即生效，请确认信息无误`,
          '提示',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        ).then(async () => {
          const params = {
            industryCatCode: form.industryCatCode,
            usage: form.usage,
            connectorIdentity: form.connectorIdentity,
            productId: product.value?.id,
            isRead: form.isRead,
            price: form.price || product.value?.experiencePrice || 0,
            ...(isExperienceOrder.value ? { orderType: '2', quantity: 0 } : { quantity: form.quantity, orderType: '1' })
          };
          await submitOrder(params);
          ElMessage.success('提交成功');
          // 提交成功后返回数据产品列表页（旧路由名 PortalTradeHall 已废弃，现为 PortalDataProduct）
          router.push({ name: 'PortalDataProduct' });
        });
      } else {
        ElMessage.error('请先阅读并同意用户协议');
      }
    }
  });
};

const handleCancel = () => {
  router.back();
};

/** 购买数量仅允许正整数，最多 6 位 */
const handleQuantityInput = (value: string) => {
  form.quantity = value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6);
};

// 获取评价列表
const getListComment = async (productId: number, append = false) => {
  if (reviewLoading.value) return;
  if (append && reviews.value.length >= reviewTotal.value) return;

  reviewLoading.value = true;
  try {
    const pageNum = append ? reviewPageNum.value + 1 : 1;
    const res = await getlistComment({
      pageNum,
      pageSize: REVIEW_PAGE_SIZE,
      productId
    });
    const rows = res.rows ?? [];
    reviewTotal.value = res.total ?? 0;
    if (append) {
      reviews.value = [...reviews.value, ...rows];
      reviewPageNum.value = pageNum;
    } else {
      reviews.value = rows;
      reviewPageNum.value = 1;
    }
  } catch {
    if (!append) {
      reviews.value = [];
      reviewTotal.value = 0;
      reviewPageNum.value = 1;
    }
  } finally {
    reviewLoading.value = false;
  }
};

const handleLoadMoreReviews = () => {
  if (!product.value) return;
  getListComment(product.value.id, true);
};

// 获取产品详情
const getProductDetail = async () => {
  loading.value = true;
  try {
    const res = (await getDataProductDetail(route.params.id as string)) as {
      data: ProductDetailData;
    };
    product.value = res.data;
    form.itemId = String(res.data.id);
    await getListComment(res.data.id);
  } finally {
    loading.value = false;
  }
};

// 初始化
onMounted(async () => {
  await getProductDetail();
  const res = await getConnectors();
  connectorOptions.value = res.rows;
  industryOptions.value = await getIndustryClassification();
});
</script>

<style src="./index.scss" scoped></style>

<!-- 协议弹框容器样式：与售前咨询弹框（consult）保持一致 -->
<style lang="scss">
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
