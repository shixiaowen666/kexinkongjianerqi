<!--
  标题：      spacePortal/news/detail.vue
  功能：      门户新闻详情（F-3）：标题 / 来源·作者·发布时间·阅读量 / 封面 / 正文（v-html，后端已 sanitize）/「返回列表」；右侧「更多资讯」（/news/top）
  说明：      数据来源 GET /trustspace/portal/{slug}/news/{id}（匿名；后端阅读量 +1 并写 visit log，前端不再调用 visit）；document.title 为新闻标题。
              版式参照 demand/detail.vue（面包屑 → 1fr + 300 双栏卡）；正文排版无积木 → 局部 class .news-content + TODO(UI)。
  当前版本：   1.0
  创建信息：   AI研发（W2） 2026-12-13
  修改记录：   2026-12-13 AI研发（W2）R7 F-3 新建
-->
<template>
  <div v-loading="loading" class="sp-nd">
    <portal-error v-if="error" :msg="error.msg" :slug="slug" />
    <template v-else-if="d">
      <div class="sp-nd__crumb">
        <router-link :to="to('home')">首页</router-link> / <router-link :to="to('news')">新闻中心</router-link> / <span>{{ d.title }}</span>
        <!-- R8-D（UA-50）：返回入口放面包屑行右侧，不再孤立在正文下方 -->
        <a class="sp-nd__back" @click="$router.push(to('news'))"><el-icon><arrow-left /></el-icon>返回列表</a>
      </div>
      <div class="sp-nd__card">
        <article class="sp-nd__main">
          <div class="sp-nd__tags">
            <span v-if="d.topFlag === '1'" class="sp-tag sp-tag--orange">置顶</span>
            <span class="sp-tag sp-tag--grey">空间资讯</span>
          </div>
          <h1 class="sp-nd__title">{{ d.title }}</h1>
          <div class="sp-nd__meta">
            <span v-if="d.source">来源：{{ d.source }}</span>
            <span v-if="d.author">作者：{{ d.author }}</span>
            <span>发布时间：{{ fmtTime(d.publishTime) }}</span>
            <span class="sp-nd__read"><el-icon><view /></el-icon>{{ fmtCount(d.readCount) }} 阅读</span>
          </div>
          <div v-if="d.summary" class="sp-nd__summary">{{ d.summary }}</div>
          <div v-if="d.coverUrl" class="sp-nd__cover"><img :src="d.coverUrl" :alt="d.title" /></div>
          <!-- 正文：后端 TsSpaceNewsService 已做 HTML sanitize，前端直出 -->
          <div class="news-content" v-html="contentHtml"></div>
        </article>
        <aside class="sp-nd__side">
          <div class="side-box">
            <div class="side-box__title">更多资讯</div>
            <ul v-if="more.length" class="side-box__list">
              <li v-for="t in more" :key="t.newsId" class="side-box__item" @click="go(`news/${t.newsId}`)">
                <div class="side-box__name">{{ t.title }}</div>
                <div class="side-box__date">{{ fmtDate(t.publishTime) }}</div>
              </li>
            </ul>
            <div v-else class="side-box__hint">暂无其他资讯</div>
          </div>
          <el-button size="large" class="sp-btn-primary sp-nd__btn" @click="$router.push(to('news'))">浏览全部资讯</el-button>
        </aside>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { getPortalNews, getPortalNewsTop } from '@sx2b/api/trustspace/portal';
import type { PortalNewsVo } from '@sx2b/api/trustspace/portal/types';
import { fmtCount, fmtDate, fmtTime } from '@sx2b/utils/trustspace/format';
import { usePortal } from '../components/usePortal';
import PortalError from '../components/PortalError.vue';

// R8-D（UA-50）：正文首段若与标题相同（编辑器导入常见）则去掉，避免「摘要块 + 重复标题」
const contentHtml = computed(() => {
  const html = d.value?.content || '';
  const title = (d.value?.title || '').trim();
  if (!title) return html;
  return html.replace(/^\s*<(h[1-6]|p|strong|b)[^>]*>\s*(?:<(?:strong|b)[^>]*>)?\s*([^<]+?)\s*(?:<\/(?:strong|b)>)?\s*<\/\1>/i, (m0, _t, text) => (text.trim() === title ? '' : m0));
});
const { slug, to, go, route, loading, error, load, setTitle } = usePortal();
const d = ref<PortalNewsVo>();
const tops = ref<PortalNewsVo[]>([]);
/** 右侧「更多资讯」：置顶 / 最新里去掉当前这条 */
const more = computed(() => tops.value.filter((t) => String(t.newsId) !== String(d.value?.newsId)).slice(0, 5));

const fetch = () =>
  load(async () => {
    d.value = (await getPortalNews(slug.value, String(route.params.id))).data;
    setTitle(d.value?.title);
    try {
      tops.value = (await getPortalNewsTop(slug.value, 6)).data || [];
    } catch {
      tops.value = [];
    }
  }, '该资讯不存在或已下线');
watch(() => [slug.value, route.params.id], fetch, { immediate: true });
</script>

<style lang="scss" scoped>
.sp-nd {
  max-width: 1200px; margin: 0 auto 48px; padding: 0 24px; min-height: 60vh;
  &__crumb { display: flex; align-items: center; gap: 6px; padding: 16px 0; font-size: 13px; color: var(--sp-text-secondary); .sp-nd__back { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; color: var(--sp-text-regular); cursor: pointer; &:hover { color: var(--sp-brand); } } a { color: var(--sp-text-secondary); text-decoration: none; &:hover { color: var(--sp-brand); } } span { color: var(--sp-text); } }
  &__card { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 24px; padding: 28px; background: var(--sp-card-bg); border-radius: 12px; border: 1px solid var(--sp-border-light); }
  &__main { min-width: 0; }
  &__tags { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
  &__title { margin: 0 0 14px; font-size: 26px; font-weight: 600; line-height: 1.4; color: var(--sp-text); }
  &__meta { display: flex; flex-wrap: wrap; gap: 6px 20px; padding-bottom: 16px; margin-bottom: 18px; border-bottom: 1px solid var(--sp-border-light); font-size: 13px; color: var(--sp-text-secondary); }
  &__read { display: inline-flex; align-items: center; gap: 4px; }
  &__summary { padding: 12px 16px; margin-bottom: 18px; border-radius: 8px; background: var(--sp-brand-light); color: var(--sp-text-regular); font-size: 14px; line-height: 1.8; }
  &__cover { margin-bottom: 18px; border-radius: 8px; overflow: hidden; img { display: block; width: 100%; max-height: 420px; object-fit: cover; } }
  &__side { display: flex; flex-direction: column; gap: 12px; }
  &__btn.el-button { width: 100%; margin-left: 0; }
}
/* TODO(UI)：富文本正文排版无 sp-* 积木，局部实现；建议架构师收进 portal-page.scss 作 sp-rich-text */
.news-content {
  font-size: 15px; line-height: 1.9; color: var(--sp-text-regular); word-break: break-word;
  :deep(p) { margin: 0 0 1em; }
  :deep(h1), :deep(h2), :deep(h3), :deep(h4) { margin: 1.2em 0 0.6em; color: var(--sp-text); font-weight: 600; line-height: 1.4; }
  :deep(h1) { font-size: 22px; } :deep(h2) { font-size: 20px; } :deep(h3) { font-size: 18px; } :deep(h4) { font-size: 16px; }
  :deep(img) { max-width: 100%; height: auto; border-radius: 8px; margin: 8px 0; }
  :deep(blockquote) { margin: 1em 0; padding: 8px 16px; border-left: 3px solid var(--sp-brand); background: var(--sp-brand-lighter); color: var(--sp-text-regular); }
  :deep(ul), :deep(ol) { padding-left: 1.6em; margin: 0 0 1em; }
  :deep(table) { width: 100%; border-collapse: collapse; margin: 1em 0; font-size: 14px; }
  :deep(th), :deep(td) { padding: 8px 12px; border: 1px solid var(--sp-border-light); }
  :deep(th) { background: var(--sp-page-bg); color: var(--sp-text); }
  :deep(a) { color: var(--sp-brand); }
  :deep(strong) { color: var(--sp-text); }
}
.side-box { padding: 18px; border-radius: 12px; border: 1px solid var(--sp-border-light); background: var(--sp-page-bg);
  &__title { font-size: 15px; font-weight: 600; color: var(--sp-text); margin-bottom: 10px; }
  &__list { list-style: none; margin: 0; padding: 0; }
  &__item { padding: 8px 0; border-bottom: 1px dashed var(--sp-border-light); cursor: pointer; &:last-child { border-bottom: 0; } &:hover .side-box__name { color: var(--sp-brand); } }
  &__name { font-size: 14px; line-height: 1.5; color: var(--sp-text); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  &__date { margin-top: 2px; font-size: 12px; color: var(--sp-text-secondary); }
  &__hint { font-size: 12px; color: var(--sp-text-secondary); } }
@media (max-width: 1024px) { .sp-nd__card { grid-template-columns: 1fr; } }
@media (max-width: 768px) { .sp-nd { padding: 0 16px; } .sp-nd__card { padding: 16px; } .sp-nd__title { font-size: 20px; } }
</style>
