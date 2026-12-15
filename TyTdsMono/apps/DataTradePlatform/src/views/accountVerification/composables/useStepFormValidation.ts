/**
 * 标题：      useStepFormValidation.ts
 * 功能：      认证向导单步表单校验
 * 说明：      各 Step 组件通过 defineExpose({ validate }) 供父 index 在「下一步/提交」前调用。
 * 业务规则：  首次点下一步才 hasValidated=true 并全表 validate；上传类字段变更后仅 revalidate 对应 field，
 *             避免用户刚选完文件仍显示「请上传」直到再次点下一步。
 * 开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27
 */
import type { FormInstance } from 'element-plus';

export const useStepFormValidation = (formRef: Ref<FormInstance | undefined>) => {
  /** 用户是否已尝试过「下一步」，控制上传后是否自动单字段校验 */
  const hasValidated = ref(false);

  /** 父组件 handleNext / handleSubmit 调用；失败返回 false 阻止切步 */
  const validate = async (): Promise<boolean> => {
    if (!formRef.value) {
      return false;
    }
    hasValidated.value = true;
    try {
      await formRef.value.validate();
      return true;
    } catch {
      return false;
    }
  };

  /** 上传/选择完成后调用，清除该字段错误态（须已点过下一步） */
  const revalidateFieldAfterUpload = async (field: string) => {
    if (!hasValidated.value || !formRef.value) {
      return;
    }
    await nextTick();
    try {
      await formRef.value.validateField(field);
    } catch {
      // 字段仍不合法时保留错误提示
    }
  };

  return {
    validate,
    revalidateFieldAfterUpload
  };
};
