<!--
  标题：         AddHandlerDialog.vue
  功能：         添加/编辑经办人弹窗（买方）
  说明：         对接绑定、详情回显、修改；菜单/数据权限取字典
  当前版本：     1.2
  创建信息：     Created by 姚磊 on 2026-08-08
  修改记录：     2026-08-08 姚磊 接口联调
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="720px"
    align-center
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="add-handler-dialog"
    @closed="handleClosed"
  >
    <div v-loading="detailLoading" class="add-handler-body">
      <el-form
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-width="150px"
        label-position="right"
        require-asterisk-position="left"
        class="add-handler-form no-form-label-tooltip"
      >
        <el-form-item label="经办人个人身份标识" prop="personIdentityId" :required="!isEdit">
          <el-input v-if="isEdit" v-model="formData.personIdentityId" disabled placeholder="请输入经办人个人身份标识" />
          <el-select
            v-else
            v-model="formData.personIdentityId"
            class="w-full"
            filterable
            remote
            clearable
            reserve-keyword
            placeholder="请输入经办人个人身份标识"
            :remote-method="handleRemoteSearch"
            :loading="searchLoading"
            @change="handlePersonChange"
            @clear="handlePersonClear"
          >
            <el-option v-for="item in personOptions" :key="item.personIdentityId" :label="item.personIdentityId" :value="item.personIdentityId || ''">
              <span>{{ item.personIdentityId }}</span>
              <span v-if="item.personName" class="option-extra">（{{ item.personName }}）</span>
            </el-option>
          </el-select>
        </el-form-item>

        <el-form-item label="经办人名称" prop="personName">
          <el-input v-model="formData.personName" disabled placeholder="请输入经办人名称" />
        </el-form-item>

        <el-form-item label="经办人手机号" prop="personPhone">
          <el-input v-model="formData.personPhone" disabled placeholder="请输入经办人手机号" />
        </el-form-item>

        <el-form-item label="菜单权限" prop="menuPerms" required class="menu-perms-item">
          <el-checkbox-group v-model="formData.menuPerms" class="menu-perms-group">
            <el-checkbox v-for="item in menuPermOptions" :key="String(item.value)" :label="String(item.value)">
              {{ item.label }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="数据权限" prop="dataScope" required class="data-scope-item">
          <el-radio-group v-model="formData.dataScope" class="data-scope-group">
            <el-radio v-for="item in dataScopeOptions" :key="String(item.value)" :label="String(item.value)">
              {{ item.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item v-if="!isEdit" label="经办人个人身份凭证" prop="personFileOssid" required class="cert-upload-item">
          <drag-file-upload
            v-model="formData.personFileOssid"
            :file-name="formData.personFileName"
            :file-url="formData.personFileUrl"
            :file-type="['zip']"
            :file-size="10"
            drag-text="点击或将文件拖拽到这里上传"
            @uploaded="handleCertUploaded"
            @removed="handleCertRemoved"
          />
        </el-form-item>
      </el-form>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="AddHandlerDialog">
import { computed, getCurrentInstance, reactive, ref, toRefs, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { addPersonCompanyAgent, getPersonAuthBrief, getPersonCompanyAgent, updatePersonCompanyAgent } from '@/api/userCenter/handlerManagement';
import type { PersonAuthBriefVO, PersonCompanyAgentDetailVO } from '@/api/userCenter/handlerManagement/types';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';

const props = defineProps<{
  modelValue: boolean;
  /** 编辑时传入主键；为空则走新增 */
  agentId?: string | number | null;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void;
  (e: 'success'): void;
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { dt_agent_menu_perms, dt_agent_menu_dataScope } = toRefs<any>(proxy?.useDict('dt_agent_menu_perms', 'dt_agent_menu_dataScope'));

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (val: boolean) => emit('update:modelValue', val)
});

const isEdit = computed(() => props.agentId != null && props.agentId !== '');
const dialogTitle = computed(() => (isEdit.value ? '编辑经办人' : '添加经办人'));

const formRef = ref<FormInstance>();
const submitting = ref(false);
const detailLoading = ref(false);
const searchLoading = ref(false);
const personOptions = ref<PersonAuthBriefVO[]>([]);

const menuPermOptions = computed(() => dt_agent_menu_perms.value || []);
const dataScopeOptions = computed(() => dt_agent_menu_dataScope.value || []);

const initForm = () => ({
  agentId: '' as string | number,
  personIdentityId: '',
  personName: '',
  personPhone: '',
  menuPerms: [] as string[],
  dataScope: '',
  personFileOssid: '',
  personFileName: '',
  personFileUrl: ''
});

const formData = reactive(initForm());

const rules = computed<FormRules>(() => {
  const base: FormRules = {
    menuPerms: [
      {
        type: 'array',
        required: true,
        min: 1,
        message: '请选择菜单权限',
        trigger: 'change'
      }
    ],
    dataScope: [{ required: true, message: '请选择数据权限', trigger: 'change' }]
  };
  if (isEdit.value) return base;
  return {
    ...base,
    personIdentityId: [{ required: true, message: '请选择经办人个人身份标识', trigger: 'change' }],
    personFileOssid: [{ required: true, message: '请上传经办人个人身份凭证', trigger: 'change' }]
  };
});

/** 解析认证回填接口数据 */
const unwrapAuthBrief = (res: any): PersonAuthBriefVO | null => {
  const data = res?.data ?? res;
  if (!data || typeof data !== 'object') return null;
  if (!data.personIdentityId && !data.personName && !data.personPhone) return null;
  return data as PersonAuthBriefVO;
};

/** 解析详情接口数据 */
const unwrapDetail = (res: any): PersonCompanyAgentDetailVO | null => {
  const data = res?.data ?? res;
  if (!data || typeof data !== 'object') return null;
  if (data.agentId == null && !data.personIdentityId && !data.identityId) return null;
  return data as PersonCompanyAgentDetailVO;
};

/** 菜单权限字符串 → 多选数组 */
const splitMenuPerms = (value?: string) => {
  if (!value) return [];
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

/** 详情回填表单（编辑仅展示上方信息 + 回显权限） */
const fillFormByDetail = (detail: PersonCompanyAgentDetailVO) => {
  const personIdentityId = detail.personIdentityId || detail.identityId || '';
  formData.agentId = detail.agentId ?? props.agentId ?? '';
  formData.personIdentityId = personIdentityId;
  formData.personName = detail.personName || '';
  formData.personPhone = detail.personPhone || '';
  formData.menuPerms = splitMenuPerms(detail.menuPerms);
  formData.dataScope = detail.dataScope != null ? String(detail.dataScope) : '';
};

/** 打开编辑：拉取详情并回显 */
const loadDetail = async () => {
  if (props.agentId == null || props.agentId === '') return;
  detailLoading.value = true;
  try {
    const res: any = await getPersonCompanyAgent(props.agentId);
    const detail = unwrapDetail(res);
    if (!detail) {
      ElMessage.warning('未获取到经办人详情');
      return;
    }
    fillFormByDetail(detail);
  } catch {
    ElMessage.error('获取经办人详情失败');
  } finally {
    detailLoading.value = false;
  }
};

/** 精准查询个人认证信息 */
const handleRemoteSearch = async (query: string) => {
  const keyword = query?.trim();
  if (!keyword) {
    personOptions.value = [];
    return;
  }
  searchLoading.value = true;
  try {
    const res: any = await getPersonAuthBrief(keyword);
    const data = unwrapAuthBrief(res);
    personOptions.value = data ? [data] : [];
  } catch {
    personOptions.value = [];
  } finally {
    searchLoading.value = false;
  }
};

const handlePersonChange = (identityId: string) => {
  const hit = personOptions.value.find((item) => item.personIdentityId === identityId);
  formData.personName = hit?.personName || '';
  formData.personPhone = hit?.personPhone || '';
};

const handlePersonClear = () => {
  formData.personName = '';
  formData.personPhone = '';
  personOptions.value = [];
};

const handleCertUploaded = (data: DragFileUploadResult) => {
  formData.personFileName = data.fileName || '';
  formData.personFileUrl = data.url || '';
  formRef.value?.validateField('personFileOssid');
};

const handleCertRemoved = () => {
  formData.personFileName = '';
  formData.personFileUrl = '';
  formData.personFileOssid = '';
};

const resetForm = () => {
  Object.assign(formData, initForm());
  personOptions.value = [];
  formRef.value?.clearValidate();
};

const handleClosed = () => {
  resetForm();
};

const handleConfirm = async () => {
  if (!formRef.value) return;
  await formRef.value.validate();
  submitting.value = true;
  try {
    const menuPerms = formData.menuPerms.join(',');
    if (isEdit.value) {
      await updatePersonCompanyAgent({
        agentId: formData.agentId || props.agentId!,
        menuPerms,
        dataScope: formData.dataScope
      });
      ElMessage.success('修改成功');
    } else {
      await addPersonCompanyAgent({
        personIdentityId: formData.personIdentityId,
        personName: formData.personName || undefined,
        personPhone: formData.personPhone || undefined,
        personFileOssid: formData.personFileOssid,
        menuPerms,
        dataScope: formData.dataScope
      });
      ElMessage.success('添加成功');
    }
    dialogVisible.value = false;
    emit('success');
  } finally {
    submitting.value = false;
  }
};

watch(
  () => props.modelValue,
  async (visible) => {
    if (!visible) return;
    resetForm();
    if (isEdit.value) {
      await loadDetail();
    }
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.add-handler-body {
  display: flex;
  justify-content: center;
  width: 100%;
}

.add-handler-form {
  width: 100%;
  flex-shrink: 0;

  :deep(.el-form-item) {
    margin-bottom: 20px;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    background-color: #f5f7fa;
    box-shadow: none;
  }

  .w-full {
    width: 100%;
  }

  .option-extra {
    margin-left: 6px;
    color: #94a3b8;
  }

  /* 多行选项：label 顶对齐所属内容第一行 */
  .menu-perms-item,
  .data-scope-item {
    align-items: flex-start;

    :deep(.el-form-item__label) {
      height: 32px;
      line-height: 32px;
      padding-top: 0;
      align-items: center;
    }

    :deep(.el-form-item__content) {
      line-height: 32px;
    }
  }

  .menu-perms-group {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 24px;
    row-gap: 8px;
    width: 100%;

    :deep(.el-checkbox) {
      margin-right: 0;
      height: 32px;
      align-items: center;
    }
  }

  .data-scope-group {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    row-gap: 8px;
    width: 100%;

    :deep(.el-radio) {
      margin-right: 0;
      height: 32px;
      align-items: center;
    }
  }

  .cert-upload-item {
    align-items: flex-start;

    :deep(.el-form-item__label) {
      height: 32px;
      line-height: 32px;
      padding-top: 0;
    }

    :deep(.el-form-item__content) {
      justify-content: flex-start;
    }

    :deep(.drag-file-upload) {
      width: 100%;
      max-width: 100%;
    }
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
