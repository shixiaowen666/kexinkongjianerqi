<!--
  标题：      index.vue
  功能：      连接器接入配置
  说明：      基础支撑平台-连接器管理-连接器接入配置（全局唯一一条）
              页面主体只读展示注册接口地址、鉴权 AK、鉴权 SK，
              右上角「编辑」打开弹框统一填写，弹框内 el-form 三项均必填，注册接口地址另校验格式，
              「保存」为 upsert（携带 configId 即更新），「取消」关闭弹框且不影响页面展示值
  当前版本：   1.4
  开发信息：   Created by 曹奇虎 2026-08-03
  修改记录：
  修改人：        曹奇虎
    -  2026-08-03：新建页面骨架
    -  2026-08-07：实现接入配置逐项编辑与提交/取消
    -  2026-08-07：改为 el-form 承载，三项必填 + 注册接口地址格式校验
    -  2026-08-07：改为右上角「编辑」打开弹框统一填写，页面主体恢复为只读展示
    -  2026-08-07：对接后端查询/保存接口，字段对齐 baseUrl / appKey / appSecret
-->
<template>
  <div v-loading="loading" class="access-config">
    <div class="config-header">
      <div class="section-title">连接器接入配置</div>
      <el-button type="primary" class="config-edit-btn" @click="handleEdit">编辑</el-button>
    </div>

    <!-- 配置项只读展示 -->
    <div class="config-list">
      <div v-for="item in CONFIG_ITEMS" :key="item.field" class="config-item">
        <div class="config-label">{{ item.label }}</div>
        <div class="config-value">{{ detail[item.field] || '无' }}</div>
      </div>
    </div>

    <!-- 编辑弹框：三项统一填写 -->
    <el-dialog v-model="dialogVisible" title="编辑接入配置" width="560px" append-to-body destroy-on-close class="access-config-dialog">
      <el-form ref="configFormRef" :model="form" :rules="configRules" label-width="116" class="no-form-label-tooltip">
        <el-form-item v-for="item in CONFIG_ITEMS" :key="item.field" :label="item.label" :prop="item.field">
          <el-input v-model="form[item.field]" :placeholder="item.placeholder" :maxlength="item.maxlength" />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer-center">
          <el-button type="primary" plain @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">保存</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup name="AccessConfig">
import { nextTick, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { getConnectorAccessConfig, saveConnectorAccessConfig } from '@/api/connector/accessConfig';
import type { ConnectorAccessConfigField, ConnectorAccessConfigVO } from '@/api/connector/accessConfig/types';

/** IPv4 地址，可带端口，如 192.168.2.2、192.168.2.2:8080 */
const IPV4_PATTERN = /^((25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)(:\d{1,5})?$/;
/** http(s) 接口地址，如 https://api.example.com/register */
const HTTP_URL_PATTERN = /^https?:\/\/[^\s/$.?#][^\s]*$/i;

/** 配置项展示元信息，决定渲染顺序与输入约束 */
const CONFIG_ITEMS: { field: ConnectorAccessConfigField; label: string; placeholder: string; maxlength: number }[] = [
  { field: 'baseUrl', label: '注册接口地址', placeholder: '请输入注册接口地址', maxlength: 200 },
  { field: 'appKey', label: '鉴权AK', placeholder: '请输入鉴权AK', maxlength: 128 },
  { field: 'appSecret', label: '鉴权SK', placeholder: '请输入鉴权SK', maxlength: 128 }
];

/** 弹框表单值，仅承载页面可编辑的三项 */
type AccessConfigFormState = Record<ConnectorAccessConfigField, string>;

/** 初始化表单 */
const initForm = (): AccessConfigFormState => ({
  baseUrl: '',
  appKey: '',
  appSecret: ''
});

/** 详情加载中 */
const loading = ref(false);
/** 提交中 */
const submitting = ref(false);
/** 编辑弹框显隐 */
const dialogVisible = ref(false);
/** 表单实例，用于统一触发校验 */
const configFormRef = ref<FormInstance>();
/** 页面只读展示值，同时保留 configId 供保存时判定更新/新增 */
const detail = ref<ConnectorAccessConfigVO>({});
/** 弹框表单值 */
const form = reactive<AccessConfigFormState>(initForm());

/**
 * 注册接口地址格式校验：允许 IPv4（可带端口）或 http(s) 地址
 * 后端按该地址发起注册回调，格式错误会导致连接器注册整体失败，故在提交前拦截
 */
const validateRegisterApiUrl = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  const address = String(value || '').trim();
  if (IPV4_PATTERN.test(address)) {
    const port = address.split(':')[1];
    return port && Number(port) > 65535 ? callback(new Error('端口号需在 0-65535 之间')) : callback();
  }
  if (HTTP_URL_PATTERN.test(address)) return callback();
  return callback(new Error('请输入正确的接口地址，如 192.168.2.2:8080 或 https://example.com/api'));
};

/** 表单校验规则：三项均必填，注册接口地址追加格式校验 */
const configRules = reactive<FormRules>({
  baseUrl: [
    { required: true, message: '请输入注册接口地址', trigger: 'blur' },
    { validator: validateRegisterApiUrl, trigger: 'blur' }
  ],
  appKey: [{ required: true, message: '请输入鉴权AK', trigger: 'blur' }],
  appSecret: [{ required: true, message: '请输入鉴权SK', trigger: 'blur' }]
});

/** 加载接入配置 */
const loadConfig = async () => {
  loading.value = true;
  try {
    const res = await getConnectorAccessConfig();
    detail.value = res?.data || {};
  } catch (err) {
    console.error('加载连接器接入配置失败:', err);
    ElMessage.error('加载接入配置失败，请稍后重试');
  } finally {
    loading.value = false;
  }
};

/** 打开编辑弹框，回填当前配置 */
const handleEdit = async () => {
  CONFIG_ITEMS.forEach((item) => {
    form[item.field] = detail.value[item.field] || '';
  });
  dialogVisible.value = true;
  await nextTick();
  configFormRef.value?.clearValidate();
};

/** 提交编辑，三项后端均必填，故整体下发；configId 有值即为更新 */
const handleSubmit = async () => {
  const valid = await configFormRef.value?.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    await saveConnectorAccessConfig({
      configId: detail.value.configId,
      baseUrl: form.baseUrl.trim(),
      appKey: form.appKey.trim(),
      appSecret: form.appSecret.trim()
    });
    ElMessage.success('保存成功');
    dialogVisible.value = false;
    await loadConfig();
  } catch (err) {
    console.error('保存连接器接入配置失败:', err);
    ElMessage.error('保存接入配置失败，请稍后重试');
  } finally {
    submitting.value = false;
  }
};

/** 挂载后拉取接入配置 */
onMounted(() => {
  loadConfig();
});
</script>

<style lang="scss" scoped>
.access-config {
  box-sizing: border-box;
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  padding: 16px;
}

/* 标题行：左侧区块标题，右侧编辑入口 */
.config-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.config-edit-btn {
  height: 32px !important;
  min-height: 32px !important;
}

/* 区块标题：左侧蓝色竖条 */
.section-title {
  position: relative;
  padding-left: 10px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-size: 16px;
  font-weight: 600;
  color: #333333;

  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 3px;
    height: 14px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

.config-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 单个配置项卡片 */
.config-item {
  padding: 16px 24px;
  background: #ffffff;
  border-radius: 6px;
}

.config-label {
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  line-height: 22px;
}

.config-value {
  font-size: 14px;
  color: #909399;
  line-height: 22px;
  word-break: break-all;
}
</style>
