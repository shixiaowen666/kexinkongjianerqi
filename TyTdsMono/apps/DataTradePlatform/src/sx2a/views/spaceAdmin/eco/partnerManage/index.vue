<!--
  标题：      spaceAdmin/eco/partnerManage/index.vue
  功能：      P18 伙伴管理（行业空间端 · 生态管理）
  说明：      伙伴状态列表 + 合作状态流转（ACTIVE / PAUSED / TERMINATED，原因必填，PAUSED/TERMINATED 影响任务受理资格）
              + 贡献明细与评级记录弹窗（订单经 Phase1OrderGateway 聚合 / 手工贡献 / 评级 / 任务）+ 录入评级 / 贡献（写 ts_partner_coop_log）
              + 评级调整（写 ts_partner_level_log）。共用 /trustspace/partner/** 接口。
  当前版本：   3.0
  创建信息：   AI研发(W3) 2026-12-12
  修改记录：
    - 2026-12-14：R9 UA-07：页头补统一空间徽标 SpaceBadge
    - 2026-12-13：阶段 2 UI 改版（R6）：按 040 改为「身份页签 + 列表骨架」；贡献明细抽屉改 ts-dialog--lg.contrib-dialog（039：ts-desc + ts-table + el-timeline）（W3）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">伙伴管理</div>
        <div class="ts-page-head__desc page-head__desc">分角色维度管理生态伙伴：数据提供方看数据贡献值，需求方看成单金额 / 数量，服务商看服务能力 / 次数 / 质量与稳定性。「暂停」「终止」的伙伴不可被分派任务。</div>
      </div>
      <div class="ts-page-head__extra"><space-badge /></div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="roleTab" @tab-change="onRoleChange">
        <el-tab-pane name="">
          <template #label>全部伙伴<span v-if="tabCount['']" class="ts-tabs__count">{{ tabCount[''] }}</span></template>
        </el-tab-pane>
        <el-tab-pane v-for="d in ts_partner_role" :key="d.value" :name="d.value">
          <template #label>{{ d.label }}<span v-if="tabCount[d.value]" class="ts-tabs__count">{{ tabCount[d.value] }}</span></template>
        </el-tab-pane>
      </el-tabs>

      <div class="ts-filter query-card" style="--ts-filter-cols: 4">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">搜索伙伴</label>
            <el-input v-model="query.keyword" placeholder="伙伴名称 / 编号" clearable @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">合作状态</label>
            <el-select v-model="query.coopStatusList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_coop_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">贡献等级（分级）</label>
            <el-select v-model="query.partnerLevels" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_partner_level" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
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

      <el-table v-loading="loading" :data="rows" class="ts-table" @sort-change="onSortChange">
        <el-table-column prop="partnerName" label="伙伴" min-width="240" sortable="custom">
          <template #default="{ row }">
            <div class="pname">
              <span class="pname__avatar" :class="avatarTone(row.partnerLevel)">{{ (row.partnerName || '?').charAt(0) }}</span>
              <div class="pname__main">
                <span class="ts-cell-title link" @click="openContribution(row)">{{ row.partnerName }}</span>
                <span class="ts-cell-sub">{{ row.partnerNo }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="roles" label="身份" width="150">
          <template #default="{ row }"><span v-for="r in splitRoles(row.roles)" :key="r" class="ts-tag mr-1" :class="roleTagClass(r)">{{ dictLabel(ts_partner_role, r) }}</span></template>
        </el-table-column>
        <el-table-column prop="ratingScore" label="服务评分" width="110" sortable="custom" align="right">
          <template #default="{ row }"><b v-if="row.ratingScore != null" class="score" :class="scoreTone(row.ratingScore)">{{ Number(row.ratingScore).toFixed(1) }}</b><span v-else>—</span></template>
        </el-table-column>
        <el-table-column prop="partnerLevel" label="贡献等级" width="110" sortable="custom">
          <template #default="{ row }"><span class="ts-tag" :class="levelTagClass(row.partnerLevel)">{{ dictLabel(ts_partner_level, row.partnerLevel) }}</span></template>
        </el-table-column>
        <el-table-column prop="coopStatus" label="合作状态" width="100" sortable="custom">
          <template #default="{ row }"><span :class="pillClass(row.coopStatus)">{{ dictLabel(ts_coop_status, row.coopStatus) }}</span></template>
        </el-table-column>
        <el-table-column prop="coopStartDate" label="合作开始" width="110"><template #default="{ row }">{{ row.coopStartDate || '—' }}</template></el-table-column>
        <el-table-column prop="lastCoopTime" label="最近合作" width="110" sortable="custom"><template #default="{ row }">{{ parseTime(row.lastCoopTime, '{y}-{m}-{d}') || '—' }}</template></el-table-column>
        <el-table-column prop="managerName" label="客户经理" width="90"><template #default="{ row }">{{ row.managerName || '—' }}</template></el-table-column>
        <el-table-column prop="accountUserName" label="登录账号" width="110"><template #default="{ row }">{{ row.accountUserName || '未绑定' }}</template></el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button v-hasPermi="['ts:partnerManage:record']" type="primary" link @click="openContribution(row)">贡献明细</el-button>
              <el-button v-hasPermi="['ts:partnerManage:rating']" type="primary" link @click="openRating(row)">评级</el-button>
              <el-dropdown trigger="click" @command="(c: string) => onMore(c, row)">
                <el-button type="primary" link>更多</el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item v-if="row.coopStatus !== 'TERMINATED'" command="status">合作状态</el-dropdown-item>
                    <el-dropdown-item command="level">调整分级</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      设计说明：贡献值 = 一期订单（Phase1OrderGateway 聚合）+ 手工录入贡献 + 评级 + 任务验收；评级与贡献记录写入合作记录（ts_partner_coop_log），分级调整写入评级流水（ts_partner_level_log）并同步伙伴档案「价值标签」。
    </div>

    <!-- 贡献明细与评级记录（墨刀 039） -->
    <el-dialog v-model="contrib.visible" class="ts-dialog ts-dialog--lg contrib-dialog" align-center destroy-on-close append-to-body>
      <template #header>
        <span class="el-dialog__title">贡献明细与评级记录 · {{ contrib.row?.partnerName || '' }}</span>
      </template>
      <template v-if="contrib.data">
        <div class="ts-section-title">贡献值构成</div>
        <div class="ts-desc" style="--ts-desc-cols: 3">
          <div class="ts-desc__item"><span class="ts-desc__label">累计订单</span><span class="ts-desc__value"><b>{{ contrib.data.orderCount }}</b> 笔</span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">累计交易额</span><span class="ts-desc__value"><b>¥{{ fmt(contrib.data.orderAmount) }}</b></span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">手工录入贡献</span><span class="ts-desc__value"><b>¥{{ fmt(contrib.data.manualContribution) }}</b></span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">近 90 天订单</span><span class="ts-desc__value"><b>{{ contrib.data.recentOrderCount }}</b> 笔</span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">近 90 天交易额</span><span class="ts-desc__value"><b>¥{{ fmt(contrib.data.recentOrderAmount) }}</b></span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">评级（次 / 均分）</span><span class="ts-desc__value"><b>{{ contrib.data.ratingCount }}</b> / <b class="score" :class="scoreTone(contrib.data.ratingScore)">{{ contrib.data.ratingScore ?? '—' }}</b></span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">任务（验收 / 总数）</span><span class="ts-desc__value"><b>{{ contrib.data.taskAccepted }}</b> / {{ contrib.data.taskTotal }}</span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">当前分级</span><span class="ts-desc__value"><span class="ts-tag" :class="levelTagClass(contrib.row?.partnerLevel)">{{ dictLabel(ts_partner_level, contrib.row?.partnerLevel) }}</span></span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">合作状态</span><span class="ts-desc__value"><span :class="pillClass(contrib.row?.coopStatus)">{{ dictLabel(ts_coop_status, contrib.row?.coopStatus) }}</span></span></div>
        </div>

        <div class="ts-section-title mt-4">最近订单（一期）</div>
        <el-table :data="contrib.data.recentOrders" class="ts-table" size="small">
          <el-table-column prop="orderNo" label="订单号" width="170" />
          <el-table-column prop="productName" label="产品" min-width="160" show-overflow-tooltip />
          <el-table-column prop="buyerName" label="买方" width="140" show-overflow-tooltip />
          <el-table-column prop="amount" label="金额" width="120" align="right"><template #default="{ row }">¥{{ fmt(row.amount) }}</template></el-table-column>
          <el-table-column prop="orderStatus" label="状态" width="90" />
          <el-table-column prop="orderTime" label="下单时间" width="150"><template #default="{ row }">{{ parseTime(row.orderTime, '{y}-{m}-{d} {h}:{i}') }}</template></el-table-column>
          <template #empty><div class="ts-empty">{{ contrib.data.subjectId ? '暂无订单' : '该伙伴未关联一期主体，暂无订单数据' }}</div></template>
        </el-table>

        <div class="ts-section-title mt-4 contrib-dialog__log-head">
          <span>评级记录 / 合作记录</span>
          <el-radio-group v-model="contrib.logType" size="small" @change="loadCoop">
            <el-radio-button value="">全部</el-radio-button>
            <el-radio-button value="RATING">评级</el-radio-button>
            <el-radio-button value="CONTRIBUTION">贡献</el-radio-button>
            <el-radio-button value="STATUS">状态</el-radio-button>
            <el-radio-button value="TASK">任务</el-radio-button>
          </el-radio-group>
        </div>
        <el-timeline v-if="contrib.logs.length" class="ts-timeline">
          <el-timeline-item v-for="l in contrib.logs" :key="l.logId" :timestamp="`${parseTime(l.logTime, '{y}-{m}-{d}') || ''} · ${coopTypeLabel(l.logType)}`" placement="top" :type="l.logType === 'RATING' ? 'primary' : undefined">
            <div class="ts-cell-title">{{ l.title }}<span v-if="l.score != null" class="ml-2 text-warning">评分 {{ l.score }}</span><span v-if="l.amount != null" class="ml-2 text-success">¥{{ fmt(l.amount) }}</span></div>
            <div class="ts-cell-sub">{{ l.operatorName }}<span v-if="l.result"> · {{ l.result }}</span><span v-if="l.content"> · {{ l.content }}</span></div>
          </el-timeline-item>
        </el-timeline>
        <div v-else class="ts-empty">暂无记录</div>

        <div class="ts-tip-bar ts-tip-bar--plain mt-4">贡献值 = 一期订单 + 手工贡献 + 评级 + 任务验收；需求方按成单金额 / 数量、服务商按服务次数 / 质量 / 稳定性评级，规则字典化配置。</div>
      </template>
      <template #footer>
        <el-button @click="contrib.visible = false">关 闭</el-button>
        <el-button v-if="contrib.row" v-hasPermi="['ts:partnerManage:rating']" type="primary" @click="openRating(contrib.row)">录入评级</el-button>
      </template>
    </el-dialog>

    <!-- 合作状态流转 -->
    <el-dialog v-model="status.visible" :title="`合作状态 · ${status.row?.partnerName || ''}`" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <el-form ref="statusRef" :model="status.data" :rules="statusRules" label-position="top">
        <el-form-item label="当前状态"><span :class="pillClass(status.row?.coopStatus)">{{ dictLabel(ts_coop_status, status.row?.coopStatus) }}</span></el-form-item>
        <el-form-item label="目标状态" prop="coopStatus">
          <el-radio-group v-model="status.data.coopStatus">
            <el-radio-button v-for="d in ts_coop_status" :key="d.value" :value="d.value" :disabled="d.value === status.row?.coopStatus">{{ d.label }}</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <div v-if="status.data.coopStatus === 'TERMINATED'" class="ts-tip-bar ts-tip-bar--warning mb-3">终止后不可再恢复，且该伙伴不再出现在任务分派候选中。</div>
        <div v-else-if="status.data.coopStatus === 'PAUSED'" class="ts-tip-bar ts-tip-bar--warning mb-3">暂停期间不可被分派新任务，已有任务不受影响。</div>
        <el-form-item label="变更原因" prop="reason"><el-input v-model="status.data.reason" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="必填，写入合作记录" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="status.visible = false">取消</el-button>
        <el-button :type="status.data.coopStatus === 'TERMINATED' ? 'danger' : 'primary'" :loading="status.saving" @click="saveStatus">确定</el-button>
      </template>
    </el-dialog>

    <!-- 录入评级 / 贡献 -->
    <el-dialog v-model="rating.visible" :title="`录入评级 / 贡献 · ${rating.row?.partnerName || ''}`" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <el-form ref="ratingRef" :model="rating.data" :rules="ratingRules" label-position="top">
        <el-form-item label="记录类型" prop="logType">
          <el-radio-group v-model="rating.data.logType">
            <el-radio-button value="RATING">服务评级</el-radio-button>
            <el-radio-button value="CONTRIBUTION">贡献记录</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="标题" prop="title"><el-input v-model="rating.data.title" maxlength="200" placeholder="如：Q4 服务评价 / 促成某项目签约" /></el-form-item>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item v-if="rating.data.logType === 'RATING'" label="评分" prop="score">
              <el-rate v-model="rating.data.score" :max="5" allow-half show-score />
            </el-form-item>
            <el-form-item v-else label="贡献金额" prop="amount"><el-input-number v-model="rating.data.amount" :min="0" :precision="2" controls-position="right" style="width: 100%" /></el-form-item>
          </el-col>
          <el-col :span="12"><el-form-item label="结果" prop="result"><el-input v-model="rating.data.result" maxlength="20" placeholder="选填，如 优秀 / 达标" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="说明" prop="content"><el-input v-model="rating.data.content" type="textarea" :rows="3" maxlength="1000" show-word-limit /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rating.visible = false">取消</el-button>
        <el-button type="primary" :loading="rating.saving" @click="saveRating">保存</el-button>
      </template>
    </el-dialog>

    <!-- 调整分级 -->
    <el-dialog v-model="level.visible" :title="`调整分级 · ${level.row?.partnerName || ''}`" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <el-form ref="levelRef" :model="level.data" :rules="levelRules" label-position="top">
        <el-form-item label="当前分级"><span class="ts-tag" :class="levelTagClass(level.row?.partnerLevel)">{{ dictLabel(ts_partner_level, level.row?.partnerLevel) }}</span></el-form-item>
        <el-form-item label="目标分级" prop="toLevel">
          <el-radio-group v-model="level.data.toLevel">
            <el-radio-button v-for="d in ts_partner_level" :key="d.value" :value="d.value" :disabled="d.value === level.row?.partnerLevel">{{ d.label }}</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="调整原因" prop="reason"><el-input v-model="level.data.reason" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="必填，写入评级流水" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="level.visible = false">取消</el-button>
        <el-button type="primary" :loading="level.saving" @click="saveLevel">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="EcoPartnerManage">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { listPartner, getPartnerContribution, listPartnerCoop, changePartnerStatus, changePartnerLevel, addPartnerCoop } from '@sx2a/api/trustspace/partner';
import type { TsPartnerContributionVo, TsPartnerCoopLogBo, TsPartnerCoopLogVo, TsPartnerLevelBo, TsPartnerQuery, TsPartnerStatusBo, TsPartnerVo, PartnerLevel, CoopStatus } from '@sx2a/api/trustspace/partner/types';
import { pillClass } from '@sx2a/enums/trustspace';
import { usePageList } from '@sx2a/hooks/trustspace';
import { parseTime } from '@sx2a/utils/ruoyi';
import type { FormInstance, FormRules } from 'element-plus';
import SpaceBadge from '@sx2a/components/trustspace/SpaceBadge.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_partner_level, ts_coop_status, ts_partner_role } = toRefs<any>(sx2aUseDict('ts_partner_level', 'ts_coop_status', 'ts_partner_role'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const levelTagClass = (l?: string) => (l === 'STRATEGIC' ? 'ts-tag--danger' : l === 'CORE' ? 'ts-tag--warning' : 'ts-tag--grey');
const avatarTone = (l?: string) => (l === 'STRATEGIC' ? 'is-danger' : l === 'CORE' ? 'is-warning' : 'is-primary');
const roleTagClass = (r?: string) => (({ SELLER: 'ts-tag--success', PROVIDER: 'ts-tag--warning', BUYER: '' }) as Record<string, string>)[r || ''] ?? 'ts-tag--grey';
const scoreTone = (s?: number | string | null) => (s == null ? '' : Number(s) >= 4.5 ? 'is-danger' : Number(s) >= 4 ? 'is-warning' : '');
const splitRoles = (s?: string) => (s || '').split(',').filter(Boolean);
const coopTypeLabel = (t?: string) => ({ STATUS: '状态变更', TASK: '任务', DELIVERY: '交付', ACCEPT: '验收', RATING: '评级', CONTRIBUTION: '贡献' })[t || ''] || t || '-';
const fmt = (n?: number | null) => (n == null ? '0.00' : Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

// 身份页签（墨刀 040：数据提供方 / 需求方 / 服务商）：映射 query.role
const roleTab = ref<string>('');
const tabCount = reactive<Record<string, number>>({});
const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange } = usePageList<TsPartnerQuery, TsPartnerVo>({
  fetcher: (q) => listPartner({ ...q, role: roleTab.value || undefined }),
  initialQuery: () => ({ keyword: '', partnerLevels: [], coopStatusList: [] }),
  sortable: ['partnerName', 'partnerLevel', 'coopStatus', 'ratingScore', 'lastCoopTime', 'createTime']
});
const onRoleChange = () => search();
const handleReset = () => {
  roleTab.value = '';
  reset();
};
const refreshTabCount = async () => {
  const roles = ['', ...((ts_partner_role.value || []) as DictDataOption[]).map((d) => d.value)];
  await Promise.all(roles.map(async (r) => {
    tabCount[r] = (await listPartner({ pageNum: 1, pageSize: 1, role: r || undefined })).total || 0;
  }));
};
onMounted(refreshTabCount);
watch(ts_partner_role, () => refreshTabCount());

const onMore = (cmd: string, row: TsPartnerVo) => {
  if (cmd === 'status') openStatus(row);
  else if (cmd === 'level') openLevel(row);
};

// ---------------------------------------------------------------- 贡献明细
const contrib = reactive<{ visible: boolean; row?: TsPartnerVo; data?: TsPartnerContributionVo; logType: string; logs: TsPartnerCoopLogVo[] }>({
  visible: false, logType: '', logs: []
});
const loadCoop = async () => {
  if (!contrib.row) return;
  contrib.logs = (await listPartnerCoop(contrib.row.partnerId, contrib.logType || undefined)).data || [];
};
const openContribution = async (row: TsPartnerVo) => {
  contrib.row = row;
  contrib.logType = '';
  contrib.data = (await getPartnerContribution(row.partnerId)).data;
  await loadCoop();
  contrib.visible = true;
};

// ---------------------------------------------------------------- 合作状态
const statusRef = ref<FormInstance>();
const status = reactive<{ visible: boolean; saving: boolean; row?: TsPartnerVo; data: TsPartnerStatusBo }>({ visible: false, saving: false, data: { coopStatus: 'PAUSED', reason: '' } });
const statusRules: FormRules = {
  coopStatus: [{ required: true, message: '请选择目标状态', trigger: 'change' }],
  reason: [{ required: true, message: '请填写变更原因', trigger: 'blur' }]
};
const openStatus = (row: TsPartnerVo) => {
  status.row = row;
  status.data = { coopStatus: (row.coopStatus === 'ACTIVE' ? 'PAUSED' : 'ACTIVE') as CoopStatus, reason: '' };
  status.visible = true;
};
const saveStatus = async () => {
  await statusRef.value?.validate();
  if (status.data.coopStatus === 'TERMINATED') {
    try {
      await ElMessageBox.confirm('终止合作后不可恢复，是否继续？', '确认终止', { type: 'error' });
    } catch {
      return;
    }
  }
  status.saving = true;
  try {
    await changePartnerStatus(status.row!.partnerId, status.data);
    ElMessage.success('合作状态已更新');
    status.visible = false;
    load();
  } finally {
    status.saving = false;
  }
};

// ---------------------------------------------------------------- 评级 / 贡献
const ratingRef = ref<FormInstance>();
const rating = reactive<{ visible: boolean; saving: boolean; row?: TsPartnerVo; data: TsPartnerCoopLogBo }>({ visible: false, saving: false, data: { logType: 'RATING', title: '', score: 4 } });
const ratingRules: FormRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  score: [{ validator: (_r, v, cb) => (rating.data.logType === 'RATING' && !(v > 0) ? cb(new Error('请评分')) : cb()), trigger: 'change' }],
  amount: [{ validator: (_r, v, cb) => (rating.data.logType === 'CONTRIBUTION' && (v == null || v < 0) ? cb(new Error('请输入贡献金额')) : cb()), trigger: 'change' }]
};
const openRating = (row: TsPartnerVo) => {
  rating.row = row;
  rating.data = { logType: 'RATING', title: '', score: 4, amount: undefined, result: '', content: '' };
  rating.visible = true;
};
const saveRating = async () => {
  await ratingRef.value?.validate();
  rating.saving = true;
  try {
    const bo = { ...rating.data };
    if (bo.logType === 'RATING') delete bo.amount;
    else delete bo.score;
    await addPartnerCoop(rating.row!.partnerId, bo);
    ElMessage.success('已记录');
    rating.visible = false;
    load();
    if (contrib.visible && contrib.row) {
      contrib.data = (await getPartnerContribution(contrib.row.partnerId)).data;
      await loadCoop();
    }
  } finally {
    rating.saving = false;
  }
};

// ---------------------------------------------------------------- 调级
const levelRef = ref<FormInstance>();
const level = reactive<{ visible: boolean; saving: boolean; row?: TsPartnerVo; data: TsPartnerLevelBo }>({ visible: false, saving: false, data: { toLevel: 'NORMAL', reason: '' } });
const levelRules: FormRules = {
  toLevel: [{ required: true, message: '请选择目标分级', trigger: 'change' }],
  reason: [{ required: true, message: '请填写调整原因', trigger: 'blur' }]
};
const openLevel = (row: TsPartnerVo) => {
  level.row = row;
  level.data = { toLevel: (row.partnerLevel === 'NORMAL' ? 'CORE' : 'NORMAL') as PartnerLevel, reason: '' };
  level.visible = true;
};
const saveLevel = async () => {
  await levelRef.value?.validate();
  level.saving = true;
  try {
    await changePartnerLevel(level.row!.partnerId, level.data);
    ElMessage.success('分级已调整，已写入评级流水');
    level.visible = false;
    load();
  } finally {
    level.saving = false;
  }
};
</script>

<style lang="scss" scoped>
.ts-card.table-card {
  > .el-tabs,
  > .ts-filter,
  > .pagination-container {
    flex-shrink: 0;
  }
}
.ts-filter { margin-bottom: 12px; }
.link { cursor: pointer; &:hover { color: var(--el-color-primary); } }
.mt-4 { margin-top: 16px; }
.text-warning { color: var(--el-color-warning); }
.text-success { color: var(--el-color-success); }
// 评分强调（墨刀 040：高分红字）
.score {
  &.is-danger { color: var(--el-color-danger); }
  &.is-warning { color: var(--el-color-warning); }
}
// 伙伴列首字头像（与 P16 一致）
// TODO(UI)：若其他包也需要「首字头像」可提为积木 ts-avatar
.pname {
  display: flex;
  align-items: center;
  gap: 10px;
  &__avatar {
    flex: 0 0 28px;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    color: var(--el-color-white);
    background: var(--el-color-primary);
    &.is-warning { background: var(--el-color-warning); }
    &.is-danger { background: var(--el-color-danger); }
  }
  &__main { display: flex; flex-direction: column; min-width: 0; }
}
.ts-ops .el-dropdown { vertical-align: middle; }
.contrib-dialog__log-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ts-timeline {
  padding-left: 4px;
  :deep(.el-timeline-item) { padding-bottom: 12px; }
  :deep(.el-timeline-item__timestamp) { font-size: 12px; }
}
</style>
