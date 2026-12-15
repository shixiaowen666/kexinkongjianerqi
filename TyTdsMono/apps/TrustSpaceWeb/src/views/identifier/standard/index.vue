<!--
  标题：         index.vue
  功能：         规范制定 标识对象类型编码规范静态列表
  说明：         标识对象类型编码规范静态列表；查询区使用 PageQueryForm
  当前版本：     1.1
  创建信息：     Created by 姚磊 on 2026-07-08
  修改记录：
  修改人：        姚磊
    - 2026-07-08：静态页面完成 模拟接口查询效果（现有要求）
  修改人：        郭旭东
    - 2026-09-17：查询区改用 PageQueryForm 公共组件
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="110px"
      input-background="#f7f8fa"
      reset-button-type="primary"
      actions-inline
      :reset-fields-on-reset="false"
      :enable-query-cache="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <div class="table-card">
      <el-table :data="tableList" class="standard-table" row-key="id">
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column prop="objectType" label="标识对象类型" min-width="180" show-overflow-tooltip />
        <el-table-column prop="totalLength" label="总长度（位）" min-width="140" />
        <el-table-column prop="codeStructure" label="编码结构" min-width="280" show-overflow-tooltip />
      </el-table>
    </div>
  </div>
</template>

<script lang="ts" setup name="IdentifierStandard">
import { ref, reactive } from 'vue';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

/** 规范列表行 */
interface TableRow {
  id: number;
  objectType: string;
  totalLength: number;
  codeStructure: string;
}

const tableData: TableRow[] = [
  { id: 1, objectType: '基础支撑平台', totalLength: 2, codeStructure: '纯2位码' },
  { id: 2, objectType: '数据交易平台', totalLength: 4, codeStructure: '平台码(2位)+顺序码(2位)' },
  { id: 3, objectType: '接入连接器', totalLength: 10, codeStructure: 'C+平台码(2位)+顺序码(7位)' },
  { id: 4, objectType: '数据产品', totalLength: 11, codeStructure: 'P+平台码(2位)+顺序码(8位)' },
  { id: 5, objectType: '数据资源', totalLength: 15, codeStructure: 'S+平台码(2位)+顺序码(12位)' }
];

const ALL_OBJECT_TYPE = 'all';

const objectTypeOptions = [
  { label: '全部', value: ALL_OBJECT_TYPE },
  ...tableData.map((item) => ({
    label: item.objectType,
    value: item.objectType
  }))
];

const queryParams = reactive({ objectType: ALL_OBJECT_TYPE });
const tableList = ref<TableRow[]>([...tableData]);

/** 查询字段配置 */
const queryFields: PageQueryFieldConfig[] = [
  {
    prop: 'objectType',
    label: '标识对象类型',
    type: 'select',
    placeholder: '请选择标识对象类型',
    clearable: false,
    options: objectTypeOptions
  }
];

/** 按对象类型过滤静态列表 */
const handleSearch = () => {
  tableList.value =
    queryParams.objectType === ALL_OBJECT_TYPE ? [...tableData] : tableData.filter((item) => item.objectType === queryParams.objectType);
};

/** 重置为全部并还原列表 */
const handleReset = () => {
  queryParams.objectType = ALL_OBJECT_TYPE;
  tableList.value = [...tableData];
};
</script>

<style lang="scss" scoped>
.table-card {
  border-radius: 4px;
  background-color: #fff;
  padding: 16px;
}
</style>
