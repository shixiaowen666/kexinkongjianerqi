<!--
  标题：         resourceDetail/index.vue
  功能：         数据资源详情页面
  说明：         参考产品详情布局，按资源详情设计稿实现
  当前版本：     1.2
  创建信息：     Created by  黄斌斌 on 2026-07-18
  修改记录：
  修改人：       沈鑫
    -  2026-12-15：按需求隐藏数商身份标识、资源标识码、持有方标识码、联系方式四个字段（保留代码便于恢复）
    -  2026-12-16：新增登记证书预览（PdfToImage 缩略图 + CertificatePreview 弹框），样式与产品详情对齐；字段取 certificateOssIdFileUrl
    -  2026-12-17：证书预览弹窗传入 show-footer=false，隐藏底部下载/关闭操作栏；「进入数商主页」按钮移至左侧主内容区，与操作按钮并排展示
 -->
<template>
  <div class="resource-detail">
    <div v-loading="loading" class="resource-detail__inner">
      <template v-if="detail">
        <article class="detail-header">
          <div class="detail-header__main">
            <el-button type="primary" link class="order-back" @click="() => router.back()">
              <el-icon class="order-back__icon"><Back /></el-icon>
              <span class="order-back__text">返回</span>
            </el-button>
            <div class="detail-header__top">
              <div class="detail-header__provider">
                <img class="detail-header__logo" :src="detail.dataProviderLogoFileUrl || titleIcon" :alt="detail.dataProvider" />
                <span class="detail-header__provider-name">{{ displayText(detail.dataProvider) }}</span>
                <!-- 已隐藏：数商身份标识，按需求不在详情页展示（保留代码便于恢复） -->
                <!-- <span class="detail-header__provider-id">数商身份标识：{{ displayText(detail.dataProviderIdentifier) }}</span> -->
              </div>
            </div>
            <div class="detail-header__title">{{ displayText(detail.name) }}</div>
            <div class="detail-header__desc">{{ displayText(detail.desc) }}</div>
            <div class="detail-header__actions">
              <button type="button" class="action-btn action-btn--primary" @click="handleConsult">售前咨询</button>
              <!-- 进入数商主页按钮与左侧操作按钮并排展示 -->
              <button type="button" class="detail-header__merchant-btn" @click="handleGoMerchant">进入数商主页</button>
            </div>
          </div>

          <aside class="detail-header__aside">
            <!-- 登记证书缩略图：与产品详情对齐，有证书时展示，点击弹框预览 -->
            <button
              v-if="detail.certificateOssId || detail.certificateOssIdFileUrl"
              type="button"
              class="detail-header__cert"
              aria-label="预览登记证书"
              @click="handleCertPreview"
            >
              <PdfToImage :pdf-url="detail.certificateOssIdFileUrl" :oss-id="detail.certificateOssId" :max-pages="1" />
            </button>
          </aside>
        </article>

        <section class="detail-section">
          <div class="detail-section__title">基础信息</div>
          <div class="info-grid">
            <div v-for="item in basicInfo" :key="item.label" class="info-row">
              <span class="info-row__label">{{ item.label }}：</span>
              <span class="info-row__value" :title="item.value">{{ item.value }}</span>
            </div>
          </div>
          <div class="detail-section__title">持有方信息</div>
          <div class="info-grid">
            <div v-for="item in holderInfo" :key="item.label" class="info-row">
              <span class="info-row__label">{{ item.label }}：</span>
              <span class="info-row__value" :title="item.value">{{ item.value }}</span>
            </div>
          </div>
          <div class="detail-section__title">信息项</div>
          <el-table :data="infoItems" class="detail-table">
            <el-table-column prop="name" label="字段名称" min-width="160" show-overflow-tooltip />
            <el-table-column prop="type" label="字段类型" min-width="140" align="center" show-overflow-tooltip />
          </el-table>
        </section>
      </template>
    </div>

    <!-- 售前咨询弹框 -->
    <ConsultDialog ref="consultDialogRef" />

    <!-- 证书预览弹框 -->
    <CertificatePreview
      v-model="certPreviewVisible"
      :file-url="detail?.certificateOssIdFileUrl || ''"
      :file-name="detail?.certificateOssIdFileName || '证书.pdf'"
      :oss-id="detail?.certificateOssId || ''"
      :show-footer="false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PdfToImage from '@/components/PdfToImage/index.vue';
import CertificatePreview from '@/components/CertificatePreview/index.vue';
import titleIcon from '@/assets/images/titleIcon.png';
import { getDataResourceDetail } from '@/api/portal/tradingfloor';
import type { ResourceDetailData, ResourceInfoField } from '@/api/portal/tradingfloor/types';
import { getDictLabel } from '@/utils/dict';
import ConsultDialog from '../consult/index.vue';

interface InfoItem {
  label: string;
  value: string;
}

const route = useRoute();
const router = useRouter();
const consultDialogRef = ref<InstanceType<typeof ConsultDialog>>();
const loading = ref(true);
const detail = ref<ResourceDetailData | null>(null);
const pageNum = ref(1);
const certPreviewVisible = ref(false);
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_data_source } = toRefs<any>(proxy?.useDict('data_resource_data_source'));
const { personal_information } = toRefs<any>(proxy?.useDict('personal_information'));

/** 空值统一展示「无」 */
const displayText = (value?: string | number | null) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** 是否涉及个人信息 */
const personalInfoText = computed(() => {
  const val = detail.value?.personalInformation;
  const label = getDictLabel(val, personal_information.value);
  if (label !== '-') return label;
  const raw = String(val ?? '');
  if (raw === '0' || raw === '否') return '否';
  if (raw === '1' || raw === '是') return '是';
  return displayText(val);
});

const basicInfo = computed<InfoItem[]>(() => {
  if (!detail.value) return [];
  const data = detail.value;
  return [
    { label: '资源名称', value: displayText(data.name) },
    // 已隐藏：资源标识码，按需求不在详情页展示（保留代码便于恢复）
    // { label: '资源标识码', value: displayText(data.identifier) },
    { label: '资源摘要', value: displayText(data.digest) },
    { label: '行业分类', value: displayText(data.industry) },
    { label: '数据来源', value: getDictLabel(data.source, data_resource_data_source.value) || '无' },
    { label: '是否涉及个人信息', value: personalInfoText.value },
    { label: '提交时间', value: displayText(data.submitTime) },
    { label: '资源格式', value: displayText(data.resourceFormat) }
  ];
});

const holderInfo = computed<InfoItem[]>(() => {
  if (!detail.value) return [];
  const data = detail.value;
  return [
    { label: '资源持有方', value: displayText(data.dataProvider) },
    // 已隐藏：持有方标识码，按需求不在详情页展示（保留代码便于恢复）
    // { label: '持有方标识码', value: displayText(data.dataProviderIdentifier) },
    { label: '联系人', value: displayText(data.contact) }
    // 已隐藏：联系方式，按需求不在详情页展示（保留代码便于恢复）
    // { label: '联系方式', value: displayText(data.contactInfo) }
  ];
});

const infoItems = computed<ResourceInfoField[]>(() => detail.value?.items ?? []);

/** 打开证书预览弹框 */
const handleCertPreview = () => {
  if (!detail.value?.certificateOssIdFileUrl && detail.value?.certificateOssId == null) {
    ElMessage.warning('暂无证书');
    return;
  }
  certPreviewVisible.value = true;
};

// 进入数商主页
const handleGoMerchant = () => {
  if (!detail.value?.dataProviderId) return ElMessage.error('数商不存在');
  router.push({ name: 'PortalMerchantDetail', params: { id: detail.value?.dataProviderId } });
};

// 售前咨询
const handleConsult = () => {
  if (!detail.value) return;
  consultDialogRef.value?.open({
    productId: detail.value.id,
    dataType: 2,
    productName: detail.value.name,
    company: detail.value.dataProvider
  });
};

// 获取详情
const getDetail = async () => {
  loading.value = true;
  try {
    const res = await getDataResourceDetail(route.params.id as string);
    detail.value = res.data;
    pageNum.value = 1;
  } finally {
    loading.value = false;
  }
};

// 初始化
onMounted(() => {
  getDetail();
});
</script>

<style src="./index.scss" scoped></style>
