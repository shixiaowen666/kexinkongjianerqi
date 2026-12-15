<!--
  标题：      ecoAdmin/crm/project/index.vue
  功能：      P14 项目管理（生态管理端 · 商机管理）：快捷筛选 + 列表（状态 pill / 超期标红 / 进度条 / 里程碑完成度）
              + 新建/编辑弹窗 + 详情抽屉（页签：概览 / 里程碑简表 / 周报 / 交付物 / 纪要 / 验收记录 / 成员）
              + 新建计划、周报填报、交付物上传、纪要、风险、发起验收 / 结项、终止 弹窗；结项 / 终止后只读。
  说明：      数据来源 /trustspace/project/**；状态常量 api/trustspace/project/types（PROJECT_STATUS），展示走字典 ts_project_status / ts_project_deliverable_type。
              ?projectId= 直接打开详情（商机赢单跳转 / 待办跳转）。确认验收 / 结项在 P15「交付与结项」页（/eco-admin/crm/acceptance）。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-12
-->
<template>
  <div class="list-page p-4">
    <div class="page-head">
      <div>
        <div class="page-head__title">项目管理</div>
        <div class="page-head__desc">商机赢单后自动生成待交付项目；制定里程碑计划、按周填报进度、上传交付物，验收通过后发起结项；超期自动标记延期。</div>
      </div>
      <div class="flex gap-2">
        <el-button v-hasPermi="['ts:project:scan']" icon="AlarmClock" :loading="scanning" @click="handleOverdueScan">超期扫描</el-button>
        <el-button v-hasPermi="['ts:project:query']" icon="Download" @click="handleExport">导出</el-button>
        <el-button v-hasPermi="['ts:project:add']" type="primary" icon="Plus" @click="openForm()">新建项目</el-button>
      </div>
    </div>

    <el-card shadow="never" class="query-card mb-4">
      <div class="quick-bar mb-3">
        <el-check-tag v-for="q in QUICKS" :key="q.value" :checked="query.quick === q.value" class="mr-2" @change="toggleQuick(q.value)">{{ q.label }}</el-check-tag>
        <el-checkbox v-model="query.riskOnly" class="ml-2" @change="search">仅风险项目</el-checkbox>
      </div>
      <el-form :model="query" inline label-width="70px" @submit.prevent="search">
        <el-form-item label="关键字"><el-input v-model="query.keyword" placeholder="项目 / 客户 / 编号 / 订单号" clearable maxlength="50" style="width: 220px" @keyup.enter="search" /></el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.statusList" multiple collapse-tags clearable placeholder="全部" style="width: 200px">
            <el-option v-for="d in ts_project_status" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="计划结束"><el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" style="width: 240px" /></el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" :loading="loading" @click="search">查询</el-button>
          <el-button icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <div class="table-toolbar"><b>项目列表</b><span class="text-xs text-gray-400 ml-2">共 {{ total }} 条</span></div>
      <el-table v-loading="loading" :data="rows" border :row-class-name="rowClass" @sort-change="onSortChange">
        <el-table-column label="项目" min-width="240" fixed="left">
          <template #default="{ row }">
            <b class="link" @click="openDetail(row.projectId)">{{ row.projectName }}</b>
            <el-tag v-if="row.riskFlag === '1'" size="small" type="danger" effect="plain" class="ml-1">风险</el-tag>
            <div class="text-xs text-gray-400">{{ row.projectNo }} · 订单 {{ row.orderNo }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="customerName" label="客户" min-width="150" show-overflow-tooltip />
        <el-table-column prop="projectStatus" label="状态" width="100" sortable="custom">
          <template #default="{ row }"><span :class="pillClass(row.projectStatus)">{{ dictLabel(ts_project_status, row.projectStatus) }}</span></template>
        </el-table-column>
        <el-table-column prop="progress" label="进度" width="140" sortable="custom">
          <template #default="{ row }"><el-progress :percentage="row.progress" :stroke-width="8" :status="row.projectStatus === 'CLOSED' ? 'success' : row.overdue ? 'exception' : undefined" /></template>
        </el-table-column>
        <el-table-column label="里程碑" width="90" align="center"><template #default="{ row }">{{ row.milestoneDone }} / {{ row.milestoneTotal }}</template></el-table-column>
        <el-table-column prop="signAmount" label="签约金额(元)" width="130" align="right" sortable="custom"><template #default="{ row }">{{ fmtAmount(row.signAmount) }}</template></el-table-column>
        <el-table-column prop="planEndDate" label="计划周期" width="200" sortable="custom">
          <template #default="{ row }">
            {{ row.planStartDate }} ~ {{ row.planEndDate }}
            <div class="text-xs" :class="row.overdue ? 'text-red-500 font-600' : 'text-gray-400'">{{ remainText(row) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="验收" width="100">
          <template #default="{ row }"><span v-if="row.acceptanceStatus" :class="pillClass(accPill(row.acceptanceStatus))">{{ ACC_LABEL[row.acceptanceStatus] || row.acceptanceStatus }}</span><span v-else class="text-gray-300">—</span></template>
        </el-table-column>
        <el-table-column label="负责人" width="110"><template #default="{ row }">{{ row.ownerName }}<div class="text-xs text-gray-400">{{ row.ownerDeptName || '' }}</div></template></el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row.projectId)">详情</el-button>
            <el-button v-if="row.canEdit" v-hasPermi="['ts:project:weekly']" link type="primary" @click="openDetail(row.projectId, 'weekly')">周报</el-button>
            <el-button v-if="row.canEdit" v-hasPermi="['ts:project:plan']" link type="primary" @click="openDetail(row.projectId, 'milestone')">计划</el-button>
            <el-button v-if="row.canEdit && ['IN_PROGRESS', 'DELAYED'].includes(row.projectStatus)" v-hasPermi="['ts:project:acceptance']" link type="success" @click="openAccept(row, 'ACCEPT')">发起验收</el-button>
            <el-button v-if="row.canEdit && row.projectStatus === 'DELIVERED'" v-hasPermi="['ts:projectClose:close']" link type="success" @click="openAccept(row, 'CLOSE')">发起结项</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </el-card>

    <!-- 新建 / 编辑 -->
    <el-dialog v-model="form.visible" :title="form.data.projectId ? '编辑项目' : '新建项目'" width="760px" destroy-on-close append-to-body>
      <el-form ref="formRef" :model="form.data" :rules="rules" label-width="110px">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="项目名称" prop="projectName"><el-input v-model="form.data.projectName" maxlength="60" show-word-limit /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="客户名称" prop="customerName"><el-input v-model="form.data.customerName" maxlength="100" /></el-form-item></el-col>
          <el-col v-if="!form.data.projectId" :span="24"><el-form-item label="一期订单" prop="orderNo"><order-picker v-model="form.data.orderNo!" @picked="(o) => { if (!form.data.signAmount) form.data.signAmount = o.amount; if (!form.data.customerName) form.data.customerName = o.buyerName || ''; }" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="签约金额(元)" prop="signAmount"><el-input-number v-model="form.data.signAmount" :min="0.01" :precision="2" :controls="false" style="width: 100%" placeholder="默认订单金额" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="负责人" prop="ownerUserId">
            <el-select v-model="form.data.ownerUserId" filterable remote :remote-method="searchUsers" :loading="userLoading" :disabled="!!form.data.projectId && !canReassign" placeholder="默认本人">
              <el-option v-for="u in userOptions" :key="u.userId" :label="`${u.nickName}（${u.deptName || u.userName}）`" :value="u.userId" />
            </el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="计划开始" prop="planStartDate"><el-date-picker v-model="form.data.planStartDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="计划结束" prop="planEndDate"><el-date-picker v-model="form.data.planEndDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="交付内容" prop="deliveryContent"><el-input v-model="form.data.deliveryContent" type="textarea" :rows="3" maxlength="2000" show-word-limit /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="项目成员" prop="memberUserIds">
            <el-select v-model="form.data.memberUserIds" multiple filterable remote :remote-method="searchUsers" :loading="userLoading" :multiple-limit="20" placeholder="最多 20 人（不含负责人）" style="width: 100%">
              <el-option v-for="u in userOptions" :key="u.userId" :label="`${u.nickName}（${u.deptName || u.userName}）`" :value="u.userId" />
            </el-select>
          </el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="form.visible = false">取消</el-button>
        <el-button type="primary" :loading="form.saving" @click="saveForm">保存</el-button>
      </template>
    </el-dialog>

    <!-- 详情抽屉 -->
    <el-drawer v-model="detail.visible" size="900px" destroy-on-close>
      <template #header>
        <div class="flex items-center gap-2">
          <b class="text-base">{{ detail.data?.projectName || '项目详情' }}</b>
          <span v-if="detail.data" :class="pillClass(detail.data.projectStatus)">{{ dictLabel(ts_project_status, detail.data.projectStatus) }}</span>
          <el-tag v-if="detail.data?.riskFlag === '1'" size="small" type="danger" effect="plain">风险</el-tag>
          <span v-if="detail.data && isProjectReadonly(detail.data.projectStatus)" class="text-xs text-gray-400">（只读）</span>
        </div>
      </template>
      <div v-loading="detail.loading">
        <template v-if="detail.data">
          <el-alert v-if="detail.data.acceptanceStatus === 'PENDING'" type="warning" show-icon :closable="false" class="mb-3" title="验收申请待部门负责人确认" />
          <el-alert v-else-if="detail.data.acceptanceStatus === 'CLOSING'" type="warning" show-icon :closable="false" class="mb-3" title="结项申请待部门负责人确认" />
          <el-alert v-else-if="detail.data.acceptanceStatus === 'REJECT'" type="error" show-icon :closable="false" class="mb-3" :title="`验收未通过：${latestOpinion}`" />
          <el-alert v-else-if="detail.data.projectStatus === 'CLOSED'" type="success" show-icon :closable="false" class="mb-3" :title="`已结项（${fmtTime(detail.data.closeTime)}）：${detail.data.closeDesc || ''}`" />
          <el-alert v-else-if="detail.data.projectStatus === 'TERMINATED'" type="info" show-icon :closable="false" class="mb-3" :title="`已终止：${detail.data.closeDesc || ''}`" />
          <el-alert v-if="detail.data.riskFlag === '1'" type="error" show-icon :closable="false" class="mb-3" :title="`风险：${detail.data.riskDesc}`" />

          <el-tabs v-model="tab">
            <el-tab-pane label="概览" name="overview">
              <el-descriptions :column="3" border size="small">
                <el-descriptions-item label="项目编号">{{ detail.data.projectNo }}</el-descriptions-item>
                <el-descriptions-item label="客户" :span="2">{{ detail.data.customerName }}</el-descriptions-item>
                <el-descriptions-item label="一期订单">{{ detail.data.orderNo }}</el-descriptions-item>
                <el-descriptions-item label="签约金额">{{ fmtAmount(detail.data.signAmount) }} 元</el-descriptions-item>
                <el-descriptions-item label="来源商机"><el-link v-if="detail.data.opportunityId" type="primary" @click="router.push({ path: '/eco-admin/crm/opportunity', query: { opportunityId: String(detail.data!.opportunityId) } })">{{ detail.data.opportunityNo }}</el-link><span v-else>—</span></el-descriptions-item>
                <el-descriptions-item label="负责人">{{ detail.data.ownerName }}（{{ detail.data.ownerDeptName || '—' }}）</el-descriptions-item>
                <el-descriptions-item label="计划周期" :span="2">{{ detail.data.planStartDate }} ~ {{ detail.data.planEndDate }} <span :class="detail.data.overdue ? 'text-red-500 font-600' : 'text-gray-400'">（{{ remainText(detail.data) }}）</span></el-descriptions-item>
                <el-descriptions-item label="进度"><el-progress :percentage="detail.data.progress" :stroke-width="8" /></el-descriptions-item>
                <el-descriptions-item label="里程碑">{{ detail.data.milestoneDone }} / {{ detail.data.milestoneTotal }}</el-descriptions-item>
                <el-descriptions-item label="实际完成">{{ detail.data.actualEndDate || '—' }}</el-descriptions-item>
                <el-descriptions-item label="交付内容" :span="3"><div class="pre-wrap">{{ detail.data.deliveryContent }}</div></el-descriptions-item>
              </el-descriptions>
            </el-tab-pane>

            <el-tab-pane :label="`里程碑 (${detail.data.milestones?.length || 0})`" name="milestone">
              <div class="flex items-center mb-2">
                <span class="text-xs text-gray-400">最多 10 个；首次制定计划后项目进入「进行中」</span>
                <el-button v-if="detail.data.canEdit" v-hasPermi="['ts:project:plan']" type="primary" size="small" icon="Plus" class="ml-auto" @click="openMilestone()">新建里程碑</el-button>
              </div>
              <div v-if="detail.data.milestones?.length" class="gantt">
                <div v-for="(m, idx) in detail.data.milestones" :key="m.milestoneId" class="gantt-row" :class="{ 'gantt-row--done': m.doneFlag === '1', 'gantt-row--overdue': m.overdue }" :data-milestone-id="m.milestoneId">
                  <div class="gantt-row__name">
                    <el-checkbox :model-value="m.doneFlag === '1'" :disabled="!detail.data.canEdit || !hasPermi('ts:project:plan')" @change="(v: any) => toggleMilestone(m, !!v)" />
                    <span class="ml-2">{{ m.milestoneName }}</span>
                    <span v-if="m.ownerName" class="text-xs text-gray-400 ml-2">{{ m.ownerName }}</span>
                  </div>
                  <div class="gantt-row__bar"><div class="gantt-bar" :style="ganttStyle(m)"><span>{{ m.planDate }}</span></div></div>
                  <div class="gantt-row__ops">
                    <template v-if="detail.data.canEdit && hasPermi('ts:project:plan')">
                      <el-button link size="small" icon="Top" title="上移" :disabled="idx === 0 || sorting" @click="moveMilestone(idx, -1)" />
                      <el-button link size="small" icon="Bottom" title="下移" :disabled="idx === detail.data.milestones!.length - 1 || sorting" @click="moveMilestone(idx, 1)" />
                      <el-button link type="primary" size="small" @click="openMilestone(m)">编辑</el-button>
                      <el-button link type="danger" size="small" @click="doRemoveMilestone(m)">删除</el-button>
                    </template>
                  </div>
                </div>
                <div class="gantt-axis"><span>{{ detail.data.planStartDate }}</span><span>{{ detail.data.planEndDate }}</span></div>
              </div>
              <div v-else class="empty-tip">尚未制定里程碑计划</div>
            </el-tab-pane>

            <el-tab-pane :label="`周报 (${detail.data.weeklies?.length || 0})`" name="weekly">
              <el-card v-if="detail.data.canEdit && hasPermi('ts:project:weekly')" shadow="never" class="mb-3 weekly-card">
                <template #header><b>填报周报</b><span class="text-xs text-gray-400 ml-2">同一周重复填报将覆盖</span></template>
                <el-form ref="weeklyRef" :model="weekly.data" :rules="weeklyRules" label-width="80px">
                  <el-row :gutter="16">
                    <el-col :span="8"><el-form-item label="年周" prop="yearWeek"><el-input v-model="weekly.data.yearWeek" placeholder="如 2026W50" /></el-form-item></el-col>
                    <el-col :span="16"><el-form-item label="进度 %" prop="progress"><el-slider v-model="weekly.data.progress" :min="0" :max="100" :step="5" show-input /></el-form-item></el-col>
                    <el-col :span="24"><el-form-item label="本周完成" prop="doneContent"><el-input v-model="weekly.data.doneContent" type="textarea" :rows="2" maxlength="1000" show-word-limit /></el-form-item></el-col>
                    <el-col :span="12"><el-form-item label="下周计划" prop="nextPlan"><el-input v-model="weekly.data.nextPlan" type="textarea" :rows="2" maxlength="1000" /></el-form-item></el-col>
                    <el-col :span="12"><el-form-item label="风险问题" prop="riskIssue"><el-input v-model="weekly.data.riskIssue" type="textarea" :rows="2" maxlength="500" /></el-form-item></el-col>
                  </el-row>
                  <div class="text-right"><el-button type="primary" :loading="weekly.saving" @click="saveWeeklyForm">提交周报</el-button></div>
                </el-form>
              </el-card>
              <el-timeline v-if="detail.data.weeklies?.length">
                <el-timeline-item v-for="w in detail.data.weeklies" :key="w.weeklyId" :timestamp="`${w.yearWeek} · ${w.reportUserName} · ${fmtTime(w.reportTime)}`" placement="top">
                  <div class="flex items-center gap-2 mb-1"><el-progress :percentage="w.progress" :stroke-width="6" style="width: 200px" /></div>
                  <div><b>完成：</b><span class="pre-wrap">{{ w.doneContent }}</span></div>
                  <div v-if="w.nextPlan" class="text-gray-600"><b>计划：</b>{{ w.nextPlan }}</div>
                  <div v-if="w.riskIssue" class="text-red-500"><b>风险：</b>{{ w.riskIssue }}</div>
                </el-timeline-item>
              </el-timeline>
              <div v-else class="empty-tip">暂无周报</div>
            </el-tab-pane>

            <el-tab-pane :label="`交付物 (${detail.data.deliverables?.length || 0})`" name="deliverable">
              <div class="flex items-center mb-2">
                <span class="text-xs text-gray-400">同一标题再次上传即生成新版本</span>
                <el-button v-if="detail.data.canEdit" v-hasPermi="['ts:project:deliverable']" type="primary" size="small" icon="Upload" class="ml-auto" @click="openDeliverable">添加交付物</el-button>
              </div>
              <el-table :data="detail.data.deliverables" size="small" border>
                <el-table-column label="类型" width="100"><template #default="{ row }">{{ dictLabel(ts_project_deliverable_type, row.deliverableType) }}</template></el-table-column>
                <el-table-column prop="title" label="标题" min-width="180" />
                <el-table-column label="版本" width="70" align="center"><template #default="{ row }">v{{ row.version }}</template></el-table-column>
                <el-table-column label="文件" min-width="160"><template #default="{ row }"><el-link v-if="row.url" type="primary" :href="row.url" target="_blank">{{ row.fileName || '下载' }}</el-link><span v-else class="text-gray-400">{{ row.description || '—' }}</span></template></el-table-column>
                <el-table-column prop="uploadUserName" label="上传人" width="90" />
                <el-table-column label="上传时间" width="150"><template #default="{ row }">{{ fmtTime(row.uploadTime) }}</template></el-table-column>
                <el-table-column v-if="detail.data.canEdit" label="操作" width="70"><template #default="{ row }"><el-button v-hasPermi="['ts:project:deliverable']" link type="danger" size="small" @click="doRemoveDeliverable(row)">删除</el-button></template></el-table-column>
              </el-table>
            </el-tab-pane>

            <el-tab-pane :label="`纪要 (${detail.data.minutes?.length || 0})`" name="minutes">
              <div class="flex items-center mb-2"><el-button v-if="detail.data.canEdit" v-hasPermi="['ts:project:minutes']" type="primary" size="small" icon="Plus" class="ml-auto" @click="minutes.visible = true">添加纪要</el-button></div>
              <el-timeline v-if="detail.data.minutes?.length">
                <el-timeline-item v-for="m in detail.data.minutes" :key="m.minutesId" :timestamp="`${fmtTime(m.meetingTime)} · ${m.recordUserName}`" placement="top">
                  <b>{{ m.title }}</b><span v-if="m.attendees" class="text-xs text-gray-400 ml-2">参会：{{ m.attendees }}</span>
                  <div class="pre-wrap text-gray-600 mt-1">{{ m.content }}</div>
                </el-timeline-item>
              </el-timeline>
              <div v-else class="empty-tip">暂无沟通纪要</div>
            </el-tab-pane>

            <el-tab-pane :label="`验收记录 (${detail.data.acceptances?.length || 0})`" name="acceptance">
              <el-table :data="detail.data.acceptances" size="small" border>
                <el-table-column label="类型" width="80"><template #default="{ row }">{{ row.acceptanceType === 'ACCEPT' ? '验收' : '结项' }}</template></el-table-column>
                <el-table-column label="发起" width="200"><template #default="{ row }">{{ row.initiateUserName }} · {{ fmtTime(row.initiateTime) }}</template></el-table-column>
                <el-table-column label="结果" width="90"><template #default="{ row }"><span v-if="row.result" :class="pillClass(row.result === 'PASS' ? 'APPROVED' : 'REJECTED')">{{ row.result === 'PASS' ? '通过' : '不通过' }}</span><span v-else :class="pillClass('PENDING')">待确认</span></template></el-table-column>
                <el-table-column label="确认" width="200"><template #default="{ row }"><template v-if="row.confirmTime">{{ row.confirmUserName }} · {{ fmtTime(row.confirmTime) }}</template><span v-else class="text-gray-300">—</span></template></el-table-column>
                <el-table-column prop="opinion" label="意见" min-width="160" show-overflow-tooltip />
              </el-table>
            </el-tab-pane>

            <el-tab-pane :label="`成员 (${detail.data.members?.length || 0})`" name="member">
              <el-tag v-for="m in detail.data.members" :key="m.id" class="mr-2 mb-2" :type="m.roleName === '项目经理' ? 'primary' : 'info'" effect="plain">{{ m.userName }} · {{ m.roleName }}</el-tag>
              <div class="text-xs text-gray-400 mt-2">成员在「编辑项目」中维护（≤20 人）</div>
            </el-tab-pane>
          </el-tabs>
        </template>
      </div>
      <template #footer>
        <div class="flex justify-between w-full">
          <div class="flex gap-2">
            <el-button v-if="detail.data?.canEdit && canTerminate" v-hasPermi="['ts:project:terminate']" type="danger" plain @click="terminate.visible = true">终止项目</el-button>
            <el-button v-if="detail.data?.canEdit" v-hasPermi="['ts:project:edit']" :type="detail.data?.riskFlag === '1' ? 'default' : 'warning'" plain @click="openRisk">{{ detail.data?.riskFlag === '1' ? '解除风险' : '标记风险' }}</el-button>
          </div>
          <div class="flex gap-2">
            <el-button @click="detail.visible = false">关闭</el-button>
            <template v-if="detail.data?.canEdit">
              <el-button v-hasPermi="['ts:project:edit']" @click="openForm(detail.data!)">编辑</el-button>
              <el-button v-if="['IN_PROGRESS', 'DELAYED'].includes(detail.data!.projectStatus) && detail.data!.acceptanceStatus !== 'PENDING'" v-hasPermi="['ts:project:acceptance']" type="success" @click="openAccept(detail.data!, 'ACCEPT')">发起验收</el-button>
              <el-button v-if="detail.data!.projectStatus === 'DELIVERED' && detail.data!.acceptanceStatus !== 'CLOSING'" v-hasPermi="['ts:projectClose:close']" type="success" @click="openAccept(detail.data!, 'CLOSE')">发起结项</el-button>
            </template>
            <el-button v-if="detail.data?.canConfirm" type="primary" @click="router.push({ path: '/eco-admin/crm/acceptance', query: { projectId: String(detail.data!.projectId) } })">去确认</el-button>
          </div>
        </div>
      </template>
    </el-drawer>

    <!-- 里程碑 -->
    <el-dialog v-model="milestone.visible" :title="milestone.data.milestoneId ? '编辑里程碑' : '新建里程碑'" width="520px" destroy-on-close append-to-body>
      <el-form ref="milestoneRef" :model="milestone.data" :rules="milestoneRules" label-width="90px">
        <el-form-item label="名称" prop="milestoneName"><el-input v-model="milestone.data.milestoneName" maxlength="60" /></el-form-item>
        <el-form-item label="计划日期" prop="planDate"><el-date-picker v-model="milestone.data.planDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
        <el-form-item label="负责人" prop="ownerUserId">
          <el-select v-model="milestone.data.ownerUserId" filterable remote clearable :remote-method="searchUsers" :loading="userLoading" placeholder="选填" style="width: 100%">
            <el-option v-for="u in userOptions" :key="u.userId" :label="`${u.nickName}（${u.deptName || u.userName}）`" :value="u.userId" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="milestone.data.milestoneId" label="已完成"><el-switch v-model="milestone.data.doneFlag" active-value="1" inactive-value="0" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="milestone.visible = false">取消</el-button>
        <el-button type="primary" :loading="milestone.saving" @click="saveMilestoneForm">保存</el-button>
      </template>
    </el-dialog>

    <!-- 交付物 -->
    <el-dialog v-model="deliverable.visible" title="添加交付物" width="560px" destroy-on-close append-to-body>
      <el-form ref="deliverableRef" :model="deliverable.data" :rules="{ title: [{ required: true, message: '请输入标题', trigger: 'blur' }] }" label-width="80px">
        <el-form-item label="类型"><el-radio-group v-model="deliverable.data.deliverableType"><el-radio v-for="d in ts_project_deliverable_type" :key="d.value" :value="d.value">{{ d.label }}</el-radio></el-radio-group></el-form-item>
        <el-form-item label="标题" prop="title"><el-input v-model="deliverable.data.title" maxlength="100" placeholder="同标题再次上传即新版本" /></el-form-item>
        <el-form-item label="文件"><file-upload v-model="deliverable.oss" :limit="1" :file-size="50" :file-type="['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'png', 'jpg']" /></el-form-item>
        <el-form-item label="说明"><el-input v-model="deliverable.data.description" type="textarea" :rows="2" maxlength="500" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="deliverable.visible = false">取消</el-button>
        <el-button type="primary" :loading="deliverable.saving" @click="saveDeliverableForm">保存</el-button>
      </template>
    </el-dialog>

    <!-- 纪要 -->
    <el-dialog v-model="minutes.visible" title="添加沟通纪要" width="600px" destroy-on-close append-to-body>
      <el-form ref="minutesRef" :model="minutes.data" :rules="minutesRules" label-width="80px">
        <el-form-item label="标题" prop="title"><el-input v-model="minutes.data.title" maxlength="100" /></el-form-item>
        <el-form-item label="会议时间" prop="meetingTime"><el-date-picker v-model="minutes.data.meetingTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" /></el-form-item>
        <el-form-item label="参会人"><el-input v-model="minutes.data.attendees" maxlength="300" /></el-form-item>
        <el-form-item label="内容" prop="content"><el-input v-model="minutes.data.content" type="textarea" :rows="4" maxlength="2000" show-word-limit /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="minutes.visible = false">取消</el-button>
        <el-button type="primary" :loading="minutes.saving" @click="saveMinutesForm">保存</el-button>
      </template>
    </el-dialog>

    <!-- 风险 -->
    <el-dialog v-model="risk.visible" :title="risk.flag ? '标记风险' : '解除风险'" width="480px" destroy-on-close append-to-body>
      <el-form v-if="risk.flag" label-width="80px"><el-form-item label="风险说明" required><el-input v-model="risk.desc" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item></el-form>
      <div v-else>确认解除该项目的风险标记？</div>
      <template #footer>
        <el-button @click="risk.visible = false">取消</el-button>
        <el-button type="primary" :loading="risk.saving" :disabled="risk.flag && !risk.desc.trim()" @click="doRisk">确定</el-button>
      </template>
    </el-dialog>

    <!-- 发起验收 / 结项 -->
    <el-dialog v-model="accept.visible" :title="accept.type === 'ACCEPT' ? '发起验收' : '发起结项'" width="560px" destroy-on-close append-to-body>
      <el-alert type="info" :closable="false" show-icon class="mb-3" :title="accept.type === 'ACCEPT' ? '提交后由部门负责人确认；通过后项目进入「已交付」，可发起结项。' : '提交后由部门负责人确认；通过后项目「已结项」并转为只读。'" />
      <el-form label-width="90px">
        <el-form-item :label="accept.type === 'ACCEPT' ? '验收说明' : '结项说明'"><el-input v-model="accept.opinion" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item>
        <el-form-item :label="accept.type === 'ACCEPT' ? '验收单' : '结项报告'"><file-upload v-model="accept.oss" :limit="3" :file-size="50" :file-type="['pdf', 'doc', 'docx', 'zip', 'png', 'jpg']" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="accept.visible = false">取消</el-button>
        <el-button type="success" :loading="accept.saving" @click="doAccept">提交</el-button>
      </template>
    </el-dialog>

    <!-- 终止 -->
    <el-dialog v-model="terminate.visible" title="终止项目" width="480px" destroy-on-close append-to-body>
      <el-form label-width="80px"><el-form-item label="终止原因" required><el-input v-model="terminate.reason" type="textarea" :rows="3" maxlength="500" show-word-limit /></el-form-item></el-form>
      <template #footer>
        <el-button @click="terminate.visible = false">取消</el-button>
        <el-button type="danger" :loading="terminate.saving" :disabled="!terminate.reason.trim()" @click="doTerminate">确认终止</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="CrmProject">
import { addDeliverable, addMinutes, addProject, editProject, getProject, initiateAcceptance, initiateClose, listProject, markRisk, removeDeliverable, removeMilestone, saveMilestone, overdueScan, saveWeekly, sortMilestones, terminateProject } from '@/api/trustspace/project';
import { isProjectReadonly } from '@/api/trustspace/project/types';
import type { ProjectQuick, TsProjectBo, TsProjectDeliverableBo, TsProjectDeliverableVo, TsProjectMilestoneBo, TsProjectMilestoneVo, TsProjectMinutesBo, TsProjectQuery, TsProjectVo, TsProjectWeeklyBo } from '@/api/trustspace/project/types';
import { searchUserOptions } from '@/api/trustspace/common';
import type { TsUserOptionVo } from '@/api/trustspace/types';
import { pillClass } from '@/enums/trustspace';
import { useConfirmAction, usePageList } from '@/hooks/trustspace';
import { fmtAmount, fmtTime } from '@/utils/trustspace/format';
import { useUserStore } from '@/store/modules/user';
import type { FormInstance, FormRules } from 'element-plus';
import OrderPicker from '../opportunity/orderPicker.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const { ts_project_status, ts_project_deliverable_type } = toRefs<any>(proxy?.useDict('ts_project_status', 'ts_project_deliverable_type'));
const dictLabel = (dict: any[] | undefined, v?: string | null) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const hasPermi = (p: string) => !!proxy?.$auth.hasPermi(p);
const canReassign = computed(() => hasPermi('ts:project:terminate'));
const canTerminate = computed(() => hasPermi('ts:project:terminate'));
const QUICKS: { label: string; value: ProjectQuick }[] = [
  { label: '我负责的', value: 'MINE' },
  { label: '本部门', value: 'DEPT' },
  { label: '已超期', value: 'OVERDUE' },
  { label: '待确认', value: 'ACCEPTING' }
];
const ACC_LABEL: Record<string, string> = { PENDING: '待验收', PASS: '已验收', REJECT: '验收未过', CLOSING: '待结项', CLOSED: '已结项' };
const accPill = (s: string) => ({ PENDING: 'PENDING', PASS: 'APPROVED', REJECT: 'REJECTED', CLOSING: 'PENDING', CLOSED: 'CLOSED' })[s] || s;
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
const handleReset = () => { dateRange.value = null; return reset(); };
const toggleQuick = (v: ProjectQuick) => { query.quick = query.quick === v ? '' : v; search(); };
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
const handleExport = () => proxy?.download('/trustspace/project/export', { ...query, pageNum: undefined, pageSize: undefined }, `项目_${new Date().getTime()}.xlsx`);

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
const tab = ref('overview');
const latestOpinion = computed(() => detail.data?.acceptances?.find((a) => a.acceptanceType === 'ACCEPT' && a.result === 'REJECT')?.opinion || '');
const loadDetail = async (id: number | string) => {
  detail.loading = true;
  try {
    detail.data = (await getProject(id)).data;
    weekly.data = { projectId: id, yearWeek: detail.data.currentYearWeek, progress: detail.data.progress, doneContent: '' };
  } finally { detail.loading = false; }
};
const openDetail = async (id: number | string, focus?: string) => {
  tab.value = focus || 'overview';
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
const openAccept = (p: TsProjectVo, type: 'ACCEPT' | 'CLOSE') => { accept.type = type; accept.projectId = p.projectId; accept.opinion = ''; accept.oss = ''; accept.visible = true; };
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
.quick-bar { display: flex; align-items: center; }
.font-600 { font-weight: 600; }
.pre-wrap { white-space: pre-wrap; word-break: break-all; }
:deep(.el-table .row-overdue) td { background: #fff1f0 !important; }
.gantt { border: 1px solid #f0f0f0; border-radius: 6px; padding: 8px 12px; }
.gantt-row {
  display: grid; grid-template-columns: 260px 1fr 110px; align-items: center; gap: 12px; padding: 6px 0; border-bottom: 1px dashed #f0f0f0; font-size: 13px;
  &__name { display: flex; align-items: center; }
  &__bar { background: #f5f7fa; border-radius: 4px; height: 20px; position: relative; }
  &__ops { text-align: right; }
  &--done .gantt-bar { background: #52c41a; }
  &--overdue .gantt-bar { background: #f5222d; }
}
.gantt-bar { height: 100%; background: var(--el-color-primary); border-radius: 4px; display: flex; align-items: center; justify-content: flex-end; padding-right: 6px; color: #fff; font-size: 11px; white-space: nowrap; min-width: 86px; }
.gantt-axis { display: flex; justify-content: space-between; font-size: 11px; color: #bfbfbf; padding-top: 6px; }
</style>
