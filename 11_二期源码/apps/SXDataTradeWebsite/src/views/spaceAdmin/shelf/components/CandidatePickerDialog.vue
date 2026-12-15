<!--
  标题：      spaceAdmin/shelf/components/CandidatePickerDialog.vue
  功能：      发起上架弹窗：两步 —— ① 候选检索（经一期 Gateway，按「所属空间」过滤并叠加该空间在架状态，仅 selectable 可勾选，跨页累计）→ ② 填写上架说明 + 证明材料（≤5，pdf/jpg/png）→ 批量提交（附件按申请逐条绑定）。
  说明：      数据来源 GET /trustspace/shelf/candidate/resources|products?spaceId=（R7 F-4：「所属行业」改「所属空间」，数据源 GET /trustspace/space/effective；默认当前空间；
              角色含 superadmin / ts_admin / ts_operator 可切换，其他角色锁定本空间并禁用；选中空间同时作为 TsShelfSubmitBo.spaceId）；提交 POST /trustspace/shelf/apply/submit（objIds ≤50）；成功 emit('submitted', ids)。
  说明（UI）：【阶段 2 UI】按墨刀 _materials/ui/modao/space/015_P07-I03-弹窗-发起上架申请.png：ts-dialog--xl + ts-steps 两步；候选表 ts-table（无 border）；
              第二步 ts-section-title + 表单 label-position=top + 浅蓝说明条；底部「取消 ｜ 上一步 ｜ 下一步 / 提交上架申请」。
              保留 e2e 选择器：.el-dialog .el-table__row / .el-checkbox / textarea / 「下一步」/「提交上架申请」/ 「证明材料」el-form-item。
              TODO(UI)：稿为单对象下拉选择；本实现保留批量候选检索（功能不变）。
  当前版本：   4.1
  创建信息：   AI研发（W1） 2026-12-12
  修改记录：
    - 2026-12-13：阶段 2 UI 改版 R6（版式与积木类名，功能不变）
    - 2026-12-13：R7 F-4 「所属行业」→「所属空间」下拉（effective 空间列表 / 角色锁定 / spaceId 入参 / 候选表「所属空间」列）
    - 2026-12-14：U-08 / D-6 甲方口径「空间 / 行业分开筛」：恢复独立「所属行业」下拉（字典 ts_industry，默认「按空间行业」= 不传）；显式选择时后端以 industryCode 优先
-->
<template>
  <el-dialog
    :model-value="modelValue"
    class="ts-dialog ts-dialog--xl shelf-picker-dialog"
    align-center
    destroy-on-close
    append-to-body
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header>
      <span class="el-dialog__title">发起上架申请 · {{ objType === 'PRODUCT' ? '数据产品' : '数据资源' }}</span>
    </template>

    <el-steps :active="step" align-center finish-status="success" class="ts-steps">
      <el-step title="选择对象" description="从一期已上架对象中检索勾选，可跨页累计" />
      <el-step title="填写说明并提交" description="上架说明 + 证明材料，提交后进入上下架审批" />
    </el-steps>

    <template v-if="step === 0">
      <div class="ts-filter" style="--ts-filter-cols: 5">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">关键字</label>
            <el-input v-model="query.keyword" placeholder="名称 / 编码" clearable maxlength="50" @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">所属空间</label>
            <el-select v-model="query.spaceId" :disabled="!canSwitchSpace" placeholder="选择空间" class="picker-space-select" @change="search">
              <el-option v-for="sp in spaces" :key="sp.spaceId" :label="sp.spaceName" :value="sp.spaceId">
                <span class="dotc mr-1" :style="{ background: sp.themeColor }" />{{ sp.spaceName }}
              </el-option>
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">所属行业</label>
            <el-select v-model="query.industryCode" clearable placeholder="按空间行业" class="picker-industry-select" @change="search">
              <el-option v-for="o in ts_industry" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">范围</label>
            <el-checkbox v-model="query.selectableOnly" border>仅看可上架</el-checkbox>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">&nbsp;</label>
            <el-button type="primary" :loading="loading" @click="search">检索</el-button>
          </div>
        </div>
      </div>
      <el-table ref="tableRef" v-loading="loading" :data="rows" class="ts-table" row-key="objId" height="360" @select="onSelect" @select-all="onSelectAll">
        <el-table-column type="selection" width="44" :selectable="(row: TsShelfCandidateVo) => !!row.selectable" reserve-selection />
        <el-table-column prop="objName" label="名称" min-width="220" show-overflow-tooltip>
          <template #default="{ row }"><span class="ts-cell-title">{{ row.objName }}</span><span class="ts-cell-sub">{{ row.objCode }}</span></template>
        </el-table-column>
        <el-table-column prop="subjectName" label="提供方" min-width="160" show-overflow-tooltip />
        <el-table-column prop="spaceName" label="所属空间" width="130" show-overflow-tooltip>
          <template #default="{ row }"><span v-if="row.spaceName" class="ts-tag ts-tag--grey">{{ row.spaceName }}</span><span v-else class="text-gray-400">—</span></template>
        </el-table-column>
        <el-table-column prop="category" label="分类" width="120" show-overflow-tooltip>
          <template #default="{ row }"><span v-if="row.category" class="ts-tag ts-tag--grey">{{ row.category }}</span><span v-else class="text-gray-400">—</span></template>
        </el-table-column>
        <el-table-column prop="version" label="版本" width="80"><template #default="{ row }">{{ row.version || '—' }}</template></el-table-column>
        <el-table-column prop="updateTime" label="一期更新" width="110"><template #default="{ row }">{{ fmtDate(row.updateTime) }}</template></el-table-column>
        <el-table-column label="本空间状态" width="110">
          <template #default="{ row }">
            <span v-if="row.spaceShelfStatus" :class="pillClass(row.spaceShelfStatus)">{{ dictLabel(ts_shelf_status, row.spaceShelfStatus) }}</span>
            <span v-else class="text-gray-400">未上架</span>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" @pagination="load" />
    </template>

    <template v-else>
      <div class="ts-section-title">申请对象<span class="text-gray-400 ml-2" style="font-weight: 400">已选择 {{ picked.length }} 个，提交后进入上下架审批（编号 {{ objType === 'PRODUCT' ? 'CP' : 'SH' }} 前缀）</span></div>
      <div class="picked mb-3">
        <el-tag v-for="c in picked" :key="c.objId" closable class="mr-2 mb-2" @close="unpick(c)">{{ c.objName }}</el-tag>
      </div>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="申请说明" prop="shelfDesc">
          <el-input v-model="form.shelfDesc" type="textarea" :rows="4" maxlength="300" show-word-limit placeholder="说明上架理由：数据已脱敏 / 质量校验情况、面向本空间的应用价值等（≤300 字）" />
        </el-form-item>
        <!-- R5 台账 W1-R4-3：证明材料 ≤5（pdf/jpg/png，单个 ≤10MB），走 AttachmentService biz=SHELF_APPLY；批量提交时每张申请各绑定一份 -->
        <el-form-item label="证明材料" prop="proofOssIds">
          <file-upload v-model="form.proofOssIds" :limit="5" :file-size="10" :file-type="['pdf', 'jpg', 'jpeg', 'png']" class="proof-upload" />
          <div class="text-xs text-gray-400 mt-1">脱敏证明 / 质量报告 / 授权文件等，最多 5 个；批量提交时每条申请均附带同一组材料</div>
        </el-form-item>
      </el-form>
      <div class="ts-tip-bar">申请将归属「<b>{{ pickedSpaceName }}</b>」，由该子空间运营管理员审批；审批通过后自动进入公示（上架）或即时生效（下架）。</div>
    </template>

    <template #footer>
      <span class="shelf-picker-dialog__count">已选 <b>{{ picked.length }}</b> / 50</span>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button v-if="step === 1" @click="step = 0">上一步</el-button>
      <el-button v-if="step === 0" type="primary" :disabled="!picked.length" @click="step = 1">下一步</el-button>
      <el-button v-else type="primary" :loading="saving" :disabled="!picked.length" @click="submit">提交上架申请</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="ShelfCandidatePickerDialog">
import { listShelfCandidates, submitShelfApply } from '@/api/trustspace/shelf';
import type { ShelfObjType, TsShelfCandidateQuery, TsShelfCandidateVo } from '@/api/trustspace/shelf/types';
import { listEffectiveSpaces } from '@/api/trustspace/space';
import type { TsSpaceVo } from '@/api/trustspace/space/types';
import { pillClass } from '@/enums/trustspace';
import { usePageList } from '@/hooks/trustspace';
import { useSpaceStore } from '@/store/modules/space';
import { useUserStore } from '@/store/modules/user';
import { fmtDate } from '@/utils/trustspace/format';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules, TableInstance } from 'element-plus';

const props = defineProps<{ modelValue: boolean; objType: ShelfObjType }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'submitted', ids: (number | string)[]): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_shelf_status, ts_industry } = toRefs<any>(proxy?.useDict('ts_shelf_status', 'ts_industry'));
const dictLabel = (dict: DictDataOption[] | undefined, v?: string | null) => dict?.find((o) => o.value === v)?.label ?? v ?? '—';

// ---------------------------------------------------------------- F-4：所属空间（替代所属行业）
const SWITCH_ROLES = ['superadmin', 'ts_admin', 'ts_operator'];
const spaceStore = useSpaceStore();
const userStore = useUserStore();
const canSwitchSpace = computed(() => (userStore.roles || []).some((r) => SWITCH_ROLES.includes(r)));
const spaces = ref<TsSpaceVo[]>([]);
const pickedSpaceName = computed(() => spaces.value.find((sp) => String(sp.spaceId) === String(query.spaceId))?.spaceName || spaceStore.currentSpace?.spaceName || '当前空间');
/** 载入生效空间：可切换角色取全部生效空间；其他角色仅保留当前空间（下拉禁用）。失败时回退当前空间，不阻断检索 */
const loadSpaces = async () => {
  const cur = spaceStore.currentSpace;
  try {
    const all = (await listEffectiveSpaces()).data || [];
    spaces.value = canSwitchSpace.value ? all : all.filter((sp) => String(sp.spaceId) === String(spaceStore.currentSpaceId));
    if (!spaces.value.length && cur) spaces.value = [cur];
  } catch {
    spaces.value = cur ? [cur] : [];
  }
  const curId = spaceStore.currentSpaceId;
  // 卖方 / 服务商不是空间成员（mySpaces 为空、无 currentSpaceId）：spaceId 留空让后端按伙伴所属空间解析，再由首批候选行回填的 spaceId/spaceName 锁定下拉
  query.spaceId = curId && spaces.value.some((sp) => String(sp.spaceId) === String(curId)) ? curId : canSwitchSpace.value ? spaces.value[0]?.spaceId : undefined;
};
const step = ref(0);
const tableRef = ref<TableInstance>();
const formRef = ref<FormInstance>();
const picked = ref<TsShelfCandidateVo[]>([]);
const form = reactive({ shelfDesc: '', proofOssIds: '' });   // proofOssIds：FileUpload 逗号分隔 ossId 字符串
const rules: FormRules = { shelfDesc: [{ max: 300, message: '上架说明 ≤300 字', trigger: 'blur' }] };
const saving = ref(false);

const { loading, rows, total, pageNum, pageSize, query, load, search } = usePageList<TsShelfCandidateQuery, TsShelfCandidateVo>({
  fetcher: (q) => listShelfCandidates(props.objType, { ...q, industryCode: q.industryCode || undefined }),   // U-08/D-6：行业显式选择时传 industryCode，否则后端回退空间行业
  initialQuery: () => ({ keyword: '', spaceId: undefined, industryCode: undefined, selectableOnly: true }),
  pageSize: 10,
  immediate: false
});

/** 后端 Vo 回填 spaceId/spaceName（F-4）：未显式选空间时，用首行回填值锁定「所属空间」下拉 */
watch(rows, (list) => {
  const first = list?.[0];
  if (!first?.spaceId) return;
  if (!spaces.value.some((sp) => String(sp.spaceId) === String(first.spaceId))) {
    spaces.value = [...spaces.value, { spaceId: first.spaceId, spaceName: first.spaceName || `空间 ${first.spaceId}` } as TsSpaceVo];
  }
  if (!query.spaceId) query.spaceId = first.spaceId;
});

const onSelect = (selection: TsShelfCandidateVo[], row: TsShelfCandidateVo) => {
  const has = selection.some((s) => s.objId === row.objId);
  if (has) {
    if (picked.value.length >= 50) {
      ElMessage.warning('单次最多 50 个');
      tableRef.value?.toggleRowSelection(row, false);
      return;
    }
    if (!picked.value.some((p) => p.objId === row.objId)) picked.value.push(row);
  } else {
    picked.value = picked.value.filter((p) => p.objId !== row.objId);
  }
};
const onSelectAll = (selection: TsShelfCandidateVo[]) => {
  const pageIds = new Set(rows.value.map((r) => r.objId));
  const kept = picked.value.filter((p) => !pageIds.has(p.objId));
  const add = selection.filter((s) => s.selectable);
  picked.value = [...kept, ...add].slice(0, 50);
};
const unpick = (c: TsShelfCandidateVo) => {
  picked.value = picked.value.filter((p) => p.objId !== c.objId);
  tableRef.value?.toggleRowSelection(c, false);
};

const submit = async () => {
  await formRef.value?.validate();
  saving.value = true;
  try {
    const ossIds = String(form.proofOssIds || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (ossIds.length > 5) { ElMessage.warning('证明材料最多 5 个'); return; }
    const ids = (await submitShelfApply({
      spaceId: query.spaceId || undefined,   // F-4：与候选检索同一个所属空间
      objType: props.objType, objIds: picked.value.map((p) => p.objId), applyType: 'ON', shelfDesc: form.shelfDesc.trim() || undefined, ossIds: ossIds.length ? ossIds : undefined
    })).data;
    ElMessage.success(`已提交 ${ids.length} 条上架申请`);
    emit('submitted', ids);
    emit('update:modelValue', false);
  } finally {
    saving.value = false;
  }
};

watch(() => props.modelValue, async (v) => {
  if (v) {
    step.value = 0;
    picked.value = [];
    form.shelfDesc = '';
    form.proofOssIds = '';
    await loadSpaces();
    search();
  }
});
</script>

<style lang="scss" scoped>
.shelf-picker-dialog__count {
  float: left;
  line-height: 32px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
.picked {
  min-height: 28px;
}
</style>
