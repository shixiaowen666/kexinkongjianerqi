<template>
  <section class="portal-text-page" v-loading="loading">
    <h1 class="portal-text-page__title">{{ title }}</h1>
    <div v-if="content" class="portal-text-page__content ql-editor" v-html="content" />
    <p v-else-if="!loading" class="portal-text-page__empty">暂无内容</p>
  </section>
</template>

<script lang="ts" setup name="PortalWebsiteContentPage">
import '@vueup/vue-quill/dist/vue-quill.snow.css';
import { downloadWebsiteContent, type WebsiteContentType } from '@/api/dataProperty/website';
import { normalizeHtmlContent } from '@/utils/htmlContent';

const props = defineProps<{
  title: string;
  type: WebsiteContentType;
}>();

const loading = ref(false);
const content = ref('');

const parseDownloadContent = (rawContent: unknown) => {
  if (typeof rawContent !== 'string' || !rawContent.trim()) {
    return '';
  }

  const trimmed = rawContent.trim();
  // 无内容或接口错误时可能返回 JSON
  if (trimmed.startsWith('{') && trimmed.includes('"code"')) {
    return '';
  }

  return normalizeHtmlContent(rawContent);
};

const loadContent = async () => {
  loading.value = true;
  try {
    const raw = await downloadWebsiteContent(props.type);
    content.value = parseDownloadContent(raw);
  } catch {
    content.value = '';
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadContent();
});
</script>

<style lang="scss" scoped>
.portal-text-page {
  box-sizing: border-box;
  min-height: calc(100vh - 70px);
  padding: 64px 8% 120px;
  background: #f5f7fb;
}

.portal-text-page__title {
  margin: 0 0 46px;
  color: #000000;
  font-size: 36px;
  font-weight: 500;
  line-height: 42px;
  text-align: center;
}

.portal-text-page__content {
  font-weight: normal;
  font-size: 16px;
  color: #262626;
  line-height: 21px;
  text-align: left;
}

.portal-text-page__content :deep(p) {
  margin: 0 0 22px;
}

.portal-text-page__content :deep(ul),
.portal-text-page__content :deep(ol) {
  margin: 0 0 22px;
  padding-left: 1.5em;
}

.portal-text-page__content :deep(h1),
.portal-text-page__content :deep(h2),
.portal-text-page__content :deep(h3),
.portal-text-page__content :deep(h4),
.portal-text-page__content :deep(h5),
.portal-text-page__content :deep(h6) {
  margin: 0 0 16px;
  color: #262626;
  font-weight: 500;
}

.portal-text-page__content :deep(img) {
  max-width: 100%;
}

.portal-text-page__content :deep(a) {
  color: #177fff;
}

.portal-text-page__empty {
  margin: 0;
  color: #8c8c8c;
  font-size: 16px;
  line-height: 21px;
  text-align: center;
}

@media (max-width: 768px) {
  .portal-text-page {
    padding: 42px 18px 72px;
  }

  .portal-text-page__title {
    margin-bottom: 32px;
    font-size: 26px;
  }
}
</style>
