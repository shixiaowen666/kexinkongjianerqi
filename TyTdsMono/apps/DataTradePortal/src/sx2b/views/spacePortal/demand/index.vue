<!--
  标题：      spacePortal/demand/index.vue
  功能：      子空间门户 · 需求大厅：左侧筛选（需求类型 / 行业 / 紧急度 / 状态）+ 搜索卡（含「发布需求」/「我的发布」F-15）+ 结果条（计数 / 排序）+ 两列 DemandCard + 分页
  说明：      数据来源 GET /trustspace/portal/{slug}/demand（匿名，仅已上架需求，提出方 / 联系人已脱敏）；点击进入 /space/:code/demand/:id。
              【阶段 2 UI R6】按《门户UI.zip》数据市场-需求大厅.png 重排：sp-container → sp-page-title「需求大厅」→ sp-list-layout
              （左 sp-filter 分组勾选块 + 头部「重置」；右 sp-search-card「搜索想要的需求：」→ sp-result-bar「共找到 N 个结果」+ 排序下拉
              → sp-card-grid 两列 DemandCard → sp-pagination）。去掉一期渐变横幅。
              行业 / 状态 / 排序为前端本地筛选（接口参数仅 demandType / urgency / keyword，功能不动）；保留 .bar__search / .dcard 供 e2e_w2_portal.py。
  当前版本：   3.1
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-12 AI研发（W2）移动端断点、total=0 隐藏加载更多；2026-12-12 第 5 轮：进入列表页埋点 COLUMN
              2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：按需求大厅设计稿重排（加载更多 → 分页）
              2026-12-13 AI研发（W2）R7 F-15：搜索栏右侧「发布需求」（未登录 → sp-dialog--sm 登录引导；已登录 → PublishDemandDialog）+「我的发布」sp-dialog--md 列表（/demand/mine，sp-status）
-->
<template>
  <div class="sp-demand sp-container">
    <h1 class="sp-page-title">需求大厅 <span class="sp-page-title__sub">{{ space?.spaceName || '可信数据空间' }} · 已发布的数据采购 / 加工 / 咨询 / 集成需求，欢迎数商响应对接</span></h1>

    <div class="sp-list-layout">
      <aside class="sp-filter">
        <div class="sp-filter__head">
          <span class="sp-filter__head-icon"><el-icon><filter /></el-icon></span>
          筛选条件
          <span class="sp-filter__reset" @click="reset"><el-icon><refresh-left /></el-icon>重置</span>
        </div>
        <div class="sp-filter__body">
          <div class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><collection-tag /></el-icon>需求类型<span class="sp-filter__any" :class="{ 'is-active': !query.demandType }" @click="set('demandType', '')">不限</span></div>
            <div class="sp-filter__opts">
              <span v-for="o in DEMAND_TYPE_OPTIONS" :key="o.value" class="sp-filter__opt" :class="{ 'is-active': query.demandType === o.value }" @click="set('demandType', query.demandType === o.value ? '' : o.value)">{{ o.label }}</span>
            </div>
          </div>
          <div class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><office-building /></el-icon>行业<span class="sp-filter__any" :class="{ 'is-active': !local.industry }" @click="setLocal('industry', '')">不限</span></div>
            <div class="sp-filter__opts">
              <span v-for="i in INDUSTRIES" :key="i.code" class="sp-filter__opt" :class="{ 'is-active': local.industry === i.code }" @click="setLocal('industry', local.industry === i.code ? '' : i.code)">{{ i.name }}</span>
            </div>
          </div>
          <div class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><alarm-clock /></el-icon>紧急度<span class="sp-filter__any" :class="{ 'is-active': !query.urgency }" @click="set('urgency', '')">不限</span></div>
            <div class="sp-filter__opts">
              <span v-for="o in URGENCY_OPTIONS" :key="o.value" class="sp-filter__opt" :class="{ 'is-active': query.urgency === o.value }" @click="set('urgency', query.urgency === o.value ? '' : o.value)">{{ o.label }}</span>
            </div>
          </div>
          <div class="sp-filter__group">
            <div class="sp-filter__title"><el-icon><flag /></el-icon>需求状态<span class="sp-filter__any" :class="{ 'is-active': !local.status }" @click="setLocal('status', '')">不限</span></div>
            <div class="sp-filter__opts">
              <span v-for="o in STATUS_OPTIONS" :key="o.value" class="sp-filter__opt" :class="{ 'is-active': local.status === o.value }" @click="setLocal('status', local.status === o.value ? '' : o.value)">{{ o.label }}</span>
            </div>
          </div>
        </div>
      </aside>

      <main class="list">
        <div class="sp-search-card">
          <div class="sp-search bar__search">
            <el-icon class="sp-search__icon"><search /></el-icon>
            <span class="sp-search__label">搜索想要的需求：</span>
            <el-input v-model="query.keyword" placeholder="需求名称、描述或提出方" clearable maxlength="50" @keyup.enter="search" @clear="search" />
            <el-button class="sp-search__btn" @click="search"><el-icon class="mr-1"><promotion /></el-icon>搜索</el-button>
          </div>
          <div class="publish">
            <el-button class="sp-btn-primary publish__btn" data-testid="demand-publish" @click="onPublish"><el-icon class="mr-1"><edit /></el-icon>发布需求</el-button>
            <a v-if="loggedIn" class="publish__mine" data-testid="demand-mine" @click="openMine">我的发布</a>
          </div>
        </div>

        <div class="sp-result-bar">
          <span class="sp-result-bar__total bar__total">共找到 <b>{{ shown.length === rows.length ? total : shown.length }}</b> 个结果</span>
          <div class="sp-result-bar__controls">
            <el-select :model-value="query.demandType || ''" placeholder="全部类型" @change="set('demandType', $event)">
              <el-option label="全部类型" value="" />
              <el-option v-for="o in DEMAND_TYPE_OPTIONS" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
            <el-select v-model="local.sort">
              <el-option v-for="o in SORTS" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
          </div>
        </div>

        <div v-loading="loading" class="list__grid-wrap">
          <portal-error v-if="error" :msg="error.msg" :slug="slug" />
          <div v-else-if="shown.length" class="sp-card-grid">
            <demand-card v-for="d in shown" :key="d.shelfId" :item="d" :slug="slug" />
          </div>
          <div v-else-if="!loading" class="sp-empty empty-tip">没有符合条件的需求，试试调整筛选条件</div>
        </div>
        <div v-if="total > 0 && total > pageSize" class="sp-pagination">
          <el-pagination v-model:current-page="pageNum" :page-size="pageSize" :total="total" layout="prev, pager, next, jumper" background @current-change="fetch()" />
        </div>
      </main>
    </div>

    <!-- F-15：未登录引导（文案风格同 join 的 .gate） -->
    <el-dialog v-model="gateVisible" title="发布需求" append-to-body destroy-on-close class="sp-dialog sp-dialog--sm sp-demand-gate">
      <div class="gate gate--dialog">
        <div class="gate__icon"><el-icon :size="36"><user /></el-icon></div>
        <div class="gate__title">发布需求需要先登录</div>
        <div class="gate__desc">登录后可填写需求信息并提交，由空间管理员审核通过后在需求大厅展示，数商将为您响应对接。</div>
      </div>
      <template #footer>
        <el-button @click="gateVisible = false">稍后再说</el-button>
        <el-button class="sp-btn-primary" @click="goLogin">去登录</el-button>
      </template>
    </el-dialog>

    <!-- F-15：我的发布（登录态） -->
    <el-dialog v-model="mineVisible" title="我的发布" append-to-body destroy-on-close class="sp-dialog sp-dialog--md sp-demand-mine">
      <div v-loading="mineLoading" class="mine">
        <template v-if="mine.length">
          <div v-for="m in mine" :key="m.demandId" class="mine__item">
            <div class="mine__head">
              <span class="mine__name" @click="m.shelfStatus === 'ON' && go(`demand/${m.demandId}`)" :class="{ 'is-link': m.shelfStatus === 'ON' }">{{ m.demandName }}</span>
              <span class="sp-status" :class="mineStatus(m).cls">{{ mineStatus(m).text }}</span>
            </div>
            <div class="mine__meta">
              <span>{{ m.demandNo }}</span>
              <span>{{ label(DEMAND_TYPE_LABEL, m.demandType) }}</span>
              <span>{{ fmtDate(m.publishTime || m.createTime) }}</span>
            </div>
            <div v-if="m.auditStatus === 'REJECTED' && m.auditRemark" class="mine__remark">驳回原因：{{ m.auditRemark }}</div>
          </div>
        </template>
        <div v-else-if="!mineLoading" class="sp-empty">您还没有在本空间发布过需求</div>
      </div>
      <template #footer>
        <el-button @click="mineVisible = false">关闭</el-button>
        <el-button class="sp-btn-primary" @click="mineVisible = false; onPublish()">发布新需求</el-button>
      </template>
    </el-dialog>

    <publish-demand-dialog ref="publishRef" :slug="slug" :industry-code="space?.industryCode" @success="onPublished" />
  </div>
</template>

<script setup lang="ts">
import { listMyPortalDemand, listPortalDemand } from '@sx2b/api/trustspace/portal';
import type { PortalDemandMineVo, PortalDemandQuery, PortalDemandVo } from '@sx2b/api/trustspace/portal/types';
import { INDUSTRIES } from '@sx2b/enums/trustspace';
import { getToken } from '@/utils/auth';
import { fmtDate } from '@sx2b/utils/trustspace/format';
import { usePortal } from '../components/usePortal';
import { redirectToUnifiedLogin } from '@sx2b/utils/trustspace/unifiedLogin';
import PortalError from '../components/PortalError.vue';
import DemandCard from '../components/DemandCard.vue';
import PublishDemandDialog from '../components/PublishDemandDialog.vue';
import { DEMAND_TYPE_LABEL, DEMAND_TYPE_OPTIONS, URGENCY_OPTIONS, label } from '../components/portalLabels';

type Q = Omit<PortalDemandQuery, 'pageNum' | 'pageSize'>;
const STATUS_OPTIONS = [
  { value: 'UNCLAIMED', label: '待响应' },
  { value: 'FOLLOWING', label: '对接中' },
  { value: 'CLOSED', label: '已关闭' }
];
const SORTS = [
  { value: 'default', label: '默认排序' },
  { value: 'new', label: '最新发布' },
  { value: 'hot', label: '响应最多' },
  { value: 'budget', label: '预算从高到低' }
];
const { slug, space, go, route, router, loading, error, load, visitColumn } = usePortal();
visitColumn('demand');
const pageSize = 10;
const pageNum = ref(1);
const total = ref(0);
const rows = ref<PortalDemandVo[]>([]);
const query = reactive<Q>({ demandType: '', urgency: '', keyword: '' });
/** 设计稿有而接口无的维度（行业 / 状态 / 排序）在当前页本地处理，不改接口 */
const local = reactive({ industry: '', status: '', sort: 'default' });

const shown = computed(() => {
  let list = rows.value.filter((d) => (!local.industry || d.industryCode === local.industry) && (!local.status || (d.demandStatus || 'UNCLAIMED') === local.status));
  if (local.sort === 'new') list = [...list].sort((a, b) => String(b.publishTime || '').localeCompare(String(a.publishTime || '')));
  if (local.sort === 'hot') list = [...list].sort((a, b) => (b.consultCount ?? 0) - (a.consultCount ?? 0));
  if (local.sort === 'budget') list = [...list].sort((a, b) => (b.budgetMax ?? b.budgetMin ?? 0) - (a.budgetMax ?? a.budgetMin ?? 0));
  return list;
});

const fetch = () =>
  load(async () => {
    const res = await listPortalDemand(slug.value, { ...query, pageNum: pageNum.value, pageSize });
    rows.value = res.rows || [];
    total.value = res.total || 0;
  });
const search = () => { pageNum.value = 1; fetch(); };
const set = <K extends keyof Q>(k: K, v: Q[K]) => { query[k] = v; search(); };
const setLocal = (k: 'industry' | 'status', v: string) => { local[k] = v; };
const reset = () => {
  Object.assign(query, { demandType: '', urgency: '', keyword: '' });
  Object.assign(local, { industry: '', status: '', sort: 'default' });
  search();
};
watch(slug, search, { immediate: true });

// ---------------- F-15 发布需求 / 我的发布 ----------------
const loggedIn = computed(() => !!getToken());
const gateVisible = ref(false);
const mineVisible = ref(false);
const mineLoading = ref(false);
const mine = ref<PortalDemandMineVo[]>([]);
const publishRef = ref<InstanceType<typeof PublishDemandDialog>>();
const goLogin = () => {
  void redirectToUnifiedLogin();
};
const onPublish = () => {
  if (!loggedIn.value) {
    gateVisible.value = true;
    return;
  }
  publishRef.value?.open();
};
const openMine = async () => {
  mineVisible.value = true;
  mineLoading.value = true;
  try {
    mine.value = (await listMyPortalDemand(slug.value)).data || [];
  } finally {
    mineLoading.value = false;
  }
};
const onPublished = () => openMine();
/** 状态映射：AUDITING+PENDING 审核中 / ON 已上架 / REJECTED 已驳回 / OFF 已下架 */
const mineStatus = (m: PortalDemandMineVo): { cls: string; text: string } => {
  if (m.auditStatus === 'REJECTED') return { cls: 'sp-status--closed', text: '已驳回' };
  if (m.shelfStatus === 'ON') return { cls: 'sp-status--done', text: '已上架' };
  if (m.shelfStatus === 'OFF') return { cls: 'sp-status--closed', text: '已下架' };
  return { cls: 'sp-status--doing', text: '审核中' };
};
</script>

<style lang="scss" scoped>
.list__grid-wrap {
  min-height: 320px;
}
/* F-15：搜索卡右侧「发布需求」+「我的发布」 */
.sp-search-card { display: flex; align-items: center; gap: 16px; .sp-search { flex: 1; min-width: 0; } }
.publish { display: flex; align-items: center; gap: 12px; white-space: nowrap;
  &__btn.el-button { height: 40px; padding: 0 20px; }
  &__mine { font-size: 13px; color: var(--sp-brand); cursor: pointer; &:hover { text-decoration: underline; } } }
@media (max-width: 768px) { .sp-search-card { flex-direction: column; align-items: stretch; } .publish { justify-content: flex-end; } }
</style>

<style lang="scss">
/* F-15 弹窗内容（append-to-body，非 scoped；仅限 .sp-demand-gate / .sp-demand-mine 作用域） */
.sp-demand-gate .gate--dialog { text-align: center; padding: 8px 0 4px;
  .gate__icon { width: 64px; height: 64px; margin: 0 auto 12px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--sp-brand-light); color: var(--sp-brand); }
  .gate__title { font-size: 17px; font-weight: 600; color: var(--sp-text); margin-bottom: 8px; }
  .gate__desc { font-size: 13px; line-height: 1.8; color: var(--sp-text-regular); } }
.sp-demand-mine .mine { min-height: 120px; max-height: 60vh; overflow: auto;
  &__item { padding: 12px 0; border-bottom: 1px dashed var(--sp-border-light); &:last-child { border-bottom: 0; } }
  &__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  &__name { font-size: 15px; font-weight: 600; color: var(--sp-text); &.is-link { cursor: pointer; &:hover { color: var(--sp-brand); } } }
  &__meta { margin-top: 6px; display: flex; gap: 16px; font-size: 12px; color: var(--sp-text-secondary); }
  &__remark { margin-top: 6px; font-size: 12px; color: var(--el-color-danger); } }
</style>
