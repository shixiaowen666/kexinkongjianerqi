<template>
  <el-breadcrumb class="app-breadcrumb" separator="/">
    <el-breadcrumb-item v-for="(item, index) in levelList" :key="item.path">
        <span
          v-if="item.redirect === 'noRedirect' || index === levelList.length - 1"
          class="no-redirect"
          :class="{ 'is-last': levelList.length > 1 && index === levelList.length - 1 }"
        >
          <!-- 改动：最后一级根据mode参数切换文字 -->
          {{ getFinalTitle(item.meta?.title, index) }}
        </span>
        <a v-else @click.prevent="handleLink(item)">
          {{ item.meta?.parentTitle }}<span v-if="item.meta.parentTitle" class="line"> /</span> {{ item.meta?.title }}
        </a>
    </el-breadcrumb-item>
  </el-breadcrumb>
</template>

<script setup lang="ts">
import { ref, watchEffect, onMounted } from 'vue';
import { useRoute, useRouter, RouteLocationMatched } from 'vue-router';

const route = useRoute();
const router = useRouter();
const levelList = ref<RouteLocationMatched[]>([]);

const getBreadcrumb = () => {
  levelList.value = route.matched.filter((item) => item.meta?.title && item.meta.breadcrumb !== false);
};

const handleLink = (item: RouteLocationMatched) => {
  const { redirect, path } = item;
  redirect ? router.push(redirect) : router.push(path);
};

// 新增方法：判断是否是审核模式，替换末尾标题
const getFinalTitle = (originTitle: string | undefined, index: number) => {
  if (index !== levelList.value.length - 1 || !originTitle) return originTitle;

  const title = String(route.query.title || originTitle);
  // 统一转字符串，避免数组判断失效
  const mode = String(route.query.mode ?? '');
  if (mode === 'approve') {
    return title.replace(/(详情|详细信息)$/, '审核');
  }
  if (mode === 'edit') {
    if (/^新建/.test(title)) {
      return title.replace(/^新建/, '编辑');
    }
    return title.replace(/(详情|详细信息)$/, '编辑');
  }
  return title;
};

watchEffect(() => {
  if (route.path.startsWith('/redirect/')) return;
  getBreadcrumb();
});

onMounted(() => {
  getBreadcrumb();
});
</script>

<style lang="scss" scoped>
.app-breadcrumb.el-breadcrumb {
  display: inline-block;
  font-size: 14px;
  margin: 0;
  margin-top: 6px;

  .no-redirect {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 14px;
    color: #999999;
    line-height: 21px;
    text-align: left;
    font-style: normal;
    text-transform: none;
    cursor: text;
  }

  .no-redirect.is-last {
    color: #333333;
  }
}
a {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 14px;
  color: #999999;
  line-height: 21px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  cursor: pointer;
}
.line {
  margin: 0 5px;
  font-weight: 600;
}
</style>
