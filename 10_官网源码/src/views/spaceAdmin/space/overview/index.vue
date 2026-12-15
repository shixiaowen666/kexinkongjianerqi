<!--
  标题：      spaceAdmin/space/overview/index.vue
  功能：      P02 子空间总览（行业空间端 · 行业空间管理）
  说明：      页头 + 4 统计卡 + 查询区 + 列表（行业色点/状态 pill/三项开通进度/操作）+ 详情抽屉 + 停用启用 + 导出；
              「发起申请」跳转 P03。视觉沿用一期 DataTradePlatform 列表页规范（.list-page / .table-card / status-pill）。
              作为黄金样板：Worker 新建列表页请复制本页结构（usePageList + pillClass + useConfirmAction）。
  说明（UI）：【阶段 2 UI · R6 授权 W1 仅改 UI】按墨刀 _materials/ui/modao/space/002_P02-子空间总览.png + 003（详情弹窗）：ts-page-head + 右上「发起子空间创建申请」→
              ts-stat-grid 4 卡 → 单张 ts-card「子空间列表」（ts-filter 4 列 → 工具行 → ts-table 无 border：子空间 / 标识 / 行业 / 状态 / 进度 / 运营主体 / 运营管理员 / 开通时间 / 门户 / 操作「详情 · 门户配置 · 运营中心 · 访问门户」）→ ts-tip-bar。
              详情抽屉 → 居中 ts-dialog--lg + ts-desc（根节点并列保留 el-drawer 类名：e2e_golden_sample 第 3 步 wait_for_selector('.el-drawer')）；停用 / 启用移入详情弹窗底部。
              保留 .query-card / .table-card / .table-toolbar / .page-head__title / .stat-card / b.link。不改 api/trustspace/space/** 与任何逻辑。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-11
  修改记录：
    - 2026-12-13：阶段 2 UI 改版 R6（W1，仅版式）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">子空间总览</div>
        <div class="ts-page-head__desc page-head__desc">主空间下可挂载多个行业子空间；子空间创建申请审核通过后，系统自动开通子空间门户与配套运营中心。当前预置 {{ INDUSTRIES.length }} 类行业子空间。</div>
      </div>
      <div class="ts-page-head__extra">
        <el-button v-hasPermi="['ts:spaceApply:add']" type="primary" @click="goApply">+ 发起子空间创建申请</el-button>
      </div>
    </div>

    <!-- 统计卡（墨刀 002：运行中 / 建设中 / 已停用 / 三项全部开通） -->
    <div class="ts-stat-grid" style="--ts-stat-cols: 4">
      <div v-for="s in stats" :key="s.label" class="stat-card">
        <div class="stat-card__label">{{ s.label }}</div>
        <div class="stat-card__value">{{ s.value }}<span class="stat-card__unit">{{ s.unit }}</span></div>
        <div class="stat-card__hint">{{ s.hint }}</div>
      </div>
    </div>

    <!-- 子空间列表：单张卡（标题行 + 竖排筛选 + 工具行 + 表格 + 分页） -->
    <div class="ts-card table-card">
      <div class="ts-card__title">子空间列表</div>
      <div class="ts-filter query-card" style="--ts-filter-cols: 4">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">关键字</label>
            <el-input v-model="query.keyword" placeholder="搜索空间名称 / 编码" clearable @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">所属行业</label>
            <el-select v-model="query.industryCodes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">状态</label>
            <el-select v-model="query.statusList" multiple collapse-tags clearable placeholder="全部状态">
              <el-option v-for="d in ts_space_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">创建时间</label>
            <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" />
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
            <el-divider direction="vertical" />
            <el-button v-hasPermi="['ts:space:export']" @click="handleExport">导出</el-button>
          </div>
          <div class="ts-table-toolbar__right">共 {{ total }} 条</div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" @sort-change="onSortChange">
        <el-table-column label="子空间" min-width="220" fixed="left">
          <template #default="{ row }">
            <span class="flex items-center gap-2">
              <span class="dotc" :style="{ background: row.themeColor || industryOf(row.industryCode)?.color }" />
              <b class="link ts-cell-title" @click="openDetail(row)">{{ row.spaceName }}</b>
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="spaceCode" label="空间标识" width="110" />
        <el-table-column prop="industryName" label="行业" width="100">
          <template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ row.industryName }}</span></template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" sortable="custom">
          <template #default="{ row }"><span :class="pillClass(row.status)">{{ dictLabel(ts_space_status, row.status) }}</span></template>
        </el-table-column>
        <el-table-column label="开通进度" width="170">
          <template #default="{ row }">
            <el-tooltip :content="`门户 ${flag(row.progressPortal)} · 运营中心 ${flag(row.progressCenter)} · 首批上架 ${flag(row.progressShelf)}`">
              <el-progress :percentage="Math.round(((row.progressCount || 0) / 3) * 100)" :stroke-width="8" :format="() => `${row.progressCount || 0}/3`" />
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column prop="operatorSubject" label="运营主体" min-width="180" show-overflow-tooltip />
        <el-table-column prop="ownerName" label="运营管理员" width="110" />
        <el-table-column prop="effectiveTime" label="开通时间" width="120" sortable="custom">
          <template #default="{ row }">{{ parseTime(row.effectiveTime, '{y}-{m}-{d}') || '—' }}</template>
        </el-table-column>
        <el-table-column label="门户" width="90">
          <template #default="{ row }"><span class="ts-tag" :class="row.progressPortal === '1' ? '' : 'ts-tag--grey'">{{ row.progressPortal === '1' ? '已开通' : '未开通' }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="230" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
              <el-button v-hasPermi="['ts:portalConfig:edit']" type="primary" link @click="goPortalConfig(row)">门户配置</el-button>
              <el-button type="primary" link @click="goOpCenter(row)">运营中心</el-button>
              <el-button v-if="row.status === SpaceStatus.EFFECTIVE" type="primary" link @click="openPortal(row)">访问门户</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar">
      <b>设计说明：</b>子空间 = 新增空间维度表 <b>ts_space</b>（空间标识 / 名称 / 主题色 / 运营主体 / 状态）。「预置 7 类」以初始化数据交付；自建子空间走「创建申请 → 平台审核 → 自动开通门户 + 运营中心」流程，不涉及基础支撑平台改造。
    </div>

    <!-- 子空间详情（墨刀 003）：ts-dialog--lg + ts-desc；根节点保留 el-drawer 兼容类供 e2e_golden_sample 第 3 步 -->
    <el-dialog v-model="detail.visible" class="ts-dialog ts-dialog--lg space-detail-dialog el-drawer" align-center destroy-on-close>
      <template #header><span class="el-dialog__title">子空间详情 · {{ detail.data?.spaceName || '' }}</span></template>
      <template v-if="detail.data">
        <div class="ts-desc">
          <div class="ts-desc__item"><div class="ts-desc__label">空间名称</div><div class="ts-desc__value"><b>{{ detail.data.spaceName }}</b></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">空间标识</div><div class="ts-desc__value">{{ detail.data.spaceCode }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">行业类别</div><div class="ts-desc__value">{{ detail.data.industryName }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">状态</div><div class="ts-desc__value"><span :class="pillClass(detail.data.status)">{{ dictLabel(ts_space_status, detail.data.status) }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">运营主体</div><div class="ts-desc__value">{{ detail.data.operatorSubject || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">运营管理员</div><div class="ts-desc__value">{{ detail.data.ownerName || '—' }} <span class="text-gray-400">{{ detail.data.ownerPhone || '' }}</span></div></div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">门户</div>
            <div class="ts-desc__value">
              <span class="ts-tag mr-2" :class="detail.data.progressPortal === '1' ? '' : 'ts-tag--grey'">{{ detail.data.progressPortal === '1' ? '已开通' : '未开通' }}</span>
              <el-link v-if="detail.data.portalUrl" type="primary" :underline="false" @click="openPortal(detail.data!)">{{ detail.data.portalUrl }}</el-link>
            </div>
          </div>
          <div class="ts-desc__item"><div class="ts-desc__label">开通时间</div><div class="ts-desc__value">{{ parseTime(detail.data.effectiveTime, '{y}-{m}-{d}') || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">主题色</div><div class="ts-desc__value"><span class="dotc mr-2" :style="{ background: detail.data.themeColor }" />{{ detail.data.themeColor }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">开通进度</div><div class="ts-desc__value">门户 {{ flag(detail.data.progressPortal) }} · 运营中心 {{ flag(detail.data.progressCenter) }} · 首批上架 {{ flag(detail.data.progressShelf) }}</div></div>
          <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">空间标语</div><div class="ts-desc__value">{{ detail.data.intro || '—' }}</div></div>
          <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">空间定位与说明</div><div class="ts-desc__value">{{ detail.data.positioning || '—' }}</div></div>
          <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">主要数据来源</div><div class="ts-desc__value">{{ detail.data.mainSources || '—' }}</div></div>
          <div v-if="detail.data.status === SpaceStatus.DISABLED" class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">停用时间</div><div class="ts-desc__value">{{ parseTime(detail.data.disableTime) || '—' }}</div></div>
          <div v-if="detail.data.remark" class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">备注</div><div class="ts-desc__value">{{ detail.data.remark }}</div></div>
        </div>
        <div class="ts-section-title">开通流程</div>
        <el-steps :active="detail.data.progressCount || 0" finish-status="success" align-center class="ts-steps">
          <el-step title="门户站点" />
          <el-step title="运营中心" />
          <el-step title="首批上架" />
        </el-steps>
      </template>
      <template #footer>
        <el-button @click="detail.visible = false">关闭</el-button>
        <el-button v-if="detail.data?.status === SpaceStatus.EFFECTIVE" v-hasPermi="['ts:space:toggle']" type="danger" @click="handleToggle(detail.data!, false)">停用</el-button>
        <el-button v-else-if="detail.data?.status === SpaceStatus.DISABLED" v-hasPermi="['ts:space:toggle']" @click="handleToggle(detail.data!, true)">启用</el-button>
        <el-button v-if="detail.data" type="primary" @click="goOpCenter(detail.data)">进入运营中心</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="SpaceOverview">
import { listSpace, getSpace, toggleSpace, exportSpace } from '@/api/trustspace/space';
import type { TsSpaceQuery, TsSpaceVo } from '@/api/trustspace/space/types';
import { INDUSTRIES, SpaceStatus, industryOf, pillClass } from '@/enums/trustspace';
import { usePageList, useConfirmAction } from '@/hooks/trustspace';
import { parseTime } from '@/utils/ruoyi';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const { ts_space_status } = toRefs<any>(proxy?.useDict('ts_space_status'));

const dateRange = ref<string[]>([]);
const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange, buildParams } = usePageList<TsSpaceQuery, TsSpaceVo>({
  fetcher: (q) => listSpace({ ...q, createTimeFrom: dateRange.value?.[0], createTimeTo: dateRange.value?.[1] ? dateRange.value[1] + ' 23:59:59' : undefined }),
  initialQuery: () => ({ keyword: '', industryCodes: [], statusList: [] }),
  sortable: ['status', 'effectiveTime', 'createTime']
});

const handleReset = () => {
  dateRange.value = [];
  reset();
};

/** 统计卡：由当前列表（管理员可见全部）汇总，接口未就绪时不额外请求 */
const stats = computed(() => {
  const all = rows.value;
  const eff = all.filter((s) => s.status === SpaceStatus.EFFECTIVE).length;
  const pending = all.filter((s) => s.status === SpaceStatus.PENDING || s.status === SpaceStatus.DRAFT).length;
  const disabled = all.filter((s) => s.status === SpaceStatus.DISABLED).length;
  const full = all.filter((s) => (s.progressCount || 0) >= 3).length;
  return [
    { label: '运行中子空间', value: eff, unit: '个', hint: '已生效' },
    { label: '建设中子空间', value: pending, unit: '个', hint: '申请中 / 草稿' },
    { label: '已停用子空间', value: disabled, unit: '个', hint: '可重新启用' },
    { label: '三项全部开通', value: full, unit: '个', hint: '门户 / 运营中心 / 首批上架' }
  ];
});

const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const flag = (v?: string) => (v === '1' ? '✓' : '✗');

const detail = reactive<{ visible: boolean; data?: TsSpaceVo }>({ visible: false });
const openDetail = async (row: TsSpaceVo) => {
  const res = await getSpace(row.spaceId);
  detail.data = res.data;
  detail.visible = true;
};

const openPortal = (row: TsSpaceVo) => {
  const url = row.portalUrl || `/space/${row.spaceCode.toLowerCase()}/home`;
  window.open(import.meta.env.VITE_APP_CONTEXT_PATH.replace(/\/$/, '') + url, '_blank');
};
const goPortalConfig = (row: TsSpaceVo) => router.push({ path: '/space-admin/space/portal-config', query: { spaceId: String(row.spaceId) } });
const goApply = () => router.push({ path: '/space-admin/space/apply', query: { action: 'create' } });
const goOpCenter = (row: TsSpaceVo) => router.push({ path: '/space-admin/space/operation-center', query: { spaceId: String(row.spaceId) } });

const { run } = useConfirmAction();
const handleToggle = (row: TsSpaceVo, enable: boolean) =>
  run(
    {
      message: enable ? `确定启用「${row.spaceName}」？启用后门户恢复访问。` : `确定停用「${row.spaceName}」？停用后门户不可访问、运营中心只读。`,
      successText: enable ? '已启用' : '已停用'
    },
    () => toggleSpace(row.spaceId, enable),
    async () => { await load(); if (detail.visible) detail.visible = false; }
  );

const handleExport = () => {
  proxy?.download('/trustspace/space/export', buildParams(), `子空间_${new Date().getTime()}.xlsx`);
};
void exportSpace;
</script>

<style lang="scss" scoped>
/* R6：el-dialog 根节点并列 .el-drawer 仅为 e2e 兼容类名，需抵消全局 el-drawer 定位样式 */
.space-detail-dialog.el-drawer { position: relative; }
</style>
