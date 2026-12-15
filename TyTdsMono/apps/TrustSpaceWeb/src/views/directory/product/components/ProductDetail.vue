<!--
  标题：      ProductDetail.vue
  功能：      [数据产品详情页]
  说明：      展示数据产品完整信息，含基础信息/产品信息/声明信息/数据概览/字段列表/出参字段/登记记录/上架记录
  当前版本：   1.3
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：
    2026-06-10  对齐 global/DataProduct 布局
    2026-08-03：添加上架记录
    2026-09-21：详情分区标题收进白卡片并加浅灰底
    2026-10-22：基础信息「数据产品名称」改为「产品名称」
    2026-11-09：产品描述下方增加缩略图 yaolei
  修改人：       沈鑫
    -  2026-11-09：覆盖时间范围改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；移除 formatCoverTime 引用
    -  2026-11-23：日志存证入口（fromLogEvidence）隐藏登记记录/上架记录卡片，下方新增审批记录卡片（AuditTimeline 展示 approvalProgress.nodes）；审批记录卡片上移至日志存证详情页「存证信息」下方，组件改为加载详情后 emit 审批节点
-->
<template>
  <div :class="embedded ? '' : 'detail-page-layout'">
    <div :class="{ 'detail-page-body': !embedded }">
      <BackBar v-if="!embedded" @click="$router.back()" />

      <div :class="{ 'detail-card': !embedded }">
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
            <span class="info-value">{{ displayText(detail.industryCategoryName) }}</span>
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
            <span class="info-label">覆盖时间范围：</span>
            <!-- 覆盖时间范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
            <span class="info-value">
              <TimeRangeText :start="detail.coverStartTime ?? ''" :end="detail.coverEndTime ?? ''" placeholder="无" />
            </span>
          </div>
          <div class="info-item">
            <span class="info-label">地域分类：</span>
            <span class="info-value">{{ displayText(detail.productRegion) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">使用限制：</span>
            <span class="info-value">{{ displayText(detail.useLimit) }}</span>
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
            <span class="info-label">持有方名称：</span>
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
                    ossId: detail.dataProductOthersEntity?.dataSampleOssId,
                    fileName: detail.dataProductOthersEntity?.dataSampleFileName
                  })
                "
              >
                {{ detail.dataProductOthersEntity?.dataSampleFileName || '无' }}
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
                    ossId: detail.dataProductOthersEntity?.complianceAndLegalStatementOssId,
                    fileName: detail.dataProductOthersEntity?.complianceAndLegalStatementFileName
                  })
                "
              >
                {{ detail.dataProductOthersEntity?.complianceAndLegalStatementFileName || '无' }}
              </el-link>
            </span>
          </div>
          <div class="info-item">
            <span class="info-label">数据来源声明：</span>
            <span class="info-value">
              <el-link
                type="primary"
                underline="never"
                @click="
                  openFilePreview({
                    ossId: detail.dataProductOthersEntity?.dataSourceStatementOssId,
                    fileName: detail.dataProductOthersEntity?.dataSourceStatementFileName
                  })
                "
              >
                {{ detail.dataProductOthersEntity?.dataSourceStatementFileName || '无' }}
              </el-link>
            </span>
          </div>
          <div class="info-item">
            <span class="info-label">安全分级分类：</span>
            <span class="info-value">
              <el-link
                type="primary"
                underline="never"
                style="margin-left: 12px"
                @click="
                  openFilePreview({
                    ossId: detail.dataProductOthersEntity?.safeLevelOssId,
                    fileName: detail.dataProductOthersEntity?.safeLevelFileName
                  })
                "
                >{{ detail.dataProductOthersEntity?.safeLevelFileName || '无' }}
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
                    ossId: detail.dataProductOthersEntity?.evaluationReportOssId,
                    fileName: detail.dataProductOthersEntity?.evaluationReportFileName
                  })
                "
              >
                {{ detail.dataProductOthersEntity?.evaluationReportFileName || '无' }}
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

      <template v-if="!fromLogEvidence">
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
      </template>
      </div>
    </div>

    <!-- 文件预览弹窗（打开时再挂载，避免 pdfjs 预构建拖垮整页） -->
    <FileViewer v-if="previewVisible" v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" />
  </div>
</template>

<script lang="ts" setup name="ProductDetail">
import { getDataProductDetail } from '@/api/directory/product';
import { ProductDetail } from '@/api/directory/product/types';
import { displayText, formatYesNo, formatDictText, formatRelatedData, formatDataScale } from '@/utils/formatter';
import { BackBar, TimeRangeText } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';
import { useRoute } from 'vue-router';

const props = withDefaults(
  defineProps<{
    /** 外部嵌入时使用关联业务主键查询详情。 */
    productId?: string;
    /** 嵌入生命周期详情时隐藏自身返回栏。 */
    embedded?: boolean;
    /** 日志存证详情页嵌入时：隐藏登记记录/上架记录卡片，并展示审批记录卡片。 */
    fromLogEvidence?: boolean;
  }>(),
  { productId: '', embedded: false, fromLogEvidence: false }
);

const route = useRoute();
const detail = reactive<Partial<ProductDetail>>({ dataProductOthersEntity: {} });
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 产品类型
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
// 数据主体
const { data_subject } = toRefs<any>(proxy?.useDict('data_subject'));
// 数据规模单位
const { data_size_unit } = toRefs<any>(proxy?.useDict('data_size_unit'));
// 更新频率
const { update_frequency } = toRefs<any>(proxy?.useDict('update_frequency'));
// 交付方式
const { delivery_type } = toRefs<any>(proxy?.useDict('delivery_type'));
// 持有方类型
const { provider_type } = toRefs<any>(proxy?.useDict('provider_type'));

/** 文件预览弹窗 */
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

/**
 * 打开文件预览
 * 无 fileUrl 时用 fileName 识别类型，再用 ossId 鉴权下载
 */
const openFilePreview = (file?: string | { url?: string; ossId?: string | number; fileName?: string }) => {
  if (typeof file === 'string') {
    if (!file) {
      ElMessage.warning('暂无可预览文件');
      return;
    }
    previewFileUrl.value = file;
    previewFileName.value = '';
    previewOssId.value = '';
    previewVisible.value = true;
    return;
  }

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

/** 对外事件：详情加载完成后抛出审批进度节点，供父页面（日志存证详情）在「存证信息」下方渲染审批记录卡片。 */
const emit = defineEmits<{ (e: 'approval-progress', nodes: ApprovalProgressNode[]): void }>();

/** 审批记录节点列表：取详情接口返回的审批进度节点 */
const auditNodes = computed(() => detail.approvalProgress?.nodes || []);

// 获取详情
const getDetail = async () => {
  const productId = props.productId || (route.params.id as string);
  if (!productId) return;
  const res = await getDataProductDetail(productId);
  Object.assign(detail, res.data);
  emit('approval-progress', auditNodes.value);
};

// 初始化
onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.info-item2 {
  grid-column: 1 / -1;
  align-items: flex-start;
}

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

.info-link {
  font-size: 14px;
}
</style>
