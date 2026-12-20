<!--
  标题：         index.vue
  功能：         发布需求页面
  说明：         [补充说明（如使用场景、注意事项等）]
  当前版本：     1.0
  创建信息：     Created by  黄斌斌 on 2026-06-27
  修改记录：
  修改人：        黄斌斌
    -  2026-06-27：[修改内容]
    -  2026-08-04：补充材料改用 DragFileUpload 公共组件
              CodeBuddy - 2026-09-23：需求方邮箱增加格式校验（非必填，填写时校验）
  修改人：       沈鑫
              CodeBuddy -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
 -->
<template>
  <div class="demand-publish">
    <div class="demand-publish__inner">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="140px">
        <section class="publish-section">
          <h2 class="publish-section__title">需求信息</h2>
          <div class="publish-form">
            <el-form-item label="需求标题" prop="demandTitle">
              <el-input v-model="form.demandTitle" placeholder="请输入需求标题" maxlength="50" show-word-limit />
            </el-form-item>
            <el-form-item label="需求类型" prop="demandType">
              <el-select v-model="form.demandType" placeholder="请选择需求类型" clearable>
                <el-option v-for="item in trade_demand_type" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="产品类型" prop="productType">
              <el-select v-model="form.productType" placeholder="请选择产品类型" clearable>
                <el-option v-for="item in product_type" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="行业分类" prop="industryCatId">
              <el-select v-model="form.industryCatId" placeholder="请选择行业分类" clearable>
                <el-option v-for="item in industryOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="需求优先级" prop="demandPriority">
              <el-radio-group v-model="form.demandPriority">
                <el-radio v-for="item in demand_priority" :key="item.value" :value="item.value">{{ item.label }}</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="需求预算" prop="budgetType" required class="budget-form-item">
              <div class="budget-options">
                <el-checkbox :model-value="form.budgetType === 'negotiable'" @click.prevent="handleBudgetTypeChange('negotiable')">
                  一事一议 (面议)
                </el-checkbox>
                <el-checkbox :model-value="form.budgetType === 'custom'" @click.prevent="handleBudgetTypeChange('custom')"> 自定义 </el-checkbox>
                <div v-if="form.budgetType === 'custom'" class="budget-range">
                  <el-form-item prop="demandBudgetMin" class="budget-form-item__field">
                    <el-input maxlength="12" v-model="form.demandBudgetMin" placeholder="请输入预算下限" />
                    <span style="margin-left: 10px">元</span>
                  </el-form-item>
                  <span class="budget-range__sep">-</span>
                  <el-form-item prop="demandBudgetMax" class="budget-form-item__field">
                    <el-input maxlength="12" v-model="form.demandBudgetMax" placeholder="请输入预算上限" />
                    <span style="margin-left: 10px">元</span>
                  </el-form-item>
                </div>
              </div>
            </el-form-item>
            <el-form-item label="需求概述" prop="demandOverview">
              <el-input v-model="form.demandOverview" type="textarea" :rows="4" placeholder="请输入需求概述" maxlength="128" show-word-limit />
            </el-form-item>
            <el-form-item label="需求背景" prop="demandBackground">
              <el-input v-model="form.demandBackground" type="textarea" :rows="4" placeholder="请输入需求背景" maxlength="128" show-word-limit />
            </el-form-item>
            <el-form-item label="需求描述" prop="demandDescribe">
              <el-input v-model="form.demandDescribe" type="textarea" :rows="4" placeholder="请输入需求描述" maxlength="128" show-word-limit />
            </el-form-item>
            <el-form-item label="需求截止时间" prop="deadlineType" required class="budget-form-item">
              <div class="budget-options">
                <el-checkbox :model-value="form.deadlineType === 'longTerm'" @click.prevent="handleDeadlineTypeChange('longTerm')">
                  长期有效
                </el-checkbox>
                <el-checkbox :model-value="form.deadlineType === 'custom'" @click.prevent="handleDeadlineTypeChange('custom')"> 自定义 </el-checkbox>
                <el-form-item v-if="form.deadlineType === 'custom'" class="budget-form-item__field deadline-picker">
                  <el-date-picker
                    v-model="form.demandDeadline"
                    type="date"
                    placeholder="年/月/日"
                    value-format="YYYY-MM-DD HH:mm:ss"
                    :disabled-date="disabledDate"
                    @change="handleDeadlineChange"
                  />
                </el-form-item>
              </div>
            </el-form-item>
            <el-form-item label="补充材料" prop="fileList">
              <DragFileUpload
                v-model="attachmentOssId"
                class="attachment-upload"
                :file-type="['doc', 'docx', 'pdf', 'ppt']"
                drag-text="点击或将文件拖拽到这里上传"
                @uploaded="handleAttachmentUploaded"
                @removed="handleAttachmentRemoved"
              />
            </el-form-item>
            <el-form-item label="是否涉及个人信息" prop="demandPersonPrivacy">
              <el-radio-group v-model="form.demandPersonPrivacy">
                <el-radio :value="1">是</el-radio>
                <el-radio :value="0">否</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="交付方式" prop="demandPrivateWay">
              <el-radio-group v-model="form.demandPrivateWay">
                <el-radio v-for="item in delivery_type" :key="item.value" :value="item.value">{{ item.label }}</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="数据时间范围" prop="dataTimeRange">
              <el-date-picker
                v-model="form.dataTimeRange"
                type="daterange"
                range-separator="-"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
            <el-form-item label="更新周期需求" prop="demandUpdatePeriod">
              <el-select v-model="form.demandUpdatePeriod" placeholder="请选择更新周期需求" clearable>
                <el-option v-for="item in update_period" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="需求限制信息" prop="demandLimitInto">
              <el-input v-model="form.demandLimitInto" type="textarea" :rows="4" placeholder="请输入需求限制信息" maxlength="128" show-word-limit />
            </el-form-item>
            <el-form-item label="其他" prop="demandOther">
              <el-input v-model="form.demandOther" type="textarea" :rows="4" placeholder="请输入其他" maxlength="128" show-word-limit />
            </el-form-item>
          </div>
        </section>

        <section class="publish-section">
          <h2 class="publish-section__title">需求方信息</h2>
          <div class="publish-form">
            <el-form-item label="需求方名称" prop="demandRequesterName">
              <el-input maxlength="20" v-model="form.demandRequesterName" placeholder="请输入需求方名称" />
            </el-form-item>
            <el-form-item label="需求方联系人" prop="demandContactName">
              <el-input maxlength="20" v-model="form.demandContactName" placeholder="请输入需求方联系人" />
            </el-form-item>
            <el-form-item label="需求方电话" prop="demandContactPhone">
              <el-input maxlength="11" v-model="form.demandContactPhone" placeholder="请输入需求方电话" />
            </el-form-item>
            <el-form-item label="需求方邮箱" prop="demandContactEmail">
              <el-input v-model="form.demandContactEmail" placeholder="请输入需求方邮箱" />
            </el-form-item>
            <el-form-item label="需求方地址" prop="demandContactAddress">
              <el-input
                maxlength="
              128"
                v-model="form.demandContactAddress"
                placeholder="请输入详细地址"
              />
            </el-form-item>
          </div>
        </section>
        <div class="publish-form__actions">
          <button type="button" class="action-btn" @click="handleCancel">取消</button>
          <button type="button" class="action-btn action-btn--primary" @click="handleSubmit">发布</button>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { DemandPublishParams } from '@/api/portal/demandHall/types';
import { publishDemand } from '@/api/portal/demandHall';
import { getIndustryClassificationOptions, IndustryOption } from '@/utils/industryClassification';
import DragFileUpload from '@/components/DragFileUpload/index.vue';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';

interface DemandPublishForm extends DemandPublishParams {
  dataTimeRange: [string, string] | null;
  budgetType: 'negotiable' | 'custom' | null;
  deadlineType: 'longTerm' | 'custom' | null;
}
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const formRef = ref<FormInstance>();
/** 补充材料 ossId（DragFileUpload v-model） */
const attachmentOssId = ref('');
// 产品类型
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
// 需求类型
const { trade_demand_type } = toRefs<any>(proxy?.useDict('trade_demand_type'));
// 行业分类
const { update_period } = toRefs<any>(proxy?.useDict('update_period'));
// 等级
const { demand_priority } = toRefs<any>(proxy?.useDict('demand_priority'));
// 交付方式
const { delivery_type } = toRefs<any>(proxy?.useDict('delivery_type'));
const industryOptions = ref<IndustryOption[]>([]);

// 表单初始化
const form = reactive<DemandPublishForm>({
  demandTitle: '',
  demandType: null,
  productType: '',
  industryCatId: null,
  demandBudgetMin: null,
  demandBudgetMax: null,
  budgetType: null,
  demandPriority: null,
  demandBackground: '',
  demandOverview: '',
  demandDescribe: '',
  demandDeadline: '',
  deadlineType: null,
  demandPersonPrivacy: null,
  demandPrivateWay: null,
  demandDataStart: '',
  demandDataEnd: '',
  demandUpdatePeriod: '',
  demandLimitInto: '',
  demandOther: '',
  demandRequesterName: '',
  demandContactName: '',
  demandContactPhone: '',
  demandContactEmail: '',
  demandContactAddress: '',
  dataTimeRange: null,
  fileList: []
});

/** 补充材料上传成功：同步提交用 fileList */
const handleAttachmentUploaded = (data: DragFileUploadResult) => {
  form.fileList = [
    {
      ossId: data.ossId,
      fileName: data.fileName,
      fileUrl: data.url
    }
  ];
};

/** 补充材料删除 */
const handleAttachmentRemoved = () => {
  form.fileList = [];
};

const POSITIVE_INTEGER_REG = /^[1-9]\d*$/;

const handleBudgetTypeChange = (type: 'negotiable' | 'custom') => {
  form.budgetType = type;
  if (type === 'negotiable') {
    form.demandBudgetMin = null;
    form.demandBudgetMax = null;
    formRef.value?.clearValidate(['demandBudgetMin', 'demandBudgetMax']);
  }
  formRef.value?.validateField('budgetType');
};

// 加载行业分类选项
const loadIndustryOptions = async () => {
  industryOptions.value = await getIndustryClassificationOptions();
};

const handleDeadlineTypeChange = (type: 'longTerm' | 'custom') => {
  form.deadlineType = type;
  if (type === 'longTerm') {
    form.demandDeadline = '';
  }
  formRef.value?.validateField('deadlineType');
};

const handleDeadlineChange = () => {
  formRef.value?.validateField('deadlineType');
};

const validatePositiveInteger = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
  if (!POSITIVE_INTEGER_REG.test(String(value))) {
    callback(new Error('请输入正整数'));
    return;
  }
  callback();
};

const validateDemandBudgetMin = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
  if (form.budgetType !== 'custom') {
    callback();
    return;
  }
  if (value === null || value === '') {
    callback(new Error('请输入下限价格'));
    return;
  }
  validatePositiveInteger(_rule, value, (error) => {
    if (error) {
      callback(error);
      return;
    }
    if (form.demandBudgetMax != null) {
      formRef.value?.validateField('demandBudgetMax');
    }
    callback();
  });
};

const validateDemandBudgetMax = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
  if (form.budgetType !== 'custom') {
    callback();
    return;
  }
  if (value === null || value === '') {
    callback(new Error('请输入上限价格'));
    return;
  }
  validatePositiveInteger(_rule, value, (error) => {
    if (error) {
      callback(error);
      return;
    }
    const min = form.demandBudgetMin;
    if (min != null && Number(value) < Number(min)) {
      callback(new Error('上限价格不能低于下限价格'));
      return;
    }
    callback();
  });
};

const validateDeadlineType = (_rule: unknown, _value: unknown, callback: (error?: Error) => void) => {
  if (!form.deadlineType) {
    callback(new Error('请选择'));
    return;
  }
  if (form.deadlineType === 'custom' && !form.demandDeadline) {
    callback(new Error('请选择需求截止时间'));
    return;
  }
  callback();
};

// 表单验证规则
const rules: FormRules = {
  demandTitle: [{ required: true, message: '请输入需求标题', trigger: 'blur' }],
  demandType: [{ required: true, message: '请选择需求类型', trigger: 'change' }],
  productType: [{ required: true, message: '请选择产品类型', trigger: 'change' }],
  industryCatId: [{ required: true, message: '请选择行业分类', trigger: 'change' }],
  demandPriority: [{ required: true, message: '请选择需求优先级', trigger: 'change' }],
  budgetType: [{ required: true, message: '请选择需求预算', trigger: 'change' }],
  demandBudgetMin: [{ validator: validateDemandBudgetMin, trigger: 'blur' }],
  demandBudgetMax: [{ validator: validateDemandBudgetMax, trigger: 'blur' }],
  demandBackground: [{ required: true, message: '请输入需求背景', trigger: 'blur' }],
  demandOverview: [{ required: true, message: '请输入需求概述', trigger: 'blur' }],
  demandDescribe: [{ required: true, message: '请输入需求描述', trigger: 'blur' }],
  deadlineType: [{ validator: validateDeadlineType, trigger: 'change' }],
  demandPersonPrivacy: [{ required: true, message: '请选择是否涉及个人信息', trigger: 'change' }],
  demandRequesterName: [{ required: true, message: '请输入需求方名称', trigger: 'blur' }],
  demandContactName: [{ required: true, message: '请输入需求方联系人', trigger: 'blur' }],
  demandContactPhone: [
    { required: true, message: '请输入需求方电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的电话', trigger: 'blur' }
  ],
  // 邮箱非必填：填写时校验格式（空值不触发 pattern 校验）
  demandContactEmail: [
    {
      pattern: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,
      message: '请输入正确的邮箱地址',
      trigger: 'blur'
    }
  ]
};

// 截止时间不能选择当前时间之前的时间
const disabledDate = (date: Date) => date.getTime() < Date.now() - 86400000;

// 发布需求
const handleSubmit = async () => {
  await formRef.value?.validate();
  const { dataTimeRange, budgetType: _budgetType, deadlineType: _deadlineType, ...rest } = form;
  const params: DemandPublishParams = {
    ...rest,
    demandBudgetMin: form.budgetType === 'negotiable' ? null : rest.demandBudgetMin,
    demandBudgetMax: form.budgetType === 'negotiable' ? null : rest.demandBudgetMax,
    demandDeadline: form.deadlineType === 'longTerm' ? '' : rest.demandDeadline,
    demandDataStart: dataTimeRange ? dataTimeRange?.[0] + ' 00:00:00' : '',
    demandDataEnd: dataTimeRange ? dataTimeRange?.[1] + ' 23:59:59' : ''
  };
  await publishDemand(params);
  ElMessage.success('需求发布成功');
  router.back();
};

onMounted(() => {
  loadIndustryOptions();
});

const handleCancel = () => {
  router.back();
};
</script>

<style lang="scss" scoped>
.demand-publish {
  flex: 1;
  width: 100%;
  box-sizing: border-box;
  padding: 53px 24px 24px;
  background: #f8f5fe;
}

.demand-publish__inner {
  max-width: 1550px;
  margin: 0 auto;
}

.publish-section {
  padding: 24px;
  margin-bottom: 24px;
  border-radius: 12px;
  background: #ffffff;

  &:last-child {
    margin-bottom: 0;
  }

  &__title {
    position: relative;
    margin: 0 0 24px;
    padding-left: 12px;
    font-weight: 600;
    font-size: 20px;
    color: #262626;
    line-height: 1.4;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      transform: translateY(-50%);
      width: 4px;
      height: 18px;
      border-radius: 2px;
      background: #7c32ae;
    }
  }
}

.publish-form {
  width: 100%;
  max-width: 642px;
  margin: 0 auto;

  :deep(.el-select),
  :deep(.el-date-editor),
  :deep(.el-input) {
    width: 100%;
  }

  :deep(.el-textarea__inner) {
    background: #fafafa;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    background: #fafafa;
  }
}

.attachment-upload {
  width: 100%;
}

.budget-options {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  width: 100%;
}

.budget-range {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 280px;

  &__sep {
    flex-shrink: 0;
    font-size: 14px;
    color: #404040;
  }

  :deep(.el-input) {
    flex: 1;
  }
}

.budget-form-item {
  :deep(.el-form-item__content) {
    width: 100%;
  }

  &__field {
    flex: 1;
    margin-bottom: 0;

    :deep(.el-form-item__content) {
      margin-left: 0 !important;
    }
  }
}

.deadline-picker {
  min-width: 200px;
  flex: 0 0 200px;

  :deep(.el-date-editor),
  :deep(.el-input__wrapper) {
    border-radius: 2px !important;
    box-shadow: none !important;
  }

  :deep(.el-input__wrapper.is-focus),
  :deep(.el-input.is-focus .el-input__wrapper),
  :deep(.el-input__wrapper:hover),
  :deep(.el-input__wrapper:focus-within) {
    border-radius: 2px !important;
    box-shadow: none !important;
  }
}

.address-row {
  display: flex;
  gap: 12px;
  width: 100%;

  :deep(.el-select) {
    width: 136px;
    flex-shrink: 0;
  }

  :deep(.el-input) {
    flex: 1;
    min-width: 0;
    width: auto;
  }
}

.publish-form__actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 8px;
}

.action-btn {
  min-width: 120px;
  height: 44px;
  padding: 0 32px;
  border: 1px solid #7c32ae;
  border-radius: 8px;
  background: #ffffff;
  font-weight: 500;
  font-size: 16px;
  color: #7c32ae;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: #f5f0fd;
  }

  &--primary {
    border-color: #7c32ae;
    background: #7c32ae;
    color: #ffffff;

    &:hover {
      background: #5629cb;
      border-color: #5629cb;
      color: #ffffff;
    }
  }
}

:deep(.el-input__wrapper),
:deep(.el-select__wrapper),
:deep(.el-textarea__inner) {
  min-height: 34px !important;
  border-radius: 2px !important;
  background: #f7f8fa !important;
  box-shadow: none !important;
}

:deep(.el-select),
:deep(.el-date-editor),
:deep(.el-input) {
  width: 100%;
  font-size: 14px;
}

:deep(.el-input__wrapper),
:deep(.el-select__wrapper),
:deep(.el-textarea__inner),
:deep(.el-range-input) {
  font-size: 14px;
}

:deep(.el-input__count-inner),
:deep(.el-input__count) {
  background: #f7f8fa !important;
}

:deep(.el-form-item__label) {
  font-weight: 400;
  font-size: 14px;
  color: #262626;
}

@media (max-width: 992px) {
  .demand-publish {
    min-height: calc(100vh - 118px);
  }

  .address-row {
    flex-direction: column;

    :deep(.el-select) {
      width: 100%;
    }
  }
}

@media (max-width: 576px) {
  .demand-publish {
    padding: 53px 16px 16px;
  }

  .publish-section {
    padding: 16px;
  }

  .budget-range {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
