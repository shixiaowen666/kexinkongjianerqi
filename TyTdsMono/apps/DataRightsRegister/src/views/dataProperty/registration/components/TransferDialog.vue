<!--
  标题：         转让登记弹窗
  功能：         数据产权转让登记独立弹窗，对接 transferRegister
  当前版本：     1.4
  创建信息：     Created by 吴威振 on 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-07-21：数据产权登记接口联调（列表/详情/首次登记/变更/续期/注销）；流程步骤按状态动态展示
    -  2026-08-06：按原型重构转让登记；抽取 TransferForm，弹窗仅作壳
    -  2026-08-18：对接转让登记提交 / 页面数据回填；重新提交回填受让方
    -  2026-08-18：重新提交受让方改从 dataPropertyTransVo 回填
    -  2026-08-18：提交前调用 checkSubmit 制单校验
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="960px"
    append-to-body
    class="registration-dialog"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div v-loading="loadingDetail">
      <TransferForm ref="transferFormRef" />
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">提交</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="TransferDialog">
import { computed, nextTick, ref } from 'vue';
import { ElMessage } from 'element-plus';
import TransferForm from './TransferForm.vue';
import {
  checkDataPropertySubmit,
  getDataPropertyInfo,
  getTransferRegisterPage,
  resolveDataPropertyTransVo,
  transferDataPropertyRegister,
  type DataPropertyVo,
  type TransferRegisterPageVo
} from '@/api/dataProperty/registration';

interface OpenOptions {
  /** 是否为驳回后重新提交 */
  resubmit?: boolean;
}

const emit = defineEmits<{
  success: [];
}>();

const visible = ref(false);
const loadingDetail = ref(false);
const submitLoading = ref(false);
const propertyId = ref<number | string>();
const isResubmit = ref(false);
const transferFormRef = ref<InstanceType<typeof TransferForm>>();

const dialogTitle = computed(() => (isResubmit.value ? '重新提交' : '转让登记'));

/** 加载转让登记页面数据（转让方） */
const loadPageData = async () => {
  if (!propertyId.value) return;

  loadingDetail.value = true;
  try {
    const res = (await getTransferRegisterPage({ propertyId: propertyId.value })) as unknown as {
      data?: TransferRegisterPageVo;
    };
    if (res.data) {
      transferFormRef.value?.fillFromPageData(res.data);
    }

    if (isResubmit.value) {
      const detailRes = (await getDataPropertyInfo({
        propertyId: propertyId.value,
        registrationType: '1'
      })) as unknown as { data?: DataPropertyVo };
      const transVo = resolveDataPropertyTransVo(detailRes.data?.dataPropertyTransVo);
      if (transVo.applicantName || transVo.applicantCertNo) {
        await transferFormRef.value?.fillTransfereeFromChange(transVo);
      }
    }
  } catch (err) {
    console.error('加载转让登记页面数据失败：', err);
    ElMessage.error('加载登记信息失败，请稍后重试');
  } finally {
    loadingDetail.value = false;
  }
};

/** 打开转让登记弹窗 */
const open = async (row?: Record<string, unknown>, options?: OpenOptions) => {
  visible.value = true;
  submitLoading.value = false;
  loadingDetail.value = false;
  isResubmit.value = !!options?.resubmit;
  propertyId.value = (row?.propertyId as number | string | undefined) ?? (row?.id as number | string | undefined);
  await nextTick();
  transferFormRef.value?.reset();
  if (row) {
    transferFormRef.value?.fillFromRow(row);
  }
  if (propertyId.value) {
    await loadPageData();
  }
};

/** 关闭弹窗 */
const handleClose = () => {
  visible.value = false;
  submitLoading.value = false;
  loadingDetail.value = false;
  propertyId.value = undefined;
  isResubmit.value = false;
  transferFormRef.value?.reset();
};

/** 提交转让登记 */
const handleSubmit = async () => {
  const valid = await transferFormRef.value?.validate();
  if (!valid) return;

  if (!propertyId.value) {
    ElMessage.error('缺少产权 ID，无法提交转让登记');
    return;
  }

  const payload = transferFormRef.value?.getSubmitPayload();
  if (!payload) return;

  submitLoading.value = true;
  try {
    await checkDataPropertySubmit({ propertyId: propertyId.value });
    await transferDataPropertyRegister({
      ...payload,
      propertyId: propertyId.value
    });
    ElMessage.success(isResubmit.value ? '重新提交成功' : '转让登记提交成功');
    emit('success');
    handleClose();
  } catch (err) {
    console.error('转让登记提交失败：', err);
  } finally {
    submitLoading.value = false;
  }
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.registration-dialog {
  :deep(.el-dialog__header) {
    background-color: #fafafa;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
