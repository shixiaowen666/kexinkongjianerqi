<!--
  标题：      spaceAdmin/reslib/resource/detail.vue
  功能：      P09 数据资源详情抽屉：基本信息 / 字段清单（>50 条虚拟滚动）/ 样例数据 / 关联产品（≤6）/ 申请记录 / 便捷申请表单 / 预置到本空间
  说明：      v-model 控制可见，resourceId 变化即加载 GET /trustspace/reslib/resource/{id}（后端埋访问点）；
              便捷申请 POST /trustspace/reslib/resource/apply 成功后返回 ZY 单号并刷新申请记录；预置 POST .../{id}/preset。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-11
-->
<template>
  <el-drawer :model-value="modelValue" size="860px" destroy-on-close @update:model-value="emit('update:modelValue', $event)">
    <template #header>
      <div class="flex items-center gap-2">
        <el-tag v-if="d" size="small" effect="plain">{{ dictLabel(ts_resource_type, d.resourceType) }}</el-tag>
        <b class="text-base">{{ d?.resourceName || '资源详情' }}</b>
        <span v-if="d?.spaceShelfStatus" :class="pillClass(d.spaceShelfStatus)">{{ shelfLabel(d.spaceShelfStatus) }}</span>
      </div>
    </template>

    <div v-loading="loading">
      <template v-if="d">
        <el-descriptions :column="3" border size="small" class="mb-4">
          <el-descriptions-item label="资源编码">{{ d.resourceCode }}</el-descriptions-item>
          <el-descriptions-item label="资源分类">{{ d.categoryL1 }}<template v-if="d.categoryL2"> / {{ d.categoryL2 }}</template></el-descriptions-item>
          <el-descriptions-item label="所属行业">{{ industryOf(d.industryCode)?.name || d.industryCode || '—' }}</el-descriptions-item>
          <el-descriptions-item label="来源部门">{{ d.sourceDept || '—' }}</el-descriptions-item>
          <el-descriptions-item label="更新频率">{{ dictLabel(ts_update_freq, d.updateFreq) }}</el-descriptions-item>
          <el-descriptions-item label="数据量级">{{ d.dataScaleDesc || dictLabel(ts_data_scale, d.dataScale) }}</el-descriptions-item>
          <el-descriptions-item label="安全等级"><el-tag size="small" :type="secType(d.securityLevel)">{{ dictLabel(ts_security_level, d.securityLevel) }}</el-tag></el-descriptions-item>
          <el-descriptions-item label="近 30 天访问">{{ d.visitCount }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ fmtTime(d.updateTime) }}</el-descriptions-item>
          <el-descriptions-item label="提供者" :span="2">{{ d.providerName || d.subjectName || '—' }} <span class="text-gray-400 ml-2">{{ d.providerContactMasked || '' }}</span></el-descriptions-item>
          <el-descriptions-item label="业务含义" :span="3">{{ d.businessDesc || '—' }}</el-descriptions-item>
        </el-descriptions>

        <el-tabs v-model="tab">
          <el-tab-pane :label="`字段清单 (${d.fields.length})`" name="fields">
            <el-table :data="d.fields" size="small" border max-height="360">
              <el-table-column type="index" width="50" />
              <el-table-column prop="fieldName" label="字段名" min-width="160" />
              <el-table-column prop="fieldType" label="类型" width="110" />
              <el-table-column label="敏感" width="70"><template #default="{ row }"><el-tag v-if="row.sensitive" size="small" type="danger">敏感</el-tag><span v-else>—</span></template></el-table-column>
              <el-table-column prop="fieldDesc" label="业务说明" min-width="220" show-overflow-tooltip />
            </el-table>
          </el-tab-pane>
          <el-tab-pane label="样例数据" name="sample">
            <pre class="sample">{{ prettyJson(d.sampleJson) }}</pre>
          </el-tab-pane>
          <el-tab-pane :label="`关联产品 (${d.relatedProducts.length})`" name="products">
            <div v-if="!d.relatedProducts.length" class="empty-tip">暂无关联产品</div>
            <div v-else class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(240px, 1fr))">
              <div v-for="p in d.relatedProducts" :key="p.productId" class="obj-card" @click="goProduct(p.productId)">
                <div class="obj-card__title"><span class="truncate">{{ p.productName }}</span></div>
                <div class="obj-card__meta"><span>{{ dictLabel(ts_delivery_mode, p.deliveryMode) }}</span><span>{{ fmtPrice(p.priceType, p.price, p.priceUnit) }}</span></div>
                <div class="obj-card__foot"><span>交易 {{ p.tradeCount || 0 }} 笔</span><span>{{ fmtAmount(p.tradeAmount) }} 元</span></div>
              </div>
            </div>
          </el-tab-pane>
          <el-tab-pane :label="`申请记录 (${d.applyRecords.length})`" name="applies">
            <el-table :data="d.applyRecords" size="small" border>
              <el-table-column prop="applyNo" label="申请单号" width="180" />
              <el-table-column label="状态" width="100"><template #default="{ row }"><span :class="pillClass(row.applyStatus)">{{ applyStatusLabel(row.applyStatus) }}</span></template></el-table-column>
              <el-table-column label="期限" width="200"><template #default="{ row }">{{ row.periodFrom }} ~ {{ row.periodTo }}</template></el-table-column>
              <el-table-column label="范围" width="110"><template #default="{ row }">{{ dictLabel(ts_use_scope, row.useScope) }}</template></el-table-column>
              <el-table-column prop="purpose" label="用途" min-width="200" show-overflow-tooltip />
              <el-table-column label="申请时间" width="150"><template #default="{ row }">{{ fmtTime(row.applyTime) }}</template></el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>

        <!-- 便捷申请表单 -->
        <el-divider content-position="left"><b>便捷申请</b></el-divider>
        <el-form ref="applyRef" v-hasPermi="['ts:resource:apply']" :model="apply" :rules="applyRules" label-width="100px">
          <el-row :gutter="16">
            <el-col :span="24"><el-form-item label="申请用途" prop="purpose"><el-input v-model="apply.purpose" type="textarea" :rows="3" minlength="10" maxlength="500" show-word-limit placeholder="说明业务场景与使用方式（10–500 字）" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="申请期限" prop="period"><el-date-picker v-model="apply.period" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" style="width: 100%" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="使用范围" prop="useScope"><el-select v-model="apply.useScope" style="width: 100%"><el-option v-for="o in ts_use_scope" :key="o.value" :label="o.label" :value="o.value" /></el-select></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="联系人" prop="contactName"><el-input v-model="apply.contactName" maxlength="30" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="联系电话" prop="contactPhone"><el-input v-model="apply.contactPhone" maxlength="11" /></el-form-item></el-col>
            <el-col :span="24"><el-form-item label="申请材料"><file-upload v-model="apply.attachments" :limit="5" :file-size="20" :file-type="['pdf', 'doc', 'docx', 'png', 'jpg', 'xlsx']" /></el-form-item></el-col>
            <el-col :span="24"><el-form-item label=""><el-checkbox v-model="apply.needConsult">需要咨询提供方</el-checkbox></el-form-item></el-col>
          </el-row>
        </el-form>
      </template>
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">关闭</el-button>
      <el-button v-if="d && !d.spaceShelfStatus" v-hasPermi="['ts:resource:preset']" :loading="presetting" @click="doPreset">预置到本空间</el-button>
      <el-button v-hasPermi="['ts:resource:apply']" type="primary" :loading="submitting" :disabled="!d" @click="doApply">提交申请</el-button>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ElMessage, ElMessageBox, type FormInstance } from 'element-plus';
import { applyResource, getResourceDetail, presetResource } from '@/api/trustspace/reslib';
import type { TsResourceDetailVo } from '@/api/trustspace/reslib/types';
import { industryOf, pillClass } from '@/enums/trustspace';
import { useUserStore } from '@/store/modules/user';
import { fmtAmount, fmtPrice, fmtTime } from '@/utils/trustspace/format';

const props = defineProps<{ modelValue: boolean; resourceId?: number | string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'changed'): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_resource_type, ts_security_level, ts_update_freq, ts_data_scale, ts_use_scope, ts_delivery_mode } = toRefs<any>(
  proxy?.useDict('ts_resource_type', 'ts_security_level', 'ts_update_freq', 'ts_data_scale', 'ts_use_scope', 'ts_delivery_mode')
);
const dictLabel = (dict: any[], v?: string) => dict?.find((x) => x.value === v)?.label ?? v ?? '—';
const router = useRouter();
const userStore = useUserStore();

const loading = ref(false);
const d = ref<TsResourceDetailVo>();
const tab = ref('fields');

const load = async () => {
  if (!props.resourceId) return;
  loading.value = true;
  try {
    const res = await getResourceDetail(props.resourceId);
    d.value = res.data;
    tab.value = 'fields';
    resetApply();
  } finally {
    loading.value = false;
  }
};
watch(() => [props.modelValue, props.resourceId], ([v]) => v && load(), { immediate: true });

// ---- 便捷申请
const applyRef = ref<FormInstance>();
const submitting = ref(false);
const apply = reactive({ purpose: '', period: null as [string, string] | null, useScope: 'DEPT' as any, contactName: '', contactPhone: '', needConsult: false, attachments: '' });
const resetApply = () => {
  apply.purpose = '';
  apply.period = null;
  apply.useScope = 'DEPT';
  apply.contactName = userStore.nickname || '';
  apply.contactPhone = '';
  apply.needConsult = false;
  apply.attachments = '';
  applyRef.value?.clearValidate();
};
const applyRules = {
  purpose: [{ required: true, min: 10, max: 500, message: '申请用途 10–500 字', trigger: 'blur' }],
  period: [{ required: true, message: '请选择申请期限', trigger: 'change' }],
  useScope: [{ required: true, message: '请选择使用范围', trigger: 'change' }],
  contactName: [{ required: true, message: '请填写联系人', trigger: 'blur' }],
  contactPhone: [{ required: true, pattern: /^1\d{10}$/, message: '手机号须为 11 位', trigger: 'blur' }]
};
const doApply = async () => {
  if (!d.value) return;
  await applyRef.value?.validate();
  submitting.value = true;
  try {
    const res = await applyResource({
      resourceId: d.value.resourceId,
      purpose: apply.purpose,
      periodFrom: apply.period![0],
      periodTo: apply.period![1],
      useScope: apply.useScope,
      contactName: apply.contactName,
      contactPhone: apply.contactPhone,
      needConsult: apply.needConsult,
      attachmentIds: apply.attachments ? apply.attachments.split(',').filter(Boolean) : []
    });
    ElMessage.success(`申请已提交，单号 ${res.data}`);
    await load();
    tab.value = 'applies';
    emit('changed');
  } finally {
    submitting.value = false;
  }
};

// ---- 预置
const presetting = ref(false);
const doPreset = async () => {
  if (!d.value) return;
  const { value } = await ElMessageBox.prompt('预置后将生成上架申请，待空间管理员审批通过后在门户展示。可填写上架说明：', '预置到本空间', {
    inputType: 'textarea', inputPlaceholder: '≤300 字，可留空', inputValidator: (v) => !v || v.length <= 300 || '不超过 300 字', confirmButtonText: '发起上架申请'
  });
  presetting.value = true;
  try {
    await presetResource(d.value.resourceId, value || undefined);
    ElMessage.success('已发起上架申请');
    await load();
    emit('changed');
  } finally {
    presetting.value = false;
  }
};

const goProduct = (id: number | string) => {
  emit('update:modelValue', false);
  router.push({ path: '/space-admin/reslib/product', query: { productId: String(id) } });
};
const prettyJson = (s?: string) => {
  if (!s) return '—';
  try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; }
};
const secType = (lv?: string) => (lv === 'CORE' ? 'danger' : lv === 'SENSITIVE' ? 'warning' : lv === 'INTERNAL' ? 'info' : 'success');
const shelfLabel = (s?: string | null) => ({ ON: '本空间在架', OFF: '已下架', AUDITING: '上架审批中' } as Record<string, string>)[s || ''] || '';
const applyStatusLabel = (s?: string) => ({ PENDING: '待处理', APPROVED: '已通过', REJECTED: '已驳回' } as Record<string, string>)[s || ''] || s;
</script>

<style lang="scss" scoped>
.sample { background: #fafafa; border: 1px solid #f0f0f0; border-radius: 6px; padding: 12px; font-size: 12px; max-height: 320px; overflow: auto; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
