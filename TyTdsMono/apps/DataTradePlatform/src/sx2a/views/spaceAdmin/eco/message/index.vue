<!--
  标题：      spaceAdmin/eco/message/index.vue
  功能：      P19 消息中心（行业空间端 · 生态管理；卖方 / 服务商亦可见收件箱）
  说明：      收件箱（页签：全部 / 未读 / 平台通知 / 任务提醒 / 审批 / 需求匹配 / 我发布的；点开即已读、全部已读、跳转业务详情）
              + 发布通知弹窗（USER 用 searchUserOptions / ROLE 角色 key / SPACE 当前空间 / ALL）。
              已读与发布后刷新 store/modules/tsMessage.ts 未读角标（refreshUnread(true)，不改 store）。
              【R7 UI】按墨刀 044_P19-消息中心.png + 041/042 消息详情 + 043 发布通知：
              ts-page → ts-page-head → ts-two-col（左：单张 ts-card--tabs（页签 + 竖排 ts-filter + 工具行 + ts-table + 分页）；右：伙伴门户说明 / 触达渠道 / 消息类型）→ ts-tip-bar；
              详情 el-dialog.ts-dialog--md.eco-message-dialog（ts-dialog__head + ts-desc + 正文 + 前往处理）；发布 ts-dialog--md.eco-message-publish-dialog（label-position=top）。
  当前版本：   3.0
  创建信息：   AI研发(W3) 2026-12-12
  修改记录：
    - 2026-12-14：R9 UA-07：页头补统一空间徽标 SpaceBadge
    - 2026-12-13：R7 UI 收尾：列表骨架 + 页签 + 详情 / 发布弹窗按 044/041/042/043 改版；本地 .dot-unread 保留（无对应积木）（W3）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">消息中心</div>
        <div class="ts-page-head__desc page-head__desc">平台与生态伙伴的统一沟通入口：审核结果、任务提醒、需求匹配与平台公告一站触达；点开即标记已读，顶栏角标同步更新。</div>
      </div>
      <div class="ts-page-head__extra">
        <space-badge />
        <el-button v-hasPermi="['ts:message:publish']" type="primary" @click="openPublish">+ 发布通知</el-button>
      </div>
    </div>

    <div class="ts-two-col" style="--ts-aside-w: 300px">
      <div class="ts-card ts-card--tabs table-card">
        <el-tabs v-model="tab" @tab-change="onTabChange">
          <el-tab-pane name="all" label="全部" />
          <el-tab-pane name="unread"><template #label>未读<span v-if="unread" class="ts-tabs__count ts-tabs__count--warn">{{ unread }}</span></template></el-tab-pane>
          <el-tab-pane name="platform" label="平台通知" />
          <el-tab-pane name="task" label="任务提醒" />
          <el-tab-pane name="audit" label="审批" />
          <el-tab-pane name="demand" label="需求匹配" />
          <el-tab-pane v-if="canPublish" name="sent" label="我发布的" />
        </el-tabs>

        <div class="ts-filter query-card" style="--ts-filter-cols: 3">
          <div class="ts-filter__grid">
            <div class="ts-filter__row">
              <label class="ts-filter__label">搜索消息</label>
              <el-input v-model="query.keyword" placeholder="标题 / 内容" clearable @keyup.enter="search" />
            </div>
            <div class="ts-filter__row">
              <label class="ts-filter__label">消息类型</label>
              <el-select v-model="query.msgTypes" multiple collapse-tags clearable placeholder="全部" :disabled="tab !== 'all' && tab !== 'unread' && tab !== 'sent'">
                <el-option v-for="d in ts_msg_type" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </div>
            <div v-if="view === 'inbox'" class="ts-filter__row">
              <label class="ts-filter__label">阅读状态</label>
              <el-select v-model="readFilter" placeholder="全部" :disabled="tab === 'unread'">
                <el-option label="全部" value="all" /><el-option label="未读" value="unread" /><el-option label="已读" value="read" />
              </el-select>
            </div>
          </div>
          <div class="ts-table-toolbar table-toolbar">
            <div class="ts-table-toolbar__left">
              <el-button type="primary" :loading="loading" @click="search">查询</el-button>
              <el-button @click="handleReset">重置</el-button>
              <el-divider direction="vertical" />
              <el-button v-hasPermi="['ts:message:read']" :disabled="!unread" :loading="readingAll" @click="handleReadAll">全部已读</el-button>
            </div>
            <div class="ts-table-toolbar__right">共 {{ total }} 条<template v-if="view === 'inbox'"> · 未读 <b :class="{ 'text-danger': unread }">{{ unread }}</b></template></div>
          </div>
        </div>

        <el-table v-loading="loading" :data="rows" class="ts-table" :row-class-name="rowClass" @row-click="openDetail">
          <el-table-column prop="msgType" label="类型" width="110">
            <template #default="{ row }"><span class="ts-tag" :class="typeTagClass(row.msgType)">{{ dictLabel(ts_msg_type, row.msgType) }}</span></template>
          </el-table-column>
          <el-table-column prop="title" label="标题" min-width="320">
            <template #default="{ row }">
              <div class="msg-title">
                <span class="dot-unread" :class="{ 'is-read': view !== 'inbox' || row.readFlag, [dotTone(row.msgType)]: true }" />
                <div class="msg-title__main">
                  <span class="ts-cell-title" :class="{ 'is-unread': view === 'inbox' && !row.readFlag }">{{ row.title }}</span>
                  <span class="ts-cell-sub">{{ view === 'sent' ? `接收范围：${targetLabel(row.targetType)} · 触达 ${row.targetCount ?? 0} / 已读 ${row.readCount ?? 0}` : row.content || '—' }}</span>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="senderName" label="发送人" width="110"><template #default="{ row }">{{ row.senderName || '系统' }}</template></el-table-column>
          <el-table-column prop="sendTime" label="时间" width="150"><template #default="{ row }">{{ parseTime(row.sendTime, '{y}-{m}-{d} {h}:{i}') }}</template></el-table-column>
          <el-table-column label="操作" width="110" fixed="right">
            <template #default="{ row }">
              <div class="ts-ops">
                <el-button type="primary" link @click.stop="openDetail(row)">查看</el-button>
                <el-button v-if="row.routePath" v-hasPermi="['ts:message:jump']" type="primary" link @click.stop="jump(row)">前往</el-button>
              </div>
            </template>
          </el-table-column>
          <template #empty><div class="ts-empty">{{ view === 'inbox' ? '暂无消息' : '尚未发布过通知' }}</div></template>
        </el-table>
        <pagination v-show="total > 0" v-model:page="pageNum" v-model:limit="pageSize" :total="total" @pagination="load" />
      </div>

      <aside class="msg-aside">
        <div class="ts-card">
          <div class="ts-card__title">伙伴门户说明</div>
          <p class="msg-aside__text">生态伙伴（数据提供方 / 需求方 / 服务商）登录后进入「伙伴门户」：消息中心 + 我的任务 + 我的档案 + 商机协同。内部员工按部门看到全员 / 定向通知。</p>
          <div class="msg-aside__box">
            <div class="msg-aside__box-title">触达渠道</div>
            <div class="msg-aside__box-text">站内消息（复用一期 SysMessage）｜ 定向推送（按角色 / 部门 / 伙伴）｜ 邮件（复用一期 SysEmail）</div>
          </div>
        </div>
        <div class="ts-card">
          <div class="ts-card__title">消息类型</div>
          <ul class="msg-aside__types">
            <li v-for="d in ts_msg_type" :key="d.value">
              <span class="ts-tag" :class="typeTagClass(d.value)">{{ d.label }}</span>
              <span class="msg-aside__type-desc">{{ TYPE_DESC[d.value] || '由业务事件自动触发' }}</span>
            </li>
          </ul>
        </div>
      </aside>
    </div>

    <div class="ts-tip-bar ts-tip-bar--dev">
      设计说明：复用一期 SysMessage 站内消息体系扩展：新增消息分类（通知 / 任务 / 审批 / 匹配 / 平台）与定向接收（角色 / 空间 / 指定用户），「审核结果」「任务分派」「任务逾期」「证照临期」等系统通知由业务事件自动触发，无需人工发布。
    </div>

    <!-- 消息详情（墨刀 041 / 042） -->
    <el-dialog v-model="detail.visible" class="ts-dialog ts-dialog--md eco-message-dialog" align-center destroy-on-close append-to-body>
      <template #header>
        <div class="ts-dialog__head">
          <b class="ts-dialog__head-title">消息详情 · {{ dictLabel(ts_msg_type, detail.data?.msgType) }}</b>
          <span class="ts-dialog__head-tags"><span v-if="detail.data && !detail.data.readFlag" class="ts-tag ts-tag--danger">未读</span></span>
        </div>
      </template>
      <template v-if="detail.data">
        <div class="ts-desc">
          <div class="ts-desc__item"><span class="ts-desc__label">消息类型</span><span class="ts-desc__value"><span class="ts-tag" :class="typeTagClass(detail.data.msgType)">{{ dictLabel(ts_msg_type, detail.data.msgType) }}</span></span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">重要级别</span><span class="ts-desc__value"><span class="ts-tag" :class="detail.data.msgType === 'TASK_REMIND' || detail.data.msgType === 'AUDIT_RESULT' ? 'ts-tag--danger' : 'ts-tag--grey'">{{ detail.data.msgType === 'TASK_REMIND' || detail.data.msgType === 'AUDIT_RESULT' ? '重要' : '普通' }}</span></span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">发送人</span><span class="ts-desc__value">{{ detail.data.senderName || '系统' }}</span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">发送时间</span><span class="ts-desc__value">{{ parseTime(detail.data.sendTime) }}</span></div>
          <div v-if="detail.data.targetType" class="ts-desc__item"><span class="ts-desc__label">接收范围</span><span class="ts-desc__value">{{ targetLabel(detail.data.targetType) }}</span></div>
          <div class="ts-desc__item"><span class="ts-desc__label">触达渠道</span><span class="ts-desc__value">站内消息（SysMessage）</span></div>
          <div v-if="detail.data.readTime" class="ts-desc__item ts-desc__item--full"><span class="ts-desc__label">已读时间</span><span class="ts-desc__value">{{ parseTime(detail.data.readTime, '{y}-{m}-{d} {h}:{i}') }}</span></div>
        </div>
        <div class="ts-section-title mt-4">消息正文</div>
        <div class="msg-content">
          <div class="msg-content__title">{{ detail.data.title }}</div>
          <div class="msg-content__body">{{ detail.data.content || '（无正文）' }}</div>
        </div>
        <div v-if="detail.data.routePath" class="ts-tip-bar ts-tip-bar--plain mt-4">关联业务：{{ detail.data.routePath }}，点击「前往处理」跳转。</div>
      </template>
      <template #footer>
        <el-button @click="detail.visible = false">关 闭</el-button>
        <el-button v-if="detail.data?.routePath" v-hasPermi="['ts:message:jump']" type="primary" @click="jump(detail.data!)">前往处理</el-button>
      </template>
    </el-dialog>

    <!-- 发布通知（墨刀 043） -->
    <el-dialog v-model="pub.visible" title="发布通知" class="ts-dialog ts-dialog--md eco-message-publish-dialog" align-center destroy-on-close append-to-body :close-on-click-modal="false">
      <el-form ref="pubRef" :model="pub.data" :rules="pubRules" label-position="top">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="消息分类" prop="msgType">
              <el-select v-model="pub.data.msgType" style="width: 100%">
                <el-option label="系统公告" value="NOTICE" />
                <el-option label="平台通知" value="PLATFORM" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12"><el-form-item label="标题" prop="title"><el-input v-model="pub.data.title" maxlength="200" show-word-limit /></el-form-item></el-col>
        </el-row>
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
        <el-form-item label="正文" prop="content"><el-input v-model="pub.data.content" type="textarea" :rows="5" maxlength="2000" show-word-limit placeholder="通知正文…" /></el-form-item>
        <el-form-item label="跳转路径（选填）" prop="routePath"><el-input v-model="pub.data.routePath" maxlength="200" placeholder="如 /sx2/industry-space/eco/task，收件人可「前往处理」" /></el-form-item>
      </el-form>
      <div class="ts-tip-bar ts-tip-bar--plain">定向推送复用一期 SysMessage 体系扩展（分类 + 接收维度）；「证照临期」「任务分派」等系统通知由业务事件自动触发，无需人工发布。</div>
      <template #footer>
        <el-button @click="pub.visible = false">取消</el-button>
        <el-button type="primary" :loading="pub.saving" @click="doPublish">发 布</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="EcoMessage">
import { checkPermi as sx2aCheckPermi } from '@sx2a/utils/permission';
const sx2aHasPermi = (p: string) => sx2aCheckPermi([p]);
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';
import { listMessage, getMessage, readMessage, readAllMessage, publishMessage } from '@sx2a/api/trustspace/message';
import type { TsMessagePublishBo, TsMessageQuery, TsMessageVo } from '@sx2a/api/trustspace/message/types';
import { usePageList } from '@sx2a/hooks/trustspace';
import { parseTime } from '@sx2a/utils/ruoyi';
import { searchUserOptions } from '@sx2a/api/trustspace/common';
import type { TsUserOptionVo } from '@sx2a/api/trustspace/types';
import { useTsMessageStore } from '@sx2a/store/tsMessage';
import type { FormInstance, FormRules } from 'element-plus';
import SpaceBadge from '@sx2a/components/trustspace/SpaceBadge.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();
const messageStore = useTsMessageStore();
const { ts_msg_type } = toRefs<any>(sx2aUseDict('ts_msg_type'));
const dictLabel = (opts: DictDataOption[] | undefined, v?: string) => opts?.find((o) => o.value === v)?.label || v || '-';
const typeTagClass = (t?: string) => (({ AUDIT_RESULT: 'ts-tag--success', TASK_REMIND: 'ts-tag--warning', DEMAND_MATCH: '', NOTICE: 'ts-tag--grey', PLATFORM: '' }) as Record<string, string>)[t || ''] ?? 'ts-tag--grey';
const dotTone = (t?: string) => (({ AUDIT_RESULT: 'is-danger', TASK_REMIND: 'is-warning', DEMAND_MATCH: 'is-primary', NOTICE: 'is-grey', PLATFORM: 'is-primary' }) as Record<string, string>)[t || ''] || 'is-grey';
const targetLabel = (t?: string) => ({ USER: '指定用户', ROLE: '角色', SPACE: '全空间', ALL: '全员' })[t || ''] || t || '-';
const TYPE_DESC: Record<string, string> = { AUDIT_RESULT: '入驻 / 上架等审核结果，自动触发', TASK_REMIND: '任务分派 / 交付 / 逾期提醒，自动触发', DEMAND_MATCH: '需求与能力匹配推荐', NOTICE: '运营人工发布的系统公告', PLATFORM: '平台级通知（政策 / 维护）' };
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
const canPublish = computed(() => sx2aHasPermi('ts:message:publish'));

// 页签（墨刀 044）→ 视角 / 阅读状态 / 类型 三个查询维度的组合
type Tab = 'all' | 'unread' | 'platform' | 'task' | 'audit' | 'demand' | 'sent';
const TAB_TYPES: Record<string, string[]> = { platform: ['NOTICE', 'PLATFORM'], task: ['TASK_REMIND'], audit: ['AUDIT_RESULT'], demand: ['DEMAND_MATCH'] };
const tab = ref<Tab>('all');
const view = computed<'inbox' | 'sent'>(() => (tab.value === 'sent' ? 'sent' : 'inbox'));
const readFilter = ref<'all' | 'unread' | 'read'>('all');
const { loading, rows, total, pageNum, pageSize, query, load, search, reset } = usePageList<TsMessageQuery, TsMessageVo>({
  fetcher: (q) =>
    listMessage({
      ...q,
      msgTypes: TAB_TYPES[tab.value] || q.msgTypes,
      unreadOnly: view.value === 'inbox' && readFilter.value !== 'all' ? readFilter.value === 'unread' : undefined,
      sentByMe: view.value === 'sent' || undefined
    }),
  initialQuery: () => ({ keyword: '', msgTypes: [] })
});
const onTabChange = () => {
  readFilter.value = tab.value === 'unread' ? 'unread' : 'all';
  if (TAB_TYPES[tab.value]) query.msgTypes = [];
  search();
};
const handleReset = () => {
  readFilter.value = tab.value === 'unread' ? 'unread' : 'all';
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
  if (view.value === 'inbox' && !row.readFlag && sx2aHasPermi('ts:message:read')) {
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
.ts-card.table-card {
  > .el-tabs,
  > .ts-filter,
  > .pagination-container {
    flex-shrink: 0;
  }
}
.ts-filter { margin-bottom: 12px; }
.ts-table-toolbar .el-divider--vertical { margin: 0 4px; }
.text-danger { color: var(--el-color-danger); }
.mt-4 { margin-top: 16px; }
// 标题列：未读圆点 + 标题 / 摘要（墨刀 044）。圆点无对应积木，保留本地 class
.msg-title {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  &__main { display: flex; flex-direction: column; min-width: 0; }
  .ts-cell-title.is-unread { font-weight: 600; }
}
.dot-unread {
  flex: 0 0 8px;
  margin-top: 7px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--el-color-primary);
  &.is-danger { background: var(--el-color-danger); }
  &.is-warning { background: var(--el-color-warning); }
  &.is-grey { background: var(--el-text-color-placeholder); }
  &.is-read { background: var(--el-border-color); }
}
:deep(.el-table__row) { cursor: pointer; }
// R8-C（UA-19）：未读行只保留「圆点 + 加粗」两重强调，去掉整行浅蓝底
:deep(.row-unread) td { background: transparent; }
// 右侧说明栏（墨刀 044）
.msg-aside {
  display: flex;
  flex-direction: column;
  gap: 16px;
  &__text { margin: 0; font-size: 13px; line-height: 1.8; color: var(--el-text-color-regular); }
  &__box {
    margin-top: 12px;
    padding: 12px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--app-radius-base, 4px);
    background: var(--el-fill-color-lighter);
    &-title { font-size: 13px; font-weight: 600; color: var(--el-text-color-primary); }
    &-text { margin-top: 6px; font-size: 12px; line-height: 1.7; color: var(--el-text-color-secondary); }
  }
  &__types {
    list-style: none;
    margin: 0;
    padding: 0;
    li { display: flex; align-items: center; gap: 10px; padding: 7px 0; border-bottom: 1px dashed var(--el-border-color-lighter); &:last-child { border-bottom: 0; } }
  }
  &__type-desc { font-size: 12px; color: var(--el-text-color-secondary); }
}
// 详情正文框（墨刀 041）
.msg-content {
  padding: 14px 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-radius-base, 4px);
  background: var(--el-fill-color-lighter);
  &__title { font-size: 14px; font-weight: 600; color: var(--el-text-color-primary); }
  &__body { margin-top: 8px; white-space: pre-wrap; line-height: 1.8; font-size: 13px; color: var(--el-text-color-regular); min-height: 48px; }
}
</style>
