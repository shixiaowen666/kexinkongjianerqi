<!--
  标题：      spacePortal/news/index.vue
  功能：      子空间门户 · 新闻中心（F-3 / Q-F3 第 7 栏）：搜索卡 + 结果条 + 新闻列表卡（封面缩略 / 标题 / 摘要 / 来源·作者·日期·阅读量；置顶角标）+ 分页；右侧「置顶资讯」侧栏
  说明：      数据来源 GET /trustspace/portal/{slug}/news（匿名，仅 PUBLISHED，置顶优先）与 /news/top（侧栏）；点击进入 /space/:code/news/:id。
              无独立设计稿 → 复用需求大厅版式（数据市场-需求大厅.png 的页头 / 搜索卡 / 结果条 / 分页）；主列 + 右侧栏为局部 class（TODO(UI)）。
              保留 .list__search input / .list__total b / .el-pagination 供 e2e_w2_portal.py。
  当前版本：   1.0
  创建信息：   AI研发（W2） 2026-12-13
  修改记录：   2026-12-13 AI研发（W2）R7 F-3 新建
-->
<template>
  <div class="sp-news sp-container">
    <h1 class="sp-page-title">新闻中心 <span class="sp-page-title__sub">{{ space?.spaceName || '可信数据空间' }} · 空间动态、政策解读与生态活动资讯</span></h1>

    <!-- TODO(UI)：主列 + 右侧栏（1fr + 300）布局无 sp-* 积木，局部实现；建议架构师增加 sp-list-layout--aside-right -->
    <div class="news-layout">
      <main class="list">
        <div class="sp-search-card">
          <div class="sp-search list__search">
            <el-icon class="sp-search__icon"><search /></el-icon>
            <span class="sp-search__label">搜索资讯：</span>
            <el-input v-model="query.keyword" placeholder="新闻标题或摘要关键词" clearable maxlength="50" @keyup.enter="search" @clear="search" />
            <el-button class="sp-search__btn" @click="search"><el-icon class="mr-1"><promotion /></el-icon>搜索</el-button>
          </div>
        </div>

        <div class="sp-result-bar">
          <span class="sp-result-bar__total list__total">共找到 <b>{{ total }}</b> 条资讯</span>
        </div>

        <div v-loading="loading" class="list__wrap">
          <portal-error v-if="error" :msg="error.msg" :slug="slug" />
          <template v-else-if="rows.length">
            <article v-for="n in rows" :key="n.newsId" class="ncard" :class="{ 'is-top': n.topFlag === '1' }" @click="go(`news/${n.newsId}`)">
              <div class="ncard__cover">
                <img v-if="n.coverUrl" :src="n.coverUrl" :alt="n.title" />
                <div v-else class="ncard__cover-ph"><el-icon :size="26"><document /></el-icon></div>
              </div>
              <div class="ncard__body">
                <h3 class="ncard__title">
                  <span v-if="n.topFlag === '1'" class="sp-tag sp-tag--orange ncard__top">置顶</span>
                  {{ n.title }}
                </h3>
                <p class="ncard__summary">{{ n.summary || '—' }}</p>
                <div class="ncard__meta">
                  <span v-if="n.source">{{ n.source }}</span>
                  <span v-if="n.author">{{ n.author }}</span>
                  <span>{{ fmtDate(n.publishTime) }}</span>
                  <span class="ncard__read"><el-icon><view /></el-icon>{{ fmtCount(n.readCount) }}</span>
                </div>
              </div>
            </article>
          </template>
          <div v-else-if="!loading" class="sp-empty empty-tip">暂无资讯{{ query.keyword ? '，试试其他关键词' : '' }}</div>
        </div>
        <div v-if="total > pageSize" class="sp-pagination">
          <el-pagination v-model:current-page="pageNum" :page-size="pageSize" :total="total" layout="prev, pager, next, jumper" background @current-change="fetch()" />
        </div>
      </main>

      <!-- R8-D（UA-49）：仅 3 条新闻时置顶栏与列表完全重复 → 隐藏 -->
      <aside v-if="tops.length && !topsDuplicateList" class="sp-card news-side">
        <div class="sp-card__title">置顶资讯</div>
        <ul class="news-side__list">
          <li v-for="(t, i) in tops" :key="t.newsId" class="news-side__item" @click="go(`news/${t.newsId}`)">
            <b class="news-side__idx" :class="{ 'is-hot': i < 3 }">{{ i + 1 }}</b>
            <div class="news-side__main">
              <div class="news-side__title">{{ t.title }}</div>
              <div class="news-side__date">{{ fmtDate(t.publishTime) }} · {{ fmtCount(t.readCount) }} 阅读</div>
            </div>
          </li>
        </ul>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { getPortalNewsTop, listPortalNews } from '@sx2b/api/trustspace/portal';
import type { PortalNewsVo } from '@sx2b/api/trustspace/portal/types';
import { fmtCount, fmtDate } from '@sx2b/utils/trustspace/format';
import { usePortal } from '../components/usePortal';
import PortalError from '../components/PortalError.vue';

const { slug, space, go, loading, error, load } = usePortal();
const pageSize = 10;
const pageNum = ref(1);
const total = ref(0);
const rows = ref<PortalNewsVo[]>([]);
const tops = ref<PortalNewsVo[]>([]);
const topsDuplicateList = computed(() => rows.value.length <= tops.value.length && tops.value.every((t) => rows.value.some((r) => r.newsId === t.newsId)));
const query = reactive({ keyword: '' });

const fetch = () =>
  load(async () => {
    const res = await listPortalNews(slug.value, { keyword: query.keyword, pageNum: pageNum.value, pageSize });
    rows.value = res.rows || [];
    total.value = res.total || 0;
  });
const fetchTop = async () => {
  try {
    tops.value = (await getPortalNewsTop(slug.value, 5)).data || [];
  } catch {
    tops.value = [];
  }
};
const search = () => {
  pageNum.value = 1;
  fetch();
};
watch(
  slug,
  () => {
    search();
    fetchTop();
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
/* TODO(UI)：主列 + 右侧栏布局与新闻列表卡（横向封面卡）无 sp-* 积木，局部实现；建议收进 portal-page.scss（sp-list-layout--aside-right / sp-news-card） */
.news-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 24px;
  align-items: start;
  padding-bottom: 56px;
}
.list__wrap {
  min-height: 320px;
}
.ncard {
  display: flex;
  gap: 18px;
  padding: 18px;
  margin-bottom: 14px;
  background: var(--sp-card-bg);
  border: 1px solid var(--sp-border-light);
  border-radius: 12px;
  cursor: pointer;
  transition: border-color 0.2s, transform 0.2s;
  &:hover {
    border-color: var(--sp-brand-light);
    transform: translateY(-2px);
    .ncard__title { color: var(--sp-brand); }
  }
  &.is-top { border-color: var(--sp-recommend-border); }
  &__cover {
    flex: 0 0 120px;
    width: 120px;
    height: 80px;
    border-radius: 8px;
    overflow: hidden;
    background: var(--sp-brand-lighter);
    img { width: 100%; height: 100%; object-fit: cover; display: block; }
  }
  &__cover-ph { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--sp-brand); opacity: 0.6; }
  &__body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  &__title {
    margin: 0 0 8px;
    font-size: 18px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--sp-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color 0.2s;
  }
  &__top { margin-right: 8px; vertical-align: 2px; }
  &__summary {
    margin: 0;
    font-size: 14px;
    line-height: 1.7;
    color: var(--sp-text-regular);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  &__meta {
    margin-top: auto;
    padding-top: 10px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
    font-size: 12px;
    color: var(--sp-text-secondary);
  }
  &__read { display: inline-flex; align-items: center; gap: 4px; }
}
.news-side {
  position: sticky;
  top: calc(var(--sp-header-height, 70px) + 16px);
  &__list { list-style: none; margin: 0; padding: 0; }
  &__item {
    display: flex;
    gap: 10px;
    padding: 10px 0;
    border-bottom: 1px dashed var(--sp-border-light);
    cursor: pointer;
    &:last-child { border-bottom: 0; }
    &:hover .news-side__title { color: var(--sp-brand); }
  }
  &__idx {
    flex: 0 0 20px;
    height: 20px;
    line-height: 20px;
    text-align: center;
    border-radius: 4px;
    font-size: 12px;
    background: var(--sp-tag-grey-bg);
    color: var(--sp-text-secondary);
    &.is-hot { background: var(--sp-brand); color: var(--sp-card-bg); }
  }
  &__main { min-width: 0; }
  &__title {
    font-size: 14px;
    line-height: 1.5;
    color: var(--sp-text);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  &__date { margin-top: 4px; font-size: 12px; color: var(--sp-text-secondary); }
}
@media (max-width: 1024px) {
  .news-layout { grid-template-columns: 1fr; }
  .news-side { position: static; }
}
@media (max-width: 768px) {
  .ncard { gap: 12px; padding: 12px; &__cover { flex-basis: 96px; width: 96px; height: 64px; } &__title { font-size: 16px; white-space: normal; } }
}
</style>
