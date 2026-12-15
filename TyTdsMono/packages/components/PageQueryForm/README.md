# PageQueryForm 列表查询表单

用于列表页查询区：配置化字段、固定列宽多列布局、查询/重置、字段数 ≥ 4 时支持收起/展开。位于 monorepo 公共包 `@trustspace/components`，各应用可直接引用。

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
  <PageQueryForm
    :model="queryParams"
    :fields="queryFields"
    label-width="110px"
    actions-inline
    @search="handleQuery"
    @reset="handleReset"
  />
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const queryParams = reactive({
  name: '',
  status: undefined as string | undefined
});

const queryFields: PageQueryFieldConfig[] = [
  { prop: 'name', label: '名称', type: 'input', placeholder: '请输入名称' },
  {
    prop: 'status',
    label: '状态',
    type: 'select',
    placeholder: '请选择状态',
    options: [
      { label: '启用', value: '1' },
      { label: '停用', value: '0' }
    ]
  }
];

const handleQuery = () => {
  // 查询
};

const handleReset = () => {
  queryParams.name = '';
  queryParams.status = undefined;
};
</script>
```

## Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model` | `Record<string, any>` | — | 表单绑定对象（必填） |
| `fields` | `PageQueryFieldConfig[]` | — | 表单项配置 |
| `labelWidth` | `string \| number` | `'140px'` | 标签宽度，列宽 = label + 220px 控件 |
| `labelPosition` | `'left' \| 'right' \| 'top'` | `'right'` | 标签位置 |
| `gutter` | `number` | `20` | 列最小间距 |
| `useCard` | `boolean` | `true` | 是否使用 el-card 包裹 |
| `actionsInline` | `boolean` | `false` | 操作区与字段同一行；启用收起时强制行内 |
| `showActions` | `boolean` | `true` | 是否展示操作区 |
| `showPrimary` / `showReset` | `boolean` | `true` | 查询 / 重置按钮 |
| `searchText` / `resetText` | `string` | `'查询'` / `'重置'` | 按钮文案 |
| `resetButtonType` | `'default' \| 'primary'` | `'default'` | 重置按钮样式 |
| `inputBackground` | `string` | `'#f7f8fc'` | 输入框背景色 |
| `enableCollapse` | `boolean` | `true` | 字段 ≥ 4 时展示展开/收起 |
| `defaultExpanded` | `boolean` | `false` | 初始是否展开 |
| `collapsedFieldCount` | `number` | `3` | 收起时最多展示字段数（宽不够时自动变为 2） |
| `resetFieldsOnReset` | `boolean` | `true` | 重置时是否 `resetFields` |
| `validateBeforeSubmit` | `boolean` | `false` | 查询前是否先校验 |

## 插槽

| 插槽 | 说明 |
| --- | --- |
| `header` | 查询卡片顶部（如 tabs） |
| `actions` | 自定义查询/重置按钮（展开收起仍由组件渲染） |
| `field-{prop}` 或 `field.slot` | 自定义某个表单项控件 |

## 事件

| 事件 | 说明 |
| --- | --- |
| `search` / `submit` | 点击查询 |
| `reset` | 点击重置 |
| `collapse-change` | 展开状态变化，参数为 `expanded: boolean` |

## 布局约定

- 单个表单项固定宽：`labelWidth + 220px`，不压缩 label/控件。
- 操作区（查询/重置/收起）与表单项同宽，按钮在区内右对齐。
- 收起：一行展示 2 或 3 个字段 + 操作区（合计最多 4 列），剩余宽度用间距均分。
- 展开：grid 共用列轨道，按容器宽度计算列数，**一行最多 4 列**；放不下换行，两行列对齐。

## 直接路径引用（可选）

```ts
import PageQueryForm from '@trustspace/components/PageQueryForm';
import type { PageQueryFieldConfig } from '@trustspace/components';
```

## 目录结构

```text
PageQueryForm/
├── index.vue        # 组件主入口
├── types.ts         # 类型定义
├── icons/           # 展开/收起箭头 SVG
│   ├── arrow-up.svg
│   └── arrow-down.svg
└── README.md        # 用法说明
```
