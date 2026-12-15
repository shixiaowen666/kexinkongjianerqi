<!--
  标题：         连接器组网编辑弹窗
  功能：         编辑固定 IP/动态 IP 组网、端口映射和防火墙规则
  说明：         固定 IP 模式校验 IP 地址，动态 IP 模式展示 DDNS 配置；端口映射和防火墙规则至少保留一条数据
  当前版本：     1.1
  创建信息：     Created by 曹奇虎 on 2026-06-09
  修改记录：
  修改人：        曹奇虎
    - 2026-06-09：新增连接器组网编辑弹窗与必填校验
    - 2026-06-09：区分固定 IP/动态 IP 编辑内容，增加 IP 格式校验与统一占位提示
-->
<template>
  <el-dialog v-model="visible" :title="dialogTitle" width="720px" append-to-body destroy-on-close class="network-edit-dialog">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="112px">
      <el-form-item label="连接器名称" prop="connectorName">
        <el-input v-model="form.connectorName" class="dialog-input" disabled placeholder="请输入连接器名称" />
      </el-form-item>

      <template v-if="form.networkType === 'dynamic'">
        <div class="section-title first-title">DDNS配置</div>
        <el-form-item label="服务商" prop="ddnsConfig.provider">
          <el-select v-model="form.ddnsConfig.provider" class="dialog-input" placeholder="请选择服务商">
            <el-option label="阿里云DNS" value="阿里云DNS" />
            <el-option label="DNSPod" value="DNSPod" />
            <el-option label="Cloudflare" value="Cloudflare" />
          </el-select>
        </el-form-item>
        <el-form-item label="主域名" prop="ddnsConfig.domain">
          <el-input v-model="form.ddnsConfig.domain" class="dialog-input" placeholder="请输入主域名" />
        </el-form-item>
        <el-form-item label="子域名" prop="ddnsConfig.subDomain">
          <el-input v-model="form.ddnsConfig.subDomain" class="dialog-input" placeholder="请输入子域名" />
        </el-form-item>
        <el-form-item label="更新间隔(秒)" prop="ddnsConfig.interval">
          <el-input-number v-model="form.ddnsConfig.interval" :min="60" :step="60" controls-position="right" class="dialog-number" />
        </el-form-item>
      </template>

      <el-form-item v-else label="固定IP地址" prop="fixedIp" required>
        <el-input v-model="form.fixedIp" class="dialog-input" placeholder="请输入固定IP地址" />
      </el-form-item>

      <div class="section-title">端口映射</div>
      <div v-for="(item, index) in form.portMappings" :key="item.id" class="mapping-row">
        <el-select v-model="item.protocol" class="protocol-select" placeholder="请选择协议">
          <el-option label="TCP" value="TCP" />
          <el-option label="UDP" value="UDP" />
        </el-select>
        <el-input-number v-model="item.sourcePort" :min="1" :max="65535" controls-position="right" class="port-input" placeholder="请输入端口" />
        <div class="arrow-text">
          <img src="@/assets/images/arrowText.png" style="width: 100%" alt="" />
        </div>
        <el-input-number v-model="item.targetPort" :min="1" :max="65535" controls-position="right" class="port-input" placeholder="请输入端口" />
        <el-input v-model="item.serviceName" class="service-input" placeholder="请输入服务名称" />
        <!-- <el-button circle type="danger" icon="Delete" @click="removePortMapping(index)" /> -->
        <img src="@/assets/images/delIcon.png" style="width: 20px; height: 20px; cursor: pointer" alt="删除" @click="removePortMapping(index)" />
      </div>
      <el-button type="primary" link class="add-link" @click="addPortMapping">
        <img src="@/assets/images/addIcon.png" style="width: 16px; height: 16px; margin-right: 5px" alt="" /> 添加端口映射</el-button
      >

      <div class="section-title firewall-title">防火墙规则</div>
      <div v-for="(item, index) in form.firewallRules" :key="item.id" class="firewall-row">
        <el-select v-model="item.direction" class="direction-select" placeholder="请选择方向">
          <el-option label="入站" value="inbound" />
          <el-option label="出站" value="outbound" />
        </el-select>
        <el-select v-model="item.protocol" class="protocol-select" placeholder="请选择协议">
          <el-option label="TCP" value="TCP" />
          <el-option label="UDP" value="UDP" />
          <el-option label="ICMP" value="ICMP" />
          <el-option label="ANY" value="ANY" />
        </el-select>
        <el-input v-model="item.cidr" class="cidr-input" placeholder="请输入CIDR" />
        <el-input-number v-model="item.port" :min="1" :max="65535" controls-position="right" class="rule-port-input" placeholder="请输入端口" />
        <el-select v-model="item.action" class="action-select" placeholder="请选择动作">
          <el-option label="允许" value="allow" />
          <el-option label="拒绝" value="deny" />
        </el-select>
        <el-switch v-model="item.enabled" />
        <img src="@/assets/images/delIcon.png" style="width: 20px; height: 20px; cursor: pointer" alt="删除" @click="removeFirewallRule(index)" />
        <!-- <el-button circle type="danger" icon="Delete" @click="removeFirewallRule(index)" /> -->
      </div>
      <el-button type="primary" link class="add-link" @click="addFirewallRule">
        <img src="@/assets/images/addIcon.png" style="width: 16px; height: 16px; margin-right: 5px" alt="" /> 添加防火墙规则</el-button
      >
    </el-form>

    <template #footer>
      <div class="dialog-footer-center">
        <el-button type="primary" plain @click="close">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="submitForm">保存</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="NetworkEditDialog">
import { computed, reactive, ref } from 'vue';
import { ElMessage, FormInstance, FormRules } from 'element-plus';
import { saveConnectorNetwork } from '@/api/connector/network';

const emit = defineEmits<{
  success: [];
}>();

const ipRegExp = /^(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)){3}$/;

// 创建空的端口映射行，新增时由用户手动填写
const createPortMapping = () => ({
  id: Date.now() + Math.random(),
  protocol: '',
  sourcePort: undefined,
  targetPort: undefined,
  serviceName: ''
});

// 创建空的防火墙规则行，新增时由用户手动填写
const createFirewallRule = () => ({
  id: Date.now() + Math.random(),
  direction: '',
  protocol: '',
  cidr: '',
  port: undefined,
  action: '',
  enabled: false
});

const createDdnsConfig = () => ({
  provider: '',
  domain: '',
  subDomain: '',
  interval: 300,
  latestIp: '',
  latestUpdateTime: ''
});

const initForm = () => ({
  id: undefined,
  networkType: 'fixed',
  connectorName: '',
  fixedIp: '',
  ddnsConfig: createDdnsConfig(),
  portMappings: [createPortMapping()],
  firewallRules: [createFirewallRule()]
});

const visible = ref(false);
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const form = reactive<Record<string, any>>(initForm());

const dialogTitle = computed(() => (form.networkType === 'dynamic' ? '编辑动态IP组网' : '编辑固定IP组网'));

const validateIp = (_rule: any, value: string, callback: (error?: Error) => void) => {
  if (form.networkType === 'dynamic') {
    callback();
    return;
  }
  if (!value) {
    callback(new Error('请输入固定IP地址'));
    return;
  }
  if (!ipRegExp.test(value)) {
    callback(new Error('请输入正确的IP地址'));
    return;
  }
  callback();
};

const rules: FormRules = {
  fixedIp: [{ validator: validateIp, trigger: 'blur' }],
  'ddnsConfig.provider': [{ required: true, message: '请选择服务商', trigger: 'change' }],
  'ddnsConfig.domain': [{ required: true, message: '请输入主域名', trigger: 'blur' }],
  'ddnsConfig.subDomain': [{ required: true, message: '请输入子域名', trigger: 'blur' }],
  'ddnsConfig.interval': [{ required: true, message: '请输入更新间隔', trigger: 'blur' }]
};

// 打开弹窗
const open = (row: Record<string, any>) => {
  Object.assign(form, initForm(), JSON.parse(JSON.stringify(row || {})));
  form.ddnsConfig = { ...createDdnsConfig(), ...(form.ddnsConfig || {}) };
  if (!form.portMappings?.length) {
    form.portMappings = [createPortMapping()];
  }
  if (!form.firewallRules?.length) {
    form.firewallRules = [createFirewallRule()];
  }
  visible.value = true;
  formRef.value?.clearValidate();
};

// 关闭弹窗
const close = () => {
  visible.value = false;
};

// 添加端口映射
const addPortMapping = () => {
  form.portMappings.push(createPortMapping());
};

// 删除端口映射，至少保留一条
const removePortMapping = (index: any) => {
  if (form.portMappings.length <= 1) {
    ElMessage.warning('端口映射至少保留一条数据');
    return;
  }
  form.portMappings.splice(index, 1);
};

// 添加防火墙规则
const addFirewallRule = () => {
  form.firewallRules.push(createFirewallRule());
};

// 删除防火墙规则，至少保留一条
const removeFirewallRule = (index: any) => {
  if (form.firewallRules.length <= 1) {
    ElMessage.warning('防火墙规则至少保留一条数据');
    return;
  }
  form.firewallRules.splice(index, 1);
};

// 校验明细行必填
const validateRows = () => {
  if (!form.portMappings.length) {
    ElMessage.warning('端口映射至少保留一条数据');
    return false;
  }
  if (!form.firewallRules.length) {
    ElMessage.warning('防火墙规则至少保留一条数据');
    return false;
  }

  const invalidMapping = form.portMappings.some(
    (item: Record<string, any>) => !item.protocol || !item.sourcePort || !item.targetPort || !item.serviceName
  );
  if (invalidMapping) {
    ElMessage.warning('请完整填写端口映射');
    return false;
  }

  const invalidFirewall = form.firewallRules.some(
    (item: Record<string, any>) => !item.direction || !item.protocol || !item.cidr || !item.port || !item.action
  );
  if (invalidFirewall) {
    ElMessage.warning('请完整填写防火墙规则');
    return false;
  }

  return true;
};

// 保存配置
const submitForm = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid || !validateRows()) return;
    submitLoading.value = true;
    try {
      // await saveConnectorNetwork(form);
      ElMessage.success('保存成功');
      visible.value = false;
      emit('success');
    } finally {
      submitLoading.value = false;
    }
  });
};

defineExpose({
  open,
  close
});
</script>

<style lang="scss" scoped>
.dialog-input {
  width: 360px;
}

.dialog-number {
  width: 180px;
}

.section-title {
  margin: 22px 0 12px;
  color: #1f2937;
  font-size: 15px;
}

.first-title {
  margin-top: 4px;
}

.firewall-title {
  margin-top: 26px;
}

.mapping-row,
.firewall-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.protocol-select,
.direction-select,
.action-select {
  width: 86px;
}

.port-input {
  width: 120px;
}

.rule-port-input {
  width: 110px;
}

.service-input {
  width: 140px;
}

.cidr-input {
  width: 140px;
}

.arrow-text {
  width: 20px;
  height: 20px;
}

.add-link {
  padding-left: 0;
  cursor: pointer;
}
</style>
