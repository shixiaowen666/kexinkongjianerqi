/**
 * 标题：         modal.ts
 * 功能：         封装 ElMessage / ElMessageBox / ElNotification / ElLoading 等全局弹层方法
 * 说明：         对 ElMessageBox.confirm 打了补丁：文案包含「删除」的确认框改为需手动输入「确认删除」才能执行删除
 * 当前版本：     1.1
 * 创建人：       原作者未标注
 * 创建信息：     Created on 未知
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-11-09：补充文件头信息块；删除确认框交互优化：输入为空或内容错误时确定按钮红色基调置灰禁用，输入「确认删除」后按钮变为实红可点击
 */
import { ElMessageBox, type ElMessageBoxOptions, type MessageBoxData } from 'element-plus';
import { LoadingInstance } from 'element-plus/es/components/loading/src/loading';
import { h, nextTick, type VNode } from 'vue';

/** 删除二次确认必须手动输入的口令 */
const DELETE_CONFIRM_TEXT = '确认删除';

/** 删除确认弹窗的唯一样式类，用于定位弹窗 DOM 并注入状态样式 */
const DELETE_CONFIRM_BOX_CLASS = 'delete-confirm-message-box';

type MessageBoxConfirm = typeof ElMessageBox.confirm;

const messageBox = ElMessageBox as typeof ElMessageBox & { __deleteConfirmPatched?: boolean };

/**
 * 向页面注入删除确认弹窗所需的全局样式（仅注入一次）
 * 「确定」按钮变红需要覆盖 hover / focus 状态，因此用样式表而不是内联样式实现
 */
function ensureDeleteConfirmStyle() {
  if (document.getElementById('delete-confirm-message-box-style')) return;
  const style = document.createElement('style');
  style.id = 'delete-confirm-message-box-style';
  style.textContent = `
    /* 红色仅作用于可点击状态，避免禁用时残留红色 */
    .${DELETE_CONFIRM_BOX_CLASS} .delete-confirm-ready:not(.is-disabled):not(:disabled) {
      background-color: var(--el-color-danger);
      border-color: var(--el-color-danger);
      color: var(--el-color-white);
    }
    .${DELETE_CONFIRM_BOX_CLASS} .delete-confirm-ready:not(.is-disabled):not(:disabled):hover,
    .${DELETE_CONFIRM_BOX_CLASS} .delete-confirm-ready:not(.is-disabled):not(:disabled):focus {
      background-color: var(--el-color-danger-light-3);
      border-color: var(--el-color-danger-light-3);
      color: var(--el-color-white);
    }
    /* 禁用态保留红色基调（红色浅化 + 文字变淡），视觉上等同主按钮的置灰效果 */
    .${DELETE_CONFIRM_BOX_CLASS} .el-message-box__btns .el-button--primary.is-disabled,
    .${DELETE_CONFIRM_BOX_CLASS} .el-message-box__btns .el-button--primary:disabled {
      background-color: var(--el-color-danger-light-5);
      border-color: var(--el-color-danger-light-5);
      color: var(--el-color-white);
    }
    /* 按钮已置灰禁用，无需再展示输入校验错误文案 */
    .${DELETE_CONFIRM_BOX_CLASS} .el-message-box__errormsg {
      display: none;
    }
  `;
  document.head.appendChild(style);
}

/**
 * 同步删除确认弹窗「确定」按钮状态
 * 输入为空或内容不等于口令 → 按钮置灰禁用；输入正确 → 按钮恢复可点击并显示为红色
 * @param value 输入框当前值
 */
function syncDeleteConfirmButton(value: string) {
  const ready = (value ?? '').trim() === DELETE_CONFIRM_TEXT;
  const box = document.querySelector(`.${DELETE_CONFIRM_BOX_CLASS}`);
  const btn = box?.querySelector<HTMLButtonElement>('.el-message-box__btns .el-button--primary');
  if (!btn) return;
  btn.disabled = !ready;
  btn.classList.toggle('is-disabled', !ready);
  btn.classList.toggle('delete-confirm-ready', ready);
}

/**
 * 组装删除确认弹窗的提示内容：原始文案 + 输入口令引导
 * @param message 调用方传入的原始提示文案
 */
function promptMessage(message: unknown): string | VNode {
  if (typeof message !== 'string') return message as VNode;
  return h('div', [
    h('div', { style: 'line-height: 22px; word-break: break-word;' }, message),
    h('div', { style: 'margin-top: 8px; color: var(--el-text-color-secondary); line-height: 22px;' }, '请手动输入「确认删除」')
  ]);
}

// 文案包含「删除」的确认框改为输入校验，校验通过后才继续删除
if (!messageBox.__deleteConfirmPatched) {
  messageBox.__deleteConfirmPatched = true;
  const rawConfirm = ElMessageBox.confirm.bind(ElMessageBox);

  messageBox.confirm = ((message: unknown, title?: unknown, options?: ElMessageBoxOptions) => {
    const isDeleteConfirm = [message, title].some((item) => typeof item === 'string' && item.includes('删除'));
    if (!isDeleteConfirm) {
      return rawConfirm(message as string, title as string, options);
    }

    const callerClass = typeof options?.customClass === 'string' ? options.customClass : '';
    const customClass = [DELETE_CONFIRM_BOX_CLASS, callerClass].filter(Boolean).join(' ');
    const callerBeforeClose = options?.beforeClose;

    const promise = ElMessageBox.prompt(promptMessage(message), (typeof title === 'string' && title) || '系统提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      ...(options || {}),
      customClass,
      inputPlaceholder: '请输入确认删除',
      inputErrorMessage: '请输入确认删除',
      /* 校验已通过按钮置灰实现，beforeClose 仅作为兜底：防止回车等路径绕过禁用状态 */
      beforeClose: (action, instance, done) => {
        if (action === 'confirm' && instance.inputValue.trim() !== DELETE_CONFIRM_TEXT) return;
        if (callerBeforeClose) return callerBeforeClose(action, instance, done);
        done();
      }
    });

    ensureDeleteConfirmStyle();
    /* 弹窗挂载后监听内置输入框：实时同步「确定」按钮的置灰 / 变红状态 */
    nextTick(() => {
      setTimeout(() => {
        const input = document.querySelector<HTMLInputElement>(`.${DELETE_CONFIRM_BOX_CLASS} .el-message-box__input input`);
        if (!input) return;
        syncDeleteConfirmButton(input.value);
        input.addEventListener('input', () => syncDeleteConfirmButton(input.value));
      }, 0);
    });
    return promise;
  }) as MessageBoxConfirm;
}

let loadingInstance: LoadingInstance;
export default {
  // 消息提示
  msg(content: any) {
    ElMessage.info(content);
  },
  // 错误消息
  msgError(content: any) {
    ElMessage.error(content);
  },
  // 成功消息
  msgSuccess(content: any) {
    ElMessage.success(content);
  },
  // 警告消息
  msgWarning(content: any) {
    ElMessage.warning(content);
  },
  // 弹出提示
  alert(content: any) {
    ElMessageBox.alert(content, '系统提示');
  },
  // 错误提示
  alertError(content: any) {
    ElMessageBox.alert(content, '系统提示', { type: 'error' });
  },
  // 成功提示
  alertSuccess(content: any) {
    ElMessageBox.alert(content, '系统提示', { type: 'success' });
  },
  // 警告提示
  alertWarning(content: any) {
    ElMessageBox.alert(content, '系统提示', { type: 'warning' });
  },
  // 通知提示
  notify(content: any) {
    ElNotification.info(content);
  },
  // 错误通知
  notifyError(content: any) {
    ElNotification.error(content);
  },
  // 成功通知
  notifySuccess(content: any) {
    ElNotification.success(content);
  },
  // 警告通知
  notifyWarning(content: any) {
    ElNotification.warning(content);
  },
  // 确认窗体
  confirm(content: any): Promise<MessageBoxData> {
    return ElMessageBox.confirm(content, '系统提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
  },
  // 提交内容
  prompt(content: any) {
    return ElMessageBox.prompt(content, '系统提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
  },
  // 打开遮罩层
  loading(content: string) {
    loadingInstance = ElLoading.service({
      lock: true,
      text: content,
      background: 'rgba(0, 0, 0, 0.7)'
    });
  },
  // 关闭遮罩层
  closeLoading() {
    loadingInstance.close();
  }
};
