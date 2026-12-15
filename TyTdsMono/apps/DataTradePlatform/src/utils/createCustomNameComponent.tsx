/**
 * 后台返回的路由动态生成name 解决缓存问题
 * 感谢 @fourteendp
 * 详见 https://github.com/vbenjs/vue-vben-admin/issues/3927
 *
 * 扩展：keep-alive 激活时自动触发列表 load（详情返回保留页码并刷新数据）
 */
import type { ComponentInternalInstance } from 'vue';
import { Component, defineComponent, h, nextTick, onActivated, shallowRef } from 'vue';

/** 包装器配置项 */
interface Options {
  /** 与路由 name 一致，keep-alive include 依赖此值 */
  name?: string;
}

/**
 * 列表页 setup 中常见的数据加载方法名（按优先级匹配，先匹配先调用）
 * handleQuery 排在纯加载方法之后，避免误触发「重置到第 1 页」
 */
const LIST_LOAD_KEYS = [
  'loadTableData',
  'getList',
  'loadList',
  'fetchList',
  'getTableData',
  'fetchOrderList',
  'fetchData',
  'handleQuery',
  'getTableList',
  'loadData',
  'loadIdentity',
  'queryTable'
];

/**
 * keep-alive 激活时，按 LIST_LOAD_KEYS 顺序查找并调用列表加载函数
 * @param inst 内层页面组件实例（script setup 的 setupState 挂载在此）
 */
const reloadList = async (inst: ComponentInternalInstance | null) => {
  const state = (inst as { setupState?: Record<string, unknown> } | null)?.setupState;
  if (!state) return;
  for (const key of LIST_LOAD_KEYS) {
    const fn = state[key];
    if (typeof fn === 'function') {
      await fn();
      return;
    }
  }
};

/**
 * 创建带自定义 name 的异步路由组件包装器
 * @param loader 原页面组件的 dynamic import
 * @param options.name 路由 name，须与后台菜单 / cachedViews 一致
 * @returns 供 vue-router component 使用的异步组件工厂
 */
export function createCustomNameComponent(loader: () => Promise<any>, options: Options = {}): () => Promise<Component> {
  const { name } = options;
  let component: Component | null = null;

  /** 懒加载内层页面组件（仅首次） */
  const load = async () => {
    try {
      const { default: loadedComponent } = await loader();
      component = loadedComponent;
    } catch (error) {
      console.error(`Cannot resolve component ${name}, error:`, error);
    }
  };

  return async () => {
    if (!component) {
      await load();
    }

    return Promise.resolve(
      defineComponent({
        name,
        setup() {
          /** 内层真实页面组件实例，用于读取 setupState 中的加载方法 */
          const inner = shallowRef<ComponentInternalInstance | null>(null);
          /** 跳过首次 onActivated，避免与 onMounted 重复请求 */
          let firstActivated = true;

          onActivated(async () => {
            if (firstActivated) {
              firstActivated = false;
              return;
            }
            await nextTick();
            await reloadList(inner.value);
          });

          return () =>
            h(component as Component, {
              onVnodeMounted: (vnode) => {
                inner.value = vnode.component ?? null;
              },
              onVnodeUnmounted: () => {
                inner.value = null;
              }
            });
        }
      })
    );
  };
}
