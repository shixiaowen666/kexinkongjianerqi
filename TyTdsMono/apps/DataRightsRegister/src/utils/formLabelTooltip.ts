/**
 * 标题：      formLabelTooltip.ts
 * 功能：      form-label 全局处理
 * 说明：      页面上所有 el-form 的 label，超过 6 个字时：
 *   - 页面上只显示前 6 个字 + "..."
 *   - 鼠标移上去，用 Element Plus 的 el-tooltip 显示完整文字
 * 当前版本：   1.0
 * 开发信息：   Created by 姚磊 2026-06-15
 */
import type { App } from 'vue';
import { createVNode, render } from 'vue';
import { ElTooltip } from 'element-plus';

/** 超过多少个字才做省略（中文 1 个汉字算 1 个字） */
const MAX = 6;

/**
 * 从 label 元素里取出纯文字（去掉必填红星 *）
 */
const getLabelText = (el: HTMLElement) => {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.el-form-item__asterisk, .el-form-item__required').forEach((n) => n.remove());
  return (clone.textContent || '').trim();
};

/** 判断某个 DOM 节点是不是必填红星 */
const isStar = (node: Node) =>
  node instanceof HTMLElement &&
  (node.classList.contains('el-form-item__asterisk') || node.classList.contains('el-form-item__required'));

/**
 * 启动全局 label 处理
 * @param app Vue 应用实例，需要用到它的上下文来渲染 el-tooltip
 */
export const setupFormLabelTooltip = (app: App) => {
  const ctx = app._context;

  const run = () => {
    document.querySelectorAll('.el-form-item__label:not([data-label-tip])').forEach((node) => {
      const label = node as HTMLElement;
      
      // 指定容器内展示完整 label，不做省略
      if (label.closest('.form-label-full, .foundation-info-step, .commitment-verification-step, .service-provider-step, .no-form-label-tooltip')) {
        label.setAttribute('data-label-tip', 'skip');
        return;
      }

      const text = getLabelText(label);

      label.setAttribute('data-label-tip', '1');

      if (text.length <= MAX) return;

      const stars: Node[] = [];
      Array.from(label.childNodes).forEach((n) => {
        if (isStar(n)) {
          stars.push(n);
        } else {
          label.removeChild(n);
        }
      });

      const host = document.createElement('span');
      label.insertBefore(host, label.firstChild);

      stars.forEach((n) => label.appendChild(n));

      const vnode = createVNode(
        ElTooltip,
        { content: text, placement: 'top', showAfter: 200 },
        { default: () => createVNode('span', null, `${text.slice(0, MAX)}...`) }
      );
      vnode.appContext = ctx;
      render(vnode, host);
    });
  };

  run();

  new MutationObserver(() => setTimeout(run, 80)).observe(document.body, { childList: true, subtree: true });
};
