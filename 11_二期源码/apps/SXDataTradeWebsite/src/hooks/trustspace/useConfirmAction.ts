/**
 * 标题：      useConfirmAction.ts
 * 功能：      「确认 → 执行 → 成功提示 → 回调」通用封装，用于停用/启用/删除/撤回等操作
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import { ElMessage, ElMessageBox } from 'element-plus';

export interface ConfirmActionOptions {
  message: string;
  title?: string;
  type?: 'warning' | 'info' | 'error' | 'success';
  successText?: string;
  confirmButtonText?: string;
}

export const useConfirmAction = () => {
  const running = ref(false);
  const run = async (opts: ConfirmActionOptions, action: () => Promise<any>, after?: () => void | Promise<void>) => {
    try {
      await ElMessageBox.confirm(opts.message, opts.title || '提示', {
        type: opts.type || 'warning',
        confirmButtonText: opts.confirmButtonText || '确定',
        cancelButtonText: '取消'
      });
    } catch {
      return false;
    }
    running.value = true;
    try {
      await action();
      ElMessage.success(opts.successText || '操作成功');
      await after?.();
      return true;
    } finally {
      running.value = false;
    }
  };
  return { running, run };
};
