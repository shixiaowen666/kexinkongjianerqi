<!--
  标题：      spacePortal/join/index.vue
  功能：      子空间门户 · 入驻申请：4 步（基本信息 → 资质上传 → 身份选择 → 确认提交）+ 我的申请记录
  说明：      登录态接口 POST /trustspace/portal/join/submit（写 ts_partner_apply PENDING，W3 审核队列可见）；
              未登录展示引导并跳统一身份认证登录页；营业执照必传（FileUpload → ossId 列表）；校验与 TsPortalJoinBo 一致。
              提交成功后切换到「我的申请」页签并展示审批进度（GET /join/mine 的 auditStatus + logs）；
              ?preview=1 预览模式由 usePortal 统一处理（读未发布配置）并显示 PortalPreviewBar。
  当前版本：   3.0
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-12 AI研发（W2） 预览模式提示条；成功后跳「我的申请」+ 进度；上传失败可读提示；移动端 ≤768px 适配
              2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：无稿页只换肤（--sp-brand* / --sp-text* / 12px 圆角 / sp-btn-primary / sp-tag，版式不动）
-->
<template>
  <div class="sp-join">
    <portal-preview-bar :preview="preview" />
    <div class="sp-join__banner">
      <div class="sp-join__banner-inner">
        <h1>入驻申请</h1>
        <p>加入{{ space?.spaceName || '可信数据空间' }}，成为数据商 / 服务商 / 买方，发布产品、响应需求、共建行业数据生态</p>
      </div>
    </div>
    <div class="sp-join__body">
      <!-- 未登录引导 -->
      <div v-if="!loggedIn" class="gate">
        <div class="gate__icon"><el-icon :size="40"><User /></el-icon></div>
        <div class="gate__title">入驻申请需要先登录</div>
        <div class="gate__desc">登录后可填写主体信息、上传资质并提交审核；审核通过后即可在本空间发布产品与响应需求。</div>
        <el-button size="large" class="sp-btn-primary gate__btn" round @click="goLogin">登录 / 注册后继续</el-button>
        <div class="gate__steps"><span v-for="(s, i) in STEPS" :key="s"><b>{{ i + 1 }}</b>{{ s }}</span></div>
      </div>

      <template v-else>
        <div class="tabs">
          <span :class="{ 'is-active': tab === 'apply' }" @click="tab = 'apply'">填写申请</span>
          <span :class="{ 'is-active': tab === 'mine' }" data-testid="join-tab-mine" @click="switchMine">我的申请<i v-if="mine.length">{{ mine.length }}</i></span>
        </div>

        <div v-show="tab === 'apply'" class="wizard">
          <el-steps :active="step" finish-status="success" align-center class="wizard__steps">
            <el-step v-for="s in STEPS" :key="s" :title="s" />
          </el-steps>

          <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" class="wizard__form" @submit.prevent>
            <!-- 第 1 步 基本信息 -->
            <div v-show="step === 0">
              <!-- R9 UA-52：分区标题「主体信息 / 联系人」；联系人区 3 列 → 2 列 -->
              <div class="wizard__section">主体信息</div>
              <el-row :gutter="20">
                <el-col :span="12"><el-form-item label="主体名称" prop="subjectName"><el-input v-model="form.subjectName" maxlength="100" placeholder="营业执照登记名称" /></el-form-item></el-col>
                <el-col :span="12"><el-form-item label="统一社会信用代码" prop="creditCode"><el-input v-model="form.creditCode" maxlength="18" placeholder="18 位" @input="form.creditCode = form.creditCode.toUpperCase()" /></el-form-item></el-col>
                <el-col :span="12"><el-form-item label="主体类型" prop="subjectType"><el-select v-model="form.subjectType" placeholder="请选择" style="width: 100%"><el-option v-for="o in SUBJECT_TYPE_OPTIONS" :key="o.value" :label="o.label" :value="o.value" /></el-select></el-form-item></el-col>
                <el-col :span="12"><el-form-item label="法定代表人" prop="legalPerson"><el-input v-model="form.legalPerson" maxlength="20" /></el-form-item></el-col>
                <el-col :span="12"><el-form-item label="注册资本（元）" prop="registerCapital"><el-input-number v-model="form.registerCapital" :min="0" :controls="false" :precision="2" style="width: 100%" /></el-form-item></el-col>
                <el-col :span="12"><el-form-item label="成立日期" prop="establishDate"><el-date-picker v-model="form.establishDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
                <el-col :span="24"><el-form-item label="注册地址" prop="registerAddress"><el-input v-model="form.registerAddress" maxlength="200" /></el-form-item></el-col>
                <el-col :span="24"><el-form-item label="经营范围" prop="businessScope"><el-input v-model="form.businessScope" type="textarea" :rows="3" maxlength="1000" show-word-limit /></el-form-item></el-col>
              </el-row>
              <div class="wizard__section">联系人</div>
              <el-row :gutter="20">
                <el-col :span="12"><el-form-item label="联系人" prop="contactName"><el-input v-model="form.contactName" maxlength="30" /></el-form-item></el-col>
                <el-col :span="12"><el-form-item label="联系电话" prop="contactPhone"><el-input v-model="form.contactPhone" maxlength="11" /></el-form-item></el-col>
                <el-col :span="12"><el-form-item label="联系邮箱" prop="contactEmail"><el-input v-model="form.contactEmail" maxlength="60" /></el-form-item></el-col>
              </el-row>
            </div>
            <!-- 第 2 步 资质上传 -->
            <div v-show="step === 1">
              <div class="wizard__section">资质材料</div>
              <el-form-item label="营业执照" prop="licenseOssIds" required>
                <file-upload v-model="license" :limit="2" :file-size="20" :file-type="['pdf', 'png', 'jpg', 'jpeg']" />
                <div class="form-hint">必传：营业执照扫描件（pdf / png / jpg，≤20MB）。上传成功后此处会显示文件名</div>
              </el-form-item>
              <el-form-item label="资质证书" prop="certOssIds">
                <file-upload v-model="cert" :limit="5" :file-size="20" :file-type="['pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx']" />
                <div class="form-hint">可选：数据安全 / 等保 / 行业资质等证明文件</div>
              </el-form-item>
              <el-alert v-if="uploadTip" type="info" :closable="true" show-icon class="upload-tip" :title="uploadTip" @close="uploadTip = ''" />
            </div>
            <!-- 第 3 步 身份选择 -->
            <div v-show="step === 2">
              <div class="wizard__section">入驻身份</div>
              <el-form-item label="申请身份" prop="applyRole">
                <div class="roles">
                  <div v-for="o in PARTNER_ROLE_OPTIONS" :key="o.value" class="role" :class="{ 'is-active': form.applyRole === o.value }" @click="form.applyRole = o.value">
                    <div class="role__name">{{ o.label }}</div>
                    <div class="role__desc">{{ ROLE_DESC[o.value] }}</div>
                  </div>
                </div>
              </el-form-item>
              <el-form-item label="所属行业" prop="industryCodes">
                <el-checkbox-group v-model="form.industryCodes" :max="3">
                  <el-checkbox v-for="i in INDUSTRIES" :key="i.code" :value="i.code" :label="i.code">{{ i.name }}</el-checkbox>
                </el-checkbox-group>
                <div class="form-hint">最多选择 3 个，默认已勾选当前空间所属行业</div>
              </el-form-item>
              <el-form-item label="能力描述" prop="capabilityDesc"><el-input v-model="form.capabilityDesc" type="textarea" :rows="4" maxlength="1000" show-word-limit placeholder="数据资源 / 技术能力 / 服务案例" /></el-form-item>
              <el-form-item label="入驻说明" prop="joinDesc"><el-input v-model="form.joinDesc" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="入驻目的、期望合作方式等" /></el-form-item>
            </div>
            <!-- 第 4 步 确认提交 -->
            <div v-show="step === 3">
              <el-descriptions :column="2" border size="small" title="请确认申请信息">
                <el-descriptions-item label="主体名称">{{ form.subjectName }}</el-descriptions-item>
                <el-descriptions-item label="信用代码">{{ form.creditCode }}</el-descriptions-item>
                <el-descriptions-item label="主体类型">{{ label(SUBJECT_TYPE_LABEL, form.subjectType) }}</el-descriptions-item>
                <el-descriptions-item label="法定代表人">{{ form.legalPerson }}</el-descriptions-item>
                <el-descriptions-item label="联系人">{{ form.contactName }} / {{ form.contactPhone }}</el-descriptions-item>
                <el-descriptions-item label="联系邮箱">{{ form.contactEmail }}</el-descriptions-item>
                <el-descriptions-item label="申请身份">{{ label(PARTNER_ROLE_LABEL, form.applyRole) }}</el-descriptions-item>
                <el-descriptions-item label="所属行业">{{ form.industryCodes.map((c) => industryOf(c)?.name || c).join('、') }}</el-descriptions-item>
                <el-descriptions-item label="营业执照">{{ form.licenseOssIds.length }} 份</el-descriptions-item>
                <el-descriptions-item label="资质证书">{{ form.certOssIds?.length || 0 }} 份</el-descriptions-item>
              </el-descriptions>
              <el-checkbox v-model="agree" class="mt-4">我已阅读并同意《{{ space?.spaceName || '可信数据空间' }}入驻协议》及《数据安全与合规承诺》</el-checkbox>
            </div>
          </el-form>

          <div class="wizard__ops">
            <el-button v-if="step > 0" @click="step--">上一步</el-button>
            <el-button v-if="step < 3" class="sp-btn-primary wizard__next" @click="next">下一步</el-button>
            <el-button v-else class="sp-btn-primary wizard__next" :loading="submitting" :disabled="!agree" @click="submit">提交申请</el-button>
          </div>
        </div>

        <div v-show="tab === 'mine'" ref="mineRef" class="mine" data-testid="join-mine">
          <div class="mine__title">我的入驻申请</div>
          <!-- 最新一条申请的审批进度 -->
          <div v-if="latest" class="progress" data-testid="join-progress">
            <div class="progress__head">
              <span class="progress__no">{{ latest.applyNo }}</span>
              <span class="progress__name">{{ latest.subjectName }}</span>
              <span :class="pillClass(latest.auditStatus)">{{ label(AUDIT_STATUS_LABEL, latest.auditStatus) }}</span>
            </div>
            <el-steps :active="progressActive" :process-status="progressStatus" :finish-status="progressStatus === 'error' ? 'error' : 'success'" align-center class="progress__steps">
              <el-step title="提交申请" :description="fmtTime(latest.applyTime)" />
              <el-step title="运营审核" :description="latest.auditStatus === 'PENDING' ? '待运营人员审核' : fmtTime(latest.auditTime)" />
              <el-step :title="latest.auditStatus === 'REJECTED' ? '已驳回' : '入驻完成'" :description="latest.auditStatus === 'REJECTED' ? latest.rejectReason || '' : latest.auditStatus === 'APPROVED' ? '已成为空间伙伴' : ''" />
            </el-steps>
            <el-timeline v-if="latest.logs?.length" class="progress__logs">
              <el-timeline-item v-for="l in latest.logs" :key="String(l.logId)" :timestamp="fmtTime(l.operateTime)" placement="top">
                <b>{{ l.nodeName }} · {{ l.action }}</b><span v-if="l.operatorName"> · {{ l.operatorName }}</span><span v-if="l.opinion"> · {{ l.opinion }}</span>
              </el-timeline-item>
            </el-timeline>
          </div>
          <el-table v-if="mine.length" :data="mine" size="small" stripe>
            <el-table-column prop="applyNo" label="申请编号" width="180" />
            <el-table-column prop="subjectName" label="主体名称" min-width="180" />
            <el-table-column label="身份" width="100"><template #default="{ row }">{{ label(PARTNER_ROLE_LABEL, row.applyRole) }}</template></el-table-column>
            <el-table-column label="状态" width="110"><template #default="{ row }"><span :class="pillClass(row.auditStatus)">{{ label(AUDIT_STATUS_LABEL, row.auditStatus) }}</span></template></el-table-column>
            <el-table-column label="提交时间" width="160"><template #default="{ row }">{{ fmtTime(row.applyTime) }}</template></el-table-column>
            <el-table-column prop="rejectReason" label="审核意见" min-width="160" show-overflow-tooltip />
          </el-table>
          <div v-else class="mine__empty">暂无入驻申请记录，<a @click="tab = 'apply'">去填写申请</a></div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import FileUpload from '@sx2b/components/FileUpload.vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { User } from '@element-plus/icons-vue';
import { getToken } from '@/utils/auth';
import { INDUSTRIES, industryOf, pillClass } from '@sx2b/enums/trustspace';
import { fmtTime } from '@sx2b/utils/trustspace/format';
import { listMyPortalJoin, submitPortalJoin } from '@sx2b/api/trustspace/portal';
import type { PortalJoinBo, PortalJoinVo } from '@sx2b/api/trustspace/portal/types';
import { usePortal } from '../components/usePortal';
import { redirectToUamLogin } from '@/utils/request';
import PortalPreviewBar from '../components/PortalPreviewBar.vue';
import { AUDIT_STATUS_LABEL, PARTNER_ROLE_LABEL, PARTNER_ROLE_OPTIONS, SUBJECT_TYPE_LABEL, SUBJECT_TYPE_OPTIONS, label } from '../components/portalLabels';

const STEPS = ['基本信息', '资质上传', '身份选择', '确认提交'];
const ROLE_DESC: Record<string, string> = { SELLER: '发布数据产品 / 资源，参与交易', SERVICE_PROVIDER: '提供数据治理、隐私计算、咨询等服务', BUYER: '采购数据产品，发布数据需求' };
const STEP_FIELDS: (keyof PortalJoinBo)[][] = [
  ['subjectName', 'creditCode', 'subjectType', 'legalPerson', 'registerCapital', 'establishDate', 'registerAddress', 'businessScope', 'contactName', 'contactPhone', 'contactEmail'],
  ['licenseOssIds', 'certOssIds'],
  ['applyRole', 'industryCodes', 'capabilityDesc', 'joinDesc']
];

const { slug, space, industry, route, router, preview } = usePortal();
const loggedIn = computed(() => !!getToken());
const step = ref(0);
/** 页签：apply 填写申请 / mine 我的申请（?tab=mine 可直达） */
const tab = ref<'apply' | 'mine'>(String(route.query.tab || '') === 'mine' ? 'mine' : 'apply');
const mineRef = ref<HTMLElement>();
/** 上传失败的可读提示（FileUpload 内部只弹 toast，这里补常驻说明） */
const uploadTip = ref('');
const agree = ref(false);
const submitting = ref(false);
const formRef = ref<FormInstance>();
const form = reactive<PortalJoinBo>({
  slug: slug.value, subjectName: '', creditCode: '', subjectType: '', legalPerson: '', contactName: '', contactPhone: '', contactEmail: '',
  licenseOssIds: [], certOssIds: [], applyRole: '', industryCodes: industry.value ? [industry.value.code] : [], capabilityDesc: '', joinDesc: ''
});
/** FileUpload v-model 为逗号分隔 ossId 字符串，此处转换为 ID 数组 */
const license = ref('');
const cert = ref('');
const toIds = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
watch(license, (v) => (form.licenseOssIds = toIds(v)));
watch(cert, (v) => (form.certOssIds = toIds(v)));
/** 进入第 2 步时展示上传注意事项（FileUpload 失败仅弹一次 toast「上传文件失败」，此处给出常驻可读说明） */
watch(step, (s) => {
  if (s === 1 && !form.licenseOssIds.length) uploadTip.value = '上传失败排查：① 文件格式需为 pdf / png / jpg，单文件 ≤20MB；② 登录态过期请重新登录；③ 持续提示「上传文件失败」请联系空间运营人员（对象存储未就绪）';
  else uploadTip.value = '';
});

const rules: FormRules<PortalJoinBo> = {
  subjectName: [{ required: true, message: '请输入主体名称', trigger: 'blur' }, { max: 100, message: '最长 100 字', trigger: 'blur' }],
  creditCode: [{ required: true, message: '请输入统一社会信用代码', trigger: 'blur' }, { pattern: /^[0-9A-HJ-NPQRTUWXY]{18}$/, message: '格式不正确（18 位）', trigger: 'blur' }],
  subjectType: [{ required: true, message: '请选择主体类型', trigger: 'change' }],
  legalPerson: [{ required: true, message: '请输入法定代表人', trigger: 'blur' }],
  contactName: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  contactPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }, { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }],
  contactEmail: [{ required: true, message: '请输入联系邮箱', trigger: 'blur' }, { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
  licenseOssIds: [{ validator: (_r, v: unknown[], cb) => (v && v.length ? cb() : cb(new Error('请上传营业执照'))), trigger: 'change' }],
  applyRole: [{ required: true, message: '请选择申请身份', trigger: 'change' }],
  industryCodes: [{ type: 'array', required: true, min: 1, max: 3, message: '请选择 1–3 个行业', trigger: 'change' }]
};

const goLogin = () => {
  void redirectToUamLogin();
};
const next = async () => {
  const ok = await formRef.value?.validateField(STEP_FIELDS[step.value] as string[]).then(() => true).catch(() => false);
  if (ok) step.value += 1;
};
const mine = ref<PortalJoinVo[]>([]);
const loadMine = async () => {
  try {
    mine.value = (await listMyPortalJoin(slug.value)).data || [];
  } catch {
    mine.value = [];
  }
};
/** 最新一条申请（按 applyTime 倒序） */
const latest = computed<PortalJoinVo | undefined>(() => [...mine.value].sort((a, b) => String(b.applyTime || '').localeCompare(String(a.applyTime || '')))[0]);
const progressActive = computed(() => {
  const s = latest.value?.auditStatus;
  if (s === 'APPROVED') return 3;
  if (s === 'REJECTED') return 2;
  return 1;
});
const progressStatus = computed<'process' | 'error' | 'success'>(() => (latest.value?.auditStatus === 'REJECTED' ? 'error' : latest.value?.auditStatus === 'APPROVED' ? 'success' : 'process'));
const switchMine = async () => {
  tab.value = 'mine';
  await loadMine();
  await nextTick();
  mineRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
const submit = async () => {
  await formRef.value?.validate();
  submitting.value = true;
  try {
    const res = await submitPortalJoin({ ...form, slug: slug.value });
    ElMessage.success(res.msg || '入驻申请已提交');
    step.value = 0;
    agree.value = false;
    license.value = '';
    cert.value = '';
    formRef.value?.resetFields();
    form.industryCodes = industry.value ? [industry.value.code] : [];
    uploadTip.value = '';
    router.replace({ path: route.path, query: { ...route.query, tab: 'mine' } });
    await switchMine();
  } finally {
    submitting.value = false;
  }
};
watch(slug, () => { form.slug = slug.value; if (loggedIn.value) loadMine(); }, { immediate: true });
</script>

<style lang="scss" scoped>
.sp-join {
  &__banner { background: var(--sp-hero-gradient); color: #fff; }
  &__banner-inner { max-width: 1200px; margin: 0 auto; padding: 40px 24px; h1 { margin: 0 0 8px; font-size: 30px; } p { margin: 0; opacity: 0.9; font-size: 14px; } }
  &__body { max-width: 1000px; margin: 24px auto 48px; padding: 0 24px; }
}
.gate { padding: 56px 24px; background: #fff; border-radius: 12px; border: 1px solid var(--sp-border-light); text-align: center;
  &__icon { width: 80px; height: 80px; margin: 0 auto 16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--sp-brand-light); color: var(--sp-brand); }
  &__title { font-size: 22px; font-weight: 600; color: var(--sp-text); margin-bottom: 8px; }
  &__desc { font-size: 14px; color: var(--sp-text-secondary); max-width: 520px; margin: 0 auto 24px; line-height: 1.8; }
  &__btn.el-button { background: var(--sp-brand); border-color: var(--sp-brand); padding: 0 36px; }
  &__steps { display: flex; justify-content: center; gap: 28px; margin-top: 32px; font-size: 13px; color: var(--sp-text-regular); b { display: inline-flex; width: 22px; height: 22px; margin-right: 6px; border-radius: 50%; align-items: center; justify-content: center; background: var(--sp-brand); color: #fff; font-size: 12px; } } }
.tabs { display: flex; gap: 8px; margin-bottom: 16px;
  span { padding: 8px 18px; border-radius: 20px; background: #fff; border: 1px solid var(--sp-border-light); font-size: 14px; color: var(--sp-text-regular); cursor: pointer; transition: all 0.15s;
    &:hover { color: var(--sp-brand); border-color: var(--sp-brand-lighter); }
    &.is-active { background: var(--sp-brand); border-color: var(--sp-brand); color: #fff; }
    i { font-style: normal; margin-left: 6px; padding: 0 6px; border-radius: 12px; font-size: 11px; background: var(--sp-brand-light); color: var(--sp-brand-dark); }
    &.is-active i { background: rgba(255, 255, 255, 0.25); color: #fff; } } }
.upload-tip { margin: 0 0 0 120px; width: auto; }
.wizard { padding: 28px 32px; background: #fff; border-radius: 12px; border: 1px solid var(--sp-border-light);
  &__steps { margin-bottom: 32px; }
  &__form { min-height: 320px; }
  &__ops { display: flex; justify-content: center; gap: 12px; margin-top: 16px; padding-top: 20px; border-top: 1px solid var(--sp-border-light); }
  &__next.el-button { background: var(--sp-brand); border-color: var(--sp-brand); padding: 0 32px; &.is-disabled { opacity: 0.5; } } }
.form-hint { width: 100%; font-size: 12px; color: var(--sp-text-secondary); margin-top: 4px; }
.roles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; width: 100%; }
.role { padding: 16px; border: 2px solid var(--sp-border-light); border-radius: 12px; cursor: pointer; transition: all 0.15s; &:hover { border-color: var(--sp-brand-lighter); } &.is-active { border-color: var(--sp-brand); background: var(--sp-brand-light); }
  &__name { font-size: 16px; font-weight: 600; color: var(--sp-text); margin-bottom: 4px; } &__desc { font-size: 12px; color: var(--sp-text-secondary); line-height: 1.6; } }
.mine { padding: 20px 24px; background: #fff; border-radius: 12px; border: 1px solid var(--sp-border-light); &__title { font-size: 16px; font-weight: 600; color: var(--sp-text); margin-bottom: 12px; }
  &__empty { padding: 32px 0; text-align: center; font-size: 13px; color: var(--sp-text-secondary); a { color: var(--sp-brand); cursor: pointer; } } }
.progress { margin-bottom: 20px; padding: 16px 20px; border-radius: 12px; background: var(--sp-brand-light); border: 1px solid var(--sp-brand-lighter);
  &__head { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; font-size: 14px; }
  &__no { font-family: Menlo, Consolas, monospace; color: var(--sp-brand-dark); }
  &__name { font-weight: 600; color: var(--sp-text); }
  &__steps { padding: 4px 0 8px; :deep(.el-step__title.is-process), :deep(.el-step__title.is-success), :deep(.el-step__head.is-process), :deep(.el-step__head.is-success) { color: var(--sp-brand); border-color: var(--sp-brand); } :deep(.el-step__line) { background: var(--sp-brand-lighter); } }
  &__logs { margin-top: 12px; padding-left: 4px; font-size: 13px; color: var(--sp-text-regular); :deep(.el-timeline-item__node) { background: var(--sp-brand); } } }
@media (max-width: 768px) {
  .sp-join { &__banner-inner { padding: 24px 16px; h1 { font-size: 22px; } } &__body { padding: 0 12px; margin: 16px auto 32px; } }
  .gate { padding: 36px 16px; &__steps { flex-wrap: wrap; gap: 12px 16px; } }
  .wizard { padding: 16px 12px; &__steps { margin-bottom: 20px; :deep(.el-step__title) { font-size: 12px; } } &__form { :deep(.el-form-item__label) { width: 96px !important; } :deep(.el-form-item__content) { margin-left: 96px !important; } } }
  .upload-tip { margin-left: 0; }
  .roles { grid-template-columns: 1fr; }
  .mine { padding: 16px 12px; }
  .progress { padding: 12px; &__head { flex-wrap: wrap; gap: 6px 10px; } }
}
/* R6 换肤：步骤条激活色 / 上传区 / 我的申请表格 → --sp-brand*（版式不动） */
.wizard__section { margin: 4px 0 14px; padding-left: 10px; font-size: 15px; font-weight: 600; color: var(--sp-text); border-left: 3px solid var(--sp-brand); line-height: 20px; &:not(:first-child) { margin-top: 20px; } }
.wizard__steps, .progress__steps {
  :deep(.el-step__title) { font-size: 13px; }
  :deep(.el-step__description) { font-size: 12px; }
  :deep(.el-step__head.is-process), :deep(.el-step__head.is-success), :deep(.el-step__head.is-finish) { color: var(--sp-brand); border-color: var(--sp-brand); }
  :deep(.el-step__title.is-process), :deep(.el-step__title.is-success), :deep(.el-step__title.is-finish) { color: var(--sp-brand); }
  :deep(.el-step__head.is-process .el-step__icon) { background: var(--sp-brand); color: var(--sp-card-bg); border-color: var(--sp-brand); }
  :deep(.el-step__line) { background: var(--sp-border-light); }
  :deep(.el-step__title.is-wait), :deep(.el-step__head.is-wait) { color: var(--sp-text-secondary); border-color: var(--sp-border); }
}
// R9 UA-52：表单 label 13px / 步骤条标题 13px；分区标题 wizard__section
.wizard__form {
  :deep(.el-form-item__label) { font-size: 13px; color: var(--sp-text-regular); }
  &.el-form .el-input, &.el-form .el-select, &.el-form .el-date-editor { font-size: 13px; }
  :deep(.upload-file .el-button) { background: var(--sp-brand-light); border-color: var(--sp-brand-lighter); color: var(--sp-brand); }
  :deep(.upload-file .el-button:hover) { background: var(--sp-brand); border-color: var(--sp-brand); color: var(--sp-card-bg); }
  :deep(.upload-file-list .el-upload-list__item), :deep(.upload-file-list li) { border-color: var(--sp-border-light); border-radius: 8px; }
  :deep(.el-checkbox__input.is-checked .el-checkbox__inner), :deep(.el-radio__input.is-checked .el-radio__inner) { background: var(--sp-brand); border-color: var(--sp-brand); }
  :deep(.el-checkbox__input.is-checked + .el-checkbox__label) { color: var(--sp-brand); }
  :deep(.el-input__wrapper.is-focus), :deep(.el-textarea__inner:focus), :deep(.el-select__wrapper.is-focused) { box-shadow: 0 0 0 1px var(--sp-brand) inset; }
}
.mine {
  :deep(.el-table th.el-table__cell) { background: var(--sp-page-bg); color: var(--sp-text-regular); font-weight: 600; }
  :deep(.el-table) { --el-table-border-color: var(--sp-border-light); --el-table-row-hover-bg-color: var(--sp-brand-light); border-radius: 8px; overflow: hidden; }
  :deep(.el-table--striped .el-table__body tr.el-table__row--striped td.el-table__cell) { background: var(--sp-page-bg); }
}
.wizard, .gate, .mine { border-radius: 12px; border-color: var(--sp-border-light); }
</style>
