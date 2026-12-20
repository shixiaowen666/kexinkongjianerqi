<!--
  标题：      spaceAdmin/reslib/solution/form.vue
  功能：      P12 新建 / 编辑场景方案弹窗：名称(2–60) / 行业 / 场景概述(20–1000) / 解决思路(20–2000 富文本) / 技术架构图(jpg/png ≤5MB)
              / 落地案例(≤1000) / 所用数据产品(≤20，远程检索一期产品) / 所用数据资源(≤20) / 方案附件(pdf/docx/pptx ≤10 个 ≤20MB)
  说明：      新建 POST /trustspace/reslib/solution，编辑 PUT；编辑时先 GET 详情回填（含 products / resources / attachments）。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-11
  修改记录：   2026-12-14 v3.1 架构师 R9 UA-59：上传项格式限制从 label 移至 ts-form-tip
               2026-12-14 v3.2 架构师 R9 UA-65：解决思路编辑器去固定高，200px 起自增
               2026-12-13 v3.0 架构师 阶段 C：按墨刀 space/021 改 ts-dialog--lg + label-position=top 两列、底部 ts-tip-bar、
              按钮「取消 ｜ 存草稿 / 保存 ｜ 发布」（发布 = 保存后直接调用 publish）
-->
<template>
  <el-dialog
    :model-value="modelValue"
    :title="solutionId ? '编辑场景方案' : '新建场景解决方案'"
    class="form-label-full ts-dialog ts-dialog--lg solution-form-dialog"
    align-center
    destroy-on-close
    append-to-body
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-form ref="formRef" v-loading="loading" :model="form" :rules="rules" label-position="top" class="solution-form">
      <el-row :gutter="16">
        <el-col :span="12"><el-form-item label="方案标题" prop="solutionName"><el-input v-model="form.solutionName" maxlength="60" show-word-limit placeholder="如：供应链金融数据服务整体方案" /></el-form-item></el-col>
        <el-col :span="12">
          <el-form-item label="所属行业" prop="industryCode">
            <el-select v-model="form.industryCode" placeholder="请选择" style="width: 100%"><el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" /></el-select>
          </el-form-item>
        </el-col>
        <el-col :span="24"><el-form-item label="场景概述" prop="sceneSummary"><el-input v-model="form.sceneSummary" type="textarea" :rows="3" maxlength="1000" show-word-limit placeholder="20–1000 字" /></el-form-item></el-col>
        <el-col :span="24"><el-form-item label="解决思路" prop="approach"><editor v-model="form.approach" :height="0" :min-height="200" /></el-form-item></el-col>
        <el-col :span="12">
          <el-form-item label="所用数据产品">
            <el-select v-model="form.productIds" multiple filterable remote reserve-keyword :remote-method="searchProducts" :loading="prdLoading" :multiple-limit="20" placeholder="+ 关联产品（输入名称检索，≤20）" style="width: 100%">
              <el-option v-for="p in prdOptions" :key="p.productId" :label="`${p.productName}（${p.subjectName || ''}）`" :value="p.productId" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="所用数据资源">
            <el-select v-model="form.resourceIds" multiple filterable remote reserve-keyword :remote-method="searchResources" :loading="resLoading" :multiple-limit="20" placeholder="+ 关联资源（输入名称检索，≤20）" style="width: 100%">
              <el-option v-for="r in resOptions" :key="r.resourceId" :label="fmtUser(r.resourceName, r.sourceDept)" :value="r.resourceId" />
            </el-select>
          </el-form-item>
        </el-col>
        <!-- R9 UA-59：格式限制从 label 移到 ts-form-tip -->
        <el-col :span="12"><el-form-item label="技术架构图"><image-upload v-model="archImg" :limit="1" :file-size="5" :file-type="['png', 'jpg', 'jpeg']" :is-show-tip="false" /><div class="ts-form-tip">PNG / JPG，单张 ≤5MB</div></el-form-item></el-col>
        <el-col :span="12"><el-form-item label="案例附件"><file-upload v-model="attachments" :limit="10" :file-size="20" :file-type="['pdf', 'docx', 'pptx']" :is-show-tip="false" /><div class="ts-form-tip">PDF / DOCX / PPTX，≤10 个，单个 ≤20MB</div></el-form-item></el-col>
        <el-col :span="24"><el-form-item label="落地案例"><el-input v-model="form.caseDesc" type="textarea" :rows="2" maxlength="1000" show-word-limit placeholder="客户 / 上线时间 / 效果指标（≤1000 字）" /></el-form-item></el-col>
      </el-row>
    </el-form>
    <div class="ts-tip-bar">「项目结项」时按沉淀规则自动生成方案草稿（关联项目交付物），运营补充后发布，避免重复编写；发布后门户展示且只读，修改需先下架。</div>
    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button :loading="saving" @click="submit()">{{ solutionId ? '保存' : '创建草稿' }}</el-button>
      <el-button v-hasPermi="['ts:solution:publish']" type="primary" :loading="saving" @click="submit(true)">发 布</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import FileUpload from '@sx2a/components/FileUpload.vue';
import ImageUpload from '@sx2a/components/ImageUpload.vue';
import Editor from '@sx2a/components/Editor.vue';
import { fmtUser } from '@sx2a/utils/trustspace/format';
import { ElMessage, type FormInstance } from 'element-plus';
import { addSolution, editSolution, getSolution, listProducts, listResources, publishSolution } from '@sx2a/api/trustspace/reslib';
import type { TsProductCardVo, TsResourceCardVo, TsSolutionBo } from '@sx2a/api/trustspace/reslib/types';
import { INDUSTRIES } from '@sx2a/enums/trustspace';

const props = defineProps<{ modelValue: boolean; solutionId?: number | string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'saved', id: number | string): void }>();

const formRef = ref<FormInstance>();
const loading = ref(false);
const saving = ref(false);
const archImg = ref('');
const attachments = ref('');
const empty = (): TsSolutionBo => ({ solutionName: '', industryCode: '', sceneSummary: '', approach: '', caseDesc: '', productIds: [], resourceIds: [], attachmentIds: [] });
const form = reactive<TsSolutionBo>(empty());

const plainLen = (html?: string) => (html || '').replace(/<[^>]+>/g, '').trim().length;
const rules = {
  solutionName: [{ required: true, min: 2, max: 60, message: '方案名称 2–60 字', trigger: 'blur' }],
  industryCode: [{ required: true, message: '请选择所属行业', trigger: 'change' }],
  sceneSummary: [{ required: true, min: 20, max: 1000, message: '场景概述 20–1000 字', trigger: 'blur' }],
  approach: [{ validator: (_: any, v: string, cb: any) => (plainLen(v) < 20 || v.length > 2000 ? cb(new Error('解决思路 20–2000 字')) : cb()), trigger: 'blur' }]
};

// ---- 远程检索一期对象
const prdOptions = ref<TsProductCardVo[]>([]);
const resOptions = ref<TsResourceCardVo[]>([]);
const prdLoading = ref(false);
const resLoading = ref(false);
const searchProducts = async (kw: string) => {
  prdLoading.value = true;
  try { prdOptions.value = (await listProducts({ keyword: kw, pageNum: 1, pageSize: 20 })).rows || []; } finally { prdLoading.value = false; }
};
const searchResources = async (kw: string) => {
  resLoading.value = true;
  try { resOptions.value = (await listResources({ keyword: kw, pageNum: 1, pageSize: 20 })).rows || []; } finally { resLoading.value = false; }
};

const load = async () => {
  Object.assign(form, empty());
  archImg.value = '';
  attachments.value = '';
  prdOptions.value = [];
  resOptions.value = [];
  if (!props.solutionId) return;
  loading.value = true;
  try {
    const d = (await getSolution(props.solutionId)).data;
    Object.assign(form, {
      solutionId: d.solutionId, spaceId: d.spaceId, solutionName: d.solutionName, industryCode: d.industryCode, sceneSummary: d.sceneSummary,
      approach: d.approach || '', caseDesc: d.caseDesc || '', archOssId: d.archOssId,
      productIds: (d.products || []).map((x) => x.objId), resourceIds: (d.resources || []).map((x) => x.objId),
      attachmentIds: (d.attachments || []).map((a) => a.ossId)
    });
    // 让已选项有可显示的 label
    prdOptions.value = (d.products || []).map((x) => ({ productId: x.objId, productName: x.objName || String(x.objId) } as TsProductCardVo));
    resOptions.value = (d.resources || []).map((x) => ({ resourceId: x.objId, resourceName: x.objName || String(x.objId) } as TsResourceCardVo));
    archImg.value = d.archOssId ? String(d.archOssId) : '';
    attachments.value = (d.attachments || []).map((a) => a.ossId).join(',');
  } finally {
    loading.value = false;
  }
};
watch(() => [props.modelValue, props.solutionId], ([v]) => v && load(), { immediate: true });

/** publish=true：保存后直接发布（墨刀 021「发布」钮） */
const submit = async (publish = false) => {
  await formRef.value?.validate();
  saving.value = true;
  try {
    form.archOssId = archImg.value ? archImg.value.split(',')[0] : undefined;
    form.attachmentIds = attachments.value ? attachments.value.split(',').filter(Boolean) : [];
    let id: number | string;
    if (props.solutionId) {
      await editSolution(form);
      id = props.solutionId;
      ElMessage.success('已保存');
    } else {
      id = (await addSolution(form)).data;
      ElMessage.success('草稿已创建');
    }
    if (publish) {
      await publishSolution(id);
      ElMessage.success('已发布到门户');
    }
    emit('saved', id);
    emit('update:modelValue', false);
  } finally {
    saving.value = false;
  }
};
</script>
