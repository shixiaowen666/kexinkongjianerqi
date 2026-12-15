# BatchAudit 批量审核（审批）

为各类审核列表提供「勾选多条 → 批量审批弹窗 → 一次性提交」的通用能力，包含弹窗、工具栏按钮与组合式函数三部分。位于 monorepo 公共包 `@trustspace/components`，各应用可直接引用。

组件**不感知业务字段**：预览列与提交入参全部由页面侧配置，ID 组装（`items[]` / `recordIds` / `taskIds` 等）在 `submitFn` 适配层完成，新增审核模块时组件零改动。

## 安装依赖

确保应用 `package.json` 中已声明：

```json
{
  "dependencies": {
    "@trustspace/components": "workspace:*",
    "element-plus": "^2.13.0"
  }
}
```

本仓库所有子应用均已安装。然后执行：

```bash
pnpm install
```

## 基础用法（四段式）

```vue
<template>
  <!-- 1. 工具栏按钮：未选中时禁用，右侧展示已选条数提示；text 可选，用于统一「批量审核 / 批量审批」口径 -->
  <BatchAuditButton :count="batchSelectedCount" item-name="产品" text="批量审批" @click="openBatchAudit" />

  <!-- 2. 表格：勾选列 + selection-change + ref（el-table 或封装表格均可） -->
  <el-table ref="batchTableRef" :data="list" row-key="recordId" @selection-change="handleBatchSelectionChange">
    <el-table-column type="selection" width="55" :selectable="batchSelectable" />
    <!-- 业务列 -->
  </el-table>

  <!-- 3. 弹窗：预览列 + 审批结果 + 审批意见 -->
  <BatchAuditDialog
    v-model="batchDialogVisible"
    :rows="batchSelectedRows"
    :columns="batchAuditColumns"
    :loading="batchSubmitting"
    row-key="recordId"
    @confirm="handleBatchConfirm"
  />
</template>

<script setup lang="ts">
import { BatchAuditButton, BatchAuditDialog, useBatchAudit } from '@trustspace/components';
import type { BatchAuditColumn } from '@trustspace/components';
import { batchAuditProductApproval } from '@/api/xxx';

// 4. hook：勾选管理 + 弹窗开关 + 提交（submitFn 负责把通用 payload 映射为后端 Bo）
const {
  selectedRows: batchSelectedRows,
  selectedCount: batchSelectedCount,
  dialogVisible: batchDialogVisible,
  submitting: batchSubmitting,
  tableRef: batchTableRef,
  selectable: batchSelectable,
  handleSelectionChange: handleBatchSelectionChange,
  openBatchAudit,
  handleBatchConfirm
} = useBatchAudit({
  rowKey: 'recordId',
  submitFn: ({ rows, result, opinion }) =>
    batchAuditProductApproval({
      recordIds: rows.map((row) => row.recordId),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => getList()
});

/** 弹窗预览列：formatter 返回空值时统一展示「无」 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'approvalNo', label: '审核单号', minWidth: 160 },
  { prop: 'name', label: '产品名称', minWidth: 160 }
];
</script>
```

## 目录结构

```text
BatchAudit/
├── index.vue                # 批量审批弹窗（预览表格 + 审批结果 + 审批意见 + 可选公示）
├── BatchAuditButton.vue     # 工具栏「批量审核」按钮 + 已选条数提示
├── useBatchAudit.ts         # 组合式函数：勾选管理 / selectable / 弹窗开关 / 提交 / 清空
├── types.ts                 # BatchAuditRow / Column / SubmitPayload / SubmitFn / UseBatchAuditOptions
└── README.md                # 用法说明
```

## BatchAuditDialog Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `modelValue` | `boolean` | `false` | 弹窗显隐（支持 `v-model`） |
| `title` | `string` | `'批量审核'` | 弹窗标题 |
| `width` | `string \| number` | `'720px'` | 弹窗宽度 |
| `rows` | `BatchAuditRow[]` | `[]` | 待审批记录（来自列表勾选） |
| `rowKey` | `string` | `'id'` | 行唯一键 |
| `columns` | `BatchAuditColumn[]` | `[]` | 预览表格列配置 |
| `removable` | `boolean` | `true` | 是否支持单条移除 |
| `loading` | `boolean` | `false` | 外部提交中状态（与内部 submitting 合并） |
| `resultLabel` | `string` | `'审批结果'` | 审批结果表单标签 |
| `opinionLabel` | `string` | `'审批意见'` | 审批意见表单标签 |
| `placeholder` | `string` | `'请输入审批意见'` | 审批意见输入框占位文案 |
| `agreeValue` / `rejectValue` | `string` | `'agree'` / `'reject'` | 通过 / 驳回取值 |
| `agreeLabel` / `rejectLabel` | `string` | `'同意'` / `'驳回'` | 通过 / 驳回文案 |
| `defaultResult` | `string` | `'agree'` | 默认审批结果 |
| `maxLength` | `number` | `500` | 审批意见最大长度 |
| `showPublicity` | `boolean` | `false` | 审核通过时是否展示「是否公示 / 公示天数」 |
| `defaultPublicityDays` | `number` | `3` | 公示天数默认值 |
| `submitFn` | `BatchAuditSubmitFn` | — | 传入后由弹窗自行提交并在成功后关闭；未传入时仅 emit `confirm`，由页面接管 |

## BatchAuditDialog 事件与方法

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `boolean` | 弹窗显隐双向绑定 |
| `confirm` | `BatchAuditSubmitPayload` | 校验通过并点击确认（未传 `submitFn` 时由页面接管提交） |
| `submitted` | `BatchAuditSubmitPayload` | 传入 `submitFn` 且提交成功 |
| `cancel` / `close` | — | 取消 / 关闭弹窗 |

| 暴露方法 | 说明 |
| --- | --- |
| `open()` / `close()` / `reset()` | 打开 / 关闭 / 重置表单 |

## BatchAuditButton Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `count` | `number` | `0` | 已选条数，为 0 时按钮禁用 |
| `disabled` | `boolean` | `false` | 外部强制禁用 |
| `tipText` | `string` | 按 `itemName` 拼接 | 按钮 tooltip 文案 |
| `text` | `string` | `'批量审核'` | 按钮文案，同时作为后置提示与 tooltip 的动作词（传 `批量审批` 时提示同步变化） |
| `itemName` | `string` | `'数据'` | 业务名词，用于拼接提示文案 |
| `hideLabel` | `boolean` | `false` | 是否隐藏后置提示文案 |

## useBatchAudit 配置项与返回值

```ts
useBatchAudit({
  rowKey: 'recordId',                       // 行唯一键，默认 id
  selectable: (row) => row.canAudit === true, // 行是否可选，默认仅 canAudit === true 的行
  submitFn: async (payload) => api(payload),  // 批量提交函数
  onSuccess: () => getList(),                 // 提交成功后回调（一般用于刷新列表）
  emptyMessage: '请先选择审核中的数据'          // 未选中时的提示文案
});
```

返回值：`rowKey / selectedRows / selectedCount / dialogVisible / submitting / tableRef / selectable / handleSelectionChange / clearSelection / openBatchAudit / handleBatchConfirm`。

## 设计要点

- `selectable` 默认取后端返回的 `canAudit === true`，即只有「审核中」的数据可勾选；不支持的行即使在表格里被全选也会被过滤掉。
- 弹窗内 `currentRows` 是 `rows` 的浅拷贝副本，单条移除 / 清空不会污染页面选中态。
- `tableRef` 需要绑定到表格实例，`clearSelection()` 会同时清空表格内部勾选；`el-table` 与封装表格（如 `PageDataTable`）均暴露该方法。
- 提交成功后统一：提示「已提交 N 条记录的审核结果」→ 关闭弹窗 → 清空勾选 → 回调 `onSuccess` 刷新列表；提交失败只打印日志，不打断用户操作。
- 样式全部为硬编码 hex/px，不依赖任何 scss 变量，跨应用复用无需额外配置。

## 直接路径引用（可选）

```ts
import BatchAuditDialog from '@trustspace/components/BatchAudit';
import BatchAuditButton from '@trustspace/components/BatchAudit/BatchAuditButton.vue';
import { useBatchAudit } from '@trustspace/components/BatchAudit/useBatchAudit';
import { BatchAuditColumn } from '@trustspace/components/BatchAudit/types';
```
