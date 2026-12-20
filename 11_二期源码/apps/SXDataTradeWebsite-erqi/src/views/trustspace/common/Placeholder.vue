<!--
  标题：      Placeholder.vue
  功能：      页面占位（Worker 尚未交付的页面 / 后端菜单指向的视图文件不存在时的兜底）
  说明：      由 permission store 的 loadView 在找不到视图文件时自动使用；展示当前路由与应创建的文件路径，便于 Worker 对号入座。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-11
-->
<template>
  <div class="p-4">
    <el-card shadow="never">
      <el-result icon="info" :title="(route.meta.title as string) || '页面建设中'" sub-title="该页面尚未交付，以下信息供开发对号入座">
        <template #extra>
          <el-descriptions :column="1" border size="small" class="w-full">
            <el-descriptions-item label="当前路由">{{ route.fullPath }}</el-descriptions-item>
            <el-descriptions-item label="应创建视图">src/views/{{ expectedView }}.vue</el-descriptions-item>
          </el-descriptions>
        </template>
      </el-result>
    </el-card>
  </div>
</template>

<script setup lang="ts">
const route = useRoute();
const expectedView = computed(() => (route.meta.component as string) || route.path.replace(/^\//, ''));
</script>
