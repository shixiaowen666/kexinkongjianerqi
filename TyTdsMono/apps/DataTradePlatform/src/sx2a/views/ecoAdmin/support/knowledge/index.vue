<!--
  标题：      ecoAdmin/support/knowledge/index.vue
  功能：      P07 知识体系支撑（生态管理端 · 支撑）—— 左 9 栏目知识树 + 右列表 + 富文本编辑弹窗（Editor）+ 详情弹窗 / 详情二级页
  说明：      置顶 ≤3（后端拦截，前端超出时提示）；阅读量 = 打开详情时后端 +1；他人草稿不可见；
              P08/P09 政策法规详情为 column=POLICY 的详情页路由 /sx2/eco-management/support/knowledge/:id（detail.vue 页面态）。
              URL ?columnCode= 预选栏目，?knowledgeId= 直开详情，?action=create 直开发布。
              【阶段 2 UI】按墨刀 _materials/ui/modao/eco/086_P07-知识体系支撑.png + 078–085 知识树切换：ts-page → ts-page-head（右「+ 发布知识」）
              → 全文检索行（ts-card 内：输入 + 搜索 ｜ 右侧提示）→ ts-two-col.knowledge-cols（左窄 ts-card 知识树 9 栏目 + 「N 篇」计数；右 ts-card 列表：
              标题 / 分类 ts-tag / 作者·部门 / 发布时间 / 标签 / 操作「阅读 下载」）→ 底部 ts-tip-bar 设计说明。八类切换只换右侧列表。
              保留 .query-card / .table-card / .table-toolbar / .col-tree__item / .el-table__row / b.link（e2e_w4_demand.py 第 12 步）。
  当前版本：   3.1
  创建信息：   AI研发（W4） 2026-12-12
  修改记录：
    - 2026-12-14：R10 UA-31：搜索行改左对齐 ts-filter 单行
    - 2026-12-13：UI 改版 R6（el-row 5/19 → ts-two-col 左窄右宽；双卡 → 单卡；el-tag → ts-tag / status-pill；操作列 ≤3）
    - 2026-12-13：R7 积木回收：.knowledge-cols 本地网格列 → ts-two-col--aside-left
    - 2026-12-14：R8 收尾 UA-31（部分）：LIKE 实现说明标签标记 ts-tip-bar--dev（交付版隐藏）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">知识体系支撑</div>
        <div class="ts-page-head__desc page-head__desc">九类知识统一管理：行业知识库、行业案例库、公司百科、业务指导、资源支撑、行业动态、专题培训、政策法规库、营销素材与工具库。支持全文检索与分类浏览。</div>
      </div>
      <div class="ts-page-head__extra">
        <el-button v-hasPermi="['ts:knowledge:add']" type="primary" @click="openForm()">+ 发布知识</el-button>
      </div>
    </div>

    <div class="ts-card table-card knowledge-card">
      <!-- 全文检索行（墨刀 086） -->
      <div class="ts-filter query-card search-row">
        <div class="search-row__main">
          <el-input v-model="query.keyword" placeholder="全文检索：标题 / 正文 / 标签" clearable maxlength="50" class="search-row__input" @keyup.enter="search" />
          <el-button type="primary" :loading="loading" @click="search">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
          <el-divider direction="vertical" />
          <el-select v-model="query.publishStatusList" multiple collapse-tags clearable placeholder="状态：全部" class="search-row__sel">
            <el-option label="已发布" value="PUBLISHED" /><el-option label="草稿" value="DRAFT" />
          </el-select>
          <el-checkbox v-model="onlyTop" @change="search">仅置顶</el-checkbox>
          <el-checkbox v-model="query.mineOnly" @change="search">仅我的</el-checkbox>
        </div>
        <!-- R8 收尾 UA-31（部分）：实现细节说明属开发向，随 VITE_SHOW_DESIGN_NOTE 默认隐藏 -->
        <span class="ts-tag ts-tag--grey ts-tip-bar--dev">全文检索基于数据库 LIKE 实现（一期）</span>
      </div>

      <!-- 积木 v3.1：ts-two-col--aside-left（左 200 右自适应）；保留 .knowledge-cols 语义类 -->
      <div class="ts-two-col ts-two-col--aside-left knowledge-cols">
        <!-- 左：知识树（9 栏目） -->
        <div class="ts-card ts-card--flush tree-card">
          <ul class="col-tree">
            <li :class="['col-tree__item', { 'is-active': !activeColumn }]" @click="selectColumn('')">
              <span>全部知识</span><span class="col-tree__cnt">{{ totalPublished }} 篇</span>
            </li>
            <li v-for="n in tree" :key="n.columnCode" :class="['col-tree__item', { 'is-active': activeColumn === n.columnCode }]" @click="selectColumn(n.columnCode)">
              <span>{{ n.columnName }}<el-icon v-if="n.topCount" class="col-tree__top"><Top /></el-icon></span>
              <span class="col-tree__cnt">{{ n.publishedCount }} 篇<span v-if="n.draftCount" class="col-tree__draft"> · 草稿 {{ n.draftCount }}</span></span>
            </li>
          </ul>
        </div>

        <!-- 右：列表 -->
        <div class="list-side">
          <div class="ts-table-toolbar table-toolbar">
            <div class="ts-table-toolbar__left"><span class="ts-card__title list-title">{{ activeColumnName }}</span></div>
            <div class="ts-table-toolbar__right">共 {{ total }} 条 · 置顶 {{ topTotal }}/3</div>
          </div>
          <el-table v-loading="loading" :data="rows" class="ts-table" @sort-change="onSortChange">
            <el-table-column label="标题" min-width="280">
              <template #default="{ row }">
                <div class="flex items-center gap-2">
                  <span v-if="row.topFlag === '1'" class="ts-tag ts-tag--warning">置顶</span>
                  <b class="link ts-cell-title" @click="openDetail(row)">{{ row.title }}</b>
                </div>
                <span v-if="row.summary" class="ts-cell-sub ellipsis-1">{{ row.summary }}</span>
              </template>
            </el-table-column>
            <el-table-column label="分类" width="110"><template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ row.columnName }}</span></template></el-table-column>
            <el-table-column label="作者 / 部门" width="130"><template #default="{ row }">{{ row.createByName || '—' }}<span v-if="row.source" class="ts-cell-sub">{{ row.source }}</span></template></el-table-column>
            <el-table-column prop="effectiveDate" label="发布时间" width="120" sortable="custom"><template #default="{ row }">{{ row.effectiveDate || fmtTime(row.createTime, '{y}-{m}-{d}') }}</template></el-table-column>
            <el-table-column label="标签" min-width="160">
              <template #default="{ row }"><template v-if="row.tags"><span v-for="t in splitTags(row.tags)" :key="t" class="ts-tag ts-tag--grey mr-1">{{ t }}</span></template><span v-else class="text-gray-400">—</span></template>
            </el-table-column>
            <el-table-column prop="readCount" label="阅读" width="80" sortable="custom" />
            <el-table-column label="状态" width="90">
              <template #default="{ row }"><span :class="pillClass(row.publishStatus)">{{ row.publishStatus === 'PUBLISHED' ? '已发布' : '草稿' }}</span></template>
            </el-table-column>
            <el-table-column label="操作" width="170" fixed="right">
              <template #default="{ row }">
                <div class="ts-ops">
                  <el-button link type="primary" @click="openDetail(row)">阅读</el-button>
                  <el-button v-if="row.attachmentCount" link type="primary" @click="openDetail(row)">下载</el-button>
                  <el-button v-if="row.publishStatus === 'DRAFT' && row.canEdit" v-hasPermi="['ts:knowledge:edit']" link type="primary" @click="doPublish(row, true)">发布</el-button>
                  <template v-else-if="row.publishStatus === 'PUBLISHED'">
                    <el-button v-if="row.topFlag !== '1'" v-hasPermi="['ts:knowledge:top']" link type="primary" @click="doTop(row, true)">置顶</el-button>
                    <el-button v-else v-hasPermi="['ts:knowledge:top']" link type="primary" @click="doTop(row, false)">取消置顶</el-button>
                  </template>
                  <el-dropdown v-if="row.canEdit" trigger="click" @command="(c: string) => onMore(c, row)">
                    <el-button link type="primary">更多</el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item v-hasPermi="['ts:knowledge:edit']" command="edit">编辑</el-dropdown-item>
                        <el-dropdown-item v-hasPermi="['ts:knowledge:remove']" command="remove" divided><span class="text-danger">删除</span></el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </template>
            </el-table-column>
          </el-table>
          <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
        </div>
      </div>
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      <span>设计说明：九类知识 = <b>一个通用内容模型 ts_knowledge</b>（栏目、标题、富文本正文、附件、标签、发布人、状态），栏目预置九类；政策法规类额外以「摘要 / 标签 / 附件」承载解读与原文。置顶全局最多 3 条。</span>
    </div>

    <knowledge-form v-model="form.visible" :knowledge-id="form.id" :default-column="activeColumn" @saved="refreshAll" />
    <knowledge-detail v-model="detail.visible" :knowledge-id="detail.id" @changed="refreshAll" @edit="(id: number | string) => openForm({ knowledgeId: id } as TsKnowledgeVo)" />
  </div>
</template>

<script setup lang="ts" name="SupportKnowledge">
import { getKnowledgeTree, listKnowledge, publishKnowledge, removeKnowledge, topKnowledge } from '@sx2a/api/trustspace/knowledge';
import type { KnowledgeColumn, TsKnowledgeQuery, TsKnowledgeTreeVo, TsKnowledgeVo } from '@sx2a/api/trustspace/knowledge/types';
import { pillClass } from '@sx2a/enums/trustspace';
import { useConfirmAction, usePageList } from '@sx2a/hooks/trustspace';
import { fmtTime } from '@sx2a/utils/trustspace/format';
import KnowledgeForm from './form.vue';
import KnowledgeDetail from './detail.vue';

const route = useRoute();
const splitTags = (t?: string) => (t || '').split(/[,，;；\s]+/).filter(Boolean).slice(0, 3);

const tree = ref<TsKnowledgeTreeVo[]>([]);
const activeColumn = ref<KnowledgeColumn | ''>((route.query.columnCode as KnowledgeColumn) || '');
const activeColumnName = computed(() => tree.value.find((n) => n.columnCode === activeColumn.value)?.columnName || '全部知识');
const totalPublished = computed(() => tree.value.reduce((s, n) => s + (n.publishedCount || 0), 0));
const topTotal = computed(() => tree.value.reduce((s, n) => s + (n.topCount || 0), 0));
const onlyTop = ref(false);

const loadTree = async () => {
  try { tree.value = (await getKnowledgeTree()).data || []; } catch { tree.value = []; }
};

const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset, onSortChange } = usePageList<TsKnowledgeQuery, TsKnowledgeVo>({
  fetcher: listKnowledge,
  initialQuery: () => ({ keyword: '', publishStatusList: [], mineOnly: false, columnCode: activeColumn.value }),
  sortable: ['readCount', 'effectiveDate', 'createTime'],
  pageSize: 20,
  immediate: false
});
const sync = () => { query.columnCode = activeColumn.value; query.topFlag = onlyTop.value ? '1' : undefined; };
const load = () => { sync(); return rawLoad(); };
const search = () => { sync(); return rawSearch(); };
const handleReset = () => { onlyTop.value = false; return reset().then(() => { sync(); return rawSearch(); }); };
const selectColumn = (c: KnowledgeColumn | '') => { activeColumn.value = c; search(); };
const refreshAll = () => { load(); loadTree(); };

const form = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const openForm = (row?: TsKnowledgeVo) => { form.id = row?.knowledgeId; form.visible = true; };
const detail = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const openDetail = (row: TsKnowledgeVo) => { detail.id = row.knowledgeId; detail.visible = true; };

const { run } = useConfirmAction();
const doPublish = (row: TsKnowledgeVo, publish: boolean) =>
  run({ message: `确认发布「${row.title}」？发布后全员可见。`, successText: '已发布' }, () => publishKnowledge(row.knowledgeId, publish), refreshAll);
const doTop = async (row: TsKnowledgeVo, top: boolean) => {
  if (top && topTotal.value >= 3) {
    ElMessage.warning('置顶数量已达上限 3 条，请先取消其他置顶');
    return;
  }
  await topKnowledge(row.knowledgeId, top);
  ElMessage.success(top ? '已置顶' : '已取消置顶');
  refreshAll();
};
const doRemove = (row: TsKnowledgeVo) =>
  run({ message: `确认删除「${row.title}」？不可恢复。`, type: 'error', successText: '已删除' }, () => removeKnowledge(row.knowledgeId), refreshAll);
const onMore = (cmd: string, row: TsKnowledgeVo) => { if (cmd === 'edit') openForm(row); else if (cmd === 'remove') doRemove(row); };

onMounted(async () => {
  await Promise.all([load(), loadTree()]);
  if (route.query.knowledgeId) { detail.id = String(route.query.knowledgeId); detail.visible = true; }
  if (route.query.action === 'create') openForm();
});
</script>

<style lang="scss" scoped>
// 检索行：输入 + 按钮 + 状态筛选横排；右侧灰提示
// R10 UA-31：搜索行左对齐（原 space-between 把 LIKE 说明顶到右端、整行像居中）；控件统一 32 高
.search-row { display: flex; align-items: center; justify-content: flex-start; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
.search-row__main { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.search-row__input { width: 300px; }
.search-row__sel { width: 150px; }
// R7 积木回收：左窄右宽改用 ts-two-col--aside-left（本地网格列覆盖已删，仅保留 stretch 对齐）
.knowledge-cols { align-items: stretch; }
.tree-card { padding: 8px 0; min-height: 420px; }
.col-tree {
  list-style: none; margin: 0; padding: 0;
  &__item {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 14px; height: 40px; cursor: pointer; font-size: 14px; color: var(--el-text-color-primary);
    &:hover { background: var(--el-fill-color-light); }
    &.is-active { background: var(--el-color-primary-light-9); color: var(--el-color-primary); font-weight: 600; box-shadow: inset 2px 0 0 var(--el-color-primary); }
  }
  &__cnt { font-size: 12px; color: var(--el-text-color-secondary); font-weight: 400; white-space: nowrap; }
  &__draft { color: var(--el-text-color-placeholder); }
  &__top { color: var(--el-color-warning); margin-left: 4px; vertical-align: -2px; }
}
.list-side { min-width: 0; }
.list-title { font-size: 14px; }
.ellipsis-1 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; max-width: 420px; }
.text-danger { color: var(--el-color-danger); }
</style>
