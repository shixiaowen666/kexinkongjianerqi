<!--
  标题：      spacePortal/components/PublishDemandDialog.vue
  功能：      门户「发布需求」弹窗（F-15）：登录态填写需求表单 → POST /trustspace/portal/{slug}/demand/publish（后端按 slug 填 spaceId，写 ts_demand(PORTAL) + ts_demand_shelf(AUDITING) + 待办）
  说明：      字段与校验抄自生态端 views/ecoAdmin/demand/library/form.vue（去掉内部字段 ownerDeptId / spaceId / saveAsDraft / expectedValue）：
              需求名称* / 提出方名称* / 所属行业*（默认当前空间行业）/ 需求类型* / 紧急度（默认 MEDIUM）/ 预算下限·上限（上限 ≥ 下限）/ 期望完成日期 /
              需求描述* / 标签 / 联系人* / 联系电话*（11 位）/ 附件（FileUpload → attachmentOssIds ≤5）。
              成功 ElMessage「已提交，待空间管理员审核通过后在需求大厅展示」并关闭、emit success。弹窗 sp-dialog--lg（760）append-to-body。
  当前版本：   1.0
  创建信息：   AI研发（W2） 2026-12-13
  修改记录：   2026-12-13 AI研发（W2）R7 F-15 新建
-->
<template>
  <el-dialog v-model="visible" title="发布需求" destroy-on-close append-to-body class="sp-dialog sp-dialog--lg sp-publish-dialog" @closed="reset">
    <div class="pub__note">需求提交后由空间管理员审核，审核通过即在本空间需求大厅展示并同步进入需求库；联系方式对外脱敏展示。</div>
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="pub__form">
      <el-row :gutter="16">
        <el-col :xs="24" :sm="12"><el-form-item label="需求名称" prop="demandName"><el-input v-model="form.demandName" maxlength="60" show-word-limit placeholder="如：小微企业信贷风控数据需求" /></el-form-item></el-col>
        <el-col :xs="24" :sm="12"><el-form-item label="提出方名称" prop="proposerName"><el-input v-model="form.proposerName" maxlength="100" placeholder="单位 / 企业名称" /></el-form-item></el-col>
        <el-col :xs="24" :sm="12"><el-form-item label="所属行业" prop="industryCode">
          <el-select v-model="form.industryCode" placeholder="请选择">
            <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
          </el-select>
        </el-form-item></el-col>
        <el-col :xs="24" :sm="12"><el-form-item label="需求类型" prop="demandType">
          <el-select v-model="form.demandType" placeholder="请选择">
            <el-option v-for="o in DEMAND_TYPE_OPTIONS" :key="o.value" :label="o.label" :value="o.value" />
          </el-select>
        </el-form-item></el-col>
        <el-col :xs="24" :sm="8"><el-form-item label="紧急程度" prop="urgency">
          <el-select v-model="form.urgency">
            <el-option v-for="o in URGENCY_OPTIONS" :key="o.value" :label="o.label" :value="o.value" />
          </el-select>
        </el-form-item></el-col>
        <el-col :xs="12" :sm="8"><el-form-item label="预算下限（元）" prop="budgetMin"><el-input-number v-model="form.budgetMin" :min="0" :step="10000" :controls="false" placeholder="可不填" class="w-full" /></el-form-item></el-col>
        <el-col :xs="12" :sm="8"><el-form-item label="预算上限（元）" prop="budgetMax"><el-input-number v-model="form.budgetMax" :min="0" :step="10000" :controls="false" placeholder="可不填" class="w-full" /></el-form-item></el-col>
        <el-col :xs="24" :sm="12"><el-form-item label="期望完成日期" prop="expectedDate"><el-date-picker v-model="form.expectedDate" type="date" value-format="YYYY-MM-DD" placeholder="可不填" class="w-full" /></el-form-item></el-col>
        <el-col :xs="24" :sm="12"><el-form-item label="标签" prop="tags">
          <el-select v-model="tagList" multiple filterable allow-create default-first-option placeholder="输入后回车添加，逗号分隔保存" class="w-full">
            <el-option v-for="t in TAG_SUGGESTIONS" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item></el-col>
        <el-col :span="24"><el-form-item label="需求描述" prop="description"><el-input v-model="form.description" type="textarea" :rows="4" maxlength="2000" show-word-limit placeholder="需求背景、数据范围、使用场景、交付要求、时间要求…" /></el-form-item></el-col>
        <el-col :xs="24" :sm="12"><el-form-item label="联系人" prop="contactName"><el-input v-model="form.contactName" maxlength="30" placeholder="对接人姓名" /></el-form-item></el-col>
        <el-col :xs="24" :sm="12"><el-form-item label="联系电话" prop="contactPhone"><el-input v-model="form.contactPhone" maxlength="11" placeholder="11 位手机号" /></el-form-item></el-col>
        <el-col :span="24"><el-form-item label="附件（≤5 个）">
          <file-upload v-model="attachments" :limit="5" :file-size="20" :file-type="['pdf', 'doc', 'docx', 'xls', 'xlsx', 'png', 'jpg']" />
        </el-form-item></el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button class="sp-btn-primary" :loading="submitting" @click="submit">提交需求</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import FileUpload from '@sx2b/components/FileUpload.vue';
import { publishPortalDemand } from '@sx2b/api/trustspace/portal';
import type { PortalDemandPublishBo } from '@sx2b/api/trustspace/portal/types';
import { INDUSTRIES } from '@sx2b/enums/trustspace';
import type { FormInstance, FormRules } from 'element-plus';
import { DEMAND_TYPE_OPTIONS, URGENCY_OPTIONS } from './portalLabels';

const props = defineProps<{ slug: string; industryCode?: string }>();
const emit = defineEmits<{ (e: 'success', id: number): void }>();

const TAG_SUGGESTIONS = ['小微企业', '征信', '风控', '客流', '票务', '健康', '双碳', '遥感', '预报', '仓储', 'API', '数据集', '报告'];

const visible = ref(false);
const submitting = ref(false);
const formRef = ref<FormInstance>();
const attachments = ref('');
const tagList = ref<string[]>([]);
const empty = (): PortalDemandPublishBo => ({
  demandName: '',
  proposerType: 'CUSTOMER',
  proposerName: '',
  industryCode: (props.industryCode || '').toUpperCase(),
  demandType: '',
  urgency: 'MEDIUM',
  description: '',
  tags: '',
  contactName: '',
  contactPhone: ''
});
const form = reactive<PortalDemandPublishBo>(empty());

/** 规则与生态端录入一致（TsDemandBo AddGroup）；门户侧联系人 / 联系电话改为必填（审核与对接需要） */
const rules: FormRules = {
  demandName: [{ required: true, message: '请输入需求名称', trigger: 'blur' }, { min: 2, max: 60, message: '2–60 字', trigger: 'blur' }],
  proposerName: [{ required: true, message: '请输入提出方名称', trigger: 'blur' }, { max: 100, message: '不超过 100 字', trigger: 'blur' }],
  industryCode: [{ required: true, message: '请选择所属行业', trigger: 'change' }],
  demandType: [{ required: true, message: '请选择需求类型', trigger: 'change' }],
  description: [{ required: true, message: '请输入需求描述', trigger: 'blur' }, { max: 2000, message: '不超过 2000 字', trigger: 'blur' }],
  contactName: [{ required: true, message: '请输入联系人', trigger: 'blur' }, { max: 30, message: '不超过 30 字', trigger: 'blur' }],
  contactPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }, { pattern: /^1\d{10}$/, message: '手机号须为 11 位', trigger: 'blur' }],
  budgetMax: [
    {
      validator: (_r, v, cb) => (v != null && form.budgetMin != null && Number(v) < Number(form.budgetMin) ? cb(new Error('预算上限不能小于下限')) : cb()),
      trigger: 'blur'
    }
  ]
};

const open = () => {
  reset();
  visible.value = true;
};
const reset = () => {
  Object.assign(form, empty());
  attachments.value = '';
  tagList.value = [];
  formRef.value?.clearValidate();
};
const submit = async () => {
  await formRef.value?.validate();
  submitting.value = true;
  try {
    const body: PortalDemandPublishBo = {
      ...form,
      tags: tagList.value.join(','),
      attachmentOssIds: attachments.value.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 5)
    };
    const res = await publishPortalDemand(props.slug, body);
    ElMessage.success('已提交，待空间管理员审核通过后在需求大厅展示');
    visible.value = false;
    emit('success', Number(res.data));
  } finally {
    submitting.value = false;
  }
};
defineExpose({ open });
</script>

<style lang="scss" scoped>
.pub__note { margin-bottom: 16px; padding: 10px 12px; border-radius: 6px; background: var(--sp-brand-light); color: var(--sp-text-regular); font-size: 13px; line-height: 1.7; }
.pub__form :deep(.el-form-item) { margin-bottom: 16px; }
.pub__form :deep(.el-input-number),
.pub__form :deep(.el-date-editor.el-input),
.pub__form :deep(.el-select) { width: 100%; }
</style>
