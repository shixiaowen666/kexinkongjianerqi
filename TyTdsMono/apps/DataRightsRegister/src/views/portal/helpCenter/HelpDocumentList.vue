<template>
  <div class="help-document-list">
    <h1 class="help-document-list__title">帮助中心</h1>

    <div v-loading="loading" class="help-document-list__list">
      <div v-for="item in helpFiles" :key="item.centerId" class="help-document-list__item">
        <img :src="fileIcon" class="help-document-list__icon" alt="" />
        <div class="help-document-list__info">
          <div class="help-document-list__name">{{ item.centerTitle }}</div>
          <p class="help-document-list__date">更新于：{{ item.updateDate }}</p>
        </div>
        <el-button type="primary" class="help-document-list__download" @click="downloadFile(item)">下载</el-button>
      </div>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        class="help-document-list__pagination"
        :total="total"
        @pagination="changePage"
      />
    </div>
  </div>
</template>

<script lang="ts" setup name="HelpDocumentList">
import {
  listHelpCenter,
  type DataPropertyHelpCenterVo,
  type HelpCenterListResult
} from '@/api/dataProperty/helpCenter';
import { resolveOssEchoFile } from '@/api/dataProperty/oss';
import fileIcon from '@/assets/images/fileIcon.png';
import { toSafeId } from '@/utils/json';
import { parseTime } from '@/utils/ruoyi';

interface HelpFile {
  centerId: string;
  centerTitle: string;
  fileUrl: string;
  fileName: string;
  ossId: string;
  updateDate: string;
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const normalizeHelpFile = (item: DataPropertyHelpCenterVo): HelpFile => {
  const echo = resolveOssEchoFile(item);
  return {
    centerId: toSafeId(item.centerId),
    centerTitle: item.centerTitle ?? '',
    fileUrl: echo.url,
    fileName: echo.name || item.centerTitle || '',
    ossId: echo.ossId,
    updateDate: parseTime(item.updateTime, '{y}-{m}-{d}') || '无'
  };
};

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
});
const helpFiles = ref<HelpFile[]>([]);
const total = ref(0);
const loading = ref(false);

const getList = async () => {
  loading.value = true;
  try {
    const res = (await listHelpCenter({
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize,
      status: '1'
    })) as HelpCenterListResult;
    helpFiles.value = (res.rows ?? []).map(normalizeHelpFile);
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
};

const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  getList();
};

const downloadFile = async (item: HelpFile) => {
  if (!item.ossId && !item.fileUrl) {
    ElMessage.warning('暂无可下载的文件');
    return;
  }

  try {
    if (item.ossId) {
      await proxy?.$download?.oss?.(item.ossId);
      return;
    }

    const link = document.createElement('a');
    link.href = item.fileUrl;
    link.download = item.fileName || item.centerTitle || 'download';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {
    ElMessage.error('下载失败，请稍后重试');
  }
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.help-document-list {
  box-sizing: border-box;
  min-height: calc(100vh - 70px);
  padding: 64px 24px 142px;
  background: #f5f7fb;
}

.help-document-list__title {
  margin: 0 0 52px;
  color: #000000;
  font-size: 36px;
  font-weight: 500;
  line-height: 42px;
  text-align: center;
}

.help-document-list__list {
  width: min(1038px, 100%);
  margin: 0 auto;
}

.help-document-list__item {
  display: flex;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  height: 122px;
  margin-bottom: 24px;
  padding: 0 30px 0 36px;
  background: linear-gradient(180deg, #f5f6f9 0%, #fefefe 100%);
  border: 2px solid #ffffff;
  border-radius: 12px;
}

.help-document-list__icon {
  flex: 0 0 auto;
  width: 45px;
  height: 31px;
  margin-right: 28px;
  background: #edf6ff;
  object-fit: contain;
}

.help-document-list__info {
  flex: 1;
  min-width: 0;
}

.help-document-list__name {
  margin: 0 0 22px;
  overflow: hidden;
  color: #262626;
  font-size: 20px;
  font-style: normal;
  font-weight: 500;
  line-height: 34px;
  text-align: left;
  text-overflow: ellipsis;
  text-transform: none;
  white-space: nowrap;
}

.help-document-list__date {
  margin: 0;
  color: #404040;
  font-size: 16px;
  font-style: normal;
  font-weight: normal;
  line-height: 22px;
  text-align: left;
  text-transform: none;
}

.help-document-list__download {
  flex: 0 0 auto;
  width: 68px;
  height: 36px;
  padding: 0;
  background: #177fff;
  border-radius: 3px;
  font-size: 14px;
}

.pagination-container {
  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    background: #ffffff !important;
  }
}

@media (max-width: 768px) {
  .help-document-list {
    padding: 42px 16px 72px;
  }

  .help-document-list__title {
    margin-bottom: 32px;
    font-size: 26px;
  }

  .help-document-list__item {
    height: auto;
    min-height: 112px;
    padding: 20px 18px;
  }

  .help-document-list__icon {
    width: 42px;
    height: 42px;
    margin-right: 16px;
  }

  .help-document-list__name {
    margin-bottom: 14px;
    font-size: 16px;
    white-space: normal;
  }
}
</style>
