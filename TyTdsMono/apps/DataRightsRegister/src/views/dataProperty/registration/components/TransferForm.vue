<!--
  标题：         转让登记表单
  功能：         转让登记表单字段（可嵌入新增弹窗或独立弹窗），双列布局对齐原型
  当前版本：     1.1
  创建信息：     Created by 杨一良 on 2026-08-06
  修改记录：
  修改人：        杨一良
    -  2026-08-06：按原型实现转让登记双列表单（权利互斥、期限模式、证明文件）
    -  2026-08-18：对接转让登记接口字段（页面回填、受让人远程搜索、提交参数映射）
    -  2026-08-18：受让方先选 dt_org_type，再按名称模糊搜索；未选类型时名称置灰
    -  2026-08-18：转让权利内容按原型对齐（权利类型 / 双附件 ossId、otherOssId）
    -  2026-08-18：重新提交受让方改从 dataPropertyTransVo 回填
    -  2026-08-21：转让权利类型按 getInfo 返回为 1 的项展示；提交三字段未选默认 0
    -  2026-08-21：受让方名称展开时走防抖搜索，避免与 remote-method 重复请求触发防重复提交提示
    -  2026-08-27：证明文件上传改为 DragFileUpload，展示上传进度
    -  2026-08-28：转让方类型与受让方一致，统一用字典 dt_org_type
    -  2026-09-04：受让方为自然人时提交带上 identityId
    -  2026-09-23：重新提交回填 typeInfo 权利、申请表附件，并保留 identityId
-->
<template>
  <el-form ref="formRef" :model="formData" :rules="rules" class="registration-form transfer-form" label-width="140px">
    <el-form-item label="数据名称" prop="dataName">
      <el-input v-model="formData.dataName" placeholder="请输入数据名称（建议包含时间、地域、行业、内容、数据类型）" disabled clearable />
    </el-form-item>

    <div class="form-section">
      <div class="form-section-title">转让方信息</div>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="转让方名称" prop="transferorName">
            <el-input v-model="formData.transferorName" placeholder="请输入转让方名称全称" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="转让方类型" prop="transferorType">
            <el-select v-model="formData.transferorType" placeholder="请选择转让方类型" clearable style="width: 100%">
              <el-option v-for="item in dt_org_type" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="证件号码" prop="transferorIdNo">
            <el-input v-model="formData.transferorIdNo" placeholder="请输入证件号码" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系人" prop="transferorContact">
            <el-input v-model="formData.transferorContact" placeholder="请输入联系人" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系电话" prop="transferorPhone">
            <el-input v-model="formData.transferorPhone" placeholder="请输入联系电话" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系地址" prop="transferorAddress">
            <el-input v-model="formData.transferorAddress" placeholder="请输入详细地址" clearable />
          </el-form-item>
        </el-col>
      </el-row>
    </div>

    <div class="form-section">
      <div class="form-section-title">受让方信息</div>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="受让方类型" prop="transfereeType">
            <el-select
              v-model="formData.transfereeType"
              placeholder="请选择受让方类型"
              clearable
              style="width: 100%"
              @change="handleTransfereeTypeChange"
            >
              <el-option v-for="item in dt_org_type" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="受让方名称" prop="transfereeName">
            <el-select
              v-model="selectedTransfereeKey"
              filterable
              remote
              clearable
              :disabled="!canSearchTransferee"
              :placeholder="canSearchTransferee ? '请输入受让方名称搜索' : '请先选择受让方类型'"
              :remote-method="handleSearchTransferee"
              :loading="transfereeLoading"
              style="width: 100%"
              @visible-change="handleTransfereeVisibleChange"
              @change="handleTransfereeSelect"
            >
              <el-option
                v-for="item in transfereeOptions"
                :key="getTransfereeKey(item)"
                :label="item.applicantName"
                :value="getTransfereeKey(item)"
              />
            </el-select>
          </el-form-item>
        </el-col>

        <el-col :span="12">
          <el-form-item label="证件号码" prop="transfereeIdNo">
            <el-input v-model="formData.transfereeIdNo" placeholder="请输入证件号码" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系人" prop="transfereeContact">
            <el-input v-model="formData.transfereeContact" placeholder="请输入联系人" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系电话" prop="transfereePhone">
            <el-input v-model="formData.transfereePhone" placeholder="请输入联系电话" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系地址" prop="transfereeAddress">
            <el-input v-model="formData.transfereeAddress" placeholder="请输入详细地址" clearable />
          </el-form-item>
        </el-col>
      </el-row>
    </div>

    <div class="form-section">
      <div class="form-section-title">转让权利内容</div>
      <el-form-item label="转让权利类型" prop="transferRights">
        <el-checkbox-group v-model="formData.transferRights" class="rights-group">
          <el-checkbox v-for="item in visibleRightOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </el-checkbox>
        </el-checkbox-group>
      </el-form-item>
      <el-form-item label="权利行使范围" prop="exerciseScope">
        <el-input v-model="formData.exerciseScope" placeholder="业务场景、行业、地域限制" clearable />
      </el-form-item>
      <el-form-item label="转让数据范围" prop="transferDataScope">
        <el-input
          v-model="formData.transferDataScope"
          type="textarea"
          :rows="3"
          placeholder="描述转让的数据集范围，是否全部转让、部分转让；若是部分转让需要写明子集范围"
          clearable
        />
      </el-form-item>
      <el-form-item label="补充约定说明" prop="supplementRemark">
        <el-input v-model="formData.supplementRemark" type="textarea" :rows="3" placeholder="其他约定" clearable />
      </el-form-item>
    </div>

    <div class="form-section">
      <div class="form-section-title">证明文件</div>
      <el-form-item label="转让登记申请表" prop="ossId" class="upload-form-item">
        <drag-file-upload
          v-model="formData.ossId"
          :file-type="proofFileTypes"
          :file-size="10"
          :file-name="applicationFileName"
          :file-url="applicationFileUrl"
          tip="支持.rar .zip .doc .docx .pdf，单个不超过10MB"
          :http-request="handleOssUpload"
          @uploaded="handleApplicationUploaded"
          @removed="handleApplicationRemoved"
        />
      </el-form-item>
      <el-form-item label="其他文件" prop="otherOssId" class="upload-form-item">
        <drag-file-upload
          v-model="formData.otherOssId"
          :file-type="proofFileTypes"
          :file-size="10"
          :file-name="otherFileName"
          :file-url="otherFileUrl"
          tip="支持.rar .zip .doc .docx .pdf，单个不超过10MB"
          :http-request="handleOssUpload"
          @uploaded="handleOtherUploaded"
          @removed="handleOtherRemoved"
        />
      </el-form-item>
    </div>
  </el-form>
</template>

<script lang="ts" setup name="TransferForm">
import { computed, getCurrentInstance, reactive, ref, toRefs } from 'vue';
import { type FormInstance, type FormRules } from 'element-plus';
import {
  uploadDataPropertyOssFile,
  resolveOssEchoFile,
  DATA_PROPERTY_OSS_FILE_TYPES
} from '@/api/dataProperty/oss';
import type { DragFileUploadHttpRequest, DragFileUploadResult } from '@/components/DragFileUpload/types';
import {
  listTransferee,
  type DataPropertyTransVo,
  type DataPropertyTransferPayload,
  type TransferRegisterPageVo,
  type TransfereeListVo
} from '@/api/dataProperty/registration';

const { proxy } = getCurrentInstance() as any;
const { dt_org_type } = toRefs<any>(proxy?.useDict('dt_org_type'));

/** 权利类型：持有权 / 使用权 / 经营权（value 对应表单勾选值） */
const RIGHT_TYPE_OPTIONS = [
  { label: '持有权', value: '0', flagKey: 'ownership' as const },
  { label: '使用权', value: '1', flagKey: 'usageRights' as const },
  { label: '经营权', value: '2', flagKey: 'managementRights' as const }
] as const;

type RightFlagKey = (typeof RIGHT_TYPE_OPTIONS)[number]['flagKey'];

const proofFileTypes = [...DATA_PROPERTY_OSS_FILE_TYPES.data_property];
const applicationFileName = ref('');
const applicationFileUrl = ref('');
const otherFileName = ref('');
const otherFileUrl = ref('');

interface FormData {
  dataName: string;
  transferorName: string;
  transferorType: string;
  transferorIdNo: string;
  transferorContact: string;
  transferorPhone: string;
  transferorAddress: string;
  transfereeName: string;
  transfereeType: string;
  transfereeIdNo: string;
  transfereeContact: string;
  transfereePhone: string;
  transfereeAddress: string;
  transfereeCreditCode: string;
  /** 受让方身份 ID（自然人列表项带回） */
  identityId: string;
  transferRights: string[];
  exerciseScope: string;
  transferDataScope: string;
  ossId: string;
  otherOssId: string;
  supplementRemark: string;
}

const formRef = ref<FormInstance>();
const transfereeOptions = ref<TransfereeListVo[]>([]);
const selectedTransfereeKey = ref('');
const transfereeLoading = ref(false);
/** getInfo 返回为 1 的权利类型，才展示对应勾选框 */
const availableRightValues = ref<string[]>([]);
let transfereeSearchTimer: ReturnType<typeof setTimeout> | undefined;

/** 表单初始值 */
const getInitialFormData = (): FormData => ({
  dataName: '',
  transferorName: '',
  transferorType: '',
  transferorIdNo: '',
  transferorContact: '',
  transferorPhone: '',
  transferorAddress: '',
  transfereeName: '',
  transfereeType: '',
  transfereeIdNo: '',
  transfereeContact: '',
  transfereePhone: '',
  transfereeAddress: '',
  transfereeCreditCode: '',
  identityId: '',
  transferRights: [],
  exerciseScope: '',
  transferDataScope: '',
  ossId: '',
  otherOssId: '',
  supplementRemark: ''
});

const formData = reactive<FormData>(getInitialFormData());

/** 未选择受让方类型时，名称不可搜索 */
const canSearchTransferee = computed(() => !!formData.transfereeType);

/** 仅展示当前产权具备（接口返回为 1）的权利勾选框 */
const visibleRightOptions = computed(() =>
  RIGHT_TYPE_OPTIONS.filter((item) => availableRightValues.value.includes(item.value))
);

const rules: FormRules = {
  dataName: [{ required: true, message: '请输入数据名称', trigger: 'blur' }],
  transferorName: [{ required: true, message: '请输入转让方名称', trigger: 'blur' }],
  transferorType: [{ required: true, message: '请选择转让方类型', trigger: 'change' }],
  transferorIdNo: [{ required: true, message: '请输入证件号码', trigger: 'blur' }],
  transferorContact: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  transferorPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  transferorAddress: [{ required: true, message: '请输入联系地址', trigger: 'blur' }],
  transfereeName: [{ required: true, message: '请选择受让方名称', trigger: 'change' }],
  transfereeType: [{ required: true, message: '请选择受让方类型', trigger: 'change' }],
  transfereeIdNo: [{ required: true, message: '请输入证件号码', trigger: 'blur' }],
  transfereeContact: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  transfereePhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  transfereeAddress: [{ required: true, message: '请输入联系地址', trigger: 'blur' }],
  transferRights: [{ type: 'array', required: true, min: 1, message: '请选择转让权利类型', trigger: 'change' }],
  exerciseScope: [{ required: true, message: '请输入权利行使范围', trigger: 'blur' }],
  transferDataScope: [{ required: true, message: '请输入转让数据范围', trigger: 'blur' }],
  ossId: [{ required: true, message: '请上传转让登记申请表', trigger: 'change' }]
};

/** 业务 OSS 上传 */
const handleOssUpload: DragFileUploadHttpRequest = async ({ file, onProgress }) => {
  const res = await uploadDataPropertyOssFile('data_property', file, { onProgress });
  return {
    ossId: res.ossId,
    fileName: res.originalName || res.name || file.name,
    url: res.url
  };
};

const handleApplicationUploaded = (data: DragFileUploadResult) => {
  applicationFileName.value = data.fileName || '';
  applicationFileUrl.value = data.url || '';
  formRef.value?.validateField('ossId');
};

const handleApplicationRemoved = () => {
  applicationFileName.value = '';
  applicationFileUrl.value = '';
  formRef.value?.validateField('ossId');
};

const handleOtherUploaded = (data: DragFileUploadResult) => {
  otherFileName.value = data.fileName || '';
  otherFileUrl.value = data.url || '';
};

const handleOtherRemoved = () => {
  otherFileName.value = '';
  otherFileUrl.value = '';
};

/** 受让人选项唯一键：信用代码 + 名称 */
const getTransfereeKey = (item?: TransfereeListVo | null) => {
  if (!item) return '';
  const creditCode = item.creditCode || item.applicantCertNo || '';
  const name = item.applicantName || '';
  return `${creditCode}::${name}`;
};

/** 权利勾选转为接口 0/1 标识（未选默认 0） */
const toRightFlag = (rights: string[], value: string) => (rights.includes(value) ? '1' : '0');

/** 解析 typeInfo JSON 为权利标识 */
const parseTypeInfo = (typeInfo?: string | null): Partial<Record<RightFlagKey, string>> => {
  if (!typeInfo) return {};
  try {
    const parsed = JSON.parse(typeInfo) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return {
      ownership: parsed.ownership == null ? undefined : String(parsed.ownership),
      usageRights: parsed.usageRights == null ? undefined : String(parsed.usageRights),
      managementRights: parsed.managementRights == null ? undefined : String(parsed.managementRights)
    };
  } catch {
    return {};
  }
};

/** 合并 typeInfo 与扁平权利字段 */
const resolveRightFlags = (source?: (Partial<Record<RightFlagKey, string>> & { typeInfo?: string }) | null) => {
  const fromTypeInfo = parseTypeInfo(source?.typeInfo);
  return {
    ownership: fromTypeInfo.ownership ?? source?.ownership ?? '',
    usageRights: fromTypeInfo.usageRights ?? source?.usageRights ?? '',
    managementRights: fromTypeInfo.managementRights ?? source?.managementRights ?? ''
  };
};

/** 从权利标识字段解析可展示的勾选值（仅 flag=1） */
const resolveAvailableRightValues = (source?: (Partial<Record<RightFlagKey, string>> & { typeInfo?: string }) | null) => {
  const flags = resolveRightFlags(source);
  return RIGHT_TYPE_OPTIONS.filter((item) => String(flags[item.flagKey] ?? '') === '1').map((item) => item.value);
};

/** 从权利标识字段解析已勾选值（仅 flag=1，且须在可选项内） */
const resolveSelectedRightValues = (source?: (Partial<Record<RightFlagKey, string>> & { typeInfo?: string }) | null) => {
  const available = new Set(availableRightValues.value);
  const flags = resolveRightFlags(source);
  return RIGHT_TYPE_OPTIONS.filter((item) => available.has(item.value) && String(flags[item.flagKey] ?? '') === '1').map(
    (item) => item.value
  );
};

/** 用受让人列表项回填受让方（不覆盖已选类型） */
const applyTransferee = (item?: TransfereeListVo | null) => {
  if (!item) {
    selectedTransfereeKey.value = '';
    formData.transfereeName = '';
    formData.transfereeIdNo = '';
    formData.transfereeContact = '';
    formData.transfereePhone = '';
    formData.transfereeAddress = '';
    formData.transfereeCreditCode = '';
    formData.identityId = '';
    return;
  }
  selectedTransfereeKey.value = getTransfereeKey(item);
  formData.transfereeName = item.applicantName || '';
  formData.transfereeIdNo = item.applicantCertNo || item.creditCode || '';
  formData.transfereeContact = item.applicantContactName || '';
  formData.transfereePhone = item.applicantPhone || '';
  formData.transfereeAddress = item.applicantAddress || '';
  formData.transfereeCreditCode = item.creditCode || item.applicantCertNo || '';
  formData.identityId = item.identityId || '';
};

/** 切换受让方类型：清空已选名称并重新按类型搜索 */
const handleTransfereeTypeChange = () => {
  applyTransferee(null);
  transfereeOptions.value = [];
  formRef.value?.clearValidate('transfereeName');
};

/** 搜索受让人列表 */
const loadTransfereeOptions = async (keyword = '') => {
  if (!formData.transfereeType) {
    transfereeOptions.value = [];
    return;
  }
  transfereeLoading.value = true;
  try {
    const res = (await listTransferee({
      orgType: formData.transfereeType,
      applicantName: keyword.trim(),
      pageNum: 1,
      pageSize: 20
    })) as unknown as { rows?: TransfereeListVo[] };
    transfereeOptions.value = res.rows ?? [];
  } catch (err) {
    console.error('查询受让人列表失败：', err);
    transfereeOptions.value = [];
  } finally {
    transfereeLoading.value = false;
  }
};

/** 受让方名称远程搜索 */
const handleSearchTransferee = (query: string) => {
  if (!canSearchTransferee.value) return;
  if (transfereeSearchTimer) clearTimeout(transfereeSearchTimer);
  transfereeSearchTimer = setTimeout(() => {
    loadTransfereeOptions(query);
  }, 300);
};

/** 下拉展开时预加载受让人（走防抖，避免与 remote-method 同参连发） */
const handleTransfereeVisibleChange = (visible: boolean) => {
  if (!visible || !canSearchTransferee.value) return;
  if (!transfereeOptions.value.length) {
    handleSearchTransferee('');
  }
};

/** 选择受让人 */
const handleTransfereeSelect = (key: string) => {
  if (!key) {
    applyTransferee(null);
    return;
  }
  const hit = transfereeOptions.value.find((item) => getTransfereeKey(item) === key);
  applyTransferee(hit);
  formRef.value?.validateField('transfereeName');
};

/** 用行数据预填（证书期限、数据名称兜底） */
const fillFromRow = (row?: Record<string, unknown>) => {
  if (!row) return;
  if (!formData.dataName) {
    formData.dataName = String(row.dataName || row.propertyName || '');
  }
};

/** 用转让登记页面数据回填转让方，并按权利标识过滤勾选框 */
const fillFromPageData = (vo?: TransferRegisterPageVo | null) => {
  if (!vo) return;
  formData.dataName = vo.dataName || formData.dataName;
  formData.transferorName = vo.applicantName || '';
  formData.transferorType = vo.applicantType || '';
  formData.transferorIdNo = vo.applicantCertNo || '';
  formData.transferorContact = vo.applicantContactName || '';
  formData.transferorPhone = vo.applicantPhone || '';
  formData.transferorAddress = vo.applicantAddress || '';
  availableRightValues.value = resolveAvailableRightValues(vo);
  // 仅保留仍可选的勾选，避免隐藏项残留
  formData.transferRights = formData.transferRights.filter((value) => availableRightValues.value.includes(value));
};

/** 用转让第三方 / 详情中的受让方信息回填（重新提交） */
const fillTransfereeFromChange = async (source?: DataPropertyTransVo | null) => {
  if (!source?.applicantName && !source?.applicantCertNo) return;
  formData.transfereeType = source?.applicantType || formData.transfereeType;
  const seed: TransfereeListVo = {
    applicantName: source?.applicantName,
    applicantType: source?.applicantType,
    applicantCertNo: source?.applicantCertNo,
    applicantContactName: source?.applicantContactName,
    applicantPhone: source?.applicantPhone,
    applicantAddress: source?.applicantAddress,
    creditCode: source?.applicantCertNo,
    identityId: source?.identityId
  };
  applyTransferee(seed);
  transfereeOptions.value = [seed];
  if (source?.transferScopeOfData) {
    formData.transferDataScope = source.transferScopeOfData;
  }
  if (source?.transferGeographicalScope) {
    formData.exerciseScope = source.transferGeographicalScope;
  }
  // 重新提交：回填上次已选权利（typeInfo 或扁平字段，并入可选项）
  const selectedFromSource = resolveAvailableRightValues(source);
  if (selectedFromSource.length) {
    availableRightValues.value = Array.from(new Set([...availableRightValues.value, ...selectedFromSource]));
  }
  const selectedRights = resolveSelectedRightValues(source);
  if (selectedRights.length) {
    formData.transferRights = selectedRights;
  }

  const appEcho = resolveOssEchoFile({ ossId: source.ossId, fileJson: source.fileJson, fileUrl: source.fileUrl });
  if (appEcho.ossId) {
    formData.ossId = appEcho.ossId;
    applicationFileName.value = appEcho.name || '';
    applicationFileUrl.value = appEcho.url || '';
  }
  const otherEcho = resolveOssEchoFile({ ossId: source.otherOssId, fileJson: source.otherFileJson });
  if (otherEcho.ossId) {
    formData.otherOssId = otherEcho.ossId;
    otherFileName.value = otherEcho.name || '';
    otherFileUrl.value = otherEcho.url || '';
  }
  if (source.remark) {
    formData.supplementRemark = source.remark;
  }

  const keyword = source?.applicantName || source?.applicantCertNo || '';
  if (!keyword || !formData.transfereeType) return;
  await loadTransfereeOptions(keyword);
  const hit =
    transfereeOptions.value.find((item) => item.creditCode && item.creditCode === source?.applicantCertNo) ||
    transfereeOptions.value.find((item) => item.applicantCertNo && item.applicantCertNo === source?.applicantCertNo) ||
    transfereeOptions.value.find((item) => item.applicantName === source?.applicantName);
  if (hit) {
    applyTransferee({ ...seed, ...hit, identityId: hit.identityId || seed.identityId });
  }
};

/** 重置表单 */
const reset = () => {
  Object.assign(formData, getInitialFormData());
  applicationFileName.value = '';
  applicationFileUrl.value = '';
  otherFileName.value = '';
  otherFileUrl.value = '';
  transfereeOptions.value = [];
  selectedTransfereeKey.value = '';
  transfereeLoading.value = false;
  availableRightValues.value = [];
  formRef.value?.clearValidate();
};

/** 校验表单 */
const validate = async () => {
  if (!formRef.value) return false;
  return formRef.value.validate().catch(() => false);
};

/** 组装转让登记提交参数（不含 propertyId） */
const getSubmitPayload = (): Omit<DataPropertyTransferPayload, 'propertyId'> => {
  const payload: Omit<DataPropertyTransferPayload, 'propertyId'> = {
    applicantName: formData.transferorName.trim(),
    applicantType: formData.transferorType,
    applicantCertNo: formData.transferorIdNo.trim(),
    applicantContactName: formData.transferorContact.trim(),
    applicantPhone: formData.transferorPhone.trim(),
    applicantAddress: formData.transferorAddress.trim(),
    otherApplicantName: formData.transfereeName.trim(),
    otherApplicantType: formData.transfereeType,
    otherApplicantCertNo: formData.transfereeIdNo.trim(),
    otherApplicantContactName: formData.transfereeContact.trim(),
    otherApplicantPhone: formData.transfereePhone.trim(),
    otherApplicantAddress: formData.transfereeAddress.trim(),
    otherCreditCode: formData.transfereeCreditCode.trim(),
    remark: formData.supplementRemark.trim(),
    transferScopeOfData: formData.transferDataScope.trim(),
    transferGeographicalScope: formData.exerciseScope.trim(),
    ossId: formData.ossId,
    ownership: toRightFlag(formData.transferRights, '0'),
    usageRights: toRightFlag(formData.transferRights, '1'),
    managementRights: toRightFlag(formData.transferRights, '2')
  };
  if (formData.otherOssId) {
    payload.otherOssId = formData.otherOssId;
  }
  // 受让方为自然人（dt_org_type = 0）时提交 identityId
  if (String(formData.transfereeType) === '0' && formData.identityId) {
    payload.identityId = formData.identityId;
  }
  return payload;
};

defineExpose({ reset, fillFromRow, fillFromPageData, fillTransfereeFromChange, validate, getSubmitPayload });
</script>

<style lang="scss" scoped>
.transfer-form {
  :deep(.el-form-item) {
    margin-bottom: 18px;
  }

  :deep(.el-form-item__label) {
    color: #3d3d3d;
    font-size: 14px;
  }

  :deep(.el-form-item__content) {
    min-height: 32px;
    align-items: center;
  }

  :deep(.el-input__wrapper),
  :deep(.el-textarea__inner),
  :deep(.el-select__wrapper) {
    background-color: #f7f8fa;
    box-shadow: none;
  }

  :deep(.el-input__wrapper:hover),
  :deep(.el-select__wrapper:hover),
  :deep(.el-textarea__inner:hover) {
    box-shadow: 0 0 0 1px #dce3ee inset;
  }

  :deep(.el-input__wrapper.is-focus),
  :deep(.el-select__wrapper.is-focused) {
    box-shadow: 0 0 0 1px var(--el-color-primary) inset !important;
  }

  :deep(.el-textarea__inner) {
    min-height: 72px;
  }
}

.form-section {
  & + & {
    margin-top: 8px;
  }
}

.form-section-title {
  margin: 4px 0 16px;
  padding-left: 10px;
  border-left: 3px solid var(--el-color-primary);
  color: #1f2937;
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
}

.rights-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 16px;
  min-height: 32px;

  :deep(.el-checkbox) {
    margin-right: 0;
    height: 32px;
  }
}

.upload-form-item {
  :deep(.drag-file-upload) {
    max-width: 100%;
  }
}
</style>
