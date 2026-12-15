<!--
  标题：      spaceAdmin/reslib/solution/detail.vue
  功能：      P13 场景方案详情抽屉：基本信息 / 场景概述 / 解决思路（富文本过滤脚本）/ 架构图 / 关联产品与资源（标注已失效）/ 落地案例 / 附件；
              操作：发布（DRAFT|OFFLINE→PUBLISHED）、下线（PUBLISHED→OFFLINE）、编辑（非已发布且 editable）、删除（DRAFT）。
  说明：      数据来源 GET /trustspace/reslib/solution/{id}；产品/资源 available=false 表示一期对象已下架/删除，门户不可见。
  当前版本：   2.1
  创建信息：   AI研发 2026-12-11
  修改记录：   2026-12-13 v2.1 F-8 附件项改为「点击下载」（走 /resource/oss/download/{ossId}，带鉴权，不依赖桶公网可读），有 url 时额外提供「预览」
-->
<template>
  <el-drawer :model-value="modelValue" size="860px" destroy-on-close @update:model-value="emit('update:modelValue', $event)">
    <template #header>
      <div class="flex items-center gap-2">
        <b class="text-base">{{ d?.solutionName || '场景方案详情' }}</b>
        <span v-if="d" :class="pillClass(d.publishStatus)">{{ dictLabel(ts_solution_status, d.publishStatus) }}</span>
        <span v-if="d?.industryCode" class="flex items-center gap-1 text-sm text-gray-500">
          <span class="dotc" :style="{ background: industryOf(d.industryCode)?.color }" />{{ industryOf(d.industryCode)?.name || d.industryCode }}
        </span>
      </div>
    </template>

    <div v-loading="loading">
      <template v-if="d">
        <el-alert v-if="brokenCount" type="warning" show-icon :closable="false" class="mb-3"
          :title="`有 ${brokenCount} 个关联对象已失效（一期下架/删除），门户将不展示该对象，建议编辑方案移除。`" />

        <el-descriptions :column="3" border size="small" class="mb-4">
          <el-descriptions-item label="方案编号">{{ d.solutionNo }}</el-descriptions-item>
          <el-descriptions-item label="所属空间">{{ d.spaceName || d.spaceId || '—' }}</el-descriptions-item>
          <el-descriptions-item label="负责人">{{ d.ownerName || '—' }}</el-descriptions-item>
          <el-descriptions-item label="关联产品 / 资源">{{ d.products?.length ?? d.productCount ?? 0 }} / {{ d.resources?.length ?? d.resourceCount ?? 0 }}</el-descriptions-item>
          <el-descriptions-item label="被需求引用">{{ d.refCount ?? 0 }} 次</el-descriptions-item>
          <el-descriptions-item label="发布时间">{{ fmtTime(d.publishTime) }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ fmtTime(d.createTime) }}</el-descriptions-item>
          <el-descriptions-item label="更新时间" :span="2">{{ fmtTime(d.updateTime) }}</el-descriptions-item>
          <el-descriptions-item label="场景概述" :span="3"><div class="pre-wrap">{{ d.sceneSummary || '—' }}</div></el-descriptions-item>
        </el-descriptions>

        <el-tabs v-model="tab">
          <el-tab-pane label="解决思路" name="approach">
            <div class="rich" v-html="safeHtml(d.approach)" />
          </el-tab-pane>
          <el-tab-pane label="架构图" name="arch">
            <div v-if="!d.archUrl" class="empty-tip">暂无架构图</div>
            <el-image v-else :src="d.archUrl" :preview-src-list="[d.archUrl]" fit="contain" class="arch" />
          </el-tab-pane>
          <el-tab-pane :label="`关联产品 (${d.products?.length || 0})`" name="products">
            <rel-list :rows="d.products || []" empty="未关联数据产品" />
          </el-tab-pane>
          <el-tab-pane :label="`关联资源 (${d.resources?.length || 0})`" name="resources">
            <rel-list :rows="d.resources || []" empty="未关联数据资源" />
          </el-tab-pane>
          <el-tab-pane label="落地案例" name="cases">
            <div class="pre-wrap rich">{{ d.caseDesc || '—' }}</div>
          </el-tab-pane>
          <el-tab-pane :label="`附件 (${d.attachments?.length || 0})`" name="files">
            <div v-if="!d.attachments?.length" class="empty-tip">暂无附件</div>
            <ul v-else class="files">
              <li v-for="a in d.attachments" :key="a.attachmentId">
                <el-icon><Document /></el-icon>
                <el-link type="primary" :underline="false" class="link file-dl" @click="downloadFile(a)">{{ a.fileName }}</el-link>
                <span class="text-xs text-gray-400 ml-2">{{ fmtSize(a.fileSize) }}</span>
                <el-link v-if="a.url" :href="a.url" target="_blank" rel="noopener" :underline="false" class="ml-2 text-xs">预览</el-link>
              </li>
            </ul>
          </el-tab-pane>
        </el-tabs>
      </template>
    </div>

    <template #footer>
      <div class="flex items-center">
        <template v-if="d">
          <el-button v-if="d.publishStatus === 'DRAFT' && d.editable" v-hasPermi="['ts:solution:remove']" type="danger" plain class="mr-auto" @click="doRemove">删除</el-button>
        </template>
        <span class="flex-1" />
        <el-button @click="emit('update:modelValue', false)">关闭</el-button>
        <template v-if="d">
          <el-button v-if="d.publishStatus !== 'PUBLISHED' && d.editable" v-hasPermi="['ts:solution:edit']" @click="emit('edit', d.solutionId)">编辑</el-button>
          <el-button v-if="d.publishStatus === 'PUBLISHED'" v-hasPermi="['ts:solution:publish']" type="warning" plain @click="doOffline">下线</el-button>
          <el-button v-else v-hasPermi="['ts:solution:publish']" type="primary" @click="doPublish">发布到门户</el-button>
        </template>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { defineComponent, h } from 'vue';
import { Document } from '@element-plus/icons-vue';
import { getSolution, offlineSolution, publishSolution, removeSolution } from '@/api/trustspace/reslib';
import type { TsSolutionRelVo, TsSolutionVo } from '@/api/trustspace/reslib/types';
import { industryOf, pillClass } from '@/enums/trustspace';
import { fmtTime } from '@/utils/trustspace/format';
import { useConfirmAction } from '@/hooks/trustspace';

const props = defineProps<{ modelValue: boolean; solutionId?: number | string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'changed'): void; (e: 'edit', id: number | string): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_solution_status } = toRefs<any>(proxy?.useDict('ts_solution_status'));
const dictLabel = (dict: any[], v?: string | null) => dict?.find((x) => x.value === v)?.label ?? v ?? '—';
const { run } = useConfirmAction();

const loading = ref(false);
const d = ref<TsSolutionVo>();
const tab = ref('approach');

const load = async () => {
  if (!props.solutionId) return;
  loading.value = true;
  try {
    d.value = (await getSolution(props.solutionId)).data;
    tab.value = 'approach';
  } finally {
    loading.value = false;
  }
};
watch(() => [props.modelValue, props.solutionId], ([v]) => v && load(), { immediate: true });

const brokenCount = computed(() =>
  [...(d.value?.products || []), ...(d.value?.resources || [])].filter((r) => r.available === false).length
);

/** 富文本仅做脚本/事件过滤（PRD：前端渲染时过滤脚本标签） */
const safeHtml = (s?: string | null) => (s || '—')
  .replace(/<script[\s\S]*?<\/script>/gi, '')
  .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
  .replace(/\son\w+="[^"]*"/gi, '')
  .replace(/javascript:/gi, '');
/** F-8：附件下载统一走 OSS 下载接口（带 token，私有桶也可用）；无 ossId 时退化为直链 */
const downloadFile = (a: { ossId?: number | string; url?: string; fileName?: string }) => {
  if (a.ossId) {
    proxy?.$download.oss(a.ossId);
  } else if (a.url) {
    window.open(a.url, '_blank', 'noopener');
  }
};
const fmtSize = (n?: number) => (n == null ? '' : n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);

/** 关联对象列表（产品 / 资源共用） */
const RelList = defineComponent({
  props: { rows: { type: Array as () => TsSolutionRelVo[], default: () => [] }, empty: { type: String, default: '暂无' } },
  setup(p) {
    return () =>
      !p.rows.length
        ? h('div', { class: 'empty-tip' }, p.empty)
        : h('ul', { class: 'rel-list' }, p.rows.map((r) =>
          h('li', { key: String(r.objId), class: { broken: r.available === false } }, [
            h('span', { class: 'rel-list__no' }, String((r.sortNo ?? 0) + 1)),
            h('span', { class: 'rel-list__name' }, r.objName || `#${r.objId}`),
            r.objCode ? h('span', { class: 'rel-list__code' }, r.objCode) : null,
            r.available === false ? h('span', { class: 'rel-list__flag' }, '已失效') : null
          ])
        ));
  }
});

const after = async () => { await load(); emit('changed'); };
const doPublish = () => d.value && run(
  { title: '发布场景方案', message: `发布后「${d.value.solutionName}」将在本空间门户“场景方案”栏目展示，确认发布？`, successText: '已发布' },
  () => publishSolution(d.value!.solutionId), after
);
const doOffline = () => d.value && run(
  { title: '下线场景方案', message: `下线后门户不再展示「${d.value.solutionName}」，已引用该方案的需求不受影响。确认下线？`, successText: '已下线', type: 'warning' },
  () => offlineSolution(d.value!.solutionId), after
);
const doRemove = () => d.value && run(
  { title: '删除场景方案', message: `仅草稿可删除，删除后不可恢复。确认删除「${d.value.solutionName}」？`, successText: '已删除', type: 'warning' },
  () => removeSolution(d.value!.solutionId),
  () => { emit('changed'); emit('update:modelValue', false); }
);
</script>

<style lang="scss" scoped>
.rich { line-height: 1.8; color: #262626; font-size: 14px; :deep(img) { max-width: 100%; } }
.pre-wrap { white-space: pre-wrap; word-break: break-word; }
.arch { width: 100%; max-height: 480px; border: 1px solid #f0f0f0; border-radius: 6px; background: #fafafa; }
.files { list-style: none; margin: 0; padding: 0; li { display: flex; align-items: center; gap: 6px; padding: 8px 0; border-bottom: 1px dashed #f0f0f0; } }
:deep(.rel-list) {
  list-style: none; margin: 0; padding: 0;
  li { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid #f0f0f0; border-radius: 6px; margin-bottom: 8px; }
  li.broken { background: #fff7f6; border-color: #ffd8d4; .rel-list__name { color: #8c8c8c; text-decoration: line-through; } }
  .rel-list__no { width: 20px; height: 20px; border-radius: 50%; background: #f0f5ff; color: #177fff; font-size: 12px; display: inline-flex; align-items: center; justify-content: center; }
  .rel-list__name { font-weight: 600; flex: 1; }
  .rel-list__code { color: #8c8c8c; font-size: 12px; }
  .rel-list__flag { color: #f5222d; font-size: 12px; border: 1px solid #ffa39e; border-radius: 10px; padding: 0 8px; }
}
</style>
