<!--
  标题：         publicHallDetail.vue
  功能：         公示大厅 - 公示详情
  说明：
  当前版本：     1.1
  创建信息：     Created by 纪计伟 on 2026-06-10
  修改记录：
  修改人：
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
-->
<template>
  <div>
    <!-- 提异议弹窗 -->
    <el-dialog v-model="dialogVisible" title="详情" width="800px" :close-on-click-modal="false" @close="handleClose">
      <!-- 基本信息 -->
      <div class="info-section">
        <h3 class="section-title">基本信息</h3>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">数据资源名称：</span>
            <span class="value">{{ dataInfo.resourceName }}</span>
          </div>
          <div class="info-item">
            <span class="label">数据持有方：</span>
            <span class="value">{{ dataInfo.ownerName }}</span>
          </div>
          <div class="info-item">
            <span class="label">所属行业：</span>
            <span class="value">{{ dataInfo.industry }}</span>
          </div>
          <div class="info-item">
            <span class="label">数据来源：</span>
            <span class="value">{{ dataInfo.dataSource }}</span>
          </div>
          <div class="info-item full-width">
            <span class="label">资源描述：</span>
            <span class="value">{{ dataInfo.description }}</span>
          </div>
          <div class="info-item">
            <span class="label">公示期：</span>
            <span class="value">{{ dataInfo.publicPeriod }}</span>
          </div>
        </div>
      </div>

      <!-- 提异议表单 -->
      <div class="form-section">
        <h3 class="section-title">提异议</h3>
        <el-form ref="formRef" :model="form" :rules="rules" label-width="80px" class="objection-form">
          <div class="form-row">
            <el-form-item label="异议人" prop="objector">
              <el-input v-model="form.objector" placeholder="请输入姓名或单位" />
            </el-form-item>
            <el-form-item label="联系电话" prop="phone">
              <el-input v-model="form.phone" placeholder="手机号或固话" />
            </el-form-item>
          </div>
          <div class="form-row">
            <el-form-item label="异议说明" prop="description">
              <el-input v-model="form.description" type="textarea" :rows="4" placeholder="请输入异议说明" />
            </el-form-item>
            <el-form-item label="证明材料">
              <el-upload
                v-model:file-list="fileList"
                action="#"
                drag
                multiple
                :auto-upload="false"
                accept=".rar,.zip,.doc,.docx,.pdf,.jpg,.jpeg,.png"
              >
                <el-icon class="upload-icon"><Folder /></el-icon>
                <div class="upload-text">
                  <p class="primary">点击或将文件拖拽到这里上传</p>
                  <p class="tip">支持扩展名：.rar .zip .doc .docx .pdf .jpg...</p>
                </div>
              </el-upload>
            </el-form-item>
          </div>
        </el-form>
      </div>

      <!-- 底部按钮 -->
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" plain @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">提交异议</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { Folder } from '@element-plus/icons-vue';
import type { FormInstance, FormRules } from 'element-plus';

const dialogVisible = ref(true);
const formRef = ref<FormInstance>();
const emit = defineEmits<{
  (e: 'back'): void;
}>();

// 基本信息
const dataInfo = reactive({
  resourceName: '交通出行实时数据API',
  ownerName: '北京数据科技有限公司',
  industry: '医疗',
  dataSource: '自采数据，覆盖全国主要城市',
  description: '全国8万余家医疗机构基础信息，包含医院名称、等级、地址、联系方式、科室设置等信息。',
  publicPeriod: '2026-05-24 至 2026-06-01'
});

// 表单
const form = reactive({
  objector: '',
  phone: '',
  description: ''
});

// 校验规则
const rules: FormRules = {
  objector: [{ required: true, message: '请输入异议人', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  description: [{ required: true, message: '请输入异议说明', trigger: 'blur' }]
};

// 文件列表
const fileList = ref<any[]>([]);

// 提交
const handleSubmit = async () => {
  if (!formRef.value) return;
  await formRef.value.validate();
  // 可在这里调接口
  ElMessage.success('异议提交成功');
  dialogVisible.value = false;
  handleClose();
};

// 关闭重置
const handleClose = () => {
  formRef.value?.resetFields();
  fileList.value = [];
  emit('back');
};
</script>

<style lang="scss" scoped>
.info-section {
  margin-bottom: 20px;
  .section-title {
    font-size: 16px;

    margin: 0 0 12px;
    color: #303133;
  }
  .info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    .info-item {
      display: flex;
      font-size: 14px;
      .label {
        color: #606266;
        white-space: nowrap;
      }
      .value {
        color: #303133;
        word-break: break-all;
      }
      &.full-width {
        grid-column: 1 / -1;
      }
    }
  }
}

.form-section {
  .objection-form {
    .form-row {
      display: flex;
      gap: 20px;
      .el-form-item {
        flex: 1;
      }
    }
    :deep(.el-upload) {
      border: 1px dashed #d9d9d9;
      border-radius: 6px;
      padding: 20px;
      background: #fafafa;
      .upload-icon {
        font-size: 40px;
        color: #c0c4cc;
        margin-bottom: 10px;
      }
      .upload-text {
        text-align: center;
        .primary {
          margin: 0 0 5px;
          font-size: 14px;
          color: #606266;
        }
        .tip {
          margin: 0;
          font-size: 12px;
          color: #909399;
        }
      }
    }
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
