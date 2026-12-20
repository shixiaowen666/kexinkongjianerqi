<!--
  标题：         logManage/audit/index.vue
  功能：         日志审计
  说明：         基础支撑平台-日志管理-日志审计；布局同告警列表，仅多 Tab 切换
  当前版本：     1.5
  创建信息：     Created by  郭旭东 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-03：日志审计/操作追溯双 Tab
    -  2026-08-05：Tab 与筛选表单合并至同一 query-card
    -  2026-08-14：联调 /operLog/audit/*
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <div class="list-page">
    <AuditListPanel v-show="activeTab === 'audit'" ref="auditListRef" @detail="handleOpenDetail">
      <template #query-header>
        <el-tabs v-model="activeTab" class="status-filter-tabs status-filter-tabs--in-card" @tab-change="handleTabChange">
          <el-tab-pane v-for="tab in pageTabs" :key="tab.value" :label="tab.label" :name="tab.value" />
        </el-tabs>
      </template>
    </AuditListPanel>

    <AuditTracePanel v-show="activeTab === 'trace'" ref="auditTraceRef">
      <template #query-header>
        <el-tabs v-model="activeTab" class="status-filter-tabs status-filter-tabs--in-card" @tab-change="handleTabChange">
          <el-tab-pane v-for="tab in pageTabs" :key="tab.value" :label="tab.label" :name="tab.value" />
        </el-tabs>
      </template>
    </AuditTracePanel>

    <AuditDetailDialog :visible="detailDialog.visible" :detail="detailDialog.data" :loading="detailDialog.loading" @close="handleCloseDetail" />
  </div>
</template>

<script setup lang="ts" name="LogAudit">
import { reactive, ref } from 'vue';
import { getAuditLog, type AuditLogVo } from '@/api/logManage/audit';
import AuditDetailDialog from './components/auditDetailDialog.vue';
import AuditListPanel from './components/auditListPanel.vue';
import AuditTracePanel from './components/auditTracePanel.vue';
import { AUDIT_PAGE_TABS } from './constants';

const pageTabs = AUDIT_PAGE_TABS;
const activeTab = ref<(typeof AUDIT_PAGE_TABS)[number]['value']>('audit');

const auditListRef = ref<InstanceType<typeof AuditListPanel>>();
const auditTraceRef = ref<InstanceType<typeof AuditTracePanel>>();

const detailDialog = reactive<{ visible: boolean; loading: boolean; data: AuditLogVo | null }>({
  visible: false,
  loading: false,
  data: null
});

/** Tab 切换 */
const handleTabChange = (name: string | number) => {
  if (name === 'audit') {
    auditListRef.value?.getList();
  }
};

/** 打开详情 */
const handleOpenDetail = async (row: AuditLogVo) => {
  detailDialog.visible = true;
  detailDialog.loading = true;
  detailDialog.data = null;
  try {
    if (row.operId == null || row.operId === '') {
      detailDialog.data = { ...row };
      return;
    }
    const res = (await getAuditLog(row.operId)) as unknown as { data?: AuditLogVo } & AuditLogVo;
    detailDialog.data = (res?.data ?? res) as AuditLogVo;
  } catch {
    detailDialog.data = { ...row };
  } finally {
    detailDialog.loading = false;
  }
};

/** 关闭详情 */
const handleCloseDetail = () => {
  detailDialog.visible = false;
  detailDialog.data = null;
};
</script>
