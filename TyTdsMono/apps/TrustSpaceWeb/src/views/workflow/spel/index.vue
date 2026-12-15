<!--
  标题：         index.vue
  功能：         流程 SPEL 表达式定义列表页（查询、新增、修改、删除）
  说明：         页面采用 list-page + table-card 布局，表格区内滚动，分页固定在页面底部；
                 工具栏位于卡片内部，表格使用 flex 伸缩而非固定 calc 高度
  当前版本：     1.3
  创建人：       yaolei
  创建信息：     Created on 2026-10-27
  修改记录：
  修改人：       沈鑫
    -  2026-11-09：根容器改为 list-page、卡片补充 table-card 类，分页固定在底部不再随表格高度移动
    -  2026-11-17：弹窗 footer 按钮取消在前、确定在后，去除文字中间空格
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
-->
<template>
  <div class="list-page workflow-page spel-page">
    <transition>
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
      />
    </transition>

    <!-- table-card：卡片占满剩余高度，表格区内滚、分页固定在底部 -->
    <el-card class="table-card" shadow="never">
      <div class="table-btn">
        <el-button class="workflow-toolbar-btn" type="primary" icon="Plus" @click="handleAdd" v-hasPermi="['workflow:spel:add']">新增</el-button>
        <el-button
          class="workflow-toolbar-btn"
          type="primary"
          icon="Edit"
          :disabled="single"
          @click="handleUpdate()"
          v-hasPermi="['workflow:spel:edit']"
          >修改</el-button
        >
        <el-button
          class="workflow-toolbar-btn"
          type="primary"
          icon="Delete"
          :disabled="multiple"
          @click="handleDelete()"
          v-hasPermi="['workflow:spel:remove']"
          >删除</el-button
        >
      </div>

      <el-table v-loading="loading" border :data="spelList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="left" />
        <el-table-column label="序号" type="index" width="60" align="left">
          <template #default="scope">
            <span>{{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column :show-overflow-tooltip="true" label="组件名称" align="left">
          <template #default="scope">
            {{ scope.row.componentName || '-' }}
          </template>
        </el-table-column>
        <el-table-column :show-overflow-tooltip="true" label="方法名称" align="left">
          <template #default="scope">
            {{ scope.row.methodName || '-' }}
          </template>
        </el-table-column>
        <el-table-column :show-overflow-tooltip="true" label="参数名称" align="left">
          <template #default="scope">
            {{ scope.row.methodParams || '-' }}
          </template>
        </el-table-column>
        <el-table-column :show-overflow-tooltip="true" label="SPEL表达式" align="left" prop="viewSpel" />
        <el-table-column label="状态" align="left" prop="status">
          <template #default="scope">
            <el-tag v-if="scope.row.status === '0'">正常</el-tag>
            <el-tag v-else>停用</el-tag>
          </template>
        </el-table-column>
        <el-table-column :show-overflow-tooltip="true" label="备注" align="left">
          <template #default="scope">
            {{ scope.row.remark || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" align="left" class-name="small-padding fixed-width table-ops-cell">
          <template #default="scope">
            <el-button link type="primary" @click="handleUpdate(scope.row)" v-hasPermi="['workflow:spel:edit']">编辑</el-button>
            <el-button link type="primary" @click="handleDelete(scope.row)" v-hasPermi="['workflow:spel:remove']">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
    </el-card>
    <!-- 添加或修改流程spel表达式定义对话框 -->
    <el-dialog :title="dialog.title" v-model="dialog.visible" width="550px" append-to-body>
      <el-form ref="spelFormRef" :model="form" :rules="rules" label-width="100px">
        <!-- 组件名称 -->
        <el-form-item label="组件名称" prop="componentName">
          <el-input v-model="form.componentName" placeholder="请输入组件名称" @input="updateViewSpel" />
          <template #label>
            <span>
              <el-tooltip content="注册到Spring容器中的组件名，如：spelRuleComponent" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              组件名称
            </span>
          </template>
        </el-form-item>
        <el-form-item label="方法名称" prop="methodName">
          <el-input v-model="form.methodName" placeholder="请输入方法名称" @input="updateViewSpel" />
          <template #label>
            <span>
              <el-tooltip content="组件中的方法名称，如：selectDeptLeaderById" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              方法名称
            </span>
          </template>
        </el-form-item>
        <el-form-item label="方法参数" prop="methodParams">
          <el-input v-model="form.methodParams" placeholder="请输入方法参数" @input="updateViewSpel" />
          <template #label>
            <span>
              <el-tooltip content="方法参数，如：deptId, 多个使用 ',' 分隔，单参数变量仅支持单个方法参数" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              方法参数
            </span>
          </template>
        </el-form-item>

        <!-- 改为只读文本展示 -->
        <el-form-item label="SPEL表达式">
          <span class="preview-box">
            {{ form.viewSpel || '例如：#{@组件名.方法名(#方法参数)} 或 ${方法参数}' }}
          </span>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.value">
              {{ dict.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <!-- 取消在左、确定在右；按钮 76*36 尺寸由全局样式 element-ui.scss 统一控制 -->
          <el-button type="primary" plain @click="cancel">取消</el-button>
          <el-button :loading="buttonLoading" type="primary" @click="submitForm">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="Spel" lang="ts">
import { listSpel, getSpel, delSpel, addSpel, updateSpel } from '@/api/workflow/spel';
import { SpelVO, SpelQuery, SpelForm } from '@/api/workflow/spel/types';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_show_hide, sys_normal_disable } = toRefs<any>(proxy?.useDict('sys_show_hide', 'sys_normal_disable'));

const spelList = ref<SpelVO[]>([]);
const buttonLoading = ref(false);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);

const spelFormRef = ref<ElFormInstance>();

/** 查询表单字段配置 */
const queryFields: PageQueryFieldConfig[] = [
  { prop: 'componentName', label: '组件名称', type: 'input', placeholder: '请输入组件名称' },
  { prop: 'methodName', label: '方法名', type: 'input', placeholder: '请输入方法名' }
];

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

const initFormData: SpelForm = {
  id: undefined,
  componentName: undefined,
  methodName: undefined,
  methodParams: undefined,
  viewSpel: undefined,
  status: '0',
  remark: undefined
};
const data = reactive<PageData<SpelForm, SpelQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    componentName: undefined,
    methodName: undefined,
    methodParams: undefined,
    viewSpel: undefined,
    status: '0',
    params: {}
  },
  rules: {
    status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
  }
});

const { queryParams, form, rules } = toRefs(data);

/** 查询流程spel表达式定义列表 */
const getList = async () => {
  loading.value = true;
  const res = await listSpel(queryParams.value);
  spelList.value = res.rows;
  total.value = res.total;
  loading.value = false;
};

/** 取消按钮 */
const cancel = () => {
  reset();
  dialog.visible = false;
};

/** 表单重置 */
const reset = () => {
  form.value = { ...initFormData };
  spelFormRef.value?.resetFields();
};

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

/** 重置按钮操作 */
const resetQuery = () => {
  queryParams.value.componentName = undefined;
  queryParams.value.methodName = undefined;
  handleQuery();
};

/** 多选框选中数据 */
const handleSelectionChange = (selection: SpelVO[]) => {
  ids.value = selection.map((item) => item.id);
  single.value = selection.length != 1;
  multiple.value = !selection.length;
};

/** 新增按钮操作 */
const handleAdd = () => {
  reset();
  dialog.visible = true;
  dialog.title = '添加流程spel表达式定义';
};

/** 修改按钮操作 */
const handleUpdate = async (row?: SpelVO) => {
  reset();
  const _id = row?.id || ids.value[0];
  const res = await getSpel(_id);
  Object.assign(form.value, res.data);
  dialog.visible = true;
  dialog.title = '修改流程spel表达式定义';
};

/** 提交按钮 */
const submitForm = () => {
  spelFormRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      buttonLoading.value = true;
      if (form.value.id) {
        await updateSpel(form.value).finally(() => (buttonLoading.value = false));
      } else {
        await addSpel(form.value).finally(() => (buttonLoading.value = false));
      }
      proxy?.$modal.msgSuccess('操作成功');
      dialog.visible = false;
      await getList();
    }
  });
};

/** 删除按钮操作 */
const handleDelete = async (row?: SpelVO) => {
  const _ids = row?.id || ids.value;
  await proxy?.$modal.confirm('是否确认删除流程spel表达式定义编号为"' + _ids + '"的数据项？').finally(() => (loading.value = false));
  await delSpel(_ids);
  proxy?.$modal.msgSuccess('删除成功');
  await getList();
};

/** 控制是否显示 viewSpel 输入框 */
const showViewSpelInput = ref(false);

/** 更新 spel 预览值并决定是否显示输入框 */
const updateViewSpel = () => {
  const comp = (form.value.componentName || '').trim();
  const method = (form.value.methodName || '').trim();
  const paramStr = (form.value.methodParams || '').trim();

  if (!comp && !method && !paramStr) {
    form.value.viewSpel = '';
    return;
  }

  // 替换变量值：只有参数存在，组件和方法都不存在
  if (!comp && !method && paramStr) {
    const paramList = paramStr
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    if (paramList.length === 1) {
      form.value.viewSpel = `\${${paramList[0]}}`;
      return;
    }
  }

  // 如果缺少组件或方法，提示填写
  if (!comp || !method) {
    form.value.viewSpel = '请填写组件名称和方法名';
    return;
  }

  let paramList = [];

  if (paramStr) {
    // 分割并过滤掉空参数
    paramList = paramStr
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
  }

  const paramPart = paramList.length > 0 ? '(' + paramList.map((p) => `#${p}`).join(',') + ')' : '()';

  form.value.viewSpel = `#{@${comp}.${method}${paramPart}}`;
};

/** 监听所有字段变化 */
watch(() => [form.value.componentName, form.value.methodName, form.value.methodParams], updateViewSpel);

onMounted(() => {
  getList();
});
</script>
<style lang="scss">
.preview-box {
  width: 100%;
  padding: 10px 12px;
  background-color: #f5f7fa;
  border-radius: 4px;
  color: #333;
  font-family: monospace; /* 等宽字体更清晰 */
  white-space: nowrap; /* 禁止换行 */
  overflow-x: auto; /* 超出宽度时显示水平滚动条 */
  min-height: 36px; /* 与 el-input 高度对齐 */
  line-height: 1.5;
}
</style>

<style lang="scss" scoped>
/* 列表页容器：铺满可视高度，保证卡片内表格区可伸缩、分页常驻底部 */
.spel-page {
  padding: 16px;

  /* 工具栏在卡片内部占据高度，表格改 flex 伸缩；覆盖全局 calc(100% - 56px)，避免分页被挤出可视区 */
  .table-card {
    :deep(.el-table) {
      flex: 1;
      min-height: 0;
      height: auto !important;
    }
  }
}

.table-btn {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  margin-bottom: 16px;

  /* 覆盖全局操作按钮 36px，仅表格上方操作按钮 */
  :deep(.workflow-toolbar-btn.el-button) {
    --el-button-size: 32px !important;
    height: 32px !important;
    min-height: 32px !important;
    padding: 0 16px !important;
    line-height: 1 !important;
  }
}

/* 文本列单行省略，超出走 tooltip，避免备注等换行撑高 */
:deep(.el-table tbody td.el-table__cell:not(.table-ops-cell) > .cell) {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 58px;
}
</style>
