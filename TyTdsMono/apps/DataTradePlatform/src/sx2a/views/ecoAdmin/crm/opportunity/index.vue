<!--
  标题：      ecoAdmin/crm/opportunity/index.vue
  功能：      P11 商机管理（生态管理端 · 商机管理）：列表 / 看板切换；看板 6 列按 stage（原生 dragstart/drop 拖拽改阶段 → 确认弹窗可改赢率）；
              加权金额合计；新建/编辑弹窗；详情弹窗（阶段步骤条、描述表、协同人维护、一期订单搜索并关联、赢单 / 输单弹窗、跟进弹窗）。
  说明：      数据来源 /trustspace/opportunity/**；阶段值 OPP_STAGES（api/trustspace/opportunity/types，与后端 OppStage 一致），展示走字典 ts_opp_stage / ts_lose_reason。
              赢单必须关联一期订单（orders/search 经 Gateway），成功后自动生成项目并提示前往项目管理。?opportunityId= 直接打开详情。
              消费 W7 P13 下钻参数 industryCodes / stageList / ownerUserId / region（参数名以 W7 为准）。
              【阶段 2 UI】按墨刀 _materials/ui/modao/eco/093_P11-商机管理.png + 094 新建 / 095 详情 / 096 跟进 / 097 关联订单：
              ts-page → ts-page-head（右：列表/看板切换 + 导出 + 新建）→ 4 张 stat-card → 单张 ts-card--tabs（页签 → ts-filter → 工具行 → ts-table / 看板）→ ts-tip-bar；
              详情抽屉改 ts-dialog--lg（ts-steps 5 步 + ts-section-title + ts-desc + 沟通记录时间线）；跟进独立 ts-dialog--md；关联订单 / 赢单 ts-dialog--lg 内嵌 orderPicker 表格。
              保留 .page-head / .query-card / .table-card / .board / .board-col(__body) / .opp-card / .order-picker / b.link 供 e2e_w5_crm.py 与 AppMain 内滚。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-12
  修改记录：
    - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
    - 2026-12-13：阶段 2 UI 改版（W5 R6）：墨刀 P11 版式；详情抽屉 → 居中弹窗；看板列 / 卡片改 ts-card 视觉；去写死颜色
    - 2026-12-14：R8 收尾 UA-33：页头「列表 / 看板」切换改 ts-seg 分段切换
    - 2026-12-14：R9 UA-59：协同人数量限制从 label 移至 ts-form-tip
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">商机管理</div>
        <div class="ts-page-head__desc page-head__desc">线索负责人跟进中将有价值的线索转化为商机；按金额 / 赢单概率 / 行业推进「初步接触 → 需求确认 → 方案报价 → 商务谈判 → 赢单 / 输单」；赢单须关联一期订单并自动生成交付项目。</div>
      </div>
      <div class="ts-page-head__extra">
        <!-- R8 收尾 UA-33：视图切换改 ts-seg，与导出 / 新建按钮视觉分层 -->
        <el-radio-group v-model="view" class="ts-seg">
          <el-radio-button value="list">列表</el-radio-button>
          <el-radio-button v-if="hasPermi('ts:opportunity:board')" value="board">看板</el-radio-button>
        </el-radio-group>
        <el-button v-hasPermi="['ts:opportunity:query']" @click="handleExport">导出</el-button>
        <el-button v-hasPermi="['ts:opportunity:add']" type="primary" @click="openForm()">+ 新建商机</el-button>
      </div>
    </div>

    <div class="ts-stat-grid" style="--ts-stat-cols: 4">
      <div class="stat-card"><div class="stat-card__label">商机总数</div><div class="stat-card__value">{{ view === 'board' ? boardRows.length : total }}<span class="stat-card__unit">个</span></div><div class="stat-card__hint">当前筛选结果</div></div>
      <div class="stat-card"><div class="stat-card__label">金额合计</div><div class="stat-card__value">{{ fmtAmount(stats.amount) }}<span class="stat-card__unit">元</span></div><div class="stat-card__hint">进行中商机预计金额</div></div>
      <div class="stat-card"><div class="stat-card__label">加权后金额</div><div class="stat-card__value">{{ fmtAmount(weightedSum) }}<span class="stat-card__unit">元</span></div><div class="stat-card__hint">预计金额 × 赢单概率</div></div>
      <div class="stat-card"><div class="stat-card__label">超期未推进</div><div class="stat-card__value">{{ stats.stale }}<span class="stat-card__unit">个</span></div><div class="stat-card__hint">阶段停留 &gt; 30 天</div></div>
    </div>

    <!-- 看板视图不挂 table-card：AppMain 的 :has(.table-card) 内滚规则会裁掉看板列头并干扰拖拽，看板走整页滚动 -->
    <div class="ts-card ts-card--tabs" :class="{ 'table-card': view === 'list' }">
      <el-tabs v-model="quickTab">
        <el-tab-pane label="全部商机" name="ALL" />
        <el-tab-pane v-for="q in QUICKS" :key="q.value" :label="q.label" :name="q.value" />
        <!-- F-17：已赢单商机默认不在列表 / 看板，单独页签走 includeWon -->
        <el-tab-pane label="已赢单" name="WON" />
      </el-tabs>

      <div class="ts-filter query-card" style="--ts-filter-cols: 4">
        <div v-if="drillTags.length" class="drill-bar">
          <span class="drill-bar__label">业绩分析下钻：</span>
          <el-tag v-for="t in drillTags" :key="t" closable size="small" type="info" class="drill-tag" @close="clearDrill(t)">{{ t }}</el-tag>
        </div>
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">关键字</label>
            <el-input v-model="query.keyword" placeholder="搜索商机 / 客户 / 编号" clearable maxlength="50" @keyup.enter="refresh" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">阶段</label>
            <el-select v-model="query.stageList" multiple collapse-tags clearable placeholder="全部" :disabled="view === 'board'">
              <el-option v-for="d in ts_opp_stage" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">行业</label>
            <el-select v-model="query.industryCodes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">预计签约</label>
            <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" />
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading || boardLoading" @click="refresh">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
          </div>
          <div class="ts-table-toolbar__right">{{ view === 'board' ? `看板 ${boardRows.length} 个进行中商机（拖拽卡片变更阶段）` : `共 ${total} 条` }}</div>
        </div>
      </div>

      <!-- 列表视图 -->
      <template v-if="view === 'list'">
        <el-table v-loading="loading" :data="rows" class="ts-table" @sort-change="onSortChange">
          <el-table-column prop="opportunityNo" label="商机编号" width="160" />
          <el-table-column label="商机名称" min-width="220">
            <template #default="{ row }"><b class="link ts-cell-title" @click="openDetail(row.opportunityId)">{{ row.opportunityName }}</b><span class="ts-cell-sub">{{ row.customerName }}</span></template>
          </el-table-column>
          <el-table-column label="行业" width="100"><template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ row.industryName || '—' }}</span></template></el-table-column>
          <el-table-column label="负责人" width="100"><template #default="{ row }">{{ row.ownerName }}</template></el-table-column>
          <el-table-column prop="stage" label="状态" width="110" sortable="custom"><template #default="{ row }"><span :class="pillClass(row.stage)">{{ dictLabel(ts_opp_stage, row.stage) }}</span></template></el-table-column>
          <el-table-column prop="expectedAmount" label="金额(元)" width="130" align="right" sortable="custom">
            <template #default="{ row }"><span class="amount">{{ fmtAmount(row.expectedAmount) }}</span><span class="ts-cell-sub">加权 {{ fmtAmount(row.weightedAmount) }}</span></template>
          </el-table-column>
          <el-table-column label="赢单概率" width="150">
            <template #default="{ row }"><div class="rate"><el-progress :percentage="row.winRate" :stroke-width="6" :show-text="false" :color="stageColor(row.stage)" class="rate__bar" /><span class="rate__text">{{ row.winRate }}%</span></div></template>
          </el-table-column>
          <el-table-column prop="expectedSignDate" label="预计签约" width="110" sortable="custom" />
          <el-table-column prop="lastPushTime" label="下一步 / 最近推进" min-width="170" sortable="custom">
            <template #default="{ row }">
              <template v-if="row.orderNo">订单 {{ row.orderNo }}<span v-if="row.signAmount" class="ts-cell-sub">签约 {{ fmtAmount(row.signAmount) }} 元 · {{ row.signDate }}</span></template>
              <template v-else>{{ fmtTime(row.lastPushTime) || '—' }}<span class="ts-cell-sub" :class="{ 'is-stale': row.stageDays > 30 }">阶段停留 {{ row.stageDays }} 天</span></template>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <div class="ts-ops">
                <el-button v-if="row.canEdit && hasPermi('ts:opportunity:push')" link type="primary" @click="openStage(row)">跟进</el-button>
                <el-button v-if="row.canEdit && hasPermi('ts:opportunity:push')" link type="primary" @click="openWin(row)">转订单</el-button>
                <el-button link type="primary" @click="openDetail(row.opportunityId)">详情</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
        <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
      </template>

      <!-- 看板视图 -->
      <div v-else v-loading="boardLoading" class="board">
        <div v-for="s in OPP_STAGES" :key="s.code" class="board-col" :class="{ 'board-col--over': dragOver === s.code && canDropTo(s.code), 'board-col--final': s.final }"
          @dragover.prevent="onDragOver(s.code)" @dragleave="dragOver = ''" @drop.prevent="onDrop(s.code)">
          <div class="board-col__head">
            <span class="board-col__title">{{ dictLabel(ts_opp_stage, s.code) }}<span class="board-col__rate">{{ s.winRate }}%</span></span>
            <span class="ts-tag ts-tag--grey">{{ boardGroups[s.code]?.length || 0 }}</span>
            <span class="board-col__sum">{{ fmtAmount(sumBy(boardGroups[s.code], 'expectedAmount')) }}</span>
          </div>
          <div class="board-col__body">
            <div v-for="o in boardGroups[s.code]" :key="o.opportunityId" class="opp-card" :class="{ 'opp-card--draggable': o.canEdit && !s.final }"
              :draggable="o.canEdit && !s.final" @dragstart="onDragStart(o, $event)" @dragend="dragging = undefined; dragOver = ''" @click="openDetail(o.opportunityId)">
              <div class="opp-card__title">{{ o.opportunityName }}</div>
              <div class="opp-card__meta"><span class="ts-tag ts-tag--grey">{{ o.industryName || '—' }}</span><span class="opp-card__customer">{{ o.customerName }}</span></div>
              <div class="opp-card__amount">{{ fmtAmount(o.expectedAmount) }} <small>元</small><span v-if="!s.final" class="opp-card__weighted">加权 {{ fmtAmount(o.weightedAmount) }}</span></div>
              <div class="opp-card__foot"><span>{{ o.ownerName }}</span><span :class="{ 'is-stale': o.stageDays > 30 }">停留 {{ o.stageDays }} 天</span></div>
            </div>
            <div v-if="!boardGroups[s.code]?.length" class="ts-empty board-col__empty">暂无</div>
          </div>
        </div>
      </div>
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      设计说明：商机（阶段 pipeline、金额、赢单概率、来源线索）+ 阶段 / 跟进记录。赢单概率随阶段自动取默认值（<b>10 / 40 / 60 / 80 / 100%</b>），可在变更阶段时人工修正；赢单须关联一期订单，赢单后一键生成交付项目。内部协同：商机下所有沟通记录对「本部门 + 授权协同人」可见。
    </div>

    <!-- 新建 / 编辑（094） -->
    <el-dialog v-model="form.visible" :title="form.data.opportunityId ? '编辑商机' : '新建商机'" class="ts-dialog ts-dialog--lg" align-center destroy-on-close append-to-body>
      <el-form ref="formRef" :model="form.data" :rules="rules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="商机名称" prop="opportunityName"><el-input v-model="form.data.opportunityName" maxlength="60" show-word-limit placeholder="如：供应链金融数据服务项目" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="来源线索"><el-input :model-value="form.data.clueId ? `关联线索 #${form.data.clueId}` : '（直接新建）'" disabled /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="客户" prop="customerName"><el-input v-model="form.data.customerName" maxlength="100" placeholder="客户单位全称（与伙伴档案同名可参与区域统计）" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="行业" prop="industryCode">
            <el-select v-model="form.data.industryCode" placeholder="请选择"><el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" /></el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="决策人（联系人）" prop="decisionMaker"><el-input v-model="form.data.decisionMaker" maxlength="30" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="决策人职务" prop="decisionTitle"><el-input v-model="form.data.decisionTitle" maxlength="30" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="预计金额（元）" prop="expectedAmount"><el-input-number v-model="form.data.expectedAmount" :min="0.01" :precision="2" :controls="false" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="预计签约" prop="expectedSignDate"><el-date-picker v-model="form.data.expectedSignDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="负责人" prop="ownerUserId">
            <el-select v-model="form.data.ownerUserId" filterable remote :remote-method="searchUsers" :loading="userLoading" :disabled="!!form.data.opportunityId && !canReassign" placeholder="默认本人">
              <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName || u.userName)" :value="u.userId" />
            </el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="协同人" prop="memberUserIds">
            <el-select v-model="form.data.memberUserIds" multiple filterable remote :remote-method="searchUsers" :loading="userLoading" :multiple-limit="5" placeholder="最多 5 人" style="width: 100%">
              <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName || u.userName)" :value="u.userId" />
            </el-select>
          </el-form-item></el-col>
          <el-col :span="24"><el-form-item label="竞争对手 / 商机说明" prop="competitors"><el-input v-model="form.data.competitors" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="竞争对手、商机背景说明…" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="form.visible = false">取消</el-button>
        <el-button type="primary" :loading="form.saving" @click="saveForm">{{ form.data.opportunityId ? '保存' : '创建商机' }}</el-button>
      </template>
    </el-dialog>

    <!-- 阶段推进 / 跟进（096；含拖拽确认） -->
    <el-dialog v-model="stage.visible" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <template #header><span class="el-dialog__title">商机跟进 · 变更阶段<template v-if="stage.no"> · {{ stage.no }}</template></span></template>
      <div class="ts-desc mb-4">
        <div class="ts-desc__item"><div class="ts-desc__label">商机名称</div><div class="ts-desc__value">{{ stage.name }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">当前状态</div><div class="ts-desc__value"><span :class="pillClass(stage.from)">{{ dictLabel(ts_opp_stage, stage.from) }}</span></div></div>
      </div>
      <el-form ref="stageRef" :model="stage.data" :rules="stageRules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item prop="toStage">
            <template #label>商机阶段 <span class="form-hint">变更阶段将同步更新商机详情步骤条</span></template>
            <el-select v-model="stage.data.toStage" @change="(v: OppStage) => (stage.data.winRate = oppStageOf(v)?.winRate)">
              <el-option v-for="s in OPP_STAGES.filter((x) => !x.final)" :key="s.code" :label="`${dictLabel(ts_opp_stage, s.code)}（默认赢率 ${s.winRate}%）`" :value="s.code" />
            </el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item prop="expectedAmount">
            <template #label>预计金额（元） <span class="form-hint">不变则留空</span></template>
            <el-input-number v-model="stage.data.expectedAmount" :min="0.01" :precision="2" :controls="false" style="width: 100%" placeholder="不改则留空" />
          </el-form-item></el-col>
          <el-col :span="24"><el-form-item label="赢单概率 %" prop="winRate"><el-slider v-model="stage.data.winRate" :min="0" :max="100" :step="5" show-input /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="跟进内容 / 变更说明" prop="description"><el-input v-model="stage.data.description" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="本次沟通要点、阶段变更的依据…" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="stage.visible = false">取消</el-button>
        <el-button type="primary" :loading="stage.saving" @click="doStage">确认变更</el-button>
      </template>
    </el-dialog>

    <!-- 跟进记录（不改阶段） -->
    <el-dialog v-model="follow.visible" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <template #header><span class="el-dialog__title">新增跟进记录<template v-if="detail.data"> · {{ detail.data.opportunityNo }}</template></span></template>
      <div v-if="detail.data" class="ts-desc mb-4">
        <div class="ts-desc__item"><div class="ts-desc__label">商机名称</div><div class="ts-desc__value">{{ detail.data.opportunityName }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">当前状态</div><div class="ts-desc__value"><span :class="pillClass(detail.data.stage)">{{ dictLabel(ts_opp_stage, detail.data.stage) }}</span></div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">负责人</div><div class="ts-desc__value">{{ fmtUser(detail.data.ownerName, detail.data.ownerDeptName) }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">协同人</div><div class="ts-desc__value">{{ assistNames || '—' }}</div></div>
      </div>
      <el-form label-position="top" @submit.prevent="doFollow">
        <el-form-item label="跟进内容" required><el-input v-model="followContent" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="本次沟通要点、客户反馈、待办事项…" /></el-form-item>
      </el-form>
      <div class="ts-tip-bar ts-tip-bar--plain">仅记录跟进不改变阶段；需要推进阶段请使用「变更阶段」。</div>
      <template #footer>
        <el-button @click="follow.visible = false">取消</el-button>
        <el-button type="primary" :loading="followSaving" :disabled="!followContent.trim()" @click="doFollow">保存跟进记录</el-button>
      </template>
    </el-dialog>

    <!-- 详情（095） -->
    <el-dialog v-model="detail.visible" class="ts-dialog ts-dialog--lg opp-detail-dialog" align-center destroy-on-close>
      <template #header><span class="el-dialog__title">商机详情<template v-if="detail.data"> · {{ detail.data.opportunityName }}</template></span></template>
      <div v-loading="detail.loading" class="opp-detail">
        <template v-if="detail.data">
          <el-steps :active="stepActive" :process-status="detail.data.stage === 'LOST' ? 'error' : 'process'" finish-status="success" align-center class="ts-steps">
            <el-step v-for="s in OPP_STAGES.filter((x) => x.code !== 'LOST')" :key="s.code" :title="dictLabel(ts_opp_stage, s.code)" />
            <el-step title="项目交付" :description="detail.data.projectNo || ''" />
          </el-steps>

          <div v-if="detail.data.stage === 'WON'" class="ts-tip-bar mb-3">
            已赢单：订单 <b>{{ detail.data.orderNo }}</b>，签约 <b>{{ fmtAmount(detail.data.signAmount) }}</b> 元（{{ detail.data.signDate }}）；项目 {{ detail.data.projectNo || '生成中' }}
            <el-link v-if="detail.data.projectId" type="primary" :underline="false" class="ml-2" @click="router.push({ path: '/sx2/eco-management/crm/project', query: { projectId: String(detail.data!.projectId) } })">前往项目管理 →</el-link>
          </div>
          <div v-if="detail.data.stage === 'LOST'" class="ts-tip-bar ts-tip-bar--warning mb-3">已输单：{{ dictLabel(ts_lose_reason, detail.data.loseReason) }} {{ detail.data.loseDesc || '' }}</div>

          <div class="ts-section-title">商机信息</div>
          <div class="ts-desc">
            <div class="ts-desc__item"><div class="ts-desc__label">商机名称</div><div class="ts-desc__value">{{ detail.data.opportunityName }}<span class="text-gray-400 ml-2">{{ detail.data.opportunityNo }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">客户</div><div class="ts-desc__value">{{ detail.data.customerName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">联系人（决策人）</div><div class="ts-desc__value">{{ detail.data.decisionMaker || '—' }} <span class="text-gray-400">{{ detail.data.decisionTitle || '' }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">所属行业</div><div class="ts-desc__value"><span class="ts-tag ts-tag--grey">{{ detail.data.industryName || '—' }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">预计金额</div><div class="ts-desc__value"><b>{{ fmtAmount(detail.data.expectedAmount) }}</b> 元<span class="text-gray-400 ml-2">加权 {{ fmtAmount(detail.data.weightedAmount) }} 元</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">赢单概率</div><div class="ts-desc__value">{{ detail.data.winRate }}%<span class="text-gray-400 ml-2">预计签约 {{ detail.data.expectedSignDate }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">当前阶段</div><div class="ts-desc__value"><span :class="pillClass(detail.data.stage)">{{ dictLabel(ts_opp_stage, detail.data.stage) }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">负责人</div><div class="ts-desc__value">{{ fmtUser(detail.data.ownerName, detail.data.ownerDeptName) }}</div></div>
            <div class="ts-desc__item ts-desc__item--full">
              <div class="ts-desc__label">协同人</div>
              <div class="ts-desc__value">
                <span v-for="m in detail.data.members" :key="m.id" class="ts-tag mr-1" :class="m.memberRole === 'OWNER' ? '' : 'ts-tag--grey'">{{ m.userName }}{{ m.memberRole === 'OWNER' ? '（负责人）' : '' }}</span>
                <el-link v-if="detail.data.canEdit" v-hasPermi="['ts:opportunity:edit']" type="primary" :underline="false" class="ml-1" @click="openMembers">管理协同人</el-link>
              </div>
            </div>
            <!-- F-16：来源线索已不在线索默认列表，此处打开只读弹窗查看 -->
            <div class="ts-desc__item"><div class="ts-desc__label">来源线索</div><div class="ts-desc__value"><el-link v-if="detail.data.clueId" type="primary" :underline="false" @click="openSrcClue(detail.data!.clueId)">{{ detail.data.clueNo || detail.data.clueId }}</el-link><span v-else>—</span></div></div>
            <div class="ts-desc__item">
              <div class="ts-desc__label">关联订单</div>
              <div class="ts-desc__value">
                <template v-if="detail.data.orderNo">{{ detail.data.orderNo }}</template><span v-else class="text-gray-400">未关联</span>
                <el-link v-if="detail.data.canEdit" v-hasPermi="['ts:opportunity:linkOrder']" type="primary" :underline="false" class="ml-2" @click="openLink">{{ detail.data.orderNo ? '更换' : '关联订单' }}</el-link>
              </div>
            </div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">竞争对手</div><div class="ts-desc__value">{{ detail.data.competitors || '—' }}</div></div>
          </div>

          <div class="ts-section-title">沟通记录</div>
          <ul v-if="detail.data.stageLogs?.length" class="ts-timeline">
            <li v-for="(l, i) in detail.data.stageLogs" :key="l.logId" :class="{ 'is-active': i === 0, 'is-done': i > 0 }">
              <span class="ts-timeline__dot" :class="l.toStage === 'WON' ? 'is-success' : l.toStage === 'LOST' ? 'is-danger' : ''" />
              <div class="ts-timeline__body">
                <div class="ts-timeline__title">
                  <b>{{ l.operatorName }}</b>
                  <span v-if="l.fromStage !== l.toStage" class="ts-tag ml-2" :class="l.toStage === 'WON' ? 'ts-tag--success' : l.toStage === 'LOST' ? 'ts-tag--danger' : ''">{{ l.fromStage ? dictLabel(ts_opp_stage, l.fromStage) + ' → ' : '' }}{{ dictLabel(ts_opp_stage, l.toStage) }}</span>
                  <span v-else class="ts-tag ts-tag--grey ml-2">跟进</span>
                  <span v-if="l.amountBefore != null && l.amountAfter != null && Number(l.amountBefore) !== Number(l.amountAfter)" class="ml-2 text-xs text-gray-400">金额 {{ fmtAmount(l.amountBefore) }} → {{ fmtAmount(l.amountAfter) }}</span>
                </div>
                <div class="ts-timeline__meta">{{ fmtTime(l.operateTime) }}</div>
                <div class="ts-timeline__text pre-wrap">{{ l.description }}</div>
              </div>
            </li>
          </ul>
          <div v-else class="ts-empty" style="padding: 12px 0">暂无记录</div>

          <div class="ts-tip-bar">内部协同：商机下所有沟通记录对「本部门 + 授权协同人」可见，避免信息孤岛。</div>
        </template>
      </div>
      <template #footer>
        <!-- R8-C（UA-70）：footer 收敛为「关闭 ｜ 更多▾（编辑 / 变更阶段 / 标记输单）｜ 跟进记录 ｜ 标记赢单」 -->
        <el-button @click="detail.visible = false">关闭</el-button>
        <template v-if="detail.data?.canEdit">
          <el-dropdown v-hasPermi="['ts:opportunity:push']" trigger="click" class="ts-dialog__more" @command="onDetailMore">
            <el-button>更多<el-icon class="el-icon--right"><arrow-down /></el-icon></el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="edit">编辑商机</el-dropdown-item>
                <el-dropdown-item command="stage">变更阶段</el-dropdown-item>
                <el-dropdown-item command="lose" divided><span class="text-danger">标记输单</span></el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button v-hasPermi="['ts:opportunity:push']" @click="openFollow">新增跟进记录</el-button>
          <el-button v-hasPermi="['ts:opportunity:push']" type="primary" @click="openWin(detail.data!)">标记赢单</el-button>
        </template>
      </template>
    </el-dialog>

    <!-- 关联订单（097） -->
    <el-dialog v-model="link.visible" class="ts-dialog ts-dialog--lg" align-center destroy-on-close append-to-body>
      <template #header><span class="el-dialog__title">关联订单<template v-if="detail.data"> · {{ detail.data.opportunityName }}</template></span></template>
      <order-picker v-model="link.orderNo" />
      <div class="ts-desc mt-4">
        <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">关联商机</div><div class="ts-desc__value">{{ detail.data?.opportunityNo }} {{ detail.data?.opportunityName }}（{{ dictLabel(ts_opp_stage, detail.data?.stage) }}）</div></div>
      </div>
      <template #footer>
        <el-button @click="link.visible = false">取消</el-button>
        <el-button type="primary" :loading="link.saving" :disabled="!link.orderNo" @click="doLink">确认关联订单</el-button>
      </template>
    </el-dialog>

    <!-- 协同人 -->
    <el-dialog v-model="members.visible" title="管理协同人" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <el-form label-position="top">
        <el-form-item label="协同人">
          <el-select v-model="members.ids" multiple filterable remote :remote-method="searchUsers" :loading="userLoading" :multiple-limit="5" placeholder="输入姓名搜索" style="width: 100%">
            <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName || u.userName)" :value="u.userId" />
          </el-select>
          <div class="ts-form-tip">最多 5 人；协同人可查看并跟进该商机（R9 UA-59）</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="members.visible = false">取消</el-button>
        <el-button type="primary" :loading="members.saving" @click="doMembers">保存</el-button>
      </template>
    </el-dialog>

    <!-- 赢单（097 关联订单 + 项目信息） -->
    <el-dialog v-model="win.visible" class="ts-dialog ts-dialog--lg" align-center destroy-on-close append-to-body>
      <template #header><span class="el-dialog__title">标记赢单 · 关联订单并生成项目</span></template>
      <el-form ref="winRef" :model="win.data" :rules="winRules" label-position="top">
        <el-form-item prop="orderNo" class="win-order"><order-picker v-model="win.data.orderNo" @picked="(o) => { if (!win.data.signAmount) win.data.signAmount = o.amount; }" /></el-form-item>
        <div class="ts-section-title">项目信息</div>
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="签约金额（元）" prop="signAmount"><el-input-number v-model="win.data.signAmount" :min="0.01" :precision="2" :controls="false" style="width: 100%" placeholder="默认订单金额" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="签约日期" prop="signDate"><el-date-picker v-model="win.data.signDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" placeholder="默认今日" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="计划开始" prop="planStartDate"><el-date-picker v-model="win.data.planStartDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" placeholder="默认签约日" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="计划结束" prop="planEndDate"><el-date-picker v-model="win.data.planEndDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" placeholder="默认开始 + 90 天" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="工作范围 / 交付内容" prop="deliveryContent"><el-input v-model="win.data.deliveryContent" type="textarea" :rows="3" maxlength="2000" show-word-limit placeholder="默认按订单约定交付" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <div class="ts-tip-bar">赢单必须关联一期订单；确认后回填签约金额 / 日期，并自动生成「待交付」项目，项目负责人（默认商机负责人）收到制定交付计划的待办。</div>
      <template #footer>
        <el-button @click="win.visible = false">取消</el-button>
        <el-button type="primary" :loading="win.saving" @click="doWin">确认赢单</el-button>
      </template>
    </el-dialog>

    <!-- 输单 -->
    <el-dialog v-model="lose.visible" title="标记输单" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <el-form ref="loseRef" :model="lose.data" :rules="loseRules" label-position="top">
        <el-form-item label="输单原因" prop="loseReason">
          <el-radio-group v-model="lose.data.loseReason"><el-radio v-for="d in ts_lose_reason" :key="d.value" :value="d.value">{{ d.label }}</el-radio></el-radio-group>
        </el-form-item>
        <el-form-item label="说明" prop="loseDesc"><el-input v-model="lose.data.loseDesc" type="textarea" :rows="3" maxlength="500" show-word-limit :placeholder="lose.data.loseReason === 'OTHER' ? '原因为「其他」时必填' : '选填'" /></el-form-item>
      </el-form>
      <div class="ts-tip-bar ts-tip-bar--warning">输单后商机进入终态（赢率 0、加权 0），不可再编辑或关联订单。</div>
      <template #footer>
        <el-button @click="lose.visible = false">取消</el-button>
        <el-button type="danger" :loading="lose.saving" @click="doLose" plain>确认输单</el-button>
      </template>
    </el-dialog>

    <!-- F-16 来源线索（只读） -->
    <el-dialog v-model="srcClue.visible" class="ts-dialog ts-dialog--md opp-src-clue-dialog" align-center destroy-on-close append-to-body>
      <template #header>
        <div class="ts-dialog__head">
          <b class="ts-dialog__head-title">来源线索<template v-if="srcClue.data"> · {{ srcClue.data.clueName }}<span class="ts-dialog__head-sub">{{ srcClue.data.clueNo }}</span></template></b>
          <span class="ts-dialog__head-tags"><span class="ts-tag ts-tag--grey">只读</span></span>
        </div>
      </template>
      <div v-loading="srcClue.loading">
        <template v-if="srcClue.data">
          <div class="ts-desc">
            <div class="ts-desc__item"><div class="ts-desc__label">客户</div><div class="ts-desc__value">{{ srcClue.data.customerName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">联系人</div><div class="ts-desc__value">{{ srcClue.data.contactName || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">状态</div><div class="ts-desc__value"><span class="status-pill" :class="pillClass(srcClue.data.clueStatus)">{{ dictLabel(ts_clue_status, srcClue.data.clueStatus) }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">预算</div><div class="ts-desc__value">{{ srcClue.data.budget ? fmtAmount(srcClue.data.budget) : '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">负责人</div><div class="ts-desc__value">{{ srcClue.data.ownerName || '—' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">最近跟进</div><div class="ts-desc__value">{{ fmtTime(srcClue.data.lastFollowTime) }}</div></div>
          </div>
          <div class="ts-section-title mt-3">跟进记录</div>
          <ul v-if="srcClue.data.follows?.length" class="ts-timeline">
            <li v-for="(f, i) in srcClue.data.follows" :key="f.followId" :class="{ 'is-active': i === 0 }">
              <span class="ts-timeline__dot" />
              <div class="ts-timeline__body">
                <div class="ts-timeline__title">{{ f.followUserName || '—' }}</div>
                <div class="ts-timeline__meta">{{ fmtTime(f.followTime) }}</div>
                <div class="ts-timeline__text">{{ f.content }}</div>
              </div>
            </li>
          </ul>
          <div v-else class="ts-empty">暂无跟进记录</div>
        </template>
      </div>
      <template #footer>
        <el-button @click="srcClue.visible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="CrmOpportunity">
import { checkPermi as sx2aCheckPermi } from '@sx2a/utils/permission';
const sx2aHasPermi = (p: string) => sx2aCheckPermi([p]);
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { download as sx2aDownload } from '@sx2a/utils/download';
import {
  addOpportunity, boardOpportunity, changeOpportunityStage, editOpportunity, followOpportunity, getOpportunity, linkOpportunityOrder, listOpportunity, loseOpportunity, setOpportunityMembers, winOpportunity
} from '@sx2a/api/trustspace/opportunity';
import { OPP_STAGES, oppStageOf } from '@sx2a/api/trustspace/opportunity/types';
import type { OppQuick, OppStage, TsOpportunityBo, TsOpportunityLoseBo, TsOpportunityQuery, TsOpportunityStageBo, TsOpportunityVo, TsOpportunityWinBo } from '@sx2a/api/trustspace/opportunity/types';
import { searchUserOptions } from '@sx2a/api/trustspace/common';
import { getClue } from '@sx2a/api/trustspace/clue';
import type { TsClueVo } from '@sx2a/api/trustspace/clue/types';
import type { TsUserOptionVo } from '@sx2a/api/trustspace/types';
import { INDUSTRIES, pillClass } from '@sx2a/enums/trustspace';
import { usePageList } from '@sx2a/hooks/trustspace';
import { fmtAmount, fmtTime, fmtUser } from '@sx2a/utils/trustspace/format';
import { useUserStore } from '@/store/modules/user';
import type { FormInstance, FormRules } from 'element-plus';
import OrderPicker from './orderPicker.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const { ts_opp_stage, ts_lose_reason, ts_clue_status } = toRefs<any>(sx2aUseDict('ts_opp_stage', 'ts_lose_reason', 'ts_clue_status'));
const dictLabel = (dict: any[] | undefined, v?: string | null) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const hasPermi = (p: string) => !!sx2aHasPermi(p);
const canReassign = computed(() => hasPermi('ts:opportunity:reassign'));
const QUICKS: { label: string; value: OppQuick }[] = [
  { label: '我负责的', value: 'MINE' },
  { label: '本部门', value: 'DEPT' },
  { label: '我协同的', value: 'ASSIST' }
];
/** 阶段色：全部走 Element 语义色 token（赢率进度条 / 看板列） */
const STAGE_COLORS: Record<string, string> = {
  CONTACT: 'var(--el-color-info)', CONFIRM: 'var(--el-color-primary-light-3)', QUOTE: 'var(--el-color-primary)', NEGOTIATE: 'var(--el-color-warning)', WON: 'var(--el-color-success)', LOST: 'var(--el-text-color-placeholder)'
};
const stageColor = (s?: string) => STAGE_COLORS[s || ''] || 'var(--el-color-info)';
const sumBy = (list: TsOpportunityVo[] | undefined, k: 'expectedAmount' | 'weightedAmount') => (list || []).reduce((a, b) => a + Number(b[k] || 0), 0);

// ---------------------------------------------------------------- 列表 / 看板
const view = ref<'list' | 'board'>('list');
const dateRange = ref<[string, string] | null>(null);
const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset, onSortChange } = usePageList<TsOpportunityQuery, TsOpportunityVo>({
  fetcher: listOpportunity,
  initialQuery: () => ({ keyword: '', stageList: [], industryCodes: [], quick: '', includeWon: false }),
  sortable: ['expectedAmount', 'weightedAmount', 'expectedSignDate', 'stage', 'createTime', 'lastPushTime'],
  pageSize: 20,
  immediate: false
});
const syncQuery = () => { query.expectedSignFrom = dateRange.value?.[0]; query.expectedSignTo = dateRange.value?.[1]; };
const boardRows = ref<TsOpportunityVo[]>([]);
const boardLoading = ref(false);
const boardGroups = computed(() => {
  const g: Record<string, TsOpportunityVo[]> = {};
  boardRows.value.forEach((o) => (g[o.stage] ||= []).push(o));
  return g;
});
const loadBoard = async () => {
  boardLoading.value = true;
  try {
    syncQuery();
    const { pageNum: _p, pageSize: _s, stageList: _st, ...q } = { ...(query as TsOpportunityQuery), pageNum: 0, pageSize: 0 };
    boardRows.value = (await boardOpportunity(q)).data || [];
  } finally {
    boardLoading.value = false;
  }
};
const load = () => (view.value === 'board' ? loadBoard() : (syncQuery(), rawLoad()));
const refresh = () => (view.value === 'board' ? loadBoard() : (syncQuery(), rawSearch()));
const handleReset = () => { dateRange.value = null; return view.value === 'board' ? (reset(), loadBoard()) : reset(); };
/**
 * 页签 = 快捷范围（ALL / MINE / DEPT / ASSIST），与原 quick 参数一致；
 * F-17：「已赢单」页签 = includeWon + stageList=[WON]（看板视图仅传 includeWon，显示含 WON 的 6 列）
 */
const quickTab = computed<string>({
  get: () => (query.includeWon ? 'WON' : query.quick || 'ALL'),
  set: (v) => {
    if (v === 'WON') {
      query.quick = '';
      query.includeWon = true;
      query.stageList = ['WON'];
    } else {
      query.includeWon = false;
      if (query.stageList?.length === 1 && query.stageList[0] === 'WON') query.stageList = [];
      query.quick = v === 'ALL' ? '' : (v as OppQuick);
    }
    refresh();
  }
});
watch(view, () => refresh());
const visibleRows = computed(() => (view.value === 'board' ? boardRows.value : rows.value));
const weightedSum = computed(() => visibleRows.value.filter((o) => !oppStageOf(o.stage)?.final).reduce((a, o) => a + Number(o.weightedAmount || 0), 0));
/** 顶部统计卡（当前筛选结果口径，纯展示） */
const stats = computed(() => ({
  amount: visibleRows.value.filter((o) => !oppStageOf(o.stage)?.final).reduce((a, o) => a + Number(o.expectedAmount || 0), 0),
  stale: visibleRows.value.filter((o) => !oppStageOf(o.stage)?.final && o.stageDays > 30).length
}));
const handleExport = () => sx2aDownload('/trustspace/opportunity/export', { ...query, pageNum: undefined, pageSize: undefined }, `商机_${new Date().getTime()}.xlsx`);

// ---------------------------------------------------------------- 拖拽
const dragging = ref<TsOpportunityVo>();
const dragOver = ref('');
const canDropTo = (to: string) => !!dragging.value && dragging.value.stage !== to && !oppStageOf(to)?.final;
const onDragStart = (o: TsOpportunityVo, e: DragEvent) => { dragging.value = o; e.dataTransfer?.setData('text/plain', String(o.opportunityId)); if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'; };
const onDragOver = (to: string) => { dragOver.value = to; };
const onDrop = (to: string) => {
  const o = dragging.value;
  dragOver.value = '';
  if (!o) return;
  if (oppStageOf(to)?.final) { ElMessage.warning(to === 'WON' ? '赢单请在详情中关联订单后操作' : '输单请在详情中填写原因'); dragging.value = undefined; return; }
  if (o.stage !== to) openStage(o, to as OppStage);
  dragging.value = undefined;
};

// ---------------------------------------------------------------- 选人
const userOptions = ref<TsUserOptionVo[]>([]);
const userLoading = ref(false);
const searchUsers = async (kw: string) => {
  userLoading.value = true;
  try { userOptions.value = (await searchUserOptions({ keyword: kw, limit: 20 })).data || []; } finally { userLoading.value = false; }
};

// ---------------------------------------------------------------- 新建 / 编辑
const formRef = ref<FormInstance>();
const emptyForm = (): TsOpportunityBo => ({ opportunityName: '', customerName: '', industryCode: '', memberUserIds: [] });
const form = reactive<{ visible: boolean; saving: boolean; data: TsOpportunityBo }>({ visible: false, saving: false, data: emptyForm() });
const rules: FormRules = {
  opportunityName: [{ required: true, message: '请输入商机名称', trigger: 'blur' }, { min: 2, max: 60, message: '2–60 字', trigger: 'blur' }],
  customerName: [{ required: true, message: '请输入客户名称', trigger: 'blur' }],
  industryCode: [{ required: true, message: '请选择行业', trigger: 'change' }],
  expectedAmount: [{ required: true, message: '请输入预计金额', trigger: 'blur' }],
  expectedSignDate: [{ required: true, message: '请选择预计签约日期', trigger: 'change' }]
};
const openForm = async (row?: TsOpportunityVo) => {
  form.data = emptyForm();
  if (row) {
    const d = (await getOpportunity(row.opportunityId)).data;
    form.data = {
      opportunityId: d.opportunityId, opportunityName: d.opportunityName, customerName: d.customerName, industryCode: d.industryCode, expectedAmount: d.expectedAmount, expectedSignDate: d.expectedSignDate,
      competitors: d.competitors, decisionMaker: d.decisionMaker, decisionTitle: d.decisionTitle, ownerUserId: d.ownerUserId, clueId: d.clueId, demandId: d.demandId,
      memberUserIds: (d.members || []).filter((m) => m.memberRole === 'ASSIST').map((m) => m.userId)
    };
    userOptions.value = [{ userId: d.ownerUserId, nickName: d.ownerName || '', userName: '', deptName: d.ownerDeptName }, ...(d.members || []).filter((m) => m.memberRole === 'ASSIST').map((m) => ({ userId: m.userId, nickName: m.userName || '', userName: '' }))];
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
    await (form.data.opportunityId ? editOpportunity(form.data) : addOpportunity(form.data));
    ElMessage.success(form.data.opportunityId ? '已保存' : '商机已创建');
    form.visible = false;
    if (detail.visible && detail.data) await loadDetail(detail.data.opportunityId);
    load();
  } finally { form.saving = false; }
};

// ---------------------------------------------------------------- 阶段
const stageRef = ref<FormInstance>();
const stage = reactive<{ visible: boolean; saving: boolean; name: string; no: string; from: string; data: TsOpportunityStageBo }>({ visible: false, saving: false, name: '', no: '', from: '', data: { opportunityId: '', toStage: 'CONFIRM', description: '' } });
const stageRules: FormRules = { toStage: [{ required: true, message: '请选择目标阶段', trigger: 'change' }], description: [{ required: true, message: '请填写阶段说明', trigger: 'blur' }] };
const openStage = (o: TsOpportunityVo, to?: OppStage) => {
  const cur = OPP_STAGES.findIndex((s) => s.code === o.stage);
  const next = to || (OPP_STAGES[Math.min(cur + 1, 3)]?.code as OppStage);
  stage.name = o.opportunityName;
  stage.no = o.opportunityNo;
  stage.from = o.stage;
  stage.data = { opportunityId: o.opportunityId, toStage: next, winRate: oppStageOf(next)?.winRate, description: '' };
  stage.visible = true;
};
const doStage = async () => {
  await stageRef.value?.validate();
  stage.saving = true;
  try {
    await changeOpportunityStage(stage.data);
    ElMessage.success(`已变更为「${dictLabel(ts_opp_stage.value, stage.data.toStage)}」`);
    stage.visible = false;
    if (detail.visible && detail.data) await loadDetail(detail.data.opportunityId);
    load();
  } finally { stage.saving = false; }
};

// ---------------------------------------------------------------- 详情
const detail = reactive<{ visible: boolean; loading: boolean; data?: TsOpportunityVo }>({ visible: false, loading: false });
const stepActive = computed(() => {
  const s = detail.data?.stage;
  if (!s) return 0;
  if (s === 'WON') return detail.data?.projectNo ? 5 : 4;
  if (s === 'LOST') return OPP_STAGES.findIndex((x) => x.code === (detail.data?.stageLogs?.[0]?.fromStage || 'CONTACT'));
  return OPP_STAGES.findIndex((x) => x.code === s);
});
const assistNames = computed(() => (detail.data?.members || []).filter((m) => m.memberRole === 'ASSIST').map((m) => m.userName).join('、'));
const loadDetail = async (id: number | string) => {
  detail.loading = true;
  try { detail.data = (await getOpportunity(id)).data; } finally { detail.loading = false; }
};
const openDetail = async (id: number | string) => { detail.visible = true; followContent.value = ''; await loadDetail(id); };
const follow = reactive({ visible: false });
const followContent = ref('');
const followSaving = ref(false);
const onDetailMore = (cmd: string) => {
  const d = detail.data!;
  if (cmd === 'edit') openForm(d);
  else if (cmd === 'stage') openStage(d);
  else if (cmd === 'lose') openLose(d);
};
const openFollow = () => { followContent.value = ''; follow.visible = true; };
const doFollow = async () => {
  if (!followContent.value.trim() || !detail.data) return;
  followSaving.value = true;
  try {
    await followOpportunity({ opportunityId: detail.data.opportunityId, content: followContent.value.trim() });
    ElMessage.success('跟进已记录');
    followContent.value = '';
    follow.visible = false;
    await loadDetail(detail.data.opportunityId);
  } finally { followSaving.value = false; }
};

// ---------------------------------------------------------------- 关联订单 / 协同人
const link = reactive({ visible: false, saving: false, orderNo: '' });
const openLink = () => { link.orderNo = detail.data?.orderNo || ''; link.visible = true; };
const doLink = async () => {
  link.saving = true;
  try {
    await linkOpportunityOrder({ opportunityId: detail.data!.opportunityId, orderNo: link.orderNo });
    ElMessage.success('已关联订单');
    link.visible = false;
    await loadDetail(detail.data!.opportunityId);
    load();
  } finally { link.saving = false; }
};
const members = reactive<{ visible: boolean; saving: boolean; ids: (number | string)[] }>({ visible: false, saving: false, ids: [] });
const openMembers = () => {
  const assist = (detail.data?.members || []).filter((m) => m.memberRole === 'ASSIST');
  members.ids = assist.map((m) => m.userId);
  userOptions.value = assist.map((m) => ({ userId: m.userId, nickName: m.userName || '', userName: '' }));
  members.visible = true;
};
const doMembers = async () => {
  members.saving = true;
  try {
    await setOpportunityMembers({ opportunityId: detail.data!.opportunityId, memberUserIds: members.ids });
    ElMessage.success('协同人已更新');
    members.visible = false;
    await loadDetail(detail.data!.opportunityId);
  } finally { members.saving = false; }
};

// ---------------------------------------------------------------- F-16 来源线索（只读弹窗）
const srcClue = reactive<{ visible: boolean; loading: boolean; data?: TsClueVo }>({ visible: false, loading: false });
const openSrcClue = async (clueId: number | string) => {
  srcClue.visible = true;
  srcClue.loading = true;
  try {
    srcClue.data = (await getClue(clueId)).data;
  } finally {
    srcClue.loading = false;
  }
};

// ---------------------------------------------------------------- 赢单 / 输单
const winRef = ref<FormInstance>();
const win = reactive<{ visible: boolean; saving: boolean; data: TsOpportunityWinBo }>({ visible: false, saving: false, data: { opportunityId: '', orderNo: '' } });
const winRules: FormRules = { orderNo: [{ required: true, message: '赢单必须关联一期订单', trigger: 'change' }] };
const openWin = (o: TsOpportunityVo) => { win.data = { opportunityId: o.opportunityId, orderNo: o.orderNo || '', signAmount: o.signAmount }; win.visible = true; };
const doWin = async () => {
  await winRef.value?.validate();
  win.saving = true;
  try {
    const projectId = (await winOpportunity(win.data)).data;
    win.visible = false;
    if (detail.visible) await loadDetail(win.data.opportunityId);
    load();
    try {
      await ElMessageBox.confirm('已赢单并自动生成交付项目，是否前往项目管理制定交付计划？', '赢单成功', { type: 'success', confirmButtonText: '前往项目', cancelButtonText: '留在本页' });
      router.push({ path: '/sx2/eco-management/crm/project', query: { projectId: String(projectId) } });
    } catch { /* 留在本页 */ }
  } finally { win.saving = false; }
};
const loseRef = ref<FormInstance>();
const lose = reactive<{ visible: boolean; saving: boolean; data: TsOpportunityLoseBo }>({ visible: false, saving: false, data: { opportunityId: '', loseReason: '' } });
const loseRules = computed<FormRules>(() => ({
  loseReason: [{ required: true, message: '请选择输单原因', trigger: 'change' }],
  loseDesc: lose.data.loseReason === 'OTHER' ? [{ required: true, message: '原因为「其他」时须填写说明', trigger: 'blur' }] : []
}));
const openLose = (o: TsOpportunityVo) => { lose.data = { opportunityId: o.opportunityId, loseReason: '', loseDesc: '' }; lose.visible = true; };
const doLose = async () => {
  await loseRef.value?.validate();
  lose.saving = true;
  try {
    await loseOpportunity(lose.data);
    ElMessage.success('已标记输单');
    lose.visible = false;
    if (detail.visible) await loadDetail(lose.data.opportunityId);
    load();
  } finally { lose.saving = false; }
};

/** 消费 W7 P13 业绩分析下钻参数（industryCodes / stageList 逗号分隔；ownerUserId / region 单值）——参数名以 W7 为准，勿改 */
const applyDrillQuery = () => {
  const q = route.query;
  const splitCsv = (v: unknown) => String(v ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  if (q.industryCodes) query.industryCodes = splitCsv(q.industryCodes);
  if (q.stageList) query.stageList = splitCsv(q.stageList);
  if (q.ownerUserId) query.ownerUserId = String(q.ownerUserId);
  if (q.region) query.region = String(q.region);
  if (q.stage && !q.stageList) query.stageList = splitCsv(q.stage); // 兼容工作台 ?stage=WON
};
const drillTags = computed(() => {
  const tags: string[] = [];
  if (query.ownerUserId) tags.push(`负责人 #${query.ownerUserId}`);
  if (query.region) tags.push(`区域 ${query.region}`);
  return tags;
});
const clearDrill = (tag: string) => {
  if (tag.startsWith('负责人')) query.ownerUserId = undefined;
  if (tag.startsWith('区域')) query.region = undefined;
  refresh();
};

onMounted(async () => {
  if (route.query.view === 'board') view.value = 'board';
  applyDrillQuery();
  await load();
  if (route.query.opportunityId) openDetail(String(route.query.opportunityId));
});
</script>

<style lang="scss" scoped>
// 卡内：页签 / 筛选 / 分页不参与纵向收缩（配合 AppMain :has(.table-card) 内滚）
.ts-card.table-card {
  > .el-tabs,
  > .ts-filter,
  > .pagination-container {
    flex-shrink: 0;
  }
}
.ts-card > .el-tabs {
  margin-bottom: 4px;
}
.drill-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  &__label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}
.link {
  cursor: pointer;
  color: var(--el-text-color-primary);
  &:hover {
    color: var(--el-color-primary);
  }
}
.pre-wrap {
  white-space: pre-wrap;
  word-break: break-all;
}
.amount {
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.is-stale {
  color: var(--el-color-danger) !important;
}
.rate {
  display: flex;
  align-items: center;
  gap: 8px;
  &__bar {
    flex: 1;
  }
  &__text {
    font-size: 12px;
    color: var(--el-text-color-regular);
    width: 34px;
    text-align: right;
  }
}
.form-hint {
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-placeholder);
  margin-left: 4px;
}
// 看板：列 = 浅灰底容器，列头 13px 灰 + 计数 ts-tag--grey；卡片 = 1px 浅边白卡无阴影，金额 16/600
.board {
  display: grid;
  grid-template-columns: repeat(6, minmax(190px, 1fr));
  gap: 12px;
  min-height: 420px;
}
.board-col {
  background: var(--el-fill-color-light);
  border-radius: var(--app-radius-md, 4px);
  border: 1px dashed transparent;
  display: flex;
  flex-direction: column;
  transition:
    border-color 0.15s,
    background 0.15s;
  &--over {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }
  &--final {
    background: var(--el-fill-color-lighter);
  }
  &__head {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 12px 6px;
    font-size: 13px;
    color: var(--el-text-color-regular);
  }
  &__title {
    font-weight: 600;
    color: var(--el-text-color-primary);
  }
  &__rate {
    font-weight: 400;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-left: 4px;
  }
  &__sum {
    margin-left: auto;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
  &__body {
    padding: 0 8px 8px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex: 1;
    max-height: 70vh;
    overflow-y: auto;
  }
  &__empty {
    padding: 16px 0;
    font-size: 12px;
  }
}
.opp-card {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-radius-md, 4px);
  padding: 10px 12px;
  cursor: pointer;
  font-size: 13px;
  transition: border-color 0.15s;
  &:hover {
    border-color: var(--el-color-primary-light-5);
  }
  &--draggable {
    cursor: grab;
    &:active {
      cursor: grabbing;
    }
  }
  &__title {
    font-weight: 600;
    color: var(--el-text-color-primary);
    margin-bottom: 6px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  &__meta {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
  &__customer {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__amount {
    margin: 8px 0 6px;
    font-size: 16px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    small {
      font-size: 12px;
      font-weight: 400;
      color: var(--el-text-color-secondary);
    }
  }
  &__weighted {
    font-size: 12px;
    font-weight: 400;
    color: var(--el-text-color-secondary);
    margin-left: 6px;
  }
  &__foot {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    border-top: 1px solid var(--el-border-color-lighter);
    padding-top: 6px;
  }
}
.opp-detail {
  min-height: 120px;
}
.win-order :deep(.el-form-item__content) {
  display: block;
}
</style>
