<!--
  标题：      ecoAdmin/support/knowledge/detail.vue
  功能：      知识详情（P07 弹窗态 / P08·P09 政策法规详情二级页态）
  说明：      有 knowledgeId 属性时为弹窗（index.vue 内嵌）；作为路由页 /sx2/eco-management/support/knowledge/:id 使用时取 route.params.id 渲染整页。
              打开即调 GET /trustspace/knowledge/{id}（后端阅读量 +1 并写 ts_visit_log KNOWLEDGE）；正文区块见 content.vue。
              【阶段 2 UI】按墨刀 087_P09-政策法规详情二级页：ts-page → ts-page-head（标题 22/600 + 元信息 13 灰 ｜ 右「< 返回知识库」「下载全文」）
              → ts-two-col（左 ts-card 正文 max-width 960 居中；右 ts-card「解读摘要」「重点条款提示」「附件 / 操作」）。弹窗态 el-drawer → ts-dialog--lg.knowledge-detail-dialog。
              保留「独立页面」按钮文案（e2e_w4_demand.py 第 12 步）；路由页态断言「阅读」字样（content.vue 元信息行含「阅读：N」）。
  当前版本：   3.1
  创建信息：   AI研发（W4） 2026-12-12
  修改记录：
    - 2026-12-14：R10 UA-60：footer 危险 / 警告按钮改 plain（与主按钮分权重）
    - 2026-12-13：UI 改版 R6
    - 2026-12-13：R7 积木回收：ts-dialog__head / ts-quick-card / ts-timeline
-->
<template>
  <!-- 路由页态（墨刀 087） -->
  <div v-if="asPage" v-loading="loading" class="ts-page list-page knowledge-page">
    <template v-if="d">
      <div class="ts-page-head page-head">
        <div class="ts-page-head__main">
          <div class="ts-page-head__title page-head__title knowledge-page__title">
            <span v-if="d.topFlag === '1'" class="ts-tag ts-tag--warning">置顶</span>{{ d.title }}
          </div>
          <div class="ts-page-head__desc page-head__desc knowledge-page__meta">
            <span class="ts-tag ts-tag--grey">{{ d.columnName }}</span>
            <span v-for="t in tags.slice(0, 2)" :key="t" class="ts-tag">{{ t }}</span>
            <span>发布：{{ d.effectiveDate || fmtTime(d.createTime, '{y}-{m}-{d}') }}</span>
            <span>｜</span>
            <span>更新：{{ fmtTime(d.updateTime || d.createTime, '{y}-{m}-{d}') }}</span>
            <span>｜</span>
            <span>阅读：{{ d.readCount || 0 }}</span>
          </div>
        </div>
        <div class="ts-page-head__extra">
          <el-button @click="router.push('/sx2/eco-management/support/knowledge')">&lt; 返回知识库</el-button>
          <el-button v-if="firstFile" v-hasPermi="['ts:knowledge:download']" type="primary" @click="openFile(firstFile)">下载全文</el-button>
          <el-button v-else-if="d.canEdit" v-hasPermi="['ts:knowledge:edit']" type="primary" @click="router.push({ path: '/sx2/eco-management/support/knowledge', query: { knowledgeId: String(d.knowledgeId) } })">在列表中编辑</el-button>
        </div>
      </div>

      <div class="ts-two-col knowledge-page__cols">
        <div class="ts-card knowledge-page__main">
          <div class="ts-card__title">{{ d.columnCode === 'POLICY' ? '政策原文（节选）' : '正文' }}</div>
          <div class="knowledge-page__article"><knowledge-content :d="d" /></div>
        </div>
        <div class="knowledge-page__aside">
          <div class="ts-card">
            <div class="ts-card__title">{{ d.columnCode === 'POLICY' ? '解读摘要' : '内容摘要' }}</div>
            <div class="aside-text">{{ d.summary || '暂无摘要' }}</div>
          </div>
          <div class="ts-card">
            <div class="ts-card__title">{{ d.columnCode === 'POLICY' ? '重点条款提示' : '关键标签' }}</div>
            <!-- 积木 v3.1：ul.ts-timeline -->
            <ul v-if="tags.length" class="ts-timeline aside-timeline">
              <li v-for="t in tags" :key="t" class="is-active"><span class="ts-timeline__dot" /><div class="ts-timeline__body"><div class="ts-timeline__title">{{ t }}</div></div></li>
            </ul>
            <div v-else class="aside-text text-gray-400">未设置标签</div>
          </div>
          <div class="ts-card">
            <div class="ts-card__title">{{ d.columnCode === 'POLICY' ? '对交易所业务的影响分析' : '附件与操作' }}</div>
            <div class="aside-text">
              <template v-if="d.attachments?.length">附件 {{ d.attachments.length }} 份：<a v-for="a in d.attachments" :key="a.attachmentId" class="ts-link mr-2" :href="a.url" target="_blank" rel="noopener">{{ a.fileName }}</a></template>
              <template v-else>来源：{{ d.source || '—' }}；发布人：{{ d.createByName || '—' }}</template>
            </div>
            <!-- 积木 v3.1：ts-quick-grid / ts-quick-card（右栏快捷入口；替代本地 .aside-ops 按钮组） -->
            <div class="ts-quick-grid aside-ops" style="--ts-quick-cols: 1">
              <div v-if="d.canEdit" v-hasPermi="['ts:knowledge:edit']" class="ts-quick-card" @click="router.push({ path: '/sx2/eco-management/support/knowledge', query: { knowledgeId: String(d.knowledgeId) } })">
                <span class="ts-quick-card__icon"><el-icon><EditPen /></el-icon></span>
                <div><div class="ts-quick-card__title">查看实操指南 / 编辑</div><div class="ts-quick-card__desc">在知识列表中打开编辑弹窗</div></div>
              </div>
              <div class="ts-quick-card" @click="router.push({ path: '/sx2/eco-management/support/knowledge', query: { columnCode: d.columnCode } })">
                <span class="ts-quick-card__icon"><el-icon><Collection /></el-icon></span>
                <div><div class="ts-quick-card__title">更多{{ d.columnName }}</div><div class="ts-quick-card__desc">返回知识树按栏目浏览</div></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>

  <!-- 弹窗态 -->
  <el-dialog
    v-else
    :model-value="modelValue"
    class="ts-dialog ts-dialog--lg knowledge-detail-dialog"
    align-center
    destroy-on-close
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header>
      <!-- 积木 v3.1：ts-dialog__head（标题 + 右侧标签）；保留 .dlg-head-tags 语义类 -->
      <div class="ts-dialog__head">
        <b class="ts-dialog__head-title">{{ d?.title || '知识详情' }}</b>
        <span v-if="d" class="ts-dialog__head-tags dlg-head-tags">
          <span v-if="d.topFlag === '1'" class="ts-tag ts-tag--warning">置顶</span>
          <span :class="pillClass(d.publishStatus)">{{ d.publishStatus === 'PUBLISHED' ? '已发布' : '草稿' }}</span>
        </span>
      </div>
    </template>
    <div v-loading="loading"><knowledge-content v-if="d" :d="d" /></div>
    <template #footer>
      <el-button @click="emit('update:modelValue', false)">关闭</el-button>
      <el-button v-if="d" @click="openPage">独立页面</el-button>
      <el-button v-if="d?.canEdit" v-hasPermi="['ts:knowledge:edit']" @click="emit('edit', d!.knowledgeId)">编辑</el-button>
      <el-button v-if="d?.canEdit" v-hasPermi="['ts:knowledge:remove']" type="danger" @click="doRemove" plain>删除</el-button>
      <template v-if="d?.publishStatus === 'PUBLISHED'">
        <el-button v-if="d.topFlag !== '1'" v-hasPermi="['ts:knowledge:top']" type="primary" @click="doTop(true)">置顶</el-button>
        <el-button v-else v-hasPermi="['ts:knowledge:top']" type="primary" plain @click="doTop(false)">取消置顶</el-button>
      </template>
      <el-button v-else-if="d?.canEdit" v-hasPermi="['ts:knowledge:edit']" type="primary" @click="doPublish">发布</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="KnowledgeDetail">
import { getKnowledge, publishKnowledge, removeKnowledge, topKnowledge } from '@sx2a/api/trustspace/knowledge';
import type { TsKnowledgeVo } from '@sx2a/api/trustspace/knowledge/types';
import type { AttachmentVo } from '@sx2a/api/trustspace/types';
import { pillClass } from '@sx2a/enums/trustspace';
import { useConfirmAction } from '@sx2a/hooks/trustspace';
import { fmtTime } from '@sx2a/utils/trustspace/format';
import KnowledgeContent from './content.vue';

const props = defineProps<{ modelValue?: boolean; knowledgeId?: number | string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'changed'): void; (e: 'edit', id: number | string): void }>();
const route = useRoute();
const router = useRouter();

/** 作为路由页使用（P08/P09 政策法规详情） */
const asPage = computed(() => props.knowledgeId === undefined && !!route.params.id);
const id = computed(() => props.knowledgeId ?? (route.params.id as string));

const d = ref<TsKnowledgeVo>();
const loading = ref(false);
const tags = computed(() => (d.value?.tags || '').split(/[,，;；\s]+/).filter(Boolean));
const firstFile = computed(() => d.value?.attachments?.find((a) => a.url));
const openFile = (a: AttachmentVo) => { if (a.url) window.open(a.url, '_blank', 'noopener'); };
const load = async () => {
  if (!id.value) return;
  loading.value = true;
  try { d.value = (await getKnowledge(id.value)).data; } finally { loading.value = false; }
};
watch(() => [props.modelValue, id.value], ([v]) => { if (asPage.value || v) load(); }, { immediate: true });

const after = async () => { await load(); emit('changed'); };
const { run } = useConfirmAction();
const doPublish = () => run({ message: `确认发布「${d.value!.title}」？`, successText: '已发布' }, () => publishKnowledge(d.value!.knowledgeId, true), after);
const doTop = async (top: boolean) => {
  await topKnowledge(d.value!.knowledgeId, top);
  ElMessage.success(top ? '已置顶' : '已取消置顶');
  await after();
};
const doRemove = () => run({ message: `确认删除「${d.value!.title}」？不可恢复。`, type: 'error', successText: '已删除' }, () => removeKnowledge(d.value!.knowledgeId), () => { emit('changed'); emit('update:modelValue', false); });
const openPage = () => { emit('update:modelValue', false); router.push(`/sx2/eco-management/support/knowledge/${d.value!.knowledgeId}`); };
</script>

<style lang="scss" scoped>
// R7 积木回收：.dlg-head-tags → ts-dialog__head-tags；右栏按钮组 → ts-quick-card；标签时间线 → ul.ts-timeline（本地样式已删）
// 墨刀 087：标题 22/600；元信息 13 灰一行
.knowledge-page__title { font-size: 22px; display: flex; align-items: center; gap: 8px; }
.knowledge-page__meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; margin-top: 8px; }
.knowledge-page__cols { --ts-aside-w: 300px; }
.knowledge-page__main { min-height: 480px; }
// 正文 max-width 960 居中
.knowledge-page__article { max-width: 960px; margin: 0 auto; }
.knowledge-page__aside { display: flex; flex-direction: column; gap: 16px; .ts-card__title { font-size: 14px; margin-bottom: 10px; } }
.aside-text { font-size: 13px; line-height: 1.8; color: var(--el-text-color-regular); }
.aside-timeline { margin-top: 4px; li { padding-bottom: 12px; } }
.aside-ops { margin-top: 12px; }
</style>
