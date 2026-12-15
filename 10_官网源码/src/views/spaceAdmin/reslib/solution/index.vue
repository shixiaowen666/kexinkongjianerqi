<!--
  标题：      spaceAdmin/reslib/solution/index.vue
  功能：      P12 场景解决方案：查询（关键字/行业/状态/更新时间/关联对象名反查）+ 表格分页（排序白名单 solutionName/createTime/updateTime）
              + 新建/编辑弹窗（名称/行业/概述/解决思路/架构图/案例/关联一期产品 ≤20 与资源 ≤20/附件 ≤10）+ 行操作（发布/下架/删除草稿）+ P13 详情抽屉。
  说明：      数据来源 /trustspace/reslib/solution/**；草稿仅录入人可见；已发布只读需先下架。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-11
-->
<template>
  <div class="list-page p-4">
    <div class="page-head">
      <div>
        <div class="page-head__title">场景解决方案</div>
        <div class="page-head__desc">沉淀行业场景化数据方案，关联一期产品与资源；发布后全域可见并可被需求引用。</div>
      </div>
      <el-button v-hasPermi="['ts:solution:add']" type="primary" icon="Plus" @click="openForm()">新建场景方案</el-button>
    </div>

    <el-card shadow="never" class="query-card mb-4">
      <el-form :model="query" inline label-width="80px" @submit.prevent="search">
        <el-form-item label="关键字"><el-input v-model="query.keyword" placeholder="方案名称 / 附件名" clearable maxlength="50" style="width: 200px" @keyup.enter="search" /></el-form-item>
        <el-form-item label="所属行业">
          <el-select v-model="query.industryCodes" multiple collapse-tags clearable placeholder="全部" style="width: 200px">
            <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.statusList" multiple collapse-tags clearable placeholder="全部" style="width: 180px">
            <el-option v-for="d in ts_solution_status" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联对象"><el-input v-model="query.relObjName" placeholder="按产品 / 资源名反查" clearable style="width: 180px" @keyup.enter="search" /></el-form-item>
        <el-form-item label="更新时间"><el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" style="width: 240px" /></el-form-item>
        <el-form-item><el-checkbox v-model="query.mineOnly" @change="search">只看我的</el-checkbox></el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" :loading="loading" @click="search">查询</el-button>
          <el-button icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <div class="table-toolbar"><b>方案列表</b><span class="text-xs text-gray-400 ml-2">共 {{ total }} 条</span></div>
      <el-table v-loading="loading" :data="rows" border @sort-change="onSortChange">
        <el-table-column label="方案" min-width="260" prop="solutionName" sortable="custom">
          <template #default="{ row }">
            <b class="link" @click="openDetail(row)">{{ row.solutionName }}</b>
            <div class="text-xs text-gray-400">{{ row.solutionNo }}</div>
          </template>
        </el-table-column>
        <el-table-column label="行业 / 空间" width="180">
          <template #default="{ row }">
            <span class="flex items-center gap-1"><span class="dotc" :style="{ background: industryOf(row.industryCode)?.color }" />{{ row.industryName }}</span>
            <div class="text-xs text-gray-400">{{ row.spaceName || '—' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="场景概述" min-width="260"><template #default="{ row }">{{ ellipsis(row.sceneSummary, 80) }}</template></el-table-column>
        <el-table-column label="关联" width="120" align="center">
          <template #default="{ row }"><el-tag size="small" effect="plain">产品 {{ row.productCount }}</el-tag> <el-tag size="small" effect="plain" type="info">资源 {{ row.resourceCount }}</el-tag></template>
        </el-table-column>
        <el-table-column label="附件 / 引用" width="100" align="center"><template #default="{ row }">{{ row.attachmentCount }} / {{ row.refCount }}</template></el-table-column>
        <el-table-column label="状态" width="100"><template #default="{ row }"><span :class="pillClass(row.publishStatus)">{{ dictLabel(ts_solution_status, row.publishStatus) }}</span></template></el-table-column>
        <el-table-column prop="ownerName" label="录入人" width="90" />
        <el-table-column prop="updateTime" label="更新时间" width="150" sortable="custom"><template #default="{ row }">{{ fmtTime(row.updateTime) }}</template></el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
            <el-button v-if="row.editable && row.publishStatus !== 'PUBLISHED'" v-hasPermi="['ts:solution:edit']" link type="primary" @click="openForm(row)">编辑</el-button>
            <el-button v-if="row.publishStatus !== 'PUBLISHED'" v-hasPermi="['ts:solution:publish']" link type="success" @click="doPublish(row)">发布</el-button>
            <el-button v-if="row.publishStatus === 'PUBLISHED'" v-hasPermi="['ts:solution:offline']" link type="warning" @click="doOffline(row)">下架</el-button>
            <el-button v-if="row.publishStatus === 'DRAFT' && row.editable" v-hasPermi="['ts:solution:remove']" link type="danger" @click="doRemove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </el-card>

    <solution-form v-model="form.visible" :solution-id="form.id" @saved="load" />
    <solution-detail-drawer v-model="detail.visible" :solution-id="detail.id" @changed="load" @edit="(id: number | string) => openForm({ solutionId: id } as any)" />
  </div>
</template>

<script setup lang="ts" name="ReslibSolution">
import { listSolutions, offlineSolution, publishSolution, removeSolution } from '@/api/trustspace/reslib';
import type { TsSolutionQuery, TsSolutionVo } from '@/api/trustspace/reslib/types';
import { INDUSTRIES, industryOf, pillClass } from '@/enums/trustspace';
import { useConfirmAction, usePageList } from '@/hooks/trustspace';
import { ellipsis, fmtTime } from '@/utils/trustspace/format';
import SolutionForm from './form.vue';
import SolutionDetailDrawer from './detail.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_solution_status } = toRefs<any>(proxy?.useDict('ts_solution_status'));
const dictLabel = (dict: any[], v?: string) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const route = useRoute();

const dateRange = ref<[string, string] | null>(null);
const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset, onSortChange } = usePageList<TsSolutionQuery, TsSolutionVo>({
  fetcher: listSolutions,
  initialQuery: () => ({ keyword: '', industryCodes: [], statusList: [], relObjName: '', mineOnly: false }),
  sortable: ['solutionName', 'createTime', 'updateTime'],
  pageSize: 20,
  immediate: false
});
const syncQuery = () => { query.updateFrom = dateRange.value?.[0]; query.updateTo = dateRange.value?.[1]; };
const load = () => { syncQuery(); return rawLoad(); };
const search = () => { syncQuery(); return rawSearch(); };
const handleReset = () => { dateRange.value = null; return reset(); };

const form = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const openForm = (row?: TsSolutionVo) => { form.id = row?.solutionId; form.visible = true; };
const detail = reactive<{ visible: boolean; id?: number | string }>({ visible: false });
const openDetail = (row: TsSolutionVo) => { detail.id = row.solutionId; detail.visible = true; };

const { run } = useConfirmAction();
const doPublish = (row: TsSolutionVo) => run({ message: `确认发布「${row.solutionName}」？发布后全域可见且只读。`, successText: '已发布' }, () => publishSolution(row.solutionId), load);
const doOffline = (row: TsSolutionVo) => run({ message: `确认下架「${row.solutionName}」？已引用的需求不受影响。`, successText: '已下架' }, () => offlineSolution(row.solutionId), load);
const doRemove = (row: TsSolutionVo) => run({ message: `确认删除草稿「${row.solutionName}」？不可恢复。`, type: 'error', successText: '已删除' }, () => removeSolution(row.solutionId), load);

onMounted(async () => {
  await load();
  if (route.query.solutionId) { detail.id = String(route.query.solutionId); detail.visible = true; }
});
</script>
