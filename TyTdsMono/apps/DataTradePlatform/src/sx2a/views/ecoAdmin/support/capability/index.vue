<!--
  标题：      ecoAdmin/support/capability/index.vue
  功能：      P06 能力资源库（生态管理端 · 支撑）—— 只读检索 + 详情弹窗 + 联系留痕
  说明：      内部能力 + 生态伙伴能力共表（ts_capability）；本页只读：来源页签 / 能力类型 / 场景标签筛选、表格（默认）/ 卡片列表、详情弹窗；
              「联系」按钮调 /trustspace/capability/query/{id}/contact 取明文并由后端 SensitiveLogService 留痕。
              登记 / 编辑 / 启停 走 W3 的能力写接口（spaceAdmin/eco/capability），本页不提供登记入口（墨刀 075 登记弹窗归 W3）。
              【阶段 2 UI】按墨刀 _materials/ui/modao/eco/073_P06-能力资源库.png / 074 生态伙伴能力库 / 076 能力详情：ts-page → ts-page-head → 单张 ts-card--tabs
              （页签「内部能力库 / 生态伙伴能力库」→ ts-filter 3 列 + 场景标签行 → 工具行 → 小标题「内部能力（交易所自身）」→ ts-table（内部：名称 / 类型 ts-tag / 服务内容 / 提供人；
              伙伴：名称 / 提供方 / 核心优势(场景标签) / 合作方式 / 联系）→ 分页）→ ts-tip-bar 设计说明；详情 el-drawer → ts-dialog--md.capability-detail-dialog。
              保留 .query-card / .table-card / .table-toolbar / .src-tabs / .el-tabs__item / .obj-card / .empty-tip（e2e_w4_demand.py 第 13 步：切卡片视图后计数）。
  当前版本：   3.1
  创建信息：   AI研发（W4） 2026-12-12
  修改记录：
    - 2026-12-13：R7 积木回收：场景标签云 → ts-tag-cloud
    - 2026-12-14：R8-C3 UA-30：场景标签云并入工具栏左侧、视图切换改 ts-seg、服务内容列缩窄 200
    - 2026-12-13：UI 改版 R6（双卡 → 单卡骨架；默认表格；详情抽屉 → 居中弹窗；el-tag → ts-tag；页签去「全部能力」改两页签对齐稿，另保留「全部」在筛选内）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">能力资源库</div>
        <div class="ts-page-head__desc page-head__desc">梳理交易所内部能力与生态伙伴服务能力，目录化管理，供业务人员按项目需要快速检索与参考。</div>
      </div>
      <div class="ts-page-head__extra">
        <el-tooltip content="能力登记 / 编辑在「行业空间端 › 生态 › 能力目录」由运营维护，本页为只读检索" placement="bottom">
          <span class="ts-tag ts-tag--grey">只读检索 · 登记入口见生态能力目录</span>
        </el-tooltip>
      </div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="sourceTab" class="src-tabs" @tab-change="search">
        <el-tab-pane label="内部能力库" name="INTERNAL" />
        <el-tab-pane label="生态伙伴能力库" name="PARTNER" />
        <el-tab-pane label="全部能力" name="" />
      </el-tabs>

      <div class="ts-filter query-card" style="--ts-filter-cols: 3">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">搜索能力名称 / 关键词</label>
            <el-input v-model="query.keyword" placeholder="能力名称 / 编号 / 服务内容 / 提供方" clearable maxlength="50" @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">能力类型</label>
            <el-select v-model="query.capabilityTypes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_capability_type" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">含停用</label>
            <div class="ts-filter__switch"><el-switch v-model="includeInactive" @change="search" /><span>默认仅显示启用中的能力</span></div>
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">搜索</el-button>
            <el-button @click="handleReset">重置</el-button>
            <el-divider direction="vertical" />
            <el-radio-group v-model="view" class="ts-seg ts-seg--sm">
              <el-radio-button value="table">表格</el-radio-button>
              <el-radio-button value="card">卡片</el-radio-button>
            </el-radio-group>
            <!-- R8-C3 UA-30：场景标签云并入工具栏左侧（积木 ts-tag-cloud；保留 .tag-cloud 语义类） -->
            <template v-if="tagCloud.length">
              <el-divider direction="vertical" />
              <div class="tag-cloud ts-tag-cloud">
                <span class="ts-filter__label">场景标签</span>
                <span v-for="t in tagCloud" :key="t.tag" class="ts-tag ts-tag--grey tag-cloud__item" :class="{ 'is-active': selectedTags.includes(t.tag) }" @click="toggleTag(t.tag)">{{ t.tag }}<span class="ts-tag-cloud__count">{{ t.count }}</span></span>
              </div>
            </template>
          </div>
          <div class="ts-table-toolbar__right">共 {{ total }} 项</div>
        </div>
      </div>

      <div class="ts-section-title section-title">{{ sectionTitle }}</div>

      <div v-loading="loading">
        <div v-if="!rows.length && !loading" class="ts-empty empty-tip">没有符合条件的能力</div>

        <!-- 表格（墨刀 073 内部 / 074 伙伴） -->
        <el-table v-else-if="view === 'table'" :data="rows" class="ts-table" @sort-change="onSortChange">
          <el-table-column prop="capabilityName" label="能力名称" min-width="200" sortable="custom">
            <template #default="{ row }">
              <b class="link ts-cell-title" @click="openDetail(row)">{{ row.capabilityName }}</b>
              <span class="ts-cell-sub">{{ row.capabilityNo }}<span v-if="row.status === '1'" class="ts-tag ts-tag--grey ml-1">停用</span></span>
            </template>
          </el-table-column>
          <el-table-column v-if="sourceTab === ''" label="来源" width="90">
            <template #default="{ row }"><span class="ts-tag" :class="row.capSource === 'INTERNAL' ? '' : 'ts-tag--success'">{{ row.capSource === 'INTERNAL' ? '内部' : '伙伴' }}</span></template>
          </el-table-column>
          <el-table-column v-if="sourceTab !== 'PARTNER'" label="能力类型" width="130" prop="capabilityType" sortable="custom">
            <template #default="{ row }"><span class="ts-tag">{{ dictLabel(ts_capability_type, row.capabilityType) }}</span></template>
          </el-table-column>
          <el-table-column v-if="sourceTab === 'PARTNER'" label="提供方" min-width="160" show-overflow-tooltip>
            <template #default="{ row }">{{ row.partnerName || row.providerNames || '—' }}</template>
          </el-table-column>
          <el-table-column :label="sourceTab === 'PARTNER' ? '核心优势' : '服务内容'" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">{{ row.serviceContent || '—' }}</template>
          </el-table-column>
          <el-table-column label="场景标签" min-width="160">
            <template #default="{ row }"><template v-if="row.sceneTags"><span v-for="t in splitTags(row.sceneTags)" :key="t" class="ts-tag ts-tag--grey mr-1">{{ t }}</span></template><span v-else class="text-gray-400">—</span></template>
          </el-table-column>
          <el-table-column v-if="sourceTab !== 'PARTNER'" label="提供人" min-width="150" show-overflow-tooltip>
            <template #default="{ row }">{{ row.capSource === 'INTERNAL' ? [row.providerDept, row.providerNames].filter(Boolean).join(' · ') || '—' : row.partnerName || row.providerNames || '—' }}</template>
          </el-table-column>
          <el-table-column v-else label="合作方式" width="120">
            <template #default="{ row }">{{ row.remark || '项目制' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <div class="ts-ops">
                <el-button link type="primary" @click="openDetail(row)">详情</el-button>
                <el-button v-hasPermi="['ts:capability:viewContact']" link type="primary" @click="doContact(row)">联系</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>

        <!-- 卡片（保留 .obj-card 视图；e2e 第 13 步使用） -->
        <div v-else class="card-grid">
          <div v-for="row in rows" :key="row.capabilityId" class="obj-card" @click="openDetail(row)">
            <div class="obj-card__title">
              <span class="ts-tag" :class="row.capSource === 'INTERNAL' ? '' : 'ts-tag--success'">{{ row.capSource === 'INTERNAL' ? '内部' : '伙伴' }}</span>
              <span class="flex-1 truncate">{{ row.capabilityName }}</span>
              <span v-if="row.status === '1'" class="ts-tag ts-tag--grey">停用</span>
            </div>
            <div class="obj-card__desc">{{ row.serviceContent }}</div>
            <div class="obj-card__meta">
              <span>{{ dictLabel(ts_capability_type, row.capabilityType) }}</span>
              <span>{{ row.capSource === 'INTERNAL' ? row.providerDept || row.providerNames : row.partnerName || row.providerNames }}</span>
              <span>{{ row.capabilityNo }}</span>
            </div>
            <div v-if="row.sceneTags" class="flex flex-wrap gap-1">
              <span v-for="t in splitTags(row.sceneTags)" :key="t" class="ts-tag ts-tag--grey">{{ t }}</span>
            </div>
            <div class="obj-card__foot">
              <span>{{ row.contactPhone || '—' }}</span>
              <span class="ts-ops" @click.stop>
                <el-button link type="primary" @click="openDetail(row)">详情</el-button>
                <el-button v-hasPermi="['ts:capability:viewContact']" link type="primary" @click="doContact(row)">联系</el-button>
              </span>
            </div>
          </div>
        </div>
      </div>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" :page-sizes="[12, 24, 48]" @pagination="load" />
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      <span>设计说明：<b>ts_capability</b> 一张表统一承载内部 / 生态能力（cap_source 区分）；生态能力的提供方 = 生态主体档案引用，与「生态能力目录」同源，避免两套数据。字段：名称 / 类型 / 服务内容 / 提供人（内部）或提供方（生态）/ 场景标签 / 合作方式。</span>
    </div>

    <!-- 能力详情（墨刀 076） -->
    <el-dialog v-model="detail.visible" class="ts-dialog ts-dialog--md capability-detail-dialog" align-center destroy-on-close append-to-body>
      <template #header><span class="el-dialog__title">能力详情<span v-if="detail.data" class="text-gray-400 font-normal"> · {{ detail.data.capabilityName }}</span></span></template>
      <div v-loading="detail.loading">
        <template v-if="detail.data">
          <div class="ts-desc">
            <div class="ts-desc__item"><div class="ts-desc__label">能力名称</div><div class="ts-desc__value"><b>{{ detail.data.capabilityName }}</b><span v-if="detail.data.status === '1'" class="ts-tag ts-tag--grey ml-1">停用</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">能力类型</div><div class="ts-desc__value"><span class="ts-tag">{{ dictLabel(ts_capability_type, detail.data.capabilityType) }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">能力归属</div><div class="ts-desc__value"><span class="ts-tag" :class="detail.data.capSource === 'INTERNAL' ? '' : 'ts-tag--success'">{{ detail.data.capSource === 'INTERNAL' ? '内部能力（交易所自身）' : '生态伙伴能力' }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">能力编号</div><div class="ts-desc__value">{{ detail.data.capabilityNo }}</div></div>
            <div v-if="detail.data.capSource === 'PARTNER'" class="ts-desc__item"><div class="ts-desc__label">提供方</div><div class="ts-desc__value">{{ detail.data.partnerName || detail.data.providerNames || '—' }}</div></div>
            <div v-else class="ts-desc__item"><div class="ts-desc__label">提供部门</div><div class="ts-desc__value">{{ detail.data.providerDept || '—' }}</div></div>
            <div class="ts-desc__item">
              <div class="ts-desc__label">提供人</div>
              <div class="ts-desc__value">
                <template v-if="detail.data.providers?.length"><span v-for="p in detail.data.providers" :key="p.userId" class="ts-tag ts-tag--grey mr-1">{{ p.userName }}<span v-if="p.deptName" class="text-gray-400">（{{ p.deptName }}）</span></span></template>
                <span v-else>{{ detail.data.providerNames || '—' }}</span>
              </div>
            </div>
            <div class="ts-desc__item"><div class="ts-desc__label">合作方式</div><div class="ts-desc__value">{{ detail.data.remark || (detail.data.capSource === 'INTERNAL' ? '内部免费支援' : '项目制') }}</div></div>
            <div class="ts-desc__item">
              <div class="ts-desc__label">联系电话</div>
              <div class="ts-desc__value">
                <span>{{ detail.plainPhone || detail.data.contactPhone || '—' }}</span>
                <el-button v-if="detail.data.contactPhone && !detail.plainPhone" v-hasPermi="['ts:capability:viewContact']" link type="primary" size="small" class="ml-2" @click="doContact(detail.data, true)">查看明文</el-button>
              </div>
            </div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">场景标签</div><div class="ts-desc__value"><template v-if="detail.data.sceneTags"><span v-for="t in splitTags(detail.data.sceneTags)" :key="t" class="ts-tag ts-tag--grey mr-1">{{ t }}</span></template><span v-else>—</span></div></div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">服务内容</div><div class="ts-desc__value pre-wrap">{{ detail.data.serviceContent || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">登记时间</div><div class="ts-desc__value">{{ fmtTime(detail.data.createTime) }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">更新时间</div><div class="ts-desc__value">{{ fmtTime(detail.data.updateTime) }}</div></div>
          </div>
        </template>
      </div>
      <template #footer>
        <el-button @click="detail.visible = false">关闭</el-button>
        <el-button v-if="detail.data" v-hasPermi="['ts:capability:viewContact']" type="primary" @click="doContact(detail.data!, true)">联系提供方</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="SupportCapability">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { getCapability, getCapabilityContact, getCapabilitySceneTags, listCapabilities } from '@sx2a/api/trustspace/capabilityQuery';
import type { CapSource, SceneTagItem, TsCapabilityQuery, TsCapabilityViewVo } from '@sx2a/api/trustspace/capabilityQuery/types';
import { usePageList } from '@sx2a/hooks/trustspace';
import { fmtTime } from '@sx2a/utils/trustspace/format';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_capability_type } = toRefs<any>(sx2aUseDict('ts_capability_type'));
const dictLabel = (dict: any[], v?: string) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const splitTags = (t?: string) => (t || '').split(/[,，;；\s]+/).filter(Boolean).slice(0, 5);
const route = useRoute();

const sourceTab = ref<CapSource | ''>('INTERNAL');
const includeInactive = ref(false);
const selectedTags = ref<string[]>([]);
const view = ref<'card' | 'table'>('table');
const sectionTitle = computed(() => (sourceTab.value === 'INTERNAL' ? '内部能力（交易所自身）' : sourceTab.value === 'PARTNER' ? '生态伙伴能力（摘自生态能力目录）' : '全部能力'));

const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset, onSortChange } = usePageList<TsCapabilityQuery, TsCapabilityViewVo>({
  fetcher: listCapabilities,
  initialQuery: () => ({ keyword: '', capabilityTypes: [], sceneTags: [], capSource: 'INTERNAL', activeOnly: true }),
  sortable: ['capabilityName', 'capabilityType', 'updateTime', 'createTime'],
  pageSize: 12,
  immediate: false
});
const sync = () => {
  query.capSource = sourceTab.value || undefined;
  query.sceneTags = [...selectedTags.value];
  query.activeOnly = !includeInactive.value;
};
const load = () => { sync(); return rawLoad(); };
const search = () => { sync(); return rawSearch(); };
const handleReset = () => { includeInactive.value = false; selectedTags.value = []; sync(); return reset().then(() => { sync(); return rawSearch(); }); };
const toggleTag = (t: string) => {
  selectedTags.value = selectedTags.value.includes(t) ? selectedTags.value.filter((x) => x !== t) : [...selectedTags.value, t];
  search();
};

const tagCloud = ref<SceneTagItem[]>([]);
const loadTags = async () => {
  try { tagCloud.value = (await getCapabilitySceneTags()).data || []; } catch { tagCloud.value = []; }
};

// ---------------------------------------------------------------- 详情 / 联系
const detail = reactive<{ visible: boolean; loading: boolean; data?: TsCapabilityViewVo; plainPhone: string }>({ visible: false, loading: false, plainPhone: '' });
const openDetail = async (row: TsCapabilityViewVo) => {
  detail.visible = true;
  detail.loading = true;
  detail.plainPhone = '';
  try { detail.data = (await getCapability(row.capabilityId)).data; } finally { detail.loading = false; }
};
/** 联系：取明文（后端留痕）并以消息框展示 */
const doContact = async (row: TsCapabilityViewVo, inDialog = false) => {
  const phone = (await getCapabilityContact(row.capabilityId)).data;
  if (inDialog) detail.plainPhone = phone;
  const who = row.capSource === 'INTERNAL' ? row.providerNames || row.providerDept : row.partnerName || row.providerNames;
  ElMessageBox.alert(`<div style="line-height:1.9"><b>${row.capabilityName}</b><br/>提供方：${who || '—'}<br/>联系电话：<b style="font-size:16px">${phone}</b><br/><span style="color:var(--el-text-color-secondary);font-size:12px">本次查看已留痕</span></div>`,
    '联系提供方', { dangerouslyUseHTMLString: true, confirmButtonText: '知道了' }).catch(() => undefined);
};

onMounted(async () => {
  if (route.query.capSource !== undefined) sourceTab.value = String(route.query.capSource) as CapSource | '';
  await Promise.all([load(), loadTags()]);
  if (route.query.capabilityId) openDetail({ capabilityId: String(route.query.capabilityId) } as TsCapabilityViewVo);
});
</script>

<style lang="scss" scoped>
.ts-filter__switch { display: flex; align-items: center; gap: 8px; height: 32px; font-size: 12px; color: var(--el-text-color-secondary); }
// R7 积木回收：标签项 / 计数 → ts-tag-cloud（本地 __item / __cnt 样式已删，仅保留行布局）
// R8-C3 UA-30：标签云并入 toolbar 左区，仅保留标签文字间距
.tag-cloud { align-items: center; .ts-filter__label { margin-right: 2px; } }
.section-title { margin: 4px 0 8px; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pre-wrap { white-space: pre-wrap; word-break: break-word; line-height: 1.7; }
.font-normal { font-weight: 400; }
.obj-card__foot .ts-ops { gap: 8px; }
</style>
