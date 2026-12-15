import { h } from 'vue';
import { ElMessageBox } from 'element-plus';

const warningIcon = h(
  'svg',
  { class: 'approval-confirm-msg__icon', viewBox: '0 0 24 24', width: '20', height: '20', fill: 'none' },
  [
    h('circle', { cx: '12', cy: '12', r: '10', fill: '#e6a23c' }),
    h('path', { d: 'M12 7v6M12 17h.01', stroke: '#fff', 'stroke-width': '2', 'stroke-linecap': 'round' })
  ]
);

interface WarningConfirmOptions {
  /** 提示标题，默认 "温馨提示" */
  title?: string;
  /** 提示正文内容 */
  message: string;
  /** 确认按钮文本，默认 "确定" */
  confirmButtonText?: string;
  /** 取消按钮文本，默认 "取消" */
  cancelButtonText?: string;
  /** 自定义 dialog 类名，默认 "approval-confirm-dialog" */
  customClass?: string;
}

/**
 * 显示 warning 风格的确认提示框。
 * 文案包含「删除」时走删除二次确认：须手动输入「确认删除」后才继续。
 * @returns Promise，用户点击确定时 resolve，取消时 reject
 */
export function warningConfirm(options: WarningConfirmOptions): Promise<void> {
  const {
    title = '温馨提示',
    message,
    confirmButtonText = '确定',
    cancelButtonText = '取消',
    customClass = 'approval-confirm-dialog'
  } = options;

  if (`${title}${message}`.includes('删除')) {
    return ElMessageBox.confirm(message, title, {
      confirmButtonText,
      cancelButtonText,
      type: 'warning',
      showClose: false
    }) as Promise<void>;
  }

  return ElMessageBox.confirm(
    h('div', { class: 'approval-confirm-msg' }, [
      h('div', { class: 'approval-confirm-msg__title' }, [warningIcon, title]),
      h('div', { class: 'approval-confirm-msg__body' }, message)
    ]),
    '',
    {
      confirmButtonText,
      cancelButtonText,
      type: 'warning',
      customClass,
      showClose: false
    }
  ) as Promise<void>;
}
