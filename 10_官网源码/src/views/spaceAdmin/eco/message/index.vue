<!--
  标题：      spaceAdmin/eco/message/index.vue
  功能：      P19 消息中心（行业空间端 · 生态管理；卖方 / 服务商亦可见收件箱）
  说明：      收件箱（已读 / 未读 / 类型筛选、点开即已读、全部已读、跳转业务详情）+「我发布的」视角（触达 / 已读统计）
              + 发布通知弹窗（USER 用 searchUserOptions / ROLE 角色 key / SPACE 当前空间 / ALL）。
              已读与发布后刷新 store/modules/tsMessage.ts 未读角标（refreshUnread(true)，不改 store）。
  当前版本：   2.0
  创建信息：   AI研发(W3) 2026-12-12
-->
<template>
  <div class="list-page p-4">
    <div class="page-head">
      <div>
        <div class="page-head__title">消息中心</div>
        <div class="page-head__desc">审核结果、任务提醒、需求匹配与平台公告统一收件；点开即标记已读，顶栏角标同步更新。</div>
      </div>
      <div>
        <el-button v-hasPermi="['ts:message:read']" :disabled="!unread" :loading="readingAll" @click="handleReadAll">全部已读（{{ unread }}）</el-button>
        <el-button v-hasPermi="['ts:message:publish']" type="primary" icon="Promotion" @click="openPublish">发布通知</el-button>
      </div>
    </div>

    <el-card shadow="never" class="query-card mb-4">
      <el-form :model="query" inline label-width="80px" @submit.prevent="search">
        <el-form-item label="视角">
          <el-radio-group v-model="view" @change="onViewChange">
            <el-radio-button value="inbox">收件箱</el-radio-button>
            <el-radio-button v-if="canPublish" value="sent">我发布的</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="view === 'inbox'" label="阅读状态">
          <el-radio-group v-model="readFilter" @change="search">
            <el-radio-button value="all">全部</el-radio-button>
            <el-radio-button value="unread">未读</el-radio-button>
            <el-radio-button value="read">已读</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="消息类型">
          <el-select v-model="query.msgTypes" multiple collapse-tags clearable placeholder="全部" style="width: 200px">
            <el-option v-for="d in ts_msg_type" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键字"><el-input v-model="query.keyword" placeholder="标题 / 内容" clearable style="width: 200px" @keyup.enter="search" /></el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" :loading="loading" @click="search">查询</el-button>
          <el-button icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <el-table v-loading="loading" :data="rows" border :row-class-name="rowClass" @row-click="openDetail">
        <el-table-column width="40" align="center">
          <template #default="{ row }"><span v-if="view === 'inbox' && !row.readFlag" class="dot-unread" /></template>
        </el-table-column>
        <el-table-column prop="msgType" label="类型" width="100">
          <template #default="{ row }"><el-tag size="small" :type="typeTag(row.msgType)" effect="plain">{{ dictLabel(ts_msg_type, row.msgType) }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="260">
          <template #default="{ row }"><span :class="{ 'font-600': view === 'inbox' && !row.readFlag }">{{ row.title }}</span></template>
        </el-table-column>
        <el-table-column prop="content" label="摘要" min-width="260" show-overflow-tooltip />
        <el-table-column prop="senderName" label="发送方" width="90" />
        <el-table-column v-if="view === 'sent'" label="目标 / 触达 / 已读" width="170">
          <template #default="{ row }">{{ targetLabel(row.targetType) }} · {{ row.targetCount ?? 0 }} / {{ row.readCount ?? 0 }}</template>
        </el-table-column>
        <el-table-column prop="sendTime" label="时间" width="150"><template #default="{ row }">{{ parseTime(row.sendTime, '{y}-{m}-{d} {h}:{i}') }}</template></el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click.stop="openDetail(row)">查看</el-button>
            <el-button v-if="row.routePath" v-hasPermi="['ts:message:jump']" type="primary" link @click.stop="jump(row)">前往</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
    </el-card>

    <!-- 详情 -->
    <el-dialog v-model="detail.visible" :title="detail.data?.title || '消息详情'" width="640px" destroy-on-close append-to-body>
      <template v-if="detail.data">
        <div class="mb-3 text-gray-500 text-13px">
          <el-tag size="small" :type="typeTag(detail.data.msgType)" effect="plain" class="mr-2">{{ dictLabel(ts_msg_type, detail.data.msgType) }}</el-tag>
          {{ detail.data.senderName }} · {{ parseTime(detail.data.sendTime) }}
          <span v-if="detail.data.readTime" class="ml-2">· 已读于 {{ parseTime(detail.data.readTime, '{y}-{m}-{d} {h}:{i}') }}</span>
        </div>
        <div class="msg-content">{{ detail.data.content || '（无正文）' }}</div>
      </template>
      <template #footer>
        <el-button @click="detail.visible = false">关闭</el-button>
        <el-button v-if="detail.data?.routePath" type="primary" @click="jump(detail.data!)">前往处理</el-button>
      </template>
    </el-dialog>

    <!-- 发布通知 -->
    <el-dialog v-model="pub.visible" title="发布通知" width="640px" destroy-on-close append-to-body>
      <el-form ref="pubRef" :model="pub.data" :rules="pubRules" label-width="90px">
        <el-form-item label="消息类型" prop="msgType">
          <el-radio-group v-model="pub.data.msgType">
            <el-radio-button value="NOTICE">系统公告</el-radio-button>
            <el-radio-button value="PLATFORM">平台通知</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="标题" prop="title"><el-input v-model="pub.data.title" maxlength="200" show-word-limit /></el-form-item>
        <el-form-item label="内容" prop="content"><el-input v-model="pub.data.content" type="textarea" :rows="4" maxlength="2000" show-word-limit /></el-form-item>
        <el-form-item label="接收范围" prop="targetType">
          <el-radio-group v-model="pub.data.targetType" @change="pub.data.targetIds = []">
            <el-radio-button value="USER">指定用户</el-radio-button>
            <el-radio-button value="ROLE">按角色</el-radio-button>
            <el-radio-button value="SPACE">当前空间全员</el-radio-button>
            <el-radio-button value="ALL">平台全员</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="pub.data.targetType === 'USER'" label="接收用户" prop="targetIds">
          <el-select v-model="pub.data.targetIds" multiple filterable remote :remote-method="searchUsers" :loading="userLoading" placeholder="输入姓名 / 账号搜索" style="width: 100%">
            <el-option v-for="u in userOptions" :key="u.userId" :label="`${u.nickName}（${u.userName}）`" :value="String(u.userId)" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="pub.data.targetType === 'ROLE'" label="接收角色" prop="targetIds">
          <el-checkbox-group v-model="pub.data.targetIds">
            <el-checkbox v-for="r in ROLE_OPTIONS" :key="r.key" :value="r.key">{{ r.label }}</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="跳转路径" prop="routePath"><el-input v-model="pub.data.routePath" maxlength="200" placeholder="选填，如 /space-admin/eco/task" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pub.visible = false">取消</el-button>
        <el-button type="primary" :loading="pub.saving" @click="doPublish">发布</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="EcoMessage">
import { listMessage, getMessage, readMessage, readAllMessage, publishMessage } from '@/api/trustspace/message';
import type { TsMessagePublishBo, TsMessageQuery, TsMessageVo } from '@/api/trustspace/message/types';
import { usePageList } from '@/hooks/trustspace';
import { parseTime } from '@/utils/ruoyi';
import { searchUserOptions } from '@/api/trustspace/common';
import type { TsUserOptionVo } from '@/api/trustspace/types';
import { useTsMessageStore } from '@/store/modules/tsMessage';
import type { FormInstance, FormRules } from 'element-plus';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const messageStore = useTsMessageStore();
const { ts_msg_type } = toRefs<any>(proxy?.useDict('ts_msg_type'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const typeTag = (t?: string) => (({ AUDIT_RESULT: 'success', TASK_REMIND: 'warning', DEMAND_MATCH: 'primary', NOTICE: 'info', PLATFORM: 'info' }) as Record<string, any>)[t || ''] || 'info';
const targetLabel = (t?: string) => ({ USER: '指定用户', ROLE: '角色', SPACE: '全空间', ALL: '全员' })[t || ''] || t || '-';
/** 可选角色（与 gen_menu_dict.py ROLES 一致，7 个固定系统角色，无需调用 /system/role） */
const ROLE_OPTIONS = [
  { key: 'ts_admin', label: '管理员' },
  { key: 'ts_operator', label: '操作员' },
  { key: 'ts_account_manager', label: '客户经理' },
  { key: 'ts_dept_leader', label: '部门负责人' },
  { key: 'ts_seller', label: '卖方' },
  { key: 'ts_service_provider', label: '服务商' },
  { key: 'ts_portal_user', label: '门户用户' }
];
const canPublish = computed(() => proxy?.$auth.hasPermi('ts:message:publish'));

const view = ref<'inbox' | 'sent'>('inbox');
const readFilter = ref<'all' | 'unread' | 'read'>('all');
const { loading, rows, total, pageNum, pageSize, query, load, search, reset } = usePageList<TsMessageQuery, TsMessageVo>({
  fetcher: (q) => listMessage({ ...q, unreadOnly: view.value === 'inbox' && readFilter.value !== 'all' ? readFilter.value === 'unread' : undefined, sentByMe: view.value === 'sent' || undefined }),
  initialQuery: () => ({ keyword: '', msgTypes: [] })
});
const onViewChange = () => {
  readFilter.value = 'all';
  search();
};
const handleReset = () => {
  readFilter.value = 'all';
  reset();
};
const unread = computed(() => messageStore.unreadCount);
const rowClass = ({ row }: { row: TsMessageVo }) => (view.value === 'inbox' && !row.readFlag ? 'row-unread' : '');
onMounted(() => messageStore.refreshUnread(true));

// ---------------------------------------------------------------- 详情（点开即已读）
const detail = reactive<{ visible: boolean; data?: TsMessageVo }>({ visible: false });
const openDetail = async (row: TsMessageVo) => {
  detail.data = (await getMessage(row.messageId)).data;
  detail.visible = true;
  if (view.value === 'inbox' && !row.readFlag && proxy?.$auth.hasPermi('ts:message:read')) {
    await readMessage(row.messageId);
    row.readFlag = true;
    detail.data.readFlag = true;
    // 先本地 -1 即时反馈，再强制拉取服务端未读数（绕过 store 30s 节流），保证顶栏角标与收件箱一致
    messageStore.setUnread(messageStore.unreadCount - 1);
    await messageStore.refreshUnread(true);
  }
};
const readingAll = ref(false);
const handleReadAll = async () => {
  readingAll.value = true;
  try {
    const n = (await readAllMessage()).data || 0;
    ElMessage.success(`已将 ${n} 条消息标记为已读`);
    messageStore.setUnread(0);
    await messageStore.refreshUnread(true);
    load();
  } finally {
    readingAll.value = false;
  }
};
const jump = (m: TsMessageVo) => {
  if (!m.routePath) return;
  detail.visible = false;
  router.push(m.routePath);
};

// ---------------------------------------------------------------- 发布
const pubRef = ref<FormInstance>();
const emptyPub = (): TsMessagePublishBo => ({ msgType: 'NOTICE', title: '', content: '', targetType: 'ROLE', targetIds: [], routePath: '' });
const pub = reactive<{ visible: boolean; saving: boolean; data: TsMessagePublishBo }>({ visible: false, saving: false, data: emptyPub() });
const pubRules: FormRules = {
  msgType: [{ required: true, message: '请选择消息类型', trigger: 'change' }],
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  targetType: [{ required: true, message: '请选择接收范围', trigger: 'change' }],
  targetIds: [{ validator: (_r, v, cb) => ((pub.data.targetType === 'USER' || pub.data.targetType === 'ROLE') && !(v && v.length) ? cb(new Error('请选择接收对象')) : cb()), trigger: 'change' }]
};
const userOptions = ref<TsUserOptionVo[]>([]);
const userLoading = ref(false);
const searchUsers = async (kw: string) => {
  userLoading.value = true;
  try {
    userOptions.value = (await searchUserOptions({ keyword: kw, limit: 30 })).data || [];
  } finally {
    userLoading.value = false;
  }
};
const openPublish = () => {
  pub.data = emptyPub();
  pub.visible = true;
};
const doPublish = async () => {
  await pubRef.value?.validate();
  if (pub.data.targetType === 'ALL') {
    try {
      await ElMessageBox.confirm('将发送给平台全部启用账号，是否继续？', '确认发布', { type: 'warning' });
    } catch {
      return;
    }
  }
  pub.saving = true;
  try {
    await publishMessage(pub.data);
    ElMessage.success('通知已发布');
    pub.visible = false;
    // 发布目标可能包含自己（ROLE / SPACE / ALL），强制刷新角标
    await messageStore.refreshUnread(true);
    if (view.value === 'sent') load();
  } finally {
    pub.saving = false;
  }
};
</script>

<style lang="scss" scoped>
.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 16px;
  &__title { font-size: 18px; font-weight: 600; color: #262626; }
  &__desc { margin-top: 4px; font-size: 13px; color: #8c8c8c; }
}
.font-600 { font-weight: 600; }
.text-13px { font-size: 13px; }
.dot-unread { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--el-color-danger); }
.msg-content { white-space: pre-wrap; line-height: 1.8; color: #262626; min-height: 60px; }
:deep(.el-table__row) { cursor: pointer; }
:deep(.row-unread) td { background: #f5f9ff; }
</style>
