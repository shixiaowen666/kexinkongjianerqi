<!--
  标题：      ecoAdmin/support/knowledge/form.vue
  功能：      知识发布 / 编辑弹窗（富文本 Editor + 附件 FileUpload）
  说明：      FormRules 与后端 TsKnowledgeBo 一致；「存为草稿」saveAsDraft=true；编辑草稿时「发布」把草稿推进到 PUBLISHED。
              编辑回显调 getKnowledge(id, preview=true) 不计阅读量。
  当前版本：   3.0
  创建信息：   AI研发（W4） 2026-12-12
  修改记录：
    - 2026-12-14：R9 UA-65：正文编辑器去固定高（240px 起自增）
    - 2026-12-13：UI 改版 R6：按墨刀 077_P07-I01-弹窗-发布知识 改 ts-dialog--lg + label-position=top（知识分类 / 标题 ｜ 标签 / 来源·发布部门 / 生效日期 ｜ 摘要 ｜ 正文 ｜ 附件）
                  + 政策法规分类提示 ts-tip-bar；footer「取消 ｜ 存草稿 ｜ 发布」。保留 .el-form-item 文案「所属栏目→知识分类」同步 e2e、「标题 / 来源」
-->
<template>
  <el-dialog
    :model-value="modelValue"
    class="form-label-full ts-dialog ts-dialog--lg knowledge-form-dialog"
    align-center
    destroy-on-close
    append-to-body
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header><span class="el-dialog__title">{{ knowledgeId ? '编辑知识' : '发布知识' }}</span></template>
    <el-form ref="formRef" v-loading="loading" :model="form" :rules="rules" label-position="top" class="knowledge-form">
      <el-row :gutter="16">
        <el-col :span="12"><el-form-item label="知识分类" prop="columnCode">
          <el-select v-model="form.columnCode" placeholder="请选择"><el-option v-for="d in ts_knowledge_column" :key="d.value" :label="d.label" :value="d.value" /></el-select>
        </el-form-item></el-col>
        <el-col :span="12"><el-form-item label="标题" prop="title"><el-input v-model="form.title" maxlength="100" show-word-limit placeholder="如：《山西省数据要素市场化配置改革行动方案》解读" /></el-form-item></el-col>
        <el-col :span="12"><el-form-item label="标签">
          <el-select v-model="tagList" multiple filterable allow-create default-first-option placeholder="逗号分隔 / 回车添加，用于检索" style="width: 100%">
            <el-option v-for="t in ['政策', '解读', '规范', '指南', '培训', '基础', '案例', '金融', '文旅', '医疗', '工业']" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item></el-col>
        <el-col :span="6"><el-form-item label="来源 / 发布部门"><el-input v-model="form.source" maxlength="100" placeholder="发文机关 / 作者 / 部门" /></el-form-item></el-col>
        <el-col :span="6"><el-form-item label="生效日期"><el-date-picker v-model="form.effectiveDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
        <el-col :span="24"><el-form-item label="摘要"><el-input v-model="form.summary" type="textarea" :rows="2" maxlength="300" show-word-limit placeholder="列表与门户卡片展示，留空自动取正文前 120 字" /></el-form-item></el-col>
        <el-col :span="24"><el-form-item label="正文（富文本）" prop="content"><editor v-model="form.content" :height="0" :min-height="240" /></el-form-item></el-col>
        <el-col :span="24"><el-form-item label="附件"><file-upload v-model="attachments" :limit="10" :file-size="50" :file-type="['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'zip', 'png', 'jpg']" /></el-form-item></el-col>
      </el-row>
    </el-form>
    <div v-if="form.columnCode === 'POLICY'" class="ts-tip-bar ts-tip-bar--warning">选择「政策法规库」分类时建议额外填写：解读摘要、重点条款提示、对交易所业务的影响分析、实操指南（可写在正文分节，摘要用于门户政策区块）。</div>
    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button v-if="!knowledgeId || isDraft" :loading="saving" @click="submit(true)">存草稿</el-button>
      <el-button type="primary" :loading="saving" @click="submit(false)">{{ knowledgeId && !isDraft ? '保存' : '发布' }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="KnowledgeForm">
import FileUpload from '@sx2a/components/FileUpload.vue';
import Editor from '@sx2a/components/Editor.vue';
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { addKnowledge, editKnowledge, getKnowledge } from '@sx2a/api/trustspace/knowledge';
import type { KnowledgeColumn, TsKnowledgeBo } from '@sx2a/api/trustspace/knowledge/types';
import type { FormInstance, FormRules } from 'element-plus';

const props = defineProps<{ modelValue: boolean; knowledgeId?: number | string; defaultColumn?: KnowledgeColumn | '' }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'saved', id: number | string): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_knowledge_column } = toRefs<any>(sx2aUseDict('ts_knowledge_column'));

const formRef = ref<FormInstance>();
const loading = ref(false);
const saving = ref(false);
const isDraft = ref(false);
const attachments = ref('');
const tagList = ref<string[]>([]);
const empty = (): TsKnowledgeBo => ({ columnCode: props.defaultColumn || '', title: '', summary: '', content: '', source: '', tags: '' });
const form = reactive<TsKnowledgeBo>(empty());

const plainText = (html?: string) => (html || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
const rules: FormRules = {
  columnCode: [{ required: true, message: '请选择所属栏目', trigger: 'change' }],
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }, { min: 2, max: 100, message: '2–100 字', trigger: 'blur' }],
  content: [{ validator: (_r, v, cb) => (plainText(v) || (v || '').includes('<img') ? cb() : cb(new Error('请输入正文'))), trigger: 'blur' }]
};

const load = async () => {
  Object.assign(form, empty());
  attachments.value = '';
  tagList.value = [];
  isDraft.value = false;
  if (!props.knowledgeId) return;
  loading.value = true;
  try {
    const d = (await getKnowledge(props.knowledgeId, true)).data;
    Object.assign(form, { knowledgeId: d.knowledgeId, columnCode: d.columnCode, title: d.title, summary: d.summary || '', content: d.content || '', source: d.source || '', effectiveDate: d.effectiveDate, tags: d.tags || '' });
    tagList.value = (d.tags || '').split(/[,，;；\s]+/).filter(Boolean);
    attachments.value = (d.attachments || []).map((a) => a.ossId).join(',');
    isDraft.value = d.publishStatus === 'DRAFT';
  } finally {
    loading.value = false;
  }
};
watch(() => [props.modelValue, props.knowledgeId], ([v]) => v && load(), { immediate: true });

const submit = async (draft: boolean) => {
  await formRef.value?.validate();
  saving.value = true;
  try {
    form.tags = tagList.value.join(',');
    if (!form.summary) form.summary = plainText(form.content).slice(0, 120);
    form.attachmentOssIds = attachments.value ? attachments.value.split(',').filter(Boolean) : [];
    form.saveAsDraft = draft;
    let id: number | string;
    if (props.knowledgeId) {
      await editKnowledge(form);
      id = props.knowledgeId;
      ElMessage.success(draft ? '草稿已保存' : isDraft.value ? '已发布' : '已保存');
    } else {
      id = (await addKnowledge(form)).data;
      ElMessage.success(draft ? '草稿已保存' : '已发布');
    }
    emit('saved', id);
    emit('update:modelValue', false);
  } finally {
    saving.value = false;
  }
};
</script>

<style lang="scss" scoped>
.knowledge-form :deep(.el-form-item__label) { padding-bottom: 4px; font-size: 13px; }
</style>
