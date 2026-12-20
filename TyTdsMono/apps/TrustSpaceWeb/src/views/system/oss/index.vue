<!--
  标题：         index.vue
  功能：         对象存储文件列表页（查询、上传、下载、删除）
  当前版本：     1.2
  创建人：       原作者未标注
  创建信息：     Created on 未知
  修改记录：
  修改人：       沈鑫
    -  2026-11-17：创建文件头信息块；弹窗 footer 按钮取消在前、确定在后，去除文字中间空格
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
  修改人：        yaolei
    - 2026-12-14：查询区改用 PageQueryForm，列表改用 PageDataTable，隐藏操作按钮
    - 2026-12-14：文件展示缩为小图，列宽按内容重新分配
    - 2026-12-17：写操作仅超管可见，其余角色仅查询
-->
<template>
  <div class="list-page">
    <PageQueryForm
      v-show="showSearch"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="70px"
      actions-inline
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <PageDataTable
      :data="ossList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="ossId"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
      @selection-change="handleSelectionChange"
    >
      <template v-if="isSuperAdmin" #toolbar>
        <el-row :gutter="10">
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:oss:upload']" type="primary" icon="Upload" @click="handleFile">上传文件</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:oss:upload']" type="primary" icon="Upload" @click="handleImage">上传图片</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:oss:edit']" type="primary" @click="handlePreviewListResource(!previewListResource)">
              预览开关 : {{ previewListResource ? '禁用' : '启用' }}
            </el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:ossConfig:list']" type="primary" icon="Operation" @click="handleOssConfig">配置管理</el-button>
          </el-col>
        </el-row>
      </template>

      <template #url="{ row }">
        <ImagePreview
          v-if="previewListResource && checkFileSuffix(String(row.fileSuffix || ''))"
          class="oss-file-thumb"
          :width="36"
          :height="36"
          :src="row.url"
          :preview-src-list="[row.url]"
        />
        <span v-else class="oss-url-text" :title="row.url || '无'">{{ row.url || '无' }}</span>
      </template>
      <template #createTime="{ row }">
        <span>{{ proxy.parseTime(row.createTime, '{y}-{m}-{d}') || '无' }}</span>
      </template>
      <template v-if="isSuperAdmin" #actions="{ row }">
        <el-button v-hasPermi="['system:oss:download']" link type="primary" @click="handleDownload(row)">下载</el-button>
      </template>
    </PageDataTable>
    <!-- 添加或修改OSS对象存储对话框 -->
    <el-dialog v-model="dialog.visible" :title="dialog.title" width="500px" append-to-body>
      <el-form ref="ossFormRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="文件名">
          <fileUpload v-if="type === 0" v-model="form.file" />
          <imageUpload v-if="type === 1" v-model="form.file" />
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

<script setup name="Oss" lang="ts">
import { listOss, delOss } from '@/api/system/oss';
import ImagePreview from '@/components/ImagePreview/index.vue';
import { OssForm, OssQuery, OssVO } from '@/api/system/oss/types';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { PageQueryForm } from '@trustspace/components';
import { type PageQueryFieldConfig } from '@trustspace/components';
import { checkRole } from '@/utils/permission';
import { useUserStore } from '@/store/modules/user';

const userStore = useUserStore();
const isSuperAdmin = computed(() => {
  void userStore.roles;
  return checkRole(['superadmin']);
});
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const ossList = ref<Record<string, unknown>[]>([]);
const buttonLoading = ref(false);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);
const type = ref(0);
const previewListResource = ref(true);

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

// 默认排序
const defaultSort = ref({ prop: 'createTime', order: 'ascending' });

const ossFormRef = ref<ElFormInstance>();

const initFormData = {
  file: undefined
};
type OssQueryEx = OssQuery & { dateRangeCreateTime?: [string, string] };

const data = reactive<PageData<OssForm, OssQueryEx>>({
  form: { ...initFormData },
  // 查询参数
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    fileName: '',
    originalName: '',
    fileSuffix: '',
    createTime: '',
    service: '',
    dateRangeCreateTime: undefined,
    orderByColumn: defaultSort.value.prop,
    isAsc: defaultSort.value.order
  },
  rules: {
    file: [{ required: true, message: '文件不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs(data);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'fileName', label: '文件名', type: 'input', placeholder: '请输入文件名' },
  { prop: 'originalName', label: '原名', type: 'input', placeholder: '请输入原名' },
  { prop: 'fileSuffix', label: '文件后缀', type: 'input', placeholder: '请输入文件后缀' },
  {
    prop: 'dateRangeCreateTime',
    label: '创建时间',
    type: 'daterange',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期',
    componentProps: {
      defaultTime: [new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)]
    }
  },
  { prop: 'service', label: '服务商', type: 'input', placeholder: '请输入服务商' }
]);

/** 单元格空值占位：无值时统一显示「无」 */
const emptyPlaceholder = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

const tableColumns = computed<PageTableColumn[]>(() => {
  const cols: PageTableColumn[] = [
    { prop: 'fileName', label: '文件名', minWidth: 200, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
    { prop: 'originalName', label: '原名', minWidth: 180, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
    { prop: 'fileSuffix', label: '文件后缀', width: 96, align: 'center', formatter: emptyPlaceholder },
    { prop: 'url', label: '文件展示', width: 200, align: 'left', showOverflowTooltip: true, slot: 'url' },
    { prop: 'createTime', label: '创建时间', width: 120, align: 'left', slot: 'createTime' },
    { prop: 'createByName', label: '上传人', width: 120, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
    { prop: 'service', label: '服务商', minWidth: 120, align: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder }
  ];
  if (isSuperAdmin.value) {
    cols.unshift({ type: 'selection', label: '', width: 48, align: 'center', fixed: 'left' });
    cols.push({ label: '操作', width: 100, fixed: 'right', align: 'left', slot: 'actions' });
  }
  return cols;
});

/** 查询OSS对象存储列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await proxy?.getConfigKey('sys.oss.previewListResource');
    previewListResource.value = res?.data === undefined ? true : res.data === 'true';
    const { dateRangeCreateTime, ...temp } = queryParams.value;
    const response = await listOss(proxy?.addDateRange(temp, dateRangeCreateTime, 'CreateTime'));
    ossList.value = (response?.rows || []) as unknown as Record<string, unknown>[];
    total.value = response?.total || 0;
  } finally {
    loading.value = false;
  }
};
function checkFileSuffix(fileSuffix: string | string[]) {
  const arr = ['.png', '.jpg', '.jpeg'];
  const suffixArray = Array.isArray(fileSuffix) ? fileSuffix : [fileSuffix];
  return suffixArray.some((suffix) => arr.includes(suffix.toLowerCase()));
}
/** 取消按钮 */
function cancel() {
  dialog.visible = false;
  reset();
}
/** 表单重置 */
function reset() {
  form.value = { ...initFormData };
  ossFormRef.value?.resetFields();
}
/** 搜索按钮操作 */
function handleQuery() {
  queryParams.value.pageNum = 1;
  getList();
}
/** 重置按钮操作 */
function resetQuery() {
  queryParams.value.fileName = '';
  queryParams.value.originalName = '';
  queryParams.value.fileSuffix = '';
  queryParams.value.service = '';
  queryParams.value.dateRangeCreateTime = undefined;
  queryParams.value.orderByColumn = defaultSort.value.prop;
  queryParams.value.isAsc = defaultSort.value.order;
  handleQuery();
}
/** 选择条数  */
function handleSelectionChange(selection: OssVO[]) {
  ids.value = selection.map((item) => item.ossId);
  single.value = selection.length != 1;
  multiple.value = !selection.length;
}
/** 设置列的排序为我们自定义的排序 */
const handleHeaderClass = ({ column }: any): any => {
  column.order = column.multiOrder;
};
/** 点击表头进行排序 */
const handleHeaderCLick = (column: any) => {
  if (column.sortable !== 'custom') {
    return;
  }
  switch (column.multiOrder) {
    case 'descending':
      column.multiOrder = 'ascending';
      break;
    case 'ascending':
      column.multiOrder = '';
      break;
    default:
      column.multiOrder = 'descending';
      break;
  }
  handleOrderChange(column.property, column.multiOrder);
};
const handleOrderChange = (prop: string, order: string) => {
  const orderByArr = queryParams.value.orderByColumn ? queryParams.value.orderByColumn.split(',') : [];
  const isAscArr = queryParams.value.isAsc ? queryParams.value.isAsc.split(',') : [];
  const propIndex = orderByArr.indexOf(prop);
  if (propIndex !== -1) {
    if (order) {
      //排序里已存在 只修改排序
      isAscArr[propIndex] = order;
    } else {
      //如果order为null 则删除排序字段和属性
      isAscArr.splice(propIndex, 1); //删除排序
      orderByArr.splice(propIndex, 1); //删除属性
    }
  } else {
    //排序里不存在则新增排序
    orderByArr.push(prop);
    isAscArr.push(order);
  }
  //合并排序
  queryParams.value.orderByColumn = orderByArr.join(',');
  queryParams.value.isAsc = isAscArr.join(',');
  getList();
};
/** 任务日志列表查询 */
const handleOssConfig = () => {
  router.push('/system/oss-config/index');
};
/** 文件按钮操作 */
const handleFile = () => {
  reset();
  type.value = 0;
  dialog.visible = true;
  dialog.title = '上传文件';
};
/** 图片按钮操作 */
const handleImage = () => {
  reset();
  type.value = 1;
  dialog.visible = true;
  dialog.title = '上传图片';
};
/** 提交按钮 */
const submitForm = () => {
  dialog.visible = false;
  getList();
};
/** 下载按钮操作 */
const handleDownload = (row: OssVO) => {
  proxy?.$download.oss(row.ossId);
};
/** 预览开关按钮  */
const handlePreviewListResource = async (preview: boolean) => {
  const text = preview ? '启用' : '停用';
  try {
    await proxy?.$modal.confirm('确认要"' + text + '""预览列表图片"配置吗?');
    await proxy?.updateConfigByKey('sys.oss.previewListResource', preview);
    await getList();
    proxy?.$modal.msgSuccess(text + '成功');
  } catch {
    return;
  }
};
/** 删除按钮操作 */
const handleDelete = async (row?: OssVO) => {
  const ossIds = row?.ossId || ids.value;
  await proxy?.$modal.confirm('是否确认删除OSS对象存储编号为"' + ossIds + '"的数据项?');
  loading.value = true;
  await delOss(ossIds).finally(() => (loading.value = false));
  await getList();
  proxy?.$modal.msgSuccess('删除成功');
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.oss-url-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:deep(.oss-file-thumb.el-image) {
  display: block;
  border-radius: 4px;
  box-shadow: none;

  .el-image__inner:hover {
    transform: none;
  }
}
</style>
