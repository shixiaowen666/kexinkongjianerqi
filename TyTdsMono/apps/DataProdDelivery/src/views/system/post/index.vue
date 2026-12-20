<!--
  标题：         index.vue
  功能：         岗位管理列表页
  说明：         左侧部门树 + 右侧岗位查询与分页列表
  当前版本：     1.2
  创建信息：     历史文件，创建信息不详
  修改记录：
  修改人：       沈鑫
    -  2026-11-09：分页器统一固定底部：根容器套用 fixed-pagination-page、表格卡片套用 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动；主列改为纵向 flex 承载分页固定
  修改人：        yaolei
    - 2026-12-17：仅保留查询，隐藏工具栏及行内写操作
    - 2026-12-17：查询区改用 PageQueryForm，列表改用 PageDataTable（对齐用户管理等系统页）
    - 2026-12-17：去掉表格上方 right-toolbar（显隐搜索、刷新图标）
-->
<template>
  <div class="post-page list-page user-list-page">
    <div class="list-page--split">
      <el-card class="user-dept-panel" shadow="never">
        <el-input v-model="deptName" placeholder="请输入部门名称" prefix-icon="Search" clearable />
        <el-tree
          ref="deptTreeRef"
          class="mt-2"
          node-key="id"
          :data="deptOptions"
          :props="{ label: 'label', children: 'children' } as any"
          :expand-on-click-node="false"
          :filter-node-method="filterNode"
          highlight-current
          default-expand-all
          @node-click="handleNodeClick"
        />
      </el-card>

      <div class="list-page__main">
        <PageQueryForm
          v-show="showSearch"
          :model="queryParams"
          :fields="queryFields"
          :loading="loading"
          label-width="100px"
          actions-inline
          reset-button-type="primary"
          input-background="#f7f8fa"
          :reset-fields-on-reset="false"
          @search="handleQuery"
          @reset="resetQuery"
        >
          <template #field-deptId>
            <el-tree-select
              v-model="queryParams.deptId"
              class="query-item-width"
              :data="deptOptions"
              :props="{ value: 'id', label: 'label', children: 'children' } as any"
              value-key="id"
              placeholder="请选择部门"
              check-strictly
              clearable
            />
          </template>
        </PageQueryForm>

        <PageDataTable
          :data="postList"
          :columns="tableColumns"
          :total="total"
          :loading="loading"
          row-key="postId"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          @pagination="getList"
          @selection-change="handleSelectionChange"
        >
          <!-- 2026-12-17：仅查询，表格上方不展示 right-toolbar（显隐搜索 / 刷新）及写操作按钮
          <template #toolbar>
            <el-row :gutter="10" class="mb8" style="width: 100%">
              <template v-if="false">
                <el-col :span="1.5">
                  <el-button v-hasPermi="['system:post:add']" type="primary" icon="Plus" @click="handleAdd">新增</el-button>
                </el-col>
                <el-col :span="1.5">
                  <el-button v-hasPermi="['system:post:edit']" type="primary" icon="Edit" :disabled="single" @click="handleUpdate()">编辑</el-button>
                </el-col>
                <el-col :span="1.5">
                  <el-button v-hasPermi="['system:post:export']" type="primary" icon="Download" @click="handleExport">导出</el-button>
                </el-col>
              </template>
              <right-toolbar v-model:show-search="showSearch" @query-table="getList"></right-toolbar>
            </el-row>
          </template>
          -->

          <template #status="{ row }">
            <span :class="['post-status', `post-status-${row.status === '0' ? 'normal' : 'disabled'}`]">
              <i class="status-dot"></i>
              {{ row.status === '0' ? '正常' : '停用' }}
            </span>
          </template>

          <template #createTime="{ row }">
            <span>{{ proxy.parseTime(row.createTime) || '无' }}</span>
          </template>

          <template v-if="false" #actions="{ row }">
            <el-button v-hasPermi="['system:post:edit']" link type="primary" @click="handleUpdate(row)">编辑</el-button>
          </template>
        </PageDataTable>

        <el-dialog v-model="dialog.visible" :title="dialog.title" width="500px" append-to-body>
          <el-form ref="postFormRef" :model="form" :rules="rules" label-width="80px">
            <el-form-item label="岗位名称" prop="postName">
              <el-input v-model="form.postName" placeholder="请输入岗位名称" />
            </el-form-item>
            <el-form-item label="部门" prop="deptId">
              <el-tree-select
                v-model="form.deptId"
                :data="deptOptions"
                :props="{ value: 'id', label: 'label', children: 'children' } as any"
                value-key="id"
                placeholder="请选择部门"
                check-strictly
              />
            </el-form-item>
            <el-form-item label="岗位编码" prop="postCode">
              <el-input v-model="form.postCode" placeholder="请输入编码名称" />
            </el-form-item>
            <el-form-item label="类别编码" prop="postCategory">
              <el-input v-model="form.postCategory" placeholder="请输入类别编码" />
            </el-form-item>
            <el-form-item label="岗位顺序" prop="postSort">
              <el-input-number v-model="form.postSort" controls-position="right" :min="0" />
            </el-form-item>
            <el-form-item label="岗位状态" prop="status">
              <el-radio-group v-model="form.status">
                <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="备注" prop="remark">
              <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" />
            </el-form-item>
          </el-form>
          <template #footer>
            <div class="dialog-footer">
              <el-button type="primary" plain @click="cancel">取消</el-button>
              <el-button type="primary" @click="submitForm">确定</el-button>
            </div>
          </template>
        </el-dialog>
      </div>
    </div>
  </div>
</template>

<script setup name="Post" lang="ts">
import { listPost, addPost, delPost, getPost, updatePost, deptTreeSelect } from '@/api/system/post';
import { PostForm, PostQuery, PostVO } from '@/api/system/post/types';
import { DeptTreeVO, DeptVO } from '@/api/system/post/types';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { PageQueryForm } from '@trustspace/components';
import { type PageQueryFieldConfig } from '@trustspace/components';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_normal_disable } = toRefs<any>(proxy?.useDict('sys_normal_disable'));

const postList = ref<PostVO[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<number | string>>([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);
const deptName = ref('');
const deptOptions = ref<DeptTreeVO[]>([]);
const deptTreeRef = ref<ElTreeInstance>();
const postFormRef = ref<ElFormInstance>();

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'postCode', label: '岗位编码', type: 'input', placeholder: '请输入岗位编码' },
  { prop: 'postCategory', label: '类别编码', type: 'input', placeholder: '请输入类别编码' },
  { prop: 'postName', label: '岗位名称', type: 'input', placeholder: '请输入岗位名称' },
  { prop: 'deptId', label: '部门', slot: 'field-deptId' },
  { prop: 'status', label: '状态', type: 'select', placeholder: '岗位状态', options: sys_normal_disable.value, clearable: true }
]);

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

const initFormData: PostForm = {
  postId: undefined,
  deptId: undefined,
  postCode: '',
  postName: '',
  postCategory: '',
  postSort: 0,
  status: '0',
  remark: ''
};

const data = reactive<PageData<PostForm, PostQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    deptId: undefined,
    belongDeptId: undefined,
    postCode: '',
    postName: '',
    postCategory: '',
    status: ''
  },
  rules: {
    postName: [{ required: true, message: '岗位名称不能为空', trigger: 'blur' }],
    postCode: [{ required: true, message: '岗位编码不能为空', trigger: 'blur' }],
    deptId: [{ required: true, message: '部门不能为空', trigger: 'blur' }],
    postSort: [{ required: true, message: '岗位顺序不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<PostForm, PostQuery>>(data);

/** 单元格空值占位：无值时统一显示「无」 */
const emptyPlaceholder = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

const tableColumns = computed<PageTableColumn[]>(() => [
  { prop: 'postCode', label: '岗位编码', minWidth: 120, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'postCategory', label: '类别编码', minWidth: 120, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'postName', label: '岗位名称', minWidth: 120, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'deptName', label: '部门', minWidth: 120, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'postSort', label: '排序', width: 80, align: 'left', formatter: emptyPlaceholder },
  { prop: 'status', label: '状态', width: 100, align: 'left', slot: 'status' },
  { prop: 'createTime', label: '创建时间', width: 180, align: 'left', slot: 'createTime' }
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

/** 查询部门下拉树结构 */
const getTreeSelect = async () => {
  const res = await deptTreeSelect();
  deptOptions.value = res.data;
};

/** 节点单击事件 */
const handleNodeClick = (data: DeptVO) => {
  queryParams.value.belongDeptId = data.id;
  queryParams.value.deptId = undefined;
  handleQuery();
};

/** 查询岗位列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await listPost(queryParams.value);
    postList.value = res.rows;
    total.value = res.total;
  } finally {
    loading.value = false;
  }
};

/** 取消按钮 */
const cancel = () => {
  reset();
  dialog.visible = false;
};

/** 表单重置 */
const reset = () => {
  form.value = { ...initFormData };
  postFormRef.value?.resetFields();
};

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  if (queryParams.value.deptId) {
    queryParams.value.belongDeptId = undefined;
  }
  getList();
};

/** 重置按钮操作 */
const resetQuery = () => {
  queryParams.value.postCode = '';
  queryParams.value.postCategory = '';
  queryParams.value.postName = '';
  queryParams.value.status = '';
  queryParams.value.pageNum = 1;
  queryParams.value.deptId = undefined;
  deptTreeRef.value?.setCurrentKey(undefined);
  /** 清空左边部门树选中值 */
  queryParams.value.belongDeptId = undefined;
  handleQuery();
};

/** 多选框选中数据 */
const handleSelectionChange = (selection: PostVO[]) => {
  ids.value = selection.map((item) => item.postId);
  single.value = selection.length != 1;
  multiple.value = !selection.length;
};

/** 新增按钮操作 */
const handleAdd = () => {
  reset();
  dialog.visible = true;
  dialog.title = '添加岗位';
};

/** 修改按钮操作 */
const handleUpdate = async (row?: PostVO) => {
  reset();
  const postId = row?.postId || ids.value[0];
  const res = await getPost(postId);
  Object.assign(form.value, res.data);
  dialog.visible = true;
  dialog.title = '修改岗位';
};

/** 提交按钮 */
const submitForm = () => {
  postFormRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      form.value.postId ? await updatePost(form.value) : await addPost(form.value);
      proxy?.$modal.msgSuccess('操作成功');
      dialog.visible = false;
      await getList();
    }
  });
};

/** 删除按钮操作 */
const handleDelete = async (row?: PostVO) => {
  const postIds = row?.postId || ids.value;
  await proxy?.$modal.confirm('是否确认删除岗位编号为"' + postIds + '"的数据项？');
  await delPost(postIds);
  await getList();
  proxy?.$modal.msgSuccess('删除成功');
};

/** 导出按钮操作 */
const handleExport = () => {
  proxy?.download(
    'system/post/export',
    {
      ...queryParams.value
    },
    `post_${new Date().getTime()}.xlsx`
  );
};

onMounted(() => {
  getTreeSelect(); // 初始化部门数据
  getList();
});
</script>
<style scoped lang="scss">
.user-list-page {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 16px;
  overflow: hidden;
}

.list-page--split {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: row;
  gap: 16px;
  overflow: hidden;
}

.list-page__main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

:deep(.page-data-table) {
  flex: 1;
  min-height: 0;
}

.post-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  line-height: 1;

  .status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }
}

.post-status-normal {
  color: #177fff;

  .status-dot {
    background: #177fff;
  }
}

.post-status-disabled {
  color: #cc0e0e;

  .status-dot {
    background: #cc0e0e;
  }
}
</style>