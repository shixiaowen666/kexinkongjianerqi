# IndustryCategorySidebar 行业分类侧栏

可折叠、支持多选的行业分类筛选侧栏组件。以**树形结构**展示全部分类，支持父子联动勾选；默认在组件内自动请求接口，多选后通过 `change` 事件通知父组件刷新列表，**不会阻塞**右侧主内容区域交互。

## 文件结构

```
IndustryCategorySidebar/
├── index.vue                                    # 侧栏主组件
├── components/
│   └── IndustryCategoryTreeItem.vue             # 树节点（递归，展开/收起 + 联动多选）
├── types.ts                                     # 类型定义
├── utils.ts                                     # 接口数据转换、勾选联动工具
└── README.md                                    # 使用说明（本文件）

api/industryCategory/
├── index.ts                                     # listIndustryCategory 接口
└── types.ts                                     # 接口类型定义
```

## 功能特性

- **树形展示**：完整展示行业分类层级，每个父级可展开 / 收起
- **父子联动多选**：
  - 勾选父级 → 自动勾选全部子级
  - 取消父级 → 自动取消全部子级
  - 子级部分选中 → 父级半选
  - 子级全部选中 / 取消 → 父级同步勾选 / 取消
- **层级可配置**：默认仅展示一级父类（子级收起）；可通过 `maxLevel` 限制最大展示层级
- **文本溢出提示**：分类名称过长显示省略号时，悬停展示完整 `tooltip`
- 底部操作区：有选中项时显示「清空选择」与「已选择 X 条」
- 支持侧栏折叠 / 展开（收起后显示竖条展开按钮）
- 默认 `autoFetch` 自动请求 `GET /data-trade/industry-category/list`
- 兼容接口返回嵌套 `children` 或扁平 `parentId` 列表
- 两种样式模式：`page`（页面卡片）/ `dialog`（弹窗内嵌）

## 接口说明

| 项目 | 说明                                                |
| ---- | --------------------------------------------------- |
| 地址 | `GET /data-trade/industry-category/list`         |
| 封装 | `@/api/industryCategory` → `listIndustryCategory()` |

响应示例：

```json
{
  "total": 0,
  "rows": [
    {
      "id": 1,
      "code": "A",
      "name": "农、林、牧、渔业",
      "parentId": 0,
      "level": 1,
      "children": [
        {
          "id": 2,
          "code": "A01",
          "name": "农业",
          "parentId": 1,
          "level": 2,
          "children": []
        }
      ]
    }
  ],
  "code": 200,
  "msg": "操作成功"
}
```

组件内部将接口数据转换为树节点 `{ label: name, value: code || id, level, children }`。`v-model` 绑定值为选中节点的 `value` 数组（优先 `code`，无 `code` 时使用 `id`）。

## 基础用法（推荐：auto-fetch）

适用于列表页，由组件自动拉取分类数据。默认仅展示一级父类，点击展开箭头可查看子级：

```vue
<template>
  <IndustryCategorySidebar
    ref="industrySidebarRef"
    v-model="selectedIndustries"
    v-model:collapsed="sidebarCollapsed"
    auto-fetch
    variant="page"
    :expand-gutter="16"
    @change="handleIndustryChange"
    @loaded="handleIndustryOptionsLoaded"
  />
</template>

<script setup lang="ts">
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';

const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();

const handleIndustryChange = (values: string[]) => {
  // 刷新列表，将 values 作为行业分类筛选条件
  console.log('选中分类：', values);
};

const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};
</script>
```

## 配置展示层级

```vue
<!-- 仅展示一级分类（不可展开子级） -->
<IndustryCategorySidebar v-model="selectedIndustries" auto-fetch :max-level="1" />

<!-- 展示到第 2 级，并默认展开第 1 层 -->
<IndustryCategorySidebar v-model="selectedIndustries" auto-fetch :max-level="2" :default-expand-depth="1" />

<!-- 展示全部层级（默认），初始仅展示一级父类 -->
<IndustryCategorySidebar v-model="selectedIndustries" auto-fetch />
```

| 属性                 | 说明                                                                   |
| -------------------- | ---------------------------------------------------------------------- |
| `maxLevel`           | 最大展示层级。`1` = 仅一级；不传 = 展示全部层级                        |
| `defaultExpandDepth` | 默认展开深度。`0` = 仅展示一级父类（子级收起）；`1` = 默认展开到第二层 |

## 手动传入选项（auto-fetch 关闭）

适用于弹窗等由父组件统一管理数据的场景。传入的 `options` 为扁平一级列表时，组件会按无子级节点展示：

```vue
<IndustryCategorySidebar
  v-model="selectedIndustries"
  v-model:collapsed="sidebarCollapsed"
  :auto-fetch="false"
  :options="industryOptions"
  :loading="industryOptionsLoading"
  variant="dialog"
  :expand-gutter="16"
  @change="handleIndustryChange"
/>
```

## Props

| 属性                              | 类型                       | 默认值       | 说明                                              |
| --------------------------------- | -------------------------- | ------------ | ------------------------------------------------- |
| `modelValue` / `v-model`          | `string[]`                 | —            | **必填。** 已选中的分类 `value` 数组              |
| `collapsed` / `v-model:collapsed` | `boolean`                  | `false`      | 侧栏是否收起                                      |
| `autoFetch`                       | `boolean`                  | `true`       | 是否在组件内自动请求行业分类接口                  |
| `options`                         | `IndustryCategoryOption[]` | `[]`         | 分类选项；`autoFetch` 为 `false` 时由父组件传入   |
| `loading`                         | `boolean`                  | `false`      | 选项加载中；`autoFetch` 为 `false` 时由父组件控制 |
| `title`                           | `string`                   | `'行业分类'` | 侧栏标题                                          |
| `variant`                         | `'page' \| 'dialog'`       | `'page'`     | 样式模式                                          |
| `expandGutter`                    | `number`                   | `16`         | 展开条宽度及页面模式下的左偏移（px）              |
| `width`                           | `number`                   | `220`        | 侧栏展开宽度（px）                                |
| `maxLevel`                        | `number`                   | 不限         | 最大展示层级，`1` 表示仅展示一级                  |
| `defaultExpandDepth`              | `number`                   | `0`          | 默认展开深度，`0` 表示仅展示一级父类              |

## Events

| 事件名              | 参数                                  | 说明                                     |
| ------------------- | ------------------------------------- | ---------------------------------------- |
| `update:modelValue` | `(value: string[])`                   | 选中项变化（v-model）                    |
| `change`            | `(value: string[])`                   | 选中项变化，建议在回调中刷新列表         |
| `loaded`            | `(options: IndustryCategoryOption[])` | 接口加载完成，返回扁平化后的全部分类选项 |

## 暴露方法

| 方法      | 说明                                   |
| --------- | -------------------------------------- |
| `reset()` | 清空选中项、恢复默认展开状态并展开侧栏 |

## 选中值说明

- `v-model` 为 `string[]`，每项对应节点的 `value`（`code` 优先，否则为 `id` 字符串）
- 勾选父级时，会自动包含其全部子孙节点 value；取消子级时父级会变为半选或取消
- 父级节点仅在**全部子级选中**时才会出现在 `v-model` 数组中

## 项目内引用

| 页面         | 路径                                                                         | 模式                    |
| ------------ | ---------------------------------------------------------------------------- | ----------------------- |
| 数据产品管理 | `src/views/dataTrade/dataProduct/index.vue`                                  | `page` + `auto-fetch`   |
| 订单管理     | `src/views/userCenter/orderManage/index.vue`                                 | `page` + `auto-fetch`   |
| 收藏管理     | `src/views/userCenter/favoriteManage/index.vue`                              | `page` + `auto-fetch`   |
| 需求管理     | `src/views/userCenter/demandManage/index.vue`                                | `page` + `auto-fetch`   |
| 商户订单管理 | `src/views/merchantCenter/orderManagement/index.vue`                         | `page` + `auto-fetch`   |
| 上架管理     | `src/views/merchantCenter/listingManagement/index.vue`                       | `page` + `auto-fetch`   |
| 商户需求管理 | `src/views/merchantCenter/demandManage/index.vue`                            | `page` + `auto-fetch`   |
| 地理时空专区 | `src/views/dataTrade/specialZone/geoSpatial/components/productDetail.vue`    | `page` + `auto-fetch`   |
| 添加产品弹窗 | `src/views/dataTrade/specialZone/geoSpatial/components/AddProductDialog.vue` | `dialog` + `auto-fetch` |

## 注意事项

1. **默认自动请求接口**，列表页无需再单独调用 `loadIndustryOptions`。
2. 父容器需为侧栏提供高度（如 `:deep(.industry-category-sidebar) { height: 100%; }`）。
3. 页面模式收起时，父级布局建议绑定 `is-sidebar-collapsed` 并将 `gap` 设为 `0`。
4. 底部「清空选择 / 已选择 X 条」仅在**有选中项时显示**，未选中时不占空间。
5. 分类名称过长时会显示省略号，鼠标悬停可查看完整名称（仅溢出时显示 tooltip）。
