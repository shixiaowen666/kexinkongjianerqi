<!--
  标题：      spaceAdmin/space/apply/index.vue
  功能：      P03 空间创建申请（行业空间端 · 行业空间管理）
  说明：      列表（状态 pill / 本人申请过滤）+ 发起/编辑申请弹窗（表单 + 行业模板带出主题色 + 附件 FileUpload，草稿/提交）
              + 详情/审核弹窗（四步进度条 + 描述 + 附件 + 流转日志 + 审核通过/驳回/撤回）。
              URL ?action=create 直接打开新建弹窗（P02「发起申请」跳转）。作为黄金样板：Worker 的审批类页面请复制本页结构。
  说明（UI）：【阶段 2 UI · R6 授权 W1 仅改 UI】按墨刀 _materials/ui/modao/space/005_P03-空间创建申请.png + 006（审核弹窗）+ 004（发起申请）：
              ts-page-head → 单张 ts-card（ts-filter 4 列 → 工具行 → ts-table 无 border → 分页）→ ts-tip-bar；
              审核弹窗 ts-dialog--lg（ts-steps 4 步 → ts-desc → 流转记录 → *审核意见 → 底部「驳回 ｜ 审核通过」）；发起申请 ts-dialog--md + label-top + 浅蓝说明条。
              保留 e2e_golden_sample 选择器：.el-dialog .el-steps / textarea / 「审核通过」/ 「提交申请」/ el-form-item 标签（行业类别 / 子空间名称 / 空间标识 / 运营主体 / 负责人手机 / 空间负责人 / 定位与说明）；
              e2e_w1 第 11 步 ?applyId 自动打开 .el-dialog:visible。不改 api/trustspace/space/** 与任何逻辑。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-11
  修改记录：
    - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
    - 2026-12-14：R9 UA-07：页头补统一空间徽标 SpaceBadge
    - 2026-12-13：阶段 2 UI 改版 R6（W1，仅版式）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">空间创建申请</div>
        <div class="ts-page-head__desc page-head__desc">审核通过后自动完成：①子空间档案创建 ②门户站点开通（动态渲染）③运营中心开通并授予空间管理员角色。</div>
      </div>
      <div class="ts-page-head__extra">
        <space-badge />
        <el-button v-hasPermi="['ts:spaceApply:add']" type="primary" @click="openForm()">+ 发起申请</el-button>
      </div>
    </div>

    <div class="ts-card table-card">
      <div class="ts-filter query-card" style="--ts-filter-cols: 4">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">关键字</label>
            <el-input v-model="query.keyword" placeholder="空间名称 / 编码 / 申请编号" clearable @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">申请状态</label>
            <el-select v-model="query.applyStatusList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_space_apply_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">申请时间</label>
            <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">范围</label>
            <el-checkbox v-model="query.mineOnly" border @change="search">仅看我的申请</el-checkbox>
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
          </div>
          <div class="ts-table-toolbar__right">共 {{ total }} 条</div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table">
        <el-table-column prop="applyNo" label="申请编号" width="170" fixed="left" />
        <el-table-column prop="spaceName" label="子空间名称" min-width="200">
          <template #default="{ row }"><b class="link ts-cell-title" @click="openDetail(row)">{{ row.spaceName }}</b><span class="ts-cell-sub">{{ row.spaceCode }}</span></template>
        </el-table-column>
        <el-table-column prop="industryName" label="行业" width="100"><template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ row.industryName }}</span></template></el-table-column>
        <el-table-column prop="operatorSubject" label="运营主体" min-width="160" show-overflow-tooltip />
        <el-table-column prop="ownerName" label="运营管理员" width="110" />
        <el-table-column prop="createByName" label="申请人" width="100" />
        <el-table-column prop="submitTime" label="申请时间" width="150">
          <template #default="{ row }">{{ parseTime(row.submitTime || row.createTime, '{y}-{m}-{d} {h}:{i}') }}</template>
        </el-table-column>
        <el-table-column prop="applyStatus" label="状态" width="100">
          <template #default="{ row }"><span :class="pillClass(row.applyStatus)">{{ dictLabel(ts_space_apply_status, row.applyStatus) }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button v-if="row.applyStatus === SpaceApplyStatus.PENDING" v-hasPermi="['ts:spaceApply:approve']" type="primary" link @click="openDetail(row)">审核</el-button>
              <el-button v-else type="primary" link @click="openDetail(row)">详情</el-button>
              <el-button v-if="row.canEdit" type="primary" link @click="openForm(row)">编辑</el-button>
              <el-button v-if="row.canWithdraw" type="danger" link @click="handleWithdraw(row)">撤回</el-button>
              <el-button v-else-if="row.canEdit" type="danger" link @click="handleRemove(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      <b>设计说明：</b>新建申请审批流 <b>SpaceApplyWorkflow</b>（一期 Warm-Flow 审批引擎复用）；审核通过后系统自动创建子空间档案、开通门户与运营中心并授予负责人「管理员」角色。全程留痕，支持驳回意见。
    </div>

    <!-- 发起 / 编辑申请（墨刀 004）：ts-dialog--md + label-top -->
    <el-dialog v-model="form.visible" class="ts-dialog ts-dialog--md space-apply-form-dialog" align-center destroy-on-close append-to-body>
      <template #header><span class="el-dialog__title">{{ form.data.applyId ? '编辑申请' : '发起子空间创建申请' }}</span></template>
      <div class="ts-tip-bar mb-3">申请审核通过后，系统将<b>自动创建</b>该子空间的门户站点与配套运营中心，并生成子空间运营管理员角色。</div>
      <el-form ref="formRef" :model="form.data" :rules="rules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="行业类别" prop="industryCode">
            <el-select v-model="form.data.industryCode" placeholder="选择后带出模板与主题色" @change="onIndustryChange">
              <el-option v-for="t in templates" :key="t.templateCode" :label="t.industryName" :value="t.industryCode">
                <span class="flex items-center gap-2"><span class="dotc" :style="{ background: t.themeColor }" />{{ t.industryName }}</span>
              </el-option>
            </el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="主题色" prop="themeColor"><el-color-picker v-model="form.data.themeColor" /><span class="ml-2 text-gray-400">{{ form.data.themeColor }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="子空间名称" prop="spaceName"><el-input v-model="form.data.spaceName" maxlength="30" show-word-limit placeholder="如：能源化工可信数据空间" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="空间标识" prop="spaceCode"><el-input v-model="form.data.spaceCode" maxlength="20" placeholder="4–20 位大写字母/数字，如 CHEM" @input="(v: string) => (form.data.spaceCode = v.toUpperCase())" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="门户标题" prop="portalTitle"><el-input v-model="form.data.portalTitle" maxlength="20" placeholder="默认同空间名称" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="运营主体" prop="operatorSubject"><el-input v-model="form.data.operatorSubject" maxlength="100" placeholder="负责子空间日常运营的主体" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="空间负责人" prop="ownerUserId">
            <el-select v-model="form.data.ownerUserId" filterable remote :remote-method="searchUsers" :loading="userLoading" placeholder="输入姓名搜索" @change="onOwnerChange">
              <el-option v-for="u in userOptions" :key="u.userId" :label="`${u.nickName}（${u.userName}）`" :value="u.userId" />
            </el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="负责人手机" prop="ownerPhone"><el-input v-model="form.data.ownerPhone" maxlength="11" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="计划开通日期" prop="plannedOpenDate"><el-date-picker v-model="form.data.plannedOpenDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="空间标语" prop="intro"><el-input v-model="form.data.intro" maxlength="60" show-word-limit placeholder="展示在门户首页的一句话标语" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="空间定位与说明" prop="positioning"><el-input v-model="form.data.positioning" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="说明子空间的服务对象、主要数据来源与运营规划…" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="附件" prop="attachmentOssIds"><file-upload v-model="form.attachments" :limit="5" :file-size="20" :file-type="['pdf', 'doc', 'docx', 'png', 'jpg']" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="form.visible = false">取消</el-button>
        <el-button v-hasPermi="['ts:spaceApply:edit']" :loading="form.saving" @click="save(true)">保存草稿</el-button>
        <el-button type="primary" :loading="form.saving" @click="save(false)">提交申请</el-button>
      </template>
    </el-dialog>

    <!-- 详情 / 审核（墨刀 006）：ts-dialog--lg + ts-steps + ts-desc + *审核意见 + 底部「驳回 ｜ 审核通过」 -->
    <el-dialog v-model="detail.visible" class="ts-dialog ts-dialog--lg space-apply-audit-dialog" align-center destroy-on-close append-to-body>
      <template #header><span class="el-dialog__title">空间创建申请{{ canAudit ? '审核' : '' }} · {{ detail.data?.applyNo || '' }}</span></template>
      <template v-if="detail.data">
        <el-steps :active="stepActive" :process-status="detail.data.applyStatus === SpaceApplyStatus.REJECTED ? 'error' : 'process'" finish-status="success" align-center class="ts-steps">
          <el-step title="提交申请" :description="parseTime(detail.data.submitTime, '{y}-{m}-{d} {h}:{i}') || ''" />
          <el-step title="平台审核" :description="detail.data.auditUserName ? `${detail.data.auditUserName} ${parseTime(detail.data.auditTime, '{y}-{m}-{d} {h}:{i}')}` : ''" />
          <el-step title="开通门户" />
          <el-step title="开通运营中心" />
        </el-steps>
        <div class="ts-desc">
          <div class="ts-desc__item"><div class="ts-desc__label">子空间名称</div><div class="ts-desc__value"><b>{{ detail.data.spaceName }}</b></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">空间标识</div><div class="ts-desc__value">{{ detail.data.spaceCode }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">行业类别</div><div class="ts-desc__value">{{ detail.data.industryName }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">状态</div><div class="ts-desc__value"><span :class="pillClass(detail.data.applyStatus)">{{ dictLabel(ts_space_apply_status, detail.data.applyStatus) }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">运营主体名称</div><div class="ts-desc__value">{{ detail.data.operatorSubject || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">运营管理员</div><div class="ts-desc__value">{{ detail.data.ownerName }} <span class="text-gray-400">{{ detail.data.ownerPhone }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">计划开通时间</div><div class="ts-desc__value">{{ detail.data.plannedOpenDate || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">主题色</div><div class="ts-desc__value"><span class="dotc mr-2" :style="{ background: detail.data.themeColor }" />{{ detail.data.themeColor }}</div></div>
          <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">空间标语</div><div class="ts-desc__value">{{ detail.data.intro || '—' }}</div></div>
          <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">空间定位与说明</div><div class="ts-desc__value">{{ detail.data.positioning || '—' }}</div></div>
          <div class="ts-desc__item ts-desc__item--full">
            <div class="ts-desc__label">附件</div>
            <div class="ts-desc__value">
              <template v-if="detail.data.attachments?.length">
                <el-link v-for="a in detail.data.attachments" :key="a.attachmentId" type="primary" :underline="false" :href="a.url" target="_blank" class="mr-3">{{ a.fileName }}</el-link>
              </template>
              <span v-else class="text-gray-400">—</span>
            </div>
          </div>
          <div v-if="detail.data.auditRemark" class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">审核意见</div><div class="ts-desc__value">{{ detail.data.auditRemark }}</div></div>
        </div>
        <div class="ts-section-title">流转记录</div>
        <el-timeline v-if="detail.data.logs?.length" class="ts-timeline">
          <el-timeline-item v-for="l in detail.data.logs" :key="l.logId" :timestamp="parseTime(l.operateTime) || ''" placement="top">
            <b>{{ l.nodeName }}</b> · {{ l.operatorName }} <span class="text-gray-400">{{ l.fromStatus ? dictLabel(ts_space_apply_status, l.fromStatus) : '' }}{{ l.fromStatus ? ' → ' : '' }}{{ l.toStatus ? dictLabel(ts_space_apply_status, l.toStatus) : '' }}</span>
            <div v-if="l.opinion" class="text-gray-500">{{ l.opinion }}</div>
          </el-timeline-item>
        </el-timeline>
        <div v-else class="ts-empty" style="padding: 12px 0">暂无流转记录</div>
        <template v-if="canAudit">
          <div class="ts-section-title is-required">审核意见</div>
          <el-input v-model="audit.opinion" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="请输入审核意见…（驳回时必填）" />
        </template>
      </template>
      <template #footer>
        <el-button @click="detail.visible = false">关闭</el-button>
        <template v-if="canAudit">
          <el-button type="danger" :loading="audit.saving" @click="doAudit(false)" plain>驳回</el-button>
          <el-button type="primary" :loading="audit.saving" @click="doAudit(true)">审核通过</el-button>
        </template>
        <el-button v-else-if="detail.data?.canWithdraw" type="danger" @click="handleWithdraw(detail.data!)">撤回</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="SpaceApply">
import { checkPermi as sx2aCheckPermi } from '@sx2a/utils/permission';
const sx2aHasPermi = (p: string) => sx2aCheckPermi([p]);
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import SpaceBadge from '@sx2a/components/trustspace/SpaceBadge.vue';
import {
  listSpaceApply,
  getSpaceApply,
  saveSpaceApplyDraft,
  submitSpaceApply,
  approveSpaceApply,
  rejectSpaceApply,
  withdrawSpaceApply,
  removeSpaceApply,
  listSpaceTemplates
} from '@sx2a/api/trustspace/space';
import type { TsSpaceApplyBo, TsSpaceApplyQuery, TsSpaceApplyVo, TsSpaceTemplateVo } from '@sx2a/api/trustspace/space/types';
import { SpaceApplyStatus, pillClass } from '@sx2a/enums/trustspace';
import { usePageList, useConfirmAction } from '@sx2a/hooks/trustspace';
import { parseTime } from '@sx2a/utils/ruoyi';
import { searchUserOptions } from '@sx2a/api/trustspace/common';
import type { TsUserOptionVo } from '@sx2a/api/trustspace/types';
import { useUserStore } from '@/store/modules/user';
import type { FormInstance, FormRules } from 'element-plus';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const userStore = useUserStore();
const { ts_space_apply_status } = toRefs<any>(sx2aUseDict('ts_space_apply_status'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';

const dateRange = ref<string[]>([]);
const { loading, rows, total, pageNum, pageSize, query, load, search, reset } = usePageList<TsSpaceApplyQuery, TsSpaceApplyVo>({
  fetcher: (q) => listSpaceApply({ ...q, applyTimeFrom: dateRange.value?.[0], applyTimeTo: dateRange.value?.[1] ? dateRange.value[1] + ' 23:59:59' : undefined }),
  initialQuery: () => ({ keyword: '', applyStatusList: [], mineOnly: false })
});
const handleReset = () => {
  dateRange.value = [];
  reset();
};

// ---------------------------------------------------------------- 模板 / 用户
const templates = ref<TsSpaceTemplateVo[]>([]);
onMounted(async () => {
  templates.value = (await listSpaceTemplates()).data || [];
  if (route.query.action === 'create') openForm();
  // W1 R4：待办 / 消息直达 ?applyId=xxx → 自动打开详情审核弹窗（docs/00 四节遗留项；仅此一处改动）
  if (route.query.applyId) openDetail({ applyId: String(route.query.applyId) } as TsSpaceApplyVo);
});
const userOptions = ref<TsUserOptionVo[]>([]);
const userLoading = ref(false);
const searchUsers = async (kw: string) => {
  userLoading.value = true;
  try {
    const res = await searchUserOptions({ keyword: kw, withPhone: true, limit: 20 });
    userOptions.value = res.data || [];
  } finally {
    userLoading.value = false;
  }
};

// ---------------------------------------------------------------- 表单
const formRef = ref<FormInstance>();
const emptyForm = (): TsSpaceApplyBo => ({ spaceName: '', spaceCode: '', industryCode: '', templateCode: '', themeColor: '#177FFF', portalTitle: '', attachmentOssIds: [] });
const form = reactive<{ visible: boolean; saving: boolean; data: TsSpaceApplyBo; attachments: string }>({ visible: false, saving: false, data: emptyForm(), attachments: '' });
const rules: FormRules = {
  industryCode: [{ required: true, message: '请选择行业类别', trigger: 'change' }],
  spaceName: [{ required: true, message: '请输入空间名称', trigger: 'blur' }, { min: 2, max: 30, message: '2–30 字', trigger: 'blur' }],
  spaceCode: [{ required: true, message: '请输入空间标识', trigger: 'blur' }, { pattern: /^[A-Z0-9]{4,20}$/, message: '4–20 位大写字母与数字', trigger: 'blur' }],
  ownerUserId: [{ required: true, message: '请选择空间负责人', trigger: 'change' }],
  ownerPhone: [{ required: true, message: '请输入手机号', trigger: 'blur' }, { pattern: /^1\d{10}$/, message: '手机号须为 11 位', trigger: 'blur' }]
};
const onIndustryChange = (code: string) => {
  const t = templates.value.find((x) => x.industryCode === code);
  if (!t) return;
  form.data.templateCode = t.templateCode;
  form.data.themeColor = t.themeColor;
  if (!form.data.spaceName) form.data.spaceName = t.defaultTitle;
  if (!form.data.portalTitle) form.data.portalTitle = t.defaultTitle.slice(0, 20);
};
const onOwnerChange = (uid: number | string) => {
  const u = userOptions.value.find((x) => x.userId === uid);
  if (u) {
    form.data.ownerName = u.nickName;
    form.data.ownerPhone = u.phonenumber || form.data.ownerPhone;
  }
};
const openForm = async (row?: TsSpaceApplyVo) => {
  form.data = emptyForm();
  form.attachments = '';
  if (row) {
    const d = (await getSpaceApply(row.applyId)).data;
    form.data = { ...d, attachmentOssIds: (d.attachments || []).map((a) => a.ossId) } as TsSpaceApplyBo;
    form.attachments = (d.attachments || []).map((a) => a.ossId).join(',');
    if (d.ownerUserId) userOptions.value = [{ userId: d.ownerUserId, nickName: d.ownerName || '', userName: '' }];
  } else {
    userOptions.value = [{ userId: userStore.userId, nickName: userStore.nickname, userName: '' }];
  }
  form.visible = true;
};
const save = async (draft: boolean) => {
  if (!draft) await formRef.value?.validate();
  form.saving = true;
  try {
    form.data.attachmentOssIds = form.attachments ? form.attachments.split(',').filter(Boolean) : [];
    if (!form.data.portalTitle) form.data.portalTitle = form.data.spaceName.slice(0, 20);
    await (draft ? saveSpaceApplyDraft(form.data) : submitSpaceApply(form.data));
    ElMessage.success(draft ? '草稿已保存' : '申请已提交，等待平台审核');
    form.visible = false;
    load();
  } finally {
    form.saving = false;
  }
};

// ---------------------------------------------------------------- 详情 / 审核
const detail = reactive<{ visible: boolean; data?: TsSpaceApplyVo }>({ visible: false });
const audit = reactive({ opinion: '', saving: false });
const stepActive = computed(() => {
  const d = detail.data;
  if (!d) return 0;
  if (d.applyStatus === SpaceApplyStatus.APPROVED) return 4;
  if (d.applyStatus === SpaceApplyStatus.PENDING) return 1;
  if (d.applyStatus === SpaceApplyStatus.REJECTED) return 1;
  return 0;
});
const canAudit = computed(
  () => detail.data?.applyStatus === SpaceApplyStatus.PENDING && sx2aHasPermi('ts:spaceApply:approve') && String(detail.data?.createBy) !== String(userStore.userId)
);
const openDetail = async (row: TsSpaceApplyVo) => {
  detail.data = (await getSpaceApply(row.applyId)).data;
  audit.opinion = '';
  detail.visible = true;
};
const doAudit = async (pass: boolean) => {
  if (!pass && !audit.opinion.trim()) return ElMessage.warning('驳回时请填写审核意见');
  if (pass) {
    try {
      await ElMessageBox.confirm('审核通过后将立即创建子空间、开通门户与运营中心，并授予负责人管理员角色，是否继续？', '确认通过', { type: 'warning' });
    } catch {
      return;
    }
  }
  audit.saving = true;
  try {
    const bo = { applyId: detail.data!.applyId, opinion: audit.opinion || undefined };
    await (pass ? approveSpaceApply(bo) : rejectSpaceApply(bo));
    ElMessage.success(pass ? '已通过，子空间已生效' : '已驳回');
    detail.visible = false;
    load();
  } finally {
    audit.saving = false;
  }
};

const { run } = useConfirmAction();
const handleWithdraw = (row: TsSpaceApplyVo) =>
  run({ message: `确定撤回申请「${row.spaceName}」？撤回后可编辑并重新提交。`, successText: '已撤回' }, () => withdrawSpaceApply(row.applyId), () => {
    detail.visible = false;
    load();
  });
const handleRemove = (row: TsSpaceApplyVo) => run({ message: `确定删除申请「${row.spaceName}」？`, successText: '已删除' }, () => removeSpaceApply(row.applyId), load);
</script>

<style lang="scss" scoped>
.ts-timeline {
  padding-left: 4px;
  :deep(.el-timeline-item) { padding-bottom: 12px; }
  :deep(.el-timeline-item__timestamp) { font-size: 12px; }
}
</style>
