<!--
  标题：      index.vue
  功能：      公示管理
  说明：      包含多条件筛选、列表分页、状态展示、查看异议/详情及提前结束公示操作
  当前版本：   1.1
  开发信息：   Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-06-12：参考数据产权审批模块完成公示管理列表与 API 接入结构
  修改人：        周鹤松
    -  2026-07-03：数据产权登记系统筛选卡片筛选项改为自适应，大屏4列，小屏3列
  修改人：        杨一良
    -  2026-07-18：公示管理接口联调（公示列表等）
    -  2026-07-22：列表/筛选/查看异议/提前结束公示/查看详情/批量处理接口联调
    -  2026-07-28：状态 / 登记类型对齐系统字典（property_status / registration_type）
    -  2026-08-20：查询区改用 PageQueryForm
    -  2026-10-13：异议数、待处理与表头左对齐，避免数字在加宽列里偏右
  修改人：        沈鑫
    -  2026-11-24：状态列改用字典 property_status 渲染（dict-tag），移除本地圆点色阶样式与 propertyStatusLabel 文案函数
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="84px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <el-card class="table-card" shadow="never">
      <el-table v-loading="loading" :data="tableList" border class="public-table" row-key="propertyId">
        <el-table-column type="index" label="序号" width="55" fixed="left" align="center" />
        <el-table-column label="数据名称" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.dataName || '无' }}</template>
        </el-table-column>
        <el-table-column label="申请编号" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ row.propertyNo || '无' }}</template>
        </el-table-column>
        <el-table-column prop="registrationTypeText" label="登记类型" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.registrationTypeText || registrationTypeLabel(row.registrationType) }}
          </template>
        </el-table-column>
        <el-table-column label="登记单位" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.applicantName || '无' }}</template>
        </el-table-column>
        <el-table-column label="异议数" min-width="80" align="left">
          <template #default="{ row }">{{ row.objectionNums == null || row.objectionNums === '' ? '无' : row.objectionNums }}</template>
        </el-table-column>
        <el-table-column label="待处理" min-width="80" align="left">
          <template #default="{ row }">{{ row.pendingNums == null || row.pendingNums === '' ? '无' : row.pendingNums }}</template>
        </el-table-column>
        <el-table-column label="状态" min-width="100" align="center" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag v-if="row.propertyStatus != null && row.propertyStatus !== ''" :options="property_status" :value="row.propertyStatus" />
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right" align="center" class-name="action-column">
          <template #default="{ row }">
            <div class="table-action-btns">
              <el-button type="primary" link @click="openObjection(row)">查看异议</el-button>
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
              <!-- 公示中（property_status = 1）可提前结束公示 -->
              <el-button v-if="isPublicizing(row.propertyStatus)" type="primary" link @click="handleEndPublicity(row)">提前结束公示</el-button>
            </div>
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

    <ObjectionRecordDialog ref="objectionDialogRef" @refreshed="loadTableData" />
  </div>
</template>

<script lang="ts" setup name="DataPropertyPublicManage">
import { computed, getCurrentInstance, h, onMounted, reactive, ref, toRefs } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import {
  listPublicityManage,
  endPublicityEarly,
  type PublicityListQuery,
  type PublicityListResult,
  type PublicityListVo
} from '@/api/dataProperty/publicManage';
import ObjectionRecordDialog from './components/ObjectionRecordDialog.vue';

const router = useRouter();
const { proxy } = getCurrentInstance() as any;
/** 字典：产权状态 / 登记类型 */
const { property_status, registration_type } = toRefs<any>(proxy?.useDict('property_status', 'registration_type'));
const objectionDialogRef = ref<InstanceType<typeof ObjectionRecordDialog>>();

/** 公示列表筛选用状态：property_status 子集 1公示中 / 2异议处理中 / 5已颁证 / 8已作废 */
const PUBLIC_STATUS_FILTER_CODES = ['1', '2', '5', '8'];
const publicStatusOptions = computed(() =>
  (property_status.value || []).filter((item: DictDataOption) => PUBLIC_STATUS_FILTER_CODES.includes(String(item.value)))
);

/** 查询区字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'dataName', label: '数据名称', type: 'input', placeholder: '请输入数据名称' },
  { prop: 'propertyNo', label: '申请编号', type: 'input', placeholder: '请输入申请编号' },
  { prop: 'registrationType', label: '登记类型', type: 'select', placeholder: '请选择登记类型', options: registration_type.value },
  { prop: 'applicantName', label: '申请人名称', type: 'input', placeholder: '请输入申请人名称' },
  { prop: 'propertyStatus', label: '状态', type: 'select', placeholder: '全部状态', options: publicStatusOptions.value }
]);

/** 字典回显 */
const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const hit = (dict || []).find((item) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);

/** 公示中：property_status = 1 */
const isPublicizing = (status?: string | number) => String(status ?? '') === '1';

/** 初始化查询条件（字段与接口 PublicityListQuery 一致） */
const initQuery = (): PublicityListQuery => ({
  dataName: '',
  propertyNo: '',
  registrationType: '',
  applicantName: '',
  propertyStatus: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<PublicityListQuery>(initQuery());
const tableList = ref<PublicityListVo[]>([]);
const total = ref(0);
const loading = ref(false);

/** 加载公示列表 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = (await listPublicityManage({ ...queryParams })) as unknown as PublicityListResult;
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (err) {
    console.error('公示列表请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 组装详情路由 */
const buildDetailRoute = (row: PublicityListVo) => ({
  path: `/dataPropertyPublicDetail/dataPropertyPublicDetail/${row.propertyId}`,
  query: { status: row.propertyStatus }
});

/** 打开异议记录弹窗 */
const openObjection = (row: PublicityListVo) => {
  objectionDialogRef.value?.open(row);
};

/** 查看公示详情 */
const openDetail = (row: PublicityListVo) => {
  router.push(buildDetailRoute(row));
};

/** 提前结束公示确认框警告图标 */
const warningIcon = h('svg', { class: 'end-publicity-msg__icon', viewBox: '0 0 24 24', width: '20', height: '20', fill: 'none' }, [
  h('circle', { cx: '12', cy: '12', r: '10', fill: '#e6a23c' }),
  h('path', { d: 'M12 7v6M12 17h.01', stroke: '#fff', 'stroke-width': '2', 'stroke-linecap': 'round' })
]);

/** 提前结束公示：确认后调用 endPublicityEarly */
const handleEndPublicity = (row: PublicityListVo) => {
  ElMessageBox.confirm(
    h('div', { class: 'end-publicity-msg' }, [
      h('div', { class: 'end-publicity-msg__title' }, [warningIcon, '确认提前结束公示']),
      h('div', { class: 'end-publicity-msg__body' }, '提前结束公示后，将自动为该产权颁发证书，此操作不可撤销。确认继续？')
    ]),
    '',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      customClass: 'end-publicity-dialog',
      showClose: false
    }
  )
    .then(async () => {
      if (row.propertyId == null) {
        ElMessage.error('缺少产权ID，无法提前结束公示');
        return;
      }
      await endPublicityEarly({ propertyId: row.propertyId });
      ElMessage.success('已提前结束公示');
      loadTableData();
    })
    .catch(() => undefined);
};

/** 点击查询 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 重置查询 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

/** 分页变更 */
const changePage = () => {
  loadTableData();
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
</style>

<style lang="scss">
.end-publicity-dialog {
  .end-publicity-msg {
    &__icon {
      margin-right: 17px;
      flex-shrink: 0;
    }

    &__title {
      display: flex;
      align-items: center;
      font-weight: normal;
      font-size: 16px;
      color: #000000;
      line-height: 22px;
      text-align: left;
      font-style: normal;
      text-transform: none;
      margin-bottom: 24px;
    }

    &__body {
      padding-left: 37px;
      font-weight: normal;
      font-size: 14px;
      color: #404040;
      line-height: 22px;
      text-align: left;
      font-style: normal;
      text-transform: none;
    }
  }
}
</style>
