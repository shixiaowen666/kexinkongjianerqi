<!--
  标题：      spaceAdmin/analysis/report/index.vue
  功能：      P24 报告中心（行业空间端 · 经营分析）
  说明：      页头 + 单张 ts-card（竖排筛选 → 工具行 → 任务列表（状态 pill / 进度 / 预览 / 下载 / 重试 / 取消 / 删除）→ 分页）
              + 报告模板卡（模板 × 章节构成 × 周期格式，直达生成）+ 底部规则说明
              + 创建抽屉（模板 × 周期 × 空间范围 × 章节勾选 × 收件人，长表单保留 ts-drawer）+ 进度轮询（RUNNING/QUEUED 每 2s）
              + 任务详情居中弹窗（ts-dialog--md：步骤条 + ts-desc）+ 章节在线预览居中弹窗（ts-dialog--xl：目录 + HTML + ECharts 简图，头部右侧下载 / 打印）
              + 30 分钟临时下载链接；多选批量下载。
              结构复制黄金样板 P02/P03（usePageList + pillClass + useConfirmAction）。
              【阶段 2 UI 改版】按墨刀 _materials/ui/modao/space/052_P24-报告中心.png + 051_P24-I01-弹窗-报告预览.png：
              ts-page → ts-page-head → ts-card（ts-filter 4 列 → ts-table-toolbar → ts-table → 分页）→ 报告模板 ts-card → ts-tip-bar。
              保留 .page-head__title / .query-card / .table-card / .table-toolbar / b.link / .preview-toc / .preview-section / .rpt-chart（E2E e2e_w7_report.py 依赖）。
  当前版本：   3.0
  创建信息：   AI研发(W7) 2026-12-12
  修改记录：
    - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
    - 2026-12-14：R10 UA-66：抽屉加 ts-drawer--fit（body 随内容，不再上半满下半空）
    - 2026-12-13：R5 UI 改版：列表骨架按 052；详情 / 预览抽屉改居中 ts-dialog；去写死颜色（W7）
    - 2026-12-14：R8-C3 UA-24：报告模板 5 行表 → 紧凑卡片栅格（ts-card-grid + ts-obj-card），高度减半
    - 2026-12-14：R9 UA-63：任务步骤条失败态只红当前步
-->
<template>
  <div class="ts-page list-page report-page">
    <!-- 页头 -->
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">报告中心</div>
        <div class="ts-page-head__desc page-head__desc">自动生成定期经营分析报告（日报 / 周报 / 月报 / 季报 / 专题），减少数据整理与报表制作人力成本；支持在线预览、导出与下载（下载链接 30 分钟有效）。</div>
      </div>
      <div class="ts-page-head__extra">
        <el-button v-hasPermi="['ts:report:generate']" type="primary" @click="openCreate()">立即生成报告</el-button>
      </div>
    </div>

    <!-- 任务列表卡 -->
    <div class="ts-card table-card">
      <div class="ts-filter query-card" style="--ts-filter-cols: 4">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">搜索报告</label>
            <el-input v-model="query.keyword" placeholder="任务编号 / 报告标题" clearable maxlength="50" @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">报告类型</label>
            <el-select v-model="query.templateCodes" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_report_template" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">生成周期</label>
            <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始" end-placeholder="结束" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">状态</label>
            <el-select v-model="query.statusList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="d in ts_report_task_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="handleReset">重置</el-button>
            <el-divider direction="vertical" />
            <el-button v-hasPermi="['ts:report:generate']" @click="openCreate()">生成报告</el-button>
            <el-button v-hasPermi="['ts:report:download']" :disabled="!selectedDownloadable.length" :loading="batchDownloading" @click="handleBatchDownload">
              批量下载<span v-if="selectedDownloadable.length">（{{ selectedDownloadable.length }}）</span>
            </el-button>
          </div>
          <div class="ts-table-toolbar__right">
            <el-checkbox v-model="query.mineOnly" @change="search">仅看我创建的</el-checkbox>
            <span v-if="pollingIds.size">{{ pollingIds.size }} 个任务生成中，自动刷新 ·</span>
            <span>共 {{ total }} 条</span>
          </div>
        </div>
      </div>

      <el-table ref="tableRef" v-loading="loading" :data="rows" class="ts-table" row-key="taskId" @selection-change="onSelection" @sort-change="onSortChange">
        <el-table-column type="selection" width="44" :selectable="(row: TsReportTaskVo) => row.taskStatus === 'SUCCESS' && !!row.reportId" />
        <el-table-column prop="taskNo" label="报告编号" width="170" sortable="custom">
          <template #default="{ row }"><b class="link ts-link" @click="openTaskDetail(row)">{{ row.taskNo }}</b></template>
        </el-table-column>
        <el-table-column prop="reportTitle" label="报告名称" min-width="240">
          <template #default="{ row }">
            <span class="ts-cell-title">{{ row.reportTitle }}</span>
            <span class="ts-cell-sub">
              {{ row.periodValue }} · {{ row.spaceName || '全部空间' }} ·
              <el-tooltip :content="(row.sectionList || []).map(sectionTitle).join(' / ')"><span>{{ row.sectionList?.length || 0 }} 章</span></el-tooltip>
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="templateCode" label="类型" width="90">
          <template #default="{ row }"><span class="ts-tag" :class="templateTagClass(row.templateCode)">{{ dictLabel(ts_report_template, row.templateCode) }}</span></template>
        </el-table-column>
        <el-table-column prop="periodValue" label="统计周期" width="120" sortable="custom" />
        <el-table-column prop="taskStatus" label="状态" width="180" sortable="custom">
          <template #default="{ row }">
            <span :class="isCanceled(row) ? pillClass('CANCELED') : pillClass(row.taskStatus)">{{ statusText(row) }}</span>
            <el-progress v-if="row.taskStatus === 'QUEUED' || row.taskStatus === 'RUNNING'" :percentage="row.progress || 0" :stroke-width="6" class="status-progress" />
            <span v-else-if="isCanceled(row)" class="ts-cell-sub">用户取消<span v-if="row.retryCount">（已重试 {{ row.retryCount }} 次）</span></span>
            <span v-else-if="row.taskStatus === 'FAILED'" class="ts-cell-sub fail-reason" :title="row.failReason || ''">{{ row.failReason || '—' }}<span v-if="row.retryCount">（已重试 {{ row.retryCount }} 次）</span></span>
          </template>
        </el-table-column>
        <el-table-column prop="createByName" label="生成方式" width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ row.createByName ? `手动 · ${row.createByName}` : '自动生成' }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="生成日期" width="110" sortable="custom">
          <template #default="{ row }">{{ fmtDate(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <template v-if="row.taskStatus === 'SUCCESS' && row.reportId">
                <el-button v-hasPermi="['ts:report:preview']" type="primary" link @click="openPreview(row)">预览</el-button>
                <el-button v-hasPermi="['ts:report:download']" type="primary" link @click="handleDownload(row.reportId)">下载</el-button>
              </template>
              <template v-else>
                <el-button v-if="row.canRetry" v-hasPermi="['ts:report:retry']" type="primary" link @click="handleRetry(row)">重试</el-button>
                <el-button v-if="row.canCancel" v-hasPermi="['ts:report:retry']" type="danger" link @click="handleCancel(row)">取消</el-button>
                <el-button type="primary" link @click="openTaskDetail(row)">详情</el-button>
              </template>
              <el-button v-if="row.taskStatus !== 'RUNNING'" v-hasPermi="['ts:report:remove']" type="danger" link @click="handleRemove(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <!-- 报告模板（设计稿 052 下左卡）：R8-C3 UA-24 由 5 行表改为紧凑卡片栅格，直达生成 -->
    <div class="ts-card template-card">
      <div class="ts-card__title">报告模板<span class="ts-card__sub">模板固定章节顺序，生成时按需勾选章节</span></div>
      <div class="ts-card-grid tpl-grid">
        <div v-for="row in templates" :key="row.templateCode" class="ts-obj-card tpl-card">
          <div class="tpl-card__head">
            <span class="ts-obj-card__name">{{ row.templateName }}</span>
            <span class="ts-tag ts-tag--success">启用</span>
          </div>
          <div class="tpl-card__sections" :title="row.sections.map((s: ReportSectionMeta) => s.title).join(' + ')">{{ row.sections.map((s: ReportSectionMeta) => s.title).join(' + ') }}</div>
          <div class="tpl-card__foot">
            <span class="ts-cell-sub">周期 {{ row.periodFormat }} · 示例 {{ row.periodExample }}</span>
            <el-button v-hasPermi="['ts:report:generate']" type="primary" link @click="openCreate(row.templateCode)">生成</el-button>
          </div>
        </div>
      </div>
    </div>

    <div class="ts-tip-bar">
      <span>规则说明：报告任务异步生成（排队 → 生成 → 完成），生成中可取消、失败可重试（≤3 次）；完成后可在线预览与下载，<b>下载链接 30 分钟有效</b>；删除任务将同时删除已生成文件，不可恢复。</span>
    </div>

    <!-- 创建抽屉（长表单 ≥8 字段，保留抽屉） -->
    <el-drawer v-model="form.visible" title="生成报告" size="640px" destroy-on-close class="ts-drawer ts-drawer--fit report-create-drawer">
      <el-form ref="formRef" :model="form.data" :rules="rules" label-width="96px">
        <el-form-item label="报告模板" prop="templateCode">
          <el-radio-group v-model="form.data.templateCode" @change="onTemplateChange">
            <el-radio-button v-for="t in templates" :key="t.templateCode" :value="t.templateCode">{{ t.templateName }}</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="统计周期" prop="periodValue">
          <el-date-picker
            v-if="form.data.templateCode === 'DAILY'"
            v-model="form.data.periodValue"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择日期"
            :disabled-date="(d: Date) => d.getTime() > Date.now()"
            style="width: 240px"
          />
          <el-date-picker v-else-if="form.data.templateCode === 'MONTHLY'" v-model="form.data.periodValue" type="month" value-format="YYYY-MM" placeholder="选择月份" style="width: 240px" />
          <el-date-picker
            v-else-if="form.data.templateCode === 'TOPIC'"
            v-model="topicRange"
            type="daterange"
            value-format="YYYYMMDD"
            start-placeholder="开始"
            end-placeholder="结束"
            style="width: 280px"
            @change="onTopicRange"
          />
          <el-input v-else v-model="form.data.periodValue" :placeholder="currentTemplate?.periodExample" style="width: 240px" />
          <span class="ml-2 text-xs form-hint">格式：{{ currentTemplate?.periodFormat }}，示例 {{ currentTemplate?.periodExample }}</span>
        </el-form-item>
        <el-form-item label="空间范围" prop="spaceScope">
          <el-radio-group v-model="form.data.spaceScope">
            <el-radio value="ALL">全部空间</el-radio>
            <el-radio value="SPACE">指定子空间</el-radio>
          </el-radio-group>
          <el-select v-if="form.data.spaceScope === 'SPACE'" v-model="form.data.spaceId" placeholder="选择子空间" filterable class="ml-3" style="width: 220px">
            <el-option v-for="s in spaceStore.mySpaces" :key="s.spaceId" :label="s.spaceName" :value="s.spaceId" />
          </el-select>
        </el-form-item>
        <el-form-item label="报告章节" prop="sections">
          <el-checkbox-group v-model="form.data.sections" class="section-group">
            <el-checkbox v-for="s in currentTemplate?.sections || []" :key="s.code" :value="s.code" class="section-item">
              <b>{{ s.title }}</b><span class="section-item__desc">{{ s.desc }}</span>
            </el-checkbox>
          </el-checkbox-group>
          <div class="text-xs mt-1 form-hint">已选 {{ form.data.sections.length }} 章；正文按模板固定顺序排列。</div>
        </el-form-item>
        <el-form-item label="报告标题" prop="reportTitle">
          <el-input v-model="form.data.reportTitle" maxlength="100" show-word-limit :placeholder="defaultTitle || '留空按模板自动生成'" />
        </el-form-item>
        <el-form-item label="导出格式" prop="exportFormat">
          <el-radio-group v-model="form.data.exportFormat">
            <el-radio v-for="d in ts_export_format" :key="d.value" :value="d.value" :disabled="d.value !== 'PDF'">{{ d.label }}<span v-if="d.value !== 'PDF'" class="text-xs ml-1 form-hint--placeholder">(待开放)</span></el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="通知收件人">
          <el-select v-model="form.data.notifyUserIds" multiple filterable remote reserve-keyword :remote-method="searchUsers" :loading="userLoading" placeholder="输入姓名搜索（可多选）" style="width: 100%">
            <el-option v-for="u in userOptions" :key="u.userId" :label="fmtUser(u.nickName, u.deptName)" :value="u.userId" />
          </el-select>
          <div class="text-xs mt-1 form-hint">生成完成或失败后以站内消息通知创建人与收件人。</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="form.visible = false">取消</el-button>
        <el-button type="primary" :loading="form.submitting" @click="submitCreate">开始生成</el-button>
      </template>
    </el-drawer>

    <!-- 任务详情弹窗 -->
    <el-dialog v-model="detail.visible" :title="`报告任务 · ${detail.data?.taskNo || ''}`" class="ts-dialog ts-dialog--md report-detail-dialog" align-center destroy-on-close>
      <template v-if="detail.data">
        <!-- R9 UA-63：失败态只红当前步（process-status=error），前两步保持 success；紧凑 ts-steps -->
        <el-steps :active="stepOf(detail.data.taskStatus)" finish-status="success" :process-status="detail.data.taskStatus === 'FAILED' ? 'error' : 'process'" align-center class="ts-steps">
          <el-step title="排队中" />
          <el-step title="生成中" />
          <el-step :title="isCanceled(detail.data) ? '已取消' : detail.data.taskStatus === 'FAILED' ? '失败' : '成功'" />
        </el-steps>
        <div class="ts-desc">
          <div class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">报告标题</div><div class="ts-desc__value"><b>{{ detail.data.reportTitle }}</b></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">模板</div><div class="ts-desc__value"><span class="ts-tag" :class="templateTagClass(detail.data.templateCode)">{{ dictLabel(ts_report_template, detail.data.templateCode) }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">统计周期</div><div class="ts-desc__value">{{ detail.data.periodValue }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">空间范围</div><div class="ts-desc__value">{{ detail.data.spaceName || '全部空间' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">导出格式</div><div class="ts-desc__value">{{ detail.data.exportFormat }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">状态</div><div class="ts-desc__value"><span :class="isCanceled(detail.data) ? pillClass('CANCELED') : pillClass(detail.data.taskStatus)">{{ statusText(detail.data) }}</span></div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">进度</div><div class="ts-desc__value"><el-progress :percentage="detail.data.progress || 0" :stroke-width="6" /></div></div>
          <div class="ts-desc__item ts-desc__item--full">
            <div class="ts-desc__label">章节</div>
            <div class="ts-desc__value"><span v-for="c in detail.data.sectionList" :key="c" class="ts-tag ts-tag--grey mr-1">{{ sectionTitle(c) }}</span></div>
          </div>
          <div class="ts-desc__item"><div class="ts-desc__label">创建人</div><div class="ts-desc__value">{{ detail.data.createByName || '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">创建时间</div><div class="ts-desc__value">{{ fmtTime(detail.data.createTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">开始时间</div><div class="ts-desc__value">{{ fmtTime(detail.data.startTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">结束时间</div><div class="ts-desc__value">{{ fmtTime(detail.data.endTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">耗时</div><div class="ts-desc__value">{{ detail.data.costSeconds != null ? `${detail.data.costSeconds} 秒` : '—' }}</div></div>
          <div class="ts-desc__item"><div class="ts-desc__label">重试次数</div><div class="ts-desc__value">{{ detail.data.retryCount || 0 }} / 3</div></div>
          <div v-if="detail.data.failReason" class="ts-desc__item ts-desc__item--full"><div class="ts-desc__label">失败原因</div><div class="ts-desc__value fail-reason">{{ detail.data.failReason }}</div></div>
        </div>
      </template>
      <template #footer>
        <el-button @click="detail.visible = false">关闭</el-button>
        <template v-if="detail.data">
          <el-button v-if="detail.data.canCancel" v-hasPermi="['ts:report:retry']" type="danger" @click="handleCancel(detail.data)" plain>取消任务</el-button>
          <el-button v-if="detail.data.canRetry" v-hasPermi="['ts:report:retry']" type="warning" @click="handleRetry(detail.data)" plain>重试</el-button>
          <el-button v-if="detail.data.taskStatus === 'SUCCESS' && detail.data.reportId" v-hasPermi="['ts:report:download']" @click="handleDownload(detail.data.reportId!)">下载</el-button>
          <el-button v-if="detail.data.taskStatus === 'SUCCESS' && detail.data.reportId" v-hasPermi="['ts:report:preview']" type="primary" @click="openPreview(detail.data)">在线预览</el-button>
        </template>
      </template>
    </el-dialog>

    <!-- 章节预览弹窗（设计稿 051：居中 xl，头部标题 + 右侧下载 / 打印，正文 70vh，底部关闭） -->
    <el-dialog v-model="preview.visible" class="ts-dialog ts-dialog--xl report-preview-dialog report-preview-drawer" align-center destroy-on-close @opened="renderAllCharts">
      <template #header>
        <div class="ts-dialog__head preview-head">
          <b class="ts-dialog__head-title">报告预览 · {{ preview.report?.reportTitle || '' }}</b>
          <span v-if="preview.report" class="ts-dialog__head-actions preview-head__actions">
            <el-button v-hasPermi="['ts:report:download']" size="small" :disabled="!preview.report.fileReady" @click="handlePrint(preview.report.reportId)">打印</el-button>
            <el-button v-hasPermi="['ts:report:download']" type="primary" size="small" :disabled="!preview.report.fileReady" @click="handleDownload(preview.report.reportId)">下载 PDF</el-button>
          </span>
        </div>
      </template>
      <template v-if="preview.report">
        <div class="preview-body">
          <div class="preview-toc">
            <div class="preview-toc__title">目录</div>
            <a v-for="(s, i) in preview.sections" :key="s.sectionId" class="preview-toc__item" :class="{ active: preview.active === s.sectionCode }" @click="scrollTo(s.sectionCode)">{{ i + 1 }}. {{ s.title }}</a>
          </div>
          <div ref="previewContentRef" class="preview-content" @scroll="onPreviewScroll">
            <div class="preview-paper">
              <div class="preview-paper__title">{{ preview.report.reportTitle }}</div>
              <div class="preview-paper__meta">
                报告期间：{{ preview.report.periodValue }}<span class="sep">|</span>{{ dictLabel(ts_report_template, preview.report.templateCode) }} · {{ preview.report.spaceName || '全部空间' }}<span class="sep">|</span>{{ preview.report.generateUserName }} 生成于
                {{ fmtTime(preview.report.generateTime) }}<span class="sep">|</span>{{ preview.report.pageCount || '-' }} 页 · {{ fmtSize(preview.report.fileSize) }}
              </div>
              <section v-for="s in preview.sections" :id="`rpt-sec-${s.sectionCode}`" :key="s.sectionId" class="preview-section" :data-code="s.sectionCode">
                <div class="rpt-html" v-html="s.contentHtml" />
                <div v-if="s.chartJson" :ref="(el) => setChartRef(s.sectionCode, el as HTMLDivElement | null)" class="rpt-chart" />
              </section>
              <div v-if="!preview.sections.length" class="ts-empty empty-tip">暂无章节内容</div>
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <el-button @click="preview.visible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="AnalysisReport">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import * as echarts from 'echarts';
import type { FormInstance, FormRules, TableInstance } from 'element-plus';
import {
  cancelReportTask,
  removeReportTask,
  createReportTask,
  getReport,
  getReportDownloadUrl,
  getReportTask,
  listReportSections,
  listReportTask,
  listReportTemplates,
  retryReportTask,
  absoluteReportFileUrl
} from '@sx2a/api/trustspace/report';
import type { ReportSectionMeta, TsReportSectionVo, TsReportTaskBo, TsReportTaskQuery, TsReportTaskVo, TsReportTemplateVo, TsReportVo } from '@sx2a/api/trustspace/report/types';
import { searchUserOptions } from '@sx2a/api/trustspace/common';
import type { TsUserOptionVo } from '@sx2a/api/trustspace/types';
import { pillClass } from '@sx2a/enums/trustspace';
import { usePageList, useConfirmAction } from '@sx2a/hooks/trustspace';
import { useRoute } from 'vue-router';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';
import { fmtDate, fmtTime, fmtUser } from '@sx2a/utils/trustspace/format';
import { parseTime } from '@sx2a/utils/ruoyi';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_report_template, ts_report_task_status, ts_export_format } = toRefs<any>(sx2aUseDict('ts_report_template', 'ts_report_task_status', 'ts_export_format'));
const spaceStore = useSpaceStore();
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
/** 主题色从 CSS 变量读取（ECharts 不认 var()），页面内不写死颜色 */
const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || undefined;
/** 类型标签：日报灰 / 周报·月报蓝 / 季报绿 / 专题橙（设计稿 052：日报灰、月报蓝、年报橙） */
const templateTagClass = (code?: string) => (({ DAILY: 'ts-tag--grey', WEEKLY: '', MONTHLY: '', QUARTERLY: 'ts-tag--success', TOPIC: 'ts-tag--warning' }) as Record<string, string>)[code || ''] ?? 'ts-tag--grey';

// ---------------------------------------------------------------- 列表
const dateRange = ref<string[]>([]);
const tableRef = ref<TableInstance>();
const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange } = usePageList<TsReportTaskQuery, TsReportTaskVo>({
  fetcher: (q) => listReportTask({ ...q, createTimeFrom: dateRange.value?.[0], createTimeTo: dateRange.value?.[1] ? dateRange.value[1] + ' 23:59:59' : undefined }),
  initialQuery: () => ({ keyword: '', templateCodes: [], statusList: [], mineOnly: false }),
  sortable: ['taskNo', 'taskStatus', 'periodValue', 'endTime', 'createTime']
});
const handleReset = () => {
  dateRange.value = [];
  reset();
};

// 多选批量下载（仅已完成且有报告文件的行可选）
const selected = ref<TsReportTaskVo[]>([]);
const onSelection = (list: TsReportTaskVo[]) => (selected.value = list);
const selectedDownloadable = computed(() => selected.value.filter((r) => r.taskStatus === 'SUCCESS' && !!r.reportId));
const batchDownloading = ref(false);
const handleBatchDownload = async () => {
  if (!selectedDownloadable.value.length) return;
  batchDownloading.value = true;
  try {
    for (const r of selectedDownloadable.value) {
      const res = await getReportDownloadUrl(r.reportId!);
      window.open(absoluteReportFileUrl(res.data.url), '_blank');
    }
    proxy?.$modal.msgSuccess(`已生成 ${selectedDownloadable.value.length} 个下载链接（30 分钟有效）；若浏览器拦截弹窗请允许后重试`);
    tableRef.value?.clearSelection();
  } finally {
    batchDownloading.value = false;
  }
};

// ---------------------------------------------------------------- 模板
const route = useRoute();
const templates = ref<TsReportTemplateVo[]>([]);
const sectionMap = computed(() => {
  const m: Record<string, string> = {};
  templates.value.forEach((t) => t.sections.forEach((s) => (m[s.code] = s.title)));
  return m;
});
const sectionTitle = (code: string) => sectionMap.value[code] || code;
const loadTemplates = async () => {
  if (templates.value.length) return;
  const res = await listReportTemplates();
  templates.value = res.data || [];
};

// ---------------------------------------------------------------- 进度轮询
const pollingIds = reactive(new Set<string>());
let pollTimer: ReturnType<typeof setInterval> | null = null;
const syncPolling = () => {
  pollingIds.clear();
  rows.value.filter((r) => r.taskStatus === 'QUEUED' || r.taskStatus === 'RUNNING').forEach((r) => pollingIds.add(String(r.taskId)));
  if (pollingIds.size && !pollTimer) pollTimer = setInterval(pollOnce, 2000);
  if (!pollingIds.size && pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
};
const pollOnce = async () => {
  for (const id of Array.from(pollingIds)) {
    try {
      const res = await getReportTask(id, true);
      const idx = rows.value.findIndex((r) => String(r.taskId) === id);
      if (idx >= 0) rows.value[idx] = res.data;
      if (detail.visible && String(detail.data?.taskId) === id) detail.data = res.data;
      if (res.data.taskStatus === 'SUCCESS' || res.data.taskStatus === 'FAILED') {
        pollingIds.delete(id);
        proxy?.$modal.msg(res.data.taskStatus === 'SUCCESS' ? `报告「${res.data.reportTitle}」已生成` : `报告「${res.data.reportTitle}」生成失败：${res.data.failReason || ''}`);
      }
    } catch {
      pollingIds.delete(id);
    }
  }
  if (!pollingIds.size && pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
};
watch(rows, syncPolling);
onBeforeUnmount(() => pollTimer && clearInterval(pollTimer));

// ---------------------------------------------------------------- 创建
const formRef = ref<FormInstance>();
const topicRange = ref<string[]>([]);
const form = reactive<{ visible: boolean; submitting: boolean; data: TsReportTaskBo }>({
  visible: false,
  submitting: false,
  data: { templateCode: 'MONTHLY', periodValue: '', spaceScope: 'ALL', spaceId: null, sections: [], exportFormat: 'PDF', reportTitle: '', notifyUserIds: [] }
});
const currentTemplate = computed(() => templates.value.find((t) => t.templateCode === form.data.templateCode));
const rules: FormRules = {
  templateCode: [{ required: true, message: '请选择报告模板', trigger: 'change' }],
  periodValue: [{ required: true, message: '请填写统计周期', trigger: 'change' }],
  spaceScope: [{ required: true, message: '请选择空间范围', trigger: 'change' }],
  sections: [{ type: 'array', required: true, min: 1, message: '请至少勾选一个章节', trigger: 'change' }],
  reportTitle: [{ max: 100, message: '不超过 100 字', trigger: 'blur' }]
};
const scopeName = computed(() => (form.data.spaceScope === 'SPACE' ? spaceStore.mySpaces.find((s) => String(s.spaceId) === String(form.data.spaceId))?.spaceName || '' : '全部空间'));
const defaultTitle = computed(() => {
  const t = currentTemplate.value;
  if (!t || !form.data.periodValue) return '';
  const name = { DAILY: '运营日报', WEEKLY: '运营周报', MONTHLY: '运营月报', QUARTERLY: '运营季报', TOPIC: '专题报告' }[t.templateCode];
  return `${scopeName.value}${name}（${form.data.periodValue}）`;
});
const onTemplateChange = () => {
  const t = currentTemplate.value;
  form.data.periodValue = t?.periodExample || '';
  form.data.sections = [...(t?.defaultSections || [])];
  topicRange.value = t?.templateCode === 'TOPIC' && t.periodExample.includes('-') ? t.periodExample.split('-') : [];
};
const onTopicRange = (v: string[] | null) => {
  form.data.periodValue = v && v.length === 2 ? `${v[0]}-${v[1]}` : '';
};
/** 取消 = FAILED + fail_reason「用户取消」（架构师裁定不改 DDL，前端单独呈现为「已取消」） */
const isCanceled = (row?: TsReportTaskVo | null) => !!row && row.taskStatus === 'FAILED' && row.failReason === '用户取消';
const statusText = (row: TsReportTaskVo) => (isCanceled(row) ? '已取消' : dictLabel(ts_report_task_status.value, row.taskStatus));
const openCreate = async (templateCode?: string) => {
  await Promise.all([loadTemplates(), spaceStore.loadMySpaces()]);
  const tpl = (templateCode && templates.value.some((t) => t.templateCode === templateCode) ? templateCode : 'MONTHLY') as TsReportTaskBo['templateCode'];
  form.data = { templateCode: tpl, periodValue: '', spaceScope: 'ALL', spaceId: null, sections: [], exportFormat: 'PDF', reportTitle: '', notifyUserIds: [] };
  onTemplateChange();
  form.visible = true;
};
const submitCreate = async () => {
  await formRef.value?.validate();
  if (form.data.spaceScope === 'SPACE' && !form.data.spaceId) {
    proxy?.$modal.msgWarning('请选择子空间');
    return;
  }
  form.submitting = true;
  try {
    await createReportTask({ ...form.data, spaceId: form.data.spaceScope === 'SPACE' ? form.data.spaceId : null });
    proxy?.$modal.msgSuccess('任务已创建，正在生成');
    form.visible = false;
    query.mineOnly = false;
    await search();
  } finally {
    form.submitting = false;
  }
};

// 选人
const userOptions = ref<TsUserOptionVo[]>([]);
const userLoading = ref(false);
const searchUsers = async (keyword: string) => {
  if (!keyword) return;
  userLoading.value = true;
  try {
    const res = await searchUserOptions({ keyword, limit: 20 });
    userOptions.value = res.data || [];
  } finally {
    userLoading.value = false;
  }
};

// ---------------------------------------------------------------- 详情 / 重试 / 取消
const detail = reactive<{ visible: boolean; data?: TsReportTaskVo }>({ visible: false });
const openTaskDetail = async (row: TsReportTaskVo) => {
  await loadTemplates();
  const res = await getReportTask(row.taskId);
  detail.data = res.data;
  detail.visible = true;
};
const stepOf = (s: string) => ({ QUEUED: 0, RUNNING: 1, SUCCESS: 3, FAILED: 2 })[s] ?? 0; // R9 UA-63：FAILED 停在第 3 步（process=error）
const { run } = useConfirmAction();
const handleRetry = (row: TsReportTaskVo) =>
  run({ message: `确定重试任务「${row.taskNo}」？（已重试 ${row.retryCount || 0} / 3 次）`, successText: '已重新排队' }, () => retryReportTask(row.taskId), async () => {
    detail.visible = false;
    await load();
  });
const handleRemove = (row: TsReportTaskVo) =>
  run({ message: `确定删除任务「${row.taskNo}」？将同时删除已生成的报告文件，不可恢复。`, successText: '已删除' }, () => removeReportTask(row.taskId), async () => {
    detail.visible = false;
    await load();
  });
const handleCancel = (row: TsReportTaskVo) =>
  run({ message: `确定取消任务「${row.taskNo}」？取消后可重试。`, successText: '已取消' }, () => cancelReportTask(row.taskId), async () => {
    detail.visible = false;
    await load();
  });

// ---------------------------------------------------------------- 下载 / 打印
const handleDownload = async (reportId: number | string) => {
  const res = await getReportDownloadUrl(reportId);
  const url = absoluteReportFileUrl(res.data.url);
  proxy?.$modal.msgSuccess(`下载链接已生成，${parseTime(res.data.expireAt, '{h}:{i}')} 前有效`);
  window.open(url, '_blank');
};
/** 打印：以 inline 方式在新标签打开 PDF，交给浏览器打印（复用临时下载链接，不新增接口） */
const handlePrint = async (reportId: number | string) => {
  const res = await getReportDownloadUrl(reportId);
  window.open(absoluteReportFileUrl(res.data.url, true), '_blank');
};
const fmtSize = (n?: number | null) => (!n ? '-' : n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

// ---------------------------------------------------------------- 预览
const preview = reactive<{ visible: boolean; report?: TsReportVo; sections: TsReportSectionVo[]; active: string }>({ visible: false, sections: [], active: '' });
const previewContentRef = ref<HTMLDivElement>();
const chartRefs = new Map<string, HTMLDivElement>();
const charts = new Map<string, echarts.ECharts>();
const setChartRef = (code: string, el: HTMLDivElement | null) => {
  if (el) chartRefs.set(code, el);
  else chartRefs.delete(code);
};
const openPreview = async (row: TsReportTaskVo | TsReportVo) => {
  const rid = (row as TsReportTaskVo).reportId ?? (row as TsReportVo).reportId;
  const [r, s] = await Promise.all([getReport(rid as number | string), listReportSections(rid as number | string)]);
  preview.report = r.data;
  preview.sections = s.data || [];
  preview.active = preview.sections[0]?.sectionCode || '';
  detail.visible = false;
  preview.visible = true;
};
const renderAllCharts = () => {
  charts.forEach((c) => c.dispose());
  charts.clear();
  const palette = [cssVar('--el-color-primary'), cssVar('--el-color-success'), cssVar('--el-color-warning')];
  const axisColor = cssVar('--el-text-color-secondary');
  preview.sections.forEach((s) => {
    const el = chartRefs.get(s.sectionCode);
    if (!el || !s.chartJson) return;
    try {
      const cfg = JSON.parse(s.chartJson) as { type: string; x?: string[]; series?: { name: string; data: number[] }[]; data?: { name: string; value: number }[] };
      const chart = echarts.init(el);
      if (cfg.type === 'pie') {
        chart.setOption({ color: palette, tooltip: { trigger: 'item' }, legend: { bottom: 0, type: 'scroll' }, series: [{ type: 'pie', radius: ['35%', '65%'], data: cfg.data || [], label: { formatter: '{b} {d}%' } }] });
      } else {
        const multi = (cfg.series || []).length > 1;
        chart.setOption({
          color: palette,
          tooltip: { trigger: 'axis' },
          legend: { top: 0 },
          grid: { left: 56, right: multi ? 56 : 24, top: 36, bottom: 32 },
          xAxis: { type: 'category', data: cfg.x || [], axisLabel: { color: axisColor } },
          yAxis: multi ? [{ type: 'value' }, { type: 'value', splitLine: { show: false } }] : [{ type: 'value' }],
          series: (cfg.series || []).map((se, i) => ({ name: se.name, type: i === 0 ? cfg.type : 'line', yAxisIndex: multi && i > 0 ? 1 : 0, smooth: true, data: se.data, barMaxWidth: 32 }))
        });
      }
      charts.set(s.sectionCode, chart);
    } catch {
      /* 非法图表配置忽略 */
    }
  });
};
const scrollTo = (code: string) => {
  preview.active = code;
  previewContentRef.value?.querySelector(`#rpt-sec-${code}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
const onPreviewScroll = () => {
  const box = previewContentRef.value;
  if (!box) return;
  const top = box.getBoundingClientRect().top;
  let cur = preview.active;
  box.querySelectorAll<HTMLElement>('.preview-section').forEach((sec) => {
    if (sec.getBoundingClientRect().top - top <= 40) cur = sec.dataset.code || cur;
  });
  preview.active = cur;
};
watch(
  () => preview.visible,
  (v) => {
    if (!v) {
      charts.forEach((c) => c.dispose());
      charts.clear();
      chartRefs.clear();
    }
  }
);

onMounted(async () => {
  await loadTemplates();
  // P04 需求洞察「生成需求热点分析报告」入口：/sx2/industry-space/analysis/report?action=create&template=TOPIC
  if (route.query.action === 'create') {
    openCreate(String(route.query.template || ''));
  }
});
</script>

<style lang="scss" scoped>
// 卡内：筛选 / 工具行 / 分页不参与纵向收缩，表格区内滚（配合 AppMain :has(.table-card)）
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
.ts-table-toolbar__right .el-checkbox {
  margin-right: 8px;
  height: auto;
}
.status-progress {
  margin-top: 4px;
  :deep(.el-progress__text) {
    font-size: 12px !important;
  }
}
.fail-reason {
  color: var(--el-color-danger);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.form-hint {
  color: var(--el-text-color-secondary);
  &--placeholder {
    color: var(--el-text-color-placeholder);
  }
}

// ---- 创建抽屉：章节勾选两列
.section-group {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 16px;
  width: 100%;
}
.section-item {
  height: auto;
  align-items: flex-start;
  margin-right: 0;
  :deep(.el-checkbox__label) {
    display: flex;
    flex-direction: column;
    line-height: 1.5;
    white-space: normal;
  }
  &__desc {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

// ---- 预览弹窗（051）：头部用积木 ts-dialog__head（R7 回收本地 .preview-head 样式）；正文 70vh；左目录 + 右「纸面」
.preview-head__actions .el-button + .el-button {
  margin-left: 8px;
}
.preview-body {
  display: flex;
  gap: 16px;
  height: 70vh;
}
.preview-toc {
  width: 160px;
  flex: none;
  border-right: 1px solid var(--el-border-color-lighter);
  padding-right: 8px;
  &__title {
    font-weight: 600;
    color: var(--el-text-color-primary);
    margin: 4px 0 8px;
  }
  &__item {
    display: block;
    padding: 6px 8px;
    border-radius: var(--app-radius-base, 4px);
    cursor: pointer;
    color: var(--el-text-color-regular);
    font-size: 13px;
    &:hover,
    &.active {
      background: var(--el-color-primary-light-9);
      color: var(--el-color-primary);
    }
  }
}
.preview-content {
  flex: 1;
  min-width: 0;
  overflow: auto;
  background: var(--ts-page-bg, var(--el-fill-color-light));
  border-radius: var(--app-radius-md, 4px);
  padding: 16px;
}
.preview-paper {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-radius-md, 4px);
  padding: 24px 32px 40px;
  &__title {
    text-align: center;
    font-size: 18px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    line-height: 28px;
  }
  &__meta {
    text-align: center;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin: 6px 0 20px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--el-border-color-lighter);
    .sep {
      margin: 0 8px;
      color: var(--el-border-color);
    }
  }
}
.preview-section {
  margin-bottom: 28px;
}
.rpt-chart {
  height: 300px;
  margin-top: 8px;
}
.rpt-html {
  line-height: 1.8;
  color: var(--el-text-color-primary);
  :deep(h3) {
    font-size: 15px;
    font-weight: 600;
    margin: 0 0 8px;
    padding-left: 10px;
    border-left: 3px solid var(--el-color-primary);
  }
  :deep(table.rpt-table) {
    width: 100%;
    border-collapse: collapse;
    margin: 8px 0;
    font-size: 13px;
    th,
    td {
      border: 1px solid var(--el-border-color-lighter);
      padding: 6px 10px;
      text-align: left;
    }
    th {
      background: var(--ts-table-header-bg, var(--el-fill-color-lighter));
      font-weight: 600;
    }
  }
  :deep(p.empty) {
    color: var(--el-text-color-placeholder);
  }
  :deep(ol) {
    padding-left: 20px;
  }
}
/* R8-C3 UA-24：报告模板紧凑卡片栅格（替代 5 行 × 44px 表） */
.tpl-grid { grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
.tpl-card { padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; }
.tpl-card__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.tpl-card__sections { font-size: 12px; line-height: 18px; color: var(--el-text-color-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.tpl-card__foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; .ts-cell-sub { display: inline; } }
</style>
