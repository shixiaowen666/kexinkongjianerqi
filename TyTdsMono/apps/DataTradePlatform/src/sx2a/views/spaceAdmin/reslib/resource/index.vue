<!--
  标题：      spaceAdmin/reslib/resource/index.vue
  功能：      P08 数据资源目录：ts-filter（搜索 / 资源分类 / 数据形态 / 安全等级 / 数据量级 / 更新时间）+ 快捷页签（全部 / 高频使用 / 近期活跃）
              + ts-table（资源标识 / 名称 / 行业 / 形态 / 来源部门 / 更新频率 / 数据量级 / 安全等级 / 热度 / 操作）+ 分页 + 说明条；
              点「详情」在同页切换到 P09 二级页（ResourceDetail，「返回目录」回列表）。
  说明：      数据来源 GET /trustspace/reslib/resource/list（仅当前空间在架 ON 的一期资源，经 Gateway 读字段），X-Space-Id 自动附加；
              分类树 GET /trustspace/reslib/resource/categoryTree 转 el-cascader 选项。支持 ?resourceId= 直接打开详情。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-11
  修改记录：   2026-12-13 v2.1 架构师 F-7：目录只展示本空间在架对象；移除「仅看本空间已上架」开关与预置 / 便捷申请入口
               - 2026-12-14：R9 UA-07：页头空间徽标改共享 SpaceBadge 组件
               2026-12-14 v2.2 架构师 R8-C3 UA-13/14：更新频率并入量级列、ts-table--compact、快捷 Tab 改 ts-seg 分段切换
              2026-12-13 v3.0 架构师 阶段 C：按墨刀 space/017 改版（左树 + 卡片 → ts-filter + 快捷页签 + ts-table；详情抽屉 → 同页二级页）
-->
<template>
  <div class="ts-page list-page reslib-page">
    <!-- ================= P09 二级页 ================= -->
    <resource-detail v-if="view === 'detail'" :resource-id="detail.id" @back="backToList" />

    <!-- ================= P08 列表 ================= -->
    <template v-else>
      <div class="ts-page-head page-head">
        <div class="ts-page-head__main">
          <div class="ts-page-head__title page-head__title">数据资源目录</div>
          <div class="ts-page-head__desc page-head__desc">面向内部业务人员：本空间已上架的数据资源（数据集 / API / 文件）统一分类目录，支持关键字搜索与条件筛选，附热度辅助选型。</div>
        </div>
        <div class="ts-page-head__extra">
          <space-badge />
        </div>
      </div>

      <div class="ts-card table-card">
        <div class="ts-filter query-card" style="--ts-filter-cols: 4">
          <div class="ts-filter__grid">
            <div class="ts-filter__row">
              <label class="ts-filter__label">搜索</label>
              <el-input v-model="query.keyword" placeholder="资源名称 / 业务含义" clearable maxlength="50" @keyup.enter="search" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">资源分类</label>
              <el-cascader v-model="category" :options="categoryOptions" :props="{ checkStrictly: true, emitPath: true }" clearable placeholder="全部" @change="search" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">数据形态</label>
              <el-select v-model="query.types" multiple collapse-tags clearable placeholder="全部">
                <el-option v-for="d in ts_resource_type" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">安全等级</label>
              <el-select v-model="query.securityLevels" multiple collapse-tags clearable placeholder="全部">
                <el-option v-for="d in ts_security_level" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">数据量级</label>
              <el-select v-model="query.dataScale" clearable placeholder="全部">
                <el-option v-for="d in ts_data_scale" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">来源部门</label>
              <el-input v-model="query.sourceDept" placeholder="部门名称" clearable @keyup.enter="search" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">更新时间</label>
              <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" />
            </div>
          </div>
          <div class="ts-table-toolbar table-toolbar">
            <div class="ts-table-toolbar__left">
              <el-button type="primary" :loading="loading" @click="search">查询</el-button>
              <el-button @click="handleReset">重置</el-button>
              <el-divider direction="vertical" />
              <el-radio-group v-model="quick" class="ts-seg reslib-quick" @change="onQuickChange">
                <el-radio-button value="ALL">全部</el-radio-button>
                <el-radio-button value="HOT">高频使用</el-radio-button>
                <el-radio-button value="ACTIVE">近期活跃</el-radio-button>
              </el-radio-group>
            </div>
            <div class="ts-table-toolbar__right">
              共 {{ total }} 项
              <el-divider direction="vertical" />
              <span class="mr-1">排序</span>
              <el-select v-model="sortKey" size="small" style="width: 110px" @change="search">
                <el-option label="更新时间" value="updateTime" />
                <el-option label="访问量" value="visitCount" />
                <el-option label="名称" value="resourceName" />
              </el-select>
              <el-button class="ml-1" size="small" :icon="query.asc ? 'SortUp' : 'SortDown'" @click="toggleAsc" />
            </div>
          </div>
        </div>

        <!-- R8-C3 UA-13：ts-table--compact 副标单行；更新频率并入「数据量级」副标，列数 11 → 10 -->
        <el-table v-loading="loading" :data="rows" class="ts-table ts-table--compact" row-key="resourceId" @row-click="openDetail">
          <el-table-column prop="resourceCode" label="资源标识" width="150" show-overflow-tooltip />
          <el-table-column prop="resourceName" label="资源名称" min-width="220">
            <template #default="{ row }">
              <el-link type="primary" :underline="false" class="ts-cell-title" @click.stop="openDetail(row)">{{ row.resourceName }}</el-link>
              <span class="ts-cell-sub">{{ ellipsis(row.businessDesc, 40) || row.categoryL1 }}<template v-if="row.categoryL2"> · {{ row.categoryL2 }}</template></span>
            </template>
          </el-table-column>
          <el-table-column label="行业" width="100">
            <template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ industryOf(row.industryCode)?.name || row.categoryL1 || '—' }}</span></template>
          </el-table-column>
          <el-table-column label="形态" width="90">
            <template #default="{ row }"><span class="ts-tag">{{ dictLabel(ts_resource_type, row.resourceType) }}</span></template>
          </el-table-column>
          <el-table-column prop="sourceDept" label="来源部门" min-width="150" show-overflow-tooltip />
          <el-table-column label="数据量级 / 更新频率" min-width="130">
            <template #default="{ row }">
              <span class="ts-cell-nowrap">{{ row.dataScaleDesc || dictLabel(ts_data_scale, row.dataScale) || '—' }}</span>
              <span class="ts-cell-sub">{{ row.updateFreq ? dictLabel(ts_update_freq, row.updateFreq) + '更' : '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="安全等级" width="96">
            <template #default="{ row }"><span class="ts-tag" :class="secClass(row.securityLevel)">{{ dictLabel(ts_security_level, row.securityLevel) }}</span></template>
          </el-table-column>
          <el-table-column label="热度" width="120">
            <template #default="{ row }">
              <span v-if="row.visitCount >= HOT_THRESHOLD" class="ts-tag ts-tag--success">高频使用</span>
              <span v-else-if="row.visitCount > 0" class="text-gray-500">近期活跃</span>
              <span v-else class="text-gray-400">—</span>
              <span class="ts-cell-sub">近 30 天访问 {{ fmtCount(row.visitCount) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="updateTime" label="更新时间" width="116"><template #default="{ row }"><span class="ts-cell-nowrap">{{ fmtDate(row.updateTime) }}</span></template></el-table-column>
          <el-table-column label="操作" width="80" fixed="right">
            <template #default="{ row }">
              <div class="ts-ops"><el-button link type="primary" @click.stop="openDetail(row)">详情</el-button></div>
            </template>
          </el-table-column>
          <template #empty><div class="empty-tip">没有符合条件的资源</div></template>
        </el-table>
        <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" :page-sizes="[10, 20, 50]" @pagination="load" />
      </div>

      <div class="ts-tip-bar">
        <b>说明：</b>目录数据复用一期交易域 data_resource，热度由本空间近 30 天访问统计自动计算，不另建资源主数据；需新增上架对象请到「上架管理 · 上架申请」挑选候选。
      </div>
    </template>
  </div>
</template>

<script setup lang="ts" name="ReslibResource">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { getResourceCategoryTree, listResources } from '@sx2a/api/trustspace/reslib';
import type { CategoryNode, TsResourceCardVo, TsResourceQuery } from '@sx2a/api/trustspace/reslib/types';
import { industryOf } from '@sx2a/enums/trustspace';
import { usePageList } from '@sx2a/hooks/trustspace';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';
import { ellipsis, fmtCount, fmtDate } from '@sx2a/utils/trustspace/format';
import ResourceDetail from './detail.vue';
import SpaceBadge from '@sx2a/components/trustspace/SpaceBadge.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_resource_type, ts_security_level, ts_update_freq, ts_data_scale } = toRefs<any>(
  sx2aUseDict('ts_resource_type', 'ts_security_level', 'ts_update_freq', 'ts_data_scale')
);
const dictLabel = (dict: any[], v?: string) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const route = useRoute();
const spaceStore = useSpaceStore();
const space = computed(() => spaceStore.currentSpace);

/** 近 30 天访问达到该值视为「高频使用」（与门户热度口径一致：仅前端展示阈值） */
const HOT_THRESHOLD = 100;

const sortKey = ref<'updateTime' | 'visitCount' | 'resourceName'>('updateTime');
const dateRange = ref<[string, string] | null>(null);
const quick = ref<'ALL' | 'HOT' | 'ACTIVE'>('ALL');
const category = ref<string[]>([]);

const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset } = usePageList<TsResourceQuery, TsResourceCardVo>({
  fetcher: listResources,
  initialQuery: () => ({ keyword: '', types: [], securityLevels: [], dataScale: undefined, sourceDept: '', asc: false, orderBy: 'updateTime' }),
  pageSize: 10,
  immediate: false
});

const syncQuery = () => {
  query.orderBy = sortKey.value;
  query.categoryL1 = category.value?.[0];
  query.categoryL2 = category.value?.[1];
  if (quick.value === 'ACTIVE' && !dateRange.value) {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    query.updateFrom = d.toISOString().slice(0, 10);
    query.updateTo = undefined;
  } else {
    query.updateFrom = dateRange.value?.[0];
    query.updateTo = dateRange.value?.[1];
  }
};
const load = () => { syncQuery(); return rawLoad(); };
const search = () => { syncQuery(); return rawSearch(); };
const handleReset = () => {
  dateRange.value = null;
  sortKey.value = 'updateTime';
  quick.value = 'ALL';
  category.value = [];
  return reset();
};
const toggleAsc = () => { query.asc = !query.asc; search(); };
/** 快捷页签：高频使用 = 按访问量降序；近期活跃 = 近 30 天有更新、按更新时间降序 */
const onQuickChange = () => {
  if (quick.value === 'HOT') { sortKey.value = 'visitCount'; query.asc = false; }
  else { sortKey.value = 'updateTime'; query.asc = false; }
  search();
};

// ---- 分类（级联）
interface CascaderOpt { value: string; label: string; children?: CascaderOpt[] }
const categoryOptions = ref<CascaderOpt[]>([]);
const loadTree = async () => {
  const res = await getResourceCategoryTree();
  categoryOptions.value = (res.data || []).map((n: CategoryNode) => ({
    value: n.label,
    label: n.label,
    children: (n.children || []).length ? (n.children || []).map((c) => ({ value: c.label, label: c.label })) : undefined
  }));
};

// ---- 详情（同页二级页）
const view = ref<'list' | 'detail'>('list');
const detail = reactive<{ id?: number | string }>({});
const openDetail = (r: TsResourceCardVo) => { detail.id = r.resourceId; view.value = 'detail'; };
const backToList = () => { view.value = 'list'; };

const secClass = (lv?: string) => (lv === 'CORE' ? 'ts-tag--danger' : lv === 'SENSITIVE' ? 'ts-tag--warning' : lv === 'INTERNAL' ? '' : 'ts-tag--success');

onMounted(async () => {
  await Promise.all([loadTree(), load()]);
  // 支持从待办 / 其他页带 ?resourceId= 直接打开详情
  if (route.query.resourceId) {
    detail.id = String(route.query.resourceId);
    view.value = 'detail';
  }
});
</script>

<style lang="scss" scoped>
.ts-table :deep(.el-table__row) { cursor: pointer; }
</style>
