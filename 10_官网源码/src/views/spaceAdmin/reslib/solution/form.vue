<!--
  标题：      spaceAdmin/reslib/solution/form.vue
  功能：      P12 新建 / 编辑场景方案弹窗：名称(2–60) / 行业 / 场景概述(20–1000) / 解决思路(20–2000 富文本) / 技术架构图(jpg/png ≤5MB)
              / 落地案例(≤1000) / 所用数据产品(≤20，远程检索一期产品) / 所用数据资源(≤20) / 方案附件(pdf/docx/pptx ≤10 个 ≤20MB)
  说明：      新建 POST /trustspace/reslib/solution，编辑 PUT；编辑时先 GET 详情回填（含 products / resources / attachments）。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-11
-->
<template>
  <el-dialog :model-value="modelValue" :title="solutionId ? '编辑场景方案' : '新建场景方案'" width="860px" destroy-on-close append-to-body @update:model-value="emit('update:modelValue', $event)">
    <el-form ref="formRef" v-loading="loading" :model="form" :rules="rules" label-width="110px">
      <el-row :gutter="16">
        <el-col :span="14"><el-form-item label="方案名称" prop="solutionName"><el-input v-model="form.solutionName" maxlength="60" show-word-limit /></el-form-item></el-col>
        <el-col :span="10">
          <el-form-item label="所属行业" prop="industryCode">
            <el-select v-model="form.industryCode" style="width: 100%"><el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" /></el-select>
          </el-form-item>
        </el-col>
        <el-col :span="24"><el-form-item label="场景概述" prop="sceneSummary"><el-input v-model="form.sceneSummary" type="textarea" :rows="3" maxlength="1000" show-word-limit placeholder="20–1000 字" /></el-form-item></el-col>
        <el-col :span="24"><el-form-item label="解决思路" prop="approach"><editor v-model="form.approach" :min-height="180" /></el-form-item></el-col>
        <el-col :span="12"><el-form-item label="技术架构图"><image-upload v-model="archImg" :limit="1" :file-size="5" :file-type="['png', 'jpg', 'jpeg']" /></el-form-item></el-col>
        <el-col :span="12"><el-form-item label="方案附件"><file-upload v-model="attachments" :limit="10" :file-size="20" :file-type="['pdf', 'docx', 'pptx']" /></el-form-item></el-col>
        <el-col :span="24"><el-form-item label="落地案例"><el-input v-model="form.caseDesc" type="textarea" :rows="2" maxlength="1000" show-word-limit /></el-form-item></el-col>
        <el-col :span="24">
          <el-form-item label="所用数据产品">
            <el-select v-model="form.productIds" multiple filterable remote reserve-keyword :remote-method="searchProducts" :loading="prdLoading" :multiple-limit="20" placeholder="输入名称检索一期产品（≤20）" style="width: 100%">
              <el-option v-for="p in prdOptions" :key="p.productId" :label="`${p.productName}（${p.subjectName || ''}）`" :value="p.productId" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="所用数据资源">
            <el-select v-model="form.resourceIds" multiple filterable remote reserve-keyword :remote-method="searchResources" :loading="resLoading" :multiple-limit="20" placeholder="输入名称检索一期资源（≤20）" style="width: 100%">
              <el-option v-for="r in resOptions" :key="r.resourceId" :label="`${r.resourceName}（${r.sourceDept || ''}）`" :value="r.resourceId" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submit">{{ solutionId ? '保存' : '创建草稿' }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ElMessage, type FormInstance } from 'element-plus';
import { addSolution, editSolution, getSolution, listProducts, listResources } from '@/api/trustspace/reslib';
import type { TsProductCardVo, TsResourceCardVo, TsSolutionBo } from '@/api/trustspace/reslib/types';
import { INDUSTRIES } from '@/enums/trustspace';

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

const submit = async () => {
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
    emit('saved', id);
    emit('update:modelValue', false);
  } finally {
    saving.value = false;
  }
};
</script>
