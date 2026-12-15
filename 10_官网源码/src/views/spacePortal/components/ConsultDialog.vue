<!--
  标题：      spacePortal/components/ConsultDialog.vue
  功能：      门户「发起咨询」弹窗（产品订购咨询 / 需求响应 / 资源 / 数商）；未登录需留资姓名 + 手机号
  说明：      POST /trustspace/portal/{slug}/consult；校验与后端 TsPortalConsultBo 一致（内容 5–1000 字，手机号 1[3-9]xxxxxxxxx）。
              props 签名冻结（W7 对接）；open(opts?) 可在运行时传 { consultType:'ORDER', title, placeholder, preset } 复用为「订购 / 申请使用」意向。
  当前版本：   2.1
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-12 AI研发（W2）open(opts) 支持 ORDER 意向（二期不做下单流程）
              2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：无稿页只换肤（--sp-brand* / --sp-text* / 12px 圆角 / sp-btn-primary / sp-tag，版式不动）
-->
<template>
  <el-dialog v-model="visible" :title="title" width="560px" destroy-on-close append-to-body class="sp-consult-dialog sp-dialog" :data-consult-type="consultType" @closed="reset">
    <div class="consult__obj">{{ isOrder ? '申请对象' : '咨询对象' }}：<b>{{ objName }}</b><span v-if="isOrder" class="consult__tag">订购 / 申请使用意向</span></div>
    <div v-if="isOrder" class="consult__note">二期门户不在线下单：提交后运营人员将在 1 个工作日内联系您确认合同、交付方式与计费，可在「咨询内容」中补充采购数量 / 使用场景 / 期望交付时间。</div>
    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
      <template v-if="!loggedIn">
        <el-form-item label="您的姓名" prop="consultName"><el-input v-model="form.consultName" maxlength="60" placeholder="请输入姓名 / 单位联系人" /></el-form-item>
        <el-form-item label="手机号" prop="consultPhone"><el-input v-model="form.consultPhone" maxlength="11" placeholder="用于运营人员回访" /></el-form-item>
      </template>
      <el-form-item label="咨询内容" prop="content">
        <el-input v-model="form.content" type="textarea" :rows="5" maxlength="1000" show-word-limit :placeholder="placeholder" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button class="sp-btn-primary" :loading="submitting" @click="submit">{{ isOrder ? '提交申请' : '提交咨询' }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { getToken } from '@/utils/auth';
import { submitPortalConsult } from '@/api/trustspace/portal';
import type { PortalConsultBo } from '@/api/trustspace/portal/types';

const props = defineProps<{ slug: string; objType: PortalConsultBo['objType']; objId: number | string; objName: string; title?: string; placeholder?: string }>();
const emit = defineEmits<{ (e: 'success', id: number): void }>();

const visible = ref(false);
const submitting = ref(false);
const formRef = ref<FormInstance>();
const loggedIn = computed(() => !!getToken());
const form = reactive({ consultName: '', consultPhone: '', content: '' });
const rules: FormRules = {
  consultName: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  consultPhone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }
  ],
  content: [
    { required: true, message: '请输入咨询内容', trigger: 'blur' },
    { min: 5, max: 1000, message: '咨询内容 5–1000 字', trigger: 'blur' }
  ]
};
/** 运行时选项（不改 props 签名）：ORDER 意向 / 覆盖标题与占位 / 预填内容 */
export interface ConsultOpenOptions { consultType?: 'CONSULT' | 'ORDER'; title?: string; placeholder?: string; preset?: string }
const opts = ref<ConsultOpenOptions>({});
const consultType = computed<'CONSULT' | 'ORDER'>(() => opts.value.consultType || 'CONSULT');
const isOrder = computed(() => consultType.value === 'ORDER');
const title = computed(() => opts.value.title || props.title || (isOrder.value ? '订购 / 申请使用' : '发起咨询'));
const placeholder = computed(() => opts.value.placeholder || props.placeholder || (isOrder.value ? '请填写采购数量 / 使用场景 / 期望交付时间，运营人员将在 1 个工作日内联系您' : '请描述您的需求、预期用途、数据范围等，运营人员将尽快与您联系'));

const open = (o?: ConsultOpenOptions) => {
  opts.value = o || {};
  if (o?.preset) form.content = o.preset;
  visible.value = true;
};
const reset = () => {
  form.consultName = '';
  form.consultPhone = '';
  form.content = '';
  opts.value = {};
};
const submit = async () => {
  await formRef.value?.validate();
  submitting.value = true;
  try {
    const body: PortalConsultBo = { objType: props.objType, objId: props.objId, content: form.content.trim(), consultType: consultType.value };
    if (!loggedIn.value) {
      body.consultName = form.consultName.trim();
      body.consultPhone = form.consultPhone.trim();
    }
    const res = await submitPortalConsult(props.slug, body);
    ElMessage.success(isOrder.value ? '申请已提交，运营人员将尽快与您联系' : res.msg || '咨询已提交');
    visible.value = false;
    emit('success', Number(res.data));
  } finally {
    submitting.value = false;
  }
};
defineExpose({ open });
</script>

<style lang="scss" scoped>
.consult__obj { margin-bottom: 14px; padding: 10px 12px; border-radius: 6px; background: var(--sp-brand-light); color: var(--sp-text-regular); font-size: 13px; b { color: var(--sp-brand-dark); } }
.consult__tag { margin-left: 10px; padding: 1px 8px; border-radius: 12px; font-size: 12px; background: var(--sp-brand); color: var(--sp-card-bg); }
.consult__note { margin: -6px 0 14px; font-size: 12px; line-height: 1.7; color: var(--sp-text-secondary); }
</style>
<style lang="scss">
/* TODO(UI): 门户弹窗范式 sp-dialog 暂以局部 class 实现（头部 16/600、12px 圆角、底部紫主按钮、品牌焦点色），
   建议架构师收进 packages/styles/portal-page.scss 作为通用积木（与管理端 ts-dialog 对应）。append-to-body 故不能 scoped。 */
.space-portal .sp-dialog.el-dialog, .sp-dialog.el-dialog {
  border-radius: 12px;
  padding: 0;
  .el-dialog__header { margin: 0; padding: 18px 24px 14px; border-bottom: 1px solid var(--sp-border-light); }
  .el-dialog__title { font-size: 16px; font-weight: 600; color: var(--sp-text); }
  .el-dialog__headerbtn { top: 14px; right: 18px; }
  .el-dialog__body { padding: 20px 24px; }
  .el-dialog__footer { padding: 12px 24px 20px; border-top: 1px solid var(--sp-border-light); }
  .el-form-item__label { color: var(--sp-text-regular); }
  .el-input__wrapper.is-focus, .el-textarea__inner:focus { box-shadow: 0 0 0 1px var(--sp-brand) inset; }
}
</style>
