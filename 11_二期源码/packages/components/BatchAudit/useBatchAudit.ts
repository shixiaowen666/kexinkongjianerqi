/*
 * 标题：      BatchAudit/useBatchAudit.ts
 * 功能：      批量审核（审批）组合式函数
 * 说明：      1. 管理列表勾选（仅 canAudit / 自定义 selectable 的行可选）、弹窗开关、提交流程
 *             2. 提交成功后关闭弹窗、清空勾选并回调刷新列表
 *             3. 公共组件（@trustspace/components）：页面侧传入 submitFn 完成真实提交，hook 不感知业务字段
 * 当前版本：   1.1
 * 创建人：     沈鑫
 * 创建信息：   Created on 2026-10-23
 * 修改记录：
 * 修改人：     沈鑫
 *   -  2026-10-27：迁入 @trustspace/components 公共包供多端复用；补充文件头修改记录
 */
import { computed, ref } from 'vue';
import type { Ref } from 'vue';
import { ElMessage } from 'element-plus';
import type { BatchAuditRow, BatchAuditSubmitPayload, UseBatchAuditOptions } from './types';

/** 可调用 clearSelection 的表格实例（el-table / PageDataTable 均暴露该方法） */
interface ClearableTable {
  clearSelection?: () => void;
}

export function useBatchAudit(options: UseBatchAuditOptions = {}) {
  const rowKey = options.rowKey || 'id';
  const emptyMessage = options.emptyMessage || '请先选择审核中的数据';

  /** 已选记录 */
  const selectedRows = ref<BatchAuditRow[]>([]);
  /** 弹窗显隐 */
  const dialogVisible = ref(false);
  /** 提交中状态 */
  const submitting = ref(false);
  /** 表格实例引用：用于清空列表勾选 */
  const tableRef = ref<ClearableTable>();

  /** 行是否可选：默认取 canAudit === true，即仅「审核中」的数据可选 */
  const selectable = (row: BatchAuditRow) => (options.selectable ? options.selectable(row) : row?.canAudit === true);

  const selectedCount = computed(() => selectedRows.value.length);

  /** 列表勾选变化：过滤掉不可审核的脏数据 */
  const handleSelectionChange = (selection: BatchAuditRow[] = []) => {
    selectedRows.value = (selection || []).filter((row) => selectable(row));
  };

  /** 清空勾选（含表格内部选中态） */
  const clearSelection = () => {
    selectedRows.value = [];
    tableRef.value?.clearSelection?.();
  };

  /** 打开批量审核弹窗 */
  const openBatchAudit = () => {
    if (!selectedCount.value) {
      ElMessage.warning(emptyMessage);
      return;
    }
    dialogVisible.value = true;
  };

  /**
   * 批量提交：绑定弹窗 @confirm
   * submitFn 由页面注入，负责把通用 payload 转换成各模块后端 Bo
   */
  const handleBatchConfirm = async (payload: BatchAuditSubmitPayload) => {
    submitting.value = true;
    try {
      if (options.submitFn) {
        await options.submitFn(payload);
        ElMessage.success(`已提交 ${payload.rows.length} 条记录的审核结果`);
      } else {
        ElMessage.info('批量审核接口暂未接入，本次未提交');
      }
      dialogVisible.value = false;
      clearSelection();
      options.onSuccess?.();
    } catch (error) {
      console.error('批量审核提交失败：', error);
    } finally {
      submitting.value = false;
    }
  };

  return {
    rowKey,
    selectedRows,
    selectedCount,
    dialogVisible,
    submitting,
    tableRef: tableRef as Ref<ClearableTable | undefined>,
    selectable,
    handleSelectionChange,
    clearSelection,
    openBatchAudit,
    handleBatchConfirm
  };
}

export default useBatchAudit;
