<!--
  标题：      spaceAdmin/reslib/solution/index.vue
  功能：      P12 场景解决方案管理：ts-filter（搜索 / 行业 / 状态 / 关联对象 / 更新时间）+ 工具行（查询 / 重置 ｜ 只看我的）
              + 方案卡片网格（行业标签 + 状态 / 名称 / 行业 · 场景概述 / 编制人 · 关联数 / 发布时间；卡内操作 详情 / 编辑 / 发布 / 下架 / 删除）
              + 分页 + 说明条；页头右「+ 新建解决方案」弹 021 表单；点卡片 / 详情在同页切换到 P13 二级页（SolutionDetail，「返回目录」回列表）。
  说明：      数据来源 /trustspace/reslib/solution/**；草稿仅录入人可见；已发布只读需先下架。支持 ?solutionId= 直接打开详情。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-11
  修改记录：   2026-12-13 v3.0 架构师 阶段 C：按墨刀 space/022 改版（表格 → 卡片网格；详情抽屉 → 同页二级页）
-->
<template>
  <div class="ts-page list-page reslib-page">
    <!-- ================= P13 二级页 ================= -->
    <solution-detail v-if="view === 'detail'" :solution-id="detail.id" @back="backToList" @changed="load" @edit="(id: number | string) => openForm({ solutionId: id } as any)" />

    <!-- ================= P12 列表 ================= -->
    <template v-else>
      <div class="ts-page-head page-head">
        <div class="ts-page-head__main">
          <div class="ts-page-head__title page-head__title">场景解决方案管理</div>
          <div class="ts-page-head__desc page-head__desc">沉淀经过验证的行业解决方案文档，供业务人员快速参考、复用与对外宣讲；发布后在本空间门户「场景方案」栏目展示并可被需求引用。</div>
        </div>
        <div class="ts-page-head__extra">
          <el-button v-hasPermi="['ts:solution:add']" type="primary" icon="Plus" @click="openForm()">新建场景方案</el-button>
        </div>
      </div>

      <div class="ts-card">
        <div class="ts-filter query-card" style="--ts-filter-cols: 4">
          <div class="ts-filter__grid">
            <div class="ts-filter__row">
              <label class="ts-filter__label">搜索</label>
              <el-input v-model="query.keyword" placeholder="方案名称 / 编号" clearable maxlength="50" @keyup.enter="search" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">行业</label>
              <el-select v-model="query.industryCodes" multiple collapse-tags clearable placeholder="全部">
                <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">状态</label>
              <el-select v-model="query.statusList" multiple collapse-tags clearable placeholder="全部">
                <el-option v-for="d in ts_solution_status" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">关联对象</label>
              <el-input v-model="query.relObjName" placeholder="按产品 / 资源名反查" clearable @keyup.enter="search" />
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
              <el-checkbox v-model="query.mineOnly" @change="search">只看我的</el-checkbox>
            </div>
            <div class="ts-table-toolbar__right">共 {{ total }} 条</div>
          </div>
        </div>

        <div v-loading="loading" class="card-grid sol-grid" style="min-height: 200px">
          <div v-for="row in rows" :key="row.solutionId" class="obj-card sol-card" @click="openDetail(row)">
            <div class="sol-card__head">
              <span class="ts-tag">{{ ellipsis(row.solutionName, 6) }}</span>
              <span :class="pillClass(row.publishStatus)">{{ dictLabel(ts_solution_status, row.publishStatus) }}</span>
            </div>
            <div class="obj-card__title"><b class="link truncate">{{ row.solutionName }}</b></div>
            <div class="obj-card__meta">
              <span>行业：{{ row.industryName || industryOf(row.industryCode)?.name || '—' }}</span>
              <span>场景：{{ ellipsis(row.sceneSummary, 24) || '—' }}</span>
            </div>
            <div class="obj-card__desc">{{ row.sceneSummary || '—' }}</div>
            <div class="obj-card__foot">
              <span>编制：{{ row.ownerName || '—' }} · 产品 {{ row.productCount || 0 }} / 资源 {{ row.resourceCount || 0 }} · 引用 {{ row.refCount || 0 }}</span>
              <span class="ts-tag ts-tag--grey">{{ row.publishTime ? fmtDate(row.publishTime) + ' 发布' : '更新 ' + fmtDate(row.updateTime) }}</span>
            </div>
            <div class="ts-ops sol-card__ops" @click.stop>
              <el-button link type="primary" @click="openDetail(row)">详情</el-button>
              <el-button v-if="row.editable && row.publishStatus !== 'PUBLISHED'" v-hasPermi="['ts:solution:edit']" link type="primary" @click="openForm(row)">编辑</el-button>
              <el-button v-if="row.publishStatus !== 'PUBLISHED'" v-hasPermi="['ts:solution:publish']" link type="success" @click="doPublish(row)">发布</el-button>
              <el-button v-if="row.publishStatus === 'PUBLISHED'" v-hasPermi="['ts:solution:offline']" link type="warning" @click="doOffline(row)">下架</el-button>
              <el-button v-if="row.publishStatus === 'DRAFT' && row.editable" v-hasPermi="['ts:solution:remove']" link type="danger" @click="doRemove(row)">删除</el-button>
            </div>
          </div>
          <div v-if="!loading && !rows.length" class="empty-tip" style="grid-column: 1 / -1">暂无场景方案，点击右上角「新建场景方案」开始沉淀。</div>
        </div>
        <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" :page-sizes="[10, 20, 50]" @pagination="load" />
      </div>

      <div class="ts-tip-bar">
        <b>说明：</b>方案数据存于二期 ts_solution（方案标题 / 行业 / 场景 / 解决思路 / 所用产品资源清单 / 架构图附件 / 落地案例 / 发布状态）；草稿仅录入人可见，发布后门户展示且只读，需修改请先下架。
      </div>
    </template>

    <solution-form v-model="form.visible" :solution-id="form.id" @saved="onSaved" />
  </div>
</template>

<script setup lang="ts" name="ReslibSolution">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { listSolutions, offlineSolution, publishSolution, removeSolution } from '@sx2a/api/trustspace/reslib';
import type { TsSolutionQuery, TsSolutionVo } from '@sx2a/api/trustspace/reslib/types';
import { INDUSTRIES, industryOf, pillClass } from '@sx2a/enums/trustspace';
import { useConfirmAction, usePageList } from '@sx2a/hooks/trustspace';
import { ellipsis, fmtDate } from '@sx2a/utils/trustspace/format';
import SolutionForm from './form.vue';
import SolutionDetail from './detail.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_solution_status } = toRefs<any>(sx2aUseDict('ts_solution_status'));
const dictLabel = (dict: any[], v?: string) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const route = useRoute();

const dateRange = ref<[string, string] | null>(null);
const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset } = usePageList<TsSolutionQuery, TsSolutionVo>({
  fetcher: listSolutions,
  initialQuery: () => ({ keyword: '', industryCodes: [], statusList: [], relObjName: '', mineOnly: false }),
  sortable: ['solutionName', 'createTime', 'updateTime'],
  pageSize: 10,
  immediate: false
});
const syncQuery = () => { query.updateFrom = dateRange.value?.[0]; query.updateTo = dateRange.value?.[1]; };
const load = () => { syncQuery(); return rawLoad(); };
const search = () => { syncQuery(); return rawSearch(); };
const handleReset = () => { dateRange.value = null; return reset(); };

const form = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const openForm = (row?: TsSolutionVo) => { form.id = row?.solutionId; form.visible = true; };
const onSaved = async () => { await load(); if (view.value === 'detail') detailKey.value++; };

// ---- 详情（同页二级页）
const view = ref<'list' | 'detail'>('list');
const detailKey = ref(0);
const detail = reactive<{ id?: number | string }>({});
const openDetail = (row: TsSolutionVo) => { detail.id = row.solutionId; view.value = 'detail'; };
const backToList = () => { view.value = 'list'; load(); };

const { run } = useConfirmAction();
const doPublish = (row: TsSolutionVo) => run({ message: `确认发布「${row.solutionName}」？发布后全域可见且只读。`, successText: '已发布' }, () => publishSolution(row.solutionId), load);
const doOffline = (row: TsSolutionVo) => run({ message: `确认下架「${row.solutionName}」？已引用的需求不受影响。`, successText: '已下架' }, () => offlineSolution(row.solutionId), load);
const doRemove = (row: TsSolutionVo) => run({ message: `确认删除草稿「${row.solutionName}」？不可恢复。`, type: 'error', successText: '已删除' }, () => removeSolution(row.solutionId), load);

onMounted(async () => {
  await load();
  if (route.query.solutionId) { detail.id = String(route.query.solutionId); view.value = 'detail'; }
});
</script>

<style lang="scss" scoped>
.sol-grid { grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); margin-bottom: 8px; }
.sol-card { gap: 6px; }
.sol-card__head { display: flex; align-items: center; justify-content: space-between; }
.sol-card__ops { padding-top: 6px; border-top: 1px dashed var(--el-border-color-lighter); }
.link { cursor: pointer; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
