<!--
  标题：      EditTenantDialog.vue
  功能：      租户运营管理编辑弹窗
  说明：      编辑推荐人与业务身份状态
  当前版本：   1.1
  修改记录：

  修改人：       沈鑫    
    -  2026-10-16：推荐人选中后的文字颜色改为 #262626
    -  2026-10-21：推荐人回显兼容 ',' 分隔的 referrerUserId 字符串，ID 统一保持字符串类型
    -  2026-11-10：业务身份状态条目去边框，圆角改为与输入框一致的 4px
    -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
-->
<template>
  <el-dialog v-model="visible" title="编辑租户" width="760px" class="edit-tenant-dialog" destroy-on-close @open="loadData">
    <el-form :model="form" label-position="top" class="edit-tenant-form no-form-label-tooltip" v-loading="loading">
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
          <el-option v-for="item in customerManagerOptions" :key="item.userId" :label="getManagerLabel(item)" :value="String(item.userId)" />
        </el-select>
      </el-form-item>

      <el-form-item label="业务身份状态">
        <div v-if="form.businessIdentityStatuses.length" class="business-identity-status-list">
          <div v-for="item in form.businessIdentityStatuses" :key="item.identityType" class="business-identity-status-item">
            <div class="business-identity-status-name">
              <i class="business-identity-status-dot" />
              <span>{{ item.name }}</span>
            </div>
            <el-tag :type="item.enabled ? 'success' : 'info'" effect="light">
              {{ item.enabled ? '启用' : '禁用' }}
            </el-tag>
            <el-switch v-model="item.enabled" />
          </div>
        </div>
        <div v-else class="business-identity-status-empty">暂无业务身份状态</div>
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

<script lang="ts" setup name="EditTenantDialog">
import { computed, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import {
  editTenantOperation,
  getTenantOperationCustomerManagers,
  getTenantOperationDetail,
  type TenantBusinessIdentityVo,
  type TenantOperationCustomerManagerVO
} from '@/api/dataTrade/tenantOperations';

interface BusinessIdentityStatusItem {
  roleId?: number | string;
  identityType: string;
  name: string;
  enabled: boolean;
}

const props = defineProps<{
  modelValue: boolean;
  tenantId: number | string | null;
  businessIdentityStatus?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  saved: [];
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});
const loading = ref(false);
const submitting = ref(false);
const customerManagerLoading = ref(false);
const customerManagerOptions = ref<TenantOperationCustomerManagerVO[]>([]);
const form = reactive({
  referrerUserIds: [] as string[],
  businessIdentityStatuses: [] as BusinessIdentityStatusItem[]
});

const identityTypeMap: Record<string, { identityType: string; name: string }> = {
  consumer: { identityType: 'consumer', name: '数据使用方' },
  provider: { identityType: 'provider', name: '数据提供方' },
  service: { identityType: 'service', name: '数据服务方' },
  '数据使用方': { identityType: 'consumer', name: '数据使用方' },
  '数据提供方': { identityType: 'provider', name: '数据提供方' },
  '数据服务方': { identityType: 'service', name: '数据服务方' },
  '数据服务商': { identityType: 'service', name: '数据服务商' }
};

const getManagerLabel = (item: TenantOperationCustomerManagerVO) => item.nickName?.trim() || item.userName?.trim() || `用户${item.userId}`;

const parseIdentityList = (items?: TenantBusinessIdentityVo[]) =>
  (items || [])
    .filter((item) => item.identityType)
    .map((item) => {
      const mapped = identityTypeMap[item.identityType as string] || {
        identityType: item.identityType as string,
        name: item.identityName || (item.identityType as string)
      };
      return {
        roleId: item.roleId,
        identityType: mapped.identityType,
        name: item.identityName || mapped.name,
        enabled: String(item.status) === '0'
      };
    });

const parseLegacyIdentityStatus = (status?: string): BusinessIdentityStatusItem[] =>
  String(status || '')
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const disabled = /停用|禁用/.test(item);
      const name = item.replace(/启用|停用|禁用/g, '').trim();
      const mapped = identityTypeMap[name] || identityTypeMap[item] || { identityType: name, name };
      return { identityType: mapped.identityType, name: mapped.name, enabled: !disabled };
    });

/** 推荐人 ID 可能是单个值、数组或以 , 分隔的字符串，统一解析为去重后的 ID 集合；ID 较长，统一保持字符串避免精度丢失 */
const parseReferrerIds = (value: unknown): string[] => {
  const rawList = Array.isArray(value)
    ? value
    : String(value ?? '')
        .split(/[,，]/)
        .map((item) => item.trim())
        .filter(Boolean);

  return rawList.reduce<string[]>((result, item) => {
    const id = String(item).trim();
    if (id && !result.includes(id)) result.push(id);
    return result;
  }, []);
};

const getReferrerIds = (detail: any) => {
  const apply = detail?.personApply || detail?.companyApply;
  const directIds = parseReferrerIds(apply?.referrerUserId);
  if (directIds.length) return directIds;

  const referrerName = apply?.referrerUserName;
  if (!referrerName) return [];
  return customerManagerOptions.value.filter((item) => getManagerLabel(item) === referrerName).map((item) => String(item.userId));
};

const loadData = async () => {
  if (props.tenantId === null) return;
  loading.value = true;
  try {
    const [detailResponse] = await Promise.all([
      getTenantOperationDetail({ tenantId: props.tenantId }),
      (async () => {
        customerManagerLoading.value = true;
        try {
          const response = await getTenantOperationCustomerManagers();
          customerManagerOptions.value = response.data || [];
        } finally {
          customerManagerLoading.value = false;
        }
      })()
    ]);
    const detail = detailResponse.data;
    Object.assign(form, {
      referrerUserIds: getReferrerIds(detail),
      businessIdentityStatuses: parseIdentityList(detail?.businessIdentityList).length
        ? parseIdentityList(detail?.businessIdentityList)
        : parseLegacyIdentityStatus(props.businessIdentityStatus)
    });
  } catch {
    ElMessage.error('编辑信息加载失败');
  } finally {
    loading.value = false;
  }
};

const submit = async () => {
  if (props.tenantId === null) return;
  submitting.value = true;
  try {
    await editTenantOperation({
      tenantId: props.tenantId,
      referrerUserIds: [...form.referrerUserIds],
      businessIdentityList: form.businessIdentityStatuses.map((item) => ({
        roleId: item.roleId,
        identityType: item.identityType,
        status: item.enabled ? '0' : '1'
      }))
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
.edit-tenant-dialog {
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

.edit-tenant-form {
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

  :deep(.el-select__tags-text) {
    color: #262626;
  }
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

.business-identity-status-item :deep(.el-tag) {
  min-width: 64px;
  margin-right: 16px;
  margin-left: 16px;
  border-color: #b8e6c8;
  border-radius: 16px;
  background: #e8f7ed;
  color: #159447;
  text-align: center;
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
