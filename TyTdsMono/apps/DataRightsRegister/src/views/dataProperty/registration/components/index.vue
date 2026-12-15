<!--
  标题：         产权登记组件入口
  功能：         管理产权登记相关弹窗
  当前版本：     1.5
  修改记录：
  修改人：        杨一良
    -  2026-07-21：数据产权登记接口联调（列表/详情/首次登记/变更/续期/注销）；流程步骤按状态动态展示
    -  2026-07-22：重新提交按登记类型走原接口，并区分 propertyId / resubmitFlag
    -  2026-08-06：新增弹窗内按登记类型切换；移除未使用的 openTransfer
    -  2026-08-12：转让登记改由列表操作入口，恢复 openTransfer
    -  2026-08-18：转让重新提交传入 resubmit，对接 transferRegister
    -  2026-08-18：变更 / 转让 / 注销 / 续期打开前调用 checkSubmit 制单校验
    -  2026-08-19：受让方上传弹窗 openUpload，对接 transferee/updateFile
-->
<template>
  <div>
    <FirstRegistrationForm ref="firstRegistrationFormRef" @success="emit('success')" />
    <TransferDialog ref="transferDialogRef" @success="emit('success')" />
    <ChangeDialog ref="changeDialogRef" @success="emit('success')" />
    <RenewalDialog ref="renewalDialogRef" @success="emit('success')" />
    <CancelDialog ref="cancelDialogRef" @success="emit('success')" />
    <TransfereeUploadDialog ref="transfereeUploadDialogRef" @success="emit('success')" />
  </div>
</template>

<script lang="ts" setup name="components">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { checkDataPropertySubmit } from '@/api/dataProperty/registration';
import FirstRegistrationForm from './FirstRegistrationForm.vue';
import TransferDialog from './TransferDialog.vue';
import ChangeDialog from './ChangeDialog.vue';
import RenewalDialog from './RenewalDialog.vue';
import CancelDialog from './CancelDialog.vue';
import TransfereeUploadDialog from './transfereeUploadDialog.vue';

const firstRegistrationFormRef = ref();
const transferDialogRef = ref();
const changeDialogRef = ref();
const renewalDialogRef = ref();
const cancelDialogRef = ref();
const transfereeUploadDialogRef = ref();

const emit = defineEmits<{
  success: [];
}>();

/** 打开首次登记弹窗 */
const openAdd = () => {
  firstRegistrationFormRef.value?.open();
};

/** 打开重新提交弹窗（按登记类型走对应原接口） */
const openResubmit = (row?: Record<string, unknown>) => {
  const registrationType = String(row?.registrationType ?? '0');
  const options = { resubmit: true };

  switch (registrationType) {
    case '2':
      changeDialogRef.value?.open(row, options);
      break;
    case '3':
      renewalDialogRef.value?.open(row, options);
      break;
    case '4':
      cancelDialogRef.value?.open(row, options);
      break;
    case '1':
      transferDialogRef.value?.open(row, options);
      break;
    case '0':
    default:
      firstRegistrationFormRef.value?.openResubmit({
        propertyId: row?.propertyId as string | number | undefined,
        registrationType: row?.registrationType as string | undefined
      });
      break;
  }
};

/** 从行数据解析产权 ID */
const resolvePropertyId = (row?: Record<string, unknown>) =>
  (row?.propertyId as number | string | undefined) ?? (row?.id as number | string | undefined);

/** 列表打开变更 / 转让 / 注销 / 续期前制单校验 */
const ensureCanSubmit = async (row?: Record<string, unknown>) => {
  const propertyId = resolvePropertyId(row);
  if (propertyId == null || propertyId === '') {
    ElMessage.warning('缺少产权 ID，无法办理');
    return false;
  }
  try {
    await checkDataPropertySubmit({ propertyId });
    return true;
  } catch {
    return false;
  }
};

/** 打开转让登记弹窗 */
const openTransfer = async (row?: Record<string, unknown>) => {
  if (!(await ensureCanSubmit(row))) return;
  transferDialogRef.value?.open(row);
};

/** 打开变更登记弹窗 */
const openChange = async (row?: Record<string, unknown>, options?: { mode?: 'registration' | 'certificate' }) => {
  if (!(await ensureCanSubmit(row))) return;
  changeDialogRef.value?.open(row, options);
};

/** 打开续期登记弹窗 */
const openRenewal = async (row?: Record<string, unknown>) => {
  if (!(await ensureCanSubmit(row))) return;
  renewalDialogRef.value?.open(row);
};

/** 打开注销登记弹窗 */
const openCancel = async (row?: Record<string, unknown>) => {
  if (!(await ensureCanSubmit(row))) return;
  cancelDialogRef.value?.open(row);
};

/** 打开受让方上传弹窗 */
const openUpload = (row?: Record<string, unknown>) => {
  transfereeUploadDialogRef.value?.open(row);
};

defineExpose({
  openAdd,
  openResubmit,
  openTransfer,
  openChange,
  openRenewal,
  openCancel,
  openUpload
});
</script>
