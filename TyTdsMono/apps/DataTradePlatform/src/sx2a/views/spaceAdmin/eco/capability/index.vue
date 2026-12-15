<!--
  标题：      spaceAdmin/eco/capability/index.vue
  功能：      P17 生态能力目录（行业空间端 · 生态管理）
  说明：      列表（来源 / 类型 / 场景标签 / 状态筛选，联系电话脱敏）+ 登记 / 编辑弹窗（内部能力选提供人 searchUserOptions；
              伙伴能力选伙伴）+ 能力档案弹窗（提供人列表）+ 启用 / 停用。NL 编号由后端 BizNoService 生成。
  当前版本：   3.0
  创建信息：   AI研发(W3) 2026-12-12
  修改记录：
    - 2026-12-14：R9 UA-07：页头补统一空间徽标 SpaceBadge
    - 2026-12-13：阶段 2 UI 改版（R6）：列表骨架 + 类型快捷标签行按 038 改版；能力档案 ts-dialog--lg（036）、登记能力 ts-dialog--md（037）（W3）
    - 2026-12-14：R8-C3 UA-18：类型快捷标签并入工具栏左侧（ts-tag-cloud），删除独立标签行
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">生态能力目录</div>
        <div class="ts-page-head__desc page-head__desc">对内部团队与生态伙伴的核心能力、服务内容、适用场景进行标签化管理，形成可检索、可筛选的生态能力目录，供需求匹配与方案引用。</div>
      </div>
      <div class="ts-page-head__extra">
        <space-badge />
        <el-button v-hasPermi="['ts:ecoCapability:add']" type="primary" @click="openForm()">+ 登记能力</el-button>
      </div>
    </div>

    <div class="ts-card table-card">
      <div class="ts-filter query-card" style="--ts-filter-cols: 3">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">搜索能力关键词</label>
            <el-input v-model="query.keyword" placeholder="如：数据治理 / 合规 / 建模（名称 / 编号 / 服务内容 / 提供人）" clearable @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">能力类型</label>
            <el-select v-model="query.capabilityTypes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_capability_type" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">适用场景</label>
            <el-input v-model="query.sceneTag" placeholder="如：风控 / 征信" clearable @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">能力来源</label>
            <el-select v-model="query.capSource" clearable placeholder="全部">
              <el-option label="内部能力" value="INTERNAL" />
              <el-option label="生态伙伴能力" value="PARTNER" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">状态</label>
            <el-select v-model="query.status" clearable placeholder="全部">
              <el-option label="启用" value="0" /><el-option label="停用" value="1" />
            </el-select>
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="reset">重置</el-button>
            <el-divider direction="vertical" />
            <!-- R8-C3 UA-18：类型快捷标签（墨刀 038）并入工具栏左侧，复用 ts-tag-cloud；与「能力类型」筛选联动 -->
            <div class="ts-tag-cloud cap-quick">
              <span class="ts-tag ts-tag--grey cap-quick__item" :class="{ 'is-active': !query.capabilityTypes?.length }" @click="quickType('')">全部</span>
              <span v-for="d in ts_capability_type" :key="d.value" class="ts-tag ts-tag--grey cap-quick__item" :class="{ 'is-active': isQuick(d.value) }" @click="quickType(d.value)">{{ d.label }}</span>
            </div>
          </div>
          <div class="ts-table-toolbar__right">共 {{ total }} 条</div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" @sort-change="onSortChange">
        <el-table-column prop="capabilityName" label="能力名称" min-width="200" sortable="custom">
          <template #default="{ row }">
            <span class="ts-cell-title link" @click="openDetail(row)">{{ row.capabilityName }}</span>
            <span class="ts-cell-sub">{{ row.capabilityNo }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="providerNames" label="提供方" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="ts-cell-title">{{ row.providerNames || '—' }}</span>
            <span class="ts-cell-sub">{{ row.providerDept || (row.capSource === 'INTERNAL' ? '内部团队' : '生态伙伴') }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="capabilityType" label="能力类型" width="120" sortable="custom">
          <template #default="{ row }"><span class="ts-tag">{{ dictLabel(ts_capability_type, row.capabilityType) }}</span></template>
        </el-table-column>
        <el-table-column prop="capSource" label="来源" width="110" sortable="custom">
          <template #default="{ row }"><span class="ts-tag" :class="row.capSource === 'INTERNAL' ? 'ts-tag--grey' : 'ts-tag--success'">{{ row.capSource === 'INTERNAL' ? '内部' : '生态伙伴' }}</span></template>
        </el-table-column>
        <el-table-column prop="sceneTags" label="适用场景" min-width="160">
          <template #default="{ row }">
            <span v-for="t in splitTags(row.sceneTags)" :key="t" class="ts-tag ts-tag--grey mr-1">{{ t }}</span>
            <span v-if="!row.sceneTags">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="serviceContent" label="核心服务" min-width="200" show-overflow-tooltip />
        <el-table-column prop="contactPhone" label="联系电话" width="120"><template #default="{ row }">{{ row.contactPhone || '—' }}</template></el-table-column>
        <el-table-column prop="updateTime" label="更新时间" width="130" sortable="custom"><template #default="{ row }">{{ parseTime(row.updateTime, '{y}-{m}-{d}') }}</template></el-table-column>
        <el-table-column prop="status" label="状态" width="90" sortable="custom">
          <template #default="{ row }"><span :class="pillClass(row.status === '0' ? 'ACTIVE' : 'DISABLED')">{{ row.status === '0' ? '已启用' : '已停用' }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button type="primary" link @click="openDetail(row)">能力档案</el-button>
              <el-button v-hasPermi="['ts:ecoCapability:edit']" type="primary" link @click="openForm(row)">编辑</el-button>
              <el-button v-if="row.status === '0'" v-hasPermi="['ts:ecoCapability:toggle']" type="danger" link @click="handleToggle(row, false)">停用</el-button>
              <el-button v-else v-hasPermi="['ts:ecoCapability:toggle']" type="primary" link @click="handleToggle(row, true)">启用</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      设计说明：能力目录 = ts_capability（内部 / 生态同表，capSource 字段区分）+ 标签字典（能力类型 ts_capability_type / 适用场景）；停用后不再参与需求匹配与方案引用；联系电话默认脱敏。
    </div>

    <!-- 登记 / 编辑（墨刀 037） -->
    <el-dialog v-model="form.visible" :title="form.data.capabilityId ? '编辑能力' : '登记能力'" class="ts-dialog ts-dialog--md cap-form-dialog" align-center destroy-on-close append-to-body :close-on-click-modal="false">
      <el-form ref="formRef" :model="form.data" :rules="rules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="能力归属" prop="capSource">
              <el-select v-model="form.data.capSource" :disabled="!!form.data.capabilityId" style="width: 100%">
                <el-option label="空间内部能力" value="INTERNAL" />
                <el-option label="生态伙伴能力" value="PARTNER" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12"><el-form-item label="能力名称" prop="capabilityName"><el-input v-model="form.data.capabilityName" maxlength="40" show-word-limit placeholder="如：数据清洗与质量治理" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="能力类型" prop="capabilityType">
              <el-select v-model="form.data.capabilityType" placeholder="请选择" style="width: 100%"><el-option v-for="d in ts_capability_type" :key="d.value" :label="d.label" :value="d.value" /></el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item v-if="form.data.capSource === 'PARTNER'" label="提供方（生态伙伴）" prop="partnerId">
              <el-select v-model="form.data.partnerId" filterable remote :remote-method="searchPartners" :loading="partnerLoading" placeholder="输入伙伴名称搜索" style="width: 100%">
                <el-option v-for="p in partnerOptions" :key="p.partnerId" :label="`${p.partnerName}（${p.partnerNo}）`" :value="p.partnerId" />
              </el-select>
            </el-form-item>
            <el-form-item v-else label="提供人（内部）" prop="providerUserIds">
              <el-select v-model="form.data.providerUserIds" multiple filterable remote :remote-method="searchUsers" :loading="userLoading" placeholder="输入姓名搜索，可多选" style="width: 100%">
                <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName || u.userName)" :value="u.userId" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="适用场景" prop="sceneTags">
          <el-select v-model="form.tags" multiple filterable allow-create default-first-option :multiple-limit="5" placeholder="如：风控、征信（输入后回车，最多 5 个）" style="width: 100%">
            <el-option v-for="t in form.tags" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="核心服务 / 服务内容" prop="serviceContent"><el-input v-model="form.data.serviceContent" type="textarea" :rows="4" maxlength="1000" show-word-limit placeholder="服务范围、交付形式、典型案例…" /></el-form-item>
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="联系电话" prop="contactPhone"><el-input v-model="form.data.contactPhone" maxlength="11" placeholder="伙伴能力留空则取伙伴联系电话" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="备注" prop="remark"><el-input v-model="form.data.remark" maxlength="500" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <div class="ts-tip-bar ts-tip-bar--plain">内部能力与生态能力同存 ts_capability 一张表（capSource 字段区分），生态能力自动进入「生态能力目录」并沉淀至能力资源库。</div>
      <template #footer>
        <el-button @click="form.visible = false">取消</el-button>
        <el-button type="primary" :loading="form.saving" @click="save">{{ form.data.capabilityId ? '保存' : '发布' }}</el-button>
      </template>
    </el-dialog>

    <!-- 能力档案（墨刀 036） -->
    <el-dialog v-model="detail.visible" class="ts-dialog ts-dialog--lg cap-detail-dialog" align-center destroy-on-close append-to-body>
      <template #header>
        <span class="el-dialog__title">能力档案 · {{ detail.data?.capabilityName || '' }}</span>
      </template>
      <template v-if="detail.data">
        <div class="ts-desc">
          <div class="ts-desc__item"><span class="ts-desc__label">能力名称</span><span class="ts-desc__value">{{ detail.data.capabilityName }} <span class="ts-cell-sub">{{ detail.data.capabilityNo }}</span></span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">能力提供方</span><span class="ts-desc__value">{{ detail.data.providerNames || '—' }}<span v-if="detail.data.providerDept"> · {{ detail.data.providerDept }}</span></span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">能力类型</span><span class="ts-desc__value"><span class="ts-tag">{{ dictLabel(ts_capability_type, detail.data.capabilityType) }}</span></span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">能力来源</span><span class="ts-desc__value"><span class="ts-tag" :class="detail.data.capSource === 'INTERNAL' ? 'ts-tag--grey' : 'ts-tag--success'">{{ detail.data.capSource === 'INTERNAL' ? '内部能力' : '生态伙伴能力' }}</span></span></div>
          <div v-if="detail.data.partnerName" class="ts-desc__item"><span class="ts-desc__label">所属伙伴</span><span class="ts-desc__value">{{ detail.data.partnerName }}（{{ detail.data.partnerNo }}）</span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">所属空间</span><span class="ts-desc__value">{{ detail.data.spaceName || '—' }}</span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">联系电话</span><span class="ts-desc__value">{{ detail.data.contactPhone || '—' }}</span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">状态</span><span class="ts-desc__value"><span :class="pillClass(detail.data.status === '0' ? 'ACTIVE' : 'DISABLED')">{{ detail.data.status === '0' ? '已启用' : '已停用' }}</span></span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">登记人</span><span class="ts-desc__value">{{ detail.data.createByName || '—' }}</span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">更新时间</span><span class="ts-desc__value">{{ parseTime(detail.data.updateTime, '{y}-{m}-{d} {h}:{i}') || '—' }}</span></div>
          <div class="ts-desc__item ts-desc__item--full">
            <span class="ts-desc__label">适用场景</span>
            <span class="ts-desc__value">
              <span v-for="t in splitTags(detail.data.sceneTags)" :key="t" class="ts-tag ts-tag--grey mr-1">{{ t }}</span>
              <span v-if="!detail.data.sceneTags">—</span>
            </span>
          </div>
          <div class="ts-desc__item ts-desc__item--full"><span class="ts-desc__label">核心服务</span><span class="ts-desc__value pre-wrap">{{ detail.data.serviceContent || '—' }}</span></div>
          <div class="ts-desc__item ts-desc__item--full"><span class="ts-desc__label">备注</span><span class="ts-desc__value">{{ detail.data.remark || '—' }}</span></div>
        </div>

        <template v-if="detail.data.providers?.length">
          <div class="ts-section-title mt-4">提供人</div>
          <el-table :data="detail.data.providers" class="ts-table" size="small">
            <el-table-column prop="userName" label="姓名" width="160" />
            <el-table-column prop="deptName" label="部门"><template #default="{ row }">{{ row.deptName || '—' }}</template></el-table-column>
          </el-table>
        </template>

        <!-- 能力档案附件（墨刀 036 虚线框）：当前能力表无附件字段，仅占位说明 -->
        <!-- TODO(UI)：若后续引入附件，可提为积木 ts-file-card；本轮不改后端 -->
        <div class="cap-attach">能力档案附件：暂无（能力介绍 / 资质证明由伙伴档案「资质材料」页签承载）</div>
      </template>
      <template #footer>
        <el-button @click="detail.visible = false">关 闭</el-button>
        <el-button v-if="detail.data" v-hasPermi="['ts:ecoCapability:edit']" type="primary" @click="editFromDetail">编辑</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="EcoCapability">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { fmtUser } from '@sx2a/utils/trustspace/format';
import { listCapability, getCapability, addCapability, editCapability, toggleCapability } from '@sx2a/api/trustspace/capability';
import type { TsCapabilityBo, TsCapabilityQuery, TsCapabilityVo } from '@sx2a/api/trustspace/capability/types';
import { listPartner } from '@sx2a/api/trustspace/partner';
import type { TsPartnerVo } from '@sx2a/api/trustspace/partner/types';
import { pillClass } from '@sx2a/enums/trustspace';
import { usePageList, useConfirmAction } from '@sx2a/hooks/trustspace';
import { parseTime } from '@sx2a/utils/ruoyi';
import { searchUserOptions } from '@sx2a/api/trustspace/common';
import type { TsUserOptionVo } from '@sx2a/api/trustspace/types';
import type { FormInstance, FormRules } from 'element-plus';
import SpaceBadge from '@sx2a/components/trustspace/SpaceBadge.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_capability_type } = toRefs<any>(sx2aUseDict('ts_capability_type'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const splitTags = (s?: string) => (s || '').split(',').filter(Boolean);

const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange } = usePageList<TsCapabilityQuery, TsCapabilityVo>({
  fetcher: listCapability,
  initialQuery: () => ({ keyword: '', capSource: '', capabilityTypes: [], sceneTag: '', status: '' }),
  sortable: ['capabilityName', 'capabilityType', 'capSource', 'status', 'updateTime', 'createTime']
});
// 类型快捷标签：单选，与多选筛选同一 query 字段
const isQuick = (v: string) => (query.capabilityTypes || []).length === 1 && query.capabilityTypes?.[0] === v;
const quickType = (v: string) => {
  query.capabilityTypes = v ? [v] : [];
  search();
};

// ---------------------------------------------------------------- 选人 / 选伙伴
const userOptions = ref<TsUserOptionVo[]>([]);
const userLoading = ref(false);
const searchUsers = async (kw: string) => {
  userLoading.value = true;
  try {
    userOptions.value = (await searchUserOptions({ keyword: kw, limit: 30 })).data || [];
  } finally {
    userLoading.value = false;
  }
};
const partnerOptions = ref<TsPartnerVo[]>([]);
const partnerLoading = ref(false);
const searchPartners = async (kw: string) => {
  partnerLoading.value = true;
  try {
    partnerOptions.value = (await listPartner({ pageNum: 1, pageSize: 20, keyword: kw, coopStatusList: ['ACTIVE'] })).rows || [];
  } finally {
    partnerLoading.value = false;
  }
};

// ---------------------------------------------------------------- 表单
const formRef = ref<FormInstance>();
const emptyForm = (): TsCapabilityBo => ({ capSource: 'INTERNAL', capabilityName: '', capabilityType: '', serviceContent: '', sceneTags: '', contactPhone: '', remark: '', providerUserIds: [] });
const form = reactive<{ visible: boolean; saving: boolean; data: TsCapabilityBo; tags: string[] }>({ visible: false, saving: false, data: emptyForm(), tags: [] });
const rules: FormRules = {
  capSource: [{ required: true, message: '请选择能力来源', trigger: 'change' }],
  partnerId: [{ validator: (_r, v, cb) => (form.data.capSource === 'PARTNER' && !v ? cb(new Error('请选择所属伙伴')) : cb()), trigger: 'change' }],
  providerUserIds: [{ validator: (_r, v, cb) => (form.data.capSource === 'INTERNAL' && !(v && v.length) ? cb(new Error('请至少选择 1 名提供人')) : cb()), trigger: 'change' }],
  capabilityName: [{ required: true, message: '请输入能力名称', trigger: 'blur' }, { max: 40, message: '不超过 40 字', trigger: 'blur' }],
  capabilityType: [{ required: true, message: '请选择能力类型', trigger: 'change' }],
  serviceContent: [{ required: true, message: '请输入服务内容', trigger: 'blur' }],
  contactPhone: [{ pattern: /^$|^1\d{10}$/, message: '手机号须为 11 位', trigger: 'blur' }]
};
const openForm = async (row?: TsCapabilityVo) => {
  form.data = emptyForm();
  form.tags = [];
  if (row) {
    const d = (await getCapability(row.capabilityId)).data;
    form.data = {
      capabilityId: d.capabilityId, capSource: d.capSource, partnerId: d.partnerId, capabilityName: d.capabilityName, capabilityType: d.capabilityType,
      serviceContent: d.serviceContent, sceneTags: d.sceneTags, contactPhone: '', remark: d.remark, providerUserIds: (d.providers || []).map((p) => p.userId)
    };
    form.tags = (d.sceneTags || '').split(',').filter(Boolean);
    if (d.partnerId) partnerOptions.value = [{ partnerId: d.partnerId, partnerName: d.partnerName || '', partnerNo: d.partnerNo || '' } as TsPartnerVo];
    userOptions.value = (d.providers || []).map((p) => ({ userId: p.userId, nickName: p.userName || '', userName: '', deptName: p.deptName }));
  }
  form.visible = true;
};
const save = async () => {
  await formRef.value?.validate();
  form.saving = true;
  try {
    form.data.sceneTags = form.tags.join(',');
    await (form.data.capabilityId ? editCapability(form.data) : addCapability(form.data));
    ElMessage.success(form.data.capabilityId ? '已保存' : '能力已登记');
    form.visible = false;
    load();
  } finally {
    form.saving = false;
  }
};

// ---------------------------------------------------------------- 详情 / 启停
const detail = reactive<{ visible: boolean; data?: TsCapabilityVo }>({ visible: false });
const openDetail = async (row: TsCapabilityVo) => {
  detail.data = (await getCapability(row.capabilityId)).data;
  detail.visible = true;
};
const editFromDetail = () => {
  if (!detail.data) return;
  detail.visible = false;
  openForm(detail.data);
};
const { run } = useConfirmAction();
const handleToggle = (row: TsCapabilityVo, enable: boolean) =>
  run({ message: `确定${enable ? '启用' : '停用'}能力「${row.capabilityName}」？${enable ? '' : '停用后不再参与需求匹配与方案引用。'}`, successText: enable ? '已启用' : '已停用' }, () => toggleCapability(row.capabilityId, enable), load);
</script>

<style lang="scss" scoped>
.ts-card.table-card {
  > .ts-filter,
  > .pagination-container {
    flex-shrink: 0;
  }
}
.ts-filter { margin-bottom: 12px; }
// R8-C3 UA-18：.cap-quick 本地样式已删（并入 toolbar，复用 ts-tag-cloud 积木）
.link { cursor: pointer; &:hover { color: var(--el-color-primary); } }
.pre-wrap { white-space: pre-wrap; }
.mt-4 { margin-top: 16px; }
// 附件占位（墨刀 036 虚线框）
.cap-attach {
  margin-top: 16px;
  padding: 14px 12px;
  text-align: center;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  border: 1px dashed var(--el-color-primary-light-5);
  background: var(--el-color-primary-light-9);
  border-radius: var(--app-radius-md, 4px);
}
</style>
