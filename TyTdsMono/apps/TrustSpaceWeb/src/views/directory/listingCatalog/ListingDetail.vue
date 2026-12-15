<!--
  标题：      ListingDetail.vue
  功能：      产品上架目录详情页
  说明：      展示基础信息 / 持有方 / 声明 / 数据概览 / 计量信息 / 上架记录
  当前版本：   1.1
  开发信息：   Created by 黄斌斌 2026-08-11
  修改记录：
    2026-08-11  按设计稿实现详情布局，接入 productListingDirectoryDetail
    2026-09-21  详情分区标题收进白卡片并加浅灰底
    2026-10-22  基础信息「数据产品名称」改为「产品名称」
  修改人：       沈鑫
    -  2026-11-09：覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；移除 formatCoverTime 引用
    2026-11-09  产品描述下方增加缩略图 yaolei
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="$router.back()" />

      <div class="detail-card">
        <!-- 基础信息 -->
        <div class="section-title">基础信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">产品名称：</span>
              <span class="info-value">{{ displayText(detail.productName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据产品标识码：</span>
              <span class="info-value">{{ displayText(detail.prodNo) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品类型：</span>
              <span class="info-value">{{ formatDictText(detail.productType, product_type) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ displayText(detail.industryCategoryName || detail.industry) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">覆盖时间范围：</span>
              <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
              <span class="info-value">
                <TimeRangeText :start="detail.coverStartTime ?? ''" :end="detail.coverEndTime ?? ''" placeholder="无" />
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ formatYesNo(detail.hasPersonalInfo) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">授权使用：</span>
              <span class="info-value">{{ formatYesNo(detail.authorizationUse) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">使用限制：</span>
              <span class="info-value">{{ displayText(detail.useLimit) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">地域分类：</span>
              <span class="info-value">{{ displayText(detail.productRegion) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">首次上架时间：</span>
              <span class="info-value">{{ displayText(detail.firstListTime) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">更新时间：</span>
              <span class="info-value">{{ displayText(detail.updateTime || detail.listUpdateTime) }}</span>
            </div>
            <div class="info-item info-item--desc">
              <span class="info-label">产品描述：</span>
              <div class="desc-right">
                <span class="info-value desc-text">{{ displayText(detail.productDescription) }}</span>
                <el-image
                  v-if="detail.imageIntroductionOssIdFileUrl"
                  :src="detail.imageIntroductionOssIdFileUrl"
                  fit="cover"
                  class="product-img-thumb"
                  :preview-src-list="[detail.imageIntroductionOssIdFileUrl]"
                  preview-teleported
                />
              </div>
            </div>
          </div>
        </div>

        <!-- 持有方信息 -->
        <div class="section-title">持有方信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">产品持有方：</span>
              <span class="info-value">{{ displayText(detail.holderName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">持有方类型：</span>
              <span class="info-value">{{ formatDictText(detail.providerSubjectType, provider_type) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">持有方标识码：</span>
              <span class="info-value">{{ displayText(detail.holderIdentifier) }}</span>
            </div>
          </div>
        </div>

        <!-- 声明信息 -->
        <div class="section-title">声明信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">数据样例：</span>
              <span class="info-value">
                <el-link
                  type="primary"
                  underline="never"
                  @click="
                    openFilePreview({
                      ossId: others.dataSampleOssId,
                      fileName: others.dataSampleFileName
                    })
                  "
                >
                  {{ others.dataSampleFileName || '无' }}
                </el-link>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">合法合规声明：</span>
              <span class="info-value">
                <el-link
                  type="primary"
                  underline="never"
                  @click="
                    openFilePreview({
                      ossId: others.complianceAndLegalStatementOssId,
                      fileName: others.complianceAndLegalStatementFileName
                    })
                  "
                >
                  {{ others.complianceAndLegalStatementFileName || '无' }}
                </el-link>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">数据源来源声明：</span>
              <span class="info-value">
                <el-link
                  type="primary"
                  underline="never"
                  @click="
                    openFilePreview({
                      ossId: others.dataSourceStatementOssId,
                      fileName: others.dataSourceStatementFileName
                    })
                  "
                >
                  {{ others.dataSourceStatementFileName || '无' }}
                </el-link>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">安全分级分类：</span>
              <span class="info-value">
                <el-link
                  type="primary"
                  underline="never"
                  @click="
                    openFilePreview({
                      ossId: others.safeLevelOssId,
                      fileName: others.safeLevelFileName
                    })
                  "
                >
                  {{ others.safeLevelFileName || '无' }}
                </el-link>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">数据质量、产品价值评估报告：</span>
              <span class="info-value">
                <el-link
                  type="primary"
                  underline="never"
                  @click="
                    openFilePreview({
                      ossId: others.evaluationReportOssId,
                      fileName: others.evaluationReportFileName
                    })
                  "
                >
                  {{ others.evaluationReportFileName || '无' }}
                </el-link>
              </span>
            </div>
          </div>
        </div>

        <!-- 数据概览 -->
        <div class="section-title">数据概览</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">选择关联数据：</span>
              <span class="info-value">{{ formatRelatedData(detail.relatedData) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据资源标识码：</span>
              <span class="info-value">{{ displayText(detail.dataResourceNo) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据主体：</span>
              <span class="info-value">{{ formatDictText(detail.dataSubject, data_subject) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据规模：</span>
              <span class="info-value">{{ formatDataScale(detail.dataScale, detail.dataSizeUnit, data_size_unit) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">更新频率：</span>
              <span class="info-value">{{ formatDictText(detail.updateFrequency, update_frequency) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">交付方式：</span>
              <span class="info-value">{{ formatDictText(detail.deliveryMethod, delivery_type) }}</span>
            </div>
          </div>
        </div>

        <!-- 计量信息 -->
        <div class="section-title">计量信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">计量方式：</span>
              <span class="info-value">{{
                detail.pricingWayName ? displayText(detail.pricingWayName) : formatDictText(detail.pricingWay, data_product_pricing_way)
              }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">单价：</span>
              <span class="info-value">{{ displayText(detail.pricingAmount) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">计量单位：</span>
              <span class="info-value">{{
                detail.pricingUnitName ? displayText(detail.pricingUnitName) : formatDictText(detail.pricingUnit, data_product_pricing_unit)
              }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">交付方式说明文件：</span>
              <span class="info-value">
                <el-link v-if="deliveryOssId" type="primary" underline="never" @click="openFilePreview({ ossId: deliveryOssId })">说明文件</el-link>
                <span v-else>无</span>
              </span>
            </div>
          </div>
        </div>

        <!-- 上架记录 -->
        <div class="section-title">上架记录</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">初始登记时间：</span>
              <span class="info-value">{{ displayText(detail.registerTime) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">登记更新时间：</span>
              <span class="info-value">{{ displayText(detail.changeTime) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <FileViewer v-if="previewVisible" v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" />
  </div>
</template>

<script lang="ts" setup name="ListingCatalogDetail">
import { BackBar } from '@trustspace/components';
import { computed, onMounted, reactive, ref, toRefs } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { productListingDirectoryDetail } from '@/api/directory/listingCatalog';
import type { DataProductOthersEntity, ListingCatalogDetail } from '@/api/directory/listingCatalog/types';
import { displayText, formatYesNo, formatDictText, formatRelatedData, formatDataScale } from '@/utils/formatter';
import { TimeRangeText } from '@trustspace/components';

const route = useRoute();
const loading = ref(false);
const detail = reactive<Partial<ListingCatalogDetail>>({ dataProductOthersEntity: {} });

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
const { data_subject } = toRefs<any>(proxy?.useDict('data_subject'));
const { data_size_unit } = toRefs<any>(proxy?.useDict('data_size_unit'));
const { update_frequency } = toRefs<any>(proxy?.useDict('update_frequency'));
const { delivery_type } = toRefs<any>(proxy?.useDict('delivery_type'));
const { provider_type } = toRefs<any>(proxy?.useDict('provider_type'));
const { data_product_pricing_way } = toRefs<any>(proxy?.useDict('data_product_pricing_way'));
const { data_product_pricing_unit } = toRefs<any>(proxy?.useDict('data_product_pricing_unit'));

const others = computed<DataProductOthersEntity>(() => detail.dataProductOthersEntity || {});
const deliveryOssId = computed(() => detail.deliveryFileOssIds?.[0]);

const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

/**
 * 打开文件预览
 * 无 fileUrl 时用 fileName 识别类型，再用 ossId 鉴权下载
 */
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
  // 无真实 url 时拼伪路径，保证 FileViewer 能解析后缀
  previewFileUrl.value = fileUrl || (fileName ? `/${fileName}` : '');
  previewVisible.value = true;
};

/** 获取详情 */
const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) return;
  loading.value = true;
  try {
    const res = await productListingDirectoryDetail(id);
    Object.assign(detail, res.data || {});
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
/* 产品描述独占一行：文字完整展示可换行，缩略图在文字下方；label 与首行文字顶对齐 */
.info-item--desc {
  grid-column: 1 / -1;
  align-items: flex-start;

  .info-label,
  .desc-text {
    line-height: 22px;
  }
}

.desc-right {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.desc-text {
  display: block;
  overflow: visible;
  text-overflow: unset;
  white-space: normal;
  word-break: break-all;
}

.product-img-thumb {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  border: 1px solid #e5e6eb;
  background: #f5f7fa;
  cursor: pointer;
}
</style>
