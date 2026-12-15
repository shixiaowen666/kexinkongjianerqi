<!--
  标题：      myDisputeDetail.vue
  功能：      我的异议详情
  说明：      展示异议详细信息与处理记录
  当前版本：   1.3
  开发信息：   Created by 杨一良 2026-06-18
  修改记录：
  修改人：        杨一良
    -  2026-07-15：我的异议接口联调（列表/详情/编辑/删除）
    -  2026-07-23：详情改为调用 getInfo 接口
    -  2026-07-28：异议状态 / 登记类型对齐系统字典（objection_status / registration_type）
    -  2026-07-28：证明材料改为 FileViewer 弹窗预览
    -  2026-09-20：详情标题收进白容器，标题条 #FAFAFA（对齐交易平台订单详情）
    -  2026-10-10：证明材料预览对齐订单审核（FileViewer 传文件名与 ossId）
  修改人：        沈鑫
    -  2026-11-24：状态改用字典 objection_status 渲染（dict-tag），移除圆点色阶样式
-->
<template>
  <div v-loading="loading" class="detail-page-body">
    <!-- 返回头部：公共 BackBar（统一样式，文案保留原标题，点击逻辑沿用 goBack） -->
    <BackBar @click="goBack" />

    <div class="detail-card">
      <div class="section-title">基础信息</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">数据名称：</span>
              <span class="info-value">{{ detail.dataName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">登记类型：</span>
              <span class="info-value">{{ detail.registerType || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <dict-tag v-if="detail.status != null && detail.status !== ''" :options="objection_status" :value="detail.status" />
              <span v-else class="info-value">无</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ detail.submitTime || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">异议人：</span>
              <span class="info-value">{{ detail.objector || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">联系电话：</span>
              <span class="info-value">{{ detail.phone || '无' }}</span>
            </div>
            <div class="info-item full-item">
              <span class="info-label">异议说明：</span>
              <span class="info-value">{{ detail.disputeDesc || '无' }}</span>
            </div>
            <div class="info-item full-item file-item file-item-block">
              <span class="info-label">证明材料：</span>
              <template v-if="detail.materials?.length">
                <el-link
                  v-for="(file, idx) in detail.materials"
                  :key="`${file.name}-${idx}`"
                  type="primary"
                  :underline="false"
                  :style="{ marginLeft: idx === 0 ? '4px' : '0' }"
                  @click="openPreview(file)"
                >
                  <el-icon><Document /></el-icon>
                  {{ file.name }}
                </el-link>
              </template>
              <span v-else>无</span>
            </div>
          </div>
        </div>
      </div>

      <template v-for="item in detail.results" :key="item.id">
        <div class="section-title result-title" :class="`result-title-${item.type}`">审定结果：{{ item.title }}</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item full-item">
                <span class="info-label">处理说明：</span>
                <span class="info-value">{{ item.desc || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">处理时间：</span>
                <span class="info-value">{{ item.time || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <FileViewer v-model="previewVisible" :file-url="previewUrl" :oss-id="previewOssId" :file-name="previewName" :show-download="true" />
    </div>
  </div>
</template>

<script lang="ts" setup name="DataPropertyMyDisputeDetail">
import { getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { Document } from '@element-plus/icons-vue';
import { getDataPropertyObjectionDetail, type DataPropertyObjectionVo, type ObjectionInfoResult } from '@/api/dataProperty/myDispute';
import { resolveOssEchoFiles } from '@/api/dataProperty/oss';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar } from '@trustspace/components';

interface DetailMaterial {
  name: string;
  url?: string;
  ossId?: string;
}

interface DetailResult {
  id: number | string;
  /** objection_status：1已审定(无效) 2已审定(有效) */
  type: string;
  title: string;
  desc: string;
  time: string;
}

interface ObjectionDetailView {
  dataName: string;
  registerType: string;
  status: string;
  statusText: string;
  submitTime: string;
  disputeDesc: string;
  objector: string;
  phone: string;
  materials: DetailMaterial[];
  results: DetailResult[];
}

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as any;
/** 字典：异议状态 / 登记类型 */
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

/** 字典回显 */
const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const hit = (dict || []).find((item) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};
const objectionStatusLabel = (value?: string | number) => dictLabel(objection_status.value, value);
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);

/** 待处理：objection_status = 0 */
const isPendingObjection = (status?: string | number) => String(status ?? '') === '0';

const detail = reactive<ObjectionDetailView>({
  dataName: '',
  registerType: '',
  status: '0',
  statusText: '',
  submitTime: '',
  disputeDesc: '',
  objector: '',
  phone: '',
  materials: [],
  results: []
});

/** 从文件地址解析文件名 */
const getFileName = (url?: string) => {
  if (!url) return '证明材料';
  const segments = url.split('/');
  return segments[segments.length - 1] || '证明材料';
};

/**
 * 审定结果标题（业务文案，按 objection_status 键值判断）
 * 1 已审定(无效) → 异议无效
 * 2 已审定(有效) → 异议有效
 */
const buildResultTitle = (status: string) => {
  if (status === '1') return '异议无效 — 登记继续有效';
  if (status === '2') return '异议有效 — 登记撤销';
  return objectionStatusLabel(status);
};

/** 用接口详情填充页面 */
const mapDetailFromVo = (vo: DataPropertyObjectionVo): ObjectionDetailView => {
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
          type: status,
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
    objector: vo.objectionName || '',
    phone: vo.objectionPhone || '',
    materials,
    results
  };
};

/** 加载异议详情（getInfo） */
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
    console.error('异议详情请求失败：', err);
  } finally {
    loading.value = false;
  }
};

/** 返回上一页 */
const goBack = () => {
  router.back();
};

onMounted(() => {
  getDetail();
});
</script>
