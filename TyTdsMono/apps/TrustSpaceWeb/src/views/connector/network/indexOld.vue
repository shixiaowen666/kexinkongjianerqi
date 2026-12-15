<!--
  标题：         连接器组网
  功能：         查询并展示连接器固定 IP/动态 IP 组网配置
  说明：         包含顶部 Tab、筛选查询、组网列表、编辑配置弹窗、同步操作能力
  当前版本：     1.0
  创建信息：     Created by 曹奇虎 on 2026-06-09
  修改记录：
  修改人：        曹奇虎
    - 2026-06-09：参考 connector/auth 页面排版完成连接器组网列表、编辑弹窗与 API 接入结构
-->
<template>
  <div class="list-page">
    <!-- Tab 选项卡 -->
    <el-card class="tabs-card" shadow="never">
      <el-tabs v-model="activeTab" class="network-tabs" @tab-change="handleTabChange">
        <el-tab-pane label="固定IP组网" name="fixed" />
        <el-tab-pane label="动态IP组网" name="dynamic" />
      </el-tabs>
    </el-card>

    <!-- 查询条件卡片 -->
    <el-card class="query-card" shadow="never">
      <el-form :model="queryParams" class="query-form" label-width="92px">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="状态筛选">
              <el-select v-model="queryParams.status" class="query-item-width" clearable placeholder="按状态筛选">
                <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="连接器名称">
              <el-input v-model="queryParams.connectorName" class="query-item-width" clearable placeholder="搜索连接器名称" />
            </el-form-item>
          </el-col>
          <el-col :span="8" class="page-actions-col page-actions-right">
            <el-form-item label-width="0" class="page-actions">
              <el-button type="primary" icon="Search" :loading="loading" @click="handleSearch">查询</el-button>
              <el-button type="primary" plain icon="Refresh" @click="handleReset">重置</el-button>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <!-- 表格列表卡片 -->
    <el-card class="table-card" shadow="never">
      <template v-if="activeTab === 'fixed'">
        <el-table v-loading="loading" :data="fixedTableList" border class="network-table" row-key="id">
          <el-table-column type="index" label="序号" width="70" fixed="left" />
          <el-table-column prop="connectorName" label="连接器名称" min-width="170" show-overflow-tooltip />
          <el-table-column prop="fixedIp" label="固定IP" min-width="120" show-overflow-tooltip />
          <el-table-column prop="portMappings" label="端口映射" min-width="300">
            <template #default="{ row }">
              <div class="rule-list">
                <div v-for="item in row.portMappings" :key="item.id" class="rule-line">
                  <span class="protocol-tag">{{ item.protocol }}</span>
                  <span>{{ item.sourcePort }} → {{ item.targetPort }} {{ item.serviceName }}</span>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="firewallRules" label="防火墙规则" min-width="300">
            <template #default="{ row }">
              <div class="rule-list">
                <div v-for="item in row.firewallRules" :key="item.id" class="rule-line firewall-line">
                  <span class="direction-tag">{{ getDirectionText(item.direction) }}</span>
                  <span>{{ item.protocol }}:{{ item.port }} {{ item.cidr }}</span>
                  <el-switch v-model="item.enabled" inline-prompt size="small" />
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" min-width="120" align="center">
            <template #default="{ row }">
              <span class="network-status" :class="`network-status-${row.status}`">
                <i class="network-status-dot"></i>
                {{ getStatusMeta(row.status).label }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="lastSyncTime" label="最近同步时间" min-width="180" />
          <el-table-column label="操作" width="120" fixed="right" align="center">
            <template #default="{ row }">
              <div>
                <el-button type="primary" link @click="openEdit(row)">编辑</el-button>
                <el-button type="primary" link @click="handleSync(row)">同步</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>

        <pagination
          v-show="fixedTotal > 0"
          v-model:page="fixedPage.pageNum"
          v-model:limit="fixedPage.pageSize"
          :total="fixedTotal"
          @pagination="changePage('fixed')"
        />
      </template>

      <template v-else>
        <el-table v-loading="loading" :data="dynamicTableList" border class="network-table" row-key="id">
          <el-table-column type="index" label="序号" width="70" fixed="left" />
          <el-table-column prop="connectorName" label="连接器名称" min-width="170" show-overflow-tooltip />
          <el-table-column prop="ddnsConfig" label="DDNS配置" min-width="240" overflow-tooltip="true">
            <template #default="{ row }">
              <div class="ddns-info">
                <div>服务商：{{ row.ddnsConfig.provider }}</div>
                <div>域名：{{ row.ddnsConfig.domain }}</div>
                <div>更新间隔：{{ row.ddnsConfig.interval }}秒</div>
                <div>最近IP：{{ row.ddnsConfig.latestIp }}</div>
                <div>最近更新：{{ row.ddnsConfig.latestUpdateTime }}</div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="portMappings" label="端口映射" min-width="240">
            <template #default="{ row }">
              <div class="rule-list">
                <div v-for="item in row.portMappings" :key="item.id" class="rule-line">
                  <span class="protocol-tag">{{ item.protocol }}</span>
                  <span>{{ item.sourcePort }} → {{ item.targetPort }} {{ item.serviceName }}</span>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="firewallRules" label="防火墙规则" min-width="260">
            <template #default="{ row }">
              <div class="rule-list">
                <div v-for="item in row.firewallRules" :key="item.id" class="rule-line firewall-line">
                  <span class="direction-tag">{{ getDirectionText(item.direction) }}</span>
                  <span>{{ item.protocol }}:{{ item.port }} {{ item.cidr }}</span>
                  <el-switch v-model="item.enabled" inline-prompt size="small" />
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" min-width="120" align="center">
            <template #default="{ row }">
              <span class="network-status" :class="`network-status-${row.status}`">
                <i class="network-status-dot"></i>
                {{ getStatusMeta(row.status).label }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="lastSyncTime" label="最近同步时间" min-width="180" />
          <el-table-column label="操作" width="130" fixed="right" align="center">
            <template #default="{ row }">
              <div>
                <el-button type="primary" link @click="openEdit(row)">编辑</el-button>
                <el-button type="primary" link @click="handleSync(row)">同步</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>

        <pagination
          v-show="dynamicTotal > 0"
          v-model:page="dynamicPage.pageNum"
          v-model:limit="dynamicPage.pageSize"
          :total="dynamicTotal"
          @pagination="changePage('dynamic')"
        />
      </template>
    </el-card>

    <!-- 编辑弹窗 -->
    <NetworkEditDialog ref="editDialogRef" @success="loadTableData" />
  </div>
</template>

<script lang="ts" setup name="ConnectorNetwork">
import { reactive, ref, onMounted, getCurrentInstance } from 'vue';
import NetworkEditDialog from './components/NetworkEditDialog.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

// 状态字典
const statusOptions: Array<{ label: string; value: string; type: 'success' | 'warning' | 'danger' }> = [
  { label: '已配置', value: 'configured', type: 'success' },
  { label: '配置中', value: 'configuring', type: 'warning' },
  { label: '配置失败', value: 'failed', type: 'danger' }
];

const activeTab = ref('fixed');

// 初始化查询参数
const initQuery = () => ({
  networkType: 'fixed',
  status: '',
  connectorName: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive(initQuery());
// 固定 IP 表格数据、动态 IP 表格数据、模拟全量数据、分页状态、加载状态
const fixedTableList = ref<Record<string, any>[]>([]);
const dynamicTableList = ref<Record<string, any>[]>([]);
const fixedNetworkList = ref<Record<string, any>[]>([]);
const dynamicNetworkList = ref<Record<string, any>[]>([]);
const fixedTotal = ref(0);
const dynamicTotal = ref(0);
const fixedPage = reactive({ pageNum: 1, pageSize: 10 });
const dynamicPage = reactive({ pageNum: 1, pageSize: 10 });
const loading = ref(false);
const editDialogRef = ref<InstanceType<typeof NetworkEditDialog>>();

const portMappingPresets = [
  [
    { id: 1, protocol: 'TCP', sourcePort: 8080, targetPort: 80, serviceName: 'HTTP服务' },
    { id: 2, protocol: 'TCP', sourcePort: 443, targetPort: 443, serviceName: 'HTTPS服务' }
  ],
  [
    { id: 1, protocol: 'TCP', sourcePort: 3306, targetPort: 3306, serviceName: 'MySQL服务' },
    { id: 2, protocol: 'TCP', sourcePort: 6379, targetPort: 6379, serviceName: 'Redis服务' }
  ],
  [
    { id: 1, protocol: 'TCP', sourcePort: 9000, targetPort: 9000, serviceName: '对象存储' },
    { id: 2, protocol: 'UDP', sourcePort: 514, targetPort: 514, serviceName: '日志采集' }
  ],
  [
    { id: 1, protocol: 'TCP', sourcePort: 18080, targetPort: 8080, serviceName: '管理后台' },
    { id: 2, protocol: 'TCP', sourcePort: 50051, targetPort: 50051, serviceName: 'GRPC服务' }
  ]
];

const firewallRulePresets = [
  [
    { id: 1, direction: 'inbound', protocol: 'TCP', cidr: '0.0.0.0/0', port: 8080, action: 'allow', enabled: true },
    { id: 2, direction: 'outbound', protocol: 'TCP', cidr: '0.0.0.0/0', port: 443, action: 'allow', enabled: true }
  ],
  [
    { id: 1, direction: 'inbound', protocol: 'TCP', cidr: '10.24.0.0/16', port: 3306, action: 'allow', enabled: true },
    { id: 2, direction: 'outbound', protocol: 'TCP', cidr: '10.12.8.0/24', port: 6379, action: 'allow', enabled: false }
  ],
  [
    { id: 1, direction: 'inbound', protocol: 'TCP', cidr: '172.16.4.0/24', port: 9000, action: 'allow', enabled: true },
    { id: 2, direction: 'outbound', protocol: 'UDP', cidr: '192.168.10.0/24', port: 514, action: 'allow', enabled: true }
  ],
  [
    { id: 1, direction: 'inbound', protocol: 'TCP', cidr: '10.8.0.0/16', port: 18080, action: 'allow', enabled: false },
    { id: 2, direction: 'outbound', protocol: 'TCP', cidr: '172.20.0.0/16', port: 50051, action: 'allow', enabled: true }
  ]
];

const createPortMappings = (index = 0) => portMappingPresets[index % portMappingPresets.length];

const createFirewallRules = (index = 0) => firewallRulePresets[index % firewallRulePresets.length];

// 固定 IP 组网模拟数据
const initFixedNetworkData = () => {
  const connectorNames = ['主题库', '交易', '风控', '用户', '日志', '主题库', '交易', '风控'];
  fixedNetworkList.value = connectorNames.map((name, index) => ({
    id: index + 1,
    networkType: 'fixed',
    connectorName: `连接器 ${name}-${String(index + 1).padStart(2, '0')}`,
    fixedIp: `192.168.0.${100 + index}`,
    portMappings: createPortMappings(index),
    firewallRules: createFirewallRules(index),
    status: index % 4 === 1 ? 'failed' : index % 5 === 3 ? 'configuring' : 'configured',
    lastSyncTime: index === 0 ? '2026-05-28 11:45:26' : '2026-05-19 08:28:21'
  }));
};

// 动态 IP 组网模拟数据
const initDynamicNetworkData = () => {
  const connectorNames = ['主题库', '交易', '风控', '用户', '日志', '主题库'];
  dynamicNetworkList.value = connectorNames.map((name, index) => ({
    id: index + 101,
    networkType: 'dynamic',
    connectorName: `连接器 ${name}-${String(index + 1).padStart(2, '0')}`,
    ddnsConfig: {
      provider: 'DNSPod',
      domain: 'example.com',
      subDomain: `connector-${index + 1}.example.com`,
      interval: 300,
      latestIp: '10.0.0.11',
      latestUpdateTime: '2026-06-03 07:28:08'
    },
    portMappings: createPortMappings(index + 1),
    firewallRules: createFirewallRules(index + 1),
    status: index % 4 === 1 ? 'failed' : index % 5 === 3 ? 'configuring' : 'configured',
    lastSyncTime: index === 0 ? '2026-05-28 11:45:26' : '2026-05-19 08:28:21'
  }));
};

// 模拟数据：接口未联调时用于页面展示
const initMockData = () => {
  initFixedNetworkData();
  initDynamicNetworkData();
};

// 本地筛选逻辑：模拟查询按钮触发后的接口筛选结果
const filterLocalData = (networkType: string) => {
  const sourceList = networkType === 'dynamic' ? dynamicNetworkList.value : fixedNetworkList.value;
  return sourceList.filter((item) => {
    const matchStatus = !queryParams.status || item.status === queryParams.status;
    const matchConnectorName = !queryParams.connectorName || item.connectorName.includes(queryParams.connectorName);
    return matchStatus && matchConnectorName;
  });
};

// 根据组网类型刷新对应列表和分页
const setTableData = (networkType: string) => {
  const filterList = filterLocalData(networkType);
  const pageState = networkType === 'dynamic' ? dynamicPage : fixedPage;
  const start = (pageState.pageNum - 1) * pageState.pageSize;

  if (networkType === 'dynamic') {
    dynamicTotal.value = filterList.length;
    dynamicTableList.value = filterList.slice(start, start + pageState.pageSize);
    return;
  }

  fixedTotal.value = filterList.length;
  fixedTableList.value = filterList.slice(start, start + pageState.pageSize);
};

// 加载列表数据：固定 IP 和动态 IP 两个列表分别维护分页数据
const loadTableData = async (networkType = activeTab.value) => {
  loading.value = true;
  try {
    // const res = await listConnectorNetwork({ ...queryParams, networkType });
    setTableData(networkType);
  } catch {
    setTableData(networkType);
  } finally {
    loading.value = false;
  }
};

// 获取状态展示配置
const getStatusMeta = (value: string) => {
  return statusOptions.find((item) => item.value === value) || statusOptions[0];
};

// 获取防火墙方向文本
const getDirectionText = (value: string) => {
  return value === 'outbound' ? '出站' : '入站';
};

// Tab 切换：两个列表各自保留分页状态
const handleTabChange = (name: string | number) => {
  queryParams.networkType = String(name);
  loadTableData(String(name));
};

// 打开编辑弹窗
const openEdit = (row: Record<string, any>) => {
  editDialogRef.value?.open(row);
};

// 查询：只重置当前列表页码后重新加载数据
const handleSearch = () => {
  const pageState = activeTab.value === 'dynamic' ? dynamicPage : fixedPage;
  pageState.pageNum = 1;
  loadTableData(activeTab.value);
};

// 重置：清空查询条件，只重置当前列表分页
const handleReset = () => {
  Object.assign(queryParams, initQuery(), { networkType: activeTab.value });
  const pageState = activeTab.value === 'dynamic' ? dynamicPage : fixedPage;
  pageState.pageNum = 1;
  loadTableData(activeTab.value);
};

// 同步组网配置
const handleSync = async (row: Record<string, any>) => {
  await proxy?.$modal.confirm(`是否确认同步连接器“${row.connectorName}”的组网配置？`);
  // await syncConnectorNetwork(row.id);
  proxy?.$modal.msgSuccess('同步成功');
  await loadTableData(activeTab.value);
};

// 分页切换：刷新对应列表数据
const changePage = (networkType: string) => {
  loadTableData(networkType);
};

// 页面初始化
onMounted(() => {
  initMockData();
  loadTableData('fixed');
  loadTableData('dynamic');
});
</script>

<style lang="scss" scoped>
.tabs-card,
.query-card,
.table-card {
  border: 0;
  border-radius: 8px;
  // box-shadow: 0 8px 22px rgba(20, 46, 92, 0.04);
}

.tabs-card {
  margin-bottom: 16px;

  :deep(.el-card__body) {
    padding: 0 14px;
    background: var(--el-bg-color);
  }
}

.network-tabs {
  :deep(.el-tabs__header) {
    margin: 0;
  }

  :deep(.el-tabs__nav-wrap::after) {
    display: none;
  }

  :deep(.el-tabs__item) {
    color: var(--el-text-color-regular);
  }

  :deep(.el-tabs__item.is-active) {
    color: var(--el-color-primary);
  }
}

.query-card {
  margin-bottom: 10px;
}

.query-item-width {
  width: 220px !important;
}

.query-form {
  :deep(.el-form-item) {
    margin-bottom: 14px;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: 34px;
    border-radius: 2px;
    background: #f7f8fa;
    box-shadow: none;
    width: 220px !important;
  }
  :deep(.el-date-editor.query-date-picker) {
    width: 220px !important;
    --el-date-editor-width: 220px;
    --el-date-editor-daterange-width: 220px;
    --el-date-editor-datetimerange-width: 220px;
  }
}

.table-card {
  height: auto;
  :deep(.el-card__body) {
    padding: 0;
  }
}
.network-table {
  color: var(--table-body-text-color);
  font-size: 14px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: var(--table-header-text-color);
    font-weight: 600;
    background: var(--table-header-bg);
  }

  :deep(.el-table__row) {
    height: 64px;
  }
}

.network-status {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  width: 76px;
  gap: 8px;
  opacity: 1;
  font-size: 14px;
  font-weight: 400;
  line-height: 21px;
  text-align: left;
}

.network-status-dot {
  width: 8px;
  height: 8px;
  opacity: 1;
  border-radius: 50%;
}

.network-status-configured {
  color: rgba(23, 127, 255, 1);

  .network-status-dot {
    background: rgba(23, 127, 255, 1);
  }
}

.network-status-configuring {
  color: rgba(153, 153, 153, 1);

  .network-status-dot {
    background: rgba(153, 153, 153, 1);
  }
}

.network-status-failed {
  color: rgba(255, 23, 23, 1);

  .network-status-dot {
    background: rgba(255, 23, 23, 1);
  }
}

.rule-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.rule-line {
  display: flex;
  align-items: center;
  gap: 4px;
  line-height: 20px;
  white-space: nowrap;
}

.firewall-line {
  justify-content: flex-start;
}

.protocol-tag,
.direction-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  height: 18px;
  padding: 0 4px;
  border-radius: 10px;
  font-size: 10px;
  font-weight: 600;
  line-height: 18px;
}

.protocol-tag {
  color: #404040;
  background: #f2f2f2 !important;
}

.direction-tag {
  color: #177fff;
  background: #dcecff;
}
</style>
