/**
 * 标题：         useHeroParticles.ts
 * 功能：         首屏 GPU 粒子的 Vue 生命周期封装（加载 three / Logo 掩码 / 粒子脚本）
 * 说明：         效果图粒子脚本为副作用型 IIFE，依赖全局 window.THREE / window.LOGO_MASK 与
 *                DOM 中 id=hm、id=hmCanvas 的容器，并对外暴露 window.HOME.show(on/off)。
 *                这里用「模块级持久 DOM 节点」策略：组件每次挂载只是把同一个 hm 节点
 *                移动到新容器，避免路由往返后脚本持有的旧 canvas 引用失效。
 * 当前版本：     1.0
 * 创建人：       沈鑫
 * 创建信息：     Created by 沈鑫 on 2026-12-03
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-03：创建：首页深紫改版首屏粒子生命周期封装；修正 DOM 容器先于粒子脚本加载的初始化顺序
 */
import { onBeforeUnmount, onMounted, type Ref } from 'vue';

/** 全局脚本暴露的粒子控制接口（脚本内 show 负责初始化 WebGL / 启停渲染） */
interface HomeParticleApi {
  show: (on: boolean) => void;
}

declare global {
  interface Window {
    THREE?: unknown;
    LOGO_MASK?: unknown;
    HOME?: HomeParticleApi;
  }
}

/** 模块级唯一容器：canvas 节点身份在组件重新挂载后保持不变 */
let particleHost: HTMLDivElement | null = null;

/**
 * 创建（或复用）粒子容器
 * 返回值：带 id=hm 的宿主 div，其内为 id=hmCanvas 的画布
 */
function ensureHost(): HTMLDivElement {
  if (particleHost) return particleHost;
  const host = document.createElement('div');
  host.id = 'hm';
  // 内联样式：该节点由脚本创建，不经过 Vue scoped 样式编译
  host.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1;';
  const canvas = document.createElement('canvas');
  canvas.id = 'hmCanvas';
  canvas.style.cssText = 'display:block;width:100%;height:100%;';
  host.appendChild(canvas);
  particleHost = host;
  return host;
}

/**
 * 挂载首屏粒子：注入全局 → 挂载持久 DOM → 动态加载脚本 → 视口可见时渲染、离屏停渲染
 * @param root 组件根容器 ref（用于移动持久节点及 IntersectionObserver 观察）
 */
export function useHeroParticles(root: Ref<HTMLElement | null>): void {
  let observer: IntersectionObserver | null = null;

  onMounted(async () => {
    if (!root.value) return;
    // 关键顺序：粒子脚本是 IIFE，import 时立即查找 id=hm / hmCanvas，故容器必须先入 DOM
    root.value.appendChild(ensureHost());

    try {
      // 先注入 three 全局与 Logo 掩码，再加载依赖二者的粒子脚本
      const THREE = await import('three');
      window.THREE = THREE;
      await import('../hero/logoMask.js');
      await import('../hero/heroParticles.js');
    } catch (err) {
      // WebGL / 资源加载失败时静默降级为 CSS 深紫渐变底
      console.warn('[home] 粒子资源加载失败，使用静态底图', err);
      return;
    }

    // 现代浏览器均支持 IntersectionObserver；视口可见才渲染，离屏自动停帧省电
    observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        window.HOME?.show(visible);
      },
      { threshold: 0.02 }
    );
    observer.observe(root.value);
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
    window.HOME?.show(false);
  });
}
