<!--
  标题：      spaceAdmin/eco/partner/index.vue
  功能：      P16 伙伴档案（行业空间端 · 生态管理）
  说明：      入驻审核通过后自动建档。列表（主体类型 / 身份 / 分级 / 合作状态 / 资质预警筛选）+ 电子档案抽屉（基本信息 / 资质材料 / 能力档案 / 账号权限 / 合作记录 / 评级流水）
              + 「查看完整」明文联系方式（写 ts_sensitive_view_log）+ 编辑档案 + 调整分级 + 导出档案清单（≤5000 行守卫）。
              【阶段 2 UI】按墨刀 _materials/ui/modao/space/035_P16-伙伴档案.png + 031–034（档案 4 页签）：
              ts-page → ts-page-head（右：导出档案清单）→ 单张 ts-card（竖排 ts-filter 3 列 + 工具行 + ts-table + 分页）→ ts-tip-bar；
              档案为多页签长内容，按规范保留 el-drawer.ts-drawer（头部 16/600），页签内 ts-desc + ts-table + ts-stat-grid；编辑 ts-dialog--md、调级 ts-dialog--sm。
              能力档案页签复用 /trustspace/capability/list?partnerId=（只读，无后端改动）；贡献指标复用 /partner/{id}/contribution。
  当前版本：   3.0
  创建信息：   AI研发(W3) 2026-12-12
  修改记录：
    - 2026-12-14：R9 UA-07：页头补统一空间徽标 SpaceBadge
    - 2026-12-14：R9 UA-59：编辑伙伴档案联系人区 3 列 → 2 列
    - 2026-12-14：R9 UA-66（部分）：档案抽屉「资质材料 / 合作记录」为空时隐藏页签（能力档案页签保留，含跳转入口）
    - 2026-12-13：阶段 2 UI 改版（R6）：列表骨架 + 档案抽屉 4 页签按 035/031–034 改版（W3）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">伙伴档案</div>
        <div class="ts-page-head__desc page-head__desc">通过审核的入驻伙伴建立完整电子档案（资质材料、账号权限、能力、交易贡献），档案信息与生态能力目录、伙伴管理同源。联系方式默认脱敏，「查看完整」将留痕。</div>
      </div>
      <div class="ts-page-head__extra">
        <space-badge />
        <el-button v-hasPermi="['ts:partner:export']" @click="handleExport">导出档案清单</el-button>
      </div>
    </div>

    <div class="ts-card table-card">
      <div class="ts-filter query-card" style="--ts-filter-cols: 3">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">搜索伙伴名称</label>
            <el-input v-model="query.keyword" placeholder="伙伴名称 / 编号 / 信用代码" clearable maxlength="50" @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">主体类型</label>
            <el-select v-model="query.subjectTypes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_subject_type" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">身份</label>
            <el-select v-model="query.role" clearable placeholder="全部">
              <el-option v-for="d in ts_partner_role" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">伙伴分级</label>
            <el-select v-model="query.partnerLevels" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_partner_level" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">合作状态</label>
            <el-select v-model="query.coopStatusList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_coop_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">资质状态</label>
            <el-select v-model="query.qualStatusList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_qual_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="reset">重置</el-button>
            <el-divider direction="vertical" />
            <el-checkbox v-model="query.expiringOnly" @change="search">仅看资质到期预警</el-checkbox>
          </div>
          <div class="ts-table-toolbar__right">共 {{ total }} 条</div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" @sort-change="onSortChange">
        <el-table-column prop="partnerNo" label="档案编号" width="150" />
        <el-table-column prop="partnerName" label="伙伴名称" min-width="230" sortable="custom">
          <template #default="{ row }">
            <div class="pname">
              <span class="pname__avatar" :class="avatarTone(row.partnerLevel)">{{ (row.partnerName || '?').charAt(0) }}</span>
              <div class="pname__main">
                <span class="ts-cell-title link" @click="openDetail(row)">{{ row.partnerName }}</span>
                <span class="ts-cell-sub">{{ row.contactName }} {{ row.contactPhone }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="roles" label="类型" width="150">
          <template #default="{ row }"><span v-for="r in (row.roles || '').split(',').filter(Boolean)" :key="r" class="ts-tag mr-1" :class="roleTagClass(r)">{{ dictLabel(ts_partner_role, r) }}</span></template>
        </el-table-column>
        <el-table-column prop="industryNames" label="行业" width="100" show-overflow-tooltip />
        <el-table-column prop="coopStartDate" label="入驻时间" width="110"><template #default="{ row }">{{ row.coopStartDate || parseTime(row.createTime, '{y}-{m}-{d}') || '—' }}</template></el-table-column>
        <el-table-column prop="partnerLevel" label="价值标签" width="160" sortable="custom">
          <template #default="{ row }">
            <span class="ts-tag" :class="levelTagClass(row.partnerLevel)">{{ dictLabel(ts_partner_level, row.partnerLevel) }}</span>
           <span v-if="row.ratingScore != null" class="ts-tag ts-tag--grey ml-1">评分 {{ row.ratingScore }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="coopStatus" label="合作状态" width="100" sortable="custom">
          <template #default="{ row }"><span :class="pillClass(row.coopStatus)">{{ dictLabel(ts_coop_status, row.coopStatus) }}</span></template>
        </el-table-column>
        <el-table-column prop="qualExpireDate" label="资质状态" width="170" sortable="custom">
          <template #default="{ row }">
            <span :class="pillClass(row.qualStatus || 'VALID')">{{ row.qualStatus === 'VALID' || !row.qualStatus ? '证照齐全' : dictLabel(ts_qual_status, row.qualStatus) }}</span>
           <span v-if="row.qualExpireDate" class="ts-cell-sub">至 {{ row.qualExpireDate }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="managerName" label="客户经理" width="90" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button type="primary" link @click="openDetail(row)">档案详情</el-button>
              <el-button v-hasPermi="['ts:partner:edit']" type="primary" link @click="openEdit(row)">编辑</el-button>
              <el-button v-hasPermi="['ts:partner:level']" type="primary" link @click="openLevel(row)">调级</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      <span>设计说明：电子档案 = 入驻申请单归档 + <b>伙伴档案表</b>（关联平台账号、入驻认证记录），资质证照文件复用 OSS 存储。档案页为只读聚合视图 + 材料下载；资质到期前 30 天标为「即将到期」并站内提醒。</span>
    </div>

    <!-- 伙伴电子档案抽屉（多页签，保留 ts-drawer） -->
    <el-drawer v-model="detail.visible" class="ts-drawer partner-archive-drawer" size="880px" destroy-on-close>
      <template #header><span>伙伴电子档案 · {{ detail.data?.partnerName || '' }}</span></template>
      <template v-if="detail.data">
        <div class="archive-head">
          <span class="ts-tag" :class="levelTagClass(detail.data.partnerLevel)">{{ dictLabel(ts_partner_level, detail.data.partnerLevel) }}</span>
          <span :class="pillClass(detail.data.coopStatus)">{{ dictLabel(ts_coop_status, detail.data.coopStatus) }}</span>
          <span class="text-gray-400">{{ detail.data.partnerNo }}</span>
        </div>
        <el-tabs v-model="detail.tab">
          <el-tab-pane label="基本信息" name="basic">
            <div class="ts-desc">
              <div class="ts-desc__item"><div class="ts-desc__label">档案编号</div><div class="ts-desc__value">{{ detail.data.partnerNo }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">主体名称</div><div class="ts-desc__value"><b>{{ detail.data.partnerName }}</b><span v-if="detail.data.displayName" class="text-gray-400 ml-1">（{{ detail.data.displayName }}）</span></div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">主体类型</div><div class="ts-desc__value"><span v-for="r in (detail.data.roles || '').split(',').filter(Boolean)" :key="r" class="ts-tag mr-1" :class="roleTagClass(r)">{{ dictLabel(ts_partner_role, r) }}</span><span class="text-gray-400">{{ dictLabel(ts_subject_type, detail.data.subjectType) }}</span></div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">行业</div><div class="ts-desc__value">{{ detail.data.industryNames || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">统一社会信用代码</div><div class="ts-desc__value">{{ full.data?.creditCode || detail.data.creditCode }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">入驻时间</div><div class="ts-desc__value">{{ detail.data.coopStartDate || parseTime(detail.data.createTime, '{y}-{m}-{d}') || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">平台账号</div><div class="ts-desc__value">{{ detail.data.accountUserName ? `${detail.data.accountUserName}（已开通）` : '未绑定' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">关联角色</div><div class="ts-desc__value">{{ (detail.data.roles || '').split(',').filter(Boolean).map((r) => dictLabel(ts_partner_role, r)).join('、') || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">法定代表人</div><div class="ts-desc__value">{{ full.data?.legalPerson || detail.data.legalPerson || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">客户经理</div><div class="ts-desc__value">{{ detail.data.managerName || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">联系人</div><div class="ts-desc__value">{{ full.data?.contactName || detail.data.contactName }} / {{ full.data?.contactPhone || detail.data.contactPhone }}<span class="text-gray-400 ml-1">{{ full.data?.contactEmail || detail.data.contactEmail || '' }}</span></div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">注册资本 / 成立</div><div class="ts-desc__value">{{ detail.data.registerCapital != null ? `${detail.data.registerCapital} 万` : '—' }} / {{ detail.data.establishDate || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">所在城市</div><div class="ts-desc__value">{{ detail.data.regionCity || '—' }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">最近合作</div><div class="ts-desc__value">{{ parseTime(detail.data.lastCoopTime, '{y}-{m}-{d}') || '—' }}</div></div>
              <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">能力标签</div><div class="ts-desc__value"><span v-for="t in (detail.data.capabilityTags || '').split(',').filter(Boolean)" :key="t" class="ts-tag ts-tag--grey mr-1">{{ t }}</span><span v-if="!detail.data.capabilityTags">—</span></div></div>
              <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">注册地址</div><div class="ts-desc__value">{{ detail.data.registerAddress || '—' }}</div></div>
              <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">经营范围</div><div class="ts-desc__value">{{ detail.data.businessScope || '—' }}</div></div>
              <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">能力描述</div><div class="ts-desc__value">{{ detail.data.capabilityDesc || '—' }}</div></div>
              <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">简介 / 备注</div><div class="ts-desc__value">{{ detail.data.intro || '—' }}<span v-if="detail.data.remark" class="text-gray-400"> · {{ detail.data.remark }}</span></div></div>
            </div>
            <div class="ts-stat-grid mt-3" style="--ts-stat-cols: 3">
              <div class="stat-card">
                <div class="stat-card__label">累计成交订单</div>
                <div class="stat-card__value">{{ contrib.data?.orderCount ?? '—' }}<span class="stat-card__unit">笔</span></div>
                <div class="stat-card__foot">近 90 天 {{ contrib.data?.recentOrderCount ?? '—' }} 笔</div>
              </div>
              <div class="stat-card">
                <div class="stat-card__label">服务评分</div>
                <div class="stat-card__value">{{ detail.data.ratingScore ?? '—' }}<span class="stat-card__unit">分</span></div>
                <div class="stat-card__foot">评级 {{ contrib.data?.ratingCount ?? 0 }} 次 · 任务 {{ contrib.data?.taskAccepted ?? 0 }}/{{ contrib.data?.taskTotal ?? 0 }}</div>
              </div>
              <div class="stat-card">
                <div class="stat-card__label">累计成交额</div>
                <div class="stat-card__value">{{ fmtWan(contrib.data?.orderAmount) }}<span class="stat-card__unit">万元</span></div>
                <div class="stat-card__foot">手工贡献 {{ fmtWan(contrib.data?.manualContribution) }} 万元</div>
              </div>
            </div>
            <div class="ts-tip-bar ts-tip-bar--plain mt-3">伙伴档案由入驻审核通过后自动建档，随交易与协同数据持续更新；变更全程留痕。</div>
          </el-tab-pane>

          <el-tab-pane v-if="detail.data.qualifications?.length" name="qual"><template #label>资质材料<span v-if="detail.data.qualifications?.length" class="ts-tabs__count">{{ detail.data.qualifications?.length }}</span></template>
            <div class="ts-section-title">资质材料（电子档案柜）</div>
            <el-alert v-if="expiringCount" type="warning" :closable="false" show-icon class="mb-3" :title="`${expiringCount} 项资质即将到期或已过期，请提醒伙伴更新`" />
            <div v-if="detail.data.qualifications?.length" class="qual-grid">
              <div v-for="q in detail.data.qualifications" :key="q.qualId" class="qual-card" :class="[{ 'is-ready': !!q.url }, qualTone(q.status)]" @click="q.url && openUrl(q.url)">
                <div class="qual-card__name">{{ q.fileName || q.qualName || qualTypeLabel(q.qualType) }}</div>
                <div class="qual-card__meta">
                  <span :class="pillClass(q.status)">{{ dictLabel(ts_qual_status, q.status) }}</span>
                 <span v-if="q.certNo" class="text-gray-400">{{ q.certNo }}</span>
                </div>
                <div class="qual-card__hint">{{ q.validUntil ? `有效期至 ${q.validUntil}` : '长期有效' }}<span v-if="q.issuer"> · {{ q.issuer }}</span></div>
              </div>
            </div>
            <div v-else class="ts-empty">暂无资质材料</div>
            <div class="ts-tip-bar ts-tip-bar--plain mt-3">资质证照临期自动提醒（到期前 30 天站内消息推送），档案变更留痕。</div>
          </el-tab-pane>

          <el-tab-pane name="cap"><template #label>能力档案<span v-if="caps.rows.length" class="ts-tabs__count">{{ caps.rows.length }}</span></template>
            <el-table v-loading="caps.loading" :data="caps.rows" class="ts-table" size="small">
              <el-table-column prop="capabilityName" label="能力名称" min-width="180"><template #default="{ row }"><span class="ts-cell-title">{{ row.capabilityName }}</span><span class="ts-cell-sub">{{ row.capabilityNo }}</span></template></el-table-column>
              <el-table-column prop="capabilityType" label="能力类型" width="120"><template #default="{ row }"><span class="ts-tag">{{ dictLabel(ts_capability_type, row.capabilityType) }}</span></template></el-table-column>
              <el-table-column prop="sceneTags" label="应用场景" min-width="160"><template #default="{ row }"><span v-for="t in (row.sceneTags || '').split(',').filter(Boolean)" :key="t" class="ts-tag ts-tag--grey mr-1">{{ t }}</span><span v-if="!row.sceneTags">—</span></template></el-table-column>
              <el-table-column prop="serviceContent" label="服务内容" min-width="200" show-overflow-tooltip />
              <el-table-column prop="status" label="状态" width="80"><template #default="{ row }"><span :class="pillClass(row.status === '0' ? 'ENABLED' : 'DISABLED')">{{ row.status === '0' ? '启用' : '停用' }}</span></template></el-table-column>
            </el-table>
            <div class="mt-3"><el-button size="small" @click="goCapability">查看生态能力目录 →</el-button></div>
            <div class="ts-tip-bar ts-tip-bar--plain mt-3">能力档案与生态能力目录同源维护，能力资源库沉淀。</div>
          </el-tab-pane>

          <el-tab-pane label="账号权限" name="account">
            <el-table :data="accountRows" class="ts-table" size="small">
              <el-table-column prop="account" label="平台账号" min-width="160" />
              <el-table-column label="角色" min-width="200"><template #default="{ row }"><span v-for="r in row.roles" :key="r" class="ts-tag mr-1" :class="roleTagClass(r)">{{ dictLabel(ts_partner_role, r) }}</span><span v-if="!row.roles.length">—</span></template></el-table-column>
              <el-table-column label="可见菜单范围" min-width="220"><template #default="{ row }">{{ row.scope }}</template></el-table-column>
              <el-table-column label="状态" width="90"><template #default="{ row }"><span :class="pillClass(row.enabled ? 'ENABLED' : 'DISABLED')">{{ row.enabled ? '启用' : '未绑定' }}</span></template></el-table-column>
            </el-table>
            <div class="ts-tip-bar ts-tip-bar--plain mt-3">账号随入驻审核通过时绑定并自动授予卖方 / 服务商角色；权限走统一菜单驱动机制。</div>
          </el-tab-pane>

          <el-tab-pane v-if="detail.data.coopLogs?.length" name="coop"><template #label>合作记录<span v-if="detail.data.coopLogs?.length" class="ts-tabs__count">{{ detail.data.coopLogs?.length }}</span></template>
            <el-timeline v-if="detail.data.coopLogs?.length" class="ts-timeline">
              <el-timeline-item v-for="l in detail.data.coopLogs" :key="l.logId" :timestamp="parseTime(l.logTime) || ''" placement="top" :type="coopTone(l.logType)">
                <b>{{ coopTypeLabel(l.logType) }}</b> · {{ l.title }}
               <span v-if="l.score != null" class="ml-2 text-warning">评分 {{ l.score }}</span>
               <span v-if="l.amount != null" class="ml-2 text-success">金额 ¥{{ l.amount }}</span>
                <div class="text-gray-500 text-12px">{{ l.operatorName }}<span v-if="l.result"> · {{ l.result }}</span><span v-if="l.content"> · {{ l.content }}</span></div>
              </el-timeline-item>
            </el-timeline>
            <div v-else class="ts-empty">暂无合作记录</div>
          </el-tab-pane>

          <el-tab-pane name="level"><template #label>评级流水<span v-if="detail.data.levelLogs?.length" class="ts-tabs__count">{{ detail.data.levelLogs?.length }}</span></template>
            <el-table :data="detail.data.levelLogs || []" class="ts-table" size="small">
              <el-table-column prop="operateTime" label="时间" width="160"><template #default="{ row }">{{ parseTime(row.operateTime, '{y}-{m}-{d} {h}:{i}') }}</template></el-table-column>
              <el-table-column label="变更" width="180"><template #default="{ row }">{{ dictLabel(ts_partner_level, row.fromLevel) }} → <b>{{ dictLabel(ts_partner_level, row.toLevel) }}</b></template></el-table-column>
              <el-table-column prop="reason" label="原因" min-width="200" show-overflow-tooltip />
              <el-table-column prop="operatorName" label="操作人" width="100" />
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </template>
      <template #footer>
        <el-button v-hasPermi="['ts:partner:viewContact']" :loading="full.loading" :disabled="!!full.data" @click="viewFull">{{ full.data ? '已显示完整信息' : '查看完整（留痕）' }}</el-button>
        <el-button v-hasPermi="['ts:partner:level']" @click="detail.data && openLevel(detail.data)">调级</el-button>
        <el-button v-hasPermi="['ts:partner:edit']" type="primary" @click="detail.data && openEdit(detail.data)">编辑</el-button>
      </template>
    </el-drawer>

    <!-- 编辑档案 -->
    <el-dialog v-model="edit.visible" title="编辑伙伴档案" class="ts-dialog ts-dialog--md" align-center destroy-on-close append-to-body>
      <el-form ref="editRef" :model="edit.data" :rules="editRules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="展示名称" prop="displayName"><el-input v-model="edit.data.displayName" maxlength="100" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="客户经理" prop="managerUserId">
            <el-select v-model="edit.data.managerUserId" filterable remote clearable :remote-method="searchUsers" :loading="userLoading" placeholder="输入姓名搜索" @change="onManagerChange">
              <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.userName)" :value="u.userId" />
            </el-select>
          </el-form-item></el-col>
          <el-col :span="24"><el-form-item label="能力标签" prop="capabilityTags">
            <el-select v-model="edit.tags" multiple filterable allow-create default-first-option :multiple-limit="10" placeholder="输入后回车，最多 10 个" style="width: 100%">
              <el-option v-for="t in edit.tags" :key="t" :label="t" :value="t" />
            </el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系人" prop="contactName"><el-input v-model="edit.data.contactName" maxlength="30" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系电话" prop="contactPhone"><el-input v-model="edit.data.contactPhone" maxlength="11" placeholder="留空不修改" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系邮箱" prop="contactEmail"><el-input v-model="edit.data.contactEmail" maxlength="60" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="所在城市" prop="regionCity"><el-input v-model="edit.data.regionCity" maxlength="30" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="注册地址" prop="registerAddress"><el-input v-model="edit.data.registerAddress" maxlength="200" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="简介" prop="intro"><el-input v-model="edit.data.intro" type="textarea" :rows="3" maxlength="1000" show-word-limit /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="备注" prop="remark"><el-input v-model="edit.data.remark" type="textarea" :rows="2" maxlength="500" show-word-limit /></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="edit.visible = false">取消</el-button>
        <el-button type="primary" :loading="edit.saving" @click="saveEdit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 调整分级 -->
    <el-dialog v-model="level.visible" :title="`调整分级 · ${level.row?.partnerName || ''}`" class="ts-dialog ts-dialog--sm" align-center destroy-on-close append-to-body>
      <el-form ref="levelRef" :model="level.data" :rules="levelRules" label-position="top">
        <el-form-item label="当前分级"><span class="ts-tag" :class="levelTagClass(level.row?.partnerLevel)">{{ dictLabel(ts_partner_level, level.row?.partnerLevel) }}</span></el-form-item>
        <el-form-item label="目标分级" prop="toLevel">
          <el-radio-group v-model="level.data.toLevel">
            <el-radio-button v-for="d in ts_partner_level" :key="d.value" :value="d.value" :disabled="d.value === level.row?.partnerLevel">{{ d.label }}</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="调整原因" prop="reason"><el-input v-model="level.data.reason" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="必填，将写入评级流水" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="level.visible = false">取消</el-button>
        <el-button type="primary" :loading="level.saving" @click="saveLevel">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="EcoPartner">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { download as sx2aDownload } from '@sx2a/utils/download';
import { fmtUser } from '@sx2a/utils/trustspace/format';
import { listPartner, getPartner, getPartnerFull, editPartner, changePartnerLevel, getPartnerContribution } from '@sx2a/api/trustspace/partner';
import { listCapability } from '@sx2a/api/trustspace/capability';
import type { TsCapabilityVo } from '@sx2a/api/trustspace/capability/types';
import type { TsPartnerBo, TsPartnerContactVo, TsPartnerContributionVo, TsPartnerLevelBo, TsPartnerQuery, TsPartnerVo, PartnerLevel } from '@sx2a/api/trustspace/partner/types';
import { pillClass } from '@sx2a/enums/trustspace';
import { usePageList } from '@sx2a/hooks/trustspace';
import { parseTime } from '@sx2a/utils/ruoyi';
import { searchUserOptions } from '@sx2a/api/trustspace/common';
import type { TsUserOptionVo } from '@sx2a/api/trustspace/types';
import type { FormInstance, FormRules } from 'element-plus';
import SpaceBadge from '@sx2a/components/trustspace/SpaceBadge.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const { ts_partner_level, ts_coop_status, ts_qual_status, ts_subject_type, ts_partner_role, ts_capability_type } = toRefs<any>(
  sx2aUseDict('ts_partner_level', 'ts_coop_status', 'ts_qual_status', 'ts_subject_type', 'ts_partner_role', 'ts_capability_type')
);
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const levelTagClass = (l?: string) => (l === 'STRATEGIC' ? 'ts-tag--danger' : l === 'CORE' ? 'ts-tag--warning' : 'ts-tag--grey');
const avatarTone = (l?: string) => (l === 'STRATEGIC' ? 'is-danger' : l === 'CORE' ? 'is-warning' : 'is-primary');
const roleTagClass = (r?: string) => (({ SELLER: 'ts-tag--success', PROVIDER: 'ts-tag--warning', BUYER: '' }) as Record<string, string>)[r || ''] ?? 'ts-tag--grey';
const qualTone = (s?: string) => (s === 'EXPIRED' ? 'is-expired' : s === 'EXPIRING' ? 'is-expiring' : '');
const fmtWan = (n?: number | string | null) => (n == null || n === '' ? '—' : (Number(n) / 10000).toLocaleString('zh-CN', { maximumFractionDigits: 2 }));
const openUrl = (u: string) => window.open(u, '_blank');
const goCapability = () => router.push({ path: '/sx2/industry-space/eco/capability', query: detail.data ? { partnerId: String(detail.data.partnerId) } : {} });
const qualTypeLabel = (t?: string) => ({ LICENSE: '营业执照', CERT: '资质证明', OTHER: '其他' })[t || ''] || t || '-';
const coopTypeLabel = (t?: string) => ({ STATUS: '状态变更', TASK: '任务', DELIVERY: '交付', ACCEPT: '验收', RATING: '评级', CONTRIBUTION: '贡献' })[t || ''] || t || '-';
const coopTone = (t?: string) => (t === 'RATING' ? 'warning' : t === 'CONTRIBUTION' ? 'success' : t === 'STATUS' ? 'info' : 'primary');

const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange, buildParams } = usePageList<TsPartnerQuery, TsPartnerVo>({
  fetcher: listPartner,
  initialQuery: () => ({ keyword: '', partnerLevels: [], coopStatusList: [], subjectTypes: [], qualStatusList: [], role: '', expiringOnly: false }),
  sortable: ['partnerName', 'partnerLevel', 'coopStatus', 'ratingScore', 'qualExpireDate', 'lastCoopTime', 'createTime']
});

// ---------------------------------------------------------------- 详情 / 查看完整
const detail = reactive<{ visible: boolean; tab: string; data?: TsPartnerVo }>({ visible: false, tab: 'basic' });
const full = reactive<{ loading: boolean; data?: TsPartnerContactVo }>({ loading: false });
const expiringCount = computed(() => (detail.data?.qualifications || []).filter((q) => q.status && q.status !== 'VALID').length);
// 贡献指标（复用 P18 接口，失败静默）/ 能力档案（复用 P17 列表接口 partnerId 过滤）/ 账号权限（档案已有字段聚合）
const contrib = reactive<{ data?: TsPartnerContributionVo }>({});
const caps = reactive<{ loading: boolean; rows: TsCapabilityVo[] }>({ loading: false, rows: [] });
const accountRows = computed(() => {
  const d = detail.data;
  if (!d) return [];
  const roles = (d.roles || '').split(',').filter(Boolean);
  return [{ account: d.accountUserName || '—', roles, scope: roles.length ? '伙伴门户 / 我的任务 / 消息中心' : '—', enabled: !!d.accountUserId }];
});
const openDetail = async (row: TsPartnerVo) => {
  detail.data = (await getPartner(row.partnerId)).data;
  detail.tab = 'basic';
  full.data = undefined;
  contrib.data = undefined;
  caps.rows = [];
  detail.visible = true;
  getPartnerContribution(row.partnerId).then((r) => (contrib.data = r.data)).catch(() => undefined);
  caps.loading = true;
  listCapability({ pageNum: 1, pageSize: 50, partnerId: row.partnerId, capSource: 'PARTNER' } as any).then((r: any) => (caps.rows = r.rows || [])).catch(() => undefined).finally(() => (caps.loading = false));
};
const viewFull = async () => {
  if (!detail.data || full.data) return;
  full.loading = true;
  try {
    full.data = (await getPartnerFull(detail.data.partnerId)).data;
    ElMessage.success('已显示完整联系方式，本次查看已留痕');
  } finally {
    full.loading = false;
  }
};

// ---------------------------------------------------------------- 编辑
const editRef = ref<FormInstance>();
const edit = reactive<{ visible: boolean; saving: boolean; data: TsPartnerBo; tags: string[] }>({ visible: false, saving: false, data: { partnerId: '' }, tags: [] });
const editRules: FormRules = {
  contactPhone: [{ pattern: /^$|^1\d{10}$/, message: '手机号须为 11 位', trigger: 'blur' }],
  contactEmail: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }]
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
const onManagerChange = (uid: number | string) => {
  const u = userOptions.value.find((x) => x.userId === uid);
  edit.data.managerName = u?.nickName;
};
const openEdit = async (row: TsPartnerVo) => {
  const d = (await getPartner(row.partnerId)).data;
  edit.data = {
    partnerId: d.partnerId, displayName: d.displayName, managerUserId: d.managerUserId, managerName: d.managerName, contactName: d.contactName,
    contactPhone: '', contactEmail: '', regionCity: d.regionCity, registerAddress: d.registerAddress, intro: d.intro, remark: d.remark
  };
  edit.tags = (d.capabilityTags || '').split(',').filter(Boolean);
  if (d.managerUserId) userOptions.value = [{ userId: d.managerUserId, nickName: d.managerName || '', userName: '' }];
  edit.visible = true;
};
const saveEdit = async () => {
  await editRef.value?.validate();
  edit.saving = true;
  try {
    const bo: TsPartnerBo = { ...edit.data, capabilityTags: edit.tags.join(',') };
    // 脱敏字段留空表示不修改
    if (!bo.contactPhone) delete bo.contactPhone;
    if (!bo.contactEmail) delete bo.contactEmail;
    await editPartner(bo);
    ElMessage.success('已保存');
    edit.visible = false;
    load();
    if (detail.visible && detail.data) detail.data = (await getPartner(detail.data.partnerId)).data;
  } finally {
    edit.saving = false;
  }
};

// ---------------------------------------------------------------- 调级
const levelRef = ref<FormInstance>();
const level = reactive<{ visible: boolean; saving: boolean; row?: TsPartnerVo; data: TsPartnerLevelBo }>({ visible: false, saving: false, data: { toLevel: 'NORMAL', reason: '' } });
const levelRules: FormRules = {
  toLevel: [{ required: true, message: '请选择目标分级', trigger: 'change' }],
  reason: [{ required: true, message: '请填写调整原因', trigger: 'blur' }]
};
const openLevel = (row: TsPartnerVo) => {
  level.row = row;
  level.data = { toLevel: (row.partnerLevel === 'NORMAL' ? 'CORE' : 'NORMAL') as PartnerLevel, reason: '' };
  level.visible = true;
};
const saveLevel = async () => {
  await levelRef.value?.validate();
  level.saving = true;
  try {
    await changePartnerLevel(level.row!.partnerId, level.data);
    ElMessage.success('分级已调整，已写入评级流水');
    level.visible = false;
    load();
    if (detail.visible && detail.data) detail.data = (await getPartner(detail.data.partnerId)).data;
  } finally {
    level.saving = false;
  }
};

// ---------------------------------------------------------------- 导出
const handleExport = () => {
  const p = buildParams() as Record<string, any>;
  Object.keys(p).forEach((k) => Array.isArray(p[k]) && (p[k] = p[k].join(',')));
  sx2aDownload('/trustspace/partner/export', p, `伙伴名单_${new Date().getTime()}.xlsx`);
};
</script>

<style lang="scss" scoped>
.ts-card.table-card {
  > .ts-filter,
  > .pagination-container {
    flex-shrink: 0;
  }
}
.ts-filter { margin-bottom: 12px; }
.ts-table-toolbar .el-divider--vertical { margin: 0 4px; }
.text-12px { font-size: 12px; }
.text-warning { color: var(--el-color-warning); }
.text-success { color: var(--el-color-success); }
// 伙伴名称列：首字头像（墨刀 035）
// TODO(UI)：若其他包也需要「首字头像」可提为积木 ts-avatar
.pname {
  display: flex;
  align-items: center;
  gap: 10px;
  &__avatar {
    flex: 0 0 28px;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    color: var(--el-color-white);
    background: var(--el-color-primary);
    &.is-warning { background: var(--el-color-warning); }
    &.is-danger { background: var(--el-color-danger); }
  }
  &__main { display: flex; flex-direction: column; min-width: 0; }
}
.archive-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 13px;
}
.stat-card__unit { font-size: 13px; font-weight: 400; color: var(--el-text-color-secondary); margin-left: 4px; }
.stat-card__foot { font-size: 12px; color: var(--el-text-color-secondary); margin-top: 6px; }
// 资质档案柜卡（墨刀 032）
.qual-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.qual-card {
  border: 1px dashed var(--el-border-color);
  background: var(--el-fill-color-lighter);
  border-radius: var(--app-radius-md, 4px);
  padding: 14px 12px;
  text-align: center;
  &.is-ready { cursor: pointer; &:hover { border-color: var(--el-color-primary); } }
  &.is-expiring { border-color: var(--el-color-warning-light-5); background: var(--el-color-warning-light-9); }
  &.is-expired { border-color: var(--el-color-danger-light-5); background: var(--el-color-danger-light-9); }
  &__name { font-size: 13px; color: var(--el-text-color-primary); word-break: break-all; }
  &__meta { margin-top: 6px; display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; font-size: 12px; }
  &__hint { margin-top: 4px; font-size: 12px; color: var(--el-text-color-secondary); }
}
.ts-timeline {
  padding-left: 4px;
  :deep(.el-timeline-item) { padding-bottom: 12px; }
  :deep(.el-timeline-item__timestamp) { font-size: 12px; }
}
</style>
