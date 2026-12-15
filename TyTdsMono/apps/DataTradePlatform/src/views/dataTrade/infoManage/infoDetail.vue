<!--
  标题：      infoDetail.vue
  功能：      新闻详情页面
  说明：      复用资源详情页布局样式，展示基本信息、正文、封面图与附件
  当前版本：   1.1
  开发信息：   Created by 黄斌斌 2026-07-23
  修改记录：   郭旭东 2026-09-17 按设计稿调整为白底容器 + 浅灰区块标题条
               yaolei 2026-10-24 上架状态文案改为未上架、已上架
               yaolei 2026-11-10 基本信息改为三列；label 与内容顶对齐
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <!-- 页面标题：公共 BackBar（统一样式，点击逻辑沿用 goBack） -->
      <BackBar @click="goBack" />
      <!-- 详情内容白底容器 -->
      <div class="detail-card">
        <!-- 基本信息 -->
        <div class="section-title">基本信息</div>
        <div class="detail-section">
          <div class="info-panel info-panel--grid">
            <div class="info-item">
              <span class="info-label">新闻标题：</span>
              <span class="info-value">{{ detail.newsTitle || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">作者：</span>
              <span class="info-value">{{ detail.author || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">类别：</span>
              <span class="info-value">{{ categoryLabel }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">发布时间：</span>
              <span class="info-value">{{ detail.publishTime || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <span class="info-value">
                <dict-tag :options="info_publish_status" :value="detail.publishStatus" />
              </span>
            </div>
          </div>
        </div>

        <div class="section-title">正文内容</div>
        <div class="detail-section">
          <div class="info-panel">
            <div v-if="detail.newsContent" class="news-content" v-html="detail.newsContent"></div>
            <div v-else class="empty-text">暂无正文</div>
          </div>
        </div>

        <div class="section-title">封面图片资源</div>
        <div class="detail-section">
          <div class="info-panel">
            <div v-if="coverFile" class="cover-resource">
              <el-image
                :src="coverFile.fileUrl"
                :preview-src-list="[coverFile.fileUrl!]"
                fit="contain"
                class="cover-thumb"
              />
              <div class="file-meta">
                <div class="file-name">{{ coverFile.fileName || '封面图片' }}</div>
                <div class="file-sub">{{ getFileMetaText(coverFile.fileName) }}</div>
                <el-link type="primary" underline="never" class="download-link" @click="handleDownload(coverFile)">
                  <el-icon class="download-icon"><Download /></el-icon>
                  下载
                </el-link>
              </div>
            </div>
            <div v-else class="empty-text">暂无封面图片</div>
          </div>
        </div>

        <div class="section-title">附件资源</div>
        <div class="detail-section">
          <div class="info-panel">
            <template v-if="attachmentList.length">
              <div
                v-for="item in attachmentList"
                :key="String(item.ossId || item.fileUrl)"
                class="attachment-item"
              >
                <div class="attachment-left">
                  <img :src="getFileIcon(item.fileName)" class="file-type-icon" alt="" />
                  <div class="file-meta">
                    <div class="file-name">{{ item.fileName || '附件' }}</div>
                    <div class="file-sub">{{ getFileMetaText(item.fileName) }}</div>
                  </div>
                </div>
                <el-link type="primary" underline="never" class="download-link" @click="handleDownload(item)">
                  <el-icon class="download-icon"><Download /></el-icon>
                  下载
                </el-link>
              </div>
            </template>
            <div v-else class="empty-text">暂无附件</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="InfoDetail">
import { Download } from '@element-plus/icons-vue';
import { BackBar } from '@trustspace/components';
import { getDataTradeNewsDetail } from '@/api/dataTrade/infoManage';
import type { NewsFileItem, NewsFormData } from '@/api/dataTrade/infoManage/types';
import { getDictLabel } from '@/utils/dict';
import { getOssObjectDownload } from '@/api/dataManagement/listingManagement';
import { blobValidate } from '@/utils/ruoyi';
import { saveAs } from 'file-saver';
import PDFIcon from '@/assets/images/PDF_icon.png';
import WordIcon from '@/assets/images/DOC_icon.png';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { news_category, info_publish_status } = toRefs<any>(proxy?.useDict('news_category', 'info_publish_status'));

const loading = ref(false);
const downloading = ref(false);
const detail = ref<NewsFormData>({
  newsTitle: '',
  category: ''
});

const categoryLabel = computed(() => getDictLabel(detail.value.category, news_category.value || []) || '无');

const coverFile = computed<NewsFileItem | null>(() => {
  const list = detail.value.coverImgList || [];
  if (list.length) return list[0];
  if (detail.value.coverImgFileUrl) {
    return {
      ossId: detail.value.coverImg,
      fileName: detail.value.coverImgFileName || '封面图片',
      fileUrl: detail.value.coverImgFileUrl
    };
  }
  return null;
});

const attachmentList = computed(() => detail.value.attachmentList || []);

const getFileExt = (fileName?: string) => {
  const name = (fileName || '').toLowerCase();
  const idx = name.lastIndexOf('.');
  if (idx < 0) return 'file';
  return name.slice(idx + 1);
};

/** 按后缀返回附件图标：pdf → PDFIcon，doc/docx → WordIcon */
const getFileIcon = (fileName?: string) => {
  const ext = getFileExt(fileName);
  if (ext === 'pdf') return PDFIcon;
  if (ext === 'doc' || ext === 'docx') return WordIcon;
  return WordIcon;
};

const getFileMetaText = (fileName?: string) => {
  const ext = getFileExt(fileName);
  if (ext === 'doc' || ext === 'docx') return 'Word';
  if (ext === 'pdf') return 'PDF';
  if (ext === 'png') return 'PNG';
  if (ext === 'jpg' || ext === 'jpeg') return 'JPG';
  if (ext === 'gif') return 'GIF';
  if (ext === 'webp') return 'WEBP';
  return ext.toUpperCase() || 'FILE';
};

/** 下载文件 */
const handleDownload = async (file: NewsFileItem) => {
  if (file.ossId == null || file.ossId === '') {
    ElMessage.warning('暂无可下载文件');
    return;
  }
  if (downloading.value) return;
  downloading.value = true;
  try {
    // request 拦截器对 blob 会直接返回 Blob
    const res = (await getOssObjectDownload(String(file.ossId))) as unknown as Blob;
    if (!blobValidate(res)) {
      const text = await res.text();
      try {
        const json = JSON.parse(text);
        ElMessage.error(json.msg || json.message || '下载失败');
      } catch {
        ElMessage.error('下载失败');
      }
      return;
    }
    saveAs(new Blob([res]), file.fileName || 'download');
  } catch {
    ElMessage.error('下载失败，请稍后重试');
  } finally {
    downloading.value = false;
  }
};

const goBack = () => {
  router.back();
};

const loadDetail = async () => {
  const id = String(route.params.id || '');
  if (!id) {
    ElMessage.error('缺少新闻 ID');
    return;
  }
  loading.value = true;
  try {
    const res = await getDataTradeNewsDetail(id);
    detail.value = ((res as { data?: NewsFormData }).data ?? res) as NewsFormData;
  } catch {
    ElMessage.error('获取新闻详情失败');
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadDetail();
});
</script>

<style lang="scss" scoped>
.status-online {
  color: #177fff;
}

.status-offline {
  color: #bc2946;
}

.status-draft {
  color: #999999;
}

.news-content {
  color: #404040;
  line-height: 24px;
  word-break: break-word;

  :deep(p) {
    margin: 0 0 12px;
  }

  :deep(img),
  :deep(video) {
    max-width: 100%;
    height: auto;
  }
}

.empty-text {
  font-size: 14px;
  color: #909399;
}

.cover-resource {
  display: flex;
  align-items: flex-start;
  gap: 20px;
}

.cover-thumb {
  width: 213px;
  height: 119px;
  border-radius: 4px;
  background: #f5f7fa;
  flex-shrink: 0;
}

.file-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.file-name {
  font-size: 14px;
  color: #262626;
  line-height: 22px;
  word-break: break-all;
}

.file-sub {
  font-size: 12px;
  color: #999999;
  line-height: 18px;
}

.download-link {
  color: #404040;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  width: fit-content;
  margin-top: 4px;
}

.download-icon {
  font-size: 14px;
}

.attachment-item {
  width: 50%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px;
  border: 1px solid #f3f3f3;
  border-radius: 4px;
  background: #ffffff;

  & + .attachment-item {
    margin-top: 12px;
  }

  .download-link {
    margin-top: 0;
    flex-shrink: 0;
  }
}

.attachment-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.file-type-icon {
  width: 40px;
  height: 48px;
  object-fit: contain;
  flex-shrink: 0;
  display: block;
}
</style>

