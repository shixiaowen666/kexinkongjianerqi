<!--
  标题：      ecoAdmin/demand/customer/index.vue
  功能：      P05 客户需求画像（生态管理端 · 需求管理，菜单 3104）
  说明：      4 指标卡（点击快捷筛选标签）+ 单张 ts-card（竖排筛选：关键字 / 画像标签 / 活跃度 / 行业 / 需求数 / 成交数 → 工具行 → 列表 → 分页）
              + 画像详情居中弹窗（ts-dialog--lg · ts-two-col：左 基本档案 ts-desc + 4 迷你指标 / 右 需求偏好标签云 + 类型条形；
              下方 联系人（脱敏 + 「查看完整」调 withContacts=true 并提示已留痕）+ 需求轨迹 / 关联需求 / 关联商机 / 跟进记录 页签）
              + 「立即刷新」（ts:customerProfile:refresh）。结构复用黄金样板（usePageList + pillClass + useConfirmAction）。
              【阶段 2 UI 改版】按墨刀 _materials/ui/modao/eco/071_P05-客户需求画像.png + 072_P05-I01-客户需求画像详情.png。
              保留 .customer-page / .page-head（button 立即刷新）/ .page-head__title / .query-card / .table-card / .table-toolbar / b.link / .mini-stat / .contact-phone / .el-tabs__item（E2E e2e_w7_report.py 第 9 步依赖）。
  当前版本：   3.0
  创建信息：   AI研发(W7) 2026-12-12
  修改记录：
    - 2026-12-14：R10 UA-29：累计需求 / 成交筛选 input-number → 普通数字 input（与 select 同高）
    - 2026-12-13：R5 UI 改版：ts-page 骨架、详情抽屉改 ts-dialog--lg 两栏、去写死颜色（W7）
-->
<template>
  <div class="ts-page list-page customer-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">客户需求画像</div>
        <div class="ts-page-head__desc page-head__desc">与「生态管理」打通：以客户名称归并需求库 × 商机 × 跟进记录（近 90 天），自动打标 高潜 / 稳定 / 流失预警；每日 01:10 自动刷新，可手动立即刷新。</div>
      </div>
      <div class="ts-page-head__extra">
        <el-button v-hasPermi="['ts:customerProfile:refresh']" type="primary" :loading="refreshing" @click="handleRefresh">立即刷新</el-button>
      </div>
    </div>

    <!-- 指标卡（点击快捷筛选） -->
    <div class="ts-stat-grid">
      <div v-for="s in stats" :key="s.key" class="stat-card stat-card--clickable" :class="{ 'stat-card--active': query.profileTags?.length === 1 && query.profileTags[0] === s.key }" @click="quickTag(s.key)">
        <div class="stat-card__label">{{ s.label }}</div>
        <div class="stat-card__value">{{ s.value }}<span class="stat-card__unit">家</span></div>
        <div class="stat-card__hint">{{ s.hint }}</div>
      </div>
    </div>

    <!-- 列表卡 -->
    <div class="ts-card table-card">
      <div class="ts-filter query-card" style="--ts-filter-cols: 3">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">搜索客户</label>
            <el-input v-model="query.keyword" placeholder="客户名称" clearable maxlength="50" @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">画像标签</label>
            <el-select v-model="query.profileTags" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_profile_tag" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">活跃度</label>
            <el-select v-model="query.activityLevels" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="(l, k) in ACTIVITY" :key="k" :label="l" :value="k" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">行业</label>
            <el-select v-model="query.industryCodes" multiple collapse-tags clearable placeholder="全部行业">
              <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">累计需求 ≥</label>
            <!-- R10 UA-29：input-number 带箭头与 select 高度不齐 → 普通数字 input -->
            <el-input v-model.number="query.minDemandCount" type="number" min="0" max="999" placeholder="不限" clearable />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">累计成交 ≥</label>
            <el-input v-model.number="query.minDealCount" type="number" min="0" max="999" placeholder="不限" clearable />
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="reset">重置</el-button>
          </div>
          <div class="ts-table-toolbar__right">数据来源：需求库 × 生态主体档案 × 商机跟进 · 最近刷新 {{ lastRefresh || '—' }} · 共 {{ total }} 位客户</div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" row-key="profileId" @sort-change="onSortChange">
        <el-table-column label="客户（生态主体）" min-width="220">
          <template #default="{ row }">
            <div class="cust-cell">
              <span class="ts-avatar avat" :style="industryOf(row.industryCode)?.color ? { background: industryOf(row.industryCode)?.color, color: 'var(--el-color-white)' } : undefined">{{ (row.customerName || '?')[0] }}</span>
              <div class="cust-cell__main">
                <b class="link ts-cell-title" @click="openDetail(row)">{{ row.customerName }}</b>
                <span class="ts-cell-sub">{{ row.industryName || industryOf(row.industryCode)?.name || '—' }}{{ row.companyScale ? ' · ' + row.companyScale : '' }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="客户价值" width="110">
          <template #default="{ row }"><span :class="pillClass(TAG_PILL[row.profileTag || ''])">{{ dictLabel(ts_profile_tag.value, row.profileTag) }}</span></template>
        </el-table-column>
        <el-table-column label="活跃度" width="90">
          <template #default="{ row }"><span class="flex items-center gap-1"><span class="dotc act-dot" :class="`act-dot--${(row.activityLevel || 'NONE').toLowerCase()}`" />{{ ACTIVITY[row.activityLevel || ''] || '—' }}</span></template>
        </el-table-column>
        <el-table-column prop="demandCount" label="累计需求" width="100" align="right" sortable="custom" />
        <el-table-column prop="demandAmount" label="需求预期（元）" width="140" align="right" sortable="custom"><template #default="{ row }">{{ fmtAmount(row.demandAmount) }}</template></el-table-column>
        <el-table-column prop="dealCount" label="累计成交" width="100" align="right" sortable="custom" />
        <el-table-column prop="dealAmount" label="成交金额（元）" width="140" align="right" sortable="custom"><template #default="{ row }">{{ fmtAmount(row.dealAmount) }}</template></el-table-column>
        <el-table-column label="主要需求类型" min-width="170">
          <template #default="{ row }">
            <span v-for="t in (row.typePreferenceList || []).slice(0, 3)" :key="t" class="ts-tag ts-tag--grey mr-1">{{ dictLabel(ts_demand_type.value, t) }}</span>
           <span v-if="!row.typePreferenceList?.length">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="lastTouchTime" label="最近触达" width="150" sortable="custom"><template #default="{ row }">{{ fmtTime(row.lastTouchTime) }}</template></el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops"><el-button v-hasPermi="['ts:customerProfile:detail']" type="primary" link @click="openDetail(row)">画像详情</el-button></div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      <span>设计说明：画像 = 生态主体档案 × 需求库 × 商机 / 跟进记录（近 90 天）自动聚合；高潜 = 近 90 天需求 ≥3 或预期 ≥50 万 或商机 ≥30 万；流失预警 = 60 天无触达 或 45 天内有需求但无跟进。查看完整联系人将记录敏感操作日志。</span>
    </div>

    <!-- 072 画像详情弹窗 -->
    <el-dialog v-model="detail.visible" class="ts-dialog ts-dialog--xl customer-detail-dialog customer-detail-drawer" align-center destroy-on-close>
      <template #header><span class="el-dialog__title">客户需求画像 · {{ detail.data?.customerName || '' }}</span></template>
      <template v-if="detail.data">
        <div class="ts-two-col" style="--ts-aside-w: 300px">
          <!-- 左：基本档案（R8-C UA-79：弹窗 lg→xl、侧栏 340→300、label 88→104，避免 3 列 desc 被压成 3 行） -->
          <div>
            <div class="ts-section-title mt-0">基本档案</div>
            <div class="ts-desc" style="--ts-desc-label-w: 104px">
              <div class="ts-desc__item"><div class="ts-desc__label">主体名称</div><div class="ts-desc__value"><b>{{ detail.data.customerName }}</b></div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">行业</div><div class="ts-desc__value">{{ detail.data.industryName || industryOf(detail.data.industryCode)?.name || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">企业规模</div><div class="ts-desc__value">{{ detail.data.companyScale || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">预算区间</div><div class="ts-desc__value">{{ detail.data.budgetRange || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">客户价值</div><div class="ts-desc__value"><span :class="pillClass(TAG_PILL[detail.data.profileTag || ''])">{{ dictLabel(ts_profile_tag.value, detail.data.profileTag) }}</span></div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">活跃度</div><div class="ts-desc__value">{{ ACTIVITY[detail.data.activityLevel || ''] || '—' }}（闲置 {{ detail.data.idleDays ?? '—' }} 天）</div></div>
              <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">打标依据</div><div class="ts-desc__value">{{ detail.data.tagReason || '—' }}</div></div>
              <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">最近触达</div><div class="ts-desc__value">{{ fmtTime(detail.data.lastTouchTime) }}　{{ detail.data.lastTouchDesc || '' }}</div></div>
              <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">画像刷新</div><div class="ts-desc__value">{{ fmtTime(detail.data.refreshTime) }}</div></div>
            </div>
            <div class="mini-grid">
              <div v-for="m in detailMetrics" :key="m.label" class="mini-stat"><div class="mini-stat__label">{{ m.label }}</div><div class="mini-stat__value">{{ m.value }}</div></div>
            </div>
          </div>
          <!-- 右：需求偏好 -->
          <div>
            <div class="ts-section-title mt-0">需求偏好</div>
            <div class="pref-cloud">
              <span v-for="t in detail.data.typePreferenceList || []" :key="t" class="ts-tag">{{ dictLabel(ts_demand_type.value, t) }}</span>
             <span v-if="!detail.data.typePreferenceList?.length" class="text-muted">暂无类型偏好</span>
            </div>
            <div v-if="prefBars.length" class="pref-bars">
              <div v-for="(b, i) in prefBars" :key="b.name" class="pref-bars__item">
                <div class="pref-bars__head"><span>{{ b.name }}</span><span class="text-muted">{{ b.count }} 次</span></div>
                <el-progress :percentage="b.pct" :stroke-width="8" :show-text="false" :color="barColor(i)" />
              </div>
            </div>
            <div v-else class="ts-empty" style="padding: 20px 0">近 90 天无需求记录</div>
          </div>
        </div>

        <div class="ts-section-title">
          联系人
          <el-button v-if="!detail.plain" v-hasPermi="['ts:customerProfile:detail']" type="primary" link size="small" :loading="detail.loadingPlain" class="ml-2" @click="viewPlain">查看完整</el-button>
          <span v-else class="text-xs ml-2 text-warning">已显示完整号码，本次查看已记录敏感操作日志</span>
        </div>
        <el-table :data="detail.data.contacts || []" class="ts-table contacts-table">
          <el-table-column prop="name" label="姓名" width="140" />
          <el-table-column prop="title" label="职务" width="180" />
          <el-table-column prop="phone" label="手机号"><template #default="{ row }"><span class="contact-phone">{{ row.phone || '—' }}</span></template></el-table-column>
          <template #empty><div class="ts-empty" style="padding: 12px 0">暂无联系人</div></template>
        </el-table>

        <el-tabs v-model="detail.tab" class="mt-3">
          <el-tab-pane label="需求轨迹" name="track">
            <el-timeline v-if="track.length" class="track">
              <el-timeline-item v-for="(t, i) in track" :key="i" :timestamp="t.time" placement="top" :type="t.type">
                <span>{{ t.text }}</span><span v-if="t.tag" class="ts-tag ml-2" :class="t.tagClass">{{ t.tag }}</span>
              </el-timeline-item>
            </el-timeline>
            <div v-else class="ts-empty empty-tip">近 90 天无触达记录</div>
          </el-tab-pane>
          <el-tab-pane name="demand"><template #label>关联需求<span v-if="detail.data.recentDemands?.length" class="ts-tabs__count">{{ detail.data.recentDemands?.length }}</span></template>
            <el-table :data="detail.data.recentDemands || []" class="ts-table">
              <el-table-column prop="demandNo" label="编号" width="150"><template #default="{ row }"><b class="link" @click="goDemand(row)">{{ row.demandNo || row.demandId }}</b></template></el-table-column>
              <el-table-column prop="demandTitle" label="需求标题" min-width="180" show-overflow-tooltip />
              <el-table-column label="类型" width="100"><template #default="{ row }">{{ dictLabel(ts_demand_type.value, row.demandType) }}</template></el-table-column>
              <el-table-column label="状态" width="110"><template #default="{ row }"><span :class="pillClass(row.demandStatus)">{{ dictLabel(ts_demand_status.value, row.demandStatus) }}</span></template></el-table-column>
              <el-table-column label="预期价值" width="120" align="right"><template #default="{ row }">{{ fmtAmount(row.expectedValue) }}</template></el-table-column>
              <el-table-column label="提出时间" width="110"><template #default="{ row }">{{ fmtDate(row.createTime) }}</template></el-table-column>
              <template #empty><div class="ts-empty empty-tip">近 90 天无需求</div></template>
            </el-table>
          </el-tab-pane>
          <el-tab-pane name="opp"><template #label>关联商机<span v-if="detail.data.recentOpportunities?.length" class="ts-tabs__count">{{ detail.data.recentOpportunities?.length }}</span></template>
            <el-table :data="detail.data.recentOpportunities || []" class="ts-table">
              <el-table-column label="编号" width="150"><template #default="{ row }"><b class="link" @click="goOpportunity(row)">{{ row.opportunityNo || row.oppNo || row.opportunityId }}</b></template></el-table-column>
              <el-table-column label="商机名称" min-width="180" show-overflow-tooltip><template #default="{ row }">{{ row.opportunityName || row.oppName || '—' }}</template></el-table-column>
              <el-table-column label="阶段" width="110"><template #default="{ row }"><span :class="pillClass(row.stage)">{{ dictLabel(ts_opp_stage.value, row.stage) }}</span></template></el-table-column>
              <el-table-column label="预计金额" width="120" align="right"><template #default="{ row }">{{ fmtAmount(row.expectedAmount) }}</template></el-table-column>
              <el-table-column label="签约金额" width="120" align="right"><template #default="{ row }">{{ fmtAmount(row.signAmount) }}</template></el-table-column>
              <el-table-column prop="ownerName" label="负责人" width="90" />
              <template #empty><div class="ts-empty empty-tip">暂无商机</div></template>
            </el-table>
          </el-tab-pane>
          <el-tab-pane name="follow"><template #label>跟进记录<span v-if="detail.data.recentFollows?.length" class="ts-tabs__count">{{ detail.data.recentFollows?.length }}</span></template>
            <el-timeline v-if="detail.data.recentFollows?.length">
              <el-timeline-item v-for="(f, i) in detail.data.recentFollows" :key="i" :timestamp="fmtTime(f.followTime || f.createTime)" placement="top">
                <div class="text-sm"><b>{{ f.followerName || f.createByName || '' }}</b> {{ f.followType ? `[${f.followType}]` : '' }} {{ f.content || f.followContent || '' }}</div>
              </el-timeline-item>
            </el-timeline>
            <div v-else class="ts-empty empty-tip">暂无跟进记录</div>
          </el-tab-pane>
        </el-tabs>
      </template>
      <template #footer>
        <el-button @click="detail.visible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="DemandCustomer">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { getCustomerProfile, listCustomerProfile, refreshCustomerProfile } from '@sx2a/api/trustspace/profile';
import type { TsCustomerProfileQuery, TsCustomerProfileVo } from '@sx2a/api/trustspace/profile/types';
import { INDUSTRIES, industryOf, pillClass } from '@sx2a/enums/trustspace';
import { usePageList, useConfirmAction } from '@sx2a/hooks/trustspace';
import { fmtAmount, fmtDate, fmtTime } from '@sx2a/utils/trustspace/format';
import { parseTime } from '@sx2a/utils/ruoyi';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const { ts_profile_tag, ts_demand_type, ts_demand_status, ts_opp_stage } = toRefs<any>(sx2aUseDict('ts_profile_tag', 'ts_demand_type', 'ts_demand_status', 'ts_opp_stage'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string | null) => opts?.find((o) => o.value === v)?.label || v || '-';
/** 主题色从 CSS 变量读取（el-progress 的 color 属性不认 var()），页面内不写死颜色 */
const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || undefined;
const barColor = (i: number) => [cssVar('--el-color-primary'), cssVar('--el-color-success'), cssVar('--el-color-warning'), cssVar('--el-color-danger')][i % 4];

const ACTIVITY: Record<string, string> = { HIGH: '高', MEDIUM: '中', LOW: '低' };
/** 画像标签 → status-pill 语义色 */
const TAG_PILL: Record<string, string> = { HIGH_POTENTIAL: 'SUCCESS', STABLE: 'RUNNING', CHURN_RISK: 'FAILED' };

const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange } = usePageList<TsCustomerProfileQuery, TsCustomerProfileVo>({
  fetcher: listCustomerProfile,
  initialQuery: () => ({ keyword: '', industryCodes: [], profileTags: [], activityLevels: [], minDemandCount: undefined, minDealCount: undefined }),
  sortable: ['demandCount', 'demandAmount', 'dealCount', 'dealAmount', 'lastTouchTime'],
  pageSize: 20
});

// ---------------------------------------------------------------- 指标卡（标签分布，取全量一次）
const tagCount = reactive<Record<string, number>>({ HIGH_POTENTIAL: 0, STABLE: 0, CHURN_RISK: 0, ALL: 0 });
const lastRefresh = ref('');
const stats = computed(() => [
  { key: '', label: '画像客户总数', value: tagCount.ALL, hint: '需求提出方 ∪ 商机客户' },
  { key: 'HIGH_POTENTIAL', label: '高潜客户', value: tagCount.HIGH_POTENTIAL, hint: '近 90 天需求 ≥3 或预期 ≥50 万 或商机 ≥30 万' },
  { key: 'STABLE', label: '稳定客户', value: tagCount.STABLE, hint: '持续有触达且未触发预警' },
  { key: 'CHURN_RISK', label: '流失预警', value: tagCount.CHURN_RISK, hint: '60 天无触达 或 45 天内有需求但无跟进' }
]);
const loadStats = async () => {
  const res = await listCustomerProfile({ pageNum: 1, pageSize: 500 });
  const all = res.rows || [];
  tagCount.ALL = res.total || all.length;
  tagCount.HIGH_POTENTIAL = all.filter((r) => r.profileTag === 'HIGH_POTENTIAL').length;
  tagCount.STABLE = all.filter((r) => r.profileTag === 'STABLE').length;
  tagCount.CHURN_RISK = all.filter((r) => r.profileTag === 'CHURN_RISK').length;
  const rt = all.map((r) => r.refreshTime).filter(Boolean).sort().pop();
  lastRefresh.value = parseTime(rt) || '';
};
const quickTag = (tag: string) => {
  query.profileTags = tag ? [tag] : [];
  search();
};

// ---------------------------------------------------------------- 刷新
const refreshing = ref(false);
const { run } = useConfirmAction();
const handleRefresh = () =>
  run({ message: '立即重算全部客户画像（按近 90 天需求 / 商机 / 跟进重新打标）？', successText: '画像已刷新' }, async () => {
    refreshing.value = true;
    try {
      const res = await refreshCustomerProfile();
      const d = res.data;
      proxy?.$modal.msgSuccess(`已刷新 ${d.total} 位客户：高潜 ${d.highPotential} / 稳定 ${d.stable} / 流失预警 ${d.churnRisk}（${d.costMs} ms）`);
    } finally {
      refreshing.value = false;
    }
  }, async () => {
    await Promise.all([load(), loadStats()]);
  });

// ---------------------------------------------------------------- 详情
const detail = reactive<{ visible: boolean; data: TsCustomerProfileVo | null; plain: boolean; loadingPlain: boolean; tab: string }>({ visible: false, data: null, plain: false, loadingPlain: false, tab: 'track' });
const detailMetrics = computed(() => {
  const d = detail.data;
  if (!d) return [];
  return [
    { label: '累计需求', value: `${d.demandCount} 条` },
    { label: '需求预期（元）', value: fmtAmount(d.demandAmount) },
    { label: '累计成交', value: `${d.dealCount} 单` },
    { label: '成交金额（元）', value: fmtAmount(d.dealAmount) }
  ];
});
/** 需求偏好条形：近 90 天关联需求按类型计数（设计稿 072 右栏），无需求时按类型偏好列表各记 1 */
const prefBars = computed(() => {
  const d = detail.data;
  if (!d) return [];
  const m = new Map<string, number>();
  (d.recentDemands || []).forEach((r) => {
    const k = dictLabel(ts_demand_type.value, r.demandType);
    m.set(k, (m.get(k) || 0) + 1);
  });
  if (!m.size) (d.typePreferenceList || []).forEach((t) => m.set(dictLabel(ts_demand_type.value, t), 1));
  const arr = [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 6);
  const max = arr[0]?.count || 1;
  return arr.map((x) => ({ ...x, pct: Math.round((x.count / max) * 100) }));
});
/** 需求轨迹：需求 / 商机 / 跟进 合并按时间倒序（设计稿 072 下方时间线） */
const track = computed(() => {
  const d = detail.data;
  if (!d) return [];
  type TlType = 'primary' | 'success' | 'info' | 'warning' | 'danger' | '';
  const items: { time: string; text: string; tag?: string; tagClass?: string; type?: TlType; ts: number }[] = [];
  (d.recentDemands || []).forEach((r) => items.push({ ts: +new Date(r.createTime || 0), time: fmtDate(r.createTime), text: `提出「${r.demandTitle || r.demandNo}」`, tag: dictLabel(ts_demand_status.value, r.demandStatus), tagClass: r.demandStatus === 'CONVERTED' ? 'ts-tag--warning' : 'ts-tag--grey', type: 'primary' }));
  (d.recentOpportunities || []).forEach((r) => items.push({ ts: +new Date(r.createTime || 0), time: fmtDate(r.createTime), text: `商机「${r.opportunityName || r.oppName || r.opportunityNo || r.oppNo}」${r.signAmount ? ` · 签约 ${fmtAmount(r.signAmount)} 元` : ''}`, tag: dictLabel(ts_opp_stage.value, r.stage), tagClass: 'ts-tag--success', type: 'success' }));
  (d.recentFollows || []).forEach((f) => items.push({ ts: +new Date(f.followTime || f.createTime || 0), time: fmtDate(f.followTime || f.createTime), text: `${f.followerName || f.createByName || ''} 跟进：${f.content || f.followContent || ''}`, type: 'info' }));
  return items.sort((a, b) => b.ts - a.ts).slice(0, 12);
});
const openDetail = async (row: TsCustomerProfileVo) => {
  const res = await getCustomerProfile(row.profileId, false);
  detail.data = res.data;
  detail.plain = false;
  detail.tab = 'track';
  detail.visible = true;
};
/** 查看完整联系人：withContacts=true → 后端返回明文并写敏感操作留痕 */
const viewPlain = async () => {
  if (!detail.data) return;
  detail.loadingPlain = true;
  try {
    const res = await getCustomerProfile(detail.data.profileId, true);
    detail.data = res.data;
    detail.plain = true;
    proxy?.$modal.msgWarning('已显示完整手机号，本次查看已记录敏感操作日志');
  } finally {
    detail.loadingPlain = false;
  }
};
const goDemand = (row: Record<string, any>) => router.push({ path: '/sx2/eco-management/demand/library', query: { keyword: row.demandNo || row.demandTitle } });
const goOpportunity = (row: Record<string, any>) => router.push({ path: '/sx2/eco-management/crm/opportunity', query: { keyword: row.opportunityNo || row.oppNo || row.opportunityName || row.oppName } });

onMounted(loadStats);
</script>

<style lang="scss" scoped>
.ts-card.table-card {
  > .ts-filter,
  > .pagination-container {
    flex-shrink: 0;
  }
}
.ts-filter {
  margin-bottom: 12px;
}
.stat-card--active {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 1px var(--el-color-primary) inset;
}
.cust-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  &__main {
    min-width: 0;
  }
}
.act-dot {
  background: var(--el-text-color-placeholder);
  &--high {
    background: var(--el-color-success);
  }
  &--medium {
    background: var(--el-color-warning);
  }
  &--low {
    background: var(--el-text-color-placeholder);
  }
}
.text-muted {
  color: var(--el-text-color-secondary);
}
.text-warning {
  color: var(--el-color-warning);
}
.mt-0 {
  margin-top: 0 !important;
}

// ---- 详情弹窗（072）
.mini-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-top: 12px;
}
.mini-stat {
  background: var(--el-fill-color-lighter);
  border-radius: var(--app-radius-md, 4px);
  padding: 10px 12px;
  &__label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
  &__value {
    font-size: 16px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    margin-top: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
.pref-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}
.pref-bars {
  display: flex;
  flex-direction: column;
  gap: 12px;
  &__head {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    color: var(--el-text-color-primary);
    margin-bottom: 6px;
  }
}
.contact-phone {
  font-family: Menlo, Consolas, monospace;
}
.track {
  padding-left: 4px;
}
</style>
