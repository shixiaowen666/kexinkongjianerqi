<!--
  标题：      UserMaintain.vue
  功能：      [用户维护管理页面]
  说明：
  当前版本：   1.0
  开发信息：   Created by 白地海 2026-06-09
  修改记录：
  修改人：        白地海
    -
-->
<template>
  <div class="list-page">
    <!-- 查询条件卡片 -->
    <el-card class="query-card" shadow="never">
      <el-form :model="queryParams" class="query-form" label-width="140px">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="法人或其他组织名称">
              <el-input v-model="queryParams.organization" class="query-item-width" clearable placeholder="请输入法人或其他组织名称" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="审核状态">
              <el-select v-model="queryParams.status" class="query-item-width" clearable placeholder="请选择审核状态">
                <el-option v-for="item in statusOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="所属主体类型">
              <el-select v-model="queryParams.mainType" class="query-item-width" clearable placeholder="请选择所属主体类型">
                <el-option v-for="item in mainTypeOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20" class="second-row">
          <el-col :span="8">
            <el-form-item label="所属行业领域">
              <el-select v-model="queryParams.field" class="query-item-width" clearable placeholder="请选择所属行业领域">
                <el-option v-for="item in fieldOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="注册时间">
              <el-select v-model="queryParams.time" class="query-item-width" clearable placeholder="请选择注册时间">
                <el-option v-for="item in timeOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="4" :offset="3" class="page-actions-col page-actions-right">
            <el-form-item label-width="0" class="page-actions">
              <el-button type="primary" icon="Search" :loading="loading" @click="handleSearch">查询</el-button>
              <el-button type="primary" plain icon="Refresh" @click="handleReset">重置</el-button>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <!-- 表格列表卡片 -->
    <el-card class="table-card" shadow="never">
      <div class="table-header mb-2">
        <el-button>导出</el-button>
      </div>
      <el-table :data="tableList" class="order-table" row-key="id">
        <el-table-column type="index" label="序号" width="52" />
        <el-table-column prop="organization" label="法人或其他组织名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="identificationNum" label="证件号" min-width="150" show-overflow-tooltip />
        <el-table-column prop="time" label="注册时间" min-width="164" show-overflow-tooltip />
        <el-table-column prop="certificationType" label="认证类型" min-width="80" />
        <el-table-column prop="applicationType" label="申请类型" min-width="77" />
        <el-table-column prop="status" label="审核状态" min-width="89" />
        <el-table-column prop="mainType" label="所属主体类型" min-width="110" />
        <el-table-column prop="field" label="所属行业领域" min-width="110" />
        <el-table-column prop="tel" label="联系电话" width="145" />
        <el-table-column prop="email" label="电子邮箱" width="158" />
        <el-table-column label="操作" width="279" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link>详情</el-button>
            <el-button v-if="row.mainType === '企业'" type="primary" link>身份校验</el-button>
            <el-button v-if="row.status === '待审核' && row.mainType === '个人'" type="primary" link @click="approvalDialogRef?.open()">
              审批
            </el-button>
            <template v-if="(row.status === '审批通过' || row.status === '审批驳回') && row.mainType === '个人'">
              <el-button type="primary" link>撤销</el-button>
              <el-button type="primary" link>编辑</el-button>
              <el-button type="primary" link>重置密码</el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="changePage"
      />
    </el-card>

    <!-- 审批 -->
    <approval-dialog ref="approvalDialogRef" v-model="approvalVisible" @confirm="handleApprovalConfirm" @cancel="handleApprovalCancel" />
  </div>
</template>

<script lang="ts" setup name="UserMaintain">
import { ref, reactive, onUnmounted } from 'vue';
import ApprovalDialog from '@/components/ApprovalDialog/index.vue';
interface QueryParam {
  organization: string;
  status: string;
  mainType: string;
  field: string;
  time: string;
  pageNum: number;
  pageSize: number;
}

interface TableRow {
  id: number;
  organization: string;
  identificationNum: string;
  time: string;
  certificationType: string;
  applicationType: string;
  status: string;
  mainType: string;
  field: string;
  tel: number;
  email: string;
}
const statusOptions: string[] = ['正常', '待审核', '审核通过', '审核驳回'];
const mainTypeOptions: string[] = ['企业', '个人'];
const fieldOptions: string[] = ['金融', '医疗', '教育'];
const timeOptions: string[] = ['近7天', '近30天', '近90天', '近180天', '近180天'];

// 初始化查询参数
const initQuery = (): QueryParam => ({
  organization: '',
  status: '',
  mainType: '',
  field: '',
  time: '',
  pageNum: 1,
  pageSize: 10
});

const loading = ref<boolean>(false);
const total = ref<number>(0);
const queryParams = reactive<QueryParam>(initQuery());
const allData = ref<TableRow[]>([]);
// 列表数据
const tableList = ref<TableRow[]>([]);
const approvalVisible = ref(false);
const approvalDialogRef = ref<InstanceType<typeof ApprovalDialog>>();

// 模拟初始全量数据（仅本地测试，对接接口后可移除）
const initMockData = () => {
  allData.value = Array.from({ length: 20 }, (_, idx) => {
    const status = statusOptions[idx % statusOptions.length];
    const mainType = mainTypeOptions[idx % mainTypeOptions.length];
    const field = fieldOptions[idx % fieldOptions.length];
    return {
      id: idx + 1,
      organization: '张三',
      identificationNum: '143221********2332',
      time: '2025-12-11 00:49:20',
      certificationType: getRandomItem(['数商', '买家']),
      applicationType: getRandomItem(['更新', '注销']),
      status,
      mainType,
      field,
      tel: 17721133450,
      email: 'xxxx@qq.com'
    };
  });
};

const filterLocalData = () => {
  return allData.value.filter((item) => {
    let match = true;
    if (queryParams.organization && !item.organization.includes(queryParams.organization)) match = false;
    if (queryParams.status && !item.status.includes(queryParams.status)) match = false;
    if (queryParams.mainType && !item.mainType.includes(queryParams.mainType)) match = false;
    if (queryParams.field && item.field !== queryParams.field) match = false;
    if (queryParams.time && item.time !== queryParams.time) match = false;
    return match;
  });
};

// 加载列表数据（区分 本地模拟 / 真实接口）
const loadTableData = async () => {
  loading.value = true;
  try {
    const filterList = filterLocalData();
    total.value = filterList.length;
    const start = (queryParams.pageNum - 1) * queryParams.pageSize;
    const end = start + queryParams.pageSize;
    tableList.value = filterList.slice(start, end);
  } catch (err) {
    console.error('数据请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const getRandomItem = (arr: string[]) => {
  return arr[Math.floor(Math.random() * arr.length)];
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};
const changePage = () => {
  loadTableData();
};

// 页面初始化加载默认数据
initMockData();
loadTableData();

// 组件卸载 彻底清空 解决路由残留
onUnmounted(() => {
  allData.value = [];
  tableList.value = [];
  Object.assign(queryParams, initQuery());
});

const handleApprovalConfirm = (form: { result: string; opinion: string }) => {
  console.log('审批结果:', form.result); // agree / reject
  console.log('审批意见:', form.opinion);

  approvalVisible.value = false;
};

const handleApprovalCancel = () => {
  approvalVisible.value = false;
};
</script>

<style lang="scss" scoped>
/* 卡片基础样式 */
.query-card,
.table-card {
  border: 0;
  border-radius: 2px;
}

/* 表单样式穿透（完整还原旧版） */
.query-form {
  :deep(.el-form-item) {
    margin-bottom: 18px;
  }
  :deep(.el-form-item__label) {
    color: #1f2d3d;
    font-weight: 500;
    width: 140px;
  }
  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: 34px;
    border-radius: 2px;
    background: #f7f8fa;
    box-shadow: none;
  }
  :deep(.el-date-editor.query-date-picker) {
    width: 220px !important;
    --el-date-editor-width: 220px;
    --el-date-editor-daterange-width: 220px;
    --el-date-editor-datetimerange-width: 220px;
  }
}

.query-card {
  margin-bottom: 16px;
}

/* 输入/选择器统一宽度 */
.query-item-width {
  width: 220px !important;
}
</style>
