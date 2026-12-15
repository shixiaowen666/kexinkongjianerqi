/**
 * 标题：      index.vue
 * 功能：      form-label全局处理
 * 说明：      页面上所有 el-form 的 label，超过 5 个字时：
 *   - 页面上只显示前 5 个字 + "..."
 *   - 鼠标移上去，用 Element Plus 的 el-tooltip 显示完整文字
 * 当前版本：   1.0
 * 开发信息：   Created by 姚磊 2026-06-15
 * 修改记录：
 * 修改人：        姚磊
 *  -  2026-06-15：创建文件
 * 修改人：        郭旭东
 *  -  2026-07-02：修改文件，增加 form-label-full 类名的处理
 */
import type { App } from 'vue';
import { createVNode, render } from 'vue';
import { ElTooltip } from 'element-plus';

/** 超过多少个字才做省略（中文 1 个汉字算 1 个字） */
const MAX = 5;

/**
 * 从 label 元素里取出纯文字（去掉必填红星 *）
 * 例如 label 里是「数据产品标识码 *」，返回「数据产品标识码」
 */
const getLabelText = (el: HTMLElement) => {
  // 克隆一份，避免改动页面上真实的 DOM
  const clone = el.cloneNode(true) as HTMLElement;
  // Element Plus 必填项会在 label 里插入星号节点，统计字数时要排除
  clone.querySelectorAll('.el-form-item__asterisk, .el-form-item__required').forEach((n) => n.remove());
  return (clone.textContent || '').trim();
};

/** 判断某个 DOM 节点是不是必填红星 */
const isStar = (node: Node) =>
  node instanceof HTMLElement && (node.classList.contains('el-form-item__asterisk') || node.classList.contains('el-form-item__required'));

/**
 * 启动全局 label 处理
 * @param app Vue 应用实例，需要用到它的上下文来渲染 el-tooltip
 */
export const setupFormLabelTooltip = (app: App) => {
  // el-tooltip 是 Vue 组件，必须挂到 Vue 应用上下文里才能正常工作
  const ctx = app._context;

  /** 扫描页面上所有还没处理过的 label，逐个判断要不要加省略和 tooltip */
  const run = () => {
    // :not([data-label-tip]) 表示只找「还没标记过」的 label，避免重复处理
    document.querySelectorAll('.el-form-item__label:not([data-label-tip])').forEach((node) => {
      const label = node as HTMLElement;

      // 指定容器内展示完整 label，不做省略
      if (label.closest('.form-label-full, .foundation-info-step, .commitment-verification-step, .service-provider-step, .no-form-label-tooltip')) {
        label.setAttribute('data-label-tip', 'skip');
        return;
      }

      const text = getLabelText(label);

      // 先打上标记，表示这个 label 已经检查过了（不管超不超过 6 字）
      label.setAttribute('data-label-tip', '1');

      // 6 字及以内：不做任何改动，原样显示
      if (text.length <= MAX) return;

      // ===== 以下只处理超过 6 字的情况 =====

      // 1. 把 label 里的子节点拆开：红星留着，文字部分清掉（后面用 tooltip 替换）
      const stars: Node[] = [];
      Array.from(label.childNodes).forEach((n) => {
        if (isStar(n)) {
          stars.push(n); // 暂存红星
        } else {
          label.removeChild(n); // 删掉原来的文字节点
        }
      });

      // 2. 创建一个空的 span 作为挂载点，用来渲染 el-tooltip 组件
      const host = document.createElement('span');
      label.insertBefore(host, label.firstChild);

      // 3. 把红星放回 label 末尾（保持「文字... *」的布局）
      stars.forEach((n) => label.appendChild(n));

      // 4. 用 Vue 的 API 手动创建一个 el-tooltip 组件
      //    content：tooltip 里显示的完整文字
      //    default 插槽：页面上看到的缩略文字（前 6 字 + ...）
      const vnode = createVNode(
        ElTooltip,
        { content: text, placement: 'top', showAfter: 200 },
        { default: () => createVNode('span', null, `${text.slice(0, MAX)}...`) }
      );
      vnode.appContext = ctx;
      // 5. 把 tooltip 组件渲染到挂载点里
      render(vnode, host);
    });
  };

  // 页面首次加载时，先扫一遍
  run();

  // 监听 DOM 变化：弹窗打开、路由切换等场景会新增 form，需要重新扫描
  // setTimeout 80ms 是简单防抖，避免短时间内连续触发太多次
  new MutationObserver(() => setTimeout(run, 80)).observe(document.body, { childList: true, subtree: true });
};
