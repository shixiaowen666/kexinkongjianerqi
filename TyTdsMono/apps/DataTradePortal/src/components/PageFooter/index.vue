<!--
  标题：      PageFooter/index.vue
  功能：      门户页面通用底部导航
  说明：      应用于各模块页面底部，高度 40px
  当前版本：   1.0
  开发信息：   Created by 郭旭东 2026-06-25
  修改记录：
  修改人：       郭旭东
    -  2026-06-25：[创建文件]
-->
<template>
  <footer class="page-footer">
    <nav class="page-footer__nav">
      <a
        v-for="item in links"
        :key="item.key"
        class="page-footer__link"
        :href="item.href || 'javascript:;'"
        @click="handleLinkClick(item, $event)"
      >
        {{ item.label }}
      </a>
    </nav>
    <p class="page-footer__hint">{{ hint }}</p>
  </footer>
</template>

<script setup lang="ts">
export interface PageFooterLink {
  key: string;
  label: string;
  href?: string;
  route?: string;
}

const props = withDefaults(
  defineProps<{
    links?: PageFooterLink[];
    hint?: string;
  }>(),
  {
    links: () => [
      { key: 'about', label: '关于我们' },
      { key: 'process', label: '交易流程' },
      { key: 'price', label: '价格说明' },
      { key: 'agreement', label: '用户协议' },
      { key: 'docs', label: '文档' }
    ],
    hint: '请务必查看我们的使用条款和隐私政策'
  }
);

const router = useRouter();

const handleLinkClick = (item: PageFooterLink, event: MouseEvent) => {
  if (item.route) {
    event.preventDefault();
    router.push(item.route);
  }
};
</script>

<style lang="scss" scoped>
.page-footer {
  flex-shrink: 0;
  width: 100%;
  height: 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  background: #333333;
}

.page-footer__nav {
  display: flex;
  align-items: center;
  gap: 46px;
}

.page-footer__link {
  font-size: 7px;
  font-weight: 400;
  line-height: 1;
  color: #ffffff;
  text-decoration: none;
  cursor: pointer;
  white-space: nowrap;

  &:hover {
    opacity: 0.85;
  }
}

.page-footer__hint {
  margin: 7px 0 3.5px;
  font-size: 7px;
  font-weight: 400;
  line-height: 1;
  color: #999999;
  white-space: nowrap;
}
</style>
