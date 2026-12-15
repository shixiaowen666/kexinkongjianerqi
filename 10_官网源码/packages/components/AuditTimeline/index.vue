<!--
  标题：      AuditTimeline/index.vue
  功能：      审核记录时间轴
  说明：      展示审批进度节点列表，支持发起/通过/驳回/待审批/终止状态样式；monorepo 公共组件
  当前版本：   1.4
  开发信息：   Created by 黄斌斌 2026-07-30
  修改记录：
  修改人：        黄斌斌
    -  2026-07-30：新增组件
    -  2026-08-05：按设计稿调整为竖线时间轴布局
    -  2026-08-05：抽离至 packages/components，图标内置不依赖应用 svg-icon
    -  2026-08-05：改为内联 StatusIcon，修复 workspace 下 .svg 导入不生效
    -  2026-08-05：图标区域按状态展示不同背景色
    -  2026-09-02：首节点 statusText 统一展示为「发起申请」 - yaolei
    -  2026-09-03：调整为末节点（时间轴最底部）统一展示为「发起申请」 - yaolei
    -  2026-09-04：名称展示规则收口到组件：末节点展示 approverText，其余节点展示 nodeName - yaolei
  修改人：        郭旭东
    -  2026-09-16：status=termination 时图标与文案灰色，不展示审核意见
    -  2026-09-17：末节点「发起申请」图标与文案对齐为 initiate（文档+加号），避免误用 pass 对号
    -  2026-09-17：「发起申请」文案颜色改为 #999999
    -  2026-09-17：标题改为 #FAFAFA 浅灰条 + 左侧蓝竖线，内容区去独立白卡片
-->
<template>
  <div v-if="title" class="card-title">{{ title }}</div>
  <div class="audit-timeline-card">
    <div v-if="nodes.length === 0" class="audit-empty">{{ emptyText }}</div>
    <div v-else class="audit-timeline">
      <div
        v-for="(item, index) in nodes"
        :key="`${item.nodeCode || ''}-${index}`"
        class="audit-step"
        :class="[`is-${resolveAuditStatus(item, index)}`, { 'is-last': index === nodes.length - 1 }]"
      >
        <div class="audit-axis" :class="`is-${resolveAuditStatus(item, index)}`">
          <StatusIcon class="audit-axis__icon" :status="resolveAuditStatus(item, index)" />
        </div>

        <div class="audit-main">
          <div class="audit-time">{{ formatFinishTime(item.finishTime) }}</div>
          <div class="audit-header">
            <span class="audit-name">{{ getDisplayName(item, index) }}</span>
            <span class="audit-divider">|</span>
            <span class="audit-status">{{ getDisplayStatusText(item, index) }}</span>
          </div>
          <div v-if="shouldShowMessage(item, index)" class="audit-reason">
            <div class="audit-reason__label">
              {{ resolveAuditStatus(item, index) === 'reject' ? '驳回原因：' : '审核意见：' }}
            </div>
            <div class="audit-reason__text">{{ item.message }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="AuditTimeline">
import type { ApprovalProgressNode, AuditUiStatus } from './types'
import StatusIcon from './StatusIcon.vue'

const props = withDefaults(
  defineProps<{
    /** 审批节点列表 */
    nodes?: ApprovalProgressNode[]
    /** 无数据时的占位文案 */
    emptyText?: string
    /** 标题 */
    title?: string
    /**
     * 是否强制首节点状态文案展示为「发起申请」
     * 默认 true（兼容既有页面）；页面已按数据精确传入 statusText 时置 false，完全以页面数据为准
     */
    forceFirstInitiate?: boolean
  }>(),
  {
    nodes: () => [],
    emptyText: '暂无审核记录',
    title: '审核状态',
    forceFirstInitiate: true
  }
)

/**
 * 节点展示状态
 * 末节点（时间轴底部「发起申请」）固定 initiate，与文案/图标一致
 * 终止 -> termination
 * 发起/提交 -> initiate
 * 通过/完成 -> pass
 * 驳回 -> reject
 * 待审 -> pending
 */
const resolveAuditStatus = (item: ApprovalProgressNode, index?: number): AuditUiStatus => {
  // 末节点文案强制为「发起申请」，图标同步使用文档+加号，避免接口 status=done/pass 时误显示对号
  if (index !== undefined && index === props.nodes.length - 1) {
    return 'initiate'
  }

  const status = String(item.status || '').toLowerCase()
  const text = String(item.statusText || '')

  if (['termination', 'terminate'].includes(status) || text.includes('终止')) {
    return 'termination'
  }
  if (['reject', 'back'].includes(status) || text.includes('驳回') || text.includes('拒绝')) {
    return 'reject'
  }
  if (['pending', 'waiting', 'todo'].includes(status) || text.includes('待')) {
    return 'pending'
  }
  if (text.includes('发起') || text.includes('提交') || status === 'start' || status === 'submit') {
    return 'initiate'
  }
  if (
    status === 'done' ||
    status === 'processing' ||
    text.includes('完成') ||
    text.includes('通过')
  ) {
    return 'pass'
  }
  return 'pending'
}

/** UI 状态对应的兜底文案（节点未提供 statusText 时使用） */
const AUDIT_STATUS_TEXT_MAP: Record<AuditUiStatus, string> = {
  initiate: '发起申请',
  pass: '审核通过',
  reject: '驳回',
  pending: '待审核',
  termination: '终止'
}

/**
 * 状态文案展示
 * 末节点（数组最后一项，即时间轴最底部）统一展示「发起申请」；
 * 其余节点优先使用接口返回的 statusText，缺失时按 UI 状态映射兜底
 */
const getDisplayStatusText = (item: ApprovalProgressNode, index: number) => {
  if (index === props.nodes.length - 1) return '发起申请'
  if (item.statusText) return item.statusText
  return AUDIT_STATUS_TEXT_MAP[resolveAuditStatus(item, index)] || '-'
}

/** 末节点用 approverText，其余用 nodeName。 */
const getDisplayName = (item: ApprovalProgressNode, index: number) => {
  if (index === props.nodes.length - 1) {
    return item.approverText || '-'
  }
  return item.nodeName || '-'
}

/** 时间展示：保持接口返回的原始格式，不做二次加工 */
const formatFinishTime = (time?: string) => {
  return time?.trim() || '-'
}

/** 终止态不展示审核意见 / 驳回原因 */
const shouldShowMessage = (item: ApprovalProgressNode, index?: number) => {
  if (!item.message) return false
  return resolveAuditStatus(item, index) !== 'termination'
}
</script>

<style lang="scss" scoped>
/* 与详情页区块标题一致：浅灰条 #FAFAFA + 左侧蓝竖线 */
.card-title {
  position: relative;
  margin: 0;
  padding: 16px 20px 16px 30px;
  color: #333333;
  font-size: 18px;
  font-weight: 600;
  line-height: 24px;
  background: #fafafa;

  &::before {
    position: absolute;
    top: 50%;
    left: 16px;
    width: 3px;
    height: 16px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

.audit-timeline-card {
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  padding: 24px 16px 16px;
  margin-bottom: 0;
  box-sizing: border-box;
}

.audit-empty {
  padding: 24px 0 36px;
  color: #909399;
  font-size: 14px;
  text-align: center;
}

.audit-timeline {
  display: flex;
  flex-direction: column;
}

.audit-step {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding-bottom: 28px;

  &.is-last {
    padding-bottom: 8px;
  }

  /* 竖向连接线：从图标下方贯穿到下一节点（含间距） */
  &:not(.is-last)::before {
    content: '';
    position: absolute;
    top: 30px;
    left: 13px;
    bottom: 0;
    width: 2px;
    background: #aaaaaa;
  }
}

.audit-axis {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: 6px;
  box-sizing: border-box;

  &.is-initiate {
    background: #f0f0f0;
  }

  &.is-pass {
    background: #e8f3ff;
  }

  &.is-reject {
    background: #fff1f0;
  }

  &.is-pending {
    background: #e8f9f6;
  }

  &.is-termination {
    background: #f0f0f0;
  }
}

.audit-axis__icon {
  width: 24px;
  height: 24px;
}

.audit-main {
  flex: 1;
  min-width: 0;
  padding-top: 0;
}

.audit-time {
  color: #999999;
  font-size: 14px;
  line-height: 20px;
  margin-bottom: 4px;
}

.audit-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  line-height: 22px;
}

.audit-name {
  color: #000000;
  font-size: 16px;
  font-weight: 600;
}

.audit-divider {
  color: #999999;
  font-size: 14px;
  line-height: 22px;
}

.audit-status {
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
}

.audit-reason {
  margin-top: 10px;
  padding: 12px 14px;
  border-radius: 6px;
  background: #fafafa;
  color: #595959;
  font-size: 13px;
  line-height: 22px;
}

.audit-reason__label {
  color: #000000;
  margin-bottom: 2px;
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
}

.audit-reason__text {
  word-break: break-all;
  white-space: pre-wrap;
  color: #404040;
  font-size: 14px;
  line-height: 22px;
  font-weight: 400;
}

.audit-step.is-initiate {
  .audit-status {
    color: #999999;
  }
}

.audit-step.is-pass {
  .audit-status {
    color: #177fff;
  }
}

.audit-step.is-reject {
  .audit-status {
    color: #f5222d;
  }
}

.audit-step.is-pending {
  .audit-status {
    color: #2fc0a8;
  }
}

.audit-step.is-termination {
  .audit-status {
    color: #8c8c8c;
  }
}
</style>
