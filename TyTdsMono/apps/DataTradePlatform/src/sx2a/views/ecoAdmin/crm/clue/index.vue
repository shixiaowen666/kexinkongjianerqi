<!--
  标题：      ecoAdmin/crm/clue/index.vue
  功能：      P10 线索管理（生态管理端 · 商机管理）：页签 全部/我的/本部门/超期 + 竖排筛选 + 列表（超期 7 天黄 / 15 天红、电话脱敏 + 查看完整留痕）
              + 登记/编辑弹窗（searchUserOptions 选负责人；来源 PARTNER 时伙伴选择器）+ 详情弹窗（步骤条 + 描述表 + 跟进时间线 + 快捷操作）
              + 跟进弹窗 + 转商机弹窗（描述表 + 说明条）+ 标记失效 + 改派。
  说明：      数据来源 /trustspace/clue/**；状态值用 api/trustspace/clue/types 的 CLUE_STATUS 与字典 ts_clue_status / ts_clue_source / ts_clue_level / ts_follow_type。
              ?clueId= 直接打开详情；?action=create 直接打开登记弹窗（工作台 / 待办跳转）。
              【阶段 2 UI】按墨刀 _materials/ui/modao/eco/088_P10-线索管理.png + 089 登记 / 090 详情 / 091 跟进 / 092 转为商机：
              ts-page → ts-page-head → 单张 ts-card--tabs（页签 → ts-filter 4 列 → 工具行 → ts-table → 分页）→ ts-tip-bar；
              详情抽屉改 ts-dialog--lg（ts-steps + ts-desc + ts-timeline 积木 + 快捷操作），跟进独立 ts-dialog--md（class follow-card）。
              保留 .page-head / .query-card / .table-card / .follow-card / b.link / .row-od-* 供 e2e_w5_crm.py 与 AppMain 内滚。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-12
  修改记录：
    - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
    - 2026-12-13：阶段 2 UI 改版（W5 R6）：墨刀 P10 版式；详情抽屉 → 居中弹窗；跟进 → 独立弹窗；el-tag → ts-tag；去写死颜色
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">线索管理</div>
        <div class="ts-page-head__desc page-head__desc">潜在商机线索统一归集登记；严格对线索按全局 / 业务部门权限隔离；7 天未跟进标黄、15 天标红；确认意向后转为商机。</div>
      </div>
      <div class="ts-page-head__extra">
        <el-button v-hasPermi="['ts:clue:query']" @click="handleExport">导出</el-button>
        <el-button v-hasPermi="['ts:clue:add']" type="primary" @click="openForm()">+ 登记线索</el-button>
      </div>
    </div>

    <div class="ts-card ts-card--tabs table-card">
      <el-tabs v-model="quickTab">
        <el-tab-pane label="全部线索" name="ALL" />
        <el-tab-pane v-for="q in QUICKS" :key="q.value" :label="q.label" :name="q.value" />
        <!-- F-16：已转化线索默认不在列表，单独页签走 includeConverted -->
        <el-tab-pane label="已转化" name="CONVERTED" />
      </el-tabs>

      <div class="ts-filter query-card" style="--ts-filter-cols: 4">
        <div class="scope-bar">
          <span class="ts-tag">数据范围：{{ scopeText }}</span>
          <span class="scope-bar__hint">部门账号仅见本部门线索；客户经理仅见本人负责线索</span>
        </div>
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">关键字</label>
            <el-input v-model="query.keyword" placeholder="搜索线索名称 / 客户 / 编号 / 联系人" clearable maxlength="50" @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">状态</label>
            <el-select v-model="query.statusList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_clue_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">来源渠道</label>
            <el-select v-model="query.sourceList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_clue_source" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">可靠度（等级）</label>
            <el-select v-model="query.levelList" multiple clearable placeholder="全部">
              <el-option v-for="d in ts_clue_level" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">所属行业</label>
            <el-select v-model="query.industryCodes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">登记时间</label>
            <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" />
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
          </div>
          <div class="ts-table-toolbar__right">
            <span class="od-legend"><i class="od-dot od-dot--warn" />7 天未跟进</span>
            <span class="od-legend"><i class="od-dot od-dot--danger" />15 天未跟进</span>
            共 {{ total }} 条
          </div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" :row-class-name="rowClass" @sort-change="onSortChange">
        <el-table-column prop="clueNo" label="线索编号" width="160" />
        <el-table-column label="线索名称" min-width="220">
          <template #default="{ row }">
            <b class="link ts-cell-title" @click="openDetail(row)">{{ row.clueName }}</b>
            <span class="ts-cell-sub">{{ row.customerName }}</span>
          </template>
        </el-table-column>
        <el-table-column label="行业" width="100">
          <template #default="{ row }"><span class="ts-tag ts-tag--grey">{{ row.industryName || '—' }}</span></template>
        </el-table-column>
        <el-table-column label="来源渠道" width="120">
          <template #default="{ row }">
            {{ dictLabel(ts_clue_source, row.clueSource) }}
            <span v-if="row.referrerPartnerName" class="ts-cell-sub">{{ row.referrerPartnerName }}</span>
          </template>
        </el-table-column>
        <el-table-column label="联系人" width="130">
          <template #default="{ row }">{{ row.contactName }}<span class="ts-cell-sub">{{ row.contactPhone }}</span></template>
        </el-table-column>
        <el-table-column label="负责人" width="110">
          <template #default="{ row }">{{ row.ownerName }}<span class="ts-cell-sub">{{ row.ownerDeptName || '' }}</span></template>
        </el-table-column>
        <el-table-column prop="clueStatus" label="状态" width="100" sortable="custom">
          <template #default="{ row }"><span :class="pillClass(row.clueStatus)">{{ dictLabel(ts_clue_status, row.clueStatus) }}</span></template>
        </el-table-column>
        <el-table-column prop="clueLevel" label="可靠度" width="80" align="center" sortable="custom">
          <template #default="{ row }"><span class="ts-tag" :class="levelClass(row.clueLevel)">{{ row.clueLevel }}</span></template>
        </el-table-column>
        <el-table-column prop="budget" label="预算(元)" width="110" align="right" sortable="custom"><template #default="{ row }">{{ fmtAmount(row.budget) }}</template></el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="110" sortable="custom"><template #default="{ row }">{{ fmtDate(row.createTime) }}</template></el-table-column>
        <el-table-column prop="lastFollowTime" label="最近动态" min-width="170" sortable="custom">
          <template #default="{ row }">
            <span :class="overdueClass(row.overdueLevel)">{{ row.followCount }} 次跟进 · {{ row.idleDays }} 天未跟进</span>
            <span class="ts-cell-sub">{{ fmtTime(row.lastFollowTime) || '尚未跟进' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button v-if="row.canEdit && hasPermi('ts:clue:follow')" link type="primary" @click="openDetail(row, 'follow')">跟进</el-button>
              <el-button v-if="row.canEdit && hasPermi('ts:clue:toOpportunity')" link type="primary" @click="openConvert(row)">转商机</el-button>
              <el-button link type="primary" @click="openDetail(row)">详情</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      设计说明：线索（来源渠道、行业标签、可靠度评级、状态流）+ 跟进记录。数据权限复用部门数据范围：<b>普通业务员 = 本部门 / 本人，管理员 = 全局</b>。线索转化商机 = 生成商机并回写线索状态，全程留痕。
    </div>

    <!-- 登记 / 编辑（089） -->
    <el-dialog v-model="form.visible" :title="form.data.clueId ? '编辑线索' : '登记线索'" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <el-form ref="formRef" :model="form.data" :rules="rules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="线索名称" prop="clueName"><el-input v-model="form.data.clueName" maxlength="60" placeholder="如：煤炭产量运销数据平台建设需求" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="客户名称" prop="customerName"><el-input v-model="form.data.customerName" maxlength="100" placeholder="客户单位全称" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系人" prop="contactName"><el-input v-model="form.data.contactName" maxlength="30" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系电话" prop="contactPhone"><el-input v-model="form.data.contactPhone" maxlength="11" placeholder="11 位手机号" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="所属行业" prop="industryCode">
            <el-select v-model="form.data.industryCode" placeholder="请选择"><el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code" /></el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="职务" prop="contactTitle"><el-input v-model="form.data.contactTitle" maxlength="30" placeholder="选填" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="来源渠道" prop="clueSource">
            <el-select v-model="form.data.clueSource" placeholder="请选择" @change="onSourceChange"><el-option v-for="d in ts_clue_source" :key="d.value" :label="d.label" :value="d.value" /></el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="可靠度初评（线索等级）" prop="clueLevel">
            <el-radio-group v-model="form.data.clueLevel"><el-radio-button v-for="d in ts_clue_level" :key="d.value" :value="d.value">{{ d.label }}</el-radio-button></el-radio-group>
          </el-form-item></el-col>
          <el-col v-if="form.data.clueSource === 'PARTNER'" :span="24"><el-form-item label="推荐伙伴" prop="referrerPartnerId">
            <el-select v-model="form.data.referrerPartnerId" filterable remote :remote-method="searchPartners" :loading="partnerLoading" placeholder="输入伙伴名称搜索（仅合作中的伙伴）" @change="onPartnerChange">
              <el-option v-for="p in partnerOptions" :key="p.partnerId" :label="p.partnerName" :value="p.partnerId" />
            </el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="预期价值（预算，元）" prop="budget"><el-input-number v-model="form.data.budget" :min="0" :precision="2" :controls="false" placeholder="预算 / 带动上架预期等" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="预计成交" prop="expectedDealDate"><el-date-picker v-model="form.data.expectedDealDate" type="date" value-format="YYYY-MM-DD" placeholder="选填" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="线索说明（需求意向）" prop="intention"><el-input v-model="form.data.intention" type="textarea" :rows="3" maxlength="1000" show-word-limit placeholder="客户需求详情、决策链、时间要求…" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="负责人" prop="ownerUserId">
            <el-select v-model="form.data.ownerUserId" filterable remote :remote-method="searchUsers" :loading="userLoading" :disabled="!!form.data.clueId && !canReassign" placeholder="默认本人">
              <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName || u.userName)" :value="u.userId" />
            </el-select>
          </el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="form.visible = false">取消</el-button>
        <el-button type="primary" :loading="form.saving" @click="saveForm">{{ form.data.clueId ? '保存' : '登记' }}</el-button>
      </template>
    </el-dialog>

    <!-- 详情（090） -->
    <el-dialog v-model="detail.visible" class="ts-dialog ts-dialog--lg clue-detail-dialog" align-center destroy-on-close>
      <template #header>
        <span class="el-dialog__title">线索详情<template v-if="detail.data"> · {{ detail.data.clueName }} · {{ detail.data.clueNo }}</template></span>
      </template>
      <div v-loading="detail.loading" class="clue-detail">
        <template v-if="detail.data">
          <el-steps :active="stepActive" :process-status="detail.data.clueStatus === CLUE_STATUS.INVALID ? 'error' : 'process'" finish-status="success" align-center class="ts-steps">
            <el-step title="线索登记" :description="fmtDate(detail.data.createTime)" />
            <el-step title="跟进培育" :description="detail.data.followCount ? `${detail.data.followCount} 次跟进` : '待跟进'" />
            <el-step title="转为商机" :description="detail.data.opportunityNo || (detail.data.clueStatus === CLUE_STATUS.INVALID ? '已失效' : '')" />
          </el-steps>

          <div v-if="detail.data.clueStatus === CLUE_STATUS.CONVERTED" class="ts-tip-bar mb-3">
            已转为商机 <b>{{ detail.data.opportunityNo || '' }}</b>，线索不可再编辑。<el-link type="primary" :underline="false" class="ml-2" @click="goOpportunity(detail.data!)">前往商机管理查看 →</el-link>
          </div>
          <div v-if="detail.data.clueStatus === CLUE_STATUS.INVALID" class="ts-tip-bar ts-tip-bar--warning mb-3">已失效：{{ detail.data.invalidReason || '—' }}</div>

          <div class="ts-desc">
            <div class="ts-desc__item"><div class="ts-desc__label">线索名称</div><div class="ts-desc__value">{{ detail.data.clueName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">客户</div><div class="ts-desc__value">{{ detail.data.customerName }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">联系人</div><div class="ts-desc__value">{{ detail.data.contactName }} <span class="text-gray-400">{{ detail.data.contactTitle || '' }}</span></div></div>
            <div class="ts-desc__item">
              <div class="ts-desc__label">联系电话</div>
              <div class="ts-desc__value">
                {{ detail.data.contactPhone }}
                <el-button v-if="!detail.plain" link type="primary" size="small" class="ml-2" @click="viewPlain">查看完整</el-button>
                <span v-else class="text-gray-400 ml-2">（已留痕）</span>
              </div>
            </div>
            <div class="ts-desc__item"><div class="ts-desc__label">所属行业</div><div class="ts-desc__value"><span class="ts-tag ts-tag--grey">{{ detail.data.industryName || '—' }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">来源渠道</div><div class="ts-desc__value">{{ dictLabel(ts_clue_source, detail.data.clueSource) }}{{ detail.data.referrerPartnerName ? ` · ${detail.data.referrerPartnerName}` : '' }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">可靠度</div><div class="ts-desc__value"><span class="ts-tag" :class="levelClass(detail.data.clueLevel)">{{ detail.data.clueLevel }} 级</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">预期价值</div><div class="ts-desc__value">{{ fmtAmount(detail.data.budget) }} 元<span v-if="detail.data.expectedDealDate" class="text-gray-400 ml-2">预计成交 {{ detail.data.expectedDealDate }}</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">当前状态</div><div class="ts-desc__value"><span :class="pillClass(detail.data.clueStatus)">{{ dictLabel(ts_clue_status, detail.data.clueStatus) }}</span><span v-if="detail.data.overdueLevel !== 'NONE'" :class="overdueClass(detail.data.overdueLevel)" class="ml-2">{{ detail.data.idleDays }} 天未跟进</span></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">下次跟进</div><div class="ts-desc__value">{{ fmtTime(detail.data.nextFollowTime) || '—' }}</div></div>
            <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">线索描述</div><div class="ts-desc__value pre-wrap">{{ detail.data.intention }}</div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">负责人</div><div class="ts-desc__value">{{ fmtUser(detail.data.ownerName, detail.data.ownerDeptName) }}<el-link v-if="detail.data.canEdit && canReassign" v-hasPermi="['ts:clue:reassign']" type="primary" :underline="false" class="ml-2" @click="openReassign">改派</el-link></div></div>
            <div class="ts-desc__item"><div class="ts-desc__label">录入</div><div class="ts-desc__value">{{ detail.data.createByName || '—' }} · {{ fmtTime(detail.data.createTime) }}</div></div>
          </div>

          <div class="ts-section-title">跟进记录（可追溯）</div>
          <ul v-if="detail.data.follows?.length" class="ts-timeline">
            <li v-for="(f, i) in detail.data.follows" :key="f.followId" :class="{ 'is-active': i === 0, 'is-done': i > 0 }">
              <span class="ts-timeline__dot" />
              <div class="ts-timeline__body">
                <div class="ts-timeline__title"><b>{{ f.followUserName }}</b><span class="ts-tag ml-2">{{ dictLabel(ts_follow_type, f.followType) }}</span></div>
                <div class="ts-timeline__meta">{{ fmtTime(f.followTime) }}<template v-if="f.nextFollowTime"> · 下次联系 {{ fmtTime(f.nextFollowTime) }}</template></div>
                <div class="ts-timeline__text pre-wrap">{{ f.content }}</div>
              </div>
            </li>
          </ul>
          <div v-else class="ts-empty" style="padding: 12px 0">暂无跟进记录</div>

          <template v-if="detail.data.canEdit">
            <div class="ts-section-title">快捷操作</div>
            <div class="quick-ops">
              <el-button v-hasPermi="['ts:clue:follow']" type="primary" plain @click="openFollow">+ 添加跟进记录</el-button>
              <el-button v-hasPermi="['ts:clue:toOpportunity']" type="primary" plain @click="openConvert(detail.data!)">转为商机 →</el-button>
            </div>
          </template>
        </template>
      </div>
      <template #footer>
        <el-button @click="detail.visible = false">关闭</el-button>
        <template v-if="detail.data?.canEdit">
          <el-button v-hasPermi="['ts:clue:edit']" @click="openForm(detail.data!)">编辑</el-button>
          <el-button v-hasPermi="['ts:clue:invalid']" type="danger" @click="openInvalid(detail.data!)" plain>标记失效</el-button>
          <el-button v-hasPermi="['ts:clue:toOpportunity']" type="primary" @click="openConvert(detail.data!)">转为商机</el-button>
        </template>
      </template>
    </el-dialog>

    <!-- 跟进（091） -->
    <el-dialog v-model="follow.visible" class="ts-dialog ts-dialog--md follow-card" align-center destroy-on-close append-to-body>
      <template #header><span class="el-dialog__title">线索跟进<template v-if="detail.data"> · {{ detail.data.clueNo }}</template></span></template>
      <div v-if="detail.data" class="ts-desc mb-4">
        <div class="ts-desc__item"><div class="ts-desc__label">线索名称</div><div class="ts-desc__value">{{ detail.data.clueName }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">当前状态</div><div class="ts-desc__value"><span :class="pillClass(detail.data.clueStatus)">{{ dictLabel(ts_clue_status, detail.data.clueStatus) }}</span></div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">负责人</div><div class="ts-desc__value">{{ fmtUser(detail.data.ownerName, detail.data.ownerDeptName) }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">可靠度</div><div class="ts-desc__value"><span class="ts-tag" :class="levelClass(detail.data.clueLevel)">{{ detail.data.clueLevel }} 级</span></div></div>
      </div>
      <el-form ref="followRef" :model="follow.data" :rules="followRules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="跟进方式" prop="followType">
            <el-select v-model="follow.data.followType"><el-option v-for="d in ts_follow_type" :key="d.value" :label="d.label" :value="d.value" /></el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="调整可靠度" prop="clueLevel">
            <el-radio-group v-model="follow.data.clueLevel"><el-radio-button v-for="d in ts_clue_level" :key="d.value" :value="d.value">{{ d.label }}</el-radio-button></el-radio-group>
          </el-form-item></el-col>
          <el-col :span="24"><el-form-item label="跟进内容" prop="content"><el-input v-model="follow.data.content" type="textarea" :rows="3" maxlength="1000" show-word-limit placeholder="本次沟通要点、客户反馈、待办事项…" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="下次联系时间" prop="nextFollowTime"><el-date-picker v-model="follow.data.nextFollowTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="选填" style="width: 100%" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="follow.visible = false">取消</el-button>
        <el-button type="primary" :loading="follow.saving" @click="saveFollow">保存跟进记录</el-button>
      </template>
    </el-dialog>

    <!-- 转商机（092） -->
    <el-dialog v-model="convert.visible" title="转为商机" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <div class="ts-desc mb-4">
        <div class="ts-desc__item"><div class="ts-desc__label">线索名称</div><div class="ts-desc__value">{{ convert.src?.clueName }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">提出方</div><div class="ts-desc__value">{{ convert.src?.customerName }}</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">转入模块</div><div class="ts-desc__value">商机管理 / 商机看板</div></div>
        <div class="ts-desc__item"><div class="ts-desc__label">预填信息</div><div class="ts-desc__value">来源 = 线索管理转化，关联线索 {{ convert.src?.clueNo }}</div></div>
      </div>
      <el-form ref="convertRef" :model="convert.data" :rules="convertRules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="24"><el-form-item label="商机名称" prop="opportunityName"><el-input v-model="convert.data.opportunityName" maxlength="60" show-word-limit /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="预计金额（元）" prop="expectedAmount"><el-input-number v-model="convert.data.expectedAmount" :min="0.01" :precision="2" :controls="false" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="预计签约" prop="expectedSignDate"><el-date-picker v-model="convert.data.expectedSignDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="决策人" prop="decisionMaker"><el-input v-model="convert.data.decisionMaker" maxlength="30" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="决策人职务" prop="decisionTitle"><el-input v-model="convert.data.decisionTitle" maxlength="30" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="竞争对手" prop="competitors"><el-input v-model="convert.data.competitors" maxlength="200" placeholder="选填" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="协同人" prop="memberUserIds">
            <el-select v-model="convert.data.memberUserIds" multiple filterable remote :remote-method="searchUsers" :loading="userLoading" :multiple-limit="5" placeholder="输入姓名搜索，最多 5 人" style="width: 100%">
              <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName || u.userName)" :value="u.userId" />
            </el-select>
          </el-form-item></el-col>
        </el-row>
      </el-form>
      <div class="ts-tip-bar">转化后线索状态将标记为「已转商机」，与商机双向关联，可在商机管理中继续推进；商机从「初步接触」阶段开始，客户 / 行业 / 负责人沿用线索。</div>
      <template #footer>
        <el-button @click="convert.visible = false">取消</el-button>
        <el-button type="primary" :loading="convert.saving" @click="doConvert">确认转化</el-button>
      </template>
    </el-dialog>

    <!-- 失效 -->
    <el-dialog v-model="invalid.visible" title="标记失效" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <el-form ref="invalidRef" :model="invalid.data" :rules="{ invalidReason: [{ required: true, message: '请填写失效原因', trigger: 'blur' }] }" label-position="top">
        <el-form-item label="失效原因" prop="invalidReason"><el-input v-model="invalid.data.invalidReason" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="如：客户预算取消 / 需求不匹配 / 联系不上" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="invalid.visible = false">取消</el-button>
        <el-button type="danger" :loading="invalid.saving" @click="doInvalid" plain>确认失效</el-button>
      </template>
    </el-dialog>

    <!-- 改派 -->
    <el-dialog v-model="reassign.visible" title="改派负责人" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <el-form label-position="top">
        <el-form-item label="新负责人">
          <el-select v-model="reassign.ownerUserId" filterable remote :remote-method="searchUsers" :loading="userLoading" placeholder="输入姓名搜索" style="width: 100%">
            <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName || u.userName)" :value="u.userId" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reassign.visible = false">取消</el-button>
        <el-button type="primary" :loading="reassign.saving" :disabled="!reassign.ownerUserId" @click="doReassign">确认改派</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="CrmClue">
import { checkPermi as sx2aCheckPermi } from '@sx2a/utils/permission';
const sx2aHasPermi = (p: string) => sx2aCheckPermi([p]);
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { download as sx2aDownload } from '@sx2a/utils/download';
import { addClue, convertClue, editClue, exportClue, followClue, getClue, invalidClue, listClue, listPartnerOptions, reassignClue } from '@sx2a/api/trustspace/clue';
import { CLUE_STATUS } from '@sx2a/api/trustspace/clue/types';
import type { ClueQuick, PartnerOption, TsClueBo, TsClueConvertBo, TsClueFollowBo, TsClueQuery, TsClueVo } from '@sx2a/api/trustspace/clue/types';
import { searchUserOptions } from '@sx2a/api/trustspace/common';
import type { TsUserOptionVo } from '@sx2a/api/trustspace/types';
import { INDUSTRIES, pillClass } from '@sx2a/enums/trustspace';
import { useConfirmAction, usePageList } from '@sx2a/hooks/trustspace';
import { fmtAmount, fmtTime, fmtUser } from '@sx2a/utils/trustspace/format';
import { useUserStore } from '@/store/modules/user';
import type { FormInstance, FormRules } from 'element-plus';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const { ts_clue_status, ts_clue_source, ts_clue_level, ts_follow_type } = toRefs<any>(sx2aUseDict('ts_clue_status', 'ts_clue_source', 'ts_clue_level', 'ts_follow_type'));
const dictLabel = (dict: any[] | undefined, v?: string) => dict?.find((d) => d.value === v)?.label ?? v ?? '—';
const hasPermi = (p: string) => !!sx2aHasPermi(p);
/** 改派仅管理员 / 部门负责人（与后端 CrmScope.isLeaderOrAbove 一致，按钮权限 ts:clue:reassign 收口） */
const canReassign = computed(() => hasPermi('ts:clue:reassign'));
const fmtDate = (t?: string) => (t ? String(t).slice(0, 10) : '—');

const QUICKS: { label: string; value: ClueQuick }[] = [
  { label: '我的线索', value: 'MINE' },
  { label: '本部门', value: 'DEPT' },
  { label: '超期未跟进', value: 'OVERDUE' }
];
const scopeText = computed(() => (hasPermi('ts:clue:reassign') ? (userStore.roles.some((r) => ['ts_admin', 'ts_operator', 'admin', 'superadmin'].includes(r)) ? '全局（管理员视图）' : '本部门（部门负责人视图）') : '本人负责'));
/** 可靠度：A 重点 danger / B warning / C grey（替代 el-tag type） */
const levelClass = (l?: string) => (l === 'A' ? 'ts-tag--danger' : l === 'B' ? 'ts-tag--warning' : 'ts-tag--grey');
const overdueClass = (lv?: string) => ['od-text', lv === 'DANGER' ? 'od-text--danger' : lv === 'WARN' ? 'od-text--warn' : ''];
const rowClass = ({ row }: { row: TsClueVo }) => (row.overdueLevel === 'DANGER' ? 'row-od-danger' : row.overdueLevel === 'WARN' ? 'row-od-warn' : '');

// ---------------------------------------------------------------- 列表
const dateRange = ref<[string, string] | null>(null);
const { loading, rows, total, pageNum, pageSize, query, load: rawLoad, search: rawSearch, reset, onSortChange } = usePageList<TsClueQuery, TsClueVo>({
  fetcher: listClue,
  initialQuery: () => ({ keyword: '', statusList: [], sourceList: [], levelList: [], industryCodes: [], quick: '', includeConverted: false }),
  sortable: ['createTime', 'lastFollowTime', 'nextFollowTime', 'budget', 'clueLevel', 'clueStatus'],
  pageSize: 20,
  immediate: false
});
const syncQuery = () => {
  query.createTimeFrom = dateRange.value?.[0] ? dateRange.value[0] + ' 00:00:00' : undefined;
  query.createTimeTo = dateRange.value?.[1] ? dateRange.value[1] + ' 23:59:59' : undefined;
};
const load = () => { syncQuery(); return rawLoad(); };
const search = () => { syncQuery(); return rawSearch(); };
const handleReset = () => { dateRange.value = null; return reset(); };
/**
 * 页签 = 快捷范围（ALL / MINE / DEPT / OVERDUE），与原 quick 参数一致；
 * F-16：「已转化」页签 = includeConverted + statusList=[CONVERTED]（其余页签默认排除已转化）
 */
const quickTab = computed<string>({
  get: () => (query.includeConverted ? 'CONVERTED' : query.quick || 'ALL'),
  set: (v) => {
    if (v === 'CONVERTED') {
      query.quick = '';
      query.includeConverted = true;
      query.statusList = ['CONVERTED'];
    } else {
      query.includeConverted = false;
      if (query.statusList?.length === 1 && query.statusList[0] === 'CONVERTED') query.statusList = [];
      query.quick = v === 'ALL' ? '' : (v as ClueQuick);
    }
    search();
  }
});
const handleExport = () => sx2aDownload('/trustspace/clue/export', { ...query, pageNum: undefined, pageSize: undefined }, `线索_${new Date().getTime()}.xlsx`);
void exportClue;

// ---------------------------------------------------------------- 选人 / 选伙伴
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
const partnerOptions = ref<PartnerOption[]>([]);
const partnerLoading = ref(false);
const searchPartners = async (kw: string) => {
  partnerLoading.value = true;
  try {
    partnerOptions.value = (await listPartnerOptions(kw)).data || [];
  } finally {
    partnerLoading.value = false;
  }
};

// ---------------------------------------------------------------- 登记 / 编辑
const formRef = ref<FormInstance>();
const emptyForm = (): TsClueBo => ({ clueName: '', customerName: '', clueSource: '', industryCode: '', contactName: '', contactPhone: '', intention: '', clueLevel: 'C' });
const form = reactive<{ visible: boolean; saving: boolean; data: TsClueBo }>({ visible: false, saving: false, data: emptyForm() });
const rules: FormRules = {
  clueName: [{ required: true, message: '请输入线索名称', trigger: 'blur' }, { min: 2, max: 60, message: '2–60 字', trigger: 'blur' }],
  customerName: [{ required: true, message: '请输入客户名称', trigger: 'blur' }],
  clueSource: [{ required: true, message: '请选择来源', trigger: 'change' }],
  referrerPartnerId: [{ required: true, message: '来源为伙伴推荐时须选择推荐伙伴', trigger: 'change' }],
  industryCode: [{ required: true, message: '请选择行业', trigger: 'change' }],
  contactName: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  contactPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }, { pattern: /^1\d{10}$/, message: '手机号须为 11 位', trigger: 'blur' }],
  intention: [{ required: true, message: '请填写需求意向', trigger: 'blur' }]
};
const onSourceChange = (v: string) => {
  if (v !== 'PARTNER') {
    form.data.referrerPartnerId = undefined;
    form.data.referrerPartnerName = undefined;
  } else if (!partnerOptions.value.length) {
    searchPartners('');
  }
};
const onPartnerChange = (id: number | string) => {
  form.data.referrerPartnerName = partnerOptions.value.find((p) => p.partnerId === id)?.partnerName;
};
const openForm = async (row?: TsClueVo) => {
  form.data = emptyForm();
  if (row) {
    const d = (await getClue(row.clueId)).data;
    form.data = {
      clueId: d.clueId, clueName: d.clueName, customerName: d.customerName, clueSource: d.clueSource, referrerPartnerId: d.referrerPartnerId, referrerPartnerName: d.referrerPartnerName,
      industryCode: d.industryCode, contactName: d.contactName, contactTitle: d.contactTitle, contactPhone: d.contactPhone.includes('*') ? '' : d.contactPhone, intention: d.intention,
      budget: d.budget, expectedDealDate: d.expectedDealDate, ownerUserId: d.ownerUserId, clueLevel: d.clueLevel, nextFollowTime: d.nextFollowTime, demandId: d.demandId
    };
    if (d.contactPhone.includes('*')) {
      // 编辑需完整号码：走 plain 查看（留痕）
      form.data.contactPhone = (await getClue(row.clueId, true)).data.contactPhone;
    }
    userOptions.value = [{ userId: d.ownerUserId, nickName: d.ownerName || '', userName: '', deptName: d.ownerDeptName }];
    if (d.referrerPartnerId) partnerOptions.value = [{ partnerId: d.referrerPartnerId, partnerName: d.referrerPartnerName || '' }];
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
    if (form.data.clueId) {
      await editClue(form.data);
      ElMessage.success('已保存');
    } else {
      await addClue(form.data);
      ElMessage.success('线索已登记');
    }
    form.visible = false;
    detail.visible = false;
    load();
  } finally {
    form.saving = false;
  }
};

// ---------------------------------------------------------------- 详情 / 跟进
const detail = reactive<{ visible: boolean; loading: boolean; plain: boolean; data?: TsClueVo }>({ visible: false, loading: false, plain: false });
const stepActive = computed(() => {
  const s = detail.data?.clueStatus;
  if (s === CLUE_STATUS.CONVERTED) return 3;
  if (s === CLUE_STATUS.FOLLOWING) return 2;
  return 1;
});
const followRef = ref<FormInstance>();
const follow = reactive<{ visible: boolean; saving: boolean; data: TsClueFollowBo }>({ visible: false, saving: false, data: { clueId: '', followType: 'PHONE', content: '', clueLevel: '' } });
const followRules: FormRules = {
  followType: [{ required: true, message: '请选择跟进方式', trigger: 'change' }],
  content: [{ required: true, message: '请填写跟进内容', trigger: 'blur' }]
};
const loadDetail = async (clueId: number | string, plain = false) => {
  detail.loading = true;
  try {
    detail.data = (await getClue(clueId, plain)).data;
    detail.plain = plain;
  } finally {
    detail.loading = false;
  }
};
const openFollow = () => {
  if (!detail.data) return;
  follow.data = { clueId: detail.data.clueId, followType: 'PHONE', content: '', clueLevel: '' };
  follow.visible = true;
  nextTick(() => document.querySelector<HTMLTextAreaElement>('.follow-card textarea')?.focus());
};
const openDetail = async (row: TsClueVo, focus?: 'follow') => {
  detail.visible = true;
  await loadDetail(row.clueId);
  if (focus === 'follow' && detail.data?.canEdit) openFollow();
};
const viewPlain = () => detail.data && loadDetail(detail.data.clueId, true);
const saveFollow = async () => {
  await followRef.value?.validate();
  follow.saving = true;
  try {
    await followClue({ ...follow.data, clueLevel: follow.data.clueLevel || undefined });
    ElMessage.success('跟进已记录');
    follow.visible = false;
    await loadDetail(follow.data.clueId, detail.plain);
    load();
  } finally {
    follow.saving = false;
  }
};
const goOpportunity = (d: TsClueVo) => router.push({ path: '/sx2/eco-management/crm/opportunity', query: { opportunityId: String(d.opportunityId) } });

// ---------------------------------------------------------------- 转商机
const convertRef = ref<FormInstance>();
const convert = reactive<{ visible: boolean; saving: boolean; src?: TsClueVo; data: TsClueConvertBo }>({ visible: false, saving: false, data: { clueId: '' } });
const convertRules: FormRules = {
  expectedAmount: [{ required: true, message: '请输入预计金额', trigger: 'blur' }],
  expectedSignDate: [{ required: true, message: '请选择预计签约日期', trigger: 'change' }]
};
const openConvert = (row: TsClueVo) => {
  convert.src = row;
  convert.data = { clueId: row.clueId, opportunityName: row.clueName.slice(0, 60), expectedAmount: row.budget || undefined, expectedSignDate: row.expectedDealDate, decisionMaker: row.contactName, decisionTitle: row.contactTitle, memberUserIds: [] };
  convert.visible = true;
};
const doConvert = async () => {
  await convertRef.value?.validate();
  convert.saving = true;
  try {
    const oppId = (await convertClue(convert.data)).data;
    convert.visible = false;
    detail.visible = false;
    load();
    try {
      await ElMessageBox.confirm('已转为商机，是否前往商机管理继续推进？', '转化成功', { type: 'success', confirmButtonText: '前往商机', cancelButtonText: '留在本页' });
      router.push({ path: '/sx2/eco-management/crm/opportunity', query: { opportunityId: String(oppId) } });
    } catch {
      /* 留在本页 */
    }
  } finally {
    convert.saving = false;
  }
};

// ---------------------------------------------------------------- 失效 / 改派
const invalidRef = ref<FormInstance>();
const invalid = reactive({ visible: false, saving: false, data: { clueId: '' as number | string, invalidReason: '' } });
const openInvalid = (row: TsClueVo) => { invalid.data = { clueId: row.clueId, invalidReason: '' }; invalid.visible = true; };
const doInvalid = async () => {
  await invalidRef.value?.validate();
  invalid.saving = true;
  try {
    await invalidClue(invalid.data);
    ElMessage.success('已标记失效');
    invalid.visible = false;
    detail.visible = false;
    load();
  } finally {
    invalid.saving = false;
  }
};
const { run } = useConfirmAction();
const reassign = reactive<{ visible: boolean; saving: boolean; ownerUserId?: number | string }>({ visible: false, saving: false });
const openReassign = () => { reassign.ownerUserId = undefined; userOptions.value = []; reassign.visible = true; };
const doReassign = () =>
  run({ message: '确定改派该线索？原负责人待办将取消并通知新负责人。', successText: '已改派' }, () => reassignClue(detail.data!.clueId, reassign.ownerUserId!), async () => {
    reassign.visible = false;
    await loadDetail(detail.data!.clueId);
    load();
  });

onMounted(async () => {
  await load();
  if (route.query.clueId) openDetail({ clueId: String(route.query.clueId) } as TsClueVo);
  if (route.query.action === 'create') openForm();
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
  > .el-tabs {
    margin-bottom: 4px;
  }
}
.scope-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  &__hint {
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
// 超期提示文字 / 图例 / 行底色：全部走 Element 语义色 token
.od-text {
  font-size: 13px;
  color: var(--el-text-color-regular);
  &--warn {
    color: var(--el-color-warning-dark-2);
    font-weight: 600;
  }
  &--danger {
    color: var(--el-color-danger-dark-2);
    font-weight: 600;
  }
}
.od-legend {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-right: 12px;
}
.od-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  &--warn {
    background: var(--el-color-warning-light-9);
    border: 1px solid var(--el-color-warning-light-5);
  }
  &--danger {
    background: var(--el-color-danger-light-9);
    border: 1px solid var(--el-color-danger-light-5);
  }
}
// R8-C（UA-32）：逾期行不再整行铺色（同屏多行即「彩条表」），改为行首 3px 色条 + 首列文字着色
:deep(.el-table .row-od-warn) td:first-child,
:deep(.el-table .row-od-danger) td:first-child {
  position: relative;
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
  }
}
:deep(.el-table .row-od-warn) td:first-child::before {
  background: var(--el-color-warning);
}
:deep(.el-table .row-od-danger) td:first-child::before {
  background: var(--el-color-danger);
}
:deep(.el-table .row-od-danger) .ts-cell-sub {
  color: var(--el-color-danger);
}
.clue-detail {
  min-height: 120px;
}
.quick-ops {
  display: flex;
  gap: 8px;
}
</style>
