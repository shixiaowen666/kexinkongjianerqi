<!--
  标题：      mainDetail.vue
  功能：      数据资源公示详情
  说明：      展示公示详情，含流程进度/数据资源信息/公示记录/异议记录/证书或作废信息
  当前版本：   1.2
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-07-20
  修改内容：      联调 GET /basic-support/resource-publicity/{publicityId}，字段对齐 DataResourcePublicityVo
                流程步骤条：已完成绿底白勾，进行中蓝底白数字，未进行灰底白数字
    -  2026-09-15：空值展示由“-”改为“无”
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      异议状态列改用字典 data_resource_publicity_objection_status 渲染（dict-tag），移除本地圆点配色
    -  2026-09-21：详情分区标题收进白卡片并加浅灰底 (修改人：yaolei)
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="$router.back()" />

      <div class="detail-card">
        <!-- 流程步骤条：done 绿底白勾 / processing 蓝底白数字 / pending 灰底白数字 / back 红底白叉 -->
        <div v-if="progressSteps.length" class="detail-section">
          <ProgressSteps :steps="progressSteps" />
        </div>

        <!-- 数据资源信息 -->
        <div class="section-title">数据资源信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">资源名称：</span>
                <span class="info-value">{{ detail.resourceName || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">资源标识码：</span>
                <span class="info-value">{{ detail.resourceNo || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">资源持有人：</span>
                <span class="info-value">{{ detail.resourceOwner || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">状态：</span>
                <span class="info-value">
                  <dict-tag :options="data_resource_publicity_status" :value="detail.status" />
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">异议数：</span>
                <span class="info-value">{{ detail.objectionCount ?? '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">待处理：</span>
                <span class="info-value">{{ detail.unhandledCount ?? '无' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 公示记录 -->
        <div class="section-title">公示记录</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">公示开始时间：</span>
                <span class="info-value">{{ detail.publicityStartAt || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">公示结束时间：</span>
                <span class="info-value">{{ detail.publicityEndAt || '无' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 异议记录 -->
        <div class="section-title">异议记录</div>
        <div class="detail-section">
          <el-table :data="pagedObjectionList" size="small" border class="field-table">
            <el-table-column type="index" label="序号" width="60" />
            <el-table-column prop="objectorName" label="异议人" min-width="160" show-overflow-tooltip />
            <el-table-column prop="contactPhone" label="联系电话" width="130" />
            <el-table-column prop="submitTime" label="提交时间" min-width="180" />
            <el-table-column prop="objectionContent" label="异议说明" min-width="280" show-overflow-tooltip />
            <el-table-column prop="handleStatus" label="状态" width="160">
              <template #default="{ row }">
                <dict-tag :options="data_resource_publicity_objection_status" :value="row.handleStatus" />
              </template>
            </el-table-column>
            <el-table-column prop="handleOpinion" label="处理说明" min-width="180" show-overflow-tooltip />
          </el-table>
          <pagination v-show="objectionTotal > 0" v-model:page="page.pageNum" v-model:limit="page.pageSize" :total="objectionTotal" small />
        </div>

        <!-- 已颁证 status=3 -->
        <template v-if="String(detail.status) === '3'">
          <div class="section-title">证书信息</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">证书编号：</span>
                  <span class="info-value">{{ detail.certificateNo || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">颁证日期：</span>
                  <span class="info-value">{{ detail.certificateIssueTime || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">有效期至：</span>
                  <span class="info-value">{{ detail.certificateExpireTime || '无' }}</span>
                </div>
                <div class="info-item cert-file-item">
                  <span class="info-label">证书文件：</span>
                  <span class="info-value cert-file-list">
                    <template v-if="certificateFileList.length">
                      <span v-for="file in certificateFileList" :key="file.ossId || file.fileUrl" class="cert-file-wrap">
                        <el-icon class="file-icon"><Document /></el-icon>
                        <el-button type="primary" link>
                          {{ file.fileName || '无' }}
                        </el-button>
                        <el-button type="primary" link @click="previewCertificate(file)">预览</el-button>
                        <el-button type="primary" link @click="downloadCertificate(file)">下载</el-button>
                      </span>
                    </template>
                    <span v-else>无</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
          <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" :show-download="true" />
        </template>

        <!-- 公示中 status=0 -->
        <template v-if="String(detail.status) === '0'">
          <div class="section-title">公示信息</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">公示开始时间：</span>
                  <span class="info-value">{{ detail.publicityStartAt || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">公示预计结束时间：</span>
                  <span class="info-value">{{ detail.publicityEndAt || '无' }}</span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 已作废 status=2 -->
        <template v-if="String(detail.status) === '2'">
          <div class="section-title">已作废</div>
          <div class="detail-section">
            <div class="info-panel">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">处理说明：</span>
                  <span class="info-value">{{ detail.invalidOpinion || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">作废时间：</span>
                  <span class="info-value">{{ detail.invalidTime || '无' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">操作人：</span>
                  <span class="info-value">{{ detail.invalidOperatorName || '无' }}</span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="DisputeMainDetail">
import { reactive, computed, ref, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute } from 'vue-router';
import { Document } from '@element-plus/icons-vue';
import { BackBar } from '@trustspace/components';
import { ElMessage } from 'element-plus';
import { getResourcePublicity } from '@/api/dataResource/dispute';
import type { ResourcePublicityCertificateOssVO, ResourcePublicityObjectionVO, ResourcePublicityVO } from '@/api/dataResource/dispute/types';
import ProgressSteps from '@/components/ProgressSteps/index.vue';
import type { ProgressStepItem } from '@/components/ProgressSteps/types';
import FileViewer from '@/components/FileViewer/index.vue';

const route = useRoute();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_publicity_status, data_resource_publicity_objection_status } = toRefs<any>(
  proxy?.useDict('data_resource_publicity_status', 'data_resource_publicity_objection_status')
);

const loading = ref(false);
const detail = reactive<ResourcePublicityVO>({});
const page = reactive({ pageNum: 1, pageSize: 5 });
const previewVisible = ref(false);
const previewOssId = ref<string | number>('');
const previewFileName = ref('');
const previewFileUrl = ref('');

/** 证书文件列表 */
const certificateFileList = computed<ResourcePublicityCertificateOssVO[]>(() => detail.certificateOssIdList ?? []);

/** 预览证书 */
const previewCertificate = (file?: ResourcePublicityCertificateOssVO) => {
  if (!file?.ossId && !file?.fileUrl) {
    ElMessage.info('暂无证书预览文件');
    return;
  }
  previewOssId.value = file.ossId || '';
  previewFileName.value = file.fileName || '';
  previewFileUrl.value = file.fileUrl || '';
  previewVisible.value = true;
};

/** 下载证书（使用 ossId） */
const downloadCertificate = async (file?: ResourcePublicityCertificateOssVO) => {
  if (!file?.ossId) {
    ElMessage.info('暂无证书下载文件');
    return;
  }
  await (proxy as any)?.$download?.oss?.(file.ossId);
};

// ========== 计算属性 ==========
/** 流程节点 */
const progressSteps = computed<ProgressStepItem[]>(() =>
  (detail.progress?.nodes ?? []).map((node) => ({
    label: node.nodeName || '无',
    time: node.finishTime || '',
    status: node.status,
    key: node.nodeCode
  }))
);

/** 异议列表总数 */
const objectionTotal = computed(() => detail.objectionList?.length ?? 0);

/** 异议列表分页 */
const pagedObjectionList = computed<ResourcePublicityObjectionVO[]>(() => {
  const list = detail.objectionList ?? [];
  const start = (page.pageNum - 1) * page.pageSize;
  return list.slice(start, start + page.pageSize);
});

// ========== 详情加载 ==========
/** 加载公示详情 */
const loadDetail = async () => {
  const publicityId = route.params.id as string;
  if (!publicityId) return;

  loading.value = true;
  try {
    const res = await getResourcePublicity(publicityId);
    Object.keys(detail).forEach((key) => delete (detail as Record<string, any>)[key]);
    Object.assign(detail, res.data || {});
    page.pageNum = 1;
  } catch (err) {
    console.error('资源公示详情加载失败：', err);
  } finally {
    loading.value = false;
  }
};

// ========== 生命周期 ==========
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
</style>
