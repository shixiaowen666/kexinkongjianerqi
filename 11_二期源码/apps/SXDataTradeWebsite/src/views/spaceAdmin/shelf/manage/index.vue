<!--
  标题：      spaceAdmin/shelf/manage/index.vue
  功能：      P07 上架管理（R7 F-5/F-6：原 P06 上下架审批并入本页）：资源 / 产品 / 需求 三页签；列表 = 本空间全部对象（管理员 / 运营看全部，卖方 / 服务商仅本主体），
              默认排序「待审批优先 → 更新时间倒序」（后端）；行内：待审批行「审核（复用 ApplyDetailDialog .shelf-audit-dialog，弹窗内通过 / 驳回）/ 驳回 / 详情」，
              在架行「详情 / 门户查看 / 下架申请」；工具行「批量审批（ts:shelfAudit:batch）/ 发起下架 / 我的申请」；页头「导出审批清单（ts:shelfAudit:export）/ 导出上架清单 / 发起上架」；
              需求页签：审核通过 / 驳回 / 下架（/trustspace/shelf/demand/*，ts:shelfAudit:demand*）。支持 ?applyId= 直达打开审核弹窗（待办）与 ?tab= / ?objType= 定位页签。
  说明：      数据来源 /trustspace/shelf/item/*（Vo 回填 lastApplyNo / lastApplyType / lastAuditStatus / lastApplicantName）、/trustspace/shelf/apply/*、/trustspace/shelf/candidate/*、/trustspace/shelf/demand/*。
  说明（UI）：【阶段 2 UI】按墨刀 _materials/ui/modao/space/016_P07-上架管理.png 照抄 P06 样板骨架：ts-page → ts-page-head（右侧空间 ts-tag + 导出 / 发起上架）→
              单张 ts-card--tabs（页签 → 状态速览 stat-card → ts-filter 4 列 → 工具行「查询 重置 ｜ 发起下架 我的申请」+ 共 N 条 → ts-table 无 border → 分页）→ ts-tip-bar。
              列顺序对齐稿：名称 / 类型 / 归属空间 / 提供方 / 状态 / 上架时间 / 操作（详情 · 门户查看 · 下架申请）。在架详情 / 发起下架 / 我的申请均改为居中 ts-dialog。
              保留 .query-card / .table-card / .table-toolbar / .page-head / .stat-card 类名（AppMain 内滚 + e2e_w1_shelf.py）。
  当前版本：   4.0
  创建信息：   AI研发（W1） 2026-12-12
  修改记录：
    - 2026-12-14：U-02 / P1-03 需求页签操作列与资源 / 产品对齐：补「详情」（ts-dialog--md ts-desc）与在架「门户查看」（/space/{slug}/demand/{id}）（架构师）
    - 2026-12-14：R9 UA-07：页头空间徽标改共享 SpaceBadge 组件
    - 2026-12-14：R9 UA-61：驳回 / 重新上架 prompt 加 ts-msgbox--reason（480 宽 + 4 行 textarea）
    - 2026-12-14：R9 UA-12：状态速览 4+1 卡改 stat-card--compact 横排（全部置首，选中态底色）
    - 2026-12-13：阶段 2 UI 改版 R6（仅版式；接口 / 权限 / 校验不变）
    - 2026-12-13：R7 F-5/F-6 取消 P06，审批能力并入本页（审核 / 驳回 / 批量审批 / 导出审批清单 / 需求审核 / ?applyId 直达）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">上架管理</div>
        <div class="ts-page-head__desc page-head__desc">本空间全部数据资源、数据产品与数据需求的上架 / 审批 / 下架一站式管理；待审批对象置顶，管理员可在行内直接审核。</div>
      </div>
      <div class="ts-page-head__extra">
       <space-badge />
        <el-button v-if="tab !== 'DEMAND'" v-hasPermi="['ts:shelfAudit:export']" @click="handleExportAudit">导出审批清单</el-button>
        <el-button v-if="tab !== 'DEMAND'" v-hasPermi="['ts:shelf:export']" @click="handleExport">导出上架清单</el-button>
        <el-button v-if="tab !== 'DEMAND'" v-hasPermi="['ts:shelf:add', 'ts:shelf:batchAdd']" type="primary" @click="picker.visible = true">+ 发起上架</el-button>
      </div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="tab" @tab-change="onTabChange">
        <el-tab-pane name="RESOURCE"><template #label>数据资源<span v-if="pendingCount.RESOURCE" class="ts-tabs__count ts-tabs__count--warn">{{ pendingCount.RESOURCE }}</span></template></el-tab-pane>
        <el-tab-pane name="PRODUCT"><template #label>数据产品<span v-if="pendingCount.PRODUCT" class="ts-tabs__count ts-tabs__count--warn">{{ pendingCount.PRODUCT }}</span></template></el-tab-pane>
        <el-tab-pane name="DEMAND"><template #label>数据需求<span v-if="pendingCount.DEMAND" class="ts-tabs__count ts-tabs__count--warn">{{ pendingCount.DEMAND }}</span></template></el-tab-pane>
      </el-tabs>

      <!-- ============ 资源 / 产品 ============ -->
      <template v-if="tab !== 'DEMAND'">
        <!-- 状态速览（点击即按状态筛选；保留 .stat-card 类名） -->
        <!-- R9 UA-12：速览卡改紧凑横排（stat-card--compact），5 张等分一行，选中态底色 -->
        <div class="ts-stat-grid stat-row" style="--ts-stat-cols: 5">
          <div class="stat-card stat-card--compact stat-card--clickable" :class="{ 'is-active': !query.shelfStatusList?.length }" @click="quickStatus('')">
            <div class="stat-card__value">{{ stats.reduce((a, s) => a + s.value, 0) }}</div>
            <div class="stat-card__label">全部</div>
          </div>
          <div v-for="s in stats" :key="s.key" class="stat-card stat-card--compact stat-card--clickable" :class="{ 'is-active': query.shelfStatusList?.length === 1 && query.shelfStatusList[0] === s.key }" @click="quickStatus(s.key)">
            <div class="stat-card__value">{{ s.value }}</div>
            <div class="stat-card__label">{{ s.label }}</div>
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
              <el-button v-hasPermi="['ts:shelfAudit:batch']" :disabled="!selectedPending.length" :loading="batching" @click="handleBatchApprove">
                批量审批<span v-if="selectedPending.length">（{{ selectedPending.length }}）</span>
              </el-button>
              <el-button v-hasPermi="['ts:shelf:offline']" :disabled="!selectedOn.length" :loading="batching" @click="handleBatchOff">
                发起下架<span v-if="selectedOn.length">（{{ selectedOn.length }}）</span>
              </el-button>
              <el-button @click="openMyApplies">我的申请</el-button>
            </div>
            <div class="ts-table-toolbar__right">共 {{ total }} 条，待审批优先</div>
          </div>
        </div>

        <el-table ref="tableRef" v-loading="loading" :data="rows" class="ts-table" row-key="itemId" @selection-change="onSelection" @sort-change="onSortChange">
          <el-table-column type="selection" width="44" :selectable="(row: TsShelfItemVo) => isPending(row) || row.shelfStatus === 'ON'" />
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
            <template #default="{ row }">
              <span :class="pillClass(row.shelfStatus)">{{ dictLabel(ts_shelf_status, row.shelfStatus) }}</span>
             <span v-if="isPending(row)" class="ts-cell-sub">待审批 · {{ row.lastApplyType === 'OFF' ? '下架申请' : '上架申请' }}<template v-if="row.lastApplicantName"> · {{ row.lastApplicantName }}</template></span>
            </template>
          </el-table-column>
          <el-table-column prop="shelfTime" label="上架时间" width="150" sortable="custom">
            <template #default="{ row }">{{ fmtTime(row.shelfTime) }}<span v-if="row.shelfUserName" class="ts-cell-sub">{{ row.shelfUserName }}</span></template>
          </el-table-column>
          <el-table-column label="操作" width="170" fixed="right">
            <template #default="{ row }">
              <div class="ts-ops">
                <!-- 待审批行（F-5）：审核（弹窗内通过 / 驳回）· 驳回 · 详情；无审批权限者看「审批中」 -->
                <template v-if="isPending(row)">
                  <el-button v-if="canApprove" link type="primary" @click="openApply(row.lastApplyId!)">审核</el-button>
                  <el-button v-else link type="primary" @click="openApply(row.lastApplyId!)">审批中</el-button>
                  <el-button v-if="canReject" link type="danger" @click="handleReject(row)">驳回</el-button>
                  <el-button v-hasPermi="['ts:shelf:detail']" link type="primary" @click="openDetail(row.itemId)">详情</el-button>
                </template>
                <template v-else>
                  <el-button v-hasPermi="['ts:shelf:detail']" link type="primary" @click="openDetail(row.itemId)">详情</el-button>
                  <el-button v-if="row.shelfStatus === 'ON' && portalHref(row)" link type="primary" @click="openPortal(row)">门户查看</el-button>
                  <el-button v-if="row.shelfStatus === 'ON'" v-hasPermi="['ts:shelf:offline']" link type="danger" @click="handleOff(row)">下架申请</el-button>
                  <el-button v-else-if="row.shelfStatus === 'OFF'" v-hasPermi="['ts:shelf:add']" link type="primary" @click="handleReOn(row)">重新上架</el-button>
                </template>
              </div>
            </template>
          </el-table-column>
        </el-table>
        <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
      </template>

      <!-- ============ 需求（需求超市：审核通过 / 驳回 / 下架，F-5 并入） ============ -->
      <template v-else>
        <div class="ts-filter query-card" style="--ts-filter-cols: 4">
          <div class="ts-filter__grid">
            <div class="ts-filter__row">
              <label class="ts-filter__label">关键字</label>
              <el-input v-model="dq.keyword" placeholder="需求名称 / 编号" clearable maxlength="50" @keyup.enter="dSearch" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">审核状态</label>
              <el-select v-model="dq.auditStatusList" multiple collapse-tags clearable placeholder="全部">
                <el-option v-for="s in ts_audit_status" :key="s.value" :label="s.label" :value="s.value" />
              </el-select>
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">在架状态</label>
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
          <el-table-column label="归属空间" min-width="150">
            <template #default><span v-if="space"><span class="dotc mr-1" :style="{ background: space.themeColor }" />{{ space.spaceName }}</span></template>
          </el-table-column>
          <el-table-column prop="proposerName" label="提出方" min-width="140" show-overflow-tooltip />
          <el-table-column prop="urgency" label="紧急度" width="90">
            <template #default="{ row }"><span class="ts-tag" :class="urgencyClass(row.urgency)">{{ dictLabel(ts_urgency, row.urgency) }}</span></template>
          </el-table-column>
          <el-table-column prop="auditStatus" label="审核状态" width="100"><template #default="{ row }"><span :class="pillClass(row.auditStatus)">{{ dictLabel(ts_audit_status, row.auditStatus) }}</span></template></el-table-column>
          <el-table-column prop="shelfStatus" label="在架状态" width="100"><template #default="{ row }"><span :class="pillClass(row.shelfStatus)">{{ dictLabel(ts_shelf_status, row.shelfStatus) }}</span></template></el-table-column>
          <el-table-column prop="publishTime" label="上架时间" width="150"><template #default="{ row }">{{ fmtTime(row.publishTime) }}</template></el-table-column>
          <el-table-column prop="validUntil" label="有效期至" width="110" />
          <el-table-column prop="auditRemark" label="审核意见" min-width="140" show-overflow-tooltip />
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="{ row }">
              <!-- U-02 / P1-03：与资源 / 产品页签对齐 —— 待审行「审核通过 · 驳回 · 详情」，其余行「详情 · （在架）门户查看 · （在架）下架」 -->
              <div class="ts-ops">
                <template v-if="row.auditStatus === 'PENDING'">
                  <el-button v-hasPermi="['ts:shelfAudit:demandApprove']" link type="primary" @click="handleDemandApprove(row)">审核通过</el-button>
                  <el-button v-hasPermi="['ts:shelfAudit:demandReject']" link type="danger" @click="handleDemandReject(row)">驳回</el-button>
                  <el-button link type="primary" @click="openDemandDetail(row)">详情</el-button>
                </template>
                <template v-else>
                  <el-button link type="primary" @click="openDemandDetail(row)">详情</el-button>
                  <el-button v-if="row.shelfStatus === 'ON' && demandPortalHref(row)" link type="primary" @click="openDemandPortal(row)">门户查看</el-button>
                  <el-button v-if="row.shelfStatus === 'ON'" v-hasPermi="['ts:shelfAudit:demandOffline']" link type="danger" @click="handleDemandOffline(row)">下架</el-button>
                </template>
              </div>
            </template>
          </el-table-column>
        </el-table>
        <pagination v-show="dTotal > 0" v-model:page="dPageNum" v-model:limit="dPageSize" :total="dTotal" @pagination="dLoad" />
      </template>
    </div>

    <div class="ts-tip-bar">
      <span>规则说明：审批通过仅改变对象在本空间门户的归属与展示，<b>不改变基础支撑平台的登记 / 凭证状态</b>；驳回须填写意见，申请人可在「我的申请」查看并重新发起；需求超市上架由需求域「需求库」或门户「发布需求」发起，审核在「数据需求」页签完成。</span>
    </div>

    <!-- 我的申请 -->
    <!-- U-02：需求上架详情（居中 ts-dialog，ts-desc 两列；数据 = 行数据 + GET /shelf/demand/{id} 刷新） -->
    <el-dialog v-model="dDetail.visible" class="ts-dialog ts-dialog--md" align-center destroy-on-close>
      <template #header><span class="el-dialog__title">需求上架详情 · {{ dDetail.row?.demandName || '' }}</span></template>
      <div v-if="dDetail.row" v-loading="dDetail.loading" class="ts-desc">
        <div class="ts-desc__item"><div class="ts-desc__label">名称</div><div class="ts-desc__value"><span class="ts-tag ts-tag--warning mr-1">需求</span><b>{{ dDetail.row.demandName }}</b><span class="text-gray-400 ml-1">{{ dDetail.row.demandNo }}</span></div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">归属空间</div><div class="ts-desc__value"><span v-if="space"><span class="dotc mr-1" :style="{ background: space.themeColor }" />{{ space.spaceName }}</span></div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">提出方</div><div class="ts-desc__value">{{ dDetail.row.proposerName || '—' }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">紧急度</div><div class="ts-desc__value"><span class="ts-tag" :class="urgencyClass(dDetail.row.urgency)">{{ dictLabel(ts_urgency, dDetail.row.urgency) }}</span></div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">审核状态</div><div class="ts-desc__value"><span :class="pillClass(dDetail.row.auditStatus)">{{ dictLabel(ts_audit_status, dDetail.row.auditStatus) }}</span></div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">在架状态</div><div class="ts-desc__value"><span :class="pillClass(dDetail.row.shelfStatus)">{{ dictLabel(ts_shelf_status, dDetail.row.shelfStatus) }}</span></div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">上架时间</div><div class="ts-desc__value">{{ fmtTime(dDetail.row.publishTime) || '—' }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">有效期至</div><div class="ts-desc__value">{{ dDetail.row.validUntil || '—' }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">下架时间</div><div class="ts-desc__value">{{ fmtTime(dDetail.row.offTime) || '—' }}</div></div>
        <div v-if="dDetail.row.shelfStatus === 'OFF'" class="ts-desc__item"><div class="ts-desc__label">下架原因</div><div class="ts-desc__value">{{ dictLabel(ts_off_reason, dDetail.row.offReasonCode) }}<span v-if="dDetail.row.offRemark" class="text-gray-400 ml-1">· {{ dDetail.row.offRemark }}</span></div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">审核时间</div><div class="ts-desc__value">{{ fmtTime(dDetail.row.auditTime) || '—' }}</div></div>
        <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">上架说明</div><div class="ts-desc__value">{{ dDetail.row.shelfDesc || '—' }}</div></div>
        <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">审核意见</div><div class="ts-desc__value">{{ dDetail.row.auditRemark || '—' }}</div></div>
      </div>
      <template #footer>
        <el-button @click="dDetail.visible = false">关闭</el-button>
        <el-button v-if="dDetail.row?.shelfStatus === 'ON' && demandPortalHref(dDetail.row)" type="primary" @click="openDemandPortal(dDetail.row!)">门户查看</el-button>
      </template>
    </el-dialog>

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
    <shelf-off-dialog v-model="demandOff.visible" mode="DEMAND" :items="demandOffItems" :saving="batching" @submit="doDemandOff" />
  </div>
</template>

<script setup lang="ts" name="ShelfManage">
import SpaceBadge from '@/components/trustspace/SpaceBadge.vue';
import {
  approveDemandShelf, batchApproveShelfApply, listDemandShelf, listShelfApply, listShelfItem, normalizeShelfQuery, offlineDemandShelf, offShelfItem,
  rejectDemandShelf, rejectShelfApply, SHELF_APPLY_EXPORT_URL, SHELF_ITEM_EXPORT_URL, submitShelfApply, getDemandShelf } from '@/api/trustspace/shelf';
import type { TsDemandShelfQuery, TsDemandShelfVo, TsShelfApplyVo, TsShelfItemQuery, TsShelfItemVo, TsShelfOffPayload } from '@/api/trustspace/shelf/types';
import { pillClass } from '@/enums/trustspace';
import { checkPermi } from '@/utils/permission';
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
const { ts_shelf_status, ts_apply_type, ts_audit_status, ts_urgency, ts_off_reason } = toRefs<any>(proxy?.useDict('ts_shelf_status', 'ts_apply_type', 'ts_audit_status', 'ts_urgency', 'ts_off_reason'));
const dictLabel = (dict: DictDataOption[] | undefined, v?: string | null) => dict?.find((o) => o.value === v)?.label ?? v ?? '—';
const urgencyClass = (u?: string) => (({ URGENT: 'ts-tag--danger', HIGH: 'ts-tag--warning', MEDIUM: '', LOW: 'ts-tag--grey' }) as Record<string, string>)[u || ''] ?? 'ts-tag--grey';
const route = useRoute();
const spaceStore = useSpaceStore();
const space = computed(() => spaceStore.currentSpace);
// F-5：审批能力（原 P06）—— 权限码不变
const canApprove = checkPermi(['ts:shelfAudit:approve']);
const canReject = checkPermi(['ts:shelfAudit:reject']);
/** 待审批行：在架 AUDITING（上架申请中）或最近一次申请仍 PENDING（待审下架） */
const isPending = (row: TsShelfItemVo) => !!row.lastApplyId && (row.shelfStatus === 'AUDITING' || row.lastAuditStatus === 'PENDING');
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
/** 页签角标：待审批数（无权限 403 / 失败记 0，不抛未处理异常） */
const pendingCount = reactive<Record<Tab, number>>({ RESOURCE: 0, PRODUCT: 0, DEMAND: 0 });
const safeTotal = (p: Promise<{ total?: number }>) => p.then((r) => r.total || 0).catch(() => 0);
const refreshPending = async () => {
  const [r, p, d] = await Promise.all([
    safeTotal(listShelfApply({ pageNum: 1, pageSize: 1, objType: 'RESOURCE', auditStatusList: ['PENDING'] })),
    safeTotal(listShelfApply({ pageNum: 1, pageSize: 1, objType: 'PRODUCT', auditStatusList: ['PENDING'] })),
    safeTotal(listDemandShelf({ pageNum: 1, pageSize: 1, auditStatusList: ['PENDING'] }))
  ]);
  pendingCount.RESOURCE = r;
  pendingCount.PRODUCT = p;
  pendingCount.DEMAND = d;
};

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
const selectedOn = computed(() => selected.value.filter((r) => r.shelfStatus === 'ON' && !isPending(r)));
const selectedPending = computed(() => selected.value.filter((r) => isPending(r)));
const batching = ref(false);

// ---------------------------------------------------------------- 审批（F-5：原 P06 能力，接口 / 权限码不变）
const promptReason = async (title: string, msg: string) => {
  try {
    const { value } = await ElMessageBox.prompt(msg, title, {
      inputType: 'textarea', customClass: 'ts-msgbox--reason', inputPlaceholder: '请填写意见（必填，≤500 字）', confirmButtonText: '确定', cancelButtonText: '取消',
      inputValidator: (v: string) => (!!v && !!v.trim() && v.trim().length <= 500) || '意见必填且不超过 500 字'
    });
    return (value || '').trim();
  } catch { return null; }
};
const handleReject = async (row: TsShelfItemVo) => {
  if (!row.lastApplyId) return;
  const remark = await promptReason('驳回申请', `驳回「${row.objName}」的${row.lastApplyType === 'OFF' ? '下架' : '上架'}申请，请填写驳回意见：`);
  if (remark === null) return;
  await rejectShelfApply({ applyId: row.lastApplyId, remark });
  ElMessage.success('已驳回');
  await afterChange();
};
const handleBatchApprove = async () => {
  const ids = selectedPending.value.map((r) => r.lastApplyId!).filter(Boolean);
  if (!ids.length) return;
  try {
    await ElMessageBox.confirm(`确定批量通过选中的 ${ids.length} 条待审批申请？任一条失败将整体回滚。`, '批量审批', { type: 'warning', confirmButtonText: '通过' });
  } catch { return; }
  batching.value = true;
  try {
    const n = (await batchApproveShelfApply({ applyIds: ids, remark: '批量通过' })).data;
    ElMessage.success(`已通过 ${n} 条`);
    tableRef.value?.clearSelection();
    await afterChange();
  } finally {
    batching.value = false;
  }
};
const handleExportAudit = () => {
  const params = normalizeShelfQuery({ pageNum: 1, pageSize: 100, objType: tab.value === 'DEMAND' ? undefined : tab.value, keyword: query.keyword || undefined });
  proxy?.download(SHELF_APPLY_EXPORT_URL, params, `上下架审批清单_${tab.value}_${Date.now()}.xlsx`);
};
const handleDemandApprove = async (row: TsDemandShelfVo) => {
  try {
    await ElMessageBox.confirm(`确定通过需求「${row.demandName}」发布到需求超市？`, '审核通过', { type: 'info', confirmButtonText: '通过' });
  } catch { return; }
  await approveDemandShelf({ shelfId: row.shelfId });
  ElMessage.success('审核通过');
  await afterChange();
};
const handleDemandReject = async (row: TsDemandShelfVo) => {
  const remark = await promptReason('驳回需求发布', `驳回需求「${row.demandName}」的发布申请，请填写驳回意见：`);
  if (remark === null) return;
  await rejectDemandShelf({ shelfId: row.shelfId, remark });
  ElMessage.success('已驳回');
  await afterChange();
};
// U-03 / E-14：需求下架与资源 / 产品下架共用 ShelfOffDialog（mode=DEMAND：原因下拉必选 + 补充说明，无计划时间，立即生效）
const demandOff = reactive<{ visible: boolean; row: TsDemandShelfVo | null }>({ visible: false, row: null });
const demandOffItems = computed(() => (demandOff.row ? [{ itemId: demandOff.row.shelfId, objName: demandOff.row.demandName || '需求', objCode: demandOff.row.demandNo }] : []));
const handleDemandOffline = (row: TsDemandShelfVo) => { demandOff.row = row; demandOff.visible = true; };
const doDemandOff = async (payload: TsShelfOffPayload) => {
  if (!demandOff.row) return;
  batching.value = true;
  try {
    await offlineDemandShelf(demandOff.row.shelfId, payload);
    ElMessage.success('已下架');
    demandOff.visible = false;
    await afterChange();
  } finally {
    batching.value = false;
  }
};

// 发起下架：单条 / 批量共用 ShelfOffDialog（U-03/E-14：原因下拉必选 + 计划下架时间 + 补充说明）；逐条提交 PUT /shelf/item/{id}/off（后端无批量端点）
const off = reactive<{ visible: boolean; items: TsShelfItemVo[] }>({ visible: false, items: [] });
const handleOff = (row: TsShelfItemVo) => { off.items = [row]; off.visible = true; };
const handleBatchOff = () => { if (!selectedOn.value.length) return; off.items = [...selectedOn.value]; off.visible = true; };
const doOff = async (payload: TsShelfOffPayload) => {
  const list = off.items;
  if (!list.length) return;
  batching.value = true;
  try {
    if (list.length === 1) {
      await offShelfItem(list[0].itemId, payload);
      ElMessage.success('下架申请已提交，待审批通过后生效');
    } else {
      // 单条失败不中断；结束后汇总成功 / 失败及原因
      const failed: { name: string; msg: string }[] = [];
      let okCnt = 0;
      for (const row of list) {
        try {
          await offShelfItem(row.itemId, { ...payload, reason: payload.reason || '批量下架' });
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
      inputType: 'textarea', customClass: 'ts-msgbox--reason', confirmButtonText: '提交上架申请', cancelButtonText: '取消',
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

// ---------------------------------------------------------------- 需求（详情 / 门户查看 / 审核 / 下架）
/** U-02：需求详情弹窗（先用行数据展示，再拉 GET /shelf/demand/{id} 刷新） */
const dDetail = reactive<{ visible: boolean; loading: boolean; row?: TsDemandShelfVo }>({ visible: false, loading: false });
const openDemandDetail = async (row: TsDemandShelfVo) => {
  dDetail.row = row;
  dDetail.visible = true;
  dDetail.loading = true;
  try {
    dDetail.row = (await getDemandShelf(row.shelfId)).data || row;
  } catch {
    /* 保留行数据 */
  } finally {
    dDetail.loading = false;
  }
};
/** 门户需求详情：/space/{slug}/demand/{demandId} */
const demandPortalHref = (row: TsDemandShelfVo) => {
  const slug = (space.value?.portalUrl || '').split('/')[2];
  return slug && row.demandId ? `/space/${slug}/demand/${row.demandId}` : '';
};
const openDemandPortal = (row: TsDemandShelfVo) => { const h = demandPortalHref(row); if (h) window.open(h, '_blank'); };
const { loading: dLoading, rows: dRows, total: dTotal, pageNum: dPageNum, pageSize: dPageSize, query: dq, load: dLoad, search: dSearch, reset: dReset } =
  usePageList<TsDemandShelfQuery, TsDemandShelfVo>({ fetcher: listDemandShelf, initialQuery: () => ({ keyword: '', auditStatusList: [], shelfStatusList: [] }), immediate: false });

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

const onTabChange = () => { selected.value = []; return tab.value === 'DEMAND' ? dSearch() : Promise.all([search(), refreshStats()]); };
const afterChange = async () => { await Promise.all([onTabChange(), refreshPending()]); };

watch(() => spaceStore.currentSpaceId, () => afterChange());

onMounted(async () => {
  // 页签定位：?objType=（P07 历史）与 ?tab=（原 P06 待办 / 工作台直达）均兼容
  const t = (route.query.tab || route.query.objType) as string | undefined;
  if (t === 'PRODUCT' || t === 'DEMAND' || t === 'RESOURCE') tab.value = t;
  await afterChange();
  if (route.query.itemId) openDetail(String(route.query.itemId));
  // F-5：待办 route_path /space-admin/shelf/audit?applyId= 经路由 redirect 到本页 → 自动打开审核弹窗
  if (route.query.applyId) openApply(String(route.query.applyId));
  if (route.query.action === 'create' && tab.value !== 'DEMAND') picker.visible = true;
});
</script>

<style lang="scss" scoped>
.stat-row { margin-bottom: 16px; }
</style>
