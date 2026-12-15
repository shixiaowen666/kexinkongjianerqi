<!--
  标题：      ecoAdmin/crm/project/index.vue
  功能：      P14 项目管理（生态管理端 · 商机管理）：状态页签 + 4 指标卡 + 列表（状态 pill / 超期标红 / 进度条 / 里程碑完成度）
              + 新建/编辑弹窗 + 项目详情弹窗（ts-dialog--xl：五步骤条 + 左页签 计划/周报/交付物/纪要/验收/成员 + 右 立项信息/交付进度）
              + 新建计划、周报填报、交付物上传、纪要、风险、发起验收 / 结项、终止 弹窗；结项 / 终止后只读。
  说明：      数据来源 /trustspace/project/**；状态常量 api/trustspace/project/types（PROJECT_STATUS），展示走字典 ts_project_status / ts_project_deliverable_type。
              ?projectId= 直接打开详情（商机赢单跳转 / 待办跳转）。确认验收 / 结项在 P15「交付与结项」页（/sx2/eco-management/crm/acceptance）。
              UI（R7）：按墨刀 102_P14-项目管理 + 103/105/109/111 四态详情 + 104/106/107/108/110 弹窗改版：
              ts-page → ts-page-head → ts-stat-grid → 单张 ts-card--tabs（状态页签 → ts-filter 4 列 → 工具行 → ts-table → 分页）→ ts-tip-bar；
              详情抽屉 → el-dialog.ts-dialog--xl（根 class .crm-project-dialog），五个子弹窗 ts-dialog--md / --sm（label-position=top）。
              保留 .page-head / .query-card / .table-card / .table-toolbar / .stat-grid / .stat-card / .weekly-card / .gantt-row / b.link 供 e2e_w5_crm.py 与 AppMain 内滚。
              F-17：「来源商机」只读链接 → 弹窗查看（赢单商机已不在商机默认列表）。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-12
  修改记录：
    - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
    - 2026-12-13：阶段 2 UI 改版（W5 R7）：墨刀 P14 版式；详情抽屉 → 居中弹窗；el-tag → ts-tag；去写死颜色；来源商机只读弹窗
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">项目管理</div>
        <div class="ts-page-head__desc page-head__desc">商机赢单后自动生成待交付项目；制定里程碑计划、按周填报进度、上传交付物，验收通过后发起结项；超期自动标记延期。</div>
      </div>
      <div class="ts-page-head__extra">
        <el-button v-hasPermi="['ts:project:scan']" :loading="scanning" @click="handleOverdueScan">超期扫描</el-button>
        <el-button v-hasPermi="['ts:project:query']" @click="handleExport">导出</el-button>
        <el-button v-hasPermi="['ts:project:add']" type="primary" @click="openForm()">+ 新建项目</el-button>
      </div>
    </div>

    <div class="ts-stat-grid stat-grid" style="--ts-stat-cols: 4">
      <div class="stat-card"><div class="stat-card__label">项目总数</div><div class="stat-card__value">{{ total }}<span class="stat-card__unit">个</span></div><div class="stat-card__hint">当前筛选结果</div></div>
      <div class="stat-card"><div class="stat-card__label">交付中</div><div class="stat-card__value">{{ stats.active }}<span class="stat-card__unit">个</span></div><div class="stat-card__hint">进行中 + 已延期（本页）</div></div>
      <div class="stat-card"><div class="stat-card__label">待确认</div><div class="stat-card__value">{{ stats.confirming }}<span class="stat-card__unit">个</span></div><div class="stat-card__hint">验收 / 结项待部门负责人确认（本页）</div></div>
      <div class="stat-card"><div class="stat-card__label">超期 / 风险</div><div class="stat-card__value">{{ stats.risk }}<span class="stat-card__unit">个</span></div><div class="stat-card__hint">已超期或已标记风险（本页）</div></div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="statusTab">
        <el-tab-pane v-for="t in STATUS_TABS" :key="t.value" :label="t.label" :name="t.value" />
      </el-tabs>

      <div class="ts-filter query-card" style="--ts-filter-cols: 4">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">关键字</label>
            <el-input v-model="query.keyword" placeholder="项目 / 客户 / 编号 / 订单号" clearable maxlength="50" @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">范围</label>
            <el-select v-model="query.quick" clearable placeholder="全部项目" @change="search">
              <el-option v-for="q in QUICKS" :key="q.value" :label="q.label" :value="q.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">状态</label>
            <el-select v-model="query.statusList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_project_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">计划结束</label>
            <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" />
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
          </div>
          <div class="ts-table-toolbar__right">
            <span class="od-legend"><i class="od-dot" />已超期行标红</span>
            共 {{ total }} 条
          </div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" :row-class-name="rowClass" @sort-change="onSortChange">
        <el-table-column prop="projectNo" label="项目编号" width="150" />
        <el-table-column label="项目名称" min-width="220">
          <template #default="{ row }">
            <b class="link ts-cell-title" @click="openDetail(row.projectId)">{{ row.projectName }}</b>
            <div class="ts-cell-sub">订单 {{ row.orderNo }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="customerName" label="客户" min-width="140" show-overflow-tooltip />
        <el-table-column label="负责人" width="130">
          <template #default="{ row }">
            <span class="owner-cell"><span class="ts-avatar ts-avatar--sm">{{ (row.ownerName || '?').slice(0, 1) }}</span><span class="owner-cell__name">{{ row.ownerName }}<small>{{ row.ownerDeptName || '' }}</small></span></span>
          </template>
        </el-table-column>
        <el-table-column prop="progress" label="进度" width="140" sortable="custom">
          <template #default="{ row }"><!-- R8-C（UA-36）：统一「条 + 百分比」，不用 status 图标（已交付 / 风险行不再丢百分比、列内不跳动）；状态语义由状态列承担 -->
            <el-progress :percentage="row.progress" :stroke-width="6" :color="row.projectStatus === 'CLOSED' ? 'var(--el-color-success)' : row.overdue ? 'var(--el-color-danger)' : undefined" /></template>
        </el-table-column>
        <el-table-column label="里程碑" width="80" align="center"><template #default="{ row }">{{ row.milestoneDone }} / {{ row.milestoneTotal }}</template></el-table-column>
        <el-table-column prop="planEndDate" label="计划周期" width="190" sortable="custom">
          <template #default="{ row }">
            {{ row.planStartDate }} ~ {{ row.planEndDate }}
            <div class="ts-cell-sub" :class="{ 'od-text': row.overdue }">{{ remainText(row) }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="projectStatus" label="状态" width="100" sortable="custom">
          <template #default="{ row }">
            <span :class="pillClass(row.projectStatus)">{{ dictLabel(ts_project_status, row.projectStatus) }}</span>
            <div v-if="row.acceptanceStatus && ['PENDING', 'CLOSING', 'REJECT'].includes(row.acceptanceStatus)" class="ts-cell-sub">{{ ACC_LABEL[row.acceptanceStatus] }}</div>
          </template>
        </el-table-column>
        <el-table-column label="风险" width="80" align="center">
          <template #default="{ row }"><span v-if="row.riskFlag === '1'" class="ts-tag ts-tag--danger">风险</span><span v-else class="dotc">—</span></template>
        </el-table-column>
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button link type="primary" @click="openDetail(row.projectId)">详情</el-button>
              <el-button v-if="row.canEdit && hasPermi('ts:project:weekly')" link type="primary" @click="openDetail(row.projectId, 'weekly')">周报</el-button>
              <el-button v-if="row.canEdit && ['IN_PROGRESS', 'DELAYED'].includes(row.projectStatus) && row.acceptanceStatus !== 'PENDING' && hasPermi('ts:project:acceptance')" link type="primary" @click="openAccept(row, 'ACCEPT')">发起验收</el-button>
              <el-button v-else-if="row.canEdit && row.projectStatus === 'DELIVERED' && row.acceptanceStatus !== 'CLOSING' && hasPermi('ts:projectClose:close')" link type="primary" @click="openAccept(row, 'CLOSE')">发起结项</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar">
      规则说明：商机赢单后自动生成「待交付」项目；首次制定里程碑计划后进入「进行中」；计划结束日已过且未交付自动置「已延期」并通知负责人；验收 / 结项由部门负责人在「交付与结项」页确认；结项或终止后项目转为只读归档。
    </div>

    <!-- 新建 / 编辑（≥8 字段 → --lg） -->
    <el-dialog v-model="form.visible" :title="form.data.projectId ? '编辑项目' : '新建项目'" class="ts-dialog ts-dialog--lg" align-center destroy-on-close append-to-body>
      <el-form ref="formRef" :model="form.data" :rules="rules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="项目名称" prop="projectName"><el-input v-model="form.data.projectName" maxlength="60" show-word-limit /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="客户名称" prop="customerName"><el-input v-model="form.data.customerName" maxlength="100" /></el-form-item></el-col>
          <el-col v-if="!form.data.projectId" :span="24"><el-form-item label="一期订单" prop="orderNo"><order-picker v-model="form.data.orderNo!" @picked="(o) => { if (!form.data.signAmount) form.data.signAmount = o.amount; if (!form.data.customerName) form.data.customerName = o.buyerName || ''; }" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="签约金额(元)" prop="signAmount"><el-input-number v-model="form.data.signAmount" :min="0.01" :precision="2" :controls="false" style="width: 100%" placeholder="默认订单金额" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="负责人" prop="ownerUserId">
            <el-select v-model="form.data.ownerUserId" filterable remote :remote-method="searchUsers" :loading="userLoading" :disabled="!!form.data.projectId && !canReassign" placeholder="默认本人">
              <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName || u.userName)" :value="u.userId" />
            </el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="计划开始" prop="planStartDate"><el-date-picker v-model="form.data.planStartDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="计划结束" prop="planEndDate"><el-date-picker v-model="form.data.planEndDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="交付内容" prop="deliveryContent"><el-input v-model="form.data.deliveryContent" type="textarea" :rows="3" maxlength="2000" show-word-limit /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="项目成员" prop="memberUserIds">
            <el-select v-model="form.data.memberUserIds" multiple filterable remote :remote-method="searchUsers" :loading="userLoading" :multiple-limit="20" placeholder="最多 20 人（不含负责人）" style="width: 100%">
              <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName || u.userName)" :value="u.userId" />
            </el-select>
          </el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="form.visible = false">取消</el-button>
        <el-button type="primary" :loading="form.saving" @click="saveForm">保存</el-button>
      </template>
    </el-dialog>

    <!-- 项目详情（原抽屉 → ts-dialog--xl；墨刀 103/105/109/111 四态） -->
    <el-dialog v-model="detail.visible" class="ts-dialog ts-dialog--xl crm-project-dialog" align-center destroy-on-close>
      <template #header>
        <div class="ts-dialog__head">
          <b class="ts-dialog__head-title">{{ detail.data?.projectName || '项目详情' }}</b>
         <span v-if="detail.data" class="ts-dialog__head-tags">
            <span :class="pillClass(detail.data.projectStatus)">{{ dictLabel(ts_project_status, detail.data.projectStatus) }}</span>
           <span v-if="detail.data.riskFlag === '1'" class="ts-tag ts-tag--danger">风险</span>
           <span v-if="isProjectReadonly(detail.data.projectStatus)" class="ts-tag ts-tag--grey">（只读）归档</span>
          </span>
         <span v-if="detail.data" class="ts-dialog__head-actions head-progress">
            <el-progress :percentage="detail.data.progress" :stroke-width="6" :status="detail.data.projectStatus === 'CLOSED' ? 'success' : detail.data.overdue ? 'exception' : undefined" />
          </span>
        </div>
      </template>
      <div v-loading="detail.loading">
        <template v-if="detail.data">
          <div class="dlg-sub">项目编号 {{ detail.data.projectNo }} · 订单 {{ detail.data.orderNo }} · 项目负责人 {{ detail.data.ownerName }}</div>

          <el-steps :active="stepActive" :process-status="detail.data.projectStatus === 'TERMINATED' ? 'error' : 'process'" finish-status="success" align-center class="ts-steps">
            <el-step title="项目立项" :description="fmtDate(detail.data.createTime)" />
            <el-step title="计划排期" :description="detail.data.milestoneTotal ? `${detail.data.milestoneTotal} 个里程碑` : '待制定'" />
            <el-step title="交付实施" :description="`进度 ${detail.data.progress}%`" />
            <el-step title="验收确认" :description="ACC_LABEL[detail.data.acceptanceStatus || ''] || '—'" />
            <el-step title="结项复盘" :description="detail.data.projectStatus === 'CLOSED' ? fmtDate(detail.data.closeTime) : detail.data.projectStatus === 'TERMINATED' ? '已终止' : '—'" />
          </el-steps>

          <div v-if="detail.data.acceptanceStatus === 'PENDING'" class="ts-tip-bar ts-tip-bar--warning mb-3">验收申请待部门负责人确认；确认通过后项目进入「已交付」，可发起结项。</div>
          <div v-else-if="detail.data.acceptanceStatus === 'CLOSING'" class="ts-tip-bar ts-tip-bar--warning mb-3">结项申请待部门负责人确认；确认通过后项目「已结项」并转为只读归档。</div>
          <div v-else-if="detail.data.acceptanceStatus === 'REJECT'" class="ts-tip-bar ts-tip-bar--warning mb-3">验收未通过：{{ latestOpinion || '—' }}。请补充交付物后重新发起验收。</div>
          <div v-else-if="detail.data.projectStatus === 'CLOSED'" class="ts-tip-bar mb-3">已结项（{{ fmtTime(detail.data.closeTime) }}）：{{ detail.data.closeDesc || '—' }}。项目已归档为只读。</div>
          <div v-else-if="detail.data.projectStatus === 'TERMINATED'" class="ts-tip-bar ts-tip-bar--plain mb-3">已终止：{{ detail.data.closeDesc || '—' }}。项目已归档为只读。</div>
          <div v-if="detail.data.riskFlag === '1'" class="ts-tip-bar ts-tip-bar--warning mb-3">风险：{{ detail.data.riskDesc }}</div>

          <div class="ts-two-col detail-cols" style="--ts-aside-w: 300px">
            <div class="detail-main">
              <el-tabs v-model="tab">
                <el-tab-pane name="milestone"><template #label>项目计划<span v-if="detail.data.milestones?.length" class="ts-tabs__count">{{ detail.data.milestones?.length }}</span></template>
                  <div class="pane-bar">
                    <span class="pane-bar__hint">最多 10 个；首次制定计划后项目进入「进行中」；勾选即标记完成</span>
                    <el-button v-if="detail.data.canEdit" v-hasPermi="['ts:project:plan']" type="primary" size="small" @click="openMilestone()">+ 新建里程碑</el-button>
                  </div>
                  <div v-if="detail.data.milestones?.length" class="gantt">
                    <div v-for="(m, idx) in detail.data.milestones" :key="m.milestoneId" class="gantt-row" :class="{ 'gantt-row--done': m.doneFlag === '1', 'gantt-row--overdue': m.overdue }" :data-milestone-id="m.milestoneId">
                      <div class="gantt-row__name">
                        <el-checkbox :model-value="m.doneFlag === '1'" :disabled="!detail.data.canEdit || !hasPermi('ts:project:plan')" @change="(v: any) => toggleMilestone(m, !!v)" />
                        <span class="ml-2">{{ idx + 1 }}. {{ m.milestoneName }}</span>
                       <span v-if="m.ownerName" class="ts-tag ts-tag--grey ml-2">{{ m.ownerName }}</span>
                      </div>
                      <div class="gantt-row__bar"><div class="gantt-bar" :style="ganttStyle(m)"><span>{{ m.planDate }}</span></div></div>
                      <div class="gantt-row__state"><span :class="pillClass(m.doneFlag === '1' ? 'CLOSED' : m.overdue ? 'DELAYED' : 'IN_PROGRESS')">{{ m.doneFlag === '1' ? '已完成' : m.overdue ? '已超期' : '进行中' }}</span></div>
                      <div class="gantt-row__ops ts-ops">
                        <template v-if="detail.data.canEdit && hasPermi('ts:project:plan')">
                          <el-button link size="small" title="上移" :disabled="idx === 0 || sorting" @click="moveMilestone(idx, -1)">↑</el-button>
                          <el-button link size="small" title="下移" :disabled="idx === detail.data.milestones!.length - 1 || sorting" @click="moveMilestone(idx, 1)">↓</el-button>
                          <el-button link type="primary" size="small" @click="openMilestone(m)">编辑</el-button>
                          <el-button link type="danger" size="small" @click="doRemoveMilestone(m)">删除</el-button>
                        </template>
                      </div>
                    </div>
                    <div class="gantt-axis"><span>{{ detail.data.planStartDate }}</span><span>{{ detail.data.planEndDate }}</span></div>
                  </div>
                  <div v-else class="ts-empty">尚未制定里程碑计划</div>
                </el-tab-pane>

                <el-tab-pane name="weekly"><template #label>周报<span v-if="detail.data.weeklies?.length" class="ts-tabs__count">{{ detail.data.weeklies?.length }}</span></template>
                  <div v-if="detail.data.canEdit && hasPermi('ts:project:weekly')" class="ts-card weekly-card">
                    <div class="ts-card__title">填报周报<span class="ts-card__sub">同一周重复填报将覆盖</span></div>
                    <el-form ref="weeklyRef" :model="weekly.data" :rules="weeklyRules" label-position="top">
                      <el-row :gutter="16">
                        <el-col :span="8"><el-form-item label="年周" prop="yearWeek"><el-input v-model="weekly.data.yearWeek" placeholder="如 2026W50" /></el-form-item></el-col>
                        <el-col :span="16"><el-form-item label="进度 %" prop="progress"><el-slider v-model="weekly.data.progress" :min="0" :max="100" :step="5" show-input /></el-form-item></el-col>
                        <el-col :span="24"><el-form-item label="本周完成" prop="doneContent"><el-input v-model="weekly.data.doneContent" type="textarea" :rows="2" maxlength="1000" show-word-limit /></el-form-item></el-col>
                        <el-col :span="12"><el-form-item label="下周计划" prop="nextPlan"><el-input v-model="weekly.data.nextPlan" type="textarea" :rows="2" maxlength="1000" /></el-form-item></el-col>
                        <el-col :span="12"><el-form-item label="风险问题" prop="riskIssue"><el-input v-model="weekly.data.riskIssue" type="textarea" :rows="2" maxlength="500" /></el-form-item></el-col>
                      </el-row>
                      <div class="text-right"><el-button type="primary" :loading="weekly.saving" @click="saveWeeklyForm">提交周报</el-button></div>
                    </el-form>
                  </div>
                  <ul v-if="detail.data.weeklies?.length" class="ts-timeline mt-3">
                    <li v-for="(w, i) in detail.data.weeklies" :key="w.weeklyId" :class="{ 'is-active': i === 0 }">
                      <span class="ts-timeline__dot" />
                      <div class="ts-timeline__body">
                        <div class="ts-timeline__title">{{ w.yearWeek }} · 进度 {{ w.progress }}%</div>
                        <div class="ts-timeline__meta">{{ w.reportUserName }} · {{ fmtTime(w.reportTime) }}</div>
                        <div class="ts-timeline__text">完成：{{ w.doneContent }}<template v-if="w.nextPlan">
计划：{{ w.nextPlan }}</template><template v-if="w.riskIssue">
风险：{{ w.riskIssue }}</template></div>
                      </div>
                    </li>
                  </ul>
                  <div v-else class="ts-empty">暂无周报</div>
                </el-tab-pane>

                <el-tab-pane name="deliverable"><template #label>交付物管理<span v-if="detail.data.deliverables?.length" class="ts-tabs__count">{{ detail.data.deliverables?.length }}</span></template>
                  <div class="pane-bar">
                    <span class="pane-bar__hint">同一标题再次上传即生成新版本</span>
                    <el-button v-if="detail.data.canEdit" v-hasPermi="['ts:project:deliverable']" type="primary" size="small" @click="openDeliverable">+ 提交交付物</el-button>
                  </div>
                  <div v-if="detail.data.deliverables?.length" class="file-list">
                    <div v-for="d in detail.data.deliverables" :key="d.deliverableId" class="ts-file-card">
                      <span class="ts-file-card__icon"><el-icon><Document /></el-icon></span>
                      <div class="ts-file-card__body">
                        <div class="ts-file-card__name">{{ d.title }} <span class="ts-tag ts-tag--grey">v{{ d.version }}</span> <span class="ts-tag">{{ dictLabel(ts_project_deliverable_type, d.deliverableType) }}</span></div>
                        <div class="ts-file-card__meta">{{ d.fileName || d.description || '—' }} · {{ d.uploadUserName }} · {{ fmtTime(d.uploadTime) }}</div>
                      </div>
                      <div class="ts-file-card__ops ts-ops">
                        <el-link v-if="d.url" type="primary" :underline="false" :href="d.url" target="_blank">下载</el-link>
                        <el-button v-if="detail.data.canEdit && hasPermi('ts:project:deliverable')" link type="danger" size="small" @click="doRemoveDeliverable(d)">删除</el-button>
                      </div>
                    </div>
                  </div>
                  <div v-else class="ts-file-card is-empty">暂无交付物</div>
                </el-tab-pane>

                <el-tab-pane name="minutes"><template #label>沟通纪要<span v-if="detail.data.minutes?.length" class="ts-tabs__count">{{ detail.data.minutes?.length }}</span></template>
                  <div class="pane-bar">
                    <span class="pane-bar__hint">对项目各方（平台 / 买方 / 卖方）跨部门可见</span>
                    <el-button v-if="detail.data.canEdit" v-hasPermi="['ts:project:minutes']" type="primary" size="small" @click="minutes.visible = true">+ 添加沟通纪要</el-button>
                  </div>
                  <ul v-if="detail.data.minutes?.length" class="ts-timeline">
                    <li v-for="(m, i) in detail.data.minutes" :key="m.minutesId" :class="{ 'is-active': i === 0 }">
                      <span class="ts-timeline__dot" />
                      <div class="ts-timeline__body">
                        <div class="ts-timeline__title">{{ m.title }}</div>
                        <div class="ts-timeline__meta">{{ fmtTime(m.meetingTime) }} · {{ m.recordUserName }}<template v-if="m.attendees"> · 参会：{{ m.attendees }}</template></div>
                        <div class="ts-timeline__text">{{ m.content }}</div>
                      </div>
                    </li>
                  </ul>
                  <div v-else class="ts-empty">暂无沟通纪要</div>
                </el-tab-pane>

                <el-tab-pane name="acceptance"><template #label>验收记录<span v-if="detail.data.acceptances?.length" class="ts-tabs__count">{{ detail.data.acceptances?.length }}</span></template>
                  <el-table :data="detail.data.acceptances" class="ts-table" size="small">
                    <el-table-column label="类型" width="80"><template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ row.acceptanceType === 'ACCEPT' ? '验收' : '结项' }}</span></template></el-table-column>
                    <el-table-column label="发起" width="200"><template #default="{ row }">{{ row.initiateUserName }} · {{ fmtTime(row.initiateTime) }}</template></el-table-column>
                    <el-table-column label="结果" width="90"><template #default="{ row }"><span v-if="row.result" :class="pillClass(row.result === 'PASS' ? 'APPROVED' : 'REJECTED')">{{ row.result === 'PASS' ? '通过' : '不通过' }}</span><span v-else :class="pillClass('PENDING')">待确认</span></template></el-table-column>
                    <el-table-column label="确认" width="200"><template #default="{ row }"><template v-if="row.confirmTime">{{ row.confirmUserName }} · {{ fmtTime(row.confirmTime) }}</template><span v-else class="dotc">—</span></template></el-table-column>
                    <el-table-column prop="opinion" label="意见" min-width="160" show-overflow-tooltip />
                  </el-table>
                </el-tab-pane>

                <el-tab-pane name="member"><template #label>成员<span v-if="detail.data.members?.length" class="ts-tabs__count">{{ detail.data.members?.length }}</span></template>
                  <div class="member-list">
                    <span v-for="m in detail.data.members" :key="m.id" class="member-item"><span class="ts-avatar ts-avatar--sm" :class="{ 'is-success': m.roleName === '项目经理' }">{{ (m.userName || '?').slice(0, 1) }}</span>{{ m.userName }}<span class="ts-tag" :class="m.roleName === '项目经理' ? '' : 'ts-tag--grey'">{{ m.roleName }}</span></span>
                  </div>
                  <div class="pane-bar__hint mt-2">成员在「编辑项目」中维护（≤20 人）</div>
                </el-tab-pane>
              </el-tabs>
            </div>

            <div class="detail-aside">
              <div class="ts-card">
                <div class="ts-card__title">立项信息</div>
                <div class="ts-desc ts-desc--cols-1">
                  <div class="ts-desc__item"><div class="ts-desc__label">项目类型</div><div class="ts-desc__value"><span class="ts-tag">平台项目</span></div></div>
                  <div class="ts-desc__item"><div class="ts-desc__label">关联订单</div><div class="ts-desc__value">{{ detail.data.orderNo }}</div></div>
                  <!-- F-17：赢单商机已不在商机默认列表，此处只读弹窗查看 -->
                  <div class="ts-desc__item"><div class="ts-desc__label">来源商机</div><div class="ts-desc__value"><el-link v-if="detail.data.opportunityId" type="primary" :underline="false" @click="openSrcOpp(detail.data!.opportunityId)">{{ detail.data.opportunityNo || detail.data.opportunityId }}</el-link><span v-else>—</span></div></div>
                  <div class="ts-desc__item"><div class="ts-desc__label">客户</div><div class="ts-desc__value">{{ detail.data.customerName }}</div></div>
                  <div class="ts-desc__item"><div class="ts-desc__label">签约金额</div><div class="ts-desc__value">{{ fmtAmount(detail.data.signAmount) }} 元</div></div>
                  <div class="ts-desc__item"><div class="ts-desc__label">项目负责人</div><div class="ts-desc__value">{{ fmtUser(detail.data.ownerName, detail.data.ownerDeptName) }}</div></div>
                  <div class="ts-desc__item"><div class="ts-desc__label">项目周期</div><div class="ts-desc__value">{{ detail.data.planStartDate }} ~ {{ detail.data.planEndDate }}<div class="ts-cell-sub" :class="{ 'od-text': detail.data.overdue }">{{ remainText(detail.data) }}</div></div></div>
                  <div class="ts-desc__item"><div class="ts-desc__label">实际完成</div><div class="ts-desc__value">{{ detail.data.actualEndDate || '—' }}</div></div>
                  <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">交付内容</div><div class="ts-desc__value pre-wrap">{{ detail.data.deliveryContent }}</div></div>
                </div>
              </div>
              <div class="ts-card mt-3">
                <div class="ts-card__title">交付进度</div>
                <el-progress :percentage="detail.data.progress" :stroke-width="8" :status="detail.data.projectStatus === 'CLOSED' ? 'success' : detail.data.overdue ? 'exception' : undefined" />
                <div class="pane-bar__hint mt-1">整体进度 {{ detail.data.progress }}%（里程碑 {{ detail.data.milestoneDone }} / {{ detail.data.milestoneTotal }}）</div>
                <div class="mini-grid">
                  <div class="mini-grid__item"><b>{{ detail.data.milestoneDone }}</b><small>/ {{ detail.data.milestoneTotal }}</small><span>里程碑完成</span></div>
                  <div class="mini-grid__item"><b>{{ detail.data.weeklies?.length || 0 }}</b><span>周报</span></div>
                  <div class="mini-grid__item"><b>{{ detail.data.deliverables?.length || 0 }}</b><span>交付物</span></div>
                  <div class="mini-grid__item"><b>{{ detail.data.minutes?.length || 0 }}</b><span>沟通纪要</span></div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
      <template #footer>
        <el-button @click="detail.visible = false">关闭</el-button>
        <template v-if="detail.data?.canEdit">
          <!-- R8-C（UA-70）：编辑 / 标记风险 / 终止项目 收进「更多」，footer 只留 关闭 + 更多 + 1 个主操作 -->
          <el-dropdown v-hasPermi="['ts:project:edit']" trigger="click" class="ts-dialog__more" @command="onDetailMore">
            <el-button>更多<el-icon class="el-icon--right"><arrow-down /></el-icon></el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="edit">编辑项目</el-dropdown-item>
                <el-dropdown-item command="risk">{{ detail.data?.riskFlag === '1' ? '解除风险' : '标记风险' }}</el-dropdown-item>
                <el-dropdown-item v-if="canTerminate" command="terminate" divided><span class="text-danger">终止项目</span></el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <!-- 四态主操作：待交付 → 新建计划；交付中 → 发起验收；已交付 → 发起结项；已结项 / 已终止 → 只读 -->
          <el-button v-if="detail.data!.projectStatus === 'PENDING'" v-hasPermi="['ts:project:plan']" type="primary" @click="openMilestone()">+ 新建计划</el-button>
          <el-button v-else-if="['IN_PROGRESS', 'DELAYED'].includes(detail.data!.projectStatus) && detail.data!.acceptanceStatus !== 'PENDING'" v-hasPermi="['ts:project:acceptance']" type="primary" @click="openAccept(detail.data!, 'ACCEPT')">发起验收</el-button>
          <el-button v-else-if="detail.data!.projectStatus === 'DELIVERED' && detail.data!.acceptanceStatus !== 'CLOSING'" v-hasPermi="['ts:projectClose:close']" type="primary" @click="openAccept(detail.data!, 'CLOSE')">发起结项</el-button>
        </template>
        <el-button v-if="detail.data?.canConfirm" type="primary" @click="router.push({ path: '/sx2/eco-management/crm/acceptance', query: { projectId: String(detail.data!.projectId) } })">去确认</el-button>
      </template>
    </el-dialog>

    <!-- F-17 来源商机（只读） -->
    <el-dialog v-model="srcOpp.visible" class="ts-dialog ts-dialog--md project-src-opp-dialog" align-center destroy-on-close append-to-body>
      <template #header>
        <div class="ts-dialog__head">
          <b class="ts-dialog__head-title">来源商机<template v-if="srcOpp.data"> · {{ srcOpp.data.opportunityName }}<span class="ts-dialog__head-sub">{{ srcOpp.data.opportunityNo }}</span></template></b>
          <span class="ts-dialog__head-tags"><span class="ts-tag ts-tag--grey">只读</span></span>
        </div>
      </template>
      <div v-loading="srcOpp.loading">
        <template v-if="srcOpp.data">
          <div class="ts-desc">
            <div class="ts-desc__item"><div class="ts-desc__label">客户</div><div class="ts-desc__value">{{ srcOpp.data.customerName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">阶段</div><div class="ts-desc__value"><span :class="pillClass(srcOpp.data.stage)">{{ dictLabel(ts_opp_stage, srcOpp.data.stage) }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">签约金额</div><div class="ts-desc__value">{{ fmtAmount(srcOpp.data.signAmount || srcOpp.data.expectedAmount) }} 元</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">签约日期</div><div class="ts-desc__value">{{ fmtDate(srcOpp.data.signDate) }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">负责人</div><div class="ts-desc__value">{{ srcOpp.data.ownerName || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">来源线索</div><div class="ts-desc__value">{{ srcOpp.data.clueNo || '—' }}</div></div>
          </div>
          <div class="ts-section-title mt-3">阶段记录</div>
          <ul v-if="srcOpp.data.stageLogs?.length" class="ts-timeline">
            <li v-for="(l, i) in srcOpp.data.stageLogs" :key="l.logId" :class="{ 'is-active': i === 0 }">
              <span class="ts-timeline__dot" />
              <div class="ts-timeline__body">
                <div class="ts-timeline__title">{{ l.fromStage ? dictLabel(ts_opp_stage, l.fromStage) + ' → ' : '' }}{{ dictLabel(ts_opp_stage, l.toStage) }}</div>
                <div class="ts-timeline__meta">{{ fmtTime(l.operateTime) }} · {{ l.operatorName || '' }}</div>
                <div class="ts-timeline__text">{{ l.description }}</div>
              </div>
            </li>
          </ul>
          <div v-else class="ts-empty">暂无阶段记录</div>
        </template>
      </div>
      <template #footer>
        <el-button @click="srcOpp.visible = false">关闭</el-button>
      </template>
    </el-dialog>
    <!-- 里程碑（墨刀 104 新建计划任务） -->
    <el-dialog v-model="milestone.visible" :title="milestone.data.milestoneId ? '编辑里程碑' : '新建计划任务'" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <el-form ref="milestoneRef" :model="milestone.data" :rules="milestoneRules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="24"><el-form-item label="名称" prop="milestoneName"><el-input v-model="milestone.data.milestoneName" maxlength="60" placeholder="如：生产环境接入" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="计划日期" prop="planDate"><el-date-picker v-model="milestone.data.planDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="负责人" prop="ownerUserId">
            <el-select v-model="milestone.data.ownerUserId" filterable remote clearable :remote-method="searchUsers" :loading="userLoading" placeholder="选填" style="width: 100%">
              <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName || u.userName)" :value="u.userId" />
            </el-select>
          </el-form-item></el-col>
          <el-col v-if="milestone.data.milestoneId" :span="24"><el-form-item label="已完成"><el-switch v-model="milestone.data.doneFlag" active-value="1" inactive-value="0" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <div class="ts-tip-bar ts-tip-bar--warning">保存后写入项目计划并按顺序编号；首次制定计划后项目进入「进行中」，最多 10 个里程碑。</div>
      <template #footer>
        <el-button @click="milestone.visible = false">取消</el-button>
        <el-button type="primary" :loading="milestone.saving" @click="saveMilestoneForm">保存</el-button>
      </template>
    </el-dialog>

    <!-- 交付物（墨刀 106 提交交付物） -->
    <el-dialog v-model="deliverable.visible" title="提交交付物" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <el-form ref="deliverableRef" :model="deliverable.data" :rules="{ title: [{ required: true, message: '请输入标题', trigger: 'blur' }] }" label-position="top">
        <el-form-item label="类型"><el-radio-group v-model="deliverable.data.deliverableType"><el-radio v-for="d in ts_project_deliverable_type" :key="d.value" :value="d.value">{{ d.label }}</el-radio></el-radio-group></el-form-item>
        <el-form-item label="交付物名称" prop="title"><el-input v-model="deliverable.data.title" maxlength="100" placeholder="同标题再次上传即新版本" /></el-form-item>
        <el-form-item label="文件"><file-upload v-model="deliverable.oss" :limit="1" :file-size="50" :file-type="['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'png', 'jpg']" /></el-form-item>
        <el-form-item label="完成说明"><el-input v-model="deliverable.data.description" type="textarea" :rows="2" maxlength="500" placeholder="简述交付内容、验证方式与遗留问题" /></el-form-item>
      </el-form>
      <div class="ts-tip-bar">提交后写入交付物清单（含版本号），验收时逐项勾选确认。</div>
      <template #footer>
        <el-button @click="deliverable.visible = false">取消</el-button>
        <el-button type="primary" :loading="deliverable.saving" @click="saveDeliverableForm">保存</el-button>
      </template>
    </el-dialog>

    <!-- 纪要（墨刀 107 添加沟通纪要） -->
    <el-dialog v-model="minutes.visible" title="添加沟通纪要" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <el-form ref="minutesRef" :model="minutes.data" :rules="minutesRules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="沟通主题" prop="title"><el-input v-model="minutes.data.title" maxlength="100" placeholder="如：生产部署方案评审会" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="沟通时间" prop="meetingTime"><el-date-picker v-model="minutes.data.meetingTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="参与方"><el-input v-model="minutes.data.attendees" maxlength="300" placeholder="如：吴主任（买方）· 赵成（卖方）· 李强（平台）" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="纪要内容" prop="content"><el-input v-model="minutes.data.content" type="textarea" :rows="4" maxlength="2000" show-word-limit placeholder="请记录沟通要点、各方结论与遗留问题…" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <div class="ts-tip-bar ts-tip-bar--warning">保存后写入项目沟通纪要时间轴，对项目各方（平台 / 买方 / 卖方）跨部门可见。</div>
      <template #footer>
        <el-button @click="minutes.visible = false">取消</el-button>
        <el-button type="primary" :loading="minutes.saving" @click="saveMinutesForm">保存纪要</el-button>
      </template>
    </el-dialog>

    <!-- 风险 -->
    <el-dialog v-model="risk.visible" :title="risk.flag ? '标记风险' : '解除风险'" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <el-form v-if="risk.flag" label-position="top"><el-form-item label="风险说明" required><el-input v-model="risk.desc" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item></el-form>
      <div v-else>确认解除该项目的风险标记？</div>
      <template #footer>
        <el-button @click="risk.visible = false">取消</el-button>
        <el-button type="primary" :loading="risk.saving" :disabled="risk.flag && !risk.desc.trim()" @click="doRisk">{{ risk.flag ? '确认标记' : '确认解除' }}</el-button>
      </template>
    </el-dialog>

    <!-- 发起验收 / 结项（墨刀 108 / 110） -->
    <el-dialog v-model="accept.visible" :title="accept.type === 'ACCEPT' ? '发起验收' : '发起结项'" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <template v-if="accept.type === 'ACCEPT'">
        <div class="ts-section-title">验收交付物</div>
        <div v-if="detail.data?.deliverables?.length" class="file-list mb-3">
          <div v-for="d in detail.data.deliverables" :key="d.deliverableId" class="ts-file-card">
            <span class="ts-file-card__icon"><el-icon><Document /></el-icon></span>
            <div class="ts-file-card__body"><div class="ts-file-card__name">{{ d.title }} <span class="ts-tag ts-tag--grey">v{{ d.version }}</span></div><div class="ts-file-card__meta">{{ d.fileName || d.description || '—' }}</div></div>
          </div>
        </div>
        <div v-else class="ts-file-card is-empty mb-3">暂无交付物（可在详情「交付物管理」中提交）</div>
      </template>
      <template v-else>
        <div class="ts-section-title">结项摘要</div>
        <div v-if="detail.data" class="ts-desc mb-3">
          <div class="ts-desc__item"><div class="ts-desc__label">里程碑</div><div class="ts-desc__value">{{ detail.data.milestoneDone }} / {{ detail.data.milestoneTotal }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">交付物</div><div class="ts-desc__value">{{ detail.data.deliverables?.length || 0 }} 项</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">签约金额</div><div class="ts-desc__value">{{ fmtAmount(detail.data.signAmount) }} 元</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">项目周期</div><div class="ts-desc__value">{{ detail.data.planStartDate }} ~ {{ detail.data.planEndDate }}</div></div>
        </div>
      </template>
      <el-form label-position="top">
        <el-form-item :label="accept.type === 'ACCEPT' ? '验收说明' : '结项摘要说明'"><el-input v-model="accept.opinion" type="textarea" :rows="3" maxlength="500" show-word-limit :placeholder="accept.type === 'ACCEPT' ? '简述交付完成情况、客户确认方式' : '简述成果、经验与遗留事项'" /></el-form-item>
        <el-form-item :label="accept.type === 'ACCEPT' ? '验收单附件' : '结项报告 / 沉淀附件'"><file-upload v-model="accept.oss" :limit="3" :file-size="50" :file-type="['pdf', 'doc', 'docx', 'zip', 'png', 'jpg']" /></el-form-item>
      </el-form>
      <div class="ts-tip-bar ts-tip-bar--warning">{{ accept.type === 'ACCEPT' ? '提交后由部门负责人在「交付与结项」页确认；通过后项目进入「已交付」，可发起结项；驳回后可补充交付物重新发起。' : '提交后由部门负责人在「交付与结项」页确认；通过后项目「已结项」并转为只读归档，成果沉淀进入知识库。' }}</div>
      <template #footer>
        <el-button @click="accept.visible = false">取消</el-button>
        <el-button type="primary" :loading="accept.saving" @click="doAccept">提交</el-button>
      </template>
    </el-dialog>

    <!-- 终止 -->
    <el-dialog v-model="terminate.visible" title="终止项目" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <el-form label-position="top"><el-form-item label="终止原因" required><el-input v-model="terminate.reason" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item></el-form>
      <div class="ts-tip-bar ts-tip-bar--warning">终止后项目转为只读归档，不可恢复；关联订单可被其它项目重新关联。</div>
      <template #footer>
        <el-button @click="terminate.visible = false">取消</el-button>
        <el-button type="danger" :loading="terminate.saving" :disabled="!terminate.reason.trim()" @click="doTerminate" plain>确认终止</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="CrmProject">
import { checkPermi as sx2aCheckPermi } from '@sx2a/utils/permission';
const sx2aHasPermi = (p: string) => sx2aCheckPermi([p]);
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { download as sx2aDownload } from '@sx2a/utils/download';
import { addDeliverable, addMinutes, addProject, editProject, getProject, initiateAcceptance, initiateClose, listProject, markRisk, removeDeliverable, removeMilestone, saveMilestone, overdueScan, saveWeekly, sortMilestones, terminateProject } from '@sx2a/api/trustspace/project';
import { isProjectReadonly } from '@sx2a/api/trustspace/project/types';
import type { ProjectQuick, TsProjectBo, TsProjectDeliverableBo, TsProjectDeliverableVo, TsProjectMilestoneBo, TsProjectMilestoneVo, TsProjectMinutesBo, TsProjectQuery, TsProjectVo, TsProjectWeeklyBo } from '@sx2a/api/trustspace/project/types';
import { getOpportunity } from '@sx2a/api/trustspace/opportunity';
import type { TsOpportunityVo } from '@sx2a/api/trustspace/opportunity/types';
import { searchUserOptions } from '@sx2a/api/trustspace/common';
import type { TsUserOptionVo } from '@sx2a/api/trustspace/types';
import { pillClass } from '@sx2a/enums/trustspace';
import { useConfirmAction, usePageList } from '@sx2a/hooks/trustspace';
import { fmtAmount, fmtTime, fmtUser } from '@sx2a/utils/trustspace/format';
import { useUserStore } from '@/store/modules/user';
import type { FormInstance, FormRules } from 'element-plus';
import OrderPicker from '../opportunity/orderPicker.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const { ts_project_status, ts_project_deliverable_type, ts_opp_stage } = toRefs<any>(sx2aUseDict('ts_project_status', 'ts_project_deliverable_type', 'ts_opp_stage'));
const dictLabel = (dict: any[] | undefined, v?: string | null) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const hasPermi = (p: string) => !!sx2aHasPermi(p);
const canReassign = computed(() => hasPermi('ts:project:terminate'));
const canTerminate = computed(() => hasPermi('ts:project:terminate'));
const fmtDate = (t?: string | null) => (t ? String(t).slice(0, 10) : '—');
/** 范围快捷筛选（原 check-tag → 筛选区下拉） */
const QUICKS: { label: string; value: ProjectQuick }[] = [
  { label: '我负责的', value: 'MINE' },
  { label: '本部门', value: 'DEPT' },
  { label: '已超期', value: 'OVERDUE' },
  { label: '待确认', value: 'ACCEPTING' }
];
/** 状态页签（墨刀 102：全部 / 待交付 / 交付中 / 已交付 / 已结项 / 有风险）→ statusList / riskOnly */
const STATUS_TABS: { label: string; value: string; statuses?: string[]; riskOnly?: boolean }[] = [
  { label: '全部项目', value: 'ALL' },
  { label: '待交付', value: 'PENDING', statuses: ['PENDING'] },
  { label: '交付中', value: 'ACTIVE', statuses: ['IN_PROGRESS', 'DELAYED'] },
  { label: '已交付', value: 'DELIVERED', statuses: ['DELIVERED'] },
  { label: '已结项', value: 'CLOSED', statuses: ['CLOSED', 'TERMINATED'] },
  { label: '有风险', value: 'RISK', riskOnly: true }
];
const ACC_LABEL: Record<string, string> = { PENDING: '待验收确认', PASS: '已验收', REJECT: '验收未过', CLOSING: '待结项确认', CLOSED: '已结项' };
const remainText = (p: TsProjectVo) => (isProjectReadonly(p.projectStatus) ? (p.actualEndDate ? `实际完成 ${p.actualEndDate}` : '已归档') : p.remainDays! < 0 ? `已超期 ${-p.remainDays!} 天` : `剩余 ${p.remainDays} 天`);
const rowClass = ({ row }: { row: TsProjectVo }) => (row.overdue ? 'row-overdue' : '');

// ---------------------------------------------------------------- 列表
const dateRange = ref<[string, string] | null>(null);
const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset, onSortChange } = usePageList<TsProjectQuery, TsProjectVo>({
  fetcher: listProject,
  initialQuery: () => ({ keyword: '', statusList: [], riskOnly: false, quick: '' }),
  sortable: ['planEndDate', 'progress', 'projectStatus', 'signAmount', 'createTime'],
  pageSize: 20,
  immediate: false
});
const syncQuery = () => { query.planEndFrom = dateRange.value?.[0]; query.planEndTo = dateRange.value?.[1]; };
const load = () => { syncQuery(); return rawLoad(); };
const search = () => { syncQuery(); return rawSearch(); };
const handleReset = () => { dateRange.value = null; statusTabValue.value = 'ALL'; return reset(); };
const statusTabValue = ref('ALL');
const statusTab = computed<string>({
  get: () => statusTabValue.value,
  set: (v) => {
    statusTabValue.value = v;
    const t = STATUS_TABS.find((x) => x.value === v);
    query.statusList = t?.statuses ? [...t.statuses] : [];
    query.riskOnly = !!t?.riskOnly;
    search();
  }
});
/** 顶部指标（本页结果口径，纯展示） */
const stats = computed(() => ({
  active: rows.value.filter((p) => ['IN_PROGRESS', 'DELAYED'].includes(p.projectStatus)).length,
  confirming: rows.value.filter((p) => p.acceptanceStatus === 'PENDING' || p.acceptanceStatus === 'CLOSING').length,
  risk: rows.value.filter((p) => p.overdue || p.riskFlag === '1').length
}));
/** 超期扫描（台账 W5-R4-4）：与定时任务同逻辑，同日幂等 */
const scanning = ref(false);
const handleOverdueScan = async () => {
  scanning.value = true;
  try {
    const { data } = await overdueScan();
    ElMessage.success(`扫描 ${data.scanned} 个超期项目，新置延期 ${data.marked} 个，已通知负责人 ${data.notified} 人${data.marked ? '：' + data.markedProjectNos.join('、') : ''}`);
    if (data.marked) load();
  } finally { scanning.value = false; }
};
const handleExport = () => sx2aDownload('/trustspace/project/export', { ...query, pageNum: undefined, pageSize: undefined }, `项目_${new Date().getTime()}.xlsx`);

// ---------------------------------------------------------------- 选人
const userOptions = ref<TsUserOptionVo[]>([]);
const userLoading = ref(false);
const searchUsers = async (kw: string) => {
  userLoading.value = true;
  try { userOptions.value = (await searchUserOptions({ keyword: kw, limit: 20 })).data || []; } finally { userLoading.value = false; }
};

// ---------------------------------------------------------------- 新建 / 编辑
const formRef = ref<FormInstance>();
const emptyForm = (): TsProjectBo => ({ projectName: '', customerName: '', orderNo: '', deliveryContent: '', memberUserIds: [] });
const form = reactive<{ visible: boolean; saving: boolean; data: TsProjectBo }>({ visible: false, saving: false, data: emptyForm() });
const rules: FormRules = {
  projectName: [{ required: true, message: '请输入项目名称', trigger: 'blur' }, { min: 2, max: 60, message: '2–60 字', trigger: 'blur' }],
  customerName: [{ required: true, message: '请输入客户名称', trigger: 'blur' }],
  orderNo: [{ required: true, message: '请关联一期订单', trigger: 'change' }],
  planStartDate: [{ required: true, message: '请选择计划开始', trigger: 'change' }],
  planEndDate: [{ required: true, message: '请选择计划结束', trigger: 'change' }],
  deliveryContent: [{ required: true, message: '请填写交付内容', trigger: 'blur' }]
};
const openForm = async (row?: TsProjectVo) => {
  form.data = emptyForm();
  if (row) {
    const d = (await getProject(row.projectId)).data;
    form.data = {
      projectId: d.projectId, projectName: d.projectName, customerName: d.customerName, orderNo: d.orderNo, signAmount: d.signAmount, ownerUserId: d.ownerUserId,
      planStartDate: d.planStartDate, planEndDate: d.planEndDate, deliveryContent: d.deliveryContent,
      memberUserIds: (d.members || []).filter((m) => m.roleName !== '项目经理').map((m) => m.userId)
    };
    userOptions.value = [{ userId: d.ownerUserId, nickName: d.ownerName || '', userName: '', deptName: d.ownerDeptName }, ...(d.members || []).filter((m) => m.roleName !== '项目经理').map((m) => ({ userId: m.userId, nickName: m.userName || '', userName: '' }))];
  } else {
    userOptions.value = [{ userId: userStore.userId, nickName: userStore.nickname, userName: '' }];
    form.data.ownerUserId = userStore.userId;
  }
  form.visible = true;
};
const saveForm = async () => {
  await formRef.value?.validate();
  form.saving = true;
  try {
    await (form.data.projectId ? editProject(form.data) : addProject(form.data));
    ElMessage.success(form.data.projectId ? '已保存' : '项目已创建');
    form.visible = false;
    if (detail.visible && detail.data) await loadDetail(detail.data.projectId);
    load();
  } finally { form.saving = false; }
};

// ---------------------------------------------------------------- 详情
const detail = reactive<{ visible: boolean; loading: boolean; data?: TsProjectVo }>({ visible: false, loading: false });
const tab = ref('milestone');
const latestOpinion = computed(() => detail.data?.acceptances?.find((a) => a.acceptanceType === 'ACCEPT' && a.result === 'REJECT')?.opinion || '');
/** 五步骤条：项目立项 → 计划排期 → 交付实施 → 验收确认 → 结项复盘 */
const stepActive = computed(() => {
  const d = detail.data;
  if (!d) return 0;
  if (d.projectStatus === 'CLOSED') return 5;
  if (d.projectStatus === 'TERMINATED') return d.milestoneTotal ? 2 : 1;
  if (d.projectStatus === 'DELIVERED') return 4;
  if (d.acceptanceStatus === 'PENDING') return 3;
  if (['IN_PROGRESS', 'DELAYED'].includes(d.projectStatus)) return 2;
  return d.milestoneTotal ? 1 : 0;
});
const loadDetail = async (id: number | string) => {
  detail.loading = true;
  try {
    detail.data = (await getProject(id)).data;
    weekly.data = { projectId: id, yearWeek: detail.data.currentYearWeek, progress: detail.data.progress, doneContent: '' };
  } finally { detail.loading = false; }
};
const openDetail = async (id: number | string, focus?: string) => {
  tab.value = focus === 'overview' || !focus ? 'milestone' : focus;
  detail.visible = true;
  await loadDetail(id);
};
const refreshDetail = async () => { if (detail.data) await loadDetail(detail.data.projectId); load(); };
const ganttStyle = (m: TsProjectMilestoneVo) => {
  const d = detail.data!;
  const s = new Date(d.planStartDate).getTime();
  const e = new Date(d.planEndDate).getTime();
  const t = new Date(m.planDate).getTime();
  const pct = e > s ? Math.min(100, Math.max(0, ((t - s) / (e - s)) * 100)) : 0;
  return { width: `${Math.max(pct, 2)}%` };
};

// ---------------------------------------------------------------- F-17 来源商机（只读弹窗）
const srcOpp = reactive<{ visible: boolean; loading: boolean; data?: TsOpportunityVo }>({ visible: false, loading: false });
const openSrcOpp = async (id: number | string) => {
  srcOpp.visible = true;
  srcOpp.loading = true;
  try { srcOpp.data = (await getOpportunity(id)).data; } finally { srcOpp.loading = false; }
};

// ---------------------------------------------------------------- 里程碑
const milestoneRef = ref<FormInstance>();
const milestone = reactive<{ visible: boolean; saving: boolean; data: TsProjectMilestoneBo }>({ visible: false, saving: false, data: { projectId: '', milestoneName: '' } });
const milestoneRules: FormRules = { milestoneName: [{ required: true, message: '请输入名称', trigger: 'blur' }], planDate: [{ required: true, message: '请选择计划日期', trigger: 'change' }] };
const openMilestone = (m?: TsProjectMilestoneVo) => {
  milestone.data = m
    ? { milestoneId: m.milestoneId, projectId: m.projectId, milestoneName: m.milestoneName, planDate: m.planDate, ownerUserId: m.ownerUserId, doneFlag: m.doneFlag }
    : { projectId: detail.data!.projectId, milestoneName: '', planDate: undefined, doneFlag: '' };
  if (m?.ownerUserId) userOptions.value = [{ userId: m.ownerUserId, nickName: m.ownerName || '', userName: '' }];
  milestone.visible = true;
};
const saveMilestoneForm = async () => {
  await milestoneRef.value?.validate();
  milestone.saving = true;
  try {
    await saveMilestone({ ...milestone.data, doneFlag: milestone.data.doneFlag || undefined });
    ElMessage.success('已保存');
    milestone.visible = false;
    tab.value = 'milestone';
    await refreshDetail();
  } finally { milestone.saving = false; }
};
const toggleMilestone = async (m: TsProjectMilestoneVo, done: boolean) => {
  await saveMilestone({ milestoneId: m.milestoneId, projectId: m.projectId, milestoneName: m.milestoneName, planDate: m.planDate, doneFlag: done ? '1' : '0' });
  ElMessage.success(done ? '已标记完成' : '已取消完成');
  await refreshDetail();
};
const { run } = useConfirmAction();
/** 里程碑排序：vuedraggable 不在依赖中，采用上下箭头按钮调整顺序，整表 PUT 批量更新 sort_no */
const sorting = ref(false);
const moveMilestone = async (idx: number, delta: number) => {
  const list = detail.data?.milestones;
  if (!list || !detail.data) return;
  const target = idx + delta;
  if (target < 0 || target >= list.length) return;
  const ids = list.map((x) => x.milestoneId);
  [ids[idx], ids[target]] = [ids[target], ids[idx]];
  sorting.value = true;
  try {
    await sortMilestones(detail.data.projectId, ids);
    await refreshDetail();
  } finally { sorting.value = false; }
};
const doRemoveMilestone = (m: TsProjectMilestoneVo) => run({ message: `确定删除里程碑「${m.milestoneName}」？`, successText: '已删除' }, () => removeMilestone(m.projectId, m.milestoneId), refreshDetail);

// ---------------------------------------------------------------- 周报
const weeklyRef = ref<FormInstance>();
const weekly = reactive<{ saving: boolean; data: TsProjectWeeklyBo }>({ saving: false, data: { projectId: '', doneContent: '' } });
const weeklyRules: FormRules = {
  yearWeek: [{ pattern: /^\d{4}W\d{2}$/, message: '格式 yyyyWww', trigger: 'blur' }],
  progress: [{ required: true, message: '请填写进度', trigger: 'change' }],
  doneContent: [{ required: true, message: '请填写本周完成', trigger: 'blur' }]
};
const saveWeeklyForm = async () => {
  await weeklyRef.value?.validate();
  weekly.saving = true;
  try {
    await saveWeekly(weekly.data);
    ElMessage.success('周报已提交');
    await refreshDetail();
  } finally { weekly.saving = false; }
};

// ---------------------------------------------------------------- 交付物 / 纪要
const deliverableRef = ref<FormInstance>();
const deliverable = reactive<{ visible: boolean; saving: boolean; oss: string; data: TsProjectDeliverableBo }>({ visible: false, saving: false, oss: '', data: { projectId: '', title: '', deliverableType: 'DELIVERABLE' } });
const openDeliverable = () => { deliverable.data = { projectId: detail.data!.projectId, title: '', deliverableType: 'DELIVERABLE', description: '' }; deliverable.oss = ''; deliverable.visible = true; };
const saveDeliverableForm = async () => {
  await deliverableRef.value?.validate();
  deliverable.saving = true;
  try {
    await addDeliverable({ ...deliverable.data, ossId: deliverable.oss ? deliverable.oss.split(',')[0] : undefined });
    ElMessage.success('交付物已添加');
    deliverable.visible = false;
    await refreshDetail();
  } finally { deliverable.saving = false; }
};
const doRemoveDeliverable = (d: TsProjectDeliverableVo) => run({ message: `确定删除「${d.title} v${d.version}」？`, successText: '已删除' }, () => removeDeliverable(d.projectId, d.deliverableId), refreshDetail);
const minutesRef = ref<FormInstance>();
const minutes = reactive<{ visible: boolean; saving: boolean; data: TsProjectMinutesBo }>({ visible: false, saving: false, data: { projectId: '', title: '', content: '' } });
const minutesRules: FormRules = { title: [{ required: true, message: '请输入标题', trigger: 'blur' }], content: [{ required: true, message: '请输入内容', trigger: 'blur' }], meetingTime: [{ required: true, message: '请选择会议时间', trigger: 'change' }] };
watch(() => minutes.visible, (v) => { if (v) minutes.data = { projectId: detail.data!.projectId, title: '', content: '', attendees: '', meetingTime: undefined }; });
const saveMinutesForm = async () => {
  await minutesRef.value?.validate();
  minutes.saving = true;
  try {
    await addMinutes(minutes.data);
    ElMessage.success('纪要已添加');
    minutes.visible = false;
    await refreshDetail();
  } finally { minutes.saving = false; }
};

// ---------------------------------------------------------------- 风险 / 验收 / 结项 / 终止
const risk = reactive({ visible: false, saving: false, flag: true, desc: '' });
const onDetailMore = (cmd: string) => {
  if (cmd === 'edit') openForm(detail.data!);
  else if (cmd === 'risk') openRisk();
  else if (cmd === 'terminate') terminate.visible = true;
};
const openRisk = () => { risk.flag = detail.data!.riskFlag !== '1'; risk.desc = ''; risk.visible = true; };
const doRisk = async () => {
  risk.saving = true;
  try {
    await markRisk({ projectId: detail.data!.projectId, flag: risk.flag, riskDesc: risk.flag ? risk.desc : undefined });
    ElMessage.success(risk.flag ? '已标记风险' : '已解除风险');
    risk.visible = false;
    await refreshDetail();
  } finally { risk.saving = false; }
};
const accept = reactive<{ visible: boolean; saving: boolean; type: 'ACCEPT' | 'CLOSE'; projectId: number | string; opinion: string; oss: string }>({ visible: false, saving: false, type: 'ACCEPT', projectId: '', opinion: '', oss: '' });
const openAccept = async (p: TsProjectVo, type: 'ACCEPT' | 'CLOSE') => {
  accept.type = type; accept.projectId = p.projectId; accept.opinion = ''; accept.oss = ''; accept.visible = true;
  // 从列表行发起时补拉详情，供弹窗内交付物清单 / 结项摘要展示
  if (!detail.data || detail.data.projectId !== p.projectId) await loadDetail(p.projectId);
};
const doAccept = async () => {
  accept.saving = true;
  try {
    const bo = { projectId: accept.projectId, opinion: accept.opinion || undefined, ossIds: accept.oss ? accept.oss.split(',').filter(Boolean) : undefined };
    await (accept.type === 'ACCEPT' ? initiateAcceptance(bo) : initiateClose(bo));
    ElMessage.success(accept.type === 'ACCEPT' ? '验收申请已提交，等待部门负责人确认' : '结项申请已提交，等待部门负责人确认');
    accept.visible = false;
    if (detail.visible && detail.data) await loadDetail(detail.data.projectId);
    load();
  } finally { accept.saving = false; }
};
const terminate = reactive({ visible: false, saving: false, reason: '' });
const doTerminate = async () => {
  terminate.saving = true;
  try {
    await terminateProject({ projectId: detail.data!.projectId, reason: terminate.reason });
    ElMessage.success('项目已终止');
    terminate.visible = false;
    terminate.reason = '';
    await refreshDetail();
  } finally { terminate.saving = false; }
};

onMounted(async () => {
  await load();
  if (route.query.projectId) openDetail(String(route.query.projectId), route.query.tab as string | undefined);
});
</script>

<style lang="scss" scoped>
/* 全部走 Element / ts Token，无写死颜色 */
.pre-wrap { white-space: pre-wrap; word-break: break-all; }
.od-text { color: var(--el-color-danger); font-weight: 600; }
.od-legend { display: inline-flex; align-items: center; gap: 4px; margin-right: 12px; color: var(--el-text-color-secondary); }
.od-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--el-color-danger-light-7); }
:deep(.el-table .row-overdue) td { background: var(--el-color-danger-light-9) !important; }
.owner-cell { display: inline-flex; align-items: center; gap: 6px; &__name { display: flex; flex-direction: column; line-height: 1.3; small { color: var(--el-text-color-secondary); font-size: 11px; } } }

/* 详情弹窗 */
.crm-project-dialog {
  .head-progress { width: 180px; }
  .dlg-sub { font-size: 12px; color: var(--el-text-color-secondary); margin: -4px 0 12px; }
  .detail-cols { margin-top: 4px; }
  .detail-main { min-width: 0; }
  .pane-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; &__hint { font-size: 12px; color: var(--el-text-color-secondary); } }
  .file-list { display: grid; gap: 8px; }
  .member-list { display: flex; flex-wrap: wrap; gap: 10px 18px; }
  .member-item { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; }
  .mini-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px;
    &__item { padding: 8px 10px; background: var(--el-fill-color-lighter); border-radius: var(--app-radius-base, 4px); display: flex; flex-direction: column; b { font-size: 18px; font-weight: 600; color: var(--el-color-primary); line-height: 1.2; } small { color: var(--el-text-color-secondary); font-size: 11px; } span { font-size: 12px; color: var(--el-text-color-secondary); margin-top: 2px; } }
  }
}
/* 里程碑甘特（保留 .gantt-row / __name 供 e2e） */
.gantt { border: 1px solid var(--el-border-color-lighter); border-radius: var(--app-radius-base, 4px); padding: 8px 12px; }
.gantt-row {
  display: grid; grid-template-columns: 240px 1fr 76px 150px; align-items: center; gap: 12px; padding: 6px 0; border-bottom: 1px dashed var(--el-border-color-lighter); font-size: 13px;
  &:last-of-type { border-bottom: 0; }
  &__name { display: flex; align-items: center; min-width: 0; }
  &__bar { background: var(--el-fill-color-light); border-radius: var(--app-radius-base, 4px); height: 20px; position: relative; }
  &__state { text-align: center; }
  &__ops { justify-content: flex-end; }
  &--done .gantt-bar { background: var(--el-color-success); }
  &--overdue .gantt-bar { background: var(--el-color-danger); }
}
.gantt-bar { height: 100%; background: var(--el-color-primary); border-radius: var(--app-radius-base, 4px); display: flex; align-items: center; justify-content: flex-end; padding-right: 6px; color: var(--el-color-white); font-size: 11px; white-space: nowrap; min-width: 86px; }
.gantt-axis { display: flex; justify-content: space-between; font-size: 11px; color: var(--el-text-color-placeholder); padding-top: 6px; }
</style>
