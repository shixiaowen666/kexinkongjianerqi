<!--
  标题：      detail.vue
  功能：      我的异议详情（门户端）
  作者：      周鹤松
  创建时间：  2026年06月25日
  说明：      通过路由参数 id 查询详情
  当前版本：   1.1
  修改记录：
  修改人：        杨一良
    -  2026-07-23：门户异议详情接口联调（getInfo）
    -  2026-07-28：证明材料改为 FileViewer 弹窗预览
    -  2026-10-10：证明材料预览对齐订单审核（FileViewer 传文件名与 ossId）
  修改人：        沈鑫
    -  2026-11-24：异议状态改用字典 objection_status 渲染（dict-tag），移除圆点色阶样式
-->
<template>
  <div v-loading="loading" class="detail-page">
    <div class="detail-section">
      <div class="section-title">基础信息</div>
      <div class="info-panel">
        <div class="info-row">
          <span class="info-label">数据名称</span>
          <span class="info-value">{{ detail.dataName || '无' }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">异议状态</span>
          <span v-if="detail.status != null && detail.status !== ''" class="info-value">
            <dict-tag :options="objection_status" :value="detail.status" />
          </span>
          <span v-else class="info-value">无</span>
        </div>
        <div class="info-row">
          <span class="info-label">提交时间</span>
          <span class="info-value">{{ detail.submitTime || '无' }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">登记类型</span>
          <span class="info-value">{{ detail.registerType || '无' }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">证明材料</span>
          <span class="info-value file-value">
            <template v-if="detail.materials?.length">
              <el-link
                v-for="(file, idx) in detail.materials"
                :key="`${file.name}-${idx}`"
                type="primary"
                :underline="false"
                @click="openPreview(file)"
              >
                <el-icon><Document /></el-icon>
                {{ file.name }}
              </el-link>
            </template>
            <span v-else>无</span>
          </span>
        </div>
        <div class="info-row">
          <span class="info-label">异议说明</span>
          <span class="info-value">{{ detail.disputeDesc || '无' }}</span>
        </div>
      </div>
    </div>

    <template v-if="detail.results?.length">
      <div v-for="item in detail.results" :key="item.id" class="detail-section">
        <div class="section-title">审定结果：{{ item.title }}</div>
        <div class="info-panel">
          <div class="info-row">
            <span class="info-label">处理说明</span>
            <span class="info-value">{{ item.desc || '无' }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">处理时间</span>
            <span class="info-value">{{ item.time || '无' }}</span>
          </div>
        </div>
      </div>
    </template>

    <FileViewer v-model="previewVisible" :file-url="previewUrl" :oss-id="previewOssId" :file-name="previewName" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="PortalMyDisputeDetail">
import { getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { useRoute } from 'vue-router';
import { Document } from '@element-plus/icons-vue';
import {
  getDataPropertyObjectionDetail,
  type DataPropertyObjectionVo,
  type ObjectionInfoResult
} from '@/api/dataProperty/myDispute';
import { resolveOssEchoFiles } from '@/api/dataProperty/oss';
import FileViewer from '@/components/FileViewer/index.vue';

interface DetailMaterial {
  name: string;
  url?: string;
  ossId?: string;
}

interface DetailResult {
  id: number | string;
  title: string;
  desc: string;
  time: string;
}

const route = useRoute();
const { proxy } = getCurrentInstance() as any;
const { objection_status, registration_type } = toRefs<any>(proxy?.useDict('objection_status', 'registration_type'));
const loading = ref(false);
const previewVisible = ref(false);
const previewUrl = ref('');
const previewName = ref('');
const previewOssId = ref('');

/** 证明材料预览：始终打开 FileViewer，并带上文件名与 ossId（对齐订单审核） */
const openPreview = (file: DetailMaterial) => {
  if (!file.url && !file.ossId) return;
  previewName.value = file.name || '';
  previewUrl.value = file.url || '';
  previewOssId.value = file.ossId || '';
  previewVisible.value = true;
};

const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const hit = (dict || []).find((item) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};
const objectionStatusLabel = (value?: string | number) => dictLabel(objection_status.value, value);
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);
const isPendingObjection = (status?: string | number) => String(status ?? '') === '0';

const detail = reactive({
  dataName: '',
  registerType: '',
  status: '0',
  statusText: '',
  submitTime: '',
  disputeDesc: '',
  materials: [] as DetailMaterial[],
  results: [] as DetailResult[]
});

const getFileName = (url?: string) => {
  if (!url) return '证明材料';
  const segments = url.split('/');
  return segments[segments.length - 1] || '证明材料';
};

/** 审定结果标题：按 objection_status 1/2 判断 */
const buildResultTitle = (status: string) => {
  if (status === '1') return '异议无效 — 登记继续有效';
  if (status === '2') return '异议有效 — 登记撤销';
  return objectionStatusLabel(status);
};

const mapDetailFromVo = (vo: DataPropertyObjectionVo) => {
  const status = String(vo.objectionStatus ?? '0');
  const materials = resolveOssEchoFiles(vo).map((item) => ({
    name: item.name || getFileName(item.url),
    url: item.url,
    ossId: item.ossId
  }));
  const results: DetailResult[] = isPendingObjection(status)
    ? []
    : [
        {
          id: vo.objectionId ?? 1,
          title: buildResultTitle(status),
          desc: vo.handleText || '',
          time: vo.updateTime || vo.createTime || ''
        }
      ];

  return {
    dataName: vo.dataName || '',
    registerType: vo.registrationTypeText || registrationTypeLabel(vo.registrationType),
    status,
    statusText: vo.objectionStatusText || objectionStatusLabel(status),
    submitTime: vo.createTime || '',
    disputeDesc: vo.objectionText || '',
    materials,
    results
  };
};

const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) return;

  loading.value = true;
  try {
    const res = (await getDataPropertyObjectionDetail({
      objectionId: id
    })) as unknown as ObjectionInfoResult;

    if (res.data) {
      Object.assign(detail, mapDetailFromVo(res.data));
    }
  } catch (err) {
    console.error('门户异议详情请求失败：', err);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.detail-page {
  max-width: 856px;
  margin: 0 auto;
}

.section-title {
  font-family: Alibaba PuHuiTi 3.0, Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 20px;
  color: #000000;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  border-left: 3px solid var(--el-color-primary);
  padding-left: 10px;
  margin-left: 3px;
  &::before {
    display: none;
  }
}

.detail-section {
  margin-bottom: 24px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: #fff;
  padding-left: 19px;
  padding-top: 8px;
  padding-bottom: 8px;
}

.info-panel {
  padding: 0;
}

.info-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 16px;
  gap: 26px 80px;
  &:last-child {
    margin-bottom: 0;
  }
}

.info-label {
  flex-shrink: 0;
  font-size: 14px;
  color: #404040;
  line-height: 32px;
  text-align: right;
  padding-right: 12px;
}

.info-value {
  flex: 1;
  font-size: 14px;
  color: var(--table-header-text-color);
  line-height: 32px;
  word-break: break-all;
}

.file-value {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;

  .el-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 14px;
    margin-right: 8px;
  }
}

:deep(.portal-page__title) {
  font-family: Alibaba PuHuiTi 3.0, Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 36px;
  color: #000000;
  line-height: 54px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}
</style>
