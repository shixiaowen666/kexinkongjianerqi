<!--
  标题：      spaceAdmin/eco/entry/index.vue
  功能：      P14 入驻与资质审核（行业空间端 · 生态管理；P15 代填入口已按 F-11 移除，仅保留编辑）
  说明：      列表（渠道 / 状态 / 身份筛选 + 待审核优先）+ 代填弹窗（招商 / 伙伴推荐渠道，主体信息 + 资质表格 + 附件，保存待提交 / 提交）
              + 入驻审核弹窗（四步进度 + 主体描述 ts-desc + 资质材料预览(留痕) / 打包下载 + 流转时间线 + 审核：分级 / 绑定账号 / 客户经理 / 通过 / 驳回(意见必填)）。
              状态值用 enums/trustspace，展示走字典 ts_partner_audit_status / ts_join_channel / ts_partner_role / ts_subject_type。
              【阶段 2 UI】按墨刀 _materials/ui/modao/space/025_P14-入驻与资质审核.png + 024_P14-I01-弹窗-入驻审核.png：
              ts-page → ts-page-head → ts-stat-grid 三指标卡 → 单张 ts-card（竖排 ts-filter + 工具行 + ts-table + 分页）→ ts-tip-bar；
              审核弹窗 el-dialog.ts-dialog--lg.entry-audit-dialog（ts-steps 4 步 + ts-desc + 资质卡片 + *审核意见 + 驳回/审核通过）。
              保留 .query-card / .page-head / .table-card / .el-dialog .el-steps 等选择器（e2e_w3_eco.py 依赖）。
  当前版本：   3.0
  创建信息：   AI研发(W3) 2026-12-11
  修改记录：
    - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
    - 2026-12-14：R10 UA-16：3 张统计卡改 stat-card--compact 横排
    - 2026-12-14：R9 UA-07：页头补统一空间徽标 SpaceBadge
    - 2026-12-13：阶段 2 UI 改版（R6）：列表页骨架 + 审核弹窗按 025/024 改版（W3）
    - 2026-12-14：R9 UA-59：编辑弹窗联系人区 3 列 → 2 列（审核弹窗「建档设置」三项保持等宽 3 列）
    - 2026-12-13：R7 F-11：移除「+ 代录入驻」按钮与 ?action=create 新建入口，表单弹窗仅保留编辑用途（后端端点 / 权限码 ts:partnerApply:add 保留）（W3）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">入驻与资质审核</div>
        <div class="ts-page-head__desc page-head__desc">为数据提供方、需求方、服务商提供统一上入驻入口：在线填写信息、提交资质证明；审核通过后建立电子档案、开通账号与权限（HB-{行业}-xxxxx 编号 / 资质归档 / 授予卖方或服务商角色）。</div>
      </div>
      <div class="ts-page-head__extra"><space-badge /></div>
    </div>

    <!-- R10 UA-16：3 张统计卡改 stat-card--compact 横排（数字 + 标签 + 右侧说明），不再留白 -->
    <div class="ts-stat-grid" style="--ts-stat-cols: 3">
      <div class="stat-card stat-card--compact">
        <div class="stat-card__value">{{ stats.total }}<span class="stat-card__unit">家</span></div>
        <div class="stat-card__label">累计入驻主体</div>
        <div class="stat-card__hint">含审核中 / 已驳回</div>
      </div>
      <div class="stat-card stat-card--compact stat-card--clickable" @click="quickPending">
        <div class="stat-card__value" :class="{ 'text-warning': stats.pending }">{{ stats.pending }}<span class="stat-card__unit">单</span></div>
        <div class="stat-card__label">待审核入驻</div>
        <div class="stat-card__hint">点击筛选</div>
      </div>
      <div class="stat-card stat-card--compact">
        <div class="stat-card__value">{{ stats.month }}<span class="stat-card__unit">家</span></div>
        <div class="stat-card__label">本月新入驻</div>
        <div class="stat-card__hint">本月提交</div>
      </div>
    </div>

    <div class="ts-card table-card">
      <div class="ts-filter query-card" style="--ts-filter-cols: 3">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">搜索主体名称</label>
            <el-input v-model="query.keyword" placeholder="主体名称 / 申请编号 / 信用代码" clearable maxlength="50" @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">主体类型</label>
            <el-select v-model="query.subjectTypes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_subject_type" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">状态</label>
            <el-select v-model="query.auditStatusList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_partner_audit_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">申请身份</label>
            <el-select v-model="query.applyRoles" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_partner_role" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">入驻渠道</label>
            <el-select v-model="query.joinChannels" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_join_channel" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">申请时间</label>
            <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" />
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
            <el-divider direction="vertical" />
            <el-checkbox v-model="query.mineOnly" @change="search">仅看我代填的</el-checkbox>
          </div>
          <div class="ts-table-toolbar__right">共 {{ total }} 条，默认待审核优先</div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" @sort-change="onSortChange">
        <el-table-column prop="applyNo" label="申请编号" width="170" />
        <el-table-column prop="subjectName" label="申请主体" min-width="220" sortable="custom">
          <template #default="{ row }">
            <span class="ts-cell-title link" @click="openDetail(row)">{{ row.subjectName }}</span>
            <span class="ts-cell-sub">{{ row.contactName }} {{ row.contactPhone }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="subjectType" label="主体类型" width="120">
          <template #default="{ row }"><span class="ts-tag" :class="roleTagClass(row.applyRole)">{{ dictLabel(ts_partner_role, row.applyRole) }}</span></template>
        </el-table-column>
        <el-table-column prop="industryNames" label="行业" width="120" show-overflow-tooltip />
        <el-table-column prop="joinChannel" label="渠道" width="90">
          <template #default="{ row }">
            <span>{{ dictLabel(ts_join_channel, row.joinChannel) }}</span>
            <el-tooltip v-if="row.recommenderName" :content="`推荐：${row.recommenderName}`"><el-icon class="ml-1 text-gray-400"><InfoFilled /></el-icon></el-tooltip>
          </template>
        </el-table-column>
        <el-table-column prop="applyTime" label="申请时间" width="120" sortable="custom">
          <template #default="{ row }">{{ parseTime(row.applyTime || row.createTime, '{y}-{m}-{d}') }}</template>
        </el-table-column>
        <el-table-column prop="auditStatus" label="状态" width="100" sortable="custom">
          <template #default="{ row }"><span :class="pillClass(row.auditStatus)">{{ dictLabel(ts_partner_audit_status, row.auditStatus) }}</span></template>
        </el-table-column>
        <el-table-column label="备注" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ remarkOf(row) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button v-if="row.auditStatus === ApproveStatus.PENDING && canApprove" type="primary" link @click="openDetail(row)">审核</el-button>
              <el-button v-else type="primary" link @click="openDetail(row)">{{ row.auditStatus === ApproveStatus.APPROVED ? '查看档案' : '申请表' }}</el-button>
              <el-button v-if="row.canEdit" type="primary" link @click="openForm(row)">编辑</el-button>
              <el-button v-if="row.canEdit" type="danger" link @click="handleRemove(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      <span>设计说明：<b>复用一期</b>企业认证流程（含审批），扩展「服务商」主体类型；资质材料清单按主体类型配置。审核通过后自动建档、开通账号并授予卖方 / 服务商角色；<b>全流程不涉及基础支撑平台</b>。</span>
    </div>

    <!-- 编辑入驻申请（F-11：代录新建入口已移除，仅保留对待提交 / 被驳回申请的编辑；新入驻一律走门户 /space/{slug}/join） -->
    <el-dialog v-model="form.visible" title="编辑入驻申请" class="ts-dialog ts-dialog--lg entry-form-dialog" align-center destroy-on-close append-to-body>
      <div class="ts-tip-bar ts-tip-bar--plain mb-4">修改后「提交审核」将重新进入管理员审核队列；审核通过将自动建立伙伴档案并生成 HB 编号。新入驻申请请引导企业在门户「入驻申请」栏目在线填报。</div>
      <el-form ref="formRef" :model="form.data" :rules="rules" label-width="110px">
        <div class="ts-section-title">主体信息</div>
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="主体名称" prop="subjectName"><el-input v-model="form.data.subjectName" maxlength="100" placeholder="企业 / 机构全称" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="信用代码" prop="creditCode"><el-input v-model="form.data.creditCode" maxlength="18" placeholder="18 位统一社会信用代码" @input="(v: string) => (form.data.creditCode = v.toUpperCase())" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="主体类型" prop="subjectType">
            <el-select v-model="form.data.subjectType" placeholder="请选择"><el-option v-for="d in ts_subject_type" :key="d.value" :label="d.label" :value="d.value" /></el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="申请身份" prop="applyRole">
            <el-select v-model="form.data.applyRole" placeholder="请选择"><el-option v-for="d in ts_partner_role" :key="d.value" :label="d.label" :value="d.value" /></el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="所属行业" prop="industryCodes">
            <el-select v-model="form.industries" multiple :multiple-limit="3" placeholder="最多 3 个">
              <el-option v-for="i in INDUSTRIES" :key="i.code" :label="i.name" :value="i.code">
                <span class="flex items-center gap-2"><span class="dotc" :style="{ background: i.color }" />{{ i.name }}</span>
              </el-option>
            </el-select>
          </el-form-item></el-col>
          <el-col :span="12"><el-form-item label="法定代表人" prop="legalPerson"><el-input v-model="form.data.legalPerson" maxlength="20" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="注册资本(万)" prop="registerCapital"><el-input-number v-model="form.data.registerCapital" :min="0" :precision="2" controls-position="right" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="成立日期" prop="establishDate"><el-date-picker v-model="form.data.establishDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="注册地址" prop="registerAddress"><el-input v-model="form.data.registerAddress" maxlength="200" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="经营范围" prop="businessScope"><el-input v-model="form.data.businessScope" type="textarea" :rows="2" maxlength="1000" show-word-limit /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="能力描述" prop="capabilityDesc"><el-input v-model="form.data.capabilityDesc" type="textarea" :rows="2" maxlength="1000" show-word-limit placeholder="数据资源、技术能力、服务案例…" /></el-form-item></el-col>
        </el-row>
        <div class="ts-section-title">联系人与渠道</div>
        <el-row :gutter="16">
          <!-- R9 UA-59：联系人区 3 列 → 2 列，与上方主体信息同栅格 -->
          <el-col :span="12"><el-form-item label="联系人" prop="contactName"><el-input v-model="form.data.contactName" maxlength="30" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系电话" prop="contactPhone"><el-input v-model="form.data.contactPhone" maxlength="11" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系邮箱" prop="contactEmail"><el-input v-model="form.data.contactEmail" maxlength="60" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="入驻渠道" prop="joinChannel">
            <el-radio-group v-model="form.data.joinChannel">
              <el-radio-button value="INVEST">招商</el-radio-button>
              <el-radio-button value="REFERRAL">伙伴推荐</el-radio-button>
            </el-radio-group>
          </el-form-item></el-col>
          <el-col v-if="form.data.joinChannel === 'REFERRAL'" :span="24"><el-form-item label="推荐伙伴" prop="recommenderId">
            <el-select v-model="form.data.recommenderId" filterable remote :remote-method="searchPartners" :loading="partnerLoading" placeholder="输入伙伴名称搜索">
              <el-option v-for="p in partnerOptions" :key="p.partnerId" :label="`${p.partnerName}（${p.partnerNo}）`" :value="p.partnerId" />
            </el-select>
          </el-form-item></el-col>
          <el-col :span="24"><el-form-item label="入驻说明" prop="joinDesc"><el-input v-model="form.data.joinDesc" type="textarea" :rows="2" maxlength="500" show-word-limit placeholder="合作意向、推荐理由等" /></el-form-item></el-col>
        </el-row>
        <div class="ts-section-title">资质材料 <span class="ts-section-title__sub">（提交时至少 1 份营业执照）</span></div>
        <el-table :data="form.data.qualifications" size="small" class="ts-table mb-2">
          <el-table-column label="类型" width="130">
            <template #default="{ row }">
              <el-select v-model="row.qualType" size="small"><el-option v-for="q in QUAL_TYPES" :key="q.value" :label="q.label" :value="q.value" /></el-select>
            </template>
          </el-table-column>
          <el-table-column label="资质名称" min-width="150"><template #default="{ row }"><el-input v-model="row.qualName" size="small" maxlength="100" /></template></el-table-column>
          <el-table-column label="证书编号" width="140"><template #default="{ row }"><el-input v-model="row.certNo" size="small" maxlength="60" /></template></el-table-column>
          <el-table-column label="发证机构" width="150"><template #default="{ row }"><el-input v-model="row.issuer" size="small" maxlength="100" /></template></el-table-column>
          <el-table-column label="有效期止" width="150"><template #default="{ row }"><el-date-picker v-model="row.validUntil" type="date" value-format="YYYY-MM-DD" size="small" style="width: 100%" /></template></el-table-column>
          <el-table-column label="关联文件" width="150">
            <template #default="{ $index }">
              <el-tooltip v-if="qualFileName($index)" :content="qualFileName($index)"><span class="ts-tag ts-tag--success file-tag">{{ qualFileName($index) }}</span></el-tooltip>
              <span v-else class="text-gray-400">第 {{ $index + 1 }} 个上传文件</span>
            </template>
          </el-table-column>
          <el-table-column label="" width="60" align="center">
            <template #default="{ $index }"><el-button type="danger" link @click="form.data.qualifications.splice($index, 1)">移除</el-button></template>
          </el-table-column>
        </el-table>
        <el-button size="small" @click="addQual">+ 添加资质</el-button>
        <el-form-item label="资质文件" class="mt-3" prop="attachmentOssIds">
          <file-upload v-model="form.attachments" :limit="10" :file-size="20" :file-type="['pdf', 'png', 'jpg', 'jpeg']" />
          <div class="text-gray-400 text-12px">上传的文件按顺序依次关联到上方资质行；多余文件作为其他附件保存。</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="form.visible = false">取消</el-button>
        <el-button :loading="form.saving" @click="save(false)">保存待提交</el-button>
        <el-button type="primary" :loading="form.saving" @click="save(true)">提交审核</el-button>
      </template>
    </el-dialog>

    <!-- 入驻审核 / 详情（P14-I01） -->
    <el-dialog v-model="detail.visible" class="ts-dialog ts-dialog--lg entry-audit-dialog" align-center destroy-on-close append-to-body :close-on-click-modal="false">
      <template #header>
        <span class="el-dialog__title">{{ canAudit ? '入驻审核' : '入驻申请' }} · {{ detail.data?.applyNo || '' }}<template v-if="detail.data?.subjectName"> · {{ detail.data.subjectName }}</template></span>
      </template>
      <template v-if="detail.data">
        <el-steps :active="stepActive" :process-status="detail.data.auditStatus === ApproveStatus.REJECTED ? 'error' : 'process'" finish-status="success" align-center class="ts-steps">
          <el-step title="在线填报" :description="parseTime(detail.data.applyTime || detail.data.createTime, '{y}-{m}-{d} {h}:{i}') || ''" />
          <el-step title="资质初审" :description="detail.data.auditStatus === ApproveStatus.UNSUBMITTED ? '待提交' : '已受理'" />
          <el-step title="复审" :description="detail.data.auditUserName ? `${detail.data.auditUserName} ${parseTime(detail.data.auditTime, '{y}-{m}-{d} {h}:{i}')}` : '待审核'" />
          <el-step title="建档开通" :description="detail.data.partnerNo || ''" />
        </el-steps>

        <div class="ts-desc">
          <div class="ts-desc__item"><div class="ts-desc__label">主体名称</div><div class="ts-desc__value"><b>{{ detail.data.subjectName }}</b></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">统一社会信用代码</div><div class="ts-desc__value">{{ detail.data.creditCode }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">主体类型</div><div class="ts-desc__value"><span class="ts-tag" :class="roleTagClass(detail.data.applyRole)">{{ dictLabel(ts_partner_role, detail.data.applyRole) }}</span><span class="ml-2 text-gray-400">{{ dictLabel(ts_subject_type, detail.data.subjectType) }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">行业</div><div class="ts-desc__value">{{ detail.data.industryNames || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">联系人</div><div class="ts-desc__value">{{ detail.data.contactName }} / {{ detail.data.contactPhone }}<span v-if="detail.data.contactEmail" class="text-gray-400 ml-1">{{ detail.data.contactEmail }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">注册资本</div><div class="ts-desc__value">{{ detail.data.registerCapital != null ? `人民币 ${detail.data.registerCapital} 万元` : '—' }}<span v-if="detail.data.establishDate" class="text-gray-400 ml-1">成立 {{ detail.data.establishDate }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">法定代表人</div><div class="ts-desc__value">{{ detail.data.legalPerson || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">入驻渠道</div><div class="ts-desc__value">{{ dictLabel(ts_join_channel, detail.data.joinChannel) }}<span v-if="detail.data.recommenderName">（推荐：{{ detail.data.recommenderName }}）</span><span class="text-gray-400 ml-1">代填 / 申请人：{{ detail.data.createByName || '—' }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">当前状态</div><div class="ts-desc__value"><span :class="pillClass(detail.data.auditStatus)">{{ dictLabel(ts_partner_audit_status, detail.data.auditStatus) }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">注册地址</div><div class="ts-desc__value">{{ detail.data.registerAddress || '—' }}</div></div>
          <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">资质材料</div><div class="ts-desc__value">
            <template v-if="detail.data.qualifications?.length"><span v-for="(q, i) in detail.data.qualifications" :key="q.qualId || i">{{ i ? ' ｜ ' : '' }}{{ q.qualName || QUAL_TYPES.find((t) => t.value === q.qualType)?.label }}（{{ dictLabel(ts_qual_status, q.status) }}）</span></template>
            <span v-else class="text-gray-400">未提供</span>
          </div></div>
          <div v-if="detail.data.rejectReason" class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">驳回原因</div><div class="ts-desc__value text-danger">{{ detail.data.rejectReason }}</div></div>
        </div>

        <div class="ts-section-title entry-audit-dialog__qual-head">
          <span>资质材料预览<span class="ts-section-title__sub">（{{ detail.data.qualifications?.length || 0 }} 份）</span></span>
          <span class="entry-audit-dialog__qual-ops">
            <el-button v-hasPermi="['ts:partnerApply:viewQual']" size="small" :loading="detail.qualLoading" @click="previewQuals">预览（留痕）</el-button>
            <el-button v-hasPermi="['ts:partnerApply:downloadQual']" size="small" :loading="detail.downloading" @click="downloadQuals">打包下载</el-button>
          </span>
        </div>
        <div v-if="detail.data.qualifications?.length" class="qual-grid">
          <div v-for="(q, i) in detail.data.qualifications" :key="q.qualId || i" class="qual-card" :class="{ 'is-ready': q.url && detail.previewed }" @click="q.url && detail.previewed && openUrl(q.url)">
            <div class="qual-card__name">{{ q.fileName || q.qualName || QUAL_TYPES.find((t) => t.value === q.qualType)?.label }}</div>
            <div class="qual-card__meta">
              <span :class="pillClass(q.status)">{{ dictLabel(ts_qual_status, q.status) }}</span>
              <span v-if="q.certNo" class="text-gray-400">{{ q.certNo }}</span>
              <span v-if="q.validUntil" class="text-gray-400">至 {{ q.validUntil }}</span>
            </div>
            <div class="qual-card__hint">{{ q.url && detail.previewed ? '点击查看' : q.ossId ? '预览后可查看' : '无文件' }}</div>
          </div>
        </div>
        <div v-else class="ts-empty" style="padding: 12px 0">未提供资质材料</div>
        <div v-if="detail.data.attachments?.length" class="mt-2 text-13">
          其他附件：<el-link v-for="a in detail.data.attachments" :key="a.attachmentId" type="primary" :href="a.url" target="_blank" :underline="false" class="mr-3">{{ a.fileName }}</el-link>
        </div>

        <div class="mt-3">
          <el-button size="small" @click="detail.showFull = !detail.showFull">{{ detail.showFull ? '收起完整申请表' : '查看完整申请表（回显门户端填写内容）' }}</el-button>
        </div>
        <div v-if="detail.showFull" class="ts-desc ts-desc--cols-1 mt-2">
          <div class="ts-desc__item"><div class="ts-desc__label">经营范围</div><div class="ts-desc__value">{{ detail.data.businessScope || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">能力描述</div><div class="ts-desc__value">{{ detail.data.capabilityDesc || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">入驻说明</div><div class="ts-desc__value">{{ detail.data.joinDesc || '—' }}</div></div>
        </div>

        <div class="ts-section-title">流转记录</div>
        <el-timeline v-if="detail.data.logs?.length" class="ts-timeline">
          <el-timeline-item v-for="l in detail.data.logs" :key="l.logId" :timestamp="parseTime(l.operateTime) || ''" placement="top">
            <b>{{ l.nodeName }}</b> · {{ l.operatorName }} <span class="text-gray-400">{{ l.fromStatus ? dictLabel(ts_partner_audit_status, l.fromStatus) : '' }}{{ l.fromStatus ? ' → ' : '' }}{{ l.toStatus ? dictLabel(ts_partner_audit_status, l.toStatus) : '' }}</span>
            <div v-if="l.opinion" class="text-gray-500">{{ l.opinion }}</div>
          </el-timeline-item>
        </el-timeline>
        <div v-else class="ts-empty" style="padding: 12px 0">暂无流转记录</div>

        <el-form v-if="canAudit" :model="audit" label-position="top" class="audit-form">
          <div class="ts-section-title is-required">审核意见</div>
          <el-form-item class="mb-3"><el-input v-model="audit.opinion" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="驳回时必填；通过时可选填" /></el-form-item>
          <div class="ts-section-title">建档设置<span class="ts-section-title__sub">（审核通过时生效）</span></div>
          <el-row :gutter="16">
            <el-col :span="8"><el-form-item label="初始分级">
              <el-select v-model="audit.partnerLevel"><el-option v-for="d in ts_partner_level" :key="d.value" :label="d.label" :value="d.value" /></el-select>
            </el-form-item></el-col>
            <el-col :span="8"><el-form-item label="绑定账号">
              <el-select v-model="audit.accountUserId" filterable remote clearable :remote-method="searchUsers" :loading="userLoading" placeholder="选填：企业登录账号">
                <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.userName)" :value="u.userId" />
              </el-select>
            </el-form-item></el-col>
            <el-col :span="8"><el-form-item label="客户经理">
              <el-select v-model="audit.managerUserId" filterable remote clearable :remote-method="searchUsers" :loading="userLoading" placeholder="默认代填人">
                <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.userName)" :value="u.userId" />
              </el-select>
            </el-form-item></el-col>
          </el-row>
        </el-form>
      </template>
      <template #footer>
        <el-button @click="detail.visible = false">关闭</el-button>
        <template v-if="canAudit">
          <el-button v-hasPermi="['ts:partnerApply:reject']" type="danger" :loading="audit.saving" @click="doAudit(false)" plain>驳回</el-button>
          <el-button v-hasPermi="['ts:partnerApply:approve']" type="primary" :loading="audit.saving" @click="doAudit(true)">审核通过</el-button>
        </template>
        <el-button v-else-if="detail.data?.canEdit" type="primary" @click="openForm(detail.data!)">编辑并重新提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="EcoEntry">
import { checkPermi as sx2aCheckPermi } from '@sx2a/utils/permission';
const sx2aHasPermi = (p: string) => sx2aCheckPermi([p]);
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { fmtUser } from '@sx2a/utils/trustspace/format';
import SpaceBadge from '@sx2a/components/trustspace/SpaceBadge.vue';
import {
  listPartnerApply,
  getPartnerApply,
  savePartnerApply,
  submitPartnerApply,
  approvePartnerApply,
  rejectPartnerApply,
  removePartnerApply,
  listApplyQualifications,
  downloadApplyQualifications,
  listPartner
} from '@sx2a/api/trustspace/partner';
import type { TsPartnerApplyBo, TsPartnerApplyQuery, TsPartnerApplyVo, TsPartnerQualificationBo, TsPartnerVo, PartnerLevel } from '@sx2a/api/trustspace/partner/types';
import { ApproveStatus, INDUSTRIES, pillClass } from '@sx2a/enums/trustspace';
import { usePageList, useConfirmAction } from '@sx2a/hooks/trustspace';
import { parseTime } from '@sx2a/utils/ruoyi';
import { searchUserOptions } from '@sx2a/api/trustspace/common';
import type { TsUserOptionVo } from '@sx2a/api/trustspace/types';
import { useUserStore } from '@/store/modules/user';
import { listByIds } from '@/api/system/oss';
import type { FormInstance, FormRules } from 'element-plus';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const userStore = useUserStore();
const { ts_partner_audit_status, ts_join_channel, ts_partner_role, ts_subject_type, ts_qual_status, ts_partner_level } = toRefs<any>(
  sx2aUseDict('ts_partner_audit_status', 'ts_join_channel', 'ts_partner_role', 'ts_subject_type', 'ts_qual_status', 'ts_partner_level')
);
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const QUAL_TYPES = [
  { value: 'LICENSE', label: '营业执照' },
  { value: 'CERT', label: '资质证明' },
  { value: 'OTHER', label: '其他' }
] as const;

const canApprove = computed(() => sx2aHasPermi('ts:partnerApply:approve'));
const roleTagClass = (r?: string) => (({ SELLER: 'ts-tag--success', PROVIDER: 'ts-tag--warning', BUYER: '' }) as Record<string, string>)[r || ''] ?? 'ts-tag--grey';
/** 列表「备注」列：驳回原因 > 已通过伙伴编号 > 入驻说明 */
const remarkOf = (row: TsPartnerApplyVo) => row.rejectReason || (row.partnerNo ? `已建档 ${row.partnerNo}` : '') || row.joinDesc || '—';
const openUrl = (u: string) => window.open(u, '_blank');
const dateRange = ref<string[]>([]);
const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange } = usePageList<TsPartnerApplyQuery, TsPartnerApplyVo>({
  fetcher: (q) => listPartnerApply({ ...q, applyTimeFrom: dateRange.value?.[0], applyTimeTo: dateRange.value?.[1] ? dateRange.value[1] + ' 23:59:59' : undefined }),
  initialQuery: () => ({ keyword: '', joinChannels: [], auditStatusList: [], applyRoles: [], subjectTypes: [], mineOnly: false }),
  sortable: ['applyTime', 'subjectName', 'auditStatus', 'createTime']
});
const handleReset = () => {
  dateRange.value = [];
  reset();
};
// 顶部三指标卡（墨刀 025）：复用列表接口 pageSize=1 取 total，不新增后端
const stats = reactive({ total: 0, pending: 0, month: 0 });
const safeTotal = (p: Promise<{ total?: number }>) => p.then((r) => r.total || 0).catch(() => 0);
const refreshStats = async () => {
  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const [t, pnd, m] = await Promise.all([
    safeTotal(listPartnerApply({ pageNum: 1, pageSize: 1 })),
    safeTotal(listPartnerApply({ pageNum: 1, pageSize: 1, auditStatusList: ['PENDING'] })),
    safeTotal(listPartnerApply({ pageNum: 1, pageSize: 1, applyTimeFrom: monthStart }))
  ]);
  stats.total = t;
  stats.pending = pnd;
  stats.month = m;
};
const quickPending = () => {
  query.auditStatusList = ['PENDING'];
  search();
};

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
const partnerOptions = ref<TsPartnerVo[]>([]);
const partnerLoading = ref(false);
const searchPartners = async (kw: string) => {
  partnerLoading.value = true;
  try {
    partnerOptions.value = (await listPartner({ pageNum: 1, pageSize: 20, keyword: kw, coopStatusList: ['ACTIVE'] })).rows || [];
  } finally {
    partnerLoading.value = false;
  }
};

// ---------------------------------------------------------------- 代填表单（P15）
const formRef = ref<FormInstance>();
const emptyQual = (): TsPartnerQualificationBo => ({ qualType: 'LICENSE', qualName: '营业执照', certNo: '', issuer: '', validUntil: undefined });
const emptyForm = (): TsPartnerApplyBo => ({
  subjectName: '', creditCode: '', subjectType: '', applyRole: '', industryCodes: '', legalPerson: '', contactName: '', contactPhone: '', contactEmail: '',
  joinChannel: 'INVEST', qualifications: [emptyQual()], attachmentOssIds: []
});
const form = reactive<{ visible: boolean; saving: boolean; data: TsPartnerApplyBo; industries: string[]; attachments: string; savedFiles: Record<string, string> }>({
  visible: false, saving: false, data: emptyForm(), industries: [], attachments: '', savedFiles: {}
});
const rules: FormRules = {
  subjectName: [{ required: true, message: '请输入主体名称', trigger: 'blur' }, { max: 100, message: '不超过 100 字', trigger: 'blur' }],
  creditCode: [{ required: true, message: '请输入统一社会信用代码', trigger: 'blur' }, { pattern: /^[0-9A-Z]{18}$/, message: '18 位大写字母与数字', trigger: 'blur' }],
  subjectType: [{ required: true, message: '请选择主体类型', trigger: 'change' }],
  applyRole: [{ required: true, message: '请选择申请身份', trigger: 'change' }],
  industryCodes: [{ validator: (_r, _v, cb) => (form.industries.length ? cb() : cb(new Error('请选择所属行业'))), trigger: 'change' }],
  legalPerson: [{ required: true, message: '请输入法定代表人', trigger: 'blur' }],
  contactName: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  contactPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }, { pattern: /^1\d{10}$/, message: '手机号须为 11 位', trigger: 'blur' }],
  contactEmail: [{ required: true, message: '请输入联系邮箱', trigger: 'blur' }, { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
  joinChannel: [{ required: true, message: '请选择入驻渠道', trigger: 'change' }],
  recommenderId: [{ validator: (_r, v, cb) => (form.data.joinChannel === 'REFERRAL' && !v ? cb(new Error('请选择推荐伙伴')) : cb()), trigger: 'change' }]
};
const addQual = () => form.data.qualifications.push({ qualType: 'CERT', qualName: '', certNo: '', issuer: '' });
/** 第 i 个资质行关联到的文件名：按上传顺序取第 i 个 ossId（文件名经 listByIds 解析缓存到 savedFiles） */
const uploadedIds = computed(() => (form.attachments ? form.attachments.split(',').filter(Boolean) : []));
const qualFileName = (i: number): string => {
  const id = uploadedIds.value[i] ?? form.data.qualifications[i]?.ossId;
  return id ? form.savedFiles[String(id)] || `文件#${id}` : '';
};
watch(uploadedIds, async (ids) => {
  const missing = ids.filter((id) => !form.savedFiles[id]);
  if (!missing.length) return;
  const res = await listByIds(missing.join(','));
  (res.data || []).forEach((o) => (form.savedFiles[String(o.ossId)] = o.originalName));
});
// F-11：仅编辑（代录新建入口已移除）
const openForm = async (row: TsPartnerApplyVo) => {
  form.data = emptyForm();
  form.industries = [];
  form.attachments = '';
  form.savedFiles = {};
  {
    const d = (await getPartnerApply(row.applyId)).data;
    (d.qualifications || []).forEach((q) => q.ossId && (form.savedFiles[String(q.ossId)] = q.fileName || ''));
    form.data = {
      ...d,
      qualifications: (d.qualifications || []).map((q) => ({ qualId: q.qualId, qualType: q.qualType, qualName: q.qualName, certNo: q.certNo, issuer: q.issuer, validFrom: q.validFrom, validUntil: q.validUntil, ossId: q.ossId })),
      attachmentOssIds: (d.attachments || []).map((a) => a.ossId)
    } as TsPartnerApplyBo;
    form.industries = (d.industryCodes || '').split(',').filter(Boolean);
    form.attachments = [...(d.qualifications || []).map((q) => q.ossId), ...(d.attachments || []).map((a) => a.ossId)].filter(Boolean).join(',');
    if (d.recommenderId) partnerOptions.value = [{ partnerId: d.recommenderId, partnerName: d.recommenderName || '', partnerNo: '' } as TsPartnerVo];
    detail.visible = false;
  }
  form.visible = true;
};
const save = async (submit: boolean) => {
  await formRef.value?.validate();
  form.saving = true;
  try {
    form.data.industryCodes = form.industries.join(',');
    // 上传文件按顺序关联到资质行，其余作为附件
    const oss = form.attachments ? form.attachments.split(',').filter(Boolean) : [];
    form.data.qualifications.forEach((q, i) => (q.ossId = oss[i] ?? q.ossId));
    form.data.attachmentOssIds = oss.slice(form.data.qualifications.length);
    await (submit ? submitPartnerApply(form.data) : savePartnerApply(form.data));
    ElMessage.success(submit ? '申请已提交，等待管理员审核' : '已保存为待提交');
    form.visible = false;
    load();
    refreshStats();
  } finally {
    form.saving = false;
  }
};

// ---------------------------------------------------------------- 详情 / 审核（P14）
const detail = reactive<{ visible: boolean; data?: TsPartnerApplyVo; previewed: boolean; qualLoading: boolean; downloading: boolean; showFull: boolean }>({
  visible: false, previewed: false, qualLoading: false, downloading: false, showFull: false
});
const audit = reactive<{ opinion: string; partnerLevel: PartnerLevel; accountUserId?: number | string; managerUserId?: number | string; saving: boolean }>({
  opinion: '', partnerLevel: 'NORMAL', saving: false
});
const stepActive = computed(() => {
  const d = detail.data;
  if (!d) return 0;
  if (d.auditStatus === ApproveStatus.APPROVED) return 4;
  if (d.auditStatus === ApproveStatus.PENDING || d.auditStatus === ApproveStatus.REJECTED) return 2;
  return 1;
});
const canAudit = computed(() => detail.data?.auditStatus === ApproveStatus.PENDING && canApprove.value && String(detail.data?.createBy) !== String(userStore.userId));
const openDetail = async (row: TsPartnerApplyVo) => {
  detail.data = (await getPartnerApply(row.applyId)).data;
  detail.previewed = false;
  detail.showFull = false;
  Object.assign(audit, { opinion: '', partnerLevel: 'NORMAL', accountUserId: undefined, managerUserId: undefined });
  detail.visible = true;
};
const previewQuals = async () => {
  if (!detail.data) return;
  detail.qualLoading = true;
  try {
    detail.data.qualifications = (await listApplyQualifications(detail.data.applyId)).data || [];
    detail.previewed = true;
    ElMessage.success('已进入预览态并留痕');
  } finally {
    detail.qualLoading = false;
  }
};
const downloadQuals = async () => {
  if (!detail.data) return;
  detail.downloading = true;
  try {
    const res: any = await downloadApplyQualifications(detail.data.applyId);
    const blob = new Blob([res], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${detail.data.applyNo}-资质材料.zip`;
    a.click();
    URL.revokeObjectURL(url);
  } finally {
    detail.downloading = false;
  }
};
const doAudit = async (pass: boolean) => {
  if (!pass && !audit.opinion.trim()) return ElMessage.warning('驳回时请填写审核意见');
  if (pass) {
    try {
      await ElMessageBox.confirm('审核通过后将立即建立伙伴档案、生成伙伴编号并归档资质；如已选择绑定账号将授予相应角色，是否继续？', '确认通过', { type: 'warning' });
    } catch {
      return;
    }
  }
  audit.saving = true;
  try {
    const bo = { applyId: detail.data!.applyId, opinion: audit.opinion || undefined, partnerLevel: audit.partnerLevel, accountUserId: audit.accountUserId || undefined, managerUserId: audit.managerUserId || undefined };
    await (pass ? approvePartnerApply(bo) : rejectPartnerApply(bo));
    ElMessage.success(pass ? '已通过，伙伴档案已建立' : '已驳回');
    detail.visible = false;
    load();
    refreshStats();
  } finally {
    audit.saving = false;
  }
};

const { run } = useConfirmAction();
const handleRemove = (row: TsPartnerApplyVo) => run({ message: `确定删除申请「${row.subjectName}」？`, successText: '已删除' }, () => removePartnerApply(row.applyId), load);

onMounted(() => {
  refreshStats();
});
</script>

<style lang="scss" scoped>
// 列表卡内：筛选 / 分页不参与纵向收缩，表格区内滚（配合 AppMain :has(.table-card)）
.ts-card.table-card {
  > .ts-filter,
  > .pagination-container {
    flex-shrink: 0;
  }
}
.ts-filter {
  margin-bottom: 12px;
}
.ts-table-toolbar .el-divider--vertical {
  margin: 0 4px;
}
.stat-card__unit {
  font-size: 13px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
  margin-left: 4px;
}
.stat-card__foot {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 6px;
}
.dotc { display: inline-block; width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.text-12px { font-size: 12px; }
.text-13 { font-size: 13px; }
.text-danger { color: var(--el-color-danger); }
.file-tag { max-width: 130px; overflow: hidden; text-overflow: ellipsis; }
.ts-section-title__sub {
  font-weight: 400;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-left: 4px;
}
// 资质材料预览卡（墨刀 024：虚线边浅底卡，三列）
// TODO(UI)：若其他包也需要「文件预览卡」可提为积木 ts-file-card
.entry-audit-dialog__qual-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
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
  min-height: 72px;
  &.is-ready {
    cursor: pointer;
    &:hover { border-color: var(--el-color-primary); }
  }
  &__name { font-size: 13px; color: var(--el-text-color-primary); word-break: break-all; }
  &__meta { margin-top: 6px; display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; font-size: 12px; }
  &__hint { margin-top: 4px; font-size: 12px; color: var(--el-text-color-placeholder); }
}
.audit-form {
  margin-top: 8px;
  :deep(.el-form-item__label) { font-size: 13px; color: var(--el-text-color-regular); padding-bottom: 4px; }
}
.ts-timeline {
  padding-left: 4px;
  :deep(.el-timeline-item) { padding-bottom: 12px; }
  :deep(.el-timeline-item__timestamp) { font-size: 12px; }
}
</style>
