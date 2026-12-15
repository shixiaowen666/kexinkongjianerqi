<!--
  标题：      spaceAdmin/space/portalConfig/index.vue
  功能：      P04 门户配置：顶部空间切换（useSpaceStore.setCurrentSpace）→ 基本信息（标题 / Logo / 主题色（7 行业预设）/ 标语 / 简介 Editor）
              → 栏目开关与排序（columnsJson）→ Banner ≤5（ImageUpload + 标题 + 链接，原生拖拽排序）→ 推荐数仓 ≤6（穿梭框，候选 = 本空间 ACTIVE 伙伴）
              → 保存 PUT（保存即生效）/ 发布 / 预览门户（新窗口 /space/{code}/home?preview=1）。停用空间整表单只读。
  说明：      数据来源 GET/PUT /trustspace/space/portal/{spaceId}、PUT /publish；伙伴候选 GET /trustspace/partner/list（W3，只读）。
  说明（UI）：【阶段 2 UI】按墨刀 _materials/ui/modao/space/007_P04-门户配置.png：ts-page-head「子空间门户配置」+ 右侧「发布 / 保存配置 / 预览门户效果」→
              单张 ts-card「配置信息」（右上 选择子空间 + 生效状态 pill）→ 区块「基础与主题」（label-position=top 4 列：空间名称 / 标识 / 门户状态 / 门户标题 / 域名 / 标语 / Logo；主题色方案色块）
              → 页签「轮播图管理 n/5 ｜ 门户栏目 ｜ 推荐数商 n/6」→ ts-tip-bar 设计说明。
              保留 e2e 选择器：.page-head button（保存配置 / 发布）、「门户标题」el-form-item、.banner-row + input[placeholder*=标题|链接] + .el-upload-list__item、「添加 Banner」、.col-row（第 2 个按钮 = 下移、.el-switch）、.el-transfer-panel、.empty-tip。
              TODO(UI)：稿中「推荐产品 / 推荐方案 / 空间资讯」页签无对应接口（W1 仅推荐数商），本轮不做 → 回报【需架构师】。
  当前版本：   3.0
  创建信息：   AI研发（W1） 2026-12-12
  修改记录：
    - 2026-12-13：阶段 2 UI 改版 R6（仅版式；接口 / 权限 / 校验不变）
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">子空间门户配置</div>
        <div class="ts-page-head__desc page-head__desc">每个子空间独立维护门户主题与展示内容，配置<b>保存即时生效</b>于门户端。门户栏目自由展示内容自动驱动渲染：有轮播图即展示 Banner，有推荐数商即展示数商专区。</div>
      </div>
      <div class="ts-page-head__extra">
        <el-button v-hasPermi="['ts:portalConfig:edit']" :disabled="!editable || !cfg?.configId" :loading="publishing" @click="publish">发布</el-button>
        <el-button v-hasPermi="['ts:portalConfig:edit']" :disabled="!editable" :loading="saving" @click="save">保存配置</el-button>
        <el-button v-hasPermi="['ts:portalConfig:preview']" type="primary" :disabled="!cfg" @click="preview">预览门户效果</el-button>
      </div>
    </div>

    <el-form ref="formRef" v-loading="loading" :model="form" :rules="rules" label-position="top" :disabled="!editable" class="pc-form">
      <!-- 配置信息（墨刀 007 外层大卡）：标题 + 右侧「选择子空间」+ 生效状态 -->
      <div class="ts-card pc-card">
        <div class="pc-card__head">
          <div class="ts-card__title">配置信息<span v-if="cfg?.publishTime" class="ts-card__sub ml-3">最近发布 {{ fmtTime(cfg.publishTime) }}</span></div>
          <div class="pc-card__head-extra">
            <span class="pc-label">选择子空间</span>
            <el-select :model-value="spaceStore.currentSpaceId" placeholder="选择空间" style="width: 220px" :disabled="false" @change="switchSpace">
              <el-option v-for="sp in spaceStore.mySpaces" :key="sp.spaceId" :label="sp.spaceName" :value="String(sp.spaceId)">
                <span class="flex items-center gap-2"><span class="dotc" :style="{ background: sp.themeColor }" />{{ sp.spaceName }}<span class="text-xs text-gray-400 ml-auto">{{ sp.spaceCode }}</span></span>
              </el-option>
            </el-select>
            <span v-if="cfg && !editable" class="status-pill status-pill--canceled">空间已停用 · 只读</span>
            <span v-else-if="cfg && !cfg.configId" class="status-pill status-pill--pending">未初始化 · 模板默认值</span>
            <span v-else-if="cfg" class="status-pill status-pill--approved">配置已生效</span>
          </div>
        </div>

        <!-- 基础与主题 -->
        <div class="pc-section">
          <div class="pc-section__title">基础与主题<span class="pc-section__sub">修改即时生效于门户端</span></div>
          <div class="pc-grid" style="--pc-cols: 4">
            <el-form-item label="空间名称"><el-input :model-value="cfg?.spaceName || space?.spaceName || ''" disabled /></el-form-item>
            <el-form-item label="空间标识"><el-input :model-value="cfg?.spaceCode || space?.spaceCode || ''" disabled /></el-form-item>
            <el-form-item label="门户状态">
              <div class="pc-static"><span :class="pillClass(cfg?.spaceStatus)">{{ dictLabel(ts_space_status, cfg?.spaceStatus) }}</span></div>
            </el-form-item>
            <el-form-item label="门户标题" prop="portalTitle"><el-input v-model="form.portalTitle" maxlength="20" show-word-limit placeholder="≤20 字，显示在门户头部" /></el-form-item>
            <el-form-item label="门户域名（示例）"><el-input :model-value="space?.portalUrl ? `${origin}${space.portalUrl}` : ''" disabled /></el-form-item>
            <el-form-item label="门户标语" prop="slogan" class="pc-span-2"><el-input v-model="form.slogan" maxlength="100" show-word-limit placeholder="门户首页横幅标语（≤100 字）" /></el-form-item>
            <el-form-item label="门户 Logo" prop="logoOssId"><image-upload v-model="logoIds" :limit="1" :file-size="2" :file-type="['png', 'jpg', 'jpeg', 'svg']" :is-show-tip="false" /></el-form-item>
          </div>
          <el-form-item label="主题色（门户头部 / 按钮 / 标签）" prop="themeColor">
            <div class="pc-theme">
              <el-color-picker v-model="form.themeColor" :predefine="INDUSTRIES.map((i) => i.color)" color-format="hex" />
              <span class="pc-theme__hex">{{ form.themeColor }}</span>
              <el-divider direction="vertical" />
              <span class="pc-label">主题色方案（点击切换）：</span>
              <span v-for="i in INDUSTRIES" :key="i.code" class="pc-swatch" :class="{ 'is-active': (form.themeColor || '').toLowerCase() === i.color.toLowerCase() }" :style="{ background: i.color }" :title="i.name" @click="editable && (form.themeColor = i.color)" />
            </div>
          </el-form-item>
          <el-form-item label="空间简介" prop="intro">
            <editor v-model="form.intro" :min-height="140" :height="140" :read-only="!editable" />
            <div class="text-xs text-gray-400 mt-1">纯文本长度 ≤200 字（当前 {{ introLen }} 字）</div>
          </el-form-item>
        </div>

        <!-- 轮播 / 栏目 / 推荐：页签（墨刀 007 下半区） -->
        <div class="pc-section pc-section--tabs">
          <el-tabs v-model="tab">
            <el-tab-pane name="banner">
              <template #label>轮播图管理<span class="pc-tab-count">{{ banners.length }}/5</span></template>
              <div class="pc-tab-head">
                <span class="pc-tab-desc">维护门户首页 Banner：图片、标题、跳转链接，支持拖动左侧手柄排序。启用的轮播图按顺序在门户首页轮播展示。</span>
                <el-button type="primary" :disabled="!editable || banners.length >= 5" @click="addBanner">+ 添加 Banner</el-button>
              </div>
              <div v-if="!banners.length" class="ts-empty empty-tip">暂无 Banner，门户首页将使用主题色默认横幅</div>
              <div v-for="(b, i) in banners" :key="b.key" class="banner-row" :class="{ 'banner-row--over': dragOver === i }" :draggable="editable" @dragstart="onDragStart(i)" @dragover.prevent="dragOver = i" @dragleave="dragOver = -1" @drop.prevent="onDrop(i)" @dragend="dragOver = -1">
                <span class="banner-row__handle" title="拖动排序"><el-icon><Rank /></el-icon>{{ i + 1 }}</span>
                <div class="banner-row__img"><image-upload v-model="b.ossIds" :limit="1" :file-size="5" :is-show-tip="false" /></div>
                <div class="banner-row__fields">
                  <el-input v-model="b.title" maxlength="60" placeholder="标题（≤60 字）" class="mb-2" />
                  <el-input v-model="b.linkUrl" maxlength="255" placeholder="点击跳转链接，如 /space/fin/trade" />
                </div>
                <div class="banner-row__ops ts-ops">
                  <span class="banner-row__idx">第 {{ i + 1 }} 张 / 共 {{ banners.length }} 张</span>
                  <el-button link type="primary" :disabled="i === 0" @click="moveBanner(i, -1)">上移</el-button>
                  <el-button link type="primary" :disabled="i === banners.length - 1" @click="moveBanner(i, 1)">下移</el-button>
                  <el-button link type="danger" @click="banners.splice(i, 1)">删除</el-button>
                </div>
              </div>
            </el-tab-pane>

            <el-tab-pane name="columns">
              <template #label>门户栏目<span class="pc-tab-count">{{ columns.filter((c) => c.enabled).length }}/{{ columns.length }}</span></template>
              <div class="pc-tab-head"><span class="pc-tab-desc">开关控制栏目是否在门户导航显示（首页恒显示），上下调整顺序；保存后门户头部同步变化。</span></div>
              <div v-for="(c, i) in columns" :key="c.code" class="col-row">
                <el-switch v-model="c.enabled" :disabled="c.code === 'home'" />
                <span class="col-row__name" :class="{ 'text-gray-400': !c.enabled }">{{ c.name }}<span class="ts-cell-sub inline ml-1">/{{ c.code }}</span></span>
                <span class="flex-1" />
                <div class="ts-ops">
                  <el-button link type="primary" :disabled="i === 0" @click="moveColumn(i, -1)">上移</el-button>
                  <el-button link type="primary" :disabled="i === columns.length - 1" @click="moveColumn(i, 1)">下移</el-button>
                </div>
              </div>
            </el-tab-pane>

            <el-tab-pane name="recommend">
              <template #label>推荐数商<span class="pc-tab-count">{{ recommendIds.length }}/6</span></template>
              <div class="pc-tab-head"><span class="pc-tab-desc">推荐数商 ≤6，候选 = 本空间已入驻（合作中）主体；门户首页「数商专区」按此展示。</span></div>
              <el-transfer v-model="recommendIds" :data="partnerOptions" :props="{ key: 'partnerId', label: 'label' }" :titles="['候选数商', '门户推荐']" filterable filter-placeholder="搜索数商" :button-texts="['移除', '推荐']" @change="onRecommendChange">
                <template #default="{ option }">
                  <span class="flex items-center gap-1"><span class="ts-tag" :class="levelClass(option.partnerLevel)">{{ dictLabel(ts_partner_level, option.partnerLevel) }}</span>{{ option.label }}</span>
                </template>
              </el-transfer>
            </el-tab-pane>
          </el-tabs>
        </div>
      </div>
    </el-form>

    <div class="ts-tip-bar">
      <b>设计说明：</b>门户配置存储于 <b>ts_space_portal_config</b>（JSON：栏目 / Banner / 推荐位），C 端门户按空间 slug 动态渲染（URL <b>/space/{slug}</b>）；保存即时生效，「发布」记录发布时间并推进空间建设进度。
    </div>
  </div>
</template>

<script setup lang="ts" name="SpacePortalConfig">
import { listPartner } from '@/api/trustspace/partner';
import { getPortalConfig, publishPortalConfig, savePortalConfig } from '@/api/trustspace/portalConfig';
import type { PortalColumn, TsPortalConfigVo } from '@/api/trustspace/portalConfig/types';
import { INDUSTRIES, SpaceStatus, pillClass } from '@/enums/trustspace';
import { useSpaceStore } from '@/store/modules/space';
import { fmtTime } from '@/utils/trustspace/format';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';

/** ImageUpload v-model：已有图片传 [{ossId,url}]（组件直接回显，不再调 /resource/oss/listByIds，该接口需 system:oss:query）；新上传后组件回写逗号分隔 ossId 字符串 */
type UploadModel = string | { ossId: string; url: string }[];
interface BannerRow { key: number; ossIds: UploadModel; title: string; linkUrl: string }
const toUploadModel = (ossId?: number | string | null, url?: string | null): UploadModel =>
  ossId ? (url ? [{ ossId: String(ossId), url }] : String(ossId)) : '';
const firstOssId = (v: UploadModel): string => (Array.isArray(v) ? String(v[0]?.ossId || '') : (v || '').split(',')[0]);
interface PartnerOption { partnerId: number | string; label: string; partnerLevel?: string }

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ts_partner_level, ts_space_status } = toRefs<any>(proxy?.useDict('ts_partner_level', 'ts_space_status'));
const dictLabel = (dict: DictDataOption[] | undefined, v?: string | null) => dict?.find((o) => o.value === v)?.label ?? v ?? '—';
const levelClass = (l?: string) => (l === 'STRATEGIC' ? 'ts-tag--danger' : l === 'CORE' ? 'ts-tag--warning' : 'ts-tag--grey');
const tab = ref('banner');
const origin = window.location.origin;

const spaceStore = useSpaceStore();
const space = computed(() => spaceStore.currentSpace);
const loading = ref(false);
const saving = ref(false);
const publishing = ref(false);
const cfg = ref<TsPortalConfigVo | null>(null);
const editable = computed(() => !!cfg.value && cfg.value.spaceStatus === SpaceStatus.EFFECTIVE && cfg.value.editable !== false);

const formRef = ref<FormInstance>();
const form = reactive({ portalTitle: '', themeColor: '#177FFF', slogan: '', intro: '' });
const logoIds = ref<UploadModel>('');
const columns = ref<PortalColumn[]>([]);
const banners = ref<BannerRow[]>([]);
const recommendIds = ref<(number | string)[]>([]);
const partnerOptions = ref<PartnerOption[]>([]);
let bannerKey = 0;

const stripHtml = (s?: string) => (s || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
const introLen = computed(() => stripHtml(form.intro).length);
const rules: FormRules = {
  portalTitle: [{ required: true, message: '门户标题不能为空', trigger: 'blur' }, { max: 20, message: '≤20 字', trigger: 'blur' }],
  themeColor: [{ pattern: /^#[0-9A-Fa-f]{6}$/, message: '主题色须为 #RRGGBB', trigger: 'change' }],
  slogan: [{ max: 100, message: '≤100 字', trigger: 'blur' }],
  intro: [{ validator: (_r: any, _v: any, cb: (e?: Error) => void) => (introLen.value > 200 ? cb(new Error('简介纯文本 ≤200 字')) : cb()), trigger: 'blur' }]
};

const DEFAULT_COLUMNS: PortalColumn[] = [
  { code: 'home', name: '首页', sort: 1 }, { code: 'trade', name: '交易大厅', sort: 2 }, { code: 'demand', name: '需求大厅', sort: 3 },
  { code: 'merchant', name: '数商大厅', sort: 4 }, { code: 'about', name: '空间介绍', sort: 5 }, { code: 'join', name: '入驻申请', sort: 6 }
];
const parseColumns = (json?: string): PortalColumn[] => {
  let arr: PortalColumn[] = [];
  try { arr = JSON.parse(json || '[]'); } catch { arr = []; }
  if (!Array.isArray(arr) || !arr.length) arr = DEFAULT_COLUMNS.map((c) => ({ ...c }));
  return arr.map((c, i) => ({ code: c.code, name: c.name || c.code, sort: c.sort ?? i + 1, enabled: c.enabled !== false })).sort((a, b) => a.sort - b.sort);
};

// ---------------------------------------------------------------- 加载
const load = async () => {
  const sid = spaceStore.currentSpaceId;
  if (!sid) return;
  loading.value = true;
  try {
    const [c, p] = await Promise.all([
      getPortalConfig(sid),
      listPartner({ pageNum: 1, pageSize: 100, spaceId: sid, coopStatusList: ['ACTIVE'] }).catch(() => ({ rows: [] as any[] }))
    ]);
    cfg.value = c.data;
    form.portalTitle = c.data.portalTitle || '';
    form.themeColor = (c.data.themeColor || '#177FFF').toUpperCase();
    form.slogan = c.data.slogan || '';
    form.intro = c.data.intro || '';
    logoIds.value = toUploadModel(c.data.logoOssId, c.data.logoUrl);
    columns.value = parseColumns(c.data.columnsJson);
    banners.value = (c.data.banners || []).map((b) => ({ key: ++bannerKey, ossIds: toUploadModel(b.ossId, b.url), title: b.title || '', linkUrl: b.linkUrl || '' }));
    recommendIds.value = (c.data.recommends || []).map((r) => r.partnerId);
    const rows: any[] = (p as any).rows || [];
    partnerOptions.value = rows.map((r) => ({ partnerId: r.partnerId, label: r.displayName || r.partnerName, partnerLevel: r.partnerLevel }));
    // 已推荐但不在候选（如已暂停）的伙伴补入，避免穿梭框丢项
    (c.data.recommends || []).forEach((r) => {
      if (!partnerOptions.value.some((o) => String(o.partnerId) === String(r.partnerId))) {
        partnerOptions.value.push({ partnerId: r.partnerId, label: r.displayName || r.partnerName || `伙伴 ${r.partnerId}`, partnerLevel: r.partnerLevel });
      }
    });
    formRef.value?.clearValidate();
  } finally {
    loading.value = false;
  }
};

// ---------------------------------------------------------------- 栏目 / Banner / 推荐 编辑
const moveColumn = (i: number, d: number) => { const arr = columns.value; [arr[i], arr[i + d]] = [arr[i + d], arr[i]]; };
const addBanner = () => {
  if (banners.value.length >= 5) { ElMessage.warning('Banner 最多 5 张'); return; }
  banners.value.push({ key: ++bannerKey, ossIds: '', title: '', linkUrl: '' });
};
const moveBanner = (i: number, d: number) => { const arr = banners.value; [arr[i], arr[i + d]] = [arr[i + d], arr[i]]; };
const dragFrom = ref(-1);
const dragOver = ref(-1);
const onDragStart = (i: number) => (dragFrom.value = i);
const onDrop = (to: number) => {
  const from = dragFrom.value;
  dragFrom.value = -1; dragOver.value = -1;
  if (from < 0 || from === to) return;
  const arr = banners.value; const [m] = arr.splice(from, 1); arr.splice(to, 0, m);
};
const onRecommendChange = (val: (number | string)[]) => {
  if (val.length > 6) { ElMessage.warning('推荐数仓最多 6 个'); recommendIds.value = val.slice(0, 6); }
};

// ---------------------------------------------------------------- 保存 / 发布 / 预览
const buildBo = () => ({
  portalTitle: form.portalTitle.trim(),
  logoOssId: firstOssId(logoIds.value) || undefined,
  themeColor: form.themeColor?.toUpperCase(),
  slogan: form.slogan?.trim() || undefined,
  intro: form.intro || undefined,
  columnsJson: JSON.stringify(columns.value.map((c, i) => ({ code: c.code, name: c.name, sort: i + 1, enabled: c.enabled !== false }))),
  banners: banners.value.map((b) => ({ ossId: firstOssId(b.ossIds), title: b.title?.trim() || undefined, linkUrl: b.linkUrl?.trim() || undefined })),
  recommendPartnerIds: recommendIds.value
});
const save = async () => {
  await formRef.value?.validate();
  if (banners.value.length > 5) { ElMessage.warning('Banner 最多 5 张'); return; }
  if (banners.value.some((b) => !firstOssId(b.ossIds))) { ElMessage.warning('存在未上传图片的 Banner，请补充或删除'); return; }
  if (recommendIds.value.length > 6) { ElMessage.warning('推荐数仓最多 6 个'); return; }
  saving.value = true;
  try {
    await savePortalConfig(spaceStore.currentSpaceId, buildBo());
    ElMessage.success('门户配置已保存并生效');
    await Promise.all([load(), spaceStore.loadMySpaces(true)]);
  } finally {
    saving.value = false;
  }
};
const publish = async () => {
  try { await ElMessageBox.confirm('发布将刷新门户发布时间并标记「门户建设」完成，确定发布？', '发布门户', { type: 'info' }); } catch { return; }
  publishing.value = true;
  try {
    await publishPortalConfig(spaceStore.currentSpaceId);
    ElMessage.success('已发布');
    await load();
  } finally {
    publishing.value = false;
  }
};
const preview = () => {
  const code = (cfg.value?.spaceCode || spaceStore.currentSpace?.spaceCode || '').toLowerCase();
  if (code) window.open(`/space/${code}/home?preview=1`, '_blank');
};
const switchSpace = (id: string) => spaceStore.setCurrentSpace(id);

watch(() => spaceStore.currentSpaceId, load);
onMounted(load);
</script>

<style lang="scss" scoped>
.pc-card { padding: 0; }
.pc-card__head {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding: 16px 20px; border-bottom: 1px solid var(--el-border-color-lighter);
  .ts-card__title { margin: 0; }
}
.pc-card__head-extra { display: flex; align-items: center; gap: 10px; }
.pc-label { font-size: 13px; color: var(--el-text-color-regular); }
/* TODO(UI)：区块标题（左侧 3px 主色竖条 + 15px 标题 + 灰副题）可沉淀为积木 ts-block-title */
.pc-section {
  margin: 16px 20px 0;
  padding: 16px 20px 4px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-radius-md, 4px);
  &__title {
    display: flex; align-items: center; gap: 8px;
    font-size: 15px; font-weight: 600; color: var(--el-text-color-primary); margin-bottom: 14px;
    &::before { content: ''; width: 3px; height: 14px; background: var(--el-color-primary); border-radius: 2px; }
  }
  &__sub { font-size: 12px; font-weight: 400; color: var(--el-text-color-secondary); }
  &--tabs { margin-bottom: 20px; padding-top: 0; }
}
.pc-grid { display: grid; grid-template-columns: repeat(var(--pc-cols, 4), minmax(0, 1fr)); gap: 0 20px; }
.pc-span-2 { grid-column: span 2; }
.pc-static { display: flex; align-items: center; height: 32px; }
.pc-theme { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.pc-theme__hex { font-size: 13px; color: var(--el-text-color-regular); }
.pc-swatch {
  width: 20px; height: 20px; border-radius: var(--app-radius-base, 4px); cursor: pointer;
  box-shadow: 0 0 0 1px var(--el-border-color) inset;
  &.is-active { outline: 2px solid var(--el-color-primary); outline-offset: 2px; }
}
.pc-tab-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 4px 0 12px; }
.pc-tab-desc { font-size: 13px; color: var(--el-text-color-secondary); }
.pc-tab-count { margin-left: 6px; font-size: 12px; color: var(--el-color-primary); }
.col-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px dashed var(--el-border-color-lighter); &:last-child { border-bottom: 0; } &__name { font-size: 14px; } }
.ts-cell-sub.inline { display: inline; }
.banner-row {
  display: flex; align-items: flex-start; gap: 12px; padding: 12px; margin-bottom: 10px;
  border: 1px solid var(--el-border-color-lighter); border-radius: var(--app-radius-md, 4px); background: var(--el-fill-color-light);
  &--over { border-color: var(--el-color-primary); background: var(--el-color-primary-light-9); }
  &__handle { display: flex; align-items: center; gap: 4px; width: 44px; padding-top: 36px; color: var(--el-text-color-secondary); cursor: grab; font-size: 13px; }
  &__img { width: 160px; flex-shrink: 0; }
  &__fields { flex: 1; }
  &__ops { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; }
  &__idx { font-size: 12px; color: var(--el-text-color-secondary); margin-bottom: 4px; }
}
:deep(.el-transfer) { display: flex; align-items: center; justify-content: space-between; }
:deep(.el-transfer-panel) { width: 42%; }
:deep(.el-transfer__buttons) { padding: 0 6px; display: flex; flex-direction: column; gap: 6px; }
:deep(.el-transfer__buttons .el-button + .el-button) { margin-left: 0; }
</style>
