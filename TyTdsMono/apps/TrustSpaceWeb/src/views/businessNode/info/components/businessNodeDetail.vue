<!--
  标题：         业务节点详情
  功能：         展示业务节点信息和平台地址信息
  说明：         通过路由参数 id 查询详情，接口异常时使用模拟数据兜底
  当前版本：     1.0
  创建信息：     Created by 曹奇虎 on 2026-06-10
  修改记录：
  修改人：        曹奇虎
    - 2026-06-10：新增业务节点详情页面
    - 2026-08-24：平台地址信息"类型"列接入 service_node_type 字典展示 label（修复原硬编码空值导致不显示的问题）
    - 2026-09-21：详情分区标题收进白卡片并加浅灰底
-->
<template>
  <div class="detail-page-layout" v-loading="loading">
    <div class="detail-page-body">
      <BackBar @click="goBack" />
      <div class="detail-card">
      <div class="section-title">基础信息</div>
      <div class="detail-section basic-section">
        <div class="info-panel">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">业务节点标识码：</span>
              <span class="info-value">{{ detail.srvnodeIdentityid || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">业务节点名称：</span>
              <span class="info-value">{{ detail.entryName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">所属法人或其他组织名称：</span>
              <span class="info-value">{{ detail.enterpriseName || '无' }}</span>
            </div>
          </div>
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">所属法人或其他组织标识码：</span>
              <span class="info-value">{{ detail.enterpriseIdentityid || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">版本：</span>
              <span class="info-value">{{ detail.version || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">可信身份凭证：</span>
              <span class="info-value">
                <el-link
                  v-if="detail.certFileDownloadUrl || detail.csrFileUrl"
                  class="cert-link"
                  type="primary"
                  :underline="false"
                  href="#"
                  @click.prevent="downloadIdentityCertificate"
                >
                  点击下载
                </el-link>
                <template v-else>无</template>
              </span>
            </div>
          </div>
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">业务功能简介：</span>
              <span class="info-value">{{ detail.introduction || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">业务功能证明材料：</span>
              <span v-if="supportingDocumentUrl" class="info-value">
                <el-link class="document-link" type="primary" :underline="false" href="#" @click.prevent="openSupportingDocumentPreview">
                  {{ supportingDocumentName }}
                </el-link>
                <!-- <el-link class="document-action" type="primary" :underline="false" href="#" @click.prevent="openSupportingDocumentPreview">
                预览
              </el-link>
              <el-link class="document-action" type="primary" :underline="false" href="#" @click.prevent="downloadSupportingDocument"> 下载 </el-link> -->
              </span>
              <span v-else class="info-value">无</span>
            </div>
            <div class="info-item">
              <span class="info-label">凭证颁发日期：</span>
              <span class="info-value">{{ detail.approveTime || '无' }}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="section-title">平台地址信息</div>
      <div class="detail-section">
        <el-table class="address-table" :data="pagedPlatformAddressList" border>
          <el-table-column prop="serviceUrl" label="IP地址" min-width="180" :formatter="emptyCellFormatter" />
          <el-table-column prop="apiUrl" label="域名" min-width="260" :formatter="emptyCellFormatter" />
          <el-table-column prop="type" label="类型" min-width="160">
            <template #default="{ row }">
              {{ getTypeLabel(row.type) || '无' }}
            </template>
          </el-table-column>
        </el-table>
        <pagination
          v-show="platformAddressList.length > 0"
          v-model:page="addressQueryParams.pageNum"
          v-model:limit="addressQueryParams.pageSize"
          :total="platformAddressList.length"
          @pagination="handleAddressPageChange"
        />
      </div>
    </div>
    </div>

    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :oss-id="previewOssId" />
  </div>
</template>

<script lang="ts" setup name="BusinessNodeDetail">
import { BackBar } from '@trustspace/components';
import { computed, reactive, ref, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { saveAs } from 'file-saver';
import { getBusinessNode } from '@/api/businessNode/info';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { service_node_type } = toRefs<any>(proxy?.useDict('service_node_type'));

const initDetail = () => ({
  srvnodeIdentityid: '',
  entryName: '',
  enterpriseName: '',
  enterpriseIdentityid: '',
  version: '',
  csr: '',
  introduction: '',
  supportingDocumentsFilename: '',
  supDocOssId: '',
  supDocOssIdOssIdFileName: '',
  supDocOssIdOssIdFileUrl: '',
  submitTime: '',
  serviceUrl: '',
  apiUrl: '',
  type: '业务节点',
  addresses: '',
  remark: '',
  reserveNotes: ''
});

const detail = reactive<Record<string, any>>(initDetail());
const platformAddressList = ref<Record<string, any>[]>([]);
const addressQueryParams = reactive({
  pageNum: 1,
  pageSize: 10
});
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewOssId = ref<string | number>('');

const supportingDocumentOssId = computed(() => {
  const rawValue = String(detail.supDocOssId || '');
  if (!rawValue || /^https?:\/\//i.test(rawValue)) return '';
  return rawValue;
});

const supportingDocumentUrl = computed(() => {
  const fileUrl = String(detail.supDocOssIdOssIdFileUrl || '');
  if (fileUrl) return fileUrl;

  const rawValue = String(detail.supDocOssId || '');
  if (/^https?:\/\//i.test(rawValue)) return rawValue;

  const fileName = detail.supDocOssIdOssIdFileName || detail.supportingDocumentsFilename;
  // 当后端只返回 ossId 时，用文件名补齐扩展名，供 FileViewer 识别类型
  return fileName ? `/resource/oss/download/${rawValue}/${fileName}` : '';
});

const supportingDocumentName = computed(() => {
  if (detail.supDocOssIdOssIdFileName || detail.supportingDocumentsFilename) {
    return detail.supDocOssIdOssIdFileName || detail.supportingDocumentsFilename;
  }
  const fileName = supportingDocumentUrl.value.split('/').pop()?.split('?')[0];
  if (!fileName) return '点击预览';
  try {
    return decodeURIComponent(fileName);
  } catch {
    return fileName;
  }
});

const openSupportingDocumentPreview = () => {
  previewFileUrl.value = supportingDocumentUrl.value;
  previewOssId.value = supportingDocumentOssId.value;
  previewVisible.value = true;
};

// 下载业务功能证明材料：有 ossId 走全局 $download.oss 带鉴权下载，否则用文件直链兜底
// const downloadSupportingDocument = () => {
//   if (supportingDocumentOssId.value) {
//     proxy?.$download.oss(supportingDocumentOssId.value);
//     return;
//   }

//   const downloadUrl = supportingDocumentUrl.value;
//   if (!downloadUrl) {
//     ElMessage.warning('暂无可下载的业务功能证明材料');
//     return;
//   }
//   window.open(downloadUrl, '_blank', 'noopener');
// };

// 下载可信身份凭证：跨域直链下 a[download] 会被浏览器忽略，需拉取 Blob 后以指定文件名保存
const downloadIdentityCertificate = async () => {
  const downloadUrl = String(detail.certFileDownloadUrl || detail.csrFileUrl).trim();
  if (!downloadUrl) {
    ElMessage.warning('暂无可下载的可信身份凭证');
    return;
  }

  // 下载文件名优先使用凭证请求文件名，缺失时回退解析下载地址
  const fileName = detail.csrOssIdFileName || decodeURIComponent(downloadUrl.split('/').pop()?.split('?')[0] || '可信身份凭证');
  try {
    const response = await fetch(downloadUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    saveAs(await response.blob(), fileName);
  } catch {
    ElMessage.error('下载文件出现错误，请联系管理员！');
  }
};

const pagedPlatformAddressList = computed(() => {
  const startIndex = (addressQueryParams.pageNum - 1) * addressQueryParams.pageSize;
  const endIndex = startIndex + addressQueryParams.pageSize;
  return platformAddressList.value.slice(startIndex, endIndex);
});

/** 单元格空值占位：无值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

// 业务功能类型为多选，后端以逗号分隔字符串存储；逐个映射字典 label 后拼接展示
const getTypeLabel = (value?: string | number) => {
  if (value === undefined || value === null || value === '') return '';
  return String(value)
    .split(',')
    .filter(Boolean)
    .map((item) => service_node_type.value?.find((option: any) => String(option.value) === item)?.label || item)
    .join('、');
};

// 详情加载状态（配合 v-loading）
const loading = ref(false);

// 获取详情信息
const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) return;
  const params = {
    nodeId: route.params.id as string
  };
  loading.value = true;
  try {
    const res = await getBusinessNode(params);
    const data = res.data || {};
    Object.assign(detail, initDetail(), data);
    platformAddressList.value = data.addresses;
    addressQueryParams.pageNum = 1;
  } catch (err) {
    console.error('业务节点详情加载失败：', err);
  } finally {
    loading.value = false;
  }
};

const handleAddressPageChange = () => {
  // 分页组件通过 v-model 自动更新页码和每页条数
};

const goBack = () => {
  router.back();
};

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.document-link {
  max-width: calc(100% - 200px);
  color: #177fff;
  cursor: pointer;

  :deep(.el-link__inner) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

// 预览/下载操作：与文件名链接同一套蓝色文字链样式
.document-action {
  margin-left: 12px;
  color: #177fff;
  cursor: pointer;
}

.cert-link {
  color: #177fff;
  cursor: pointer;
}

.address-table {
  width: 100%;
  margin-top: 0;

  :deep(.el-table__header th) {
    height: 44px;
    color: #303133;
    font-weight: 600;
    background: #f0f0f0;
  }

  :deep(.el-table__body td) {
    height: 58px;
    color: #303133;
  }
}
</style>
