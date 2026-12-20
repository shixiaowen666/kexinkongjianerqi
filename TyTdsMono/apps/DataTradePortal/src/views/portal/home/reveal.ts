/**
 * 标题：         reveal.ts
 * 功能：         滚动渐入指令 v-reveal：元素进入视口后淡入上移（首页各板块通用）
 * 说明：         配合全局样式 .reveal / .reveal.on（定义于 assets/styles/portal-dark.scss）；
 *                进入视口 12% 触发一次后停止观察；节奏与效果图 index-v4.html 的 .reveal/.on 一致
 * 当前版本：     1.0
 * 创建人：       沈鑫
 * 创建信息：     Created by 沈鑫 on 2026-12-03
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-03：创建：首页各板块滚动淡入指令
 */
import type { Directive } from 'vue';

/** 每个挂载元素的观察器缓存，卸载时断开，避免泄漏 */
const observerMap = new WeakMap<HTMLElement, IntersectionObserver>();

export const vReveal: Directive<HTMLElement> = {
  mounted(el) {
    el.classList.add('reveal');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('on');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    observerMap.set(el, io);
  },
  unmounted(el) {
    observerMap.get(el)?.disconnect();
    observerMap.delete(el);
  }
};
