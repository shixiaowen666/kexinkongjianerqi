<!--
  标题：      spaceAdmin/shelf/manage/index.vue
  功能：      P07 上架管理：资源 / 产品 / 需求 三页签；在架列表（状态筛选 / 关键字 / 排序）；「发起上架」候选检索弹窗（批量）；在架详情抽屉；
              发起下架（单条 / 批量）；导出上架清单；「我的申请」快捷查看本人上下架申请。卖方 / 服务商仅见本主体对象（后端数据权限）。
  说明：      数据来源 /trustspace/shelf/item/*、/trustspace/shelf/candidate/*、/trustspace/shelf/apply/*；需求页签为需求超市在架需求只读（上架需求由 W4 需求域发起）。
  说明（UI）：【阶段 2 UI】按墨刀 _materials/ui/modao/space/016_P07-上架管理.png 照抄 P06 样板骨架：ts-page → ts-page-head（右侧空间 ts-tag + 导出 / 发起上架）→
              单张 ts-card--tabs（页签 → 状态速览 stat-card → ts-filter 4 列 → 工具行「查询 重置 ｜ 发起下架 我的申请」+ 共 N 条 → ts-table 无 border → 分页）→ ts-tip-bar。
              列顺序对齐稿：名称 / 类型 / 归属空间 / 提供方 / 状态 / 上架时间 / 操作（详情 · 门户查看 · 下架申请）。在架详情 / 发起下架 / 我的申请均改为居中 ts-dialog。
              保留 .query-card / .table-card / .table-toolbar / .page-head / .stat-card 类名（AppMain 内滚 + e2e_w1_shelf.py）。
  当前版本：   3.0
  创建信息：   AI研发（W1） 2026-12-12
  修改记录：
    - 2026-12-13：阶段 2 UI 改版 R6（仅版式；接口 / 权限 / 校验不变）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">上架管理</div>
        <div class="ts-page-head__desc page-head__desc">已归属本空间的在架数据资源、数据产品与数据需求；支持发起上下架申请（需子空间运营审批）。</div>
      </div>
      <div class="ts-page-head__extra">
        <span v-if="space" class="ts-tag"><span class="dotc mr-1" :style="{ background: space.themeColor }" />{{ space.spaceName }}</span>
        <el-button v-if="tab !== 'DEMAND'" v-hasPermi="['ts:shelf:export']" @click="handleExport">导出上架清单</el-button>
        <el-button v-if="tab !== 'DEMAND'" v-hasPermi="['ts:shelf:add', 'ts:shelf:batchAdd']" type="primary" @click="picker.visible = true">+ 发起上架</el-button>
      </div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="tab" @tab-change="onTabChange">
        <el-tab-pane name="RESOURCE"><template #label>数据资源<span v-if="tab === 'RESOURCE' && total" class="ml-1">（{{ total }}）</span></template></el-tab-pane>
        <el-tab-pane name="PRODUCT"><template #label>数据产品<span v-if="tab === 'PRODUCT' && total" class="ml-1">（{{ total }}）</span></template></el-tab-pane>
        <el-tab-pane name="DEMAND"><template #label>数据需求<span v-if="tab === 'DEMAND' && dTotal" class="ml-1">（{{ dTotal }}）</span></template></el-tab-pane>
      </el-tabs>

      <!-- ============ 资源 / 产品 ============ -->
      <template v-if="tab !== 'DEMAND'">
        <!-- 状态速览（点击即按状态筛选；保留 .stat-card 类名） -->
        <div class="ts-stat-grid stat-row" style="--ts-stat-cols: 4">
          <div v-for="s in stats" :key="s.key" class="stat-card stat-card--clickable" :class="{ 'is-active': query.shelfStatusList?.length === 1 && query.shelfStatusList[0] === s.key }" @click="quickStatus(s.key)">
            <div class="stat-card__label">{{ s.label }}</div>
            <div class="stat-card__value">{{ s.value }}</div>
          </div>
          <div class="stat-card stat-card--clickable" :class="{ 'is-active': !query.shelfStatusList?.length }" @click="quickStatus('')">
            <div class="stat-card__label">全部</div>
            <div class="stat-card__value">{{ stats.reduce((a, s) => a + s.value, 0) }}</div>
          </div>
        </div>

        <div class="ts-filter query-card" style="--ts-filter-cols: 4">
          <div class="ts-filter__grid">
            <div class="ts-filter__row">
              <label class="ts-filter__label">关键字</label>
              <el-input v-model="query.keyword" placeholder="对象名称 / 编码" clearable maxlength="50" @keyup.enter="search" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">状态</label>
              <el-select v-model="query.shelfStatusList" multiple collapse-tags clearable placeholder="全部">
                <el-option v-for="s in ts_shelf_status.filter((x: DictDataOption) => x.value !== 'EXPIRED')" :key="s.value" :label="s.label" :value="s.value" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">上架时间</label>
              <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">归属空间</label>
              <el-input :model-value="space?.spaceName || '—'" disabled />
            </div>
          </div>
          <div class="ts-table-toolbar table-toolbar">
            <div class="ts-table-toolbar__left">
              <el-button type="primary" :loading="loading" @click="search">查询</el-button>
              <el-button @click="handleReset">重置</el-button>
              <el-divider direction="vertical" />
              <el-button v-hasPermi="['ts:shelf:offline']" :disabled="!selectedOn.length" :loading="batching" @click="handleBatchOff">
                发起下架<span v-if="selectedOn.length">（{{ selectedOn.length }}）</span>
              </el-button>
              <el-button @click="openMyApplies">我的申请</el-button>
            </div>
            <div class="ts-table-toolbar__right">共 {{ total }} 条</div>
          </div>
        </div>

        <el-table ref="tableRef" v-loading="loading" :data="rows" class="ts-table" row-key="itemId" @selection-change="onSelection" @sort-change="onSortChange">
          <el-table-column type="selection" width="44" :selectable="(row: TsShelfItemVo) => row.shelfStatus === 'ON'" />
          <el-table-column prop="objName" label="名称" min-width="220" sortable="custom">
            <template #default="{ row }">
              <el-link type="primary" :underline="false" class="ts-cell-title" @click="openDetail(row.itemId)">{{ row.objName }}</el-link>
              <span class="ts-cell-sub">{{ row.objCode }}<span v-if="row.productVersion"> · {{ row.productVersion }}</span></span>
            </template>
          </el-table-column>
          <el-table-column label="类型" width="90">
            <template #default="{ row }"><span class="ts-tag" :class="row.objType === 'PRODUCT' ? '' : 'ts-tag--grey'">{{ row.objType === 'PRODUCT' ? '产品' : '资源' }}</span></template>
          </el-table-column>
          <el-table-column label="归属空间" min-width="170">
            <template #default><span v-if="space"><span class="dotc mr-1" :style="{ background: space.themeColor }" />{{ space.spaceName }}</span><span v-else class="text-gray-400">—</span></template>
          </el-table-column>
          <el-table-column prop="subjectName" label="提供方" min-width="160" show-overflow-tooltip />
          <el-table-column prop="shelfStatus" label="状态" width="100" sortable="custom">
            <template #default="{ row }"><span :class="pillClass(row.shelfStatus)">{{ dictLabel(ts_shelf_status, row.shelfStatus) }}</span></template>
          </el-table-column>
          <el-table-column prop="shelfTime" label="上架时间" width="150" sortable="custom">
            <template #default="{ row }">{{ fmtTime(row.shelfTime) }}<span v-if="row.shelfUserName" class="ts-cell-sub">{{ row.shelfUserName }}</span></template>
          </el-table-column>
          <el-table-column label="操作" width="170" fixed="right">
            <template #default="{ row }">
              <div class="ts-ops">
                <el-button v-hasPermi="['ts:shelf:detail']" link type="primary" @click="openDetail(row.itemId)">详情</el-button>
                <el-button v-if="row.shelfStatus === 'ON' && portalHref(row)" link type="primary" @click="openPortal(row)">门户查看</el-button>
                <el-button v-if="row.shelfStatus === 'ON'" v-hasPermi="['ts:shelf:offline']" link type="danger" @click="handleOff(row)">下架申请</el-button>
                <el-button v-else-if="row.shelfStatus === 'AUDITING' && row.lastApplyId" link type="primary" @click="openApply(row.lastApplyId)">审批中</el-button>
                <el-button v-else-if="row.shelfStatus === 'OFF'" v-hasPermi="['ts:shelf:add']" link type="primary" @click="handleReOn(row)">重新上架</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
        <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
      </template>

      <!-- ============ 需求（需求超市在架需求，只读） ============ -->
      <template v-else>
        <div class="ts-filter query-card" style="--ts-filter-cols: 4">
          <div class="ts-filter__grid">
            <div class="ts-filter__row">
              <label class="ts-filter__label">关键字</label>
              <el-input v-model="dq.keyword" placeholder="需求名称 / 编号" clearable maxlength="50" @keyup.enter="dSearch" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">状态</label>
              <el-select v-model="dq.shelfStatusList" multiple collapse-tags clearable placeholder="全部">
                <el-option v-for="s in ts_shelf_status" :key="s.value" :label="s.label" :value="s.value" />
              </el-select>
            </div>
          </div>
          <div class="ts-table-toolbar table-toolbar">
            <div class="ts-table-toolbar__left">
              <el-button type="primary" :loading="dLoading" @click="dSearch">查询</el-button>
              <el-button @click="dReset">重置</el-button>
            </div>
            <div class="ts-table-toolbar__right">共 {{ dTotal }} 条</div>
          </div>
        </div>
        <el-table v-loading="dLoading" :data="dRows" class="ts-table" row-key="shelfId">
          <el-table-column prop="demandName" label="名称" min-width="220" show-overflow-tooltip>
            <template #default="{ row }"><span class="ts-cell-title">{{ row.demandName || `需求 #${row.demandId}` }}</span><span class="ts-cell-sub">{{ row.demandNo }}</span></template>
          </el-table-column>
          <el-table-column label="类型" width="90"><template #default><span class="ts-tag ts-tag--warning">需求</span></template></el-table-column>
          <el-table-column label="归属空间" min-width="170">
            <template #default><span v-if="space"><span class="dotc mr-1" :style="{ background: space.themeColor }" />{{ space.spaceName }}</span></template>
          </el-table-column>
          <el-table-column prop="proposerName" label="提出方" min-width="140" show-overflow-tooltip />
          <el-table-column prop="urgency" label="紧急度" width="90"><template #default="{ row }">{{ dictLabel(ts_urgency, row.urgency) }}</template></el-table-column>
          <el-table-column prop="shelfStatus" label="状态" width="100"><template #default="{ row }"><span :class="pillClass(row.shelfStatus)">{{ dictLabel(ts_shelf_status, row.shelfStatus) }}</span></template></el-table-column>
          <el-table-column prop="publishTime" label="上架时间" width="150"><template #default="{ row }">{{ fmtTime(row.publishTime) }}</template></el-table-column>
          <el-table-column prop="validUntil" label="有效期至" width="110" />
        </el-table>
        <pagination v-show="dTotal > 0" v-model:page="dPageNum" v-model:limit="dPageSize" :total="dTotal" @pagination="dLoad" />
      </template>
    </div>

    <div class="ts-tip-bar">
      <span>设计说明：列表为一期已上架对象叠加本空间在架状态过滤后的视图，页面本身无新表；<b>「审批中」复用上下架审批流程</b>；需求超市上架由需求域「需求库」发起，此处只读，审核在「上下架审批 · 数据需求」完成。</span>
    </div>

    <!-- 我的申请 -->
    <el-dialog v-model="mine.visible" class="ts-dialog ts-dialog--lg" title="我的上下架申请" align-center destroy-on-close>
      <el-table v-loading="mine.loading" :data="mine.rows" class="ts-table">
        <el-table-column prop="applyNo" label="申请编号" width="170" />
        <el-table-column prop="objName" label="对象" min-width="180" show-overflow-tooltip />
        <el-table-column prop="applyType" label="类型" width="80"><template #default="{ row }"><span class="ts-tag" :class="row.applyType === 'OFF' ? 'ts-tag--danger' : 'ts-tag--success'">{{ dictLabel(ts_apply_type, row.applyType) }}</span></template></el-table-column>
        <el-table-column prop="auditStatus" label="状态" width="100"><template #default="{ row }"><span :class="pillClass(row.auditStatus)">{{ row.auditStatus === 'WITHDRAWN' ? '已撤回' : dictLabel(ts_audit_status, row.auditStatus) }}</span></template></el-table-column>
        <el-table-column prop="applyTime" label="申请时间" width="150"><template #default="{ row }">{{ fmtTime(row.applyTime) }}</template></el-table-column>
        <el-table-column label="操作" width="80"><template #default="{ row }"><div class="ts-ops"><el-button link type="primary" @click="openApply(row.applyId)">详情</el-button></div></template></el-table-column>
      </el-table>
      <template #footer><el-button @click="mine.visible = false">关闭</el-button></template>
    </el-dialog>

    <candidate-picker-dialog v-model="picker.visible" :obj-type="tab === 'DEMAND' ? 'RESOURCE' : tab" @submitted="afterChange" />
    <item-detail-dialog v-model="detail.visible" :item-id="detail.id" @changed="afterChange" />
    <apply-detail-dialog v-model="applyDetail.visible" :apply-id="applyDetail.id" @changed="afterChange" />
    <shelf-off-dialog v-model="off.visible" :items="off.items" :saving="batching" @submit="doOff" />
  </div>
</template>

<script setup lang="ts" name="ShelfManage">
import { listDemandShelf, listShelfApply, listShelfItem, offShelfItem, SHELF_ITEM_EXPORT_URL, submitShelfApply } from '@/api/trustspace/shelf';
import type { TsDemandShelfQuery, TsDemandShelfVo, TsShelfApplyVo, TsShelfItemQuery, TsShelfItemVo } from '@/api/trustspace/shelf/types';
import { pillClass } from '@/enums/trustspace';
import { usePageList } from '@/hooks/trustspace';
import { useSpaceStore } from '@/store/modules/space';
import { fmtTime } from '@/utils/trustspace/format';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { TableInstance } from 'element-plus';
import ApplyDetailDialog from '../components/ApplyDetailDialog.vue';
import CandidatePickerDialog from '../components/CandidatePickerDialog.vue';
import ItemDetailDialog from '../components/ItemDetailDialog.vue';
import ShelfOffDialog from '../components/ShelfOffDialog.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_shelf_status, ts_apply_type, ts_audit_status, ts_urgency } = toRefs<any>(proxy?.useDict('ts_shelf_status', 'ts_apply_type', 'ts_audit_status', 'ts_urgency'));
const dictLabel = (dict: DictDataOption[] | undefined, v?: string | null) => dict?.find((o) => o.value === v)?.label ?? v ?? '—';
const route = useRoute();
const spaceStore = useSpaceStore();
const space = computed(() => spaceStore.currentSpace);
/** 门户详情路径：/space/{slug}/trade/{product|resource}/{objId}（slug 取空间 portalUrl 第二段） */
const portalHref = (row: TsShelfItemVo) => {
  const slug = (space.value?.portalUrl || '').split('/')[2];
  return slug ? `/space/${slug}/trade/${row.objType === 'PRODUCT' ? 'product' : 'resource'}/${row.objId}` : '';
};
const openPortal = (row: TsShelfItemVo) => { const h = portalHref(row); if (h) window.open(h, '_blank'); };

type Tab = 'RESOURCE' | 'PRODUCT' | 'DEMAND';
const tab = ref<Tab>('RESOURCE');
const tableRef = ref<TableInstance>();
const dateRange = ref<[string, string] | null>(null);

// ---------------------------------------------------------------- 在架列表
const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange, buildParams } = usePageList<TsShelfItemQuery, TsShelfItemVo>({
  fetcher: (q) => listShelfItem({ ...q, objType: tab.value === 'DEMAND' ? 'RESOURCE' : tab.value, shelfFrom: dateRange.value?.[0], shelfTo: dateRange.value?.[1] }),
  initialQuery: () => ({ keyword: '', shelfStatusList: [] }),
  sortable: ['shelfTime', 'objName', 'shelfStatus'],
  immediate: false
});
const handleReset = () => { dateRange.value = null; return reset(); };
const quickStatus = (s: string) => { query.shelfStatusList = s ? [s as 'ON'] : []; search(); };

const stats = ref<{ key: 'ON' | 'AUDITING' | 'OFF'; label: string; value: number }[]>([
  { key: 'ON', label: '在架', value: 0 }, { key: 'AUDITING', label: '审批中', value: 0 }, { key: 'OFF', label: '已下架', value: 0 }
]);
const refreshStats = async () => {
  if (tab.value === 'DEMAND') return;
  const objType = tab.value;
  const res = await Promise.all(stats.value.map((s) => listShelfItem({ pageNum: 1, pageSize: 1, objType, shelfStatusList: [s.key] })));
  res.forEach((r, i) => (stats.value[i].value = r.total || 0));
};

const selected = ref<TsShelfItemVo[]>([]);
const onSelection = (list: TsShelfItemVo[]) => { selected.value = list; };
const selectedOn = computed(() => selected.value.filter((r) => r.shelfStatus === 'ON'));
const batching = ref(false);

// 发起下架：单条 / 批量共用 ShelfOffDialog（原因可选 ≤300 字，校验不变）；逐条提交 PUT /shelf/item/{id}/off（后端无批量端点）
const off = reactive<{ visible: boolean; items: TsShelfItemVo[] }>({ visible: false, items: [] });
const handleOff = (row: TsShelfItemVo) => { off.items = [row]; off.visible = true; };
const handleBatchOff = () => { if (!selectedOn.value.length) return; off.items = [...selectedOn.value]; off.visible = true; };
const doOff = async (reason: string) => {
  const list = off.items;
  if (!list.length) return;
  batching.value = true;
  try {
    if (list.length === 1) {
      await offShelfItem(list[0].itemId, reason || undefined);
      ElMessage.success('下架申请已提交，待审批通过后生效');
    } else {
      // 单条失败不中断；结束后汇总成功 / 失败及原因
      const failed: { name: string; msg: string }[] = [];
      let okCnt = 0;
      for (const row of list) {
        try {
          await offShelfItem(row.itemId, reason || '批量下架');
          okCnt++;
        } catch (e: any) {
          failed.push({ name: row.objName, msg: (e && e.message) || (typeof e === 'string' ? e : '提交失败') });
        }
      }
      tableRef.value?.clearSelection();
      if (!failed.length) {
        ElMessage.success(`已提交 ${okCnt} 条下架申请`);
      } else {
        const lines = failed.map((f) => `<li><b>${f.name}</b>：${f.msg}</li>`).join('');
        await ElMessageBox.alert(
          `<div>成功 <b style="color:var(--el-color-success)">${okCnt}</b> 条，失败 <b style="color:var(--el-color-danger)">${failed.length}</b> 条：</div><ul style="margin:8px 0 0 18px;line-height:1.8">${lines}</ul>`,
          '批量下架结果', { dangerouslyUseHTMLString: true, confirmButtonText: '知道了', type: failed.length === list.length ? 'error' : 'warning' }
        ).catch(() => undefined);
      }
    }
    off.visible = false;
    await afterChange();
  } finally {
    batching.value = false;
  }
};
const handleReOn = async (row: TsShelfItemVo) => {
  let desc = '';
  try {
    desc = ((await ElMessageBox.prompt('请填写上架说明（可选，≤300 字）', `重新上架「${row.objName}」`, {
      inputType: 'textarea', confirmButtonText: '提交上架申请', cancelButtonText: '取消',
      inputValidator: (v: string) => (!v || v.length <= 300 ? true : '上架说明 ≤300 字')
    })) as { value: string }).value || '';
  } catch { return; }
  await submitShelfApply({ objType: row.objType, objIds: [row.objId], applyType: 'ON', shelfDesc: desc.trim() || undefined });
  ElMessage.success('上架申请已提交');
  afterChange();
};
const handleExport = () => {
  proxy?.download(SHELF_ITEM_EXPORT_URL, { ...buildParams(), objType: tab.value }, `上架清单_${tab.value}_${Date.now()}.xlsx`);
};

// ---------------------------------------------------------------- 需求（只读）
const { loading: dLoading, rows: dRows, total: dTotal, pageNum: dPageNum, pageSize: dPageSize, query: dq, load: dLoad, search: dSearch, reset: dReset } =
  usePageList<TsDemandShelfQuery, TsDemandShelfVo>({ fetcher: listDemandShelf, initialQuery: () => ({ keyword: '', shelfStatusList: [] }), immediate: false });

// ---------------------------------------------------------------- 我的申请 / 弹窗 / 抽屉
const mine = reactive<{ visible: boolean; loading: boolean; rows: TsShelfApplyVo[] }>({ visible: false, loading: false, rows: [] });
const openMyApplies = async () => {
  mine.visible = true;
  mine.loading = true;
  try {
    mine.rows = (await listShelfApply({ pageNum: 1, pageSize: 50, objType: tab.value === 'DEMAND' ? undefined : tab.value, mineOnly: true })).rows || [];
  } finally {
    mine.loading = false;
  }
};
const picker = reactive({ visible: false });
const detail = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const applyDetail = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const openDetail = (id: number | string) => { detail.id = id; detail.visible = true; };
const openApply = (id: number | string) => { applyDetail.id = id; applyDetail.visible = true; };

const onTabChange = () => (tab.value === 'DEMAND' ? dSearch() : Promise.all([search(), refreshStats()]));
const afterChange = async () => { await onTabChange(); };

watch(() => spaceStore.currentSpaceId, () => onTabChange());

onMounted(async () => {
  if (route.query.objType === 'PRODUCT' || route.query.objType === 'DEMAND') tab.value = route.query.objType;
  await onTabChange();
  if (route.query.itemId) openDetail(String(route.query.itemId));
  if (route.query.action === 'create' && tab.value !== 'DEMAND') picker.visible = true;
});
</script>

<style lang="scss" scoped>
.stat-row { margin-bottom: 16px; }
.stat-card.is-active { box-shadow: 0 0 0 2px var(--el-color-primary) inset; }
</style>
