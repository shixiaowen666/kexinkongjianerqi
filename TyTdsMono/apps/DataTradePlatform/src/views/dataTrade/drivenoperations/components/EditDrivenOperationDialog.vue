<!--
  标题：      EditDrivenOperationDialog.vue
  功能：      数商运营管理编辑弹窗
  说明：      编辑数商标签、推荐人、业务身份状态及推荐状态
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-12
  修改记录：
  修改人：        anran
  修改时间：      2026-08-12
  修改内容：      接入数商详情、推荐人查询及编辑保存接口
    -  2026-11-10：业务身份状态条目去边框，圆角改为与输入框一致的 4px
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <el-dialog v-model="visible" title="编辑数商" width="760px" class="edit-driven-operation-dialog" destroy-on-close @open="loadData">
    <el-form ref="formRef" :model="form" label-position="top" class="edit-driven-operation-form no-form-label-tooltip" v-loading="loading">
      <el-form-item label="数商标签">
        <el-select v-model="form.tags" multiple filterable allow-create default-first-option placeholder="请输入或选择标签" class="form-field">
          <el-option v-for="item in tagOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>

      <el-form-item label="推荐人">
        <el-select
          v-model="form.referrerUserIds"
          multiple
          filterable
          clearable
          placeholder="请选择推荐人"
          :loading="customerManagerLoading"
          class="form-field"
        >
          <el-option v-for="item in customerManagerOptions" :key="item.userId" :label="getCustomerManagerLabel(item)" :value="item.userId" />
        </el-select>
      </el-form-item>

      <el-form-item label="业务身份状态">
        <div v-if="form.businessIdentityStatuses.length" class="business-identity-status-list">
          <div v-for="status in form.businessIdentityStatuses" :key="status.name" class="business-identity-status-item">
            <div class="business-identity-status-name">
              <i class="business-identity-status-dot" />
              <span>{{ status.name }}</span>
            </div>
            <el-switch v-model="status.enabled" />
            <el-tag :type="status.enabled ? 'success' : 'info'" effect="light">
              {{ status.enabled ? '启用' : '禁用' }}
            </el-tag>
          </div>
        </div>
        <div v-else class="business-identity-status-empty">暂无业务身份状态</div>
      </el-form-item>

      <el-form-item label="是否推荐数商">
        <div class="status-control">
          <span>当前状态：</span>
          <el-switch v-model="recommendEnabled" />
          <el-tag :type="form.isRecommend === '1' ? 'success' : 'info'" effect="light">{{ form.isRecommend === '1' ? '推荐' : '不推荐' }}</el-tag>
        </div>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="edit-dialog-footer">
        <el-button type="primary" plain class="cancel-button" :disabled="submitting" @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="EditDrivenOperationDialog">
import { computed, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import {
  editDrivenOperation,
  getDrivenOperationCustomerManagers,
  getDrivenOperationDetail,
  type MerchantOperationCustomerManagerVO
} from '@/api/dataTrade/drivenOperations';

/** 弹窗可见状态、数商标识及父页面传入的标签字典。 */
const props = defineProps<{
  modelValue: boolean;
  merchantId: number | string | null;
  tagOptions: Array<{ label: string; value: string | number }>;
}>();

/** 向父组件同步弹窗状态，并在保存成功后通知刷新列表。 */
const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  saved: [];
}>();

/** 双向绑定的弹窗显示状态。 */
const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});
/** 弹窗详情加载状态。 */
const loading = ref(false);
/** 编辑保存提交状态。 */
const submitting = ref(false);
/** 推荐人选项加载状态。 */
const customerManagerLoading = ref(false);
/** 推荐人下拉选项。 */
const customerManagerOptions = ref<MerchantOperationCustomerManagerVO[]>([]);
/** 详情推荐人与可选用户无法完全匹配时，保存时不覆盖推荐人。 */
const hasUnmatchedReferrer = ref(false);
interface BusinessIdentityStatusItem {
  roleId?: number | string;
  identityType: string;
  name: string;
  enabled: boolean;
}

/** 编辑表单数据。 */
const form = reactive({
  tags: [] as string[],
  referrerUserIds: [] as Array<number | string>,
  bizStatus: '0',
  businessIdentityStatuses: [] as BusinessIdentityStatusItem[],
  isRecommend: '0'
});

/** 是否推荐开关，与表单的 1 推荐、0 不推荐互相转换。 */
const recommendEnabled = computed({
  get: () => form.isRecommend === '1',
  set: (value: boolean) => {
    form.isRecommend = value ? '1' : '0';
  }
});

/** 获取推荐人在下拉框中展示的名称。 */
const getCustomerManagerLabel = (item: MerchantOperationCustomerManagerVO) => item.nickName?.trim() || item.userName?.trim() || `用户${item.userId}`;

/** 将详情接口的业务身份列表转换为弹框逐行开关数据。 */
const parseBusinessIdentityStatuses = (
  items?: Array<{ roleId?: number | string; identityType?: string; identityName?: string; status?: string }>
): BusinessIdentityStatusItem[] =>
  (items || [])
    .filter((item) => item.identityType && item.identityName)
    .map((item) => ({
      roleId: item.roleId,
      identityType: item.identityType as string,
      name: item.identityName as string,
      enabled: String(item.status) === '0'
    }));

/** 将弹框开关数据组装为编辑接口需要的业务身份列表。 */
const buildBusinessIdentityList = () =>
  form.businessIdentityStatuses.map((item) => ({
    roleId: item.roleId,
    identityType: item.identityType,
    status: item.enabled ? '0' : '1'
  }));

/** 根据逐行身份状态同步旧接口的整体业务状态。 */
const syncBizStatusFromIdentityStatuses = () => {
  if (!form.businessIdentityStatuses.length) return;
  form.bizStatus = form.businessIdentityStatuses.some((item) => item.enabled) ? '1' : '0';
};

/** 获取可选择的推荐人列表。 */
const loadCustomerManagers = async () => {
  customerManagerLoading.value = true;
  try {
    const response = await getDrivenOperationCustomerManagers();
    customerManagerOptions.value = response.data || [];
  } finally {
    customerManagerLoading.value = false;
  }
};

/** 打开弹窗时并行加载数商详情和推荐人选项，并回填编辑表单。 */
const loadData = async () => {
  if (props.merchantId === null) return;
  loading.value = true;
  try {
    const [detailResponse] = await Promise.all([getDrivenOperationDetail({ merchantId: props.merchantId }), loadCustomerManagers()]);
    const detail = detailResponse.data;
    const referrerNames = detail?.referrerList || [];
    const matchedReferrerUserIds = customerManagerOptions.value
      .filter((item) => referrerNames.includes(getCustomerManagerLabel(item)))
      .map((item) => item.userId);
    hasUnmatchedReferrer.value = matchedReferrerUserIds.length !== referrerNames.length;
    Object.assign(form, {
      tags: [...(detail?.tagList || [])],
      referrerUserIds: matchedReferrerUserIds,
      businessIdentityStatuses: parseBusinessIdentityStatuses(detail?.businessIdentityList),
      isRecommend: String(detail?.isRecommend) === '1' ? '1' : '0'
    });
  } catch {
    ElMessage.error('编辑信息加载失败');
  } finally {
    loading.value = false;
  }
};

/** 提交编辑内容，保存成功后关闭弹窗并刷新父级列表。 */
const submit = async () => {
  if (props.merchantId === null) return;
  submitting.value = true;
  try {
    await editDrivenOperation({
      merchantId: props.merchantId,
      tags: [...form.tags],
      ...(hasUnmatchedReferrer.value ? {} : { referrerUserIds: [...form.referrerUserIds] }),
      bizStatus: form.businessIdentityStatuses.length ? (syncBizStatusFromIdentityStatuses(), form.bizStatus) : form.bizStatus,
      businessIdentityList: buildBusinessIdentityList(),
      isRecommend: form.isRecommend
    });
    ElMessage.success('编辑成功');
    visible.value = false;
    emit('saved');
  } finally {
    submitting.value = false;
  }
};
</script>

<style lang="scss" scoped>
.edit-driven-operation-dialog {
  :deep(.el-dialog__header) {
    margin-right: 0;
    padding: 16px 20px;
    border-bottom: 1px solid #f0f0f0;
  }

  :deep(.el-dialog__title) {
    color: #222;
    font-size: 14px;
    font-weight: 600;
  }

  :deep(.el-dialog__body) {
    padding: 18px 24px 8px;
  }

  :deep(.el-dialog__footer) {
    padding: 8px 24px 18px;
  }
}

.edit-driven-operation-form {
  :deep(.el-form-item) {
    margin-bottom: 18px;
  }

  :deep(.el-form-item__label) {
    padding-bottom: 6px;
    color: #303133;
    font-size: 14px;
  }
}

.form-field {
  width: 100%;
}

.business-identity-status-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
}

.business-identity-status-item {
  display: flex;
  align-items: center;
  min-height: 38px;
  padding: 0 26px;
  box-sizing: border-box;
  border: none;
  border-radius: 4px;
  background: #f7f9fd;
}

.business-identity-status-name {
  display: inline-flex;
  align-items: center;
  color: #4b5563;
  font-size: 14px;
  white-space: nowrap;
}

.business-identity-status-dot {
  width: 10px;
  height: 10px;
  flex-shrink: 0;
  margin-right: 6px;
  border-radius: 50%;
  background: #2f76ed;
}

.business-identity-status-item :deep(.el-switch) {
  margin-left: 16px;
  margin-right: 16px;
}

.business-identity-status-item :deep(.el-tag),
.status-control :deep(.el-tag) {
  min-width: 64px;
  border-radius: 4px;
  text-align: center;
}

.business-identity-status-item :deep(.el-tag) {
  border-color: #b8e6c8;
  background: #e8f7ed;
  color: #159447;
}

.status-control {
  display: flex;
  align-items: center;
  gap: 12px;
}

.business-identity-status-item :deep(.el-tag--info) {
  border-color: #d9dee8;
  background: #f1f3f6;
  color: #8a919d;
}

.business-identity-status-empty {
  color: #909399;
  font-size: 14px;
}

.edit-dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.cancel-button {
  color: #1677ff;
  border-color: #8ab9ff;
}
</style>
