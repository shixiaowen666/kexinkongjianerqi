<!--
  标题：      ecoAdmin/demand/library/detail.vue
  功能：      需求详情弹窗：基本信息 / 联系方式（明文留痕）/ 页签：跟进记录（添加跟进弹窗）· 需求匹配（两栏：资源 / 产品 / 方案 + 推荐服务商，发起咨询 + 引用方案）· 认领记录 · 关联方案 · 附件
              底部操作：编辑 / 关闭需求 / 认领 / 释放 / 发布到需求超市 / 撤回发布 / 转为线索。
  说明：      数据来源 GET /trustspace/demand/{id}；按钮显隐由后端 can* 标志 + v-hasPermi 双重控制；状态值用枚举，文案走字典。
              【阶段 2 UI】墨刀 056_P02-I02-需求详情（ts-dialog--lg + ts-desc + 跟进 el-timeline + 底部动作钮）、057_102-01-需求匹配（ts-two-col：左 当前需求 + 三张匹配卡、
              右 推荐生态服务商；底部「匹配结果输出」卡 + ts-tip-bar 设计说明；匹配页签时弹窗放大到 --xl）、058 发起咨询（ts-dialog--md）、059 转为线索（ts-dialog--md.to-clue-dialog：
              ts-desc 两列 + 可靠度初评 + ts-tip-bar「转化后需求状态将标记为…」+「取消 ｜ 确认转化」）、060 需求跟进（ts-dialog--md）、062 发布到需求超市（ts-dialog--sm）。
              保留 .ref-solutions（e2e）；弹层由 el-drawer 改 el-dialog，e2e 同步改为 .demand-detail-dialog / .el-dialog__footer。
  当前版本：   3.1
  创建信息：   AI研发（W4） 2026-12-11
  修改记录：
    - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
    - 2026-12-14：R9 UA-61：释放 / 关闭原因 prompt 加 ts-msgbox--reason
    - 2026-12-13：UI 改版 R6：抽屉 → 居中弹窗；匹配页签改两栏卡片；跟进 / 咨询 / 转线索 / 发布改 ts-dialog 范式；el-descriptions → ts-desc；el-tag → ts-tag
    - 2026-12-13：R7：F-13「发布到需求超市」只凭后端 canPublish；F-12 认领 / 跟进按钮只凭后端 canClaim / canFollow（未发布提示条）；F-17 已转化提示条；
                  积木回收 v3.1：ts-dialog__head(-tags) / ts-timeline / ts-match-card / ts-tag-cloud / ts-file-card，删除同义本地样式
-->
<template>
  <el-dialog
    :model-value="modelValue"
    class="ts-dialog demand-detail-dialog"
    :class="tab === 'match' ? 'ts-dialog--xl' : 'ts-dialog--lg'"
    align-center
    destroy-on-close
    append-to-body
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header>
      <!-- 积木 v3.1：ts-dialog__head（标题 + 右侧标签）；保留 .dlg-head-tags 语义类 -->
      <div class="ts-dialog__head">
        <b class="ts-dialog__head-title">需求详情<span v-if="d" class="text-gray-400 font-normal"> · {{ d.demandNo }}</span></b>
       <span v-if="d" class="ts-dialog__head-tags dlg-head-tags">
          <span :class="pillClass(d.demandStatus)">{{ dictLabel(ts_demand_status, d.demandStatus) }}</span>
          <span class="ts-tag" :class="urgencyClass(d.urgency)">{{ dictLabel(ts_urgency, d.urgency) }}</span>
        </span>
      </div>
    </template>

    <div v-loading="loading" class="demand-detail-dialog__body">
      <template v-if="d">
        <!-- F-17：已转化提示条（需求已移出默认列表，详情保留跳转） -->
        <div v-if="d.clueId" class="ts-tip-bar mb-3">已转化 → 线索 <el-link type="primary" :underline="false" @click="goClue">{{ d.clueNo || d.clueId }}</el-link>，后续在商机管理中推进；该需求已移入需求库「已转化」页签。</div>
        <div v-if="d.demandStatus === 'CLOSED'" class="ts-tip-bar ts-tip-bar--plain mb-3">已关闭：{{ d.closeReason || '—' }}</div>
        <div v-else-if="d.shelfStatus === 'AUDITING'" class="ts-tip-bar ts-tip-bar--warning mb-3">已发布到需求超市，等待空间管理员审核。</div>
        <div v-else-if="d.shelfAuditStatus === 'REJECTED' && d.shelfStatus === 'OFF'" class="ts-tip-bar ts-tip-bar--warning mb-3">需求超市发布被驳回：{{ d.shelfAuditRemark || '—' }}，可修改后重新发布。</div>
        <div v-else-if="!d.shelfStatus && d.demandStatus === 'UNCLAIMED'" class="ts-tip-bar ts-tip-bar--plain mb-3">尚未发布到需求超市：仅录入人可见；发布并经空间管理员审核通过后方可被认领。</div>

        <div class="ts-desc">
          <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">需求名称</div><div class="ts-desc__value"><b>{{ d.demandName }}</b></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">提出方</div><div class="ts-desc__value">{{ d.proposerName }} <span class="ts-tag ts-tag--grey ml-1">{{ dictLabel(ts_proposer_type, d.proposerType) }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">来源</div><div class="ts-desc__value">{{ dictLabel(ts_demand_source, d.demandSource) }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">行业</div><div class="ts-desc__value">{{ industryOf(d.industryCode)?.name || d.industryCode || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">需求类型</div><div class="ts-desc__value">{{ dictLabel(ts_demand_type, d.demandType) }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">预期价值</div><div class="ts-desc__value">{{ fmtAmount(d.expectedValue) }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">预算区间</div><div class="ts-desc__value">{{ budgetText }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">期望完成</div><div class="ts-desc__value">{{ d.expectedDate || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">归属部门</div><div class="ts-desc__value">{{ d.ownerDeptName || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">认领人</div><div class="ts-desc__value">{{ d.claimUserName ? fmtUser(d.claimUserName, d.claimDeptName) : '未认领' }}<span v-if="d.claimTime" class="text-gray-400 ml-1">{{ fmtTime(d.claimTime) }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">跟进</div><div class="ts-desc__value">{{ d.followCount || 0 }} 次 · 最近 {{ fmtTime(d.lastFollowTime) }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">联系人</div><div class="ts-desc__value">{{ d.contactName || '—' }}</div></div>
          <div class="ts-desc__item">
            <div class="ts-desc__label">联系电话</div>
            <div class="ts-desc__value">
              <span>{{ plainPhone || d.contactPhone || '—' }}</span>
              <el-button v-if="d.contactPhone && !plainPhone" link type="primary" size="small" class="ml-2" @click="viewPhone">查看明文</el-button>
            </div>
          </div>
          <div class="ts-desc__item"><div class="ts-desc__label">需求超市</div><div class="ts-desc__value"><span v-if="d.shelfStatus" :class="pillClass(d.shelfStatus)">{{ shelfLabel(d.shelfStatus) }}</span><span v-else>未发布</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">已转线索</div><div class="ts-desc__value"><el-link v-if="d.clueNo" type="primary" :underline="false" @click="goClue">{{ d.clueNo }}</el-link><span v-else>—</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">录入人 / 时间</div><div class="ts-desc__value">{{ d.createByName || '—' }} · {{ fmtTime(d.createTime) }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">标签</div><div class="ts-desc__value"><div v-if="tags.length" class="ts-tag-cloud"><span v-for="t in tags" :key="t" class="ts-tag ts-tag--grey">{{ t }}</span></div><span v-else>—</span></div></div>
          <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">需求描述</div><div class="ts-desc__value pre-wrap">{{ d.description || '—' }}</div></div>
        </div>

        <el-tabs v-model="tab" class="detail-tabs">
          <!-- 跟进 -->
          <el-tab-pane name="follow"><template #label>跟进记录<span v-if="d.follows?.length" class="ts-tabs__count">{{ d.follows?.length }}</span></template>
            <div class="tab-head">
              <span class="ts-card__sub">按时间倒序；系统留痕（认领 / 释放 / 发布）灰点显示</span>
              <el-button v-if="d.canFollow" v-hasPermi="['ts:demand:follow']" type="primary" @click="followDlg.visible = true">添加跟进</el-button>
            </div>
            <div v-if="!d.follows?.length" class="ts-empty">暂无跟进记录</div>
            <!-- 积木 v3.1：ul.ts-timeline（el-timeline → 纯样式时间线；人工跟进 is-active，系统留痕灰点） -->
            <ul v-else class="ts-timeline">
              <li v-for="f in d.follows" :key="f.followId" :class="timelineClass(f.followType)">
                <span class="ts-timeline__dot" />
                <div class="ts-timeline__body">
                  <div class="ts-timeline__title flex items-center gap-2">
                    <!-- 跟进方式：后端按 FollowTypeEnum 回填 followTypeName（含字典外的 CONSULT / SYSTEM），字典 ts_follow_type 兜底 -->
                    <span class="ts-tag follow-type" :class="followTagClass(f.followType)">{{ f.followTypeName || dictLabel(ts_follow_type, f.followType) }}</span>
                    <b>{{ f.followUserName || '系统' }}</b>
                  </div>
                  <div class="ts-timeline__meta">{{ fmtTime(f.followTime) }}<template v-if="f.nextTime"> · 下次：{{ fmtTime(f.nextTime) }}</template></div>
                  <div class="ts-timeline__text">{{ f.content }}</div>
                </div>
              </li>
            </ul>
          </el-tab-pane>

          <!-- 匹配（墨刀 057：两栏） -->
          <el-tab-pane name="match">
            <template #label>需求匹配<span v-if="matchResults.length" class="ts-tabs__count">{{ matchResults.length }}</span></template>
            <div class="tab-head">
              <span class="ts-card__sub">对需求进行智能匹配推荐：推荐平台上现有的数据资源、数据产品、场景解决方案与生态服务商<span v-if="d.lastMatch">；上次 {{ d.lastMatch.matchUserName || '—' }} {{ fmtTime(d.lastMatch.matchTime) }}</span></span>
              <el-button v-hasPermi="['ts:demand:match']" type="primary" :loading="matching" :disabled="d.demandStatus === 'DRAFT'" @click="doMatch">{{ d.lastMatch ? '重新匹配' : '开始匹配' }}</el-button>
            </div>
            <div class="ts-two-col match-cols">
              <div class="match-main">
                <!-- 积木 v3.1：ts-match-card（紧凑卡，__head/__title）；保留 .match-card 语义类供 e2e 定位 -->
                <div class="ts-match-card match-card">
                  <div class="ts-match-card__head"><span class="ts-match-card__title">当前需求</span></div>
                  <div class="ts-desc ts-desc--cols-1">
                    <div class="ts-desc__item"><div class="ts-desc__label">需求名称</div><div class="ts-desc__value">{{ d.demandName }}</div></div>
                    <div class="ts-desc__item"><div class="ts-desc__label">行业</div><div class="ts-desc__value">{{ industryOf(d.industryCode)?.name || '—' }}</div></div>
                    <div class="ts-desc__item"><div class="ts-desc__label">需求描述</div><div class="ts-desc__value ellipsis-2">{{ d.description || '—' }}</div></div>
                  </div>
                </div>
                <div v-for="g in LEFT_GROUPS" :key="g.type" class="ts-match-card match-card" :class="{ 'is-checked': selected[g.type]?.length }">
                  <div class="ts-match-card__head"><span class="ts-match-card__title">{{ g.label }}</span><span class="ts-match-card__score">{{ groupItems(g.type).length }} 项</span></div>
                  <div v-if="!groupItems(g.type).length" class="ts-empty match-empty">{{ d.lastMatch ? '暂无匹配结果' : '尚未匹配，点击右上「开始匹配」' }}</div>
                  <el-table v-else :data="groupItems(g.type)" class="ts-table" size="small" @selection-change="(rows: TsMatchResultVo[]) => onSelect(g.type, rows)">
                    <el-table-column type="selection" width="36" />
                    <el-table-column :label="g.col" min-width="200">
                      <template #default="{ row }"><span class="ts-cell-title">{{ row.objName }}</span><span class="ts-cell-sub">{{ row.subTitle || '' }}<template v-if="row.reasons?.length"> · {{ row.reasons.join(' ') }}</template></span></template>
                    </el-table-column>
                    <el-table-column label="相似度" width="180">
                      <template #default="{ row }"><div class="score"><el-progress :percentage="Math.min(100, row.score)" :stroke-width="8" :show-text="false" class="flex-1" /><span>{{ Math.min(100, row.score) }}%</span></div></template>
                    </el-table-column>
                    <el-table-column label="操作" width="100">
                      <template #default="{ row }">
                        <div class="ts-ops">
                          <el-button v-if="row.objType === 'SOLUTION'" v-hasPermi="['ts:solution:reference']" link type="primary" @click="doReference(row)">引用方案</el-button>
                          <el-button v-else v-hasPermi="['ts:demand:consult']" link type="primary" :disabled="!d.canFollow" @click="openConsult(row)">发起咨询</el-button>
                        </div>
                      </template>
                    </el-table-column>
                  </el-table>
                </div>
              </div>
              <div class="ts-match-card match-card" :class="{ 'is-checked': selected.PARTNER?.length }">
                <div class="ts-match-card__head"><span class="ts-match-card__title">推荐生态服务商</span><span class="ts-match-card__score">{{ groupItems('PARTNER').length }} 家</span></div>
                <div v-if="!groupItems('PARTNER').length" class="ts-empty match-empty">{{ d.lastMatch ? '暂无推荐服务商' : '尚未匹配' }}</div>
                <el-table v-else :data="groupItems('PARTNER')" class="ts-table" size="small" @selection-change="(rows: TsMatchResultVo[]) => onSelect('PARTNER', rows)">
                  <el-table-column type="selection" width="36" />
                  <el-table-column label="服务商 / 能力" min-width="160">
                    <template #default="{ row }"><span class="ts-cell-title">{{ row.objName }}</span><span class="ts-cell-sub">{{ row.subTitle || row.reasons?.join(' ') || '' }}</span></template>
                  </el-table-column>
                  <el-table-column label="匹配" width="120">
                    <template #default="{ row }"><div class="score"><el-progress :percentage="Math.min(100, row.score)" :stroke-width="8" :show-text="false" class="flex-1" /><span>{{ Math.min(100, row.score) }}%</span></div></template>
                  </el-table-column>
                  <el-table-column label="操作" width="60">
                    <template #default="{ row }"><div class="ts-ops"><el-button v-hasPermi="['ts:demand:consult']" link type="primary" :disabled="!d.canFollow" @click="openConsult(row)">咨询</el-button></div></template>
                  </el-table-column>
                </el-table>
              </div>
            </div>
            <div class="ts-match-card match-card match-output">
              <div class="ts-match-card__head"><span class="ts-match-card__title">匹配结果输出</span><span class="ts-match-card__score">已选 {{ selectedCount }} 项{{ selectedSummary }}</span></div>
              <div class="match-output__btns">
                <el-button type="primary" disabled title="推荐清单导出由二期后续迭代提供">生成推荐清单（发给客户）</el-button>
                <el-button v-hasPermi="['ts:demand:consult']" :disabled="!selectedCount || !d.canFollow" @click="openConsult(firstSelected())">一键发起咨询</el-button>
                <el-button v-if="d.canToClue" v-hasPermi="['ts:demand:toClue']" @click="openToClue">转为商机线索</el-button>
              </div>
            </div>
            <div class="ts-tip-bar ts-tip-bar--dev">设计说明：一期实现「标签匹配 + 行业过滤」规则引擎（行业一致 +40 · 标签命中每个 +15 · 类型匹配 +20 · 预算区间 +10 · 近 90 天成交 +15；每类 Top10），无需引入推荐算法。</div>
          </el-tab-pane>

          <!-- 认领记录 -->
          <el-tab-pane name="claims"><template #label>认领记录<span v-if="d.claims?.length" class="ts-tabs__count">{{ d.claims?.length }}</span></template>
            <div v-if="!d.claims?.length" class="ts-empty">暂无认领记录</div>
            <el-table v-else :data="d.claims" class="ts-table" size="small">
              <el-table-column prop="claimUserName" label="认领人" width="120" />
              <el-table-column prop="claimDeptName" label="认领部门" width="150" />
              <el-table-column label="认领时间" width="160"><template #default="{ row }">{{ fmtTime(row.claimTime) }}</template></el-table-column>
              <el-table-column label="释放时间" width="160"><template #default="{ row }">{{ fmtTime(row.releaseTime) }}</template></el-table-column>
              <el-table-column prop="releaseReason" label="跟进说明 / 释放原因" min-width="160" show-overflow-tooltip />
            </el-table>
          </el-tab-pane>

          <!-- 关联方案（W3 方案库「引用方案到需求」） -->
          <el-tab-pane name="solutions">
            <template #label>关联方案<span v-if="d.refSolutions?.length" class="ts-tabs__count">{{ d.refSolutions.length }}</span></template>
            <div v-if="!d.refSolutions?.length" class="ts-empty">暂无关联方案；可在「需求匹配」中对方案点「引用方案」</div>
            <el-table v-else :data="d.refSolutions" class="ts-table ref-solutions" size="small">
              <el-table-column prop="solutionNo" label="方案编号" width="170" />
              <el-table-column label="方案名称" min-width="220">
                <template #default="{ row }"><span class="ts-cell-title">{{ row.solutionName || '（方案已删除）' }}</span><span class="ts-cell-sub truncate">{{ row.sceneSummary }}</span></template>
              </el-table-column>
              <el-table-column prop="industryName" label="行业" width="90" />
              <el-table-column prop="ownerName" label="方案负责人" width="110" />
              <el-table-column prop="refUserName" label="引用人" width="110" />
              <el-table-column label="引用时间" width="160"><template #default="{ row }">{{ fmtTime(row.refTime) }}</template></el-table-column>
            </el-table>
          </el-tab-pane>

          <!-- 附件 -->
          <el-tab-pane name="files"><template #label>附件<span v-if="d.attachments?.length" class="ts-tabs__count">{{ d.attachments?.length }}</span></template>
            <div v-if="!d.attachments?.length" class="ts-file-card is-empty">暂无附件</div>
            <!-- 积木 v3.1：ts-file-card（虚线附件卡） -->
            <div v-else class="files">
              <div v-for="a in d.attachments" :key="a.attachmentId" class="ts-file-card">
                <el-icon class="ts-file-card__icon"><Document /></el-icon>
                <div class="ts-file-card__body">
                  <div class="ts-file-card__name">{{ a.fileName }}</div>
                  <div class="ts-file-card__meta">{{ a.fileSize ? fmtSize(a.fileSize) : '需求材料' }}</div>
                </div>
                <div class="ts-file-card__ops"><a v-if="a.url" :href="a.url" target="_blank" rel="noopener" class="ts-link">下载</a></div>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </template>
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">关闭</el-button>
      <template v-if="d">
        <el-button v-if="d.canEdit" v-hasPermi="['ts:demand:edit']" @click="emit('edit', d.demandId)">编辑</el-button>
        <el-button v-if="d.canRelease" v-hasPermi="['ts:demandMarket:release']" @click="doRelease">释放认领</el-button>
        <el-button v-if="d.canWithdrawPublish" v-hasPermi="['ts:demand:publish']" @click="doWithdrawPublish">撤回发布</el-button>
        <el-button v-if="d.canClose" v-hasPermi="['ts:demand:close']" type="danger" @click="doClose" plain>关闭需求</el-button>
        <el-button v-if="d.canClaim" v-hasPermi="['ts:demandMarket:claim']" type="primary" @click="doClaim">认领</el-button>
        <!-- F-13：仅凭后端 canPublish（shelf ON / AUDITING 时后端恒为 false） -->
        <el-button v-if="d.canPublish" v-hasPermi="['ts:demand:publish']" type="primary" @click="publish.visible = true">发布到需求超市</el-button>
        <el-button v-if="d.canToClue" v-hasPermi="['ts:demand:toClue']" type="primary" @click="openToClue">转为线索</el-button>
      </template>
    </template>

    <!-- 需求跟进（墨刀 060） -->
    <el-dialog v-model="followDlg.visible" class="ts-dialog ts-dialog--md demand-follow-dialog" align-center append-to-body destroy-on-close>
      <template #header><span class="el-dialog__title">需求跟进<span class="text-gray-400 font-normal"> · {{ d?.demandNo }}</span></span></template>
      <template v-if="d">
        <div class="ts-desc">
          <div class="ts-desc__item"><div class="ts-desc__label">需求名称</div><div class="ts-desc__value">{{ d.demandName }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">当前状态</div><div class="ts-desc__value"><span :class="pillClass(d.demandStatus)">{{ dictLabel(ts_demand_status, d.demandStatus) }}</span></div></div>
          <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">负责人</div><div class="ts-desc__value">{{ d.claimUserName || '—' }}<span v-if="d.claimDeptName" class="text-gray-400">（{{ d.claimDeptName }}）</span></div></div>
        </div>
        <el-form :model="follow" label-position="top" class="mt-3">
          <el-row :gutter="16">
            <el-col :span="12"><el-form-item label="跟进方式" required><el-select v-model="follow.followType"><el-option v-for="d2 in ts_follow_type" :key="d2.value" :label="d2.label" :value="d2.value" /></el-select></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="下次跟进时间"><el-date-picker v-model="follow.nextTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" placeholder="选填" /></el-form-item></el-col>
            <el-col :span="24"><el-form-item label="跟进内容" required><el-input v-model="follow.content" type="textarea" :rows="3" maxlength="1000" show-word-limit placeholder="本次沟通要点、客户反馈、待办事项…" @keyup.ctrl.enter="doFollow" /></el-form-item></el-col>
          </el-row>
        </el-form>
        <div class="ts-section-title">历史跟进记录</div>
        <div v-if="!d.follows?.length" class="ts-empty" style="padding: 12px 0">暂无</div>
        <ul v-else class="ts-timeline history">
          <li v-for="f in d.follows.slice(0, 5)" :key="f.followId" :class="timelineClass(f.followType)">
            <span class="ts-timeline__dot" />
            <div class="ts-timeline__body">
              <div class="ts-timeline__meta">{{ fmtTime(f.followTime) }} · {{ f.followUserName || '系统' }} · {{ f.followTypeName || dictLabel(ts_follow_type, f.followType) }}</div>
              <div class="ts-timeline__text">{{ f.content }}</div>
            </div>
          </li>
        </ul>
      </template>
      <template #footer>
        <el-button @click="followDlg.visible = false">取消</el-button>
        <el-button type="primary" :loading="follow.saving" @click="doFollow">保存跟进记录</el-button>
      </template>
    </el-dialog>

    <!-- 一键发起咨询（墨刀 058） -->
    <el-dialog v-model="consult.visible" class="ts-dialog ts-dialog--md demand-consult-dialog" align-center append-to-body destroy-on-close>
      <template #header><span class="el-dialog__title">一键发起咨询</span></template>
      <el-form label-position="top">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="咨询对象" required><el-input :model-value="consult.target ? `${consult.target.objName}（${groupLabel(consult.target.objType)}）` : ''" readonly /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="关联需求" required><el-input :model-value="d?.demandName" readonly /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="咨询说明" required><el-input v-model="consult.content" type="textarea" :rows="4" maxlength="800" show-word-limit placeholder="说明需要支撑的内容：方案边界、交付要求…" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="consult.visible = false">取消</el-button>
        <el-button type="primary" :loading="consult.saving" @click="doConsult">发送咨询</el-button>
      </template>
    </el-dialog>

    <!-- 发布到需求超市（墨刀 062） -->
    <el-dialog v-model="publish.visible" class="ts-dialog ts-dialog--sm demand-publish-dialog" align-center append-to-body destroy-on-close>
      <template #header><span class="el-dialog__title">发布到需求超市<span class="text-gray-400 font-normal"> · {{ d?.demandNo }}</span></span></template>
      <template v-if="d">
        <div class="ts-desc">
          <div class="ts-desc__item"><div class="ts-desc__label">需求名称</div><div class="ts-desc__value">{{ d.demandName }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">所属行业</div><div class="ts-desc__value">{{ industryOf(d.industryCode)?.name || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">紧急程度</div><div class="ts-desc__value"><span class="ts-tag" :class="urgencyClass(d.urgency)">{{ dictLabel(ts_urgency, d.urgency) }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">需求类型</div><div class="ts-desc__value">{{ dictLabel(ts_demand_type, d.demandType) }}</div></div>
        </div>
        <el-form :model="publish" label-position="top" class="mt-3">
          <el-form-item label="发布有效期" required><el-date-picker v-model="publish.validUntil" type="date" value-format="YYYY-MM-DD" style="width: 100%" placeholder="有效期至（留空按默认 30 天）" /></el-form-item>
          <el-form-item label="上架说明"><el-input v-model="publish.shelfDesc" type="textarea" :rows="2" maxlength="300" show-word-limit placeholder="默认取需求描述前 300 字" /></el-form-item>
        </el-form>
        <div class="ts-section-title">脱敏确认</div>
        <div class="ts-tip-bar">发布后自动隐藏 <b>提出方联系人、联系方式、预算金</b>；保留：行业、需求描述、紧急程度</div>
        <div class="ts-tip-bar ts-tip-bar--warning mt-2">发布后其他部门可在需求超市认领该需求；认领后您所在部门将收到站内通知，双方建立协作关系。</div>
      </template>
      <template #footer>
        <el-button @click="publish.visible = false">取消</el-button>
        <el-button type="primary" :loading="publish.saving" @click="doPublish">确认发布</el-button>
      </template>
    </el-dialog>

    <!-- 转为线索（墨刀 059） -->
    <el-dialog v-model="clue.visible" class="ts-dialog ts-dialog--md to-clue-dialog" align-center append-to-body destroy-on-close>
      <template #header><span class="el-dialog__title">转为线索</span></template>
      <template v-if="d">
        <div class="ts-desc">
          <div class="ts-desc__item"><div class="ts-desc__label">需求名称</div><div class="ts-desc__value">{{ d.demandName }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">提出方</div><div class="ts-desc__value">{{ d.proposerName }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">转入模块</div><div class="ts-desc__value">商机管理 / 线索管理</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">预填信息</div><div class="ts-desc__value">来源 = 需求库转化，关联需求 {{ d.demandNo }}</div></div>
        </div>
        <el-form ref="clueRef" :model="clue.data" :rules="clueRules" label-position="top" class="mt-3">
          <el-row :gutter="16">
            <el-col :span="12"><el-form-item label="可靠度初评" prop="clueLevel" required>
              <el-select v-model="clue.data.clueLevel" placeholder="请选择">
                <el-option v-for="l in ts_clue_level" :key="l.value" :label="`${l.label}（${LEVEL_HINT[l.value] || ''}）`" :value="l.value" />
              </el-select>
            </el-form-item></el-col>
            <el-col :span="12"><el-form-item label="线索负责人">
              <el-select v-model="clue.data.ownerUserId" filterable remote :remote-method="searchUsers" :loading="userLoading" placeholder="默认认领人" clearable style="width: 100%">
                <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName || u.userName)" :value="u.userId" />
              </el-select>
            </el-form-item></el-col>
            <el-col :span="24"><el-form-item label="线索名称" prop="clueName"><el-input v-model="clue.data.clueName" maxlength="60" /></el-form-item></el-col>
            <el-col :span="8"><el-form-item label="联系人" prop="contactName"><el-input v-model="clue.data.contactName" maxlength="30" /></el-form-item></el-col>
            <el-col :span="8"><el-form-item label="职务"><el-input v-model="clue.data.contactTitle" maxlength="30" /></el-form-item></el-col>
            <el-col :span="8"><el-form-item label="联系电话" prop="contactPhone"><el-input v-model="clue.data.contactPhone" maxlength="11" :placeholder="d.contactPhone ? '留空沿用需求联系电话' : '11 位手机号'" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="预算"><el-input-number v-model="clue.data.budget" :min="0" :step="10000" :controls="false" style="width: 100%" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="预计成交"><el-date-picker v-model="clue.data.expectedDealDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
            <el-col :span="24"><el-form-item label="合作意向"><el-input v-model="clue.data.intention" type="textarea" :rows="2" maxlength="1000" show-word-limit placeholder="默认取需求描述" /></el-form-item></el-col>
          </el-row>
        </el-form>
        <div class="ts-tip-bar">转化后需求状态将标记为「已转化」，与线索双向关联，可在商机管理中继续推进。</div>
      </template>
      <template #footer>
        <el-button @click="clue.visible = false">取消</el-button>
        <el-button type="primary" :loading="clue.saving" @click="doToClue">确认转化</el-button>
      </template>
    </el-dialog>
  </el-dialog>
</template>

<script setup lang="ts" name="DemandDetailDialog">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import {
  claimDemand, closeDemand, demandToClue, followDemand, getDemand, getDemandContact, matchDemand, publishDemand,
  referenceSolutionToDemand, releaseDemand, withdrawDemandPublish
} from '@sx2a/api/trustspace/demand';
import type { TsDemandFollowBo, TsDemandToClueBo, TsDemandVo, TsMatchResultVo } from '@sx2a/api/trustspace/demand/types';
import { searchUserOptions } from '@sx2a/api/trustspace/common';
import type { TsUserOptionVo } from '@sx2a/api/trustspace/types';
import { industryOf, pillClass } from '@sx2a/enums/trustspace';
import { useConfirmAction } from '@sx2a/hooks/trustspace';
import { fmtAmount, fmtTime, fmtUser } from '@sx2a/utils/trustspace/format';
import type { FormInstance, FormRules } from 'element-plus';

const props = defineProps<{ modelValue: boolean; demandId?: number | string; initialTab?: string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'changed'): void; (e: 'edit', id: number | string): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_demand_status, ts_demand_type, ts_demand_source, ts_urgency, ts_follow_type, ts_proposer_type, ts_clue_level } = toRefs<any>(
  sx2aUseDict('ts_demand_status', 'ts_demand_type', 'ts_demand_source', 'ts_urgency', 'ts_follow_type', 'ts_proposer_type', 'ts_clue_level')
);
const dictLabel = (dict: any[], v?: string) => dict?.find((x) => x.value === v)?.label ?? v ?? '—';
/** FollowTypeEnum → 标签色（PHONE/VISIT/WECHAT/EMAIL/MEETING 人工跟进；CONSULT 匹配后发起咨询；SYSTEM 认领/释放等系统留痕） */
const FOLLOW_TAG: Record<string, 'primary' | 'success' | 'warning' | 'info' | 'danger'> = {
  PHONE: 'primary', VISIT: 'success', WECHAT: 'success', EMAIL: 'primary', MEETING: 'warning', CONSULT: 'warning', SYSTEM: 'info'
};
const followTagType = (t?: string) => FOLLOW_TAG[t || ''] || 'primary';
const followTagClass = (t?: string) => (({ success: 'ts-tag--success', warning: 'ts-tag--warning', info: 'ts-tag--grey', danger: 'ts-tag--danger', primary: '' }) as Record<string, string>)[followTagType(t)];
/** ts-timeline 节点态：系统留痕灰点（默认）；人工跟进 is-active；咨询 is-done */
const timelineClass = (t?: string) => (t === 'SYSTEM' ? '' : t === 'CONSULT' ? 'is-done' : 'is-active');
const fmtSize = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const urgencyClass = (u?: string) => (({ URGENT: 'ts-tag--danger', HIGH: 'ts-tag--danger', MEDIUM: 'ts-tag--warning', LOW: 'ts-tag--grey' }) as Record<string, string>)[u || ''] ?? 'ts-tag--grey';
const shelfLabel = (s?: string) => ({ AUDITING: '审核中', ON: '超市已发布', OFF: '已下架', EXPIRED: '已过期' } as Record<string, string>)[s || ''] || s || '—';
const LEVEL_HINT: Record<string, string> = { A: '预算 / 业务明确', B: '意向明确待确认预算', C: '初步接触' };
const router = useRouter();

const d = ref<TsDemandVo>();
const loading = ref(false);
const tab = ref('follow');
const plainPhone = ref('');
const tags = computed(() => (d.value?.tags || '').split(/[,，;；\s]+/).filter(Boolean));
const budgetText = computed(() => {
  const x = d.value;
  if (!x || (x.budgetMin == null && x.budgetMax == null)) return '—';
  return `${fmtAmount(x.budgetMin)} ~ ${fmtAmount(x.budgetMax)}`;
});

const load = async () => {
  if (!props.demandId) return;
  loading.value = true;
  plainPhone.value = '';
  try {
    d.value = (await getDemand(props.demandId)).data;
    matchResults.value = d.value.lastMatch?.results || [];
    selected.value = {};
  } finally {
    loading.value = false;
  }
};
watch(() => [props.modelValue, props.demandId], ([v]) => { if (v) { tab.value = props.initialTab || 'follow'; load(); } }, { immediate: true });
const after = async () => { await load(); emit('changed'); };
const { run } = useConfirmAction();

// ---------------------------------------------------------------- 联系方式（留痕）
const viewPhone = async () => { plainPhone.value = (await getDemandContact(d.value!.demandId)).data; };
const goClue = () => router.push({ path: '/sx2/eco-management/crm/clue', query: { clueId: String(d.value?.clueId) } });

// ---------------------------------------------------------------- 跟进（弹窗）
const followDlg = reactive({ visible: false });
const follow = reactive<TsDemandFollowBo & { saving: boolean }>({ demandId: '', followType: 'PHONE', content: '', nextTime: undefined, saving: false });
const doFollow = async () => {
  if (!follow.content.trim()) return ElMessage.warning('请填写跟进内容');
  follow.saving = true;
  try {
    await followDemand({ demandId: d.value!.demandId, followType: follow.followType, content: follow.content.trim(), nextTime: follow.nextTime });
    follow.content = '';
    follow.nextTime = undefined;
    followDlg.visible = false;
    ElMessage.success('已添加跟进');
    await after();
  } finally {
    follow.saving = false;
  }
};

// ---------------------------------------------------------------- 匹配（两栏）
const matching = ref(false);
const matchResults = ref<TsMatchResultVo[]>([]);
const GROUPS: { type: string; label: string; col: string }[] = [
  { type: 'RESOURCE', label: '匹配数据资源', col: '资源' },
  { type: 'PRODUCT', label: '匹配数据产品', col: '产品' },
  { type: 'SOLUTION', label: '匹配方案', col: '方案' },
  { type: 'PARTNER', label: '推荐生态服务商', col: '服务商' }
];
const LEFT_GROUPS = GROUPS.filter((g) => g.type !== 'PARTNER');
const groupLabel = (t: string) => GROUPS.find((g) => g.type === t)?.col || t;
const groupItems = (t: string) => matchResults.value.filter((r) => r.objType === t);
const selected = ref<Record<string, TsMatchResultVo[]>>({});
const onSelect = (t: string, rows: TsMatchResultVo[]) => { selected.value = { ...selected.value, [t]: rows }; };
const selectedCount = computed(() => Object.values(selected.value).reduce((s, l) => s + l.length, 0));
const selectedSummary = computed(() => {
  const parts = GROUPS.map((g) => (selected.value[g.type]?.length ? `${g.col} ${selected.value[g.type].length}` : '')).filter(Boolean);
  return parts.length ? `（${parts.join(' + ')}）` : '';
});
const firstSelected = () => Object.values(selected.value).flat()[0];
const doMatch = async () => {
  matching.value = true;
  try {
    const res = (await matchDemand(d.value!.demandId)).data;
    matchResults.value = res.results || [];
    d.value!.lastMatch = res;
    selected.value = {};
    ElMessage.success(`匹配完成，共 ${res.resultCount || 0} 项`);
    emit('changed');
  } finally {
    matching.value = false;
  }
};
const doReference = (row: TsMatchResultVo) =>
  run({ message: `将方案「${row.objName}」引用到本需求？`, successText: '已引用' }, () => referenceSolutionToDemand(row.objId, d.value!.demandId), after);

// ---------------------------------------------------------------- 发起咨询（弹窗；记录一条 CONSULT 跟进）
const consult = reactive<{ visible: boolean; saving: boolean; target?: TsMatchResultVo; content: string }>({ visible: false, saving: false, content: '' });
const openConsult = (row?: TsMatchResultVo) => {
  if (!row) return;
  consult.target = row;
  consult.content = '';
  consult.visible = true;
};
const doConsult = async () => {
  const t = consult.target!;
  if (!consult.content.trim()) return ElMessage.warning('请填写咨询说明');
  consult.saving = true;
  try {
    await followDemand({ demandId: d.value!.demandId, followType: 'CONSULT', content: `发起咨询：${groupLabel(t.objType)}「${t.objName}」（匹配分 ${t.score}）— ${consult.content.trim()}` });
    consult.visible = false;
    ElMessage.success('已记录咨询');
    await after();
  } finally {
    consult.saving = false;
  }
};

// ---------------------------------------------------------------- 认领 / 释放 / 关闭 / 发布
const doClaim = () => run({ message: `确认认领「${d.value!.demandName}」？认领后由您负责跟进。`, successText: '已认领' }, () => claimDemand({ demandId: d.value!.demandId }), after);
const promptReason = async (title: string, tip: string) => {
  try {
    const { value } = await ElMessageBox.prompt(tip, title, { inputType: 'textarea', customClass: 'ts-msgbox--reason', inputPlaceholder: '必填', inputValidator: (v) => (!!v && !!v.trim()) || '请填写原因', confirmButtonText: '确定', cancelButtonText: '取消' });
    return value.trim();
  } catch {
    return null;
  }
};
const doRelease = async () => {
  const reason = await promptReason('释放认领', '释放后需求回到待认领队列，请填写原因');
  if (reason === null) return;
  await releaseDemand({ demandId: d.value!.demandId, reason });
  ElMessage.success('已释放');
  await after();
};
const doClose = async () => {
  const reason = await promptReason('关闭需求', '关闭后不可编辑 / 发布，请填写关闭原因');
  if (reason === null) return;
  await closeDemand({ demandId: d.value!.demandId, reason });
  ElMessage.success('已关闭');
  await after();
};
const publish = reactive({ visible: false, saving: false, validUntil: '', shelfDesc: '' });
const doPublish = async () => {
  publish.saving = true;
  try {
    await publishDemand({ demandId: d.value!.demandId, validUntil: publish.validUntil || undefined, shelfDesc: publish.shelfDesc || undefined });
    ElMessage.success('已提交审核');
    publish.visible = false;
    await after();
  } finally {
    publish.saving = false;
  }
};
const doWithdrawPublish = () => run({ message: '确认撤回需求超市发布？', successText: '已撤回' }, () => withdrawDemandPublish(d.value!.demandId), after);

// ---------------------------------------------------------------- 转线索
const clueRef = ref<FormInstance>();
const clue = reactive<{ visible: boolean; saving: boolean; data: TsDemandToClueBo }>({ visible: false, saving: false, data: { demandId: '' } });
const clueRules: FormRules = {
  clueName: [{ required: true, message: '请输入线索名称', trigger: 'blur' }, { max: 60, message: '不超过 60 字', trigger: 'blur' }],
  contactName: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  contactPhone: [{ pattern: /^$|^1\d{10}$/, message: '手机号须为 11 位', trigger: 'blur' }]
};
const userOptions = ref<TsUserOptionVo[]>([]);
const userLoading = ref(false);
const searchUsers = async (kw: string) => {
  userLoading.value = true;
  try { userOptions.value = (await searchUserOptions({ keyword: kw, limit: 20 })).data || []; } finally { userLoading.value = false; }
};
const openToClue = () => {
  const x = d.value!;
  clue.data = { demandId: x.demandId, clueName: x.demandName.slice(0, 60), contactName: x.contactName || '', contactTitle: '', contactPhone: '', clueLevel: 'C', budget: x.budgetMax ?? x.expectedValue, expectedDealDate: x.expectedDate, intention: '', ownerUserId: undefined };
  userOptions.value = x.claimUserId ? [{ userId: x.claimUserId, nickName: x.claimUserName || '', userName: '', deptName: x.claimDeptName }] : [];
  clue.visible = true;
};
const doToClue = async () => {
  await clueRef.value?.validate();
  clue.saving = true;
  try {
    await demandToClue({ ...clue.data, clueLevel: clue.data.clueLevel || undefined, contactPhone: clue.data.contactPhone || undefined });
    ElMessage.success('已转为线索');
    clue.visible = false;
    await after();
  } finally {
    clue.saving = false;
  }
};
</script>

<style lang="scss" scoped>
// R7 积木回收：.dlg-head-tags → ts-dialog__head-tags；.match-card → ts-match-card；el-timeline → ts-timeline；.files li → ts-file-card（本地样式已删）
.font-normal { font-weight: 400; }
.pre-wrap { white-space: pre-wrap; word-break: break-word; line-height: 1.7; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; }
.ellipsis-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.detail-tabs { margin-top: 16px; }
.tab-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.match-cols { --ts-aside-w: 360px; }
.match-main { display: flex; flex-direction: column; gap: 16px; }
.match-empty { padding: 20px 0; }
.score { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--el-text-color-regular); span { width: 36px; text-align: right; } }
.match-output { margin-top: 16px; &__btns { display: flex; gap: 8px; flex-wrap: wrap; } }
.ts-timeline.history { max-height: 220px; overflow: auto; padding-right: 4px; }
.files { display: flex; flex-direction: column; gap: 8px; }
</style>
