<!--
  标题：      objectionDetail.vue
  功能：      异议详情 / 处理
  说明：      通过路由参数 id 与 query.mode 展示异议详情或处理操作
  当前版本：   1.2
  开发信息：   Created by 杨一良 2026-06-18
  修改记录：
  修改人：        杨一良
    -  2026-07-21：公示管理接口联调（公示列表等）
    -  2026-07-23：异议详情改为调用 getInfo 接口；单条处理走 batchHandle
    -  2026-07-28：证明材料改为 FileViewer 弹窗预览
    -  2026-09-20：详情标题收进白容器，标题条 #FAFAFA（对齐交易平台订单详情）
    -  2026-10-13：证明材料点击预览补上文件名与 ossId，地址无后缀时也能打开 FileViewer
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
  -  2026-11-24：顶部状态改用字典 objection_status 渲染（dict-tag，处理模式固定待处理 0），移除圆点色阶样式与 statusText 中文兜底
  -  2026-11-26：修复页面样式整体失效：根节点类名由 detail-page 改为 detail-page-body（详情页公共样式全部嵌套于 .detail-page-body 下）
-->
<template>
  <div v-loading="loading" class="detail-page-body">
    <!-- 返回头部：公共 BackBar（统一样式，文案保留原标题，点击逻辑沿用 goBack） -->
    <BackBar title="异议详情" @click="goBack" />

    <div class="detail-card">
      <div class="section-title">被异议的数据产权</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">数据名称：</span>
              <span class="info-value">{{ detail.dataName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">申请编号：</span>
              <span class="info-value">{{ detail.applicationNo || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">登记类型：</span>
              <span class="info-value">{{ detail.registerType || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">持有人：</span>
              <span class="info-value">{{ detail.holder || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <dict-tag v-if="statusValue !== ''" :options="objection_status" :value="statusValue" />
              <span v-else class="info-value">无</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ detail.propertySubmitTime || '无' }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="section-title">异议提出人信息</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">提出人：</span>
              <span class="info-value">{{ detail.submitter || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">手机号：</span>
              <span class="info-value">{{ detail.contactPhone || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ detail.submitTime || '无' }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="section-title">异议说明与证明材料</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <div class="info-item wide-item">
              <span class="info-label">异议内容：</span>
              <span class="info-value">{{ detail.objectionContent || '无' }}</span>
            </div>
          </div>
          <div class="info-row passRecord">
            <div class="info-item file-item file-item-block passRecord-files">
              <span class="info-label">证明材料：</span>
              <template v-if="detail.evidenceFiles.length">
                <el-link
                  v-for="(file, idx) in detail.evidenceFiles"
                  :key="`${file.name}-${idx}`"
                  type="primary"
                  :underline="false"
                  :style="{ marginLeft: idx === 0 ? '16px' : '38px' }"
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

      <template v-if="!isProcessMode && isObjectionInvalid(detail.status)">
        <div class="section-title result-title result-title-invalid">审定结果：异议无效 — 登记继续有效</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item wide-item">
                <span class="info-label">处理说明：</span>
                <span class="info-value">{{ detail.processDesc || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">处理时间：</span>
                <span class="info-value">{{ detail.processTime || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <template v-if="!isProcessMode && isObjectionValid(detail.status)">
        <div class="section-title result-title result-title-valid">审定结果：异议有效 — 登记撤销</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-row">
              <div class="info-item wide-item">
                <span class="info-label">处理说明：</span>
                <span class="info-value">{{ detail.processDesc || '无' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">处理时间：</span>
                <span class="info-value">{{ detail.processTime || '无' }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>

    <div v-if="isProcessMode" class="approve-actions">
      <el-button type="primary" @click="openConfirmDialog('2')">审定有效（撤销登记）</el-button>
      <el-button plain class="valid-btn" @click="openConfirmDialog('1')">审定无效（驳回异议）</el-button>
    </div>

    <el-dialog
      v-model="invalidDialogVisible"
      title="确认：驳回异议申请"
      width="480px"
      append-to-body
      destroy-on-close
      class="objection-action-dialog"
      @closed="resetProcessForm"
    >
      <p class="dialog-tip">审定异议无效后，原数据资源登记继续有效。异议申请将被驳回并通知申请人。</p>
      <el-form ref="invalidFormRef" :model="processForm" :rules="processRules" label-position="top" class="objection-dialog-form">
        <el-form-item label="处理说明" prop="processDesc" required>
          <el-input v-model="processForm.processDesc" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="请输入处理说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" plain @click="invalidDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmProcess('1')">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="validDialogVisible"
      title="确认：异议审定有效"
      width="480px"
      append-to-body
      destroy-on-close
      class="objection-action-dialog"
      @closed="resetProcessForm"
    >
      <p class="dialog-tip">审定异议有效后，该数据资源登记将被撤销，异议申请将被认定为有效并通知申请人。</p>
      <el-form ref="validFormRef" :model="processForm" :rules="processRules" label-position="top" class="objection-dialog-form">
        <el-form-item label="处理说明" prop="processDesc" required>
          <el-input v-model="processForm.processDesc" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="请输入处理说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" plain @click="validDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmProcess('2')">确定</el-button>
      </template>
    </el-dialog>

    <FileViewer v-model="previewVisible" :file-url="previewUrl" :oss-id="previewOssId" :file-name="previewName" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="DataPropertyObjectionDetail">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { Document } from '@element-plus/icons-vue';
import {
  batchHandleDataPropertyObjection,
  getDataPropertyObjectionDetail,
  type DataPropertyObjectionVo,
  type ObjectionInfoResult
} from '@/api/dataProperty/myDispute';
import { resolveOssEchoFiles } from '@/api/dataProperty/oss';
import { formatObjectionDesc } from '@/api/dataProperty/publicManage';
import FileViewer from '@/components/FileViewer/index.vue';
import { BackBar } from '@trustspace/components';

interface EvidenceFile {
  name: string;
  url?: string;
  ossId?: string;
}

interface ObjectionDetailView {
  dataName: string;
  applicationNo: string;
  registerType: string;
  holder: string;
  status: string;
  statusText: string;
  propertySubmitTime: string;
  submitter: string;
  contactPhone: string;
  submitTime: string;
  objectionContent: string;
  evidenceFiles: EvidenceFile[];
  processDesc: string;
  processTime: string;
}

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as any;
/** 字典：异议状态 / 登记类型 */
const { objection_status, registration_type } = toRefs<any>(proxy?.useDict('objection_status', 'registration_type'));

const loading = ref(false);
/** 是否处理模式（路由 query.mode=process） */
const isProcessMode = computed(() => route.query.mode === 'process');
const previewVisible = ref(false);
const previewUrl = ref('');
const previewName = ref('');
const previewOssId = ref('');

/** 证明材料预览：始终打开 FileViewer，并带上文件名与 ossId */
const openPreview = (file: EvidenceFile) => {
  if (!file.url && !file.ossId) return;
  previewName.value = file.name || '';
  previewUrl.value = file.url || '';
  previewOssId.value = file.ossId || '';
  previewVisible.value = true;
};

const detail = reactive<ObjectionDetailView>({
  dataName: '',
  applicationNo: '',
  registerType: '',
  holder: '',
  status: '0',
  statusText: '',
  propertySubmitTime: '',
  submitter: '',
  contactPhone: '',
  submitTime: '',
  objectionContent: '',
  evidenceFiles: [],
  processDesc: '',
  processTime: ''
});

const submitting = ref(false);
const invalidDialogVisible = ref(false);
const validDialogVisible = ref(false);
const invalidFormRef = ref<FormInstance>();
const validFormRef = ref<FormInstance>();
const processForm = reactive({
  processDesc: ''
});

const processRules: FormRules = {
  processDesc: [{ required: true, message: '请输入处理说明', trigger: 'blur' }]
};

/** 字典回显 */
const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const hit = (dict || []).find((item) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};
const objectionStatusLabel = (value?: string | number) => dictLabel(objection_status.value, value);
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);

/** objection_status：0待处理 / 1已审定(无效) / 2已审定(有效) */
const isObjectionInvalid = (status?: string | number) => String(status ?? '') === '1';
const isObjectionValid = (status?: string | number) => String(status ?? '') === '2';

/** 页面顶部状态码值（处理模式固定为待处理 0），配合 objection_status 字典渲染 */
const statusValue = computed(() => (isProcessMode.value ? '0' : detail.status == null || detail.status === '' ? '' : String(detail.status)));

/** 从文件地址解析文件名 */
const getFileName = (url?: string) => {
  if (!url) return '证明材料';
  const segments = url.split('/');
  return segments[segments.length - 1] || '证明材料';
};

/** 用 getInfo 接口数据填充页面 */
const mapDetailFromVo = (vo: DataPropertyObjectionVo & Record<string, any>): ObjectionDetailView => {
  const status = String(vo.objectionStatus ?? '0');
  return {
    dataName: vo.dataName || '',
    applicationNo: vo.propertyNo || vo.applicationNo || '',
    registerType: vo.registrationTypeText || registrationTypeLabel(vo.registrationType),
    holder: vo.applicantName || vo.holder || '',
    status,
    statusText: vo.objectionStatusText || objectionStatusLabel(status),
    propertySubmitTime: vo.propertySubmitTime || vo.createTime || '',
    submitter: vo.nickName || vo.objectionName || '',
    contactPhone: vo.objectionPhone || '',
    submitTime: vo.createTime || '',
    objectionContent: formatObjectionDesc(vo) === '无' ? '' : formatObjectionDesc(vo),
    evidenceFiles: resolveOssEchoFiles(vo).map((item) => ({
      name: item.name || getFileName(item.url),
      url: item.url,
      ossId: item.ossId
    })),
    processDesc: vo.handleText || '',
    processTime: vo.updateTime || ''
  };
};

/** 加载异议详情（getInfo） */
const getDetail = async () => {
  const objectionId = route.params.id as string;
  if (!objectionId) return;

  loading.value = true;
  try {
    const res = (await getDataPropertyObjectionDetail({
      objectionId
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

/** 重置处理说明表单 */
const resetProcessForm = () => {
  processForm.processDesc = '';
  invalidFormRef.value?.resetFields();
  validFormRef.value?.resetFields();
};

/** 打开审定确认弹窗：1无效 / 2有效 */
const openConfirmDialog = (status: '1' | '2') => {
  resetProcessForm();
  if (status === '1') {
    invalidDialogVisible.value = true;
    return;
  }
  validDialogVisible.value = true;
};

/** 确认审定并提交 batchHandle（单条） */
const confirmProcess = (status: '1' | '2') => {
  const formRef = status === '1' ? invalidFormRef.value : validFormRef.value;
  formRef?.validate(async (valid) => {
    if (!valid) return;

    const objectionId = route.params.id as string;
    if (!objectionId) return;

    submitting.value = true;
    try {
      await batchHandleDataPropertyObjection({
        objectionIds: [objectionId],
        objectionStatus: status,
        handleText: processForm.processDesc.trim()
      });
      ElMessage.success(status === '2' ? '已审定有效，登记已撤销' : '已审定无效，异议已驳回');
      if (status === '1') {
        invalidDialogVisible.value = false;
      } else {
        validDialogVisible.value = false;
      }
      router.back();
    } catch (err) {
      console.error('处理异议失败：', err);
    } finally {
      submitting.value = false;
    }
  });
};

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.passRecord {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
}

.file-item-block {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 38px;

  &.passRecord-files {
    gap: 0;
  }
}

.result-title-invalid {
  color: #177fff;
}

.result-title-valid {
  color: #d83437;
}

.valid-btn {
  border-color: #d83437;
  color: #d83437;

  &:hover,
  &:focus {
    border-color: #e05a5d;
    color: #e05a5d;
    background: rgba(216, 52, 55, 0.08);
  }
}

.dialog-tip {
  margin: 0 0 18px;
  color: #606266;
  font-size: 14px;
  line-height: 22px;
}

.objection-dialog-form {
  :deep(.el-form-item) {
    margin-bottom: 0;
  }

  :deep(.el-form-item__label) {
    color: #333;
    font-size: 14px;
    font-weight: 400;
  }
}
</style>
