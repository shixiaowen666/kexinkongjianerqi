# AuditTimeline 审核时间轴

用于展示审批进度节点，支持发起 / 通过 / 驳回 / 待审核状态样式。位于 monorepo 公共包 `@trustspace/components`，各应用可直接引用。

## 安装依赖

确保应用 `package.json` 中已声明：

```json
{
  "dependencies": {
    "@trustspace/components": "workspace:*"
  }
}
```

然后执行：

```bash
pnpm install
```

## 基础用法

```vue
<template>
  <AuditTimeline :nodes="auditNodes" title="审核状态" />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { AuditTimeline } from '@trustspace/components';
import type { ApprovalProgressNode } from '@trustspace/components';

const auditNodes = ref<ApprovalProgressNode[]>([
  {
    nodeCode: 'start',
    status: 'submit',
    statusText: '发起申请',
    finishTime: '2026-07-25 18:49:00',
    approverText: '山西XXXXXX有限公司'
  },
  {
    nodeCode: 'audit1',
    status: 'done',
    statusText: '审核通过',
    finishTime: '2026-07-25 18:49:00',
    approverText: '数据交易平台管理员',
    message: '支付凭证信息确认无误，审核通过。'
  },
  {
    nodeCode: 'audit2',
    status: 'waiting',
    statusText: '待审核',
    finishTime: '2026-07-25 18:49:00',
    approverText: '业务管理员'
  }
]);
</script>
```

## Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `nodes` | `ApprovalProgressNode[]` | `[]` | 审批节点列表 |
| `title` | `string` | `'审核状态'` | 卡片标题 |
| `emptyText` | `string` | `'暂无审核记录'` | `nodes` 为空时的占位文案 |

## ApprovalProgressNode

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `nodeName` | `string` | 节点名称 |
| `nodeCode` | `string` | 节点编码 |
| `status` | `string` | 节点状态（见下表） |
| `statusText` | `string` | 状态展示文案；有值时优先展示 |
| `finishTime` | `string` | 完成/操作时间，会格式化为 `2026.07.25 18:49` |
| `approver` | `string` | 审批人标识 |
| `approverText` | `string` | 审批人/主体展示名 |
| `message` | `string \| null` | 审核意见或驳回原因；有值时展示灰底卡片 |
| `customNode` | `boolean` | 是否自定义节点 |

## 状态映射规则

组件根据 `status`、`statusText` 解析为 UI 状态：

| UI 状态 | 触发条件（示例） | 默认文案 | 图标背景色 |
| --- | --- | --- | --- |
| `initiate` | `status` 为 `start` / `submit`，或文案含「发起」「提交」 | 发起申请 | `#f0f0f0` |
| `pass` | `status` 为 `done` / `processing`，或文案含「通过」「完成」 | 审核通过 | `#e8f3ff` |
| `reject` | `status` 为 `reject` / `back`，或文案含「驳回」「拒绝」 | 驳回 | `#fff1f0` |
| `pending` | `status` 为 `pending` / `waiting` / `todo`，或文案含「待」；其余未匹配默认待审 | 待审核 | `#e8f9f6` |

> 若同时传入 `statusText`，页面上展示文案以 `statusText` 为准；UI 颜色/图标仍按上表规则解析。

## 与业务数据对接示例

```ts
import { computed } from 'vue';
import type { ApprovalProgressNode } from '@trustspace/components';

// 假设详情接口返回 approvalProgress.nodes
const auditNodes = computed<ApprovalProgressNode[]>(
  () => detail.value?.approvalProgress?.nodes ?? []
);
```

```vue
<AuditTimeline :nodes="auditNodes" empty-text="暂无审批记录" />
```

## 直接路径引用（可选）

```ts
import AuditTimeline from '@trustspace/components/AuditTimeline';
```

## 目录结构

```text
AuditTimeline/
├── index.vue        # 组件主入口
├── StatusIcon.vue   # 状态图标（内联 SVG）
├── types.ts         # 类型定义
├── icons/           # SVG 资源（备份/设计稿）
└── README.md        # 用法说明
```
