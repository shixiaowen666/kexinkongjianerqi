/**
 * 标题：      useFormLabelFull.ts
 * 功能：      认证表单 label 完整展示
 * 说明：      全局 formLabelTooltip 会截断过长 label；认证步表单 label 较长（承诺函、行业等），
 *             在本 composable 挂载的根节点内给 .el-form-item__label 打 data-label-tip=skip 跳过截断。
 * 使用位置：  foundationInfoStep、commitmentVerificationStep、serviceProviderVerificationStep 等。
 * 开发信息：   Created by 郭旭东 2026-07-02；注释补充 2026-07-27
 */
export const useFormLabelFull = (rootRef: Ref<HTMLElement | undefined>) => {
  /** 为当前 DOM 下所有表单项 label 标记跳过全局 tooltip 截断 */
  const markLabelsSkip = () => {
    const root = rootRef.value;
    if (!root) {
      return;
    }
    root.querySelectorAll('.el-form-item__label').forEach((label) => {
      label.setAttribute('data-label-tip', 'skip');
    });
  };

  let observer: MutationObserver | undefined;

  onMounted(() => {
    markLabelsSkip();
    // 动态表单项（如上传后新增 DOM）需监听 subtree 变化重新打标
    observer = new MutationObserver(() => markLabelsSkip());
    if (rootRef.value) {
      observer.observe(rootRef.value, { childList: true, subtree: true });
    }
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
  });
};
