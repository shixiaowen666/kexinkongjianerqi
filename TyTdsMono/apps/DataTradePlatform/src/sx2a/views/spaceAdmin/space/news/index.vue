<!--
  标题：      spaceAdmin/space/news/index.vue
  功能：      P-NEWS 子空间新闻管理（F-3，菜单 2015）：本空间新闻列表（标题关键字 / 状态 DRAFT·PUBLISHED·OFFLINE / 置顶）；新增 / 编辑弹窗（标题 2–100、摘要 ≤300、
              封面 ImageUpload、来源、作者默认登录昵称、正文 Editor）；底部「取消 ｜ 存草稿 ｜ 发布」；行内「编辑 / 发布｜下线 / 置顶｜取消置顶 / 删除」。
  说明：      数据来源 /trustspace/space/news/*（docs/06 news 段，权限 ts:spaceNews:*）；spaceId 取当前空间（X-Space-Id 自动附加）；同空间置顶 ≤3 由后端拦截，前端只提示。
              管理端列表页骨架：ts-page → ts-page-head → 单张 ts-card.table-card（ts-filter 4 列 → ts-table-toolbar → el-table.ts-table → 分页）→ ts-tip-bar。
              保留 .query-card / .table-card / .table-toolbar / .page-head 类名（AppMain 内滚 + e2e_w1_shelf.py 第 15 步）。
  当前版本：   1.0
  创建信息：   AI研发（W1） 2026-12-13
  修改记录：   2026-12-14 R9 UA-07：页头空间徽标改共享 SpaceBadge 组件；R9 UA-65：正文编辑器去固定高（240px 起自增）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">子空间新闻</div>
        <div class="ts-page-head__desc page-head__desc">维护本空间门户「新闻中心」内容：草稿 → 发布即在门户可见；可置顶（同空间 ≤3）、下线、删除（已发布需先下线）。</div>
      </div>
      <div class="ts-page-head__extra">
        <space-badge />
        <el-button v-if="portalNewsHref" @click="openPortal">访问门户新闻</el-button>
        <el-button v-hasPermi="['ts:spaceNews:add']" type="primary" @click="openForm()">+ 新增新闻</el-button>
      </div>
    </div>

    <div class="ts-card table-card">
      <div class="ts-filter query-card" style="--ts-filter-cols: 4">
        <div class="ts-filter__grid">
          <div class="ts-filter__row">
            <label class="ts-filter__label">标题关键字</label>
            <el-input v-model="query.keyword" placeholder="标题 / 摘要" clearable maxlength="50" @keyup.enter="search" />
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">状态</label>
            <el-select v-model="query.publishStatusList" multiple collapse-tags clearable placeholder="全部">
              <el-option v-for="s in STATUS_OPTS" :key="s.value" :label="s.label" :value="s.value" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">置顶</label>
            <el-select v-model="query.topFlag" clearable placeholder="全部">
              <el-option label="仅看置顶" value="1" />
              <el-option label="未置顶" value="0" />
            </el-select>
          </div>
          <div class="ts-filter__row">
            <label class="ts-filter__label">归属空间</label>
            <el-input :model-value="space?.spaceName || '—'" disabled />
          </div>
        </div>
        <div class="ts-table-toolbar table-toolbar">
          <div class="ts-table-toolbar__left">
            <el-button type="primary" :loading="loading" @click="search">查询</el-button>
            <el-button @click="reset">重置</el-button>
          </div>
          <div class="ts-table-toolbar__right">共 {{ total }} 条，置顶 {{ topCount }}/3</div>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" class="ts-table" row-key="newsId" @sort-change="onSortChange">
        <el-table-column prop="title" label="标题" min-width="240" show-overflow-tooltip>
          <template #default="{ row }">
            <el-link type="primary" :underline="false" class="ts-cell-title" @click="openForm(row)">{{ row.title }}</el-link>
            <span class="ts-cell-sub">{{ row.summary || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="source" label="来源" width="130" show-overflow-tooltip><template #default="{ row }">{{ row.source || '—' }}</template></el-table-column>
        <el-table-column prop="author" label="作者" width="100"><template #default="{ row }">{{ row.author || row.createByName || '—' }}</template></el-table-column>
        <el-table-column prop="publishStatus" label="状态" width="100">
          <template #default="{ row }"><span :class="pillClass(row.publishStatus)">{{ statusLabel(row.publishStatus) }}</span></template>
        </el-table-column>
        <el-table-column prop="topFlag" label="置顶" width="80">
          <template #default="{ row }"><span v-if="row.topFlag === '1'" class="ts-tag ts-tag--warning">置顶</span><span v-else class="text-gray-400">—</span></template>
        </el-table-column>
        <el-table-column prop="readCount" label="阅读量" width="90" align="right"><template #default="{ row }">{{ row.readCount ?? 0 }}</template></el-table-column>
        <el-table-column prop="publishTime" label="发布时间" width="150" sortable="custom"><template #default="{ row }">{{ fmtTime(row.publishTime) }}</template></el-table-column>
        <el-table-column label="操作" width="190" fixed="right">
          <template #default="{ row }">
            <div class="ts-ops">
              <el-button v-hasPermi="['ts:spaceNews:edit']" link type="primary" @click="openForm(row)">编辑</el-button>
              <el-button v-if="row.publishStatus !== 'PUBLISHED'" v-hasPermi="['ts:spaceNews:publish']" link type="primary" @click="handlePublish(row)">发布</el-button>
              <el-button v-else v-hasPermi="['ts:spaceNews:publish']" link type="danger" @click="handleOffline(row)">下线</el-button>
              <el-button v-if="row.publishStatus === 'PUBLISHED'" v-hasPermi="['ts:spaceNews:top']" link type="primary" @click="handleTop(row)">{{ row.topFlag === '1' ? '取消置顶' : '置顶' }}</el-button>
              <el-button v-if="row.publishStatus !== 'PUBLISHED'" v-hasPermi="['ts:spaceNews:remove']" link type="danger" @click="handleRemove(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </div>

    <div class="ts-tip-bar">
      <span>规则说明：每个子空间独立一套新闻；管理员 / 运营负责人直接发布无需审核；<b>置顶同空间 ≤3 条</b>（超出由系统拦截）；已发布新闻须先下线才能删除；门户「新闻中心」仅展示已发布。</span>
    </div>

    <!-- 新增 / 编辑 -->
    <el-dialog v-model="dlg.visible" class="ts-dialog ts-dialog--lg space-news-dialog" align-center destroy-on-close :close-on-click-modal="false" @closed="formRef?.resetFields()">
      <template #header><span class="el-dialog__title">{{ dlg.form.newsId ? '编辑新闻' : '新增新闻' }}<span v-if="space" class="ts-tag ml-2">{{ space.spaceName }}</span></span></template>
      <el-form ref="formRef" :model="dlg.form" :rules="rules" label-position="top" class="space-news-form">
        <el-row :gutter="16">
          <el-col :span="16">
            <el-form-item label="标题" prop="title"><el-input v-model="dlg.form.title" maxlength="100" show-word-limit placeholder="2–100 字" /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="来源" prop="source"><el-input v-model="dlg.form.source" maxlength="100" placeholder="如：空间运营中心 / 行业协会" /></el-form-item>
          </el-col>
          <el-col :span="16">
            <el-form-item label="摘要" prop="summary"><el-input v-model="dlg.form.summary" type="textarea" :rows="3" maxlength="300" show-word-limit placeholder="列表与门户卡片展示的摘要（≤300 字）" /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="作者" prop="author"><el-input v-model="dlg.form.author" maxlength="50" placeholder="默认登录人昵称" /></el-form-item>
            <el-form-item label="封面" prop="coverOssId">
              <image-upload v-model="dlg.cover" :limit="1" :file-size="5" :file-type="['png', 'jpg', 'jpeg']" :is-show-tip="false" class="news-cover-upload" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="正文" prop="content">
              <editor v-model="dlg.form.content" :height="0" :min-height="240" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dlg.visible = false">取消</el-button>
        <el-button :loading="dlg.saving" @click="save(true)">存草稿</el-button>
        <el-button v-hasPermi="['ts:spaceNews:publish']" type="primary" :loading="dlg.saving" @click="save(false)">发布</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="SpaceNews">
import SpaceBadge from '@sx2a/components/trustspace/SpaceBadge.vue';
import {
  addSpaceNews, getSpaceNews, listSpaceNews, offlineSpaceNews, publishSpaceNews, removeSpaceNews, topSpaceNews, updateSpaceNews
} from '@sx2a/api/trustspace/space/news';
import type { TsSpaceNewsBo, TsSpaceNewsQuery, TsSpaceNewsVo } from '@sx2a/api/trustspace/space/news';
import { pillClass } from '@sx2a/enums/trustspace';
import { usePageList } from '@sx2a/hooks/trustspace';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';
import { useUserStore } from '@/store/modules/user';
import { fmtTime } from '@sx2a/utils/trustspace/format';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';

const STATUS_OPTS = [
  { value: 'DRAFT', label: '草稿' },
  { value: 'PUBLISHED', label: '已发布' },
  { value: 'OFFLINE', label: '已下线' }
];
const statusLabel = (s?: string) => STATUS_OPTS.find((o) => o.value === s)?.label ?? s ?? '—';

const spaceStore = useSpaceStore();
const userStore = useUserStore();
const space = computed(() => spaceStore.currentSpace);
/** 门户新闻中心：/space/{slug}/news（slug 取空间 portalUrl 第二段） */
const portalNewsHref = computed(() => {
  const slug = (space.value?.portalUrl || '').split('/')[2];
  return slug ? `/space/${slug}/news` : '';
});
const openPortal = () => { if (portalNewsHref.value) window.open(portalNewsHref.value, '_blank'); };

// ---------------------------------------------------------------- 列表
const { loading, rows, total, pageNum, pageSize, query, load, search, reset, onSortChange } = usePageList<TsSpaceNewsQuery, TsSpaceNewsVo>({
  fetcher: listSpaceNews,
  initialQuery: () => ({ keyword: '', publishStatusList: [], topFlag: undefined }),
  sortable: ['publishTime'],
  immediate: false
});
const topCount = ref(0);
const refreshTop = async () => {
  try {
    topCount.value = (await listSpaceNews({ pageNum: 1, pageSize: 1, topFlag: '1', publishStatusList: ['PUBLISHED'] })).total || 0;
  } catch { topCount.value = 0; }
};
const afterChange = () => Promise.all([load(), refreshTop()]);

const handlePublish = async (row: TsSpaceNewsVo) => {
  await publishSpaceNews(row.newsId);
  ElMessage.success('已发布，门户新闻中心即时可见');
  await afterChange();
};
const handleOffline = async (row: TsSpaceNewsVo) => {
  try {
    await ElMessageBox.confirm(`下线「${row.title}」后门户将不再展示，确定？`, '下线新闻', { type: 'warning', confirmButtonText: '下线' });
  } catch { return; }
  await offlineSpaceNews(row.newsId);
  ElMessage.success('已下线');
  await afterChange();
};
const handleTop = async (row: TsSpaceNewsVo) => {
  // 同空间置顶 ≤3：由后端拦截，这里仅提示
  if (row.topFlag !== '1' && topCount.value >= 3) ElMessage.warning('同空间置顶已达 3 条，请先取消其他置顶');
  await topSpaceNews(row.newsId);
  ElMessage.success(row.topFlag === '1' ? '已取消置顶' : '已置顶');
  await afterChange();
};
const handleRemove = async (row: TsSpaceNewsVo) => {
  try {
    await ElMessageBox.confirm(`确定删除「${row.title}」？删除后不可恢复。`, '删除新闻', { type: 'warning', confirmButtonText: '删除', confirmButtonClass: 'el-button--danger' });
  } catch { return; }
  await removeSpaceNews(row.newsId);
  ElMessage.success('已删除');
  await afterChange();
};

// ---------------------------------------------------------------- 新增 / 编辑
const formRef = ref<FormInstance>();
const emptyForm = (): TsSpaceNewsBo => ({ title: '', summary: '', coverOssId: null, content: '', source: '', author: userStore.nickname || '' });
const dlg = reactive<{ visible: boolean; saving: boolean; form: TsSpaceNewsBo; cover: string }>({ visible: false, saving: false, form: emptyForm(), cover: '' });
const rules: FormRules = {
  title: [{ required: true, message: '标题必填', trigger: 'blur' }, { min: 2, max: 100, message: '标题 2–100 字', trigger: 'blur' }],
  summary: [{ max: 300, message: '摘要 ≤300 字', trigger: 'blur' }],
  source: [{ max: 100, message: '来源 ≤100 字', trigger: 'blur' }],
  author: [{ max: 50, message: '作者 ≤50 字', trigger: 'blur' }],
  content: [{ required: true, message: '正文必填', trigger: 'change' }]
};
const openForm = async (row?: TsSpaceNewsVo) => {
  dlg.form = emptyForm();
  dlg.cover = '';
  dlg.visible = true;
  if (row) {
    const d = (await getSpaceNews(row.newsId)).data;
    dlg.form = { newsId: d.newsId, spaceId: d.spaceId, title: d.title, summary: d.summary || '', coverOssId: d.coverOssId ?? null, content: d.content || '', source: d.source || '', author: d.author || '' };
    dlg.cover = d.coverOssId ? String(d.coverOssId) : '';
  }
};
const save = async (asDraft: boolean) => {
  await formRef.value?.validate();
  // Editor 空内容形如 <p><br></p>
  if (!dlg.form.content || !dlg.form.content.replace(/<[^>]+>|&nbsp;|\s/g, '')) { ElMessage.warning('正文不能为空'); return; }
  dlg.saving = true;
  try {
    const coverId = String(dlg.cover || '').split(',').map((x) => x.trim()).filter(Boolean)[0];
    const data: TsSpaceNewsBo = { ...dlg.form, spaceId: dlg.form.spaceId || spaceStore.currentSpaceId || undefined, coverOssId: coverId || null, saveAsDraft: asDraft };
    if (data.newsId) {
      await updateSpaceNews(data);
      if (!asDraft) await publishSpaceNews(data.newsId);
      ElMessage.success(asDraft ? '已保存' : '已保存并发布');
    } else {
      await addSpaceNews(data);
      ElMessage.success(asDraft ? '草稿已保存' : '已发布');
    }
    dlg.visible = false;
    await afterChange();
  } finally {
    dlg.saving = false;
  }
};

watch(() => spaceStore.currentSpaceId, () => afterChange());
onMounted(afterChange);
</script>

<style lang="scss" scoped>
.ts-card.table-card {
  > .ts-filter,
  > .pagination-container {
    flex-shrink: 0;
  }
}
.ts-filter {
  margin-bottom: 12px;
}
</style>
