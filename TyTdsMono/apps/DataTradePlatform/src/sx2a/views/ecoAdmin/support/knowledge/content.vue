<!--
  标题：      ecoAdmin/support/knowledge/content.vue
  功能：      知识正文区块（元信息行 + 富文本 + 附件），被 detail.vue 的弹窗态与路由页态共用
  说明：      富文本过滤 script / iframe / on* 后 v-html；附件下载按钮权限 ts:knowledge:download。
              【阶段 2 UI】按墨刀 087_P09-政策法规详情二级页：元信息 13px 灰一行（分类 ts-tag / 来源 / 发布 / 更新 / 阅读）→ 摘要 ts-tip-bar → 正文 → 附件列表；
              el-descriptions 去掉；颜色全部走 var(--el-*)。
  当前版本：   3.1
  创建信息：   AI研发（W4） 2026-12-12
  修改记录：
    - 2026-12-13：UI 改版 R6
    - 2026-12-13：R7 积木回收：附件 → ts-file-card
-->
<template>
  <div class="k-content">
    <div class="k-meta">
      <span class="ts-tag ts-tag--grey">{{ d.columnName }}</span>
      <span v-for="t in tags" :key="t" class="ts-tag">{{ t }}</span>
      <span class="k-meta__sep" />
      <span v-if="d.source">来源：{{ d.source }}</span>
      <span>发布：{{ d.effectiveDate || fmtTime(d.createTime, '{y}-{m}-{d}') }}</span>
      <span v-if="d.updateTime">更新：{{ fmtTime(d.updateTime, '{y}-{m}-{d}') }}</span>
      <span>阅读：{{ d.readCount || 0 }}</span>
      <span v-if="d.createByName">发布人：{{ d.createByName }}</span>
    </div>
    <div v-if="d.summary" class="ts-tip-bar ts-tip-bar--plain k-summary">{{ d.summary }}</div>
    <div class="rich" v-html="safeHtml(d.content)" />
    <div v-if="d.attachments?.length" class="k-files">
      <div class="ts-section-title">附件（{{ d.attachments.length }}）</div>
      <!-- 积木 v3.1：ts-file-card -->
      <div class="files">
        <div v-for="a in d.attachments" :key="a.attachmentId" class="ts-file-card">
          <el-icon class="ts-file-card__icon"><Document /></el-icon>
          <div class="ts-file-card__body">
            <div class="ts-file-card__name">{{ a.fileName }}</div>
            <div class="ts-file-card__meta">{{ a.fileSize ? fmtSize(a.fileSize) : '知识附件' }}</div>
          </div>
          <div class="ts-file-card__ops"><a v-if="a.url" v-hasPermi="['ts:knowledge:download']" :href="a.url" target="_blank" rel="noopener" class="ts-link">下载</a></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="KnowledgeContent">
import type { TsKnowledgeVo } from '@sx2a/api/trustspace/knowledge/types';
import { fmtTime } from '@sx2a/utils/trustspace/format';

const props = defineProps<{ d: TsKnowledgeVo }>();
const tags = computed(() => (props.d.tags || '').split(/[,，;；\s]+/).filter(Boolean));
const fmtSize = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const safeHtml = (html?: string) =>
  (html || '').replace(/<\s*(script|iframe|object|embed|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '').replace(/javascript:/gi, '');
</script>

<style lang="scss" scoped>
.k-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; font-size: 13px; color: var(--el-text-color-secondary); margin-bottom: 12px; }
.k-meta__sep { width: 1px; height: 14px; background: var(--el-border-color); }
.k-summary { margin-bottom: 16px; line-height: 1.8; }
.rich {
  line-height: 1.9; color: var(--el-text-color-primary); word-break: break-word; font-size: 14px;
  :deep(img) { max-width: 100%; }
  :deep(h2) { font-size: 17px; margin: 16px 0 8px; font-weight: 600; }
  :deep(h3) { font-size: 15px; margin: 12px 0 6px; font-weight: 600; }
  :deep(p) { margin: 6px 0; }
  :deep(table) { border-collapse: collapse; td, th { border: 1px solid var(--el-border-color-lighter); padding: 4px 8px; } }
}
.k-files { margin-top: 20px; }
// R7 积木回收：附件行 → ts-file-card（本地 li 样式已删）
.files { display: flex; flex-direction: column; gap: 8px; }
</style>
