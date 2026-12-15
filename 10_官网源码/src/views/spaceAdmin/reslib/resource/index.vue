<!--
  标题：      spaceAdmin/reslib/resource/index.vue
  功能：      P08 数据资源目录：左侧分类树 + 顶部检索/筛选 + 卡片分页（12/24/48）+ 排序（访问量/更新时间/名称）；
              卡片显示二期叠加字段（近 30 天访问量 / 本空间在架状态）；点击进入 P09 详情；管理员可直接「预置到本空间」。
  说明：      数据来源 GET /trustspace/reslib/resource/list（一期资源经 Gateway），X-Space-Id 自动附加。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-11
-->
<template>
  <div class="list-page p-4">
    <div class="page-head">
      <div>
        <div class="page-head__title">数据资源目录</div>
        <div class="page-head__desc">检索一期已上架数据资源，查看详情、便捷申请，或预置到当前空间（进入上架审批）。</div>
      </div>
      <el-checkbox v-model="query.onShelfOnly" border @change="search">仅看本空间已上架</el-checkbox>
    </div>

    <el-row :gutter="16">
      <!-- 分类树 -->
      <el-col :xs="24" :md="5">
        <el-card shadow="never" class="table-card tree-card">
          <div class="table-toolbar"><b>资源分类</b><span class="flex-1" /><el-button link size="small" @click="clearCategory">全部</el-button></div>
          <el-tree ref="treeRef" :data="tree" node-key="key" :props="{ label: 'label', children: 'children' }" highlight-current default-expand-all :expand-on-click-node="false" @node-click="onNodeClick" />
        </el-card>
      </el-col>

      <el-col :xs="24" :md="19">
        <!-- 筛选 -->
        <el-card shadow="never" class="query-card mb-4">
          <el-form :model="query" inline label-width="80px" @submit.prevent="search">
            <el-form-item label="关键字"><el-input v-model="query.keyword" placeholder="资源名称 / 业务含义" clearable maxlength="50" style="width: 220px" @keyup.enter="search" /></el-form-item>
            <el-form-item label="资源类型">
              <el-select v-model="query.types" multiple collapse-tags clearable placeholder="全部" style="width: 180px">
                <el-option v-for="d in ts_resource_type" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="安全等级">
              <el-select v-model="query.securityLevels" multiple collapse-tags clearable placeholder="全部" style="width: 180px">
                <el-option v-for="d in ts_security_level" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="数据量级">
              <el-select v-model="query.dataScale" clearable placeholder="全部" style="width: 140px">
                <el-option v-for="d in ts_data_scale" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="来源部门"><el-input v-model="query.sourceDept" placeholder="部门名称" clearable style="width: 160px" @keyup.enter="search" /></el-form-item>
            <el-form-item label="更新时间">
              <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" style="width: 240px" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" icon="Search" :loading="loading" @click="search">查询</el-button>
              <el-button icon="Refresh" @click="handleReset">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>

        <!-- 列表 -->
        <el-card shadow="never" class="table-card">
          <div class="table-toolbar">
            <b>共 {{ total }} 项</b>
            <span class="flex-1" />
            <span class="text-xs text-gray-400 mr-2">排序</span>
            <el-radio-group v-model="sortKey" size="small" @change="search">
              <el-radio-button value="updateTime">更新时间</el-radio-button>
              <el-radio-button value="visitCount">访问量</el-radio-button>
              <el-radio-button value="resourceName">名称</el-radio-button>
            </el-radio-group>
            <el-button class="ml-2" size="small" :icon="query.asc ? 'SortUp' : 'SortDown'" @click="toggleAsc" />
          </div>

          <div v-loading="loading" class="card-grid" style="min-height: 240px">
            <div v-for="r in rows" :key="r.resourceId" class="obj-card" @click="openDetail(r)">
              <div class="obj-card__title">
                <el-tag size="small" effect="plain">{{ dictLabel(ts_resource_type, r.resourceType) }}</el-tag>
                <span class="truncate">{{ r.resourceName }}</span>
              </div>
              <div class="obj-card__desc">{{ r.businessDesc || '—' }}</div>
              <div class="obj-card__meta">
                <span>{{ r.categoryL1 }}<template v-if="r.categoryL2"> / {{ r.categoryL2 }}</template></span>
                <span>{{ r.sourceDept }}</span>
                <span>{{ dictLabel(ts_update_freq, r.updateFreq) }}更新</span>
                <span>{{ r.dataScaleDesc || dictLabel(ts_data_scale, r.dataScale) }}</span>
              </div>
              <div class="obj-card__foot">
                <span class="flex items-center gap-2">
                  <el-tag size="small" :type="secType(r.securityLevel)">{{ dictLabel(ts_security_level, r.securityLevel) }}</el-tag>
                  <span v-if="r.spaceShelfStatus" :class="pillClass(r.spaceShelfStatus)">{{ shelfLabel(r.spaceShelfStatus) }}</span>
                </span>
                <span>近 30 天访问 {{ fmtCount(r.visitCount) }} · {{ fmtDate(r.updateTime) }}</span>
              </div>
            </div>
            <div v-if="!loading && !rows.length" class="empty-tip" style="grid-column: 1 / -1">没有符合条件的资源</div>
          </div>

          <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" :page-sizes="[12, 24, 48]" @pagination="load" />
        </el-card>
      </el-col>
    </el-row>

    <resource-detail-drawer v-model="detail.visible" :resource-id="detail.id" @changed="load" />
  </div>
</template>

<script setup lang="ts" name="ReslibResource">
import { getResourceCategoryTree, listResources } from '@/api/trustspace/reslib';
import type { CategoryNode, TsResourceCardVo, TsResourceQuery } from '@/api/trustspace/reslib/types';
import { pillClass } from '@/enums/trustspace';
import { usePageList } from '@/hooks/trustspace';
import { fmtCount, fmtDate } from '@/utils/trustspace/format';
import ResourceDetailDrawer from './detail.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_resource_type, ts_security_level, ts_update_freq, ts_data_scale } = toRefs<any>(
  proxy?.useDict('ts_resource_type', 'ts_security_level', 'ts_update_freq', 'ts_data_scale')
);
const dictLabel = (dict: any[], v?: string) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const route = useRoute();

const sortKey = ref<'updateTime' | 'visitCount' | 'resourceName'>('updateTime');
const dateRange = ref<[string, string] | null>(null);

const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset } = usePageList<TsResourceQuery, TsResourceCardVo>({
  fetcher: listResources,
  initialQuery: () => ({ keyword: '', types: [], securityLevels: [], dataScale: undefined, sourceDept: '', onShelfOnly: false, asc: false, orderBy: 'updateTime' }),
  pageSize: 12,
  immediate: false
});

const syncQuery = () => {
  query.orderBy = sortKey.value;
  query.updateFrom = dateRange.value?.[0];
  query.updateTo = dateRange.value?.[1];
};
const load = () => {
  syncQuery();
  return rawLoad();
};
const search = () => {
  syncQuery();
  return rawSearch();
};
const handleReset = () => {
  dateRange.value = null;
  sortKey.value = 'updateTime';
  treeRef.value?.setCurrentKey(undefined as any);
  return reset();
};
const toggleAsc = () => {
  query.asc = !query.asc;
  search();
};

// ---- 分类树
interface TreeNode { key: string; label: string; l1: string; l2?: string; children?: TreeNode[] }
const treeRef = ref();
const tree = ref<TreeNode[]>([]);
const loadTree = async () => {
  const res = await getResourceCategoryTree();
  tree.value = (res.data || []).map((n: CategoryNode) => ({
    key: n.label,
    label: n.label,
    l1: n.label,
    children: (n.children || []).map((c) => ({ key: `${n.label}/${c.label}`, label: c.label, l1: n.label, l2: c.label }))
  }));
};
const onNodeClick = (n: TreeNode) => {
  query.categoryL1 = n.l1;
  query.categoryL2 = n.l2;
  search();
};
const clearCategory = () => {
  query.categoryL1 = undefined;
  query.categoryL2 = undefined;
  treeRef.value?.setCurrentKey(undefined as any);
  search();
};

// ---- 详情
const detail = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const openDetail = (r: TsResourceCardVo) => {
  detail.id = r.resourceId;
  detail.visible = true;
};

const secType = (lv?: string) => (lv === 'CORE' ? 'danger' : lv === 'SENSITIVE' ? 'warning' : lv === 'INTERNAL' ? 'info' : 'success');
const shelfLabel = (s?: string | null) => ({ ON: '本空间在架', OFF: '已下架', AUDITING: '上架审批中' } as Record<string, string>)[s || ''] || '';

onMounted(async () => {
  await Promise.all([loadTree(), load()]);
  // 支持从待办 / 其他页带 ?resourceId= 直接打开详情
  if (route.query.resourceId) {
    detail.id = String(route.query.resourceId);
    detail.visible = true;
  }
});
</script>

<style lang="scss" scoped>
.tree-card { min-height: 480px; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
