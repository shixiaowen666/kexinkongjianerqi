<!--
  标题：      ecoAdmin/demand/library/form.vue
  功能：      需求录入 / 编辑弹窗（STAFF 来源）
  说明：      FormRules 与后端 TsDemandBo 校验一致；「存为草稿」saveAsDraft=true，「录入并进入待认领」直接 UNCLAIMED；
              编辑草稿时「提交」会把草稿推进到待认领。附件走 FileUpload（ossId 列表）。
  当前版本：   3.0
  创建信息：   AI研发（W4） 2026-12-11
  修改记录：
    - 2026-12-13：UI 改版 R6：按墨刀 055_P02-I01-录入客户需求 / 061_P02-I04-编辑需求 改 ts-dialog--lg + label-position=top 两列、底部 ts-tip-bar、
                  footer「取消 ｜ 存草稿 ｜ 录入并进入待认领 / 保存并归档」；保留 .el-form-item 文案「需求名称 / 提出方 / 所属行业 / 需求类型 / 联系人 / 联系电话 / 标签 / 需求描述」供 e2e
    - 2026-12-14：R9 UA-59：预算下限 / 上限 / 期望完成 3 列 → 2 列，全表单一栅格
-->
<template>
  <el-dialog
    :model-value="modelValue"
    class="form-label-full ts-dialog ts-dialog--lg demand-form-dialog"
    align-center
    destroy-on-close
    append-to-body
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header><span class="el-dialog__title">{{ demandId ? '编辑需求' : '录入客户需求' }}<span v-if="demandNo" class="text-gray-400 font-normal"> · {{ demandNo }}</span></span></template>
    <el-form ref="formRef" v-loading="loading" :model="form" :rules="rules" label-position="top" class="demand-form">
      <el-row :gutter="16">
        <el-col :span="12"><el-form-item label="需求名称" prop="demandName"><el-input v-model="form.demandName" maxlength="60" show-word-limit placeholder="如：煤炭产量运销数据平台建设需求" /></el-form-item></el-col>
        <el-col :span="12"><el-form-item label="提出方" prop="proposerName">
          <el-input v-model="form.proposerName" maxlength="100" placeholder="客户 / 伙伴全称">
            <template #prepend>
              <el-select v-model="form.proposerType" class="proposer-type"><el-option v-for="d in ts_proposer_type" :key="d.value" :label="d.label" :value="d.value" /></el-select>
            </template>
          </el-input>
        </el-form-item></el-col>
        <el-col :span="12"><el-form-item label="联系人" prop="contactName"><el-input v-model="form.contactName" maxlength="30" placeholder="客户侧对接人" /></el-form-item></el-col>
        <el-col :span="12"><el-form-item label="联系电话" prop="contactPhone"><el-input v-model="form.contactPhone" maxlength="11" :placeholder="demandId ? '留空保持原号码不变' : '11 位手机号'" /></el-form-item></el-col>
        <el-col :span="12"><el-form-item label="所属行业" prop="industryCode">
          <el-select v-model="form.industryCode" placeholder="请选择">
            <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code">
              <span class="flex items-center gap-2"><span class="dotc" :style="{ background: i.color }" />{{ i.name }}</span>
            </el-option>
          </el-select>
        </el-form-item></el-col>
        <el-col :span="12"><el-form-item label="需求类型" prop="demandType">
          <el-select v-model="form.demandType" placeholder="请选择"><el-option v-for="d in ts_demand_type" :key="d.value" :label="d.label" :value="d.value" /></el-select>
        </el-form-item></el-col>
        <el-col :span="12"><el-form-item label="紧急程度" prop="urgency">
          <el-select v-model="form.urgency"><el-option v-for="d in ts_urgency" :key="d.value" :label="d.label" :value="d.value" /></el-select>
        </el-form-item></el-col>
        <el-col :span="12"><el-form-item label="预期价值" prop="expectedValue"><el-input-number v-model="form.expectedValue" :min="0" :step="10000" :controls="false" placeholder="预算 / 带动上架预期等（元）" style="width: 100%" /></el-form-item></el-col>
        <!-- R9 UA-59：去 3 列混排，全表统一 2 列 -->
        <el-col :span="12"><el-form-item label="预算下限（元）" prop="budgetMin"><el-input-number v-model="form.budgetMin" :min="0" :step="10000" :controls="false" placeholder="元" style="width: 100%" /></el-form-item></el-col>
        <el-col :span="12"><el-form-item label="预算上限（元）" prop="budgetMax"><el-input-number v-model="form.budgetMax" :min="0" :step="10000" :controls="false" placeholder="元" style="width: 100%" /></el-form-item></el-col>
        <el-col :span="12"><el-form-item label="期望完成" prop="expectedDate"><el-date-picker v-model="form.expectedDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
        <el-col :span="24"><el-form-item label="需求描述" prop="description"><el-input v-model="form.description" type="textarea" :rows="3" maxlength="2000" show-word-limit placeholder="客户需求详情、决策链、时间要求…" /></el-form-item></el-col>
        <el-col :span="24"><el-form-item label="标签" prop="tags">
          <el-select v-model="tagList" multiple filterable allow-create default-first-option placeholder="输入后回车添加，用于需求匹配命中" style="width: 100%">
            <el-option v-for="t in tagSuggestions" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item></el-col>
        <el-col :span="24"><el-form-item label="附件"><file-upload v-model="attachments" :limit="5" :file-size="20" :file-type="['pdf', 'doc', 'docx', 'xls', 'xlsx', 'png', 'jpg']" /></el-form-item></el-col>
      </el-row>
    </el-form>
    <div class="ts-tip-bar">
      <template v-if="demandId && !isDraft">仅「待认领 / 跟进中」状态可编辑核心字段；已发布至超市或已转线索的需求仅可补充备注。</template>
      <template v-else>录入后仅本部门可见（数据权限 = 部门）；可随时「发布到需求超市」供其他部门认领，或直接「转化为商机线索」。</template>
    </div>
    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button v-if="!demandId || isDraft" :loading="saving" @click="submit(true)">存草稿</el-button>
      <el-button type="primary" :loading="saving" @click="submit(false)">{{ demandId && !isDraft ? '保存并归档' : '录入并进入待认领' }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="DemandForm">
import FileUpload from '@sx2a/components/FileUpload.vue';
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { addDemand, editDemand, getDemand } from '@sx2a/api/trustspace/demand';
import type { TsDemandBo } from '@sx2a/api/trustspace/demand/types';
import { INDUSTRIES, industryOf } from '@sx2a/enums/trustspace';
import type { FormInstance, FormRules } from 'element-plus';

const props = defineProps<{ modelValue: boolean; demandId?: number | string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'saved', id: number | string): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_demand_type, ts_urgency, ts_proposer_type } = toRefs<any>(sx2aUseDict('ts_demand_type', 'ts_urgency', 'ts_proposer_type'));

const formRef = ref<FormInstance>();
const loading = ref(false);
const saving = ref(false);
const isDraft = ref(false);
const demandNo = ref('');
const attachments = ref('');
const tagList = ref<string[]>([]);
const empty = (): TsDemandBo => ({ demandName: '', proposerType: 'CUSTOMER', proposerName: '', industryCode: '', demandType: '', urgency: 'MEDIUM', description: '', tags: '' });
const form = reactive<TsDemandBo>(empty());

const tagSuggestions = computed(() => {
  const base = ['小微企业', '征信', '风控', '客流', '票务', '健康', '双碳', '遥感', '预报', '仓储', 'API', '数据集', '报告'];
  const ind = industryOf(form.industryCode);
  return ind ? [...new Set([...ind.name.split(''), ...base])].filter((t) => t.length > 1) : base;
});

const rules: FormRules = {
  demandName: [{ required: true, message: '请输入需求名称', trigger: 'blur' }, { min: 2, max: 60, message: '2–60 字', trigger: 'blur' }],
  proposerName: [{ required: true, message: '请输入提出方名称', trigger: 'blur' }],
  industryCode: [{ required: true, message: '请选择所属行业', trigger: 'change' }],
  demandType: [{ required: true, message: '请选择需求类型', trigger: 'change' }],
  description: [{ required: true, message: '请输入需求描述', trigger: 'blur' }, { max: 2000, message: '不超过 2000 字', trigger: 'blur' }],
  contactPhone: [{ pattern: /^$|^1\d{10}$/, message: '手机号须为 11 位', trigger: 'blur' }],
  budgetMax: [
    {
      validator: (_r, v, cb) => (v != null && form.budgetMin != null && Number(v) < Number(form.budgetMin) ? cb(new Error('预算上限不能小于下限')) : cb()),
      trigger: 'blur'
    }
  ]
};

const load = async () => {
  Object.assign(form, empty());
  attachments.value = '';
  tagList.value = [];
  isDraft.value = false;
  demandNo.value = '';
  if (!props.demandId) return;
  loading.value = true;
  try {
    const d = (await getDemand(props.demandId)).data;
    Object.assign(form, {
      demandId: d.demandId, spaceId: d.spaceId, demandName: d.demandName, proposerType: d.proposerType, proposerId: d.proposerId, proposerName: d.proposerName,
      industryCode: d.industryCode, demandType: d.demandType, urgency: d.urgency, expectedValue: d.expectedValue, budgetMin: d.budgetMin, budgetMax: d.budgetMax,
      description: d.description, expectedDate: d.expectedDate, ownerDeptId: d.ownerDeptId, tags: d.tags, contactName: d.contactName, contactPhone: ''
    });
    tagList.value = (d.tags || '').split(/[,，;；\s]+/).filter(Boolean);
    attachments.value = (d.attachments || []).map((a) => a.ossId).join(',');
    isDraft.value = d.demandStatus === 'DRAFT';
    demandNo.value = d.demandNo;
  } finally {
    loading.value = false;
  }
};
watch(() => [props.modelValue, props.demandId], ([v]) => v && load(), { immediate: true });

const submit = async (draft: boolean) => {
  await formRef.value?.validate();
  saving.value = true;
  try {
    form.tags = tagList.value.join(',');
    form.attachmentOssIds = attachments.value ? attachments.value.split(',').filter(Boolean) : [];
    form.saveAsDraft = draft;
    // 编辑时未改手机号则不传（后端保留原值由 Bo 为空串时 Pattern 允许；此处传 undefined 走 MapStruct 覆盖为 null，需保留原值则回填）
    if (props.demandId && !form.contactPhone) delete (form as any).contactPhone;
    let id: number | string;
    if (props.demandId) {
      await editDemand(form);
      id = props.demandId;
      ElMessage.success(draft ? '草稿已保存' : isDraft.value ? '已提交，进入待认领' : '已保存');
    } else {
      id = (await addDemand(form)).data;
      ElMessage.success(draft ? '草稿已保存' : '已录入，进入待认领队列');
    }
    emit('saved', id);
    emit('update:modelValue', false);
  } finally {
    saving.value = false;
  }
};
</script>

<style lang="scss" scoped>
.demand-form :deep(.el-form-item__label) { padding-bottom: 4px; font-size: 13px; }
.proposer-type { width: 96px; }
.font-normal { font-weight: 400; }
</style>
