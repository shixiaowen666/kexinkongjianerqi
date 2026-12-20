<!--
  标题：         用户管理
  功能：         查询并展示用户列表
  说明：         包含多条件筛选、列表分页、新增、详情
  当前版本：     1.4
  创建信息：     Created by 李刘超 on 2026-08-20
  修改记录：
  修改人：        李刘超
    - 2026-08-21：优化页面显示样式
  修改人：        郭旭东
    - 2026-09-14：PageDataTable 补充 row-key=userId，修复勾选一行变全选
  修改人：        曹奇虎
    - 2026-09-15：列表单元格无值时统一显示「无」
    - 2026-09-15：重置时清空用户昵称等查询区字段（此前 resetQuery 未置空 nickName）
  修改人：        姚磊
    - 2026-09-22：去掉新增、修改、删除等操作及其方法，仅保留查询重置和更多
    - 2026-10-16：去掉「更多」下拉，下载模板、导入数据、导出数据改为平铺按钮
    - 2026-10-16：部门侧栏行高、字号、卡片样式对齐行业分类侧栏
    - 2026-10-22：用户名称后新增角色列
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      状态列改用字典渲染（dict-tag），移除本地状态圆点与色阶样式
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      移除 getList 中 status 码值转中文的映射（正常/禁用），恢复原始码值供字典匹配
  修改人：        yaolei
    - 2026-12-14：隐藏下载模板、导入数据、导出数据等操作按钮
-->
<template>
  <div class="list-page user-list-page">
    <div class="list-page--split">
      <!-- 部门树 -->
      <el-card class="user-dept-panel" shadow="never">
        <el-input v-model="deptName" placeholder="请输入部门名称" prefix-icon="Search" clearable />
        <el-tree
          ref="deptTreeRef"
          class="mt-2"
          node-key="id"
          :data="deptOptions"
          :props="{ label: 'label', children: 'children' }"
          :expand-on-click-node="false"
          :filter-node-method="filterNode"
          highlight-current
          default-expand-all
          @node-click="handleNodeClick"
        />
      </el-card>

      <!-- 主区 -->
      <div class="list-page__main">
        <PageQueryForm
          v-show="showSearch"
          :model="queryParams"
          :fields="queryFields"
          label-width="70px"
          actions-inline
          reset-button-type="primary"
          input-background="#f7f8fa"
          :reset-fields-on-reset="false"
          @search="handleQuery"
          @reset="resetQuery"
        />

        <PageDataTable
          :data="userList"
          :columns="tableColumns"
          :total="total"
          :loading="loading"
          row-key="userId"
          toolbar-inside
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          @pagination="getList"
        >
          <!-- 2026-12-14 暂隐藏操作按钮：下载模板 / 导入数据 / 导出数据
          <template #toolbar>
            <el-row :gutter="10">
              <el-col :span="1.5">
                <el-button type="primary" icon="Download" @click="importTemplate">下载模板</el-button>
              </el-col>
              <el-col :span="1.5">
                <el-button v-has-permi="['system:user:import']" type="primary" icon="Top" @click="handleImport">导入数据</el-button>
              </el-col>
              <el-col :span="1.5">
                <el-button v-has-permi="['system:user:export']" type="primary" icon="Download" @click="handleExport">导出数据</el-button>
              </el-col>
            </el-row>
          </template>
          -->

          <template #createTime="{ row }">
            <span>{{ row.createTime || '无' }}</span>
          </template>
          <template #status="{ row }">
            <dict-tag :options="sys_normal_disable" :value="row.status" />
          </template>
        </PageDataTable>
      </div>
    </div>

    <!-- 用户导入对话框 -->
    <el-dialog v-model="upload.open" :title="upload.title" width="400px" append-to-body>
      <el-upload
        ref="uploadRef"
        :limit="1"
        accept=".xlsx, .xls"
        :headers="upload.headers"
        :action="upload.url + '?updateSupport=' + upload.updateSupport"
        :disabled="upload.isUploading"
        :on-progress="handleFileUploadProgress"
        :on-success="handleFileSuccess"
        :auto-upload="false"
        drag
      >
        <el-icon class="el-icon--upload">
          <i-ep-upload-filled />
        </el-icon>
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        <template #tip>
          <div class="text-center el-upload__tip">
            <div class="el-upload__tip"><el-checkbox v-model="upload.updateSupport" />是否更新已经存在的用户数据</div>
            <span>仅允许导入xls、xlsx格式文件。</span>
            <el-link type="primary" :underline="false" style="font-size: 12px; vertical-align: baseline" @click="importTemplate">下载模板</el-link>
          </div>
        </template>
      </el-upload>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="upload.open = false">取消</el-button>
          <el-button type="primary" @click="submitFileForm">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="User" lang="ts">
import api from '@/api/system/user';
import { UserQuery } from '@/api/system/user/types';
import { DeptTreeVO, DeptVO } from '@/api/system/dept/types';
import { globalHeaders } from '@/utils/request';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { PageQueryForm } from '@trustspace/components';
import { type PageQueryFieldConfig } from '@trustspace/components';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_normal_disable } = toRefs<any>(proxy?.useDict('sys_normal_disable'));
const userList = ref<Record<string, unknown>[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const total = ref(0);
const deptName = ref('');
const deptOptions = ref<DeptTreeVO[]>([]);
/*** 用户导入参数 */
const upload = reactive<ImportOption>({
  // 是否显示弹出层（用户导入）
  open: false,
  // 弹出层标题（用户导入）
  title: '',
  // 是否禁用上传
  isUploading: false,
  // 是否更新已经存在的用户数据
  updateSupport: 0,
  // 设置上传的请求头部
  headers: globalHeaders(),
  // 上传的地址
  url: import.meta.env.VITE_APP_BASE_API + '/system/user/importData'
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'userName', label: '用户名称', type: 'input', placeholder: '请输入用户名称' },
  { prop: 'nickName', label: '用户昵称', type: 'input', placeholder: '请输入用户昵称' },
  { prop: 'phonenumber', label: '手机号码', type: 'input', placeholder: '请输入手机号码' },
  { prop: 'status', label: '状态', type: 'select', placeholder: '请选择用户状态', options: sys_normal_disable.value },
  {
    prop: 'dateRange',
    label: '创建时间',
    type: 'daterange',
    dateType: 'daterange',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    format: 'YYYY-MM-DD HH:mm:ss'
  }
]);

const deptTreeRef = ref<ElTreeInstance>();
const uploadRef = ref<ElUploadInstance>();

const queryParams = ref<UserQuery>({
  pageNum: 1,
  pageSize: 10,
  userName: '',
  nickName: '',
  phonenumber: '',
  status: '',
  deptId: '',
  roleId: '',
  dateRange: undefined
});

/** 单元格空值占位：无值时统一显示「无」 */
const emptyPlaceholder = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** 角色列：roles[].roleName 逗号拼接 */
const formatRoleNames = (value: unknown) => {
  if (!Array.isArray(value) || value.length === 0) return '无';
  const names = value.map((item) => (item as { roleName?: string })?.roleName).filter((name): name is string => !!name);
  return names.length ? names.join(',') : '无';
};

/** 表格列配置 */
const tableColumns = computed<PageTableColumn[]>(() => [
  { prop: 'userName', label: '账号', minWidth: 100, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'nickName', label: '用户名称', minWidth: 100, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'roles', label: '角色', minWidth: 160, align: 'left', showOverflowTooltip: true, formatter: formatRoleNames },
  { prop: 'deptName', label: '部门', minWidth: 100, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'phonenumber', label: '手机号码', minWidth: 120, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'status', label: '状态', minWidth: 90, align: 'left', slot: 'status' },
  { prop: 'createTime', label: '创建时间', minWidth: 180, align: 'left', slot: 'createTime' }
]);

/** 通过条件过滤节点  */
const filterNode = (value: string, data: any) => {
  if (!value) return true;
  return data.label.indexOf(value) !== -1;
};
/** 根据名称筛选部门树 */
watchEffect(
  () => {
    deptTreeRef.value?.filter(deptName.value);
  },
  {
    flush: 'post' // watchEffect会在DOM挂载或者更新之前就会触发，此属性控制在DOM元素更新后运行
  }
);

/** 查询用户列表 */
const getList = async () => {
  loading.value = true;
  try {
    const { dateRange, ...temp } = queryParams.value;
    const res = await api.listUser(proxy?.addDateRange(temp, dateRange));
    userList.value = (res.rows || []) as unknown as Record<string, unknown>[];
    total.value = res.total;
  } finally {
    loading.value = false;
  }
};

/** 查询部门下拉树结构 */
const getDeptTree = async () => {
  const res = await api.deptTreeSelect();
  deptOptions.value = res.data;
};

/** 节点单击事件 */
const handleNodeClick = (data: DeptVO) => {
  queryParams.value.deptId = data.id;
  handleQuery();
};

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
/** 重置按钮操作 */
const resetQuery = () => {
  Object.assign(queryParams.value, {
    pageNum: 1,
    pageSize: 10,
    userName: '',
    nickName: '',
    phonenumber: '',
    status: '',
    deptId: '',
    roleId: '',
    dateRange: undefined
  });
  deptTreeRef.value?.setCurrentKey(undefined);
  handleQuery();
};

/** 导入按钮操作 */
const handleImport = () => {
  upload.title = '用户导入';
  upload.open = true;
};
/** 导出按钮操作 */
const handleExport = () => {
  proxy?.download(
    'system/user/export',
    {
      ...queryParams.value
    },
    `user_${new Date().getTime()}.xlsx`
  );
};
/** 下载模板操作 */
const importTemplate = () => {
  proxy?.download('system/user/importTemplate', {}, `user_template_${new Date().getTime()}.xlsx`);
};

/**文件上传中处理 */
const handleFileUploadProgress = () => {
  upload.isUploading = true;
};
/** 文件上传成功处理 */
const handleFileSuccess = (response: any, file: UploadFile) => {
  upload.open = false;
  upload.isUploading = false;
  uploadRef.value?.handleRemove(file);
  ElMessageBox.alert("<div style='overflow: auto;overflow-x: hidden;max-height: 70vh;padding: 10px 20px 0;'>" + response.msg + '</div>', '导入结果', {
    dangerouslyUseHTMLString: true
  });
  getList();
};

/** 提交上传文件 */
function submitFileForm() {
  uploadRef.value?.submit();
}

onMounted(() => {
  getDeptTree();
  getList();
});
</script>

<style lang="scss" scoped>
.user-list-page {
  padding: 16px;
}

.user-dept-panel {
  width: 240px;
  height: 100%;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border: 0;
  border-radius: 2px;
  box-shadow: 0 8px 22px rgba(20, 46, 92, 0.04);

  :deep(.el-card__body) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding: 16px;

    .el-input {
      flex-shrink: 0;
      width: auto;
    }

    .el-tree {
      flex: 1;
      min-height: 0;
      overflow: auto;
      margin-top: 10px;
      padding: 4px 0 8px;
      background: transparent;
      color: #4b5563;
      font-size: 14px;
      --el-tree-node-content-height: 40px;
    }

    .el-tree-node__content {
      height: 40px;
    }

    .el-tree-node__label {
      font-size: 14px;
      line-height: 24px;
      color: #4b5563;
    }

    .el-tree-node__expand-icon {
      color: #a0a0a0;
      font-size: 12px;
    }

    .el-tree--highlight-current .el-tree-node.is-current > .el-tree-node__content {
      background: #f5f7fa;
    }
  }
}

:deep(.table-top-bar--inside) {
  margin: 0 0 16px 0px;
}
</style>
