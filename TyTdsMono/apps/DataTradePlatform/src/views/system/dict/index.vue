<!--
  标题：         字典管理
  功能：         查询并展示字典类型和字典数据
  说明：         包含多条件筛选、列表分页、新增、详情、修改、删除、导出、刷新缓存等功能
  当前版本：     1.8
  创建信息：     Created by 李刘超 on 2026-08-20
  修改记录：
  修改人：        李刘超、曹奇虎
    - 2026-08-21：优化页面显示样式
    - 2026-08-21：字典管理与字典数据改为单视图切换，默认仅展示字典管理，点击行进入字典数据，数据区右侧提供返回按钮；整体样式对齐业务节点信息页面

    - 2026-08-21：字典管理-字典数据分开展示
  - 2026-08-31：样式对齐基础支撑平台系统管理（list-page + PageQueryForm）
    - 2026-09-15：列表单元格无值时统一显示「无」
  - 2026-10-23：隐藏删除按钮
  修改人：        沈鑫
    - 2026-11-09：分页器统一固定底部：字典类型/字典数据两个视图的表格卡片套用 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动，移除页内重复的卡片 flex 样式
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
  -  2026-11-21：弹窗按钮顺序调整为取消在前、确定在后，去除按钮文字中间空格
  -  2026-11-26：「样式属性」下拉抽离为公共组件 StatusPillSelect（@trustspace/components），status-pill 样式抽离至 @trustspace/styles 统一引用
  修改人：        yaolei
    - 2026-12-17：写操作仅 superadmin 可见，其余角色仅查询
-->
<template>
  <div class="list-page">
    <!-- 字典管理视图 -->
    <template v-if="viewMode === 'type'">
      <!-- 查询条件区域 -->
      <PageQueryForm
        :model="typeQueryParams"
        :fields="typeQueryFields"
        :loading="typeLoading"
        label-width="100px"
        actions-inline
        :actions-col-span="12"
        reset-button-type="primary"
        input-background="#f7f8fa"
        :reset-fields-on-reset="false"
        @search="handleTypeQuery"
        @reset="handleTypeResetQuery"
      />

      <!-- 字典类型表格 -->
      <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
      <el-card class="table-card fixed-pagination-card" shadow="never">
        <div v-if="isSuperAdmin" class="table-toolbar">
          <el-button type="primary" icon="Plus" v-hasPermi="['system:dict:add']" @click="handleTypeAdd">新增</el-button>
          <el-button type="primary" v-hasPermi="['system:dict:export']" class="export-btn" @click="handleTypeExport">
            <svg class="svg-icon" aria-hidden="true">
              <use xlink:href="#icon-downloadBtn"></use>
            </svg>
            导出
          </el-button>
          <el-button v-hasPermi="['system:dict:remove']" type="primary" icon="Refresh" @click="handleRefreshCache">刷新缓存</el-button>
        </div>
        <!-- height=100%：启用表格内部滚动，配合 flex:1 占满卡片剩余空间 -->
        <el-table
          ref="typeTableRef"
          v-loading="typeLoading"
          border
          height="100%"
          :data="typeList"
          class="dict-table"
          highlight-current-row
          @row-click="handleTypeRowClick"
          @selection-change="handleTypeSelectionChange"
        >
          <el-table-column v-if="isSuperAdmin" type="selection" width="55" align="left" fixed="left" />
          <el-table-column label="字典编号" align="left" prop="dictId" fixed="left" :formatter="emptyCellFormatter" />
          <el-table-column label="字典名称" align="left" prop="dictName" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column label="字典类型" align="left" prop="dictType" show-overflow-tooltip>
            <template #default="scope">
              <span class="link-type" @click.stop="handleTypeRowClick(scope.row)">{{ scope.row.dictType || '无' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="备注" align="left" prop="remark" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column label="创建时间" align="left" prop="createTime" width="180">
            <template #default="scope">
              <span>{{ proxy.parseTime(scope.row.createTime) || '无' }}</span>
            </template>
          </el-table-column>
          <el-table-column v-if="isSuperAdmin" label="操作" fixed="right" align="left" width="150" class-name="small-padding fixed-width">
            <template #default="scope">
              <el-button v-hasPermi="['system:dict:edit']" link type="primary" @click.stop="handleTypeUpdate(scope.row)">修改</el-button>
            </template>
          </el-table-column>
        </el-table>

        <pagination
          v-show="typeTotal > 0"
          v-model:page="typeQueryParams.pageNum"
          v-model:limit="typeQueryParams.pageSize"
          :total="typeTotal"
          @pagination="getTypeList"
        />
      </el-card>
    </template>

    <!-- 字典数据视图：点击字典类型行后展示 -->
    <template v-else>
      <!-- 数据视图头部栏：返回按钮 + 当前字典信息，风格对齐业务节点详情页 -->
      <div class="dict-data-header" @click="handleBackToType">
        <img src="@/assets/images/back.png" alt="" />
        <span class="dict-data-header__back">返回字典管理</span>
        <el-divider direction="vertical" class="dict-data-header__divider" />
        <span class="dict-data-header__label">当前字典</span>
        <span class="dict-data-header__value">{{ currentDictLabel }}</span>
      </div>
      <!-- 查询条件区域 -->
      <PageQueryForm
        :model="dataQueryParams"
        :fields="dataQueryFields"
        :loading="dataLoading"
        label-width="100px"
        actions-inline
        :actions-col-span="12"
        reset-button-type="primary"
        input-background="#f7f8fa"
        :reset-fields-on-reset="false"
        @search="handleDataQuery"
        @reset="handleDataResetQuery"
      />

      <!-- 字典数据表格 -->
      <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
      <el-card class="table-card fixed-pagination-card" shadow="never">
        <div v-if="isSuperAdmin" class="table-toolbar">
          <el-button v-hasPermi="['system:dict:add']" type="primary" icon="Plus" @click="handleDataAdd">新增</el-button>
          <el-button type="primary" v-hasPermi="['system:dict:export']" class="export-btn" @click="handleDataExport">
            <svg class="svg-icon" aria-hidden="true">
              <use xlink:href="#icon-downloadBtn"></use>
            </svg>
            导出
          </el-button>
        </div>
        <!-- height=100%：启用表格内部滚动，配合 flex:1 占满卡片剩余空间 -->
        <el-table
          ref="dataTableRef"
          v-loading="dataLoading"
          border
          height="100%"
          :data="dataList"
          class="dict-table"
          @selection-change="handleDataSelectionChange"
        >
          <el-table-column v-if="isSuperAdmin" type="selection" width="55" align="left" fixed="left" />
          <el-table-column label="字典编码" align="left" prop="dictCode" fixed="left" :formatter="emptyCellFormatter" />
          <el-table-column label="字典标签" align="left" prop="dictLabel" min-width="120" show-overflow-tooltip>
            <template #default="scope">
              <span :class="['dict-label', `dict-label-${getDictLabelType(scope.row.listClass)}`, scope.row.cssClass]">
                {{ scope.row.dictLabel || '无' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="字典键值" align="left" prop="dictValue" min-width="100" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column label="字典排序" align="left" prop="dictSort" width="80" :formatter="emptyCellFormatter" />
          <el-table-column label="备注" align="left" prop="remark" min-width="120" show-overflow-tooltip :formatter="emptyCellFormatter" />
          <el-table-column label="创建时间" align="left" prop="createTime" width="180">
            <template #default="scope">
              <span>{{ proxy.parseTime(scope.row.createTime) || '无' }}</span>
            </template>
          </el-table-column>
          <el-table-column v-if="isSuperAdmin" label="操作" fixed="right" align="left" width="150" class-name="small-padding fixed-width">
            <template #default="scope">
              <el-button v-hasPermi="['system:dict:edit']" link type="primary" @click="handleDataUpdate(scope.row)">修改</el-button>
            </template>
          </el-table-column>
        </el-table>

        <pagination
          v-show="dataTotal > 0"
          v-model:page="dataQueryParams.pageNum"
          v-model:limit="dataQueryParams.pageSize"
          :total="dataTotal"
          @pagination="getDataList"
        />
      </el-card>
    </template>

    <!-- 字典类型对话框 -->
    <el-dialog class="system-mgmt-dialog" v-model="typeDialog.visible" :title="typeDialog.title" width="500px" append-to-body>
      <el-form ref="typeFormRef" :model="typeForm" :rules="typeRules" label-width="100px">
        <el-form-item label="字典名称" prop="dictName">
          <el-input v-model="typeForm.dictName" placeholder="请输入字典名称" />
        </el-form-item>
        <el-form-item prop="dictType">
          <el-input v-model="typeForm.dictType" placeholder="请输入字典类型" maxlength="100" />
          <template v-slot:label>
            <span>
              <el-tooltip content="数据存储中的Key值，如：sys_user_sex" placement="top">
                <i class="el-icon-question"></i>
              </el-tooltip>
              字典类型
            </span>
          </template>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="typeForm.remark" type="textarea" placeholder="请输入内容"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="cancelType">取消</el-button>
          <el-button type="primary" @click="submitTypeForm">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 字典数据对话框 -->
    <el-dialog class="system-mgmt-dialog" v-model="dataDialog.visible" :title="dataDialog.title" width="500px" append-to-body>
      <el-form ref="dataFormRef" :model="dataForm" :rules="dataRules" label-width="80px">
        <el-form-item label="字典类型">
          <el-input v-model="dataForm.dictType" :disabled="true" />
        </el-form-item>
        <el-form-item label="数据标签" prop="dictLabel">
          <el-input v-model="dataForm.dictLabel" placeholder="请输入数据标签" />
        </el-form-item>
        <el-form-item label="数据键值" prop="dictValue">
          <el-input v-model="dataForm.dictValue" placeholder="请输入数据键值" />
        </el-form-item>
        <el-form-item label="样式属性" prop="cssClass">
          <!-- 公共组件：色点 + 文案下拉，选项与 @trustspace/styles/status-pill.scss 状态标签公共类对应 -->
          <StatusPillSelect v-model="dataForm.cssClass" />
        </el-form-item>
        <el-form-item label="显示排序" prop="dictSort">
          <el-input-number v-model="dataForm.dictSort" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="回显样式" prop="listClass">
          <el-select v-model="dataForm.listClass">
            <el-option
              v-for="item in listClassOptions"
              :key="item.value"
              :label="item.label + '(' + item.value + ')'"
              :value="item.value"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="dataForm.remark" type="textarea" placeholder="请输入内容"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="cancelData">取消</el-button>
          <el-button type="primary" @click="submitDataForm">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="Dict" lang="ts">
import { useDictStore } from '@/store/modules/dict';
import { listType, getType, delType, addType, updateType, refreshCache } from '@/api/system/dict/type';
import { listData, getData, delData, addData, updateData } from '@/api/system/dict/data';
import { DictTypeForm, DictTypeQuery, DictTypeVO } from '@/api/system/dict/type/types';
import { DictDataForm, DictDataQuery, DictDataVO } from '@/api/system/dict/data/types';
import { PageQueryForm, StatusPillSelect } from '@trustspace/components';
import { type PageQueryFieldConfig } from '@trustspace/components';
import { checkRole } from '@/utils/permission';
import { useUserStore } from '@/store/modules/user';

const userStore = useUserStore();
const isSuperAdmin = computed(() => {
  void userStore.roles;
  return checkRole(['superadmin']);
});

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const typeList = ref<DictTypeVO[]>([]);
const typeLoading = ref(true);

const typeIds = ref<Array<number | string>>([]);
const typeSingle = ref(true);
const typeMultiple = ref(true);
const typeTotal = ref(0);

const typeFormRef = ref<ElFormInstance>();
const typeTableRef = ref<ElTableInstance>();
const dataTableRef = ref<ElTableInstance>();

const typeDialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

const typeInitFormData: DictTypeForm = {
  dictId: undefined,
  dictName: '',
  dictType: '',
  remark: ''
};

/** 字典类型查询参数类型（扩展日期范围） */
type DictTypeQueryWithRange = DictTypeQuery & { dateRange: [DateModelType, DateModelType] };

const typeState = reactive<PageData<DictTypeForm, DictTypeQueryWithRange>>({
  form: { ...typeInitFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    dictName: '',
    dictType: '',
    dateRange: ['', '']
  },
  rules: {
    dictName: [{ required: true, message: '字典名称不能为空', trigger: 'blur' }],
    dictType: [{ required: true, message: '字典类型不能为空', trigger: 'blur' }]
  }
});

const { queryParams: typeQueryParams, form: typeForm, rules: typeRules } = toRefs(typeState);

/** 字典类型查询字段配置 */
const typeQueryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'dictName', label: '字典名称', type: 'input', placeholder: '请输入字典名称' },
  { prop: 'dictType', label: '字典类型', type: 'input', placeholder: '请输入字典类型' },
  {
    prop: 'dateRange',
    label: '创建时间',
    type: 'daterange',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    rangeSeparator: '-',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期',
    componentProps: {
      defaultTime: [new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)]
    }
  }
]);

/** 字典类型查询初始值 */
const typeInitQuery = () => ({
  dictName: '',
  dictType: '',
  dateRange: ['', ''] as [DateModelType, DateModelType]
});

/** 页面视图模式：type-字典管理 data-字典数据；默认仅展示字典管理，点击字典类型行后切换到字典数据 */
const viewMode = ref<'type' | 'data'>('type');

const currentDict = ref<DictTypeVO | null>(null);
const currentDictLabel = computed(() => {
  if (!currentDict.value) return '请先选择字典';
  return `${currentDict.value.dictName} / ${currentDict.value.dictType}`;
});

const dataList = ref<DictDataVO[]>([]);
const dataLoading = ref(false);

const dataIds = ref<Array<string | number>>([]);
const dataSingle = ref(true);
const dataMultiple = ref(true);
const dataTotal = ref(0);

const dataFormRef = ref<ElFormInstance>();

const dataDialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

const listClassOptions = ref<Array<{ value: string; label: string }>>([
  { value: 'default', label: '默认' },
  { value: 'primary', label: '主要' },
  { value: 'success', label: '成功' },
  { value: 'info', label: '信息' },
  { value: 'warning', label: '警告' },
  { value: 'danger', label: '危险' }
]);

const dataInitFormData: DictDataForm = {
  dictCode: undefined,
  dictLabel: '',
  dictValue: '',
  cssClass: '',
  listClass: 'primary',
  dictSort: 0,
  remark: ''
};

const dataState = reactive<PageData<DictDataForm, DictDataQuery>>({
  form: { ...dataInitFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    dictName: '',
    dictType: '',
    dictLabel: ''
  },
  rules: {
    dictLabel: [{ required: true, message: '数据标签不能为空', trigger: 'blur' }],
    dictValue: [{ required: true, message: '数据键值不能为空', trigger: 'blur' }],
    dictSort: [{ required: true, message: '数据顺序不能为空', trigger: 'blur' }]
  }
});

const { queryParams: dataQueryParams, form: dataForm, rules: dataRules } = toRefs(dataState);

/** 字典数据查询字段配置 */
const dataQueryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'dictLabel', label: '字典标签', type: 'input', placeholder: '请输入字典标签' }
]);

/** 单元格空值占位：无值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

/** 字典标签颜色类型（空/default 归一为 default） */
const getDictLabelType = (listClass: string) => {
  if (!listClass || listClass === 'default') return 'default';
  return listClass;
};

const getTypeList = () => {
  typeLoading.value = true;
  const { dateRange, ...rest } = typeQueryParams.value;
  listType(proxy?.addDateRange({ ...rest }, dateRange)).then((res) => {
    typeList.value = res.rows;
    typeTotal.value = res.total;
    typeLoading.value = false;
    ensureCurrentType();
  });
};

/** 列表刷新后同步当前字典：仅在已选中字典时更新引用，不自动加载字典数据 */
const ensureCurrentType = () => {
  if (!currentDict.value) return;

  const current = typeList.value.find((item) => item.dictId === currentDict.value?.dictId);
  if (!current) {
    // 当前字典已被删除：清空数据并退回字典管理视图
    currentDict.value = null;
    dataQueryParams.value.dictType = '';
    dataList.value = [];
    dataTotal.value = 0;
    viewMode.value = 'type';
    return;
  }
  currentDict.value = current;
  dataQueryParams.value.dictType = current.dictType;
};

const setCurrentType = (row: DictTypeVO) => {
  currentDict.value = row;
  dataQueryParams.value.dictType = row.dictType;
  dataQueryParams.value.pageNum = 1;
  dataQueryParams.value.dictLabel = '';
  getDataList();
};

/** 点击字典类型行：加载对应字典数据并切换到字典数据视图 */
const handleTypeRowClick = (row: DictTypeVO) => {
  setCurrentType(row);
  viewMode.value = 'data';
  // 表格随视图切换首次渲染时容器宽度未稳定，强制重算布局避免表头表体错位
  nextTick(() => dataTableRef.value?.doLayout());
};

/** 返回字典管理视图，并恢复类型表格当前行高亮 */
const handleBackToType = () => {
  viewMode.value = 'type';
  nextTick(() => {
    typeTableRef.value?.doLayout();
    if (currentDict.value) {
      typeTableRef.value?.setCurrentRow(currentDict.value);
    }
  });
};

const cancelType = () => {
  resetTypeForm();
  typeDialog.visible = false;
};

const resetTypeForm = () => {
  typeForm.value = { ...typeInitFormData };
  typeFormRef.value?.resetFields();
};

const handleTypeQuery = () => {
  typeQueryParams.value.pageNum = 1;
  getTypeList();
};

const handleTypeResetQuery = () => {
  Object.assign(typeQueryParams.value, typeInitQuery());
  handleTypeQuery();
};

const handleTypeAdd = () => {
  resetTypeForm();
  typeDialog.visible = true;
  typeDialog.title = '添加字典类型';
};

const handleTypeSelectionChange = (selection: DictTypeVO[]) => {
  typeIds.value = selection.map((item) => item.dictId);
  typeSingle.value = selection.length != 1;
  typeMultiple.value = !selection.length;
};

const handleTypeUpdate = async (row?: DictTypeVO) => {
  resetTypeForm();
  const dictId = row?.dictId || typeIds.value[0];
  const res = await getType(dictId);
  Object.assign(typeForm.value, res.data);
  typeDialog.visible = true;
  typeDialog.title = '修改字典类型';
};

const submitTypeForm = () => {
  typeFormRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      typeForm.value.dictId ? await updateType(typeForm.value) : await addType(typeForm.value);
      proxy?.$modal.msgSuccess('操作成功');
      typeDialog.visible = false;
      getTypeList();
    }
  });
};

const handleTypeDelete = async (row?: DictTypeVO) => {
  const dictIds = row?.dictId || typeIds.value;
  await proxy?.$modal.confirm('是否确认删除字典编号为"' + dictIds + '"的数据项？');
  await delType(dictIds);
  getTypeList();
  proxy?.$modal.msgSuccess('删除成功');
};

const handleTypeExport = () => {
  const { dateRange, ...rest } = typeQueryParams.value;
  void dateRange;
  proxy?.download('system/dict/type/export', { ...rest }, `dict_${new Date().getTime()}.xlsx`);
};

const handleRefreshCache = async () => {
  await refreshCache();
  proxy?.$modal.msgSuccess('刷新成功');
  useDictStore().cleanDict();
};

const getDataList = async () => {
  if (!currentDict.value) {
    dataList.value = [];
    dataTotal.value = 0;
    dataLoading.value = false;
    return;
  }
  dataLoading.value = true;
  const res = await listData(dataQueryParams.value);
  dataList.value = res.rows;
  dataTotal.value = res.total;
  dataLoading.value = false;
  // 异步数据回写后重新校准列宽，防止表头与表体错位
  nextTick(() => dataTableRef.value?.doLayout());
};

const cancelData = () => {
  dataDialog.visible = false;
  resetDataForm();
};

const resetDataForm = () => {
  dataForm.value = { ...dataInitFormData };
  dataFormRef.value?.resetFields();
};

const handleDataQuery = () => {
  if (!currentDict.value) return;
  dataQueryParams.value.pageNum = 1;
  getDataList();
};

const handleDataResetQuery = () => {
  dataQueryParams.value.dictLabel = '';
  handleDataQuery();
};

const handleDataAdd = () => {
  if (!currentDict.value) {
    proxy?.$modal.msgWarning('请先选择字典');
    return;
  }
  resetDataForm();
  dataForm.value.dictType = currentDict.value.dictType;
  dataDialog.visible = true;
  dataDialog.title = '添加字典数据';
};

const handleDataSelectionChange = (selection: DictDataVO[]) => {
  dataIds.value = selection.map((item) => item.dictCode);
  dataSingle.value = selection.length != 1;
  dataMultiple.value = !selection.length;
};

const handleDataUpdate = async (row?: DictDataVO) => {
  if (!currentDict.value) {
    proxy?.$modal.msgWarning('请先选择字典');
    return;
  }
  resetDataForm();
  const dictCode = row?.dictCode || dataIds.value[0];
  const res = await getData(dictCode);
  Object.assign(dataForm.value, res.data);
  dataDialog.visible = true;
  dataDialog.title = '修改字典数据';
};

const submitDataForm = () => {
  dataFormRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      dataForm.value.dictCode ? await updateData(dataForm.value) : await addData(dataForm.value);
      useDictStore().removeDict(dataQueryParams.value.dictType);
      proxy?.$modal.msgSuccess('操作成功');
      dataDialog.visible = false;
      await getDataList();
    }
  });
};

const handleDataDelete = async (row?: DictDataVO) => {
  if (!currentDict.value) {
    proxy?.$modal.msgWarning('请先选择字典');
    return;
  }
  const dictCodes = row?.dictCode || dataIds.value;
  await proxy?.$modal.confirm('是否确认删除字典编码为"' + dictCodes + '"的数据项？');
  await delData(dictCodes);
  await getDataList();
  proxy?.$modal.msgSuccess('删除成功');
  useDictStore().removeDict(dataQueryParams.value.dictType);
};

const handleDataExport = () => {
  if (!currentDict.value) {
    proxy?.$modal.msgWarning('请先选择字典');
    return;
  }
  proxy?.download(
    'system/dict/data/export',
    {
      ...dataQueryParams.value
    },
    `dict_data_${new Date().getTime()}.xlsx`
  );
};

onMounted(() => {
  getTypeList();
});
</script>

<style lang="scss" scoped>
.table-card {
  border: 0;
  border-radius: 8px;
  height: auto;

  :deep(.el-card__body) {
    padding: 0;
  }
}

.dict-table {
  color: #1f2937;
  font-size: 13px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: #111827;
    font-weight: 600;
    background: #fbfcfe;
  }

  :deep(.el-table__row) {
    height: 44px;
  }
}

// 数据视图头部栏：整行白色卡片承载返回入口与当前字典信息，风格对齐业务节点详情页 .back
.dict-data-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  width: 100%;
  height: 56px;
  margin-bottom: 12px;
  padding: 0 20px;
  background: #ffffff;
  border-radius: 8px;
  cursor: pointer;
  font-size: 16px;
  color: #333333;
  line-height: 23px;

  img {
    width: 24px;
    height: 24px;
    margin-right: 8px;
  }
}

.dict-data-header__back {
  font-weight: normal;
}

.dict-data-header__divider {
  margin: 0 12px;
  height: 16px;
}

.dict-data-header__label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.dict-data-header__value {
  margin-left: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-color-primary);
}

// 字典标签文字颜色（保留原 el-tag 色系，但不再渲染为标签块）
.dict-label-default {
  color: var(--el-text-color-regular);
}

.dict-label-primary {
  color: var(--el-color-primary);
}

.dict-label-success {
  color: var(--el-color-success);
}

.dict-label-info {
  color: var(--el-color-info);
}

.dict-label-warning {
  color: var(--el-color-warning);
}

.dict-label-danger {
  color: var(--el-color-danger);
}

/* 本页局部布局：不改公共全局样式，仅本页生效 */
.list-page {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 0 16px 16px;
  overflow: hidden;
}

:deep(.query-card.el-card),
:deep(.table-card.el-card) {
  border: 0 !important;
  border-radius: 8px !important;
  box-shadow: none !important;
}

:deep(.query-card),
.query-wrap {
  flex-shrink: 0;
  margin-bottom: 16px;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

div.query-card {
  padding: 16px;
  margin-bottom: 16px;
  background: #fff;
  border-radius: 8px;
  box-sizing: border-box;
}
</style>

<style lang="scss">
/* system-mgmt-dialog：本页弹窗样式（append-to-body，仅本 class） */
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog {
  margin: 0 auto !important;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  padding: 0;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__header {
  min-height: 50px;
  height: auto;
  box-sizing: border-box;
  border-bottom: 1px solid #ebeef5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 24px;
  margin: 0;
  background-color: #fafafa;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__title {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: #000;
  line-height: 22px;
  display: inline-flex;
  align-items: center;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__title::before {
  content: '';
  display: inline-block;
  width: 2px;
  height: 16px;
  margin-right: 10px;
  background: #177fff;
  border-radius: 2px;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__headerbtn {
  position: static;
  width: 24px;
  height: 24px;
  margin: 0;
  top: auto;
  right: auto;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__headerbtn .el-dialog__close {
  font-size: 18px;
  color: #909399;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__headerbtn .el-dialog__close:hover {
  color: #177fff;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__body {
  padding: 16px 24px;
  max-height: calc(90vh - 120px);
  overflow-y: auto;
  overflow-x: hidden;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-dialog__footer {
  padding: 12px 24px 20px;
  border-top: none;
  display: flex;
  justify-content: center;
  align-items: center;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .dialog-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  width: 100%;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .dialog-footer .el-button {
  margin-left: 0 !important;
  height: 32px;
  min-height: 32px;
  padding: 0 16px;
  border-radius: 4px;
}

/* 双列 el-col 内表单项常为 last-child，需覆盖全局 dialog 内 last-child 清零；单包 el-row 时不可再对整行清零 */
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-form-item {
  margin-bottom: 20px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-form-item:last-child {
  margin-bottom: 20px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-row {
  margin-left: -10px !important;
  margin-right: -10px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-col {
  padding-left: 10px !important;
  padding-right: 10px !important;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-form-item__label {
  color: #606266;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-input__wrapper,
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-textarea__inner,
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-select__wrapper {
  background-color: #f7f8fa;
  box-shadow: 0 0 0 1px #e4e7ed inset;
}

.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-input__wrapper.is-focus,
.el-overlay .el-overlay-dialog .system-mgmt-dialog.el-dialog .el-select__wrapper.is-focused {
  box-shadow: 0 0 0 1px #177fff inset;
}
.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 16px;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}
</style>
