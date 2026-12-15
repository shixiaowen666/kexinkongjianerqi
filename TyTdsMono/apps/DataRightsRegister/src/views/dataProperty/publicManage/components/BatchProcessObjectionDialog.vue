<!--
  标题：      BatchProcessObjectionDialog.vue
  功能：      批量处理异议弹窗
  说明：      选择审定为有效/无效并填写处理说明
  当前版本：   1.1
  开发信息：   Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-06-12：初版
    -  2026-07-21：公示管理接口联调（公示列表等）
    -  2026-07-23：批量处理接口联调（batchHandle）
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <el-dialog v-model="visible" title="批量处理异议" width="560px" append-to-body destroy-on-close class="batch-process-dialog" @closed="handleClosed">
    <p class="batch-summary">
      已选择 <strong>{{ selectedCount }}</strong> 条异议，将统一处理
    </p>

    <el-form ref="formRef" :model="form" :rules="rules" label-width="80px" class="batch-process-form">
      <el-form-item label="处理方式" prop="processType">
        <el-radio-group v-model="form.processType" class="process-type-group">
          <label class="process-type-card" :class="{ 'is-active': form.processType === '1' }">
            <el-radio value="1">
              <span class="process-type-title">审定为无效</span>
              <span class="process-type-desc"> 审定异议无效后，原数据产权登记继续有效，异议申请将被驳回并通知申请人。 </span>
            </el-radio>
          </label>
          <label class="process-type-card" :class="{ 'is-active': form.processType === '2' }">
            <el-radio value="2">
              <span class="process-type-title">审定为有效</span>
              <span class="process-type-desc"> 审定异议有效后，该数据产权登记将被撤销，异议申请将被认定为有效并通知申请人。 </span>
            </el-radio>
          </label>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="处理说明" prop="processDesc">
        <el-input v-model="form.processDesc" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="请输入处理说明" />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button type="primary" plain @click="handleCancel">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleConfirm">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="BatchProcessObjectionDialog">
import { reactive, ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { batchHandleDataPropertyObjection } from '@/api/dataProperty/myDispute';

const emit = defineEmits<{
  processed: [];
}>();

const visible = ref(false);
const submitting = ref(false);
const selectedCount = ref(0);
const selectedIds = ref<Array<number | string>>([]);
const formRef = ref<FormInstance>();

const form = reactive({
  processType: '1' as '1' | '2',
  processDesc: ''
});

const rules: FormRules = {
  processType: [{ required: true, message: '请选择处理方式', trigger: 'change' }],
  processDesc: [{ required: true, message: '请输入处理说明', trigger: 'blur' }]
};

/** 打开弹窗并写入待处理异议 ID 列表 */
const open = (ids: Array<number | string>) => {
  selectedIds.value = ids;
  selectedCount.value = ids.length;
  form.processType = '1';
  form.processDesc = '';
  visible.value = true;
};

/** 弹窗关闭后重置表单与选中数据 */
const handleClosed = () => {
  selectedIds.value = [];
  selectedCount.value = 0;
  submitting.value = false;
  formRef.value?.resetFields();
};

/** 取消并关闭弹窗 */
const handleCancel = () => {
  visible.value = false;
};

/** 校验表单后提交 batchHandle 批量审定 */
const handleConfirm = async () => {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    await batchHandleDataPropertyObjection({
      objectionIds: [...selectedIds.value],
      objectionStatus: form.processType,
      handleText: form.processDesc.trim()
    });
    ElMessage.success(form.processType === '2' ? '已批量审定有效' : '已批量审定无效');
    emit('processed');
    visible.value = false;
  } catch (err) {
    console.error('批量处理异议失败：', err);
  } finally {
    submitting.value = false;
  }
};

defineExpose({
  open
});
</script>

<style scoped lang="scss">
.batch-summary {
  margin: 0 0 20px;
  color: #334155;
  font-size: 14px;
  line-height: 22px;

  strong {
    color: #111827;
    font-weight: 600;
  }
}

.process-type-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.process-type-card {
  display: block;
  padding: 14px 16px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  cursor: pointer;
  transition: border-color 0.2s;

  &.is-active {
    border-color: #409eff;
    background: #f5f9ff;
  }

  :deep(.el-radio) {
    align-items: flex-start;
    width: 100%;
    height: auto;
    margin-right: 0;
    white-space: normal;
  }

  :deep(.el-radio__label) {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-left: 8px;
    white-space: normal;
  }
}

.process-type-title {
  color: #111827;
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
}

.process-type-desc {
  color: #64748b;
  font-size: 12px;
  line-height: 20px;
}
</style>
