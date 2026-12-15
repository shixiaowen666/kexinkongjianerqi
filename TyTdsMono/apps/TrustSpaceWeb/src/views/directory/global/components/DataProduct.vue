<!--
  标题：      DataProduct.vue
  功能：      全域数据产品详情页
  说明：      展示数据产品完整信息，含基础信息/产品信息/声明信息/数据概览/字段列表/出参字段/登记记录/上架记录
  当前版本：   1.2
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：
    2026-06-09  基础页面绘制
    2026-08-10  接入全域产品详情接口 getDataProductDetail
    2026-08-10  详情字段超长省略，悬停展示全文
    2026-08-11  声明信息文件预览对齐 ListingDetail（ossId + fileName）
    2026-09-21  详情分区标题收进白卡片并加浅灰底
    2026-10-22  基础信息「数据产品名称」改为「产品名称」
  修改人：       沈鑫
    -  2026-11-09：覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；接口无起止字段时回退展示 detail.timeRange 文本
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="goBack" />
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
              <span class="info-value">{{ displayText(detail.prodNo || detail.productCode) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">产品类型：</span>
              <span class="info-value">{{ formatDictText(detail.productType, product_type) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ displayText(detail.industryCategoryName || detail.industryCategory) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ formatYesNo(detail.hasPersonalInfo) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">授权使用：</span>
              <span class="info-value">{{ formatYesNo(detail.authorizationUse ?? detail.authUsage) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">覆盖时间范围：</span>
              <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间；接口无起止字段时回退展示 timeRange 文本 -->
              <span v-if="detail.coverStartTime || detail.coverEndTime" class="info-value">
                <TimeRangeText :start="detail.coverStartTime ?? ''" :end="detail.coverEndTime ?? ''" placeholder="无" />
              </span>
              <span v-else class="info-value">{{ displayText(detail.timeRange) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">地域分类：</span>
              <span class="info-value">{{ displayText(detail.productRegion || detail.geoScope) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">使用限制：</span>
              <span class="info-value">{{ displayText(detail.useLimit || detail.usageRestrict) }}</span>
            </div>
            <div class="info-item info-item-full">
              <span class="info-label">产品简介：</span>
              <span class="info-value">{{ displayText(detail.productDescription || detail.description) }}</span>
            </div>
          </div>
        </div>

        <!-- 产品信息 -->
        <div class="section-title">产品信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">持有方名称：</span>
              <span class="info-value">{{ displayText(detail.holderName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">持有方类型：</span>
              <span class="info-value">{{ formatDictText(detail.providerSubjectType || detail.providerType, provider_type) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">持有方标识码：</span>
              <span class="info-value">{{ displayText(detail.holderIdentifier) }}</span>
            </div>
            <!-- <div class="info-item">
          <span class="info-label">区域节点名称：</span>
          <span class="info-value">{{ detail.areaNodeName || '-' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">业务节点名称：</span>
          <span class="info-value">{{ detail.listingNodeName || '-' }}</span>
        </div> -->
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
                  {{ displayText(others.dataSampleFileName) }}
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
              <span class="info-label">选择关联数据集：</span>
              <span class="info-value">{{ formatRelatedData(detail.relatedData || detail.relatedDataset) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据资源标识码：</span>
              <span class="info-value">{{ displayText(detail.dataResourceNo || detail.datasetCode) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据主体：</span>
              <span class="info-value">{{ formatDictText(detail.dataSubject, data_subject) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据规模：</span>
              <span class="info-value">{{ dataSizeText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">更新频率：</span>
              <span class="info-value">{{ formatDictText(detail.updateFrequency || detail.updateFreq, update_frequency) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">交付方式：</span>
              <span class="info-value">{{ formatDictText(detail.deliveryMethod, delivery_type) }}</span>
            </div>
          </div>
        </div>

        <!-- 登记记录 -->
        <div class="section-title">登记记录</div>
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

        <!-- 上架记录 -->
        <div class="section-title">上架记录</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">初始登记时间：</span>
              <span class="info-value">{{ displayText(detail.firstListTime) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">登记更新时间：</span>
              <span class="info-value">{{ displayText(detail.listUpdateTime) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <FileViewer v-if="previewVisible" v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" />
  </div>
</template>

<script lang="ts" setup name="DataProductDetail">
import { BackBar } from '@trustspace/components';
import { computed, onMounted, reactive, ref, toRefs } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { getDataProductDetail } from '@/api/directory/global';
import { displayText, formatYesNo, formatDictText, formatRelatedData, formatDataScale } from '@/utils/formatter';
import { TimeRangeText } from '@trustspace/components';
import type { FieldItem } from '../types';

const route = useRoute();
const router = useRouter();
const loading = ref(false);
const detail = reactive<Record<string, any>>({ dataProductOthersEntity: {} });

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
const { data_subject } = toRefs<any>(proxy?.useDict('data_subject'));
const { data_size_unit } = toRefs<any>(proxy?.useDict('data_size_unit'));
const { update_frequency } = toRefs<any>(proxy?.useDict('update_frequency'));
const { delivery_type } = toRefs<any>(proxy?.useDict('delivery_type'));
const { provider_type } = toRefs<any>(proxy?.useDict('provider_type'));

const others = computed(() => detail.dataProductOthersEntity || {});

const goBack = () => {
  router.back();
};

// 覆盖时间范围改由模板中 TimeRangeText 直接渲染（detail.coverStartTime / detail.coverEndTime），无起止字段时回退展示 detail.timeRange 文本

const dataSizeText = computed(() => {
  if (detail.dataScale != null && detail.dataScale !== '') {
    return formatDataScale(detail.dataScale, detail.dataSizeUnit, data_size_unit.value) || displayText(detail.dataSize);
  }
  return displayText(detail.dataSize);
});

/** 解析字段列表 JSON / 数组 */
const parseFieldList = (raw: unknown): FieldItem[] => {
  if (!raw) return [];
  try {
    const list = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(list)) return [];
    return list.map((item: Record<string, any>) => ({
      fieldName: item.fieldName || item.name || '',
      fieldType: item.fieldType || item.type || ''
    }));
  } catch {
    return [];
  }
};

const allInputFields = ref<FieldItem[]>([]);
const inputPage = reactive({ pageNum: 1, pageSize: 5 });
const allOutputFields = ref<FieldItem[]>([]);
const outputPage = reactive({ pageNum: 1, pageSize: 5 });

/** 文件预览 */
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

/** 获取全域产品详情 */
const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) return;
  loading.value = true;
  try {
    const res = await getDataProductDetail(id);
    const data = (res.data || {}) as Record<string, any>;
    Object.assign(detail, data, {
      dataProductOthersEntity: data.dataProductOthersEntity || {}
    });
    allInputFields.value = parseFieldList(detail.inputFieldListStr || detail.inputFields || detail.requestFields || detail.itemListStr);
    allOutputFields.value = parseFieldList(detail.outputFieldListStr || detail.outputFields || detail.responseFields);
    inputPage.pageNum = 1;
    outputPage.pageNum = 1;
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.info-panel .info-item {
  :deep(.el-tooltip__trigger) {
    flex: 1;
    min-width: 0;
    overflow: hidden;
  }
}

.info-item-full {
  grid-column: 1 / -1;
  align-items: flex-start;
}

.info-link {
  font-size: 14px;

  :deep(.el-link) {
    display: block;
    max-width: 100%;
    overflow: hidden;
  }

  :deep(.el-link__inner) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

/* 字段表格 */
.field-table {
  margin-bottom: 8px;
}

.result-success {
  color: #67c23a;
}
</style>
