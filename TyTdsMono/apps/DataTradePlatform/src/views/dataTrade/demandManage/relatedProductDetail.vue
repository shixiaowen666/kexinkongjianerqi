<!--
  标题：      relatedProductDetail.vue
  功能：      需求管理-关联数字产品详情页
  说明：      从需求详情页“查看详情”进入，展示关联数字产品详情
  当前版本：   1.3
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  - 2026-09-14：声明信息附件改用 *List 字段，统一按文件列表渲染，支持多文件预览
  修改人：        郭旭东
  - 2026-09-23：「产品简介」改为「产品描述」；计量信息「单价」与「计量单位」互换；更新频率直接拼接后端单位文案
  - 2026-09-24：支付方式说明文件预览补传 fileName + ossId，修复无后缀 URL 无法识别类型
  修改人：        沈鑫
  - 2026-11-09：基础信息「产品描述」独占一整行（span 24）展示；覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间），删除本地 formatRange
-->

<template>
  <div class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="$router.back()" />
      <div class="detail-card">
      <!-- 基础信息 -->
      <div class="section-title">基础信息</div>
      <div class="detail-section">
        <div class="info-panel">
        <el-row :gutter="24">
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">数据产品名称：</span>
              <span class="info-value">{{ orNone(detail.productName) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">数据产1品标识码：</span>
              <span class="info-value">{{ orNone(detail.prodNo) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">产品类型：</span>
              <span class="info-value">{{ orNone(detail.productType) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ orNone(detail.industry) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ orNone(detail.personalInformation) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">授权使用：</span>
              <span class="info-value">{{ formatAuthorize(detail.authorize) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">覆盖时间范围：</span>
              <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
              <span class="info-value">
                <TimeRangeText :start="detail.timeRangeStart ?? ''" :end="detail.timeRangeEnd ?? ''" placeholder="无" />
              </span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">使用限制：</span>
              <span class="info-value">{{ orNone(detail.limitations) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">地域分类：</span>
              <span class="info-value">{{ orNone(detail.productRegion) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">更新时间：</span>
              <span class="info-value">{{ orNone(detail.updateTime) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">首次上架时间：</span>
              <span class="info-value">{{ orNone(detail.listTime) }}</span>
            </div>
          </el-col>
          <!-- 产品描述文本较长，独占一整行（span 24）展示 -->
          <el-col :span="24">
            <div class="info-item">
              <span class="info-label">产品描述：</span>
              <span class="info-value">{{ orNone(detail.description) }}</span>
            </div>
          </el-col>
        </el-row>
        </div>
      </div>

      <!-- 持有方信息 -->
      <div class="section-title">持有方信息</div>
      <div class="detail-section">
        <div class="info-panel">
        <el-row :gutter="24">
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">产品持有方：</span>
              <span class="info-value">{{ orNone(detail.providerName) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">提供方主体类型：</span>
              <span class="info-value">{{ orNone(detail.providerType) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">持有方标识码：</span>
              <span class="info-value">{{ orNone(detail.identityId) }}</span>
            </div>
          </el-col>
        </el-row>
        </div>
      </div>

      <!-- 声明信息 -->
      <div class="section-title">声明信息</div>
      <div class="detail-section">
        <div class="info-panel">
        <el-row :gutter="24">
          <el-col v-for="field in declarationFields" :key="field.label" :span="field.wide ? 24 : 8">
            <div class="info-item">
              <span class="info-label">{{ field.label }}：</span>
              <span class="info-value file-list-value">
                <template v-if="field.files.length">
                  <span v-for="(file, idx) in field.files" :key="`${field.label}-${file.ossId}-${idx}`" class="file-link-item">
                    <el-tooltip :content="file.fileName || '无'" placement="top" :disabled="!file.fileName">
                      <el-link type="primary" :underline="false" class="file-name-link" @click="openFileViewer(file)">
                        {{ file.fileName || '附件' }}
                      </el-link>
                    </el-tooltip>
                  </span>
                </template>
                <span v-else>无</span>
              </span>
            </div>
          </el-col>
        </el-row>
        </div>
      </div>

      <!-- 数据概览 -->
      <div class="section-title">数据概览</div>
      <div class="detail-section">
        <div class="info-panel">
        <el-row :gutter="24">
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">选择关联数据集：</span>
              <span class="info-value">{{ orNone(detail.relatedDataResource) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">数据资源标识码：</span>
              <span class="info-value">{{ orNone(detail.dataResourceId) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">数据主体：</span>
              <span class="info-value">{{ orNone(detail.dataSubject) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">数据规模：</span>
              <span class="info-value">{{ formatSize(detail.dataSize, detail.dataSizeUnit) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">更新频率：</span>
              <span class="info-value">{{ formatUpdateFrequency(detail.updateFrequency, detail.updateFrequencyUnit) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">交付方式：</span>
              <span class="info-value">{{ orNone(detail.deliveryMethod) }}</span>
            </div>
          </el-col>
        </el-row>
        </div>
      </div>

      <!-- 计量信息 -->
      <div class="section-title">计量信息</div>
      <div class="detail-section">
        <div class="info-panel">
        <el-row :gutter="24">
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">计量方式：</span>
              <span class="info-value">{{ orNone(detail.pricingWay) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">单价：</span>
              <span class="info-value">{{ orNone(detail.pricingAmount) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">计量单位：</span>
              <span class="info-value">{{ orNone(detail.pricingUnit) }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">支付方式说明文件：</span>
              <span class="info-value">
                <el-link
                  v-if="detail.deliveryMethodFileFileName || detail.deliveryMethodFileFileUrl || detail.deliveryMethodFile"
                  type="primary"
                  :underline="false"
                  @click="openDeliveryMethodFilePreview"
                  >{{ detail.deliveryMethodFileFileName || '附件' }}</el-link
                >
                <span v-else>无</span>
              </span>
            </div>
          </el-col>
        </el-row>
        </div>
      </div>
      </div>

      <FileViewer v-model="fileViewerVisible" :file-url="currentFileUrl" :oss-id="currentOssId" :file-name="currentFileName" />
    </div>
  </div>
</template>

<script lang="ts" setup name="RelatedProductDetail">
import { computed, reactive, ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { getProductManageDetail } from '@/api/dataTrade/dataProduct';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar, TimeRangeText } from '@trustspace/components';
import type { FileAttachment, ProductManageDetailVo } from '@/api/dataTrade/dataProduct';

const route = useRoute();

// 接口未返回的字段统一显示为“无”。
const orNone = (value?: unknown) => (value === undefined || value === null || value === '' ? '无' : value);

// 覆盖时间范围改由模板中 TimeRangeText 直接渲染（detail.timeRangeStart / detail.timeRangeEnd）

// 数据规模显示（数值 + 单位），无数值时显示“无”。
const formatSize = (size?: number, unit?: string) => {
  if (size === undefined || size === null) return '无';
  return `${size}${unit || ''}`;
};

/** 更新频率：数值 + 后端已返回的单位文案（如 次/天），不做字典映射 */
const formatUpdateFrequency = (frequency?: number | string | null, unit?: string | null) => {
  const hasFrequency = frequency !== undefined && frequency !== null && frequency !== '';
  const unitText = unit != null ? String(unit).trim() : '';
  if (!hasFrequency && !unitText) return '无';
  return `${hasFrequency ? frequency : ''}${unitText}` || '无';
};

// 授权使用显示，未返回时显示“无”。
const formatAuthorize = (value?: number) => {
  if (value === undefined || value === null) return '无';
  return value === 1 ? '是' : '否';
};

// 文件预览状态。
const fileViewerVisible = ref(false);
const currentFileUrl = ref<string>('');
const currentOssId = ref<string | number>('');
const currentFileName = ref('');

// 打开文件预览弹窗，支持传文件 URL 字符串或文件对象。
function openFileViewer(fileOrUrl?: string | FileAttachment | null) {
  if (!fileOrUrl) return;
  if (typeof fileOrUrl === 'string') {
    currentFileUrl.value = fileOrUrl;
    currentOssId.value = '';
    currentFileName.value = '';
  } else {
    if (!fileOrUrl.fileUrl && (fileOrUrl.ossId == null || fileOrUrl.ossId === '')) return;
    currentFileUrl.value = fileOrUrl.fileUrl || (fileOrUrl.fileName ? `/${fileOrUrl.fileName}` : '');
    currentOssId.value = fileOrUrl.ossId || '';
    currentFileName.value = fileOrUrl.fileName || '';
  }
  fileViewerVisible.value = true;
}

/**
 * 支付方式说明文件预览：必须带 fileName（识别后缀）与 ossId（鉴权拉流）
 */
function openDeliveryMethodFilePreview() {
  const listFirst = (detail.deliveryMethodFileFileList || []).find((item) => item && (item.fileUrl || (item.ossId != null && item.ossId !== '')));
  if (listFirst) {
    openFileViewer(listFirst);
    return;
  }
  openFileViewer({
    ossId: detail.deliveryMethodFile,
    fileName: detail.deliveryMethodFileFileName,
    fileUrl: detail.deliveryMethodFileFileUrl
  });
}

// 关联数字产品详情数据。
const detail = reactive<ProductManageDetailVo>({
  productName: '',
  prodNo: '',
  productType: '',
  industry: '',
  timeRangeStart: '',
  timeRangeEnd: '',
  personalInformation: '',
  authorize: 0,
  limitations: '',
  productRegion: '',
  listTime: '',
  updateTime: '',
  description: '',
  providerName: '',
  providerType: '',
  identityId: '',
  dataSample: '',
  dataSampleFileName: '',
  dataSampleFileUrl: '',
  dataSampleList: [],
  complianceStatement: '',
  complianceStatementFileName: '',
  complianceStatementFileUrl: '',
  complianceStatementList: [],
  dataSourceStatement: '',
  dataSourceStatementFileName: '',
  dataSourceStatementFileUrl: '',
  dataSourceStatementList: [],
  securityClassification: '',
  securityClassificationFileName: '',
  securityClassificationFileUrl: '',
  securityClassificationList: [],
  qualityAssessmentReport: '',
  qualityAssessmentReportFileName: '',
  qualityAssessmentReportFileUrl: '',
  qualityAssessmentReportList: [],
  relatedDataResource: '',
  dataResourceId: '',
  dataSubject: '',
  dataSize: 0,
  dataSizeUnit: '',
  updateFrequency: 0,
  updateFrequencyUnit: '',
  deliveryMethod: '',
  pricingWay: '',
  pricingUnit: '',
  pricingAmount: 0,
  deliveryMethodFile: '',
  deliveryMethodFileFileName: '',
  deliveryMethodFileFileUrl: '',
  deliveryMethodFileFileList: []
});

// 页面挂载后加载详情。
onMounted(() => {
  loadDetail();
});

// 解析声明材料文件列表，只取接口返回的 *List 字段；无数据时由模板显示 -。
const resolveDeclarationFiles = (list?: FileAttachment[]): FileAttachment[] => {
  return (list || []).filter((file) => Boolean(file?.fileUrl || (file?.ossId != null && file.ossId !== '')));
};

// 声明信息字段配置，统一按文件列表渲染，支持多文件预览。
const declarationFields = computed(() => [
  { label: '数据样例', files: resolveDeclarationFiles(detail.dataSampleList) },
  { label: '合规性声明', files: resolveDeclarationFiles(detail.complianceStatementList) },
  { label: '数据来源声明', files: resolveDeclarationFiles(detail.dataSourceStatementList) },
  { label: '安全分级分类', files: resolveDeclarationFiles(detail.securityClassificationList) },
  { label: '数据质量、产品价值评估报告', wide: true, files: resolveDeclarationFiles(detail.qualityAssessmentReportList) }
]);

// 加载关联数字产品详情。
const loadDetail = async () => {
  const prodId = route.params.id as string;
  if (!prodId) return;

  try {
    const res: any = await getProductManageDetail(prodId);
    if (res?.data) {
      Object.assign(detail, res.data);
    } else if (res?.code === 200 && res) {
      Object.assign(detail, res);
    }
  } catch {
    // 错误由请求拦截器统一处理
  }
};
</script>

<style lang="scss" scoped>
// 信息项行。
.info-item {
  display: flex;
  min-height: 24px;
  font-size: 14px;
  line-height: 24px;
  word-break: break-all;
}

// 标签文本。
.info-label {
  flex-shrink: 0;
  color: #303133;
}

// 值文本。
.info-value {
  color: #111827;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

// 文件列表值，多文件竖排展示。
.info-value.file-list-value {
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;

  .file-link-item {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
  }

  .file-name-link {
    display: inline-block;
    max-width: 220px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: bottom;
  }
}

// 栅格纵向间距。
:deep(.el-row) {
  row-gap: 24px;
}
</style>
