<!--
  标题：      MainDetail.vue
  功能：      [异议详情页]
  说明：      展示异议详情，含数据资源信息/公示记录/异议记录
  当前版本：   1.1
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：
  修改人：        沈鑫
    - 2026-07-22：接入数据产品公示详情接口、流程节点时间与证书文件预览下载
    - 2026-09-08：证书文件预览下载改用统一 FileViewer 组件，支持证书文件列表多文件展示
    - 2026-09-08：FileViewer 不透传 file-url（详情返回为 /oss/preview/{id} 无扩展名，会被误提取后缀导致走“不支持预览”分支），仅传 file-name + oss-id
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-09-16：产品标识码为空时不再走蓝色链接样式；表格无数据占位统一为「无」
    -  2026-09-21：详情分区标题收进白卡片并加浅灰底 (修改人：yaolei)
    -  2026-10-22：基础信息「数据产品名称」改为「产品名称」；数据产品标识码改为普通文本不可点 (修改人：yaolei)
    -  2026-11-13：异议状态文案改走字典 objection_handle_status；分区显隐/已处理异议过滤由「字典中文文案比较」改为直接按接口原始码值判断（'0'/'2'/'4'、'SUBMITTED'/'VALID'/'INVALID'）；状态回显统一 dict-tag，移除常量映射与文案函数 (修改人：沈鑫)
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="$router.back()" />

      <div class="detail-card">
        <div v-if="progressSteps.length" class="detail-section">
          <ProgressSteps :steps="progressSteps" />
        </div>

        <div class="section-title">数据产品信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">产品名称：</span>
                <span class="info-value">{{ productInfo.name }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">数据产品标识码：</span>
                <span class="info-value">{{ productInfo.code || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">产品持有方：</span>
                <span class="info-value">{{ productInfo.holder }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">状态：</span>
                <span class="info-value">
                  <dict-tag :options="data_resource_publicity_status" :value="detail.status" />
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">异议数：</span>
                <span class="info-value">{{ productInfo.disputeCount }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">待处理：</span>
                <span class="info-value">{{ productInfo.pendingCount }}</span>
              </div>
            </div>
          </div>
        </div>

        <template v-if="detail.status === '4'">
          <div class="section-title">公示记录</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">公示开始时间：</span>
                  <span class="info-value">{{ publicRecord.startTime }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">公示预计结束时间：</span>
                  <span class="info-value">{{ publicRecord.endTime }}</span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <div class="section-title">异议记录</div>
        <div class="detail-section">
          <el-table :data="pagedRecords" size="small" border class="field-table">
            <el-table-column prop="index" label="序号" width="60" />
            <el-table-column prop="disputer" label="异议人" min-width="60" />
            <el-table-column prop="phone" label="联系电话" width="130" />
            <el-table-column prop="submitTime" label="提交时间" width="200" />
            <el-table-column prop="description" label="异议说明" min-width="200" show-overflow-tooltip />
            <el-table-column prop="status" label="状态" width="150">
              <template #default="{ row }">
                <dict-tag :options="objection_handle_status" :value="row.statusCode" />
              </template>
            </el-table-column>
            <el-table-column prop="handleResult" label="处理说明" min-width="180" show-overflow-tooltip />
          </el-table>
          <pagination v-show="total > 0" v-model:page="page.pageNum" v-model:limit="page.pageSize" :total="total" small />
        </div>

        <template v-if="detail.status === '4'">
          <div class="section-title">证书信息</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">证书编号：</span>
                  <span class="info-value">{{ certInfo.code }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">颁证日期：</span>
                  <span class="info-value">{{ certInfo.issueDate }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">有效期至：</span>
                  <span class="info-value">{{ certInfo.expireDate }}</span>
                </div>
                <div class="info-item cert-file-item">
                  <span class="info-label">证书文件：</span>
                  <span class="info-value cert-file-list">
                    <template v-if="certFiles.length">
                      <span v-for="file in certFiles" :key="file.ossId" class="cert-file-wrap">
                        <el-icon class="file-icon"><Document /></el-icon>
                        <el-button type="primary" link @click="previewCert(file)">{{ file.fileName || '证书文件' }}</el-button>
                      </span>
                    </template>
                    <span v-else>无</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <template v-if="detail.status === '0'">
          <div class="section-title">公示信息</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">公示开始时间：</span>
                  <span class="info-value">{{ publicDisplayInfo.startTime }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">公示预计结束时间：</span>
                  <span class="info-value">{{ publicDisplayInfo.endTime }}</span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <template v-if="detail.status === '2'">
          <div class="section-title">已作废</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">处理说明：</span>
                  <span class="info-value">{{ cancelledInfo.handleResult }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">作废时间：</span>
                  <span class="info-value">{{ cancelledInfo.cancelTime }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">操作人：</span>
                  <span class="info-value">{{ cancelledInfo.operator }}</span>
                </div>
              </div>
            </div>
            <el-table :data="cancelledDisputeRecords" size="small" border class="field-table cancelled-dispute-table">
              <el-table-column prop="index" label="序号" width="60" />
              <el-table-column prop="disputer" label="异议人" min-width="160" />
              <el-table-column prop="phone" label="联系电话" width="130" />
              <el-table-column prop="submitTime" label="提交时间" width="160" />
              <el-table-column prop="description" label="异议说明" min-width="300" show-overflow-tooltip />
              <el-table-column prop="status" label="状态" width="120">
                <template #default="{ row }">
                  <dict-tag :options="objection_handle_status" :value="row.statusCode" />
                </template>
              </el-table-column>
            </el-table>
          </div>
        </template>
      </div>
    </div>

    <!-- 证书文件预览弹窗：复用统一 FileViewer 组件，弹窗内支持下载 -->
    <FileViewer
      v-if="previewVisible && previewFile"
      v-model="previewVisible"
      show-download
      :file-name="previewFile.fileName || ''"
      :oss-id="previewFile.ossId || ''"
    />
  </div>
</template>

<script lang="ts" setup name="DisputeMainDetail">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { useRoute } from 'vue-router';
import { Document } from '@element-plus/icons-vue';
import { BackBar } from '@trustspace/components';
import { ElMessage } from 'element-plus';
import { getProductPublicityDetail } from '@/api/dataResource/productDispute';
import type { ProductPublicityCertificateFile, ProductPublicityListVo, ProductPublicityObjectionVo } from '@/api/dataResource/productDispute/types';
import FileViewer from '@/components/FileViewer/index.vue';
import ProgressSteps from '@/components/ProgressSteps/index.vue';
import type { ProgressStepItem } from '@/components/ProgressSteps/types';

interface DictOption {
  label: string;
  value: string;
}

interface DisputeRecord {
  index: number;
  disputer: string;
  phone: string;
  submitTime: string;
  description: string;
  /** 状态原始码值（SUBMITTED / VALID / INVALID / WITHDRAWN），供 dict-tag 回显与逻辑判断 */
  statusCode: string;
  handleResult: string;
}

const { proxy } = getCurrentInstance() as any;
const { data_resource_publicity_status, objection_handle_status } = toRefs(
  proxy?.useDict('data_resource_publicity_status', 'objection_handle_status') as {
    data_resource_publicity_status: DictOption[];
    objection_handle_status: DictOption[];
  }
);

const route = useRoute();
const publicityId = computed(() => String(route.params.id || ''));
const detail = ref<ProductPublicityListVo>({});

/**
 * 公示状态分区显隐直接按接口原始码值判断（字典 data_resource_publicity_status 仅负责 dict-tag 回显）：
 * 0 公示中 / 1 异议处理中 / 2 已作废 / 3 已公示 / 4 已颁证
 * 异议处理状态码值（字典 objection_handle_status）：
 * SUBMITTED 待处理 / VALID 已审定（有效） / INVALID 已审定（无效） / WITHDRAWN 已撤回
 */

/** 流程步骤：直接映射后端 approvalProgress.nodes */
const progressSteps = computed<ProgressStepItem[]>(() => {
  const nodes = detail.value.approvalProgress?.nodes ?? [];
  return nodes.map((node) => ({
    label: node.nodeName || node.statusText || '无',
    time: node.finishTime || '',
    status: node.status,
    key: node.nodeCode
  }));
});

/**
 * 详情接口的 objectionGroups 是按处理结果分组的，这里拍平成表格行，便于分页展示。
 */
const allDisputeRecords = computed<DisputeRecord[]>(() => {
  const list: DisputeRecord[] = [];
  (detail.value.objectionGroups || []).forEach((group) => {
    (group.objections || []).forEach((item: ProductPublicityObjectionVo) => {
      const statusCode = item.handleStatus || group.handleStatus || '';
      list.push({
        index: list.length + 1,
        disputer: item.objectorName || '无',
        phone: item.contactPhone || '无',
        submitTime: item.submitTime || '无',
        description: item.objectionContent || '无',
        statusCode,
        handleResult: item.handleOpinion || group.handleOpinion || '无'
      });
    });
  });
  return list;
});

const productInfo = computed(() => ({
  name: detail.value.productName || '无',
  code: detail.value.prodNo || '无',
  holder: detail.value.providerName || '无',
  disputeCount: detail.value.objectionCount ?? '无',
  pendingCount: detail.value.unhandledCount ?? '无'
}));

const publicRecord = computed(() => ({
  startTime: detail.value.publicityStartAt || '无',
  endTime: detail.value.publicityEndAt || '无'
}));

/**
 * 证书文件列表：与产品证书详情页一致，只要后端返回文件名即展示；
 * 是否可预览由点击时按 ossId 是否齐全判断（FileViewer 以 oss-id 鉴权拉流渲染）。
 */
const certFiles = computed<ProductPublicityCertificateFile[]>(() => detail.value.certificateOssIdList || []);

const certInfo = computed(() => ({
  code: detail.value.certificateNo || '无',
  issueDate: detail.value.certificateTime || '无',
  expireDate: detail.value.expireDate || '无'
}));

const publicDisplayInfo = computed(() => ({
  startTime: detail.value.publicityStartAt || '无',
  endTime: detail.value.publicityEndAt || '无'
}));

const cancelledInfo = computed(() => ({
  handleResult: detail.value.invalidReason || '无',
  cancelTime: detail.value.invalidTime || '无',
  operator: detail.value.invalidBy ? String(detail.value.invalidBy) : '无'
}));

const cancelledDisputeRecords = computed(() => {
  // 已作废区块只展示「审定有效」的异议，按原始码值过滤
  return allDisputeRecords.value.filter((item) => item.statusCode === 'VALID');
});

const page = reactive({ pageNum: 1, pageSize: 5 });
const total = computed(() => allDisputeRecords.value.length);

const pagedRecords = computed(() => {
  const start = (page.pageNum - 1) * page.pageSize;
  return allDisputeRecords.value.slice(start, start + page.pageSize);
});

/** 详情加载状态（配合 v-loading） */
const loading = ref(false);

/**
 * 获取详情数据
 * 详情页只依赖路由参数中的 publicityId，避免从列表页传整行数据导致前后状态不一致。
 */
const loadDetail = async () => {
  if (!publicityId.value) {
    return;
  }
  loading.value = true;
  try {
    const res = await getProductPublicityDetail({ publicityId: publicityId.value });
    detail.value = res.data || {};
  } catch (err) {
    console.error('产品公示详情加载失败：', err);
  } finally {
    loading.value = false;
  }
};

/**
 * 打开证书文件预览，复用统一 FileViewer 组件（内部支持 pdf/office/图片在线预览与下载）。
 * FileViewer 在线预览/下载都依赖 oss-id（鉴权 download 拉流），
 * 文件仅含 fileUrl 时无法在线渲染，故此处以 oss-id 是否齐全作为可预览条件。
 */
const previewVisible = ref(false);
const previewFile = ref<ProductPublicityCertificateFile | null>(null);

const previewCert = (file: ProductPublicityCertificateFile) => {
  if (!(file?.ossId !== '' && file?.ossId != null)) {
    ElMessage.info('暂无证书文件预览');
    return;
  }
  previewFile.value = file;
  previewVisible.value = true;
};

onMounted(() => {
  loadDetail();
});
</script>

<style lang="scss" scoped>
.cert-file-item {
  grid-column: 1 / -1;
}

.cert-file-list {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.cert-file-wrap {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.file-icon {
  color: #177fff;
  font-size: 16px;
}

.cancelled-dispute-table {
  margin-top: 16px;
}
</style>
