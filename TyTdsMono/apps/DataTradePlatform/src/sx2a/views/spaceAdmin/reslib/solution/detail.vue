<!--
  标题：      spaceAdmin/reslib/solution/detail.vue
  功能：      P13 场景方案详情二级页（嵌在 P12 同页，「返回目录」回列表）：页头（名称 + 编号 / 状态 / 行业标签，右侧 返回 ｜ 编辑 ｜ 删除 ｜ 下线 / 发布到门户）
              → ts-two-col：左「场景概述」「解决思路」（富文本过滤脚本）「技术架构」（架构图预览）；
              右「所用数据产品 / 资源」（关联清单，标注已失效）「落地案例简介」「方案附件」（ts-file-card 点击下载）。
  说明：      数据来源 GET /trustspace/reslib/solution/{id}；产品/资源 available=false 表示一期对象已下架/删除，门户不可见。
              操作：发布（DRAFT|OFFLINE→PUBLISHED）、下线（PUBLISHED→OFFLINE）、编辑（非已发布且 editable，emit('edit')）、删除（DRAFT）。根节点 class="solution-detail"（E2E 选择器）。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-11
  修改记录：   2026-12-13 v2.1 F-8 附件项改为「点击下载」（走 /resource/oss/download/{ossId}，带鉴权，不依赖桶公网可读），有 url 时额外提供「预览」
               - 2026-12-14：R10 UA-76：架构图 el-image 内层 img 限高 360 + contain，不再被拉成全宽
              2026-12-13 v3.0 架构师 阶段 C：按墨刀 space/023 由 860px 抽屉改为同页二级页（ts-two-col + ts-card 分区 + ts-file-card）
-->
<template>
  <div v-loading="loading" class="solution-detail">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">{{ d?.solutionName || '场景方案详情' }}</div>
        <div v-if="d" class="flex items-center gap-2 mt-1">
          <span class="ts-tag ts-tag--grey">{{ d.solutionNo }}</span>
          <span :class="pillClass(d.publishStatus)">{{ dictLabel(ts_solution_status, d.publishStatus) }}</span>
          <span class="ts-tag"><span class="dotc mr-1" :style="{ background: industryOf(d.industryCode)?.color }" />{{ d.industryName || industryOf(d.industryCode)?.name || d.industryCode }}</span>
          <span class="text-xs text-gray-400">{{ d.spaceName || '' }}<template v-if="d.ownerName"> · 编制 {{ d.ownerName }}</template> · 被需求引用 {{ d.refCount ?? 0 }} 次</span>
        </div>
      </div>
      <div class="ts-page-head__extra flex items-center gap-2">
        <el-button @click="emit('back')">&lt; 返回目录</el-button>
        <template v-if="d">
          <el-button v-if="d.publishStatus !== 'PUBLISHED' && d.editable" v-hasPermi="['ts:solution:edit']" @click="emit('edit', d.solutionId)">编辑</el-button>
          <el-button v-if="d.publishStatus === 'DRAFT' && d.editable" v-hasPermi="['ts:solution:remove']" type="danger" plain @click="doRemove">删除</el-button>
          <el-button v-if="d.publishStatus === 'PUBLISHED'" v-hasPermi="['ts:solution:publish']" type="warning" plain @click="doOffline">下线</el-button>
          <el-button v-else v-hasPermi="['ts:solution:publish']" type="primary" @click="doPublish">发布到门户</el-button>
        </template>
      </div>
    </div>

    <template v-if="d">
      <el-alert v-if="brokenCount" type="warning" show-icon :closable="false"
        :title="`有 ${brokenCount} 个关联对象已失效（一期下架/删除），门户将不展示该对象，建议编辑方案移除。`" />

      <div class="ts-two-col" style="--ts-aside-w: 460px">
        <!-- ================= 左栏 ================= -->
        <div class="flex flex-col gap-4">
          <div class="ts-card">
            <div class="ts-card__title">场景概述</div>
            <div class="sd-text">{{ d.sceneSummary || '—' }}</div>
          </div>
          <div class="ts-card">
            <div class="ts-card__title">解决思路</div>
            <div class="rich" v-html="safeHtml(d.approach)" />
          </div>
          <div class="ts-card">
            <div class="ts-card__title">技术架构</div>
            <div v-if="!d.archUrl" class="sd-arch sd-arch--empty"><b>架构图</b><span class="text-gray-400 text-xs">暂未上传</span></div>
            <el-image v-else :src="d.archUrl" :preview-src-list="[d.archUrl]" fit="contain" class="sd-arch" />
          </div>
        </div>

        <!-- ================= 右栏 ================= -->
        <div class="flex flex-col gap-4">
          <div class="ts-card">
            <div class="ts-card__title">所用数据产品 / 资源<span class="ts-card__sub">产品 {{ d.products?.length || 0 }} · 资源 {{ d.resources?.length || 0 }}</span></div>
            <div v-if="!(d.products?.length || d.resources?.length)" class="empty-tip">未关联数据产品 / 资源</div>
            <div v-else class="flex flex-col gap-2">
              <div v-for="r in d.products || []" :key="'p' + r.objId" class="sd-rel" :class="{ 'is-broken': r.available === false }">
                <div class="sd-rel__name">{{ r.objName || `#${r.objId}` }}<span v-if="r.available === false" class="ts-tag ts-tag--danger ml-2">已失效</span></div>
                <div class="sd-rel__meta">数据产品<template v-if="r.objCode"> · {{ r.objCode }}</template></div>
              </div>
              <div v-for="r in d.resources || []" :key="'r' + r.objId" class="sd-rel" :class="{ 'is-broken': r.available === false }">
                <div class="sd-rel__name">{{ r.objName || `#${r.objId}` }}<span v-if="r.available === false" class="ts-tag ts-tag--danger ml-2">已失效</span></div>
                <div class="sd-rel__meta">数据资源<template v-if="r.objCode"> · {{ r.objCode }}</template></div>
              </div>
            </div>
          </div>
          <div class="ts-card">
            <div class="ts-card__title">落地案例简介</div>
            <div class="sd-text">{{ d.caseDesc || '—' }}</div>
          </div>
          <div class="ts-card">
            <div class="ts-card__title">方案附件<span class="ts-card__sub">{{ d.attachments?.length || 0 }} 个</span></div>
            <div v-if="!d.attachments?.length" class="ts-file-card is-empty">暂无附件</div>
            <div v-else class="flex flex-col gap-2">
              <div v-for="a in d.attachments" :key="a.attachmentId" class="ts-file-card">
                <el-icon class="ts-file-card__icon"><Document /></el-icon>
                <div class="ts-file-card__body">
                  <div class="ts-file-card__name">{{ a.fileName }}</div>
                  <div class="ts-file-card__meta">{{ fmtSize(a.fileSize) }}</div>
                </div>
                <div class="ts-file-card__ops">
                  <el-link type="primary" :underline="false" class="link file-dl" @click="downloadFile(a)">下载</el-link>
                  <el-link v-if="a.url" :href="a.url" target="_blank" rel="noopener" :underline="false">预览</el-link>
                </div>
              </div>
            </div>
          </div>
          <div class="ts-card">
            <div class="ts-card__title">时间信息</div>
            <div class="ts-desc ts-desc--cols-1">
              <div class="ts-desc__item"><div class="ts-desc__label">发布时间</div><div class="ts-desc__value">{{ fmtTime(d.publishTime) }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">创建时间</div><div class="ts-desc__value">{{ fmtTime(d.createTime) }}</div></div>
              <div class="ts-desc__item"><div class="ts-desc__label">更新时间</div><div class="ts-desc__value">{{ fmtTime(d.updateTime) }}</div></div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { Document } from '@element-plus/icons-vue';
import { getSolution, offlineSolution, publishSolution, removeSolution } from '@sx2a/api/trustspace/reslib';
import type { TsSolutionVo } from '@sx2a/api/trustspace/reslib/types';
import { industryOf, pillClass } from '@sx2a/enums/trustspace';
import { fmtTime } from '@sx2a/utils/trustspace/format';
import { useConfirmAction } from '@sx2a/hooks/trustspace';

const props = defineProps<{ solutionId?: number | string }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'changed'): void; (e: 'edit', id: number | string): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_solution_status } = toRefs<any>(sx2aUseDict('ts_solution_status'));
const dictLabel = (dict: any[], v?: string | null) => dict?.find((x) => x.value === v)?.label ?? v ?? '—';
const { run } = useConfirmAction();

const loading = ref(false);
const d = ref<TsSolutionVo>();

const load = async () => {
  if (!props.solutionId) return;
  loading.value = true;
  try {
    d.value = (await getSolution(props.solutionId)).data;
  } finally {
    loading.value = false;
  }
};
watch(() => props.solutionId, () => load(), { immediate: true });
defineExpose({ reload: load });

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
  () => { emit('changed'); emit('back'); }
);
</script>

<style lang="scss" scoped>
.solution-detail { display: flex; flex-direction: column; gap: 16px; }
.sd-text { font-size: 13px; line-height: 1.8; color: var(--el-text-color-regular); white-space: pre-wrap; word-break: break-word; }
.rich { line-height: 1.8; color: var(--el-text-color-regular); font-size: 13px; :deep(img) { max-width: 100%; } }
.sd-arch { width: 100%; max-height: 360px; display: block; :deep(img) { max-height: 360px; object-fit: contain; } border: 1px solid var(--el-border-color-lighter); border-radius: 4px; background: var(--el-fill-color-lighter);
  &--empty { min-height: 120px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border-style: dashed; }
}
.sd-rel { border: 1px solid var(--el-border-color-lighter); border-radius: 4px; padding: 10px 12px; background: var(--el-fill-color-lighter);
  &__name { font-size: 13px; font-weight: 600; color: var(--el-text-color-primary); }
  &__meta { font-size: 12px; color: var(--el-text-color-secondary); margin-top: 2px; }
  &.is-broken { background: var(--el-color-danger-light-9); border-color: var(--el-color-danger-light-7); .sd-rel__name { color: var(--el-text-color-secondary); text-decoration: line-through; } }
}
</style>
