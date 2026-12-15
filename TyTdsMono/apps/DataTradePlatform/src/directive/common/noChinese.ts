/**
 * 标题：      noChinese.ts
 * 功能：      输入框禁止输入中文、空格及其它不可见字符
 * 创建信息：   Created by 姚磊 on 2026-09-15
 */

import type { Directive } from 'vue';

/**
 * 默认过滤规则：
 * - \u4e00-\u9fff    CJK 统一表意文字（常用中文）
 * - \u3400-\u4dbf    CJK 扩展 A 区（生僻字）
 * - \u3000-\u303f    CJK 符号和标点（。、，等）
 * - \uff00-\uffef    全角字符（全角空格、全角数字等）
 * - \u200b-\u200f    零宽字符（零宽空格、零宽非连接符等）
 * - \ufeff           零宽不间断空格（BOM）
 * - \s               空白字符（半角空格、Tab、换行、回车等）
 */
const DEFAULT_FILTER = /[\u200b-\u200f\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\ufeff\uff00-\uffef\s]/g;

type InputElement = HTMLInputElement | HTMLTextAreaElement;

interface NoChineseElement extends HTMLElement {
  __noChineseDestroy?: () => void;
}

/** 指令挂在 el-input 根节点上时，取内部真实 input / textarea */
const resolveInput = (el: HTMLElement): InputElement | null =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el : el.querySelector<InputElement>('input, textarea');

/**
 * 解析指令传入的正则：
 * - 直接传 RegExp 对象则原样使用
 * - 传字符串字面量（如 "/[^0-9a-fA-F:-]/g"）会取 /.../ 中间的规则生成正则
 * - 不传或传空则使用 DEFAULT_FILTER
 */
const resolveFilter = (value: unknown): RegExp => {
  if (value instanceof RegExp) {
    return value;
  }
  if (typeof value === 'string' && value) {
    return new RegExp(value.replace(/^\/(.*)\/[gimsuy]*$/, '$1'), 'g');
  }
  return DEFAULT_FILTER;
};

const noChinese: Directive<NoChineseElement, RegExp | string | undefined> = {
  mounted(el, binding) {
    const input = resolveInput(el);
    if (!input) {
      return;
    }
    const filter = resolveFilter(binding.value);

    const handleInput = (event: Event) => {
      if (event.target !== input) {
        return;
      }
      const raw = input.value;
      const next = raw.replace(filter, '');
      if (next === raw) {
        return;
      }

      const caret = input.selectionStart ?? raw.length;
      const removedBefore = raw.slice(0, caret).length - raw.slice(0, caret).replace(filter, '').length;

      input.value = next;
      try {
        input.setSelectionRange(caret - removedBefore, caret - removedBefore);
      } catch {
        // type=number 等不支持 setSelectionRange 的输入框忽略
      }
    };

    // 在 document 捕获阶段监听 input：
    // el-input 自身的 input 处理器注册在 input 元素上的冒泡阶段，
    // 捕获阶段比它更早执行，因此 el-input 读取到的 value 已经是过滤后的结果，
    // 不会出现"界面看着为空、但表单校验仍有脏值"的现象。
    document.addEventListener('input', handleInput, true);
    el.__noChineseDestroy = () => document.removeEventListener('input', handleInput, true);
  },
  unmounted(el) {
    el.__noChineseDestroy?.();
    delete el.__noChineseDestroy;
  }
};

export default noChinese;
