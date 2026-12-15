<!--
  标题：         业务节点新建编辑
  功能：         新建和编辑业务节点信息
  说明：         通过路由参数 id 区分新建/编辑，后端字段未确定前使用宽松结构
  当前版本：     1.0
  创建信息：     Created by 曹奇虎 on 2026-06-10
  修改记录：
  修改人：        曹奇虎
    - 2026-06-10：新增业务节点新建编辑页面
  修改人：        XXX
    - 2026-08-04：上传区改为复用全局组件 DragFileUpload，移除页面私有组件 BusinessNodeUpload
    - 2026-09-17：节点地址「新增」改到输入行下方，三列总宽与其他表单项对齐；多余行右侧用圆形关闭按钮删除
-->
<template>
  <div class="business-node-form-page detail-page-layout">
    <div class="detail-page-body">
      <div class="form-wrap">
        <el-form ref="formRef" class="no-form-label-tooltip" :model="form" :rules="rules" label-width="210px" label-position="right">
          <el-form-item label="业务节点名称：" prop="entryName">
            <el-input v-model="form.entryName" class="name-input" maxlength="50" show-word-limit placeholder="请输入节点名称" />
          </el-form-item>

          <el-form-item label="所属法人或其他组织名称：" prop="enterpriseName">
            <el-input
              v-model="form.enterpriseName"
              class="name-input"
              placeholder="请输入所属法人或其他组织名称"
              maxlength="50"
              :disabled="!isCreate"
            />
          </el-form-item>

          <el-form-item label="所属法人或其他组织标识码：" prop="enterpriseIdentityid">
            <el-input
              v-model="form.enterpriseIdentityid"
              class="name-input"
              placeholder="请输入所属法人或其他组织标识码"
              maxlength="50"
              :disabled="!isCreate"
            />
          </el-form-item>

          <el-form-item class="address-form-item" label="节点地址：" required>
            <div class="address-panel">
              <div v-for="(item, index) in addressList" :key="index" class="address-row">
                <div class="address-fields">
                  <el-form-item :prop="`addresses.${index}.type`" label-width="0" :rules="addressTypeRules(index)">
                    <div v-if="index === 0" class="field-label">业务功能类型</div>
                    <el-select v-model="item.type" placeholder="请选择业务功能类型">
                      <el-option v-for="option in getAvailableTypeOptions(index)" :key="option.value" :label="option.label" :value="option.value" />
                    </el-select>
                  </el-form-item>
                  <el-form-item :prop="`addresses.${index}.serviceUrl`" label-width="0" :rules="addressServiceUrlRules(index)">
                    <div v-if="index === 0" class="field-label">IP地址</div>
                    <el-input v-model="item.serviceUrl" placeholder="请输入IP地址" />
                  </el-form-item>
                  <el-form-item :prop="`addresses.${index}.apiUrl`" label-width="0" :rules="addressApiUrlRules(index)">
                    <div v-if="index === 0" class="field-label">域名</div>
                    <el-input v-model="item.apiUrl" placeholder="请输入域名" />
                  </el-form-item>
                </div>
                <el-icon v-if="index > 0" class="address-remove" title="删除" @click="handleRemoveAddress(index)">
                  <CircleCloseFilled />
                </el-icon>
              </div>
              <div v-if="canAddAddress" class="address-add">
                <el-button type="primary" link icon="Plus" @click="handleAddAddress">新增</el-button>
              </div>
            </div>
          </el-form-item>

          <el-form-item class="textarea-form-item" label="功能简介：" prop="introduction">
            <el-input
              v-model="form.introduction"
              class="textarea-field"
              type="textarea"
              maxlength="200"
              show-word-limit
              :rows="5"
              placeholder="请输入功能简介"
            />
          </el-form-item>

          <el-form-item class="upload-form-item" prop="supDocOssId" label="业务功能证明材料：">
            <drag-file-upload
              v-model="form.supDocOssId"
              :file-type="['doc', 'docx', 'pdf']"
              :file-name="form.supportingDocumentsFilename"
              :file-url="form.supDocOssIdFileUrl || form.supDocOssIdOssIdFileUrl"
              @uploaded="handleSupportingDocumentUploaded"
              @removed="handleSupportingDocumentRemoved"
            />
          </el-form-item>

          <el-form-item label="节点版本：" prop="version">
            <el-input v-model="form.version" class="name-input" placeholder="请输入节点版本" />
          </el-form-item>

          <el-form-item class="upload-form-item" label="凭证请求文件：" prop="csrOssId">
            <drag-file-upload
              v-model="form.csrOssId"
              :file-type="['csr', 'pem']"
              :file-name="form.csrFileName"
              :file-url="form.csrOssIdOssIdFileUrl"
              @uploaded="handleCsrUploaded"
              @removed="handleCsrRemoved"
            />
          </el-form-item>

          <el-form-item class="textarea-form-item" label="备注：" prop="reserveNotes">
            <el-input
              v-model="form.reserveNotes"
              class="textarea-field"
              type="textarea"
              maxlength="200"
              show-word-limit
              :rows="5"
              placeholder="请输入备注"
            />
          </el-form-item>
        </el-form>
      </div>
    </div>
    <div class="detail-page-footer">
      <el-button plain @click="goBack">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="submitForm">提交</el-button>
    </div>
  </div>
</template>

<script lang="ts" setup name="BusinessNodeForm">
import { computed, reactive, ref, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { CircleCloseFilled } from '@element-plus/icons-vue';
import { addBusinessNode, getBusinessNode, updateBusinessNode } from '@/api/businessNode/info';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { service_node_type } = toRefs<any>(proxy?.useDict('service_node_type'));

// 节点地址最大条数
const MAX_ADDRESS_COUNT = 5;

const initAddress = () => ({
  type: '',
  serviceUrl: '',
  apiUrl: ''
});

/** 节点地址行结构 */
interface AddressItem {
  type: string;
  serviceUrl: string;
  apiUrl: string;
}

const initForm = () => ({
  nodeId: undefined,
  entryName: '',
  enterpriseName: '',
  enterpriseIdentityid: '',
  addresses: [initAddress()],
  introduction: '',
  supportingDocuments: '',
  supportingDocumentsFilename: '',
  supDocOssId: '',
  supDocOssIdFileUrl: '',
  supDocOssIdOssIdFileUrl: '',
  version: '',
  csr: '',
  csrOssId: '',
  csrFileName: '',
  csrOssIdOssIdFileUrl: '',
  reserveNotes: '',
  status: '1'
});

const formRef = ref<FormInstance>();
const submitLoading = ref(false);
const form = reactive<Record<string, any>>(initForm());
const isCreate = computed(() => route.params.id === 'create');
// 类型化的节点地址列表，便于模板循环时获得正确的行索引类型
const addressList = computed<AddressItem[]>(() => form.addresses);

const isValidIpAddress = (value: string) => {
  const ipRegExp = /^(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)){3}$/;
  return ipRegExp.test(value);
};

const isValidDomain = (value: string) => {
  const domainRegExp = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `http://${value}`);
    return !(/\s/.test(value) || !domainRegExp.test(url.hostname) || url.username || url.password);
  } catch {
    return false;
  }
};

// 校验业务功能类型：必填且不能与其他行重复
const validateAddressType = (index: number) => (_rule: any, value: string, callback: (error?: Error) => void) => {
  if (!value) {
    callback(new Error('请选择业务功能类型'));
    return;
  }
  const duplicated = form.addresses.some((item: Record<string, any>, itemIndex: number) => itemIndex !== index && item.type === value);
  if (duplicated) {
    callback(new Error('业务功能类型不能重复'));
    return;
  }
  callback();
};

// 校验IP地址：必填、格式正确且不能与其他行重复
const validateAddressServiceUrl = (index: number) => (_rule: any, value: string, callback: (error?: Error) => void) => {
  if (!value) {
    callback(new Error('请输入IP地址'));
    return;
  }
  if (!isValidIpAddress(value)) {
    callback(new Error('请输入正确的IP地址'));
    return;
  }
  const duplicated = form.addresses.some((item: Record<string, any>, itemIndex: number) => itemIndex !== index && item.serviceUrl === value);
  if (duplicated) {
    callback(new Error('IP地址不能重复'));
    return;
  }
  callback();
};

// 校验域名：必填、格式正确且不能与其他行重复
const validateAddressApiUrl = (index: number) => (_rule: any, value: string, callback: (error?: Error) => void) => {
  if (!value) {
    callback(new Error('请输入域名'));
    return;
  }
  if (!isValidDomain(value)) {
    callback(new Error('请输入正确的域名'));
    return;
  }
  const duplicated = form.addresses.some((item: Record<string, any>, itemIndex: number) => itemIndex !== index && item.apiUrl === value);
  if (duplicated) {
    callback(new Error('域名不能重复'));
    return;
  }
  callback();
};

const addressTypeRules = (index: number) => [{ validator: validateAddressType(index), trigger: 'change' }];
const addressServiceUrlRules = (index: number) => [{ validator: validateAddressServiceUrl(index), trigger: 'blur' }];
const addressApiUrlRules = (index: number) => [{ validator: validateAddressApiUrl(index), trigger: 'blur' }];

const rules: FormRules = {
  entryName: [{ required: true, message: '请输入节点名称', trigger: 'blur' }],
  enterpriseName: [{ required: true, message: '请输入所属法人或其他组织名称', trigger: 'blur' }],
  enterpriseIdentityid: [{ required: true, message: '请输入所属法人或其他组织标识码', trigger: 'blur' }],
  introduction: [{ required: true, message: '请输入功能简介', trigger: 'blur' }],
  supDocOssId: [{ required: true, message: '请上传业务功能证明材料', trigger: 'change' }],
  version: [{ required: true, message: '请输入节点版本', trigger: 'blur' }],
  csrOssId: [{ required: true, message: '请上传凭证请求文件', trigger: 'change' }]
};

const handleSupportingDocumentUploaded = (data: { fileName: string; url: string }) => {
  form.supportingDocumentsFilename = data.fileName;
  form.supDocOssIdFileUrl = data.url;
  form.supDocOssIdOssIdFileUrl = data.url;
};

const handleCsrUploaded = (data: { fileName: string }) => {
  form.csrFileName = data.fileName;
};

// 删除业务功能证明材料后同步清空文件名与预览地址
const handleSupportingDocumentRemoved = () => {
  form.supportingDocumentsFilename = '';
  form.supDocOssIdFileUrl = '';
  form.supDocOssIdOssIdFileUrl = '';
};

// 删除凭证请求文件后同步清空文件名与预览地址
const handleCsrRemoved = () => {
  form.csrFileName = '';
  form.csrOssIdOssIdFileUrl = '';
};

// 兼容旧数据：旧结构 type/serviceUrl/apiUrl 为平铺字段，需转换为 addresses 数组
const normalizeAddresses = (data: Record<string, any> = {}) => {
  if (Array.isArray(data.addresses) && data.addresses.length) {
    return data.addresses.map((item: Record<string, any>) => ({
      type: String(item.type ?? ''),
      serviceUrl: item.serviceUrl ?? '',
      apiUrl: item.apiUrl ?? ''
    }));
  }
  if (data.type || data.serviceUrl || data.apiUrl) {
    return [
      {
        type: String(data.type ?? ''),
        serviceUrl: data.serviceUrl ?? '',
        apiUrl: data.apiUrl ?? ''
      }
    ];
  }
  return [initAddress()];
};

// 获取当前行可选的业务功能类型（排除其他行已选中的类型）
const getAvailableTypeOptions = (index: number) => {
  const usedTypes = form.addresses
    .filter((item: Record<string, any>, itemIndex: number) => itemIndex !== index && item.type)
    .map((item: Record<string, any>) => item.type);
  return (service_node_type.value || []).filter((option: Record<string, any>) => !usedTypes.includes(option.value));
};

// 是否可新增节点地址：不超过最大条数且仍有可选的业务功能类型
const canAddAddress = computed(() => {
  return form.addresses.length < MAX_ADDRESS_COUNT && getAvailableTypeOptions(form.addresses.length).length > 0;
});

// 新增一行节点地址
const handleAddAddress = () => {
  if (!canAddAddress.value) return;
  form.addresses.push(initAddress());
};

// 删除指定行节点地址，并清理行索引变化后残留的校验信息
const handleRemoveAddress = (index: number) => {
  form.addresses.splice(index, 1);
  formRef.value?.clearValidate(
    form.addresses.flatMap((_: Record<string, any>, itemIndex: number) => [
      `addresses.${itemIndex}.type`,
      `addresses.${itemIndex}.serviceUrl`,
      `addresses.${itemIndex}.apiUrl`
    ])
  );
};

const normalizeForm = (data: Record<string, any> = {}) => {
  const normalizedData = { ...data };
  delete normalizedData.remark;
  delete normalizedData.type;
  delete normalizedData.serviceUrl;
  delete normalizedData.apiUrl;
  return {
    ...initForm(),
    ...normalizedData,
    nodeId: data.nodeId ?? route.params.id,
    addresses: normalizeAddresses(data),
    csrFileName: data.csrFileName,
    csrOssIdOssIdFileUrl: data.csrOssIdOssIdFileUrl,
    supportingDocumentsFilename: data.supportingDocumentsFilename || data.supDocOssIdOssIdFileName,
    supDocOssIdFileUrl: data.supDocOssIdFileUrl || data.supDocOssIdOssIdFileUrl,
    supDocOssIdOssIdFileUrl: data.supDocOssIdOssIdFileUrl,
    reserveNotes: data.reserveNotes
  };
};

const buildSubmitData = () => {
  return {
    ...form,
    addresses: form.addresses,
    reserveNotes: form.reserveNotes
  };
};

// 加载编辑数据
const getDetail = async () => {
  if (isCreate.value) return;
  const params = {
    nodeId: route.params.id as string
  };
  const { data } = await getBusinessNode(params);
  Object.assign(form, normalizeForm(data || {}));
};

// 返回列表
const goBack = () => {
  router.back();
};

// 保存业务节点
const submitForm = () => {
  const submitData1 = buildSubmitData();
  console.log('submitData1: ', submitData1);
  formRef.value?.validate(async (valid) => {
    if (!valid) return;
    submitLoading.value = true;
    try {
      const submitData = buildSubmitData();
      isCreate.value ? await addBusinessNode(submitData) : await updateBusinessNode(submitData);
      ElMessage.success(isCreate.value ? '新增成功' : '修改成功');
      router.back();
    } finally {
      submitLoading.value = false;
    }
  });
};

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.business-node-form-page {
  // background: #f8f8fc;
  width: 100%;

  .detail-page-body {
    margin: 12px;
    padding: 34px 0 60px;
    background: #fff;
    border-radius: 8px;
  }
}

.form-wrap {
  width: 760px;
  margin: 0 auto;
  overflow: visible;
}

.name-input,
.textarea-field,
.address-panel {
  box-sizing: border-box;
  width: 560px;
  max-width: 560px;
}

.address-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: visible;

  .address-row {
    position: relative;
    width: 100%;
  }

  .address-fields {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    align-items: start;
    width: 100%;
  }

  .address-remove {
    position: absolute;
    top: 50%;
    left: 100%;
    margin-left: 16px;
    color: #c0c4cc;
    font-size: 16px;
    cursor: pointer;
    transform: translateY(-50%);

    &:hover {
      color: #909399;
    }
  }

  .address-add {
    display: flex;
    align-items: center;
  }

  :deep(.el-form-item),
  :deep(.el-form-item__content) {
    min-width: 0;
    margin-bottom: 0;
  }

  :deep(.el-input),
  :deep(.el-select) {
    width: 100%;
    min-width: 0;
  }
}

.field-label {
  margin-bottom: 8px;
  color: #303133;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
}

.textarea-field {
  :deep(.el-textarea__inner) {
    height: 120px;
  }
}

// 上传区/文本域/节点地址多行内容高度较大，label 需与内容顶部对齐，避免垂直居中
.textarea-form-item,
.upload-form-item,
.address-form-item {
  align-items: flex-start;

  :deep(.el-form-item__label) {
    align-items: flex-start;
    height: auto;
    padding-top: 0;
  }
}

.form-label-tooltip {
  display: inline-block;
  max-width: 84px;
  overflow: hidden;
  vertical-align: middle;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:deep(.el-form-item) {
  margin-bottom: 18px;
}

:deep(.el-form-item__label) {
  color: #303133;
  font-size: 14px;
  font-weight: 400;
}

:deep(.el-form-item.is-required:not(.is-no-asterisk).asterisk-left > .el-form-item__label::before),
:deep(.el-form-item.is-required:not(.is-no-asterisk).asterisk-left > .el-form-item__label-wrap > .el-form-item__label::before) {
  color: #ff5733;
}

@media (max-width: 768px) {
  .form-wrap,
  .name-input,
  .textarea-field,
  .address-panel {
    width: 100%;
  }

  .address-panel .address-fields {
    grid-template-columns: 1fr;
  }
}
</style>
