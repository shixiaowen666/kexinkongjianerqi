<!--
  标题：      spaceAdmin/space/operationCenter/index.vue
  功能：      P05 子空间运营中心：顶部空间切换器（useSpaceStore.setCurrentSpace）；空间概览卡（成员 / 资源 / 产品 / 伙伴 / 需求 / 待审批 / 我的待办，可跳转）；
              成员管理（新增 = searchUserOptions 选人 + 角色；停用 / 启用 / 移除；负责人行按钮禁用）；行业预置模板只读浏览。
  说明：      数据来源 GET /trustspace/space/opcenter/overview、/trustspace/space/member/*、/trustspace/space/templates；空间列表由 permission.ts 登录后自动加载，页面不再自行加载。
  说明（UI）：【阶段 2 UI】按墨刀 _materials/ui/modao/space/010_P05-子空间运营中心.png + 008（切换空间下拉）+ 009（成员管理弹窗）：
              ts-page-head「子空间运营中心 · 空间名」+ 右侧 el-dropdown 切换空间 / 空间成员管理 / 门户配置 → ts-stat-grid 7 张指标卡（保留 .stat-grid .stat-card）
              → ts-two-col（左 ts-card--tabs：咨询/订购意向 + 行业预置模板；右 快捷入口 + 空间信息）→ ts-tip-bar。成员管理移入 .space-member-dialog（ts-dialog--lg + ts-table，
              保留「负责人」文案与「新增成员」按钮），回复弹窗 ts-dialog--sm。e2e_w1_shelf.py 第 3 / 10 步同步为先打开成员弹窗。
              TODO(UI)：稿中「待我审批 / 空间运营动态 / 近 6 个月概览」需待办与统计接口（W6），本轮未做 → 回报【需架构师】。
  当前版本：   3.1
  创建信息：   AI研发（W1） 2026-12-12
  修改记录：
    - 2026-12-13：R7 右栏接入「待我审批」(/trustspace/todo/list?endType=SPACE&limit=5) 与「运营动态」(/trustspace/space/news/list PUBLISHED 5 条)；积木回收 ts-quick-card / ts-avatar / ts-timeline；近 6 月图表保留占位
    - 2026-12-13：阶段 2 UI 改版 R6（仅版式；接口 / 权限 / 校验不变）
    - 2026-12-14：U-05 / E-9 「近 6 月运营概览」接入 GET /trustspace/stat/trend?period=CUSTOM&granularity=MONTH（起 = 5 个月前月初，止 = 今日）→ StatChart 柱状图（订单量 / 新增需求 / 新增伙伴 + 成交额折线），替换占位
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">子空间运营中心<template v-if="ov?.space"> · <span class="opc-title-space">{{ ov.space.spaceName }}</span></template></div>
        <div class="ts-page-head__desc page-head__desc">子空间运营管理员的工作台：开展本空间日常运营（上下架审核、内容维护、成员管理、空间数据一览）。可在此切换管理其他授权空间。</div>
      </div>
      <div class="ts-page-head__extra">
        <!-- 切换空间下拉（墨刀 008）：行业色点 + 空间名 + 状态 -->
        <el-dropdown trigger="click" class="opc-switch" @command="onSwitch">
          <el-button>切换空间（{{ spaceStore.currentSpace?.spaceName || '未选择' }}）<el-icon class="el-icon--right"><arrow-down /></el-icon></el-button>
          <template #dropdown>
            <el-dropdown-menu class="opc-switch__menu">
              <el-dropdown-item v-for="s in spaceStore.mySpaces" :key="s.spaceId" :command="String(s.spaceId)" :class="{ 'is-current': String(s.spaceId) === String(spaceStore.currentSpaceId) }">
                <span class="dotc mr-2" :style="{ background: s.themeColor || industryOf(s.industryCode)?.color }" />
                <span class="opc-switch__name">{{ s.spaceName }}</span>
                <span class="opc-switch__status">{{ dictLabel(ts_space_status, s.status) }}</span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-button v-hasPermi="['ts:opCenter:member']" @click="memberDlg.visible = true">空间成员管理</el-button>
        <el-button v-if="ov?.space?.portalUrl" @click="openPortal">访问门户</el-button>
        <el-button v-hasPermi="['ts:portalConfig:list']" type="primary" @click="router.push('/space-admin/space/portal-config')">门户配置</el-button>
      </div>
    </div>

    <div v-loading="loading" class="opc-body">
      <!-- 指标卡（保留 .stat-grid .stat-card 供 e2e；7 张） -->
      <div v-if="ov" class="ts-stat-grid ts-stat-grid--auto stat-grid" style="--ts-stat-min: 150px">
        <div v-for="c in cards" :key="c.key" class="stat-card" :class="{ 'stat-card--clickable': !!c.to }" @click="c.to && router.push(c.to)">
          <div class="stat-card__label">{{ c.label }}</div>
          <div class="stat-card__value">{{ c.value }}<span class="stat-card__unit">{{ c.unit }}</span></div>
          <div class="stat-card__hint">{{ c.hint }}</div>
        </div>
      </div>

      <div class="ts-two-col" style="--ts-aside-w: 400px">
        <!-- 左：页签区 -->
        <div class="ts-card ts-card--tabs table-card">
          <el-tabs v-model="tab">
            <!-- 咨询 / 订购意向（R5 台账 W2-R4-6：只读 W2 的 ts_portal_consult，运营回复仅写 reply_content / reply_time / status） -->
            <el-tab-pane v-if="checkPermi(['ts:opCenter:consult'])" name="consults">
              <template #label>咨询 / 订购意向<span v-if="cPending" class="ts-tabs__count ts-tabs__count--warn">{{ cPending }}</span></template>
              <div class="ts-filter consult-toolbar" style="--ts-filter-cols: 3">
                <div class="ts-filter__grid">
                  <div class="ts-filter__row">
                    <label class="ts-filter__label">类型</label>
                    <el-select v-model="cq.consultType" placeholder="全部" clearable @change="cSearch">
                      <el-option v-for="o in ts_consult_type" :key="o.value" :label="o.label" :value="o.value" />
                    </el-select>
                  </div>
                  <div class="ts-filter__row">
                    <label class="ts-filter__label">状态</label>
                    <el-select v-model="cq.status" placeholder="全部" clearable @change="cSearch">
                      <el-option v-for="o in ts_consult_status" :key="o.value" :label="o.label" :value="o.value" />
                    </el-select>
                  </div>
                  <div class="ts-filter__row">
                    <label class="ts-filter__label">关键字</label>
                    <el-input v-model="cq.keyword" placeholder="对象名称 / 内容" clearable maxlength="50" @keyup.enter="cSearch" @clear="cSearch" />
                  </div>
                </div>
                <div class="ts-table-toolbar table-toolbar">
                  <div class="ts-table-toolbar__left">
                    <el-button type="primary" @click="cSearch">查询</el-button>
                    <el-button @click="cReset">重置</el-button>
                  </div>
                  <div class="ts-table-toolbar__right">共 {{ cTotal }} 条</div>
                </div>
              </div>
              <el-table v-loading="cLoading" :data="cRows" class="ts-table consult-table" row-key="consultId" @sort-change="cSort">
                <el-table-column prop="consultType" label="类型" width="130">
                  <template #default="{ row }"><span class="ts-tag" :class="row.consultType === 'ORDER' ? 'ts-tag--warning' : 'ts-tag--grey'">{{ dictLabel(ts_consult_type, row.consultType) }}</span></template>
                </el-table-column>
                <el-table-column prop="objName" label="对象" min-width="180" show-overflow-tooltip>
                  <template #default="{ row }"><span class="ts-cell-title">{{ row.objName || '—' }}</span><span class="ts-cell-sub">{{ objTypeLabel(row.objType) }}</span></template>
                </el-table-column>
                <el-table-column label="联系人" width="170">
                  <template #default="{ row }">{{ row.consultName || '—' }}<span v-if="row.consultPhone" class="text-xs text-gray-400 ml-1">{{ row.consultPhone }}</span></template>
                </el-table-column>
                <el-table-column prop="content" label="内容" min-width="200" show-overflow-tooltip />
                <el-table-column prop="status" label="状态" width="100" sortable="custom">
                  <template #default="{ row }"><span :class="pillClass(row.status)">{{ dictLabel(ts_consult_status, row.status) }}</span></template>
                </el-table-column>
                <el-table-column prop="createTime" label="时间" width="150" sortable="custom"><template #default="{ row }">{{ fmtTime(row.createTime) }}</template></el-table-column>
                <el-table-column label="操作" width="90" fixed="right">
                  <template #default="{ row }">
                    <div class="ts-ops">
                      <el-button v-if="row.status === 'PENDING'" link type="primary" @click="openReply(row)">回复</el-button>
                      <el-button v-else link type="primary" @click="openReply(row)">查看</el-button>
                    </div>
                  </template>
                </el-table-column>
              </el-table>
              <pagination v-show="cTotal > 0" v-model:page="cPageNum" v-model:limit="cPageSize" :total="cTotal" @pagination="cLoad" />
            </el-tab-pane>

            <!-- 预置模板（只读） -->
            <el-tab-pane label="行业预置模板" name="templates">
              <div class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(260px, 1fr))">
                <div v-for="t in templates" :key="t.templateCode" class="obj-card" :class="{ 'obj-card--current': t.templateCode === ov?.space?.templateCode }" style="cursor: default">
                  <div class="obj-card__title">
                    <span class="dotc" :style="{ background: t.themeColor }" />
                    <span>{{ t.industryName }}</span>
                    <span class="ts-tag ts-tag--grey">{{ t.templateCode }}</span>
                   <span v-if="t.templateCode === ov?.space?.templateCode" class="ts-tag ts-tag--success">当前空间</span>
                  </div>
                  <div class="obj-card__desc">默认标题：{{ t.defaultTitle || '—' }}</div>
                  <div class="obj-card__meta">
                    <span>主题色 {{ t.themeColor }}</span>
                    <span>栏目 {{ parseColumns(t.defaultColumns).length }} 个</span>
                  </div>
                  <div class="obj-card__foot">
                    <span class="flex flex-wrap gap-1">
                      <span v-for="c in parseColumns(t.defaultColumns)" :key="c" class="ts-tag ts-tag--grey">{{ c }}</span>
                    </span>
                  </div>
                  <div v-if="t.industryTags" class="text-xs text-gray-400 mt-2">标签：{{ t.industryTags }}</div>
                </div>
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>

        <!-- 右：空间运营快捷入口 + 空间信息 -->
        <div class="opc-aside">
          <!-- R7：待我审批（/trustspace/todo/list?endType=SPACE&limit=5） -->
          <div class="ts-card opc-todo-card">
            <div class="ts-card__title">待我审批<span class="ts-card__sub">空间端待办 · 最近 5 条</span></div>
            <el-table v-loading="todoLoading" :data="todos" class="ts-table" size="small" :show-header="false">
              <el-table-column prop="title" min-width="200" show-overflow-tooltip>
                <template #default="{ row }"><span class="ts-cell-title">{{ row.title }}</span><span class="ts-cell-sub">{{ row.bizNo || row.bizType }} · {{ fmtTime(row.createTime) }}</span></template>
              </el-table-column>
              <el-table-column width="70" align="right">
                <template #default="{ row }"><div class="ts-ops"><el-button link type="primary" :disabled="!canEnterTodo(row)" @click="enterTodo(row)">办理</el-button></div></template>
              </el-table-column>
            </el-table>
            <div v-if="!todoLoading && !todos.length" class="ts-empty empty-tip">暂无待办</div>
          </div>
          <div class="ts-card">
            <div class="ts-card__title">空间运营快捷入口</div>
            <div class="quick-grid">
              <div v-for="q in quickLinks" :key="q.to" class="ts-quick-card" @click="router.push(q.to)">
                <div>
                  <div class="ts-quick-card__title">{{ q.title }}</div>
                  <div class="ts-quick-card__desc">{{ q.desc }}</div>
                </div>
              </div>
            </div>
          </div>
          <!-- R7：运营动态（/trustspace/space/news/list?publishStatusList=PUBLISHED&pageSize=5）；近 6 月图表仍无接口 → 保留占位 -->
          <div class="ts-card">
            <div class="ts-card__title">运营动态<span class="ts-card__sub">已发布新闻 · 最近 5 条</span><el-link type="primary" :underline="false" class="opc-card-link" @click="router.push('/space-admin/space/space-news')">管理新闻 →</el-link></div>
            <ul v-if="news.length" class="ts-timeline">
              <li v-for="(n, i) in news" :key="n.newsId" :class="{ 'is-active': i === 0 }">
                <span class="ts-timeline__dot" />
                <div class="ts-timeline__body">
                  <div class="ts-timeline__title"><span v-if="n.topFlag === '1'" class="ts-tag ts-tag--warning mr-1">置顶</span>{{ n.title }}</div>
                  <div class="ts-timeline__meta">{{ n.source || '—' }} · {{ fmtTime(n.publishTime) }} · 阅读 {{ n.readCount ?? 0 }}</div>
                </div>
              </li>
            </ul>
            <div v-else class="ts-empty empty-tip">暂无已发布新闻</div>
          </div>
          <!-- U-05 / E-9：近 6 月运营概览（ts_stat_daily 按月聚合；本空间） -->
          <div class="ts-card opc-chart-card">
            <div class="ts-card__title">近 6 月运营概览<span class="ts-card__sub">{{ trendRange }}</span>
              <el-button link type="primary" class="ml-auto" :loading="trendLoading" @click="loadTrend">刷新</el-button>
            </div>
            <stat-chart :option="trendOption" :empty="!trend.length || trend.every((t) => !t.orderCount && !t.newDemands && !t.newPartners && !Number(t.orderAmount))" empty-text="近 6 月暂无统计数据" height="240px" />
          </div>
          <div v-if="ov" class="ts-card">
            <div class="ts-card__title">空间信息</div>
            <div class="ts-desc ts-desc--cols-1" style="--ts-desc-label-w: 88px">
              <div class="ts-desc__item"><div class="ts-desc__label">空间编码</div><div class="ts-desc__value">{{ ov.space.spaceCode }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">状态</div><div class="ts-desc__value"><span :class="pillClass(ov.space.status)">{{ dictLabel(ts_space_status, ov.space.status) }}</span></div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">负责人</div><div class="ts-desc__value">{{ ov.space.ownerName || '—' }} <span class="text-gray-400">{{ ov.space.ownerPhone || '' }}</span></div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">生效时间</div><div class="ts-desc__value">{{ fmtDate(ov.space.effectiveTime) }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">建设进度</div><div class="ts-desc__value"><el-progress :percentage="Math.round(((ov.space.progressCount || 0) / 3) * 100)" :stroke-width="8" /></div></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="ts-tip-bar">角色说明：子空间运营管理员可审批上下架、维护门户配置；运营专员仅可查看。成员来自平台账号体系（一期 sys_user），此处仅做空间级授权。</div>

    <!-- 空间成员管理（墨刀 009）：ts-dialog--lg + ts-table；保留「负责人」文案与「新增成员」按钮供 e2e -->
    <el-dialog v-model="memberDlg.visible" class="ts-dialog ts-dialog--lg space-member-dialog" align-center destroy-on-close @open="loadMembers">
      <template #header><span class="el-dialog__title">空间成员管理 · {{ ov?.space?.spaceName || '' }}</span></template>
      <div class="ts-filter" style="--ts-filter-cols: 3">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">姓名</label>
            <el-input v-model="mq.keyword" placeholder="按姓名搜索" clearable maxlength="30" @keyup.enter="loadMembers" @clear="loadMembers" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">角色</label>
            <el-select v-model="mq.memberRole" clearable placeholder="全部角色" @change="loadMembers">
              <el-option v-for="r in ts_member_role" :key="r.value" :label="r.label" :value="r.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">&nbsp;</label>
            <div><el-button type="primary" @click="loadMembers">查询</el-button></div>
          </div>
        </div>
      </div>
      <el-table v-loading="mLoading" :data="members" class="ts-table member-table" row-key="memberId">
        <el-table-column prop="userName" label="成员" min-width="150">
          <template #default="{ row }">
            <span class="ts-avatar ts-avatar--sm mr-2" :class="avatarClass(row.userName)">{{ (row.userName || '?').slice(0, 1) }}</span>
            <span class="ts-cell-title inline">{{ row.userName }}</span>
           <span v-if="row.owner" class="ts-tag ts-tag--warning ml-2">空间负责人</span>
          </template>
        </el-table-column>
        <el-table-column prop="deptName" label="部门" min-width="130"><template #default="{ row }">{{ row.deptName || '—' }}</template></el-table-column>
        <el-table-column prop="phone" label="手机号" width="130"><template #default="{ row }">{{ row.phone || '—' }}</template></el-table-column>
        <el-table-column prop="memberRole" label="角色" width="140">
          <template #default="{ row }"><span class="ts-tag" :class="roleTagClass(row.memberRole)">{{ dictLabel(ts_member_role, row.memberRole) }}</span></template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="90">
          <template #default="{ row }"><span :class="row.status === '0' ? 'status-pill status-pill--processing' : 'status-pill status-pill--canceled'">{{ row.status === '0' ? '正常' : '已停用' }}</span></template>
        </el-table-column>
        <el-table-column prop="joinTime" label="加入时间" width="120"><template #default="{ row }">{{ fmtDate(row.joinTime) }}</template></el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-tooltip :disabled="!row.owner" content="空间负责人不可停用 / 移除" placement="top">
              <div class="ts-ops">
                <el-button v-hasPermi="['ts:opCenter:member']" link type="primary" :disabled="row.owner || !editable" @click="handleToggle(row)">{{ row.status === '0' ? '停用' : '启用' }}</el-button>
                <el-button v-hasPermi="['ts:opCenter:member']" link type="danger" :disabled="row.owner || !editable" @click="handleRemove(row)">移除</el-button>
              </div>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <div class="ts-tip-bar mt-3">角色说明：子空间运营管理员可审批上下架、维护门户配置；运营专员仅可查看。成员来自平台账号体系（一期 sys_user），此处仅做空间级授权。</div>
      <template #footer>
        <el-button @click="memberDlg.visible = false">关闭</el-button>
        <el-button v-hasPermi="['ts:opCenter:member']" type="primary" :disabled="!editable" @click="openAdd">+ 新增成员</el-button>
      </template>
    </el-dialog>

    <!-- 回复咨询 / 订购意向 -->
    <el-dialog v-model="reply.visible" class="ts-dialog ts-dialog--sm consult-reply-dialog" align-center destroy-on-close append-to-body>
      <template #header><span class="el-dialog__title">{{ reply.row?.status === 'PENDING' ? '回复咨询 / 订购意向' : '咨询详情' }}</span></template>
      <div v-if="reply.row" class="ts-desc ts-desc--cols-1" style="--ts-desc-label-w: 80px">
        <div class="ts-desc__item"><div class="ts-desc__label">类型</div><div class="ts-desc__value"><span class="ts-tag" :class="reply.row.consultType === 'ORDER' ? 'ts-tag--warning' : 'ts-tag--grey'">{{ dictLabel(ts_consult_type, reply.row.consultType) }}</span></div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">对象</div><div class="ts-desc__value">{{ objTypeLabel(reply.row.objType) }} · {{ reply.row.objName || '—' }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">联系人</div><div class="ts-desc__value">{{ reply.row.consultName || '—' }} {{ reply.row.consultPhone || '' }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">内容</div><div class="ts-desc__value">{{ reply.row.content }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">提交时间</div><div class="ts-desc__value">{{ fmtTime(reply.row.createTime) }}</div></div>
        <div v-if="reply.row.status !== 'PENDING'" class="ts-desc__item"><div class="ts-desc__label">回复</div><div class="ts-desc__value">{{ reply.row.replyContent || '—' }}<span class="text-xs text-gray-400 ml-2">{{ fmtTime(reply.row.replyTime) }}</span></div></div>
      </div>
      <el-form v-if="reply.row?.status === 'PENDING'" ref="replyFormRef" :model="reply" :rules="replyRules" label-position="top" class="mt-3">
        <el-form-item label="回复内容" prop="content">
          <el-input v-model="reply.content" type="textarea" :rows="4" maxlength="1000" show-word-limit placeholder="跟进结果 / 联系方式说明等（≤1000 字）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reply.visible = false">{{ reply.row?.status === 'PENDING' ? '取消' : '关闭' }}</el-button>
        <el-button v-if="reply.row?.status === 'PENDING'" type="primary" :loading="reply.saving" @click="submitReply">提交回复</el-button>
      </template>
    </el-dialog>

    <!-- 新增成员 -->
    <el-dialog v-model="add.visible" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <template #header><span class="el-dialog__title">新增空间成员</span></template>
      <el-form ref="addFormRef" :model="add.form" :rules="addRules" label-position="top">
        <el-form-item label="选择用户" prop="userId">
          <el-select v-model="add.form.userId" filterable remote :remote-method="searchUsers" :loading="userLoading" placeholder="输入姓名搜索" style="width: 100%">
            <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName)" :value="u.userId" />
          </el-select>
        </el-form-item>
        <el-form-item label="成员角色" prop="memberRole">
          <el-radio-group v-model="add.form.memberRole">
            <el-radio v-for="r in ts_member_role" :key="r.value" :value="r.value">{{ r.label }}</el-radio>
          </el-radio-group>
          <div class="text-xs text-gray-400 mt-1">空间管理员将自动获得平台「管理员」角色，可审批本空间上下架申请。</div>
        </el-form-item>
        <el-form-item label="备注" prop="remark"><el-input v-model="add.form.remark" maxlength="255" show-word-limit placeholder="可选" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="add.visible = false">取消</el-button>
        <el-button type="primary" :loading="add.saving" @click="submitAdd">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="SpaceOperationCenter">
import { searchUserOptions } from '@/api/trustspace/common';
import { addSpaceMember, getOpCenterOverview, listSpaceConsults, listSpaceMembers, removeSpaceMember, replySpaceConsult, toggleSpaceMember } from '@/api/trustspace/member';
import type { MemberRole, TsOpCenterOverviewVo, TsSpaceConsultQuery, TsSpaceConsultVo, TsSpaceMemberVo } from '@/api/trustspace/member/types';
import type { PageQuery } from '@/api/trustspace/types';
import { listSpaceTemplates } from '@/api/trustspace/space';
import { listSpaceNews } from '@/api/trustspace/space/news';
import type { TsSpaceNewsVo } from '@/api/trustspace/space/news';
import { listMyTodos } from '@/api/trustspace/workbench';
import { getStatTrend } from '@/api/trustspace/stat';
import type { TsStatTrendPointVo } from '@/api/trustspace/stat/types';
import StatChart from '@/views/spaceAdmin/analysis/cockpit/components/StatChart.vue';
import { axisStyle, chartColors, wanFormatter } from '@/views/spaceAdmin/analysis/cockpit/components/chartTheme';
import type { EChartsOption } from 'echarts';
import type { TsTodoVo } from '@/api/trustspace/workbench/types';
import type { TsSpaceTemplateVo } from '@/api/trustspace/space/types';
import type { TsUserOptionVo } from '@/api/trustspace/types';
import { SpaceStatus, industryOf, pillClass } from '@/enums/trustspace';
import { useConfirmAction, usePageList } from '@/hooks/trustspace';
import { checkPermi } from '@/utils/permission';
import { useSpaceStore } from '@/store/modules/space';
import { fmtDate, fmtTime, fmtUser } from '@/utils/trustspace/format';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_space_status, ts_member_role, ts_consult_type, ts_consult_status } = toRefs<any>(proxy?.useDict('ts_space_status', 'ts_member_role', 'ts_consult_type', 'ts_consult_status'));
const dictLabel = (dict: DictDataOption[] | undefined, v?: string | null) => dict?.find((o) => o.value === v)?.label ?? v ?? '—';
const router = useRouter();
const spaceStore = useSpaceStore();
const { run } = useConfirmAction();

const loading = ref(false);
const ov = ref<TsOpCenterOverviewVo | null>(null);
const tab = ref(checkPermi(['ts:opCenter:consult']) ? 'consults' : 'templates');
const memberDlg = reactive({ visible: false });
/** 空间运营快捷入口（墨刀 010 右侧 6 格；只做路由跳转） */
const quickLinks = [
  { title: '上架审批', desc: '审核本空间上下架申请（已并入上架管理）', to: '/space-admin/shelf/manage' },
  { title: '上架管理', desc: '在架资源 / 产品维护', to: '/space-admin/shelf/manage' },
  { title: '门户配置', desc: '标题 / Banner / 栏目 / 推荐', to: '/space-admin/space/portal-config' },
  { title: '空间总览', desc: '子空间建设进度一览', to: '/space-admin/space/overview' },
  { title: '生态伙伴', desc: '入驻伙伴与能力目录', to: '/space-admin/eco/partner' },
  { title: '我的工作台', desc: '待办 / 消息 / 快捷操作', to: '/space-admin/workbench' }
];
/** 成员首字头像（积木 ts-avatar v3.1）：按姓名哈希取 默认 / is-success / is-warning 三档（仅视觉） */
const AVATAR_CLASSES = ['', 'is-success', 'is-warning'];
const avatarClass = (name?: string) => AVATAR_CLASSES[(name || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_CLASSES.length];

// ---------------------------------------------------------------- R7：待我审批 / 运营动态（仅读接口；失败不阻断页面）
const todos = ref<TsTodoVo[]>([]);
const todoLoading = ref(false);
const news = ref<TsSpaceNewsVo[]>([]);
const canEnterTodo = (t: TsTodoVo) => !!t.routePath && (!t.perms || checkPermi([t.perms]));
const enterTodo = (t: TsTodoVo) => { if (canEnterTodo(t)) router.push(t.routePath as string); };
const loadAside = async () => {
  todoLoading.value = true;
  try {
    const [t, n] = await Promise.all([
      listMyTodos({ endType: 'SPACE', spaceId: spaceStore.currentSpaceId || undefined, limit: 5 }).then((r) => r.data || []).catch(() => []),
      listSpaceNews({ pageNum: 1, pageSize: 5, publishStatusList: ['PUBLISHED'] }).then((r) => r.rows || []).catch(() => [])
    ]);
    todos.value = t.slice(0, 5);
    news.value = n;
  } finally {
    todoLoading.value = false;
  }
};
// ---------------------------------------------------------------- U-05 / E-9：近 6 月运营概览（月粒度）
const trend = ref<TsStatTrendPointVo[]>([]);
const trendLoading = ref(false);
const pad2 = (n: number) => String(n).padStart(2, '0');
const trendStart = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-01`; };
const trendEnd = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const trendRange = computed(() => `${trendStart().slice(0, 7)} ~ ${trendEnd().slice(0, 7)}`);
const loadTrend = async () => {
  trendLoading.value = true;
  try {
    trend.value = (await getStatTrend({ spaceId: spaceStore.currentSpaceId || undefined, period: 'CUSTOM', start: trendStart(), end: trendEnd(), granularity: 'MONTH' })).data || [];
  } catch {
    trend.value = [];
  } finally {
    trendLoading.value = false;
  }
};
const trendOption = computed<EChartsOption>(() => {
  const c = chartColors();
  const ax = axisStyle();
  const labels = trend.value.map((t) => (t.label || String(t.date || '')).slice(0, 7));
  return {
    color: [c.primary, c.success, c.warning, c.danger],
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { top: 0, right: 0, itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 12 } },
    grid: { left: 8, right: 8, top: 32, bottom: 0, containLabel: true },
    xAxis: { type: 'category', data: labels, ...ax },
    yAxis: [
      { type: 'value', name: '数量', minInterval: 1, ...ax },
      { type: 'value', name: '成交额(元)', ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => wanFormatter(v) }, splitLine: { show: false } }
    ],
    series: [
      { name: '订单量', type: 'bar', barMaxWidth: 22, data: trend.value.map((t) => t.orderCount || 0) },
      { name: '新增需求', type: 'bar', barMaxWidth: 22, data: trend.value.map((t) => t.newDemands || 0) },
      { name: '新增伙伴', type: 'bar', barMaxWidth: 22, data: trend.value.map((t) => t.newPartners || 0) },
      { name: '成交额', type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 6, data: trend.value.map((t) => Number(t.orderAmount || 0)) }
    ]
  } as EChartsOption;
});
const editable = computed(() => ov.value?.space?.status === SpaceStatus.EFFECTIVE);

const cards = computed(() => {
  const o = ov.value;
  if (!o) return [];
  return [
    { key: 'member', label: '空间成员', value: o.memberCount, unit: '人', hint: '正常状态成员', to: '' },
    { key: 'resource', label: '在架资源', value: o.resourceCount, unit: '项', hint: '数据资源', to: '/space-admin/shelf/manage?objType=RESOURCE' },
    { key: 'product', label: '在架产品', value: o.productCount, unit: '项', hint: '数据产品', to: '/space-admin/shelf/manage?objType=PRODUCT' },
    { key: 'partner', label: '生态伙伴', value: o.partnerCount, unit: '家', hint: '合作中', to: '/space-admin/eco/partner' },
    { key: 'demand', label: '需求', value: o.demandCount, unit: '条', hint: '非草稿需求', to: '/space-admin/demand/pool' },
    { key: 'pendingShelf', label: '待审批上架', value: o.pendingShelfCount, unit: '条', hint: '资源 / 产品 / 需求', to: '/space-admin/shelf/manage' },
    { key: 'todo', label: '我的待办', value: o.pendingTodoCount, unit: '条', hint: '本空间', to: '/space-admin/workbench' }
  ];
});

const loadOverview = async () => {
  if (!spaceStore.currentSpaceId) return;
  loading.value = true;
  try {
    ov.value = (await getOpCenterOverview(spaceStore.currentSpaceId)).data;
  } finally {
    loading.value = false;
  }
};

// ---------------------------------------------------------------- 成员
const members = ref<TsSpaceMemberVo[]>([]);
const mLoading = ref(false);
const mq = reactive<{ keyword: string; memberRole: MemberRole | '' }>({ keyword: '', memberRole: '' });
const loadMembers = async () => {
  if (!spaceStore.currentSpaceId) return;
  mLoading.value = true;
  try {
    members.value = (await listSpaceMembers({ spaceId: spaceStore.currentSpaceId, keyword: mq.keyword || undefined, memberRole: mq.memberRole || undefined })).data || [];
  } finally {
    mLoading.value = false;
  }
};
const roleTagClass = (r: MemberRole) => (r === 'SPACE_ADMIN' ? 'ts-tag--danger' : r === 'OPERATOR' ? '' : 'ts-tag--grey');
const refreshAll = async () => { await Promise.all([loadOverview(), loadMembers(), loadConsultPending(), tab.value === 'consults' ? cLoad() : Promise.resolve()]); };

const handleToggle = (row: TsSpaceMemberVo) => {
  const enable = row.status !== '0';
  run({ message: `确认${enable ? '启用' : '停用'}成员「${row.userName}」？${enable ? '' : '停用后该用户将不可见本空间。'}`, successText: enable ? '已启用' : '已停用' },
    () => toggleSpaceMember(row.memberId, enable), refreshAll);
};
const handleRemove = (row: TsSpaceMemberVo) => {
  run({ message: `确认移除成员「${row.userName}」？移除后该用户将不可见本空间。`, type: 'error', successText: '已移除', confirmButtonText: '移除' },
    () => removeSpaceMember(row.memberId), refreshAll);
};

const addFormRef = ref<FormInstance>();
const add = reactive<{ visible: boolean; saving: boolean; form: { userId?: number | string; memberRole: MemberRole; remark: string } }>({
  visible: false, saving: false, form: { userId: undefined, memberRole: 'OPERATOR', remark: '' }
});
const addRules: FormRules = {
  userId: [{ required: true, message: '请选择用户', trigger: 'change' }],
  memberRole: [{ required: true, message: '请选择成员角色', trigger: 'change' }]
};
const userOptions = ref<TsUserOptionVo[]>([]);
const userLoading = ref(false);
const searchUsers = async (kw: string) => {
  userLoading.value = true;
  try {
    userOptions.value = (await searchUserOptions({ keyword: kw, limit: 20 })).data || [];
  } finally {
    userLoading.value = false;
  }
};
const openAdd = () => {
  add.form = { userId: undefined, memberRole: 'OPERATOR', remark: '' };
  userOptions.value = [];
  add.visible = true;
  searchUsers('');
};
const submitAdd = async () => {
  await addFormRef.value?.validate();
  add.saving = true;
  try {
    await addSpaceMember({ spaceId: spaceStore.currentSpaceId, userId: add.form.userId!, memberRole: add.form.memberRole, remark: add.form.remark || undefined });
    ElMessage.success('成员已添加');
    add.visible = false;
    await refreshAll();
  } finally {
    add.saving = false;
  }
};

// ---------------------------------------------------------------- 咨询 / 订购意向（R5）
const OBJ_TYPE_LABEL: Record<string, string> = { PRODUCT: '产品', RESOURCE: '资源', DEMAND: '需求', PARTNER: '数商' };
const objTypeLabel = (t?: string) => (t ? OBJ_TYPE_LABEL[t] || t : '');
const { loading: cLoading, rows: cRows, total: cTotal, pageNum: cPageNum, pageSize: cPageSize, query: cq, load: cLoad, search: cSearch, reset: cReset, onSortChange: cSort } =
  usePageList<TsSpaceConsultQuery & PageQuery, TsSpaceConsultVo>({
    fetcher: (q) => listSpaceConsults({ ...q, spaceId: spaceStore.currentSpaceId || undefined }),
    initialQuery: () => ({ consultType: '', status: '', keyword: '' }) as any,
    sortable: ['createTime', 'replyTime', 'status'],
    immediate: false
  });
const cPending = ref(0);
const loadConsultPending = async () => {
  if (!spaceStore.currentSpaceId || !checkPermi(['ts:opCenter:consult'])) { cPending.value = 0; return; }
  try {
    const res: any = await listSpaceConsults({ pageNum: 1, pageSize: 1, status: 'PENDING', spaceId: spaceStore.currentSpaceId });
    cPending.value = res.total || 0;
  } catch { cPending.value = 0; }
};
const replyFormRef = ref<FormInstance>();
const reply = reactive<{ visible: boolean; saving: boolean; row: TsSpaceConsultVo | null; content: string }>({ visible: false, saving: false, row: null, content: '' });
const replyRules: FormRules = { content: [{ required: true, message: '请填写回复内容', trigger: 'blur' }, { max: 1000, message: '回复 ≤1000 字', trigger: 'blur' }] };
const openReply = (row: TsSpaceConsultVo) => { reply.row = row; reply.content = ''; reply.visible = true; };
const submitReply = async () => {
  await replyFormRef.value?.validate();
  if (!reply.row) return;
  reply.saving = true;
  try {
    await replySpaceConsult(reply.row.consultId, reply.content.trim());
    ElMessage.success('已回复');
    reply.visible = false;
    await Promise.all([cLoad(), loadConsultPending()]);
  } finally {
    reply.saving = false;
  }
};
watch(tab, (t) => { if (t === 'consults' && !cRows.value.length) cLoad(); }, { immediate: true });

// ---------------------------------------------------------------- 模板 / 切换 / 门户
const templates = ref<TsSpaceTemplateVo[]>([]);
const parseColumns = (json?: string): string[] => {
  if (!json) return [];
  try {
    const arr = JSON.parse(json);
    return Array.isArray(arr) ? arr.map((c: any) => c?.name || c?.label || c?.code).filter(Boolean) : [];
  } catch {
    return [];
  }
};
const onSwitch = (id: string) => { spaceStore.setCurrentSpace(id); };
const openPortal = () => { if (ov.value?.space?.portalUrl) window.open(ov.value.space.portalUrl, '_blank'); };

watch(() => spaceStore.currentSpaceId, () => Promise.all([refreshAll(), loadAside(), loadTrend()]));

onMounted(async () => {
  templates.value = (await listSpaceTemplates()).data || [];
  await Promise.all([refreshAll(), loadAside(), loadTrend()]);
});
</script>

<style lang="scss" scoped>
.opc-title-space { color: var(--el-color-primary); }
.opc-body { display: flex; flex-direction: column; gap: 16px; }
.opc-aside { display: flex; flex-direction: column; gap: 16px; }
.opc-switch__menu {
  min-width: 220px;
  .is-current { color: var(--el-color-primary); font-weight: 600; }
}
.opc-switch__name { flex: 1; }
.opc-switch__status { margin-left: 16px; font-size: 12px; color: var(--el-text-color-secondary); }
/* R7 积木回收：quick-card → ts-quick-card、member-avatar → ts-avatar（v3.1）；仅保留 2 列网格（无对应积木 ts-quick-grid） */
.quick-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.ts-card__sub { margin-left: 8px; font-size: 12px; font-weight: 400; color: var(--el-text-color-secondary); }
.opc-card-link { float: right; font-size: 12px; }
.opc-todo-card .ts-table { margin-top: 4px; }
.ts-cell-title.inline { display: inline; }
.obj-card--current { box-shadow: 0 0 0 2px var(--el-color-success) inset; }
</style>
