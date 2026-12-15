<!--
  标题：      spaceAdmin/space/portalConfig/index.vue
  功能：      P04 门户配置：顶部空间切换（useSpaceStore.setCurrentSpace）→ 基本信息（标题 / Logo / 主题色（7 行业预设）/ 标语 / 简介 Editor）
              → 栏目开关与排序（columnsJson）→ Banner ≤5（ImageUpload + 标题 + 链接，原生拖拽排序）→ 推荐数仓 ≤6（穿梭框，候选 = 本空间 ACTIVE 伙伴）
              → 保存 PUT（保存即生效）/ 发布 / 预览门户（新窗口 /space/{code}/home?preview=1）。停用空间整表单只读。
  说明：      数据来源 GET/PUT /trustspace/space/portal/{spaceId}、PUT /publish；伙伴候选 GET /trustspace/partner/list（W3，只读）。
  说明（UI）：【阶段 2 UI】按墨刀 _materials/ui/modao/space/007_P04-门户配置.png：ts-page-head「子空间门户配置」+ 右侧「发布 / 保存配置 / 预览门户效果」→
              单张 ts-card「配置信息」（右上 选择子空间 + 生效状态 pill）→ 区块「基础与主题」（label-position=top 4 列：空间名称 / 标识 / 门户状态 / 门户标题 / 域名 / 标语 / Logo；主题色方案色块）
              → 页签「轮播图管理 n/5 ｜ 门户栏目 ｜ 推荐数商 n/6 ｜ 推荐产品 n/6 ｜ 推荐方案 n/6 ｜ 空间资讯」→ ts-tip-bar 设计说明。
              保留 e2e 选择器：.page-head button（保存配置 / 发布）、「门户标题」el-form-item、.banner-row + input[placeholder*=标题|链接] + .el-upload-list__item、「添加 Banner」、.col-row（第 2 个按钮 = 下移、.el-switch）、.el-transfer-panel、.empty-tip。
              R7 F-3：新增「空间资讯」页签（只读本空间最新 5 条 + 置顶标记 + 「管理新闻 →」→ /space-admin/space/space-news）。
              2026-12-14 E-10 / U-06：新增「推荐产品 / 推荐方案」页签（穿梭框 ≤6；后端 ts_space_portal_recommend_obj；门户首页区块按此展示）（架构师）
  当前版本：   3.1
  创建信息：   AI研发（W1） 2026-12-12
  修改记录：
    - 2026-12-14：U-07 / D-5：「门户栏目」每行与「空间资讯」页签增加独立「预览」按钮（previewColumn → /space/{code}/{column}?preview=1），页头「预览门户效果」复用 home
    - 2026-12-14：R9 UA-07：页头补统一空间徽标 SpaceBadge
    - 2026-12-13：阶段 2 UI 改版 R6（仅版式；接口 / 权限 / 校验不变）
    - 2026-12-14：R8-C3 UA-08/09 — Logo 独占行、简介字数提示移至编辑器底部、Banner 操作横排 + 序号并入手柄
-->
<template>
  <div class="ts-page list-page">
    <div class="ts-page-head page-head">
      <div class="ts-page-head__main">
        <div class="ts-page-head__title page-head__title">子空间门户配置</div>
        <div class="ts-page-head__desc page-head__desc">每个子空间独立维护门户主题与展示内容，配置<b>保存即时生效</b>于门户端。门户栏目自由展示内容自动驱动渲染：有轮播图即展示 Banner，有推荐数商即展示数商专区。</div>
      </div>
      <div class="ts-page-head__extra">
        <space-badge />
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
          <div class="ts-block-title pc-section__title">基础与主题<small>修改即时生效于门户端</small></div>
          <div class="pc-grid" style="--pc-cols: 4">
            <el-form-item label="空间名称"><el-input :model-value="cfg?.spaceName || space?.spaceName || ''" disabled /></el-form-item>
            <el-form-item label="空间标识"><el-input :model-value="cfg?.spaceCode || space?.spaceCode || ''" disabled /></el-form-item>
            <el-form-item label="门户状态">
              <div class="pc-static"><span :class="pillClass(cfg?.spaceStatus)">{{ dictLabel(ts_space_status, cfg?.spaceStatus) }}</span></div>
            </el-form-item>
            <el-form-item label="门户标题" prop="portalTitle"><el-input v-model="form.portalTitle" maxlength="20" show-word-limit placeholder="≤20 字，显示在门户头部" /></el-form-item>
            <el-form-item label="门户域名（示例）"><el-input :model-value="space?.portalUrl ? `${origin}${space.portalUrl}` : ''" disabled /></el-form-item>
            <el-form-item label="门户标语" prop="slogan" class="pc-span-2"><el-input v-model="form.slogan" maxlength="100" show-word-limit placeholder="门户首页横幅标语（≤100 字）" /></el-form-item>
          </div>
          <!-- R8-C3 UA-08：Logo 上传块 100×100 独占一行，不再撑开 4 列栅格 -->
          <el-form-item label="门户 Logo" prop="logoOssId" class="pc-logo">
            <image-upload v-model="logoIds" :limit="1" :file-size="2" :file-type="['png', 'jpg', 'jpeg', 'svg']" :is-show-tip="false" />
            <span class="pc-logo__tip">png / jpg / svg，≤2MB，建议 1:1 透明底；显示在门户头部标题左侧</span>
          </el-form-item>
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
            <div class="pc-intro">
              <editor v-model="form.intro" :min-height="140" :height="140" :read-only="!editable" />
              <!-- R8-C3 UA-08：字数提示移到编辑器底部右对齐 -->
              <div class="pc-intro__count" :class="{ 'is-over': introLen > 200 }">{{ introLen }} / 200 字（纯文本）</div>
            </div>
          </el-form-item>
        </div>

        <!-- 轮播 / 栏目 / 推荐：页签（墨刀 007 下半区） -->
        <div class="pc-section pc-section--tabs">
          <el-tabs v-model="tab">
            <el-tab-pane name="banner">
              <template #label>轮播图管理<span class="ts-tabs__count ts-tabs__count--ratio">{{ banners.length }}/5</span></template>
              <div class="pc-tab-head">
                <span class="pc-tab-desc">维护门户首页 Banner：图片、标题、跳转链接，支持拖动左侧手柄排序。启用的轮播图按顺序在门户首页轮播展示。</span>
                <el-button type="primary" :disabled="!editable || banners.length >= 5" @click="addBanner">+ 添加 Banner</el-button>
              </div>
              <div v-if="!banners.length" class="ts-empty empty-tip">暂无 Banner，门户首页将使用主题色默认横幅</div>
              <div v-for="(b, i) in banners" :key="b.key" class="banner-row" :class="{ 'banner-row--over': dragOver === i }" :draggable="editable" @dragstart="onDragStart(i)" @dragover.prevent="dragOver = i" @dragleave="dragOver = -1" @drop.prevent="onDrop(i)" @dragend="dragOver = -1">
                <span class="banner-row__handle" title="拖动排序"><el-icon><Rank /></el-icon><b>{{ i + 1 }}</b><i class="banner-row__idx">/ {{ banners.length }}</i></span>
                <div class="banner-row__img"><image-upload v-model="b.ossIds" :limit="1" :file-size="5" :is-show-tip="false" /></div>
                <div class="banner-row__fields">
                  <el-input v-model="b.title" maxlength="60" placeholder="标题（≤60 字）" class="mb-2" />
                  <el-input v-model="b.linkUrl" maxlength="255" placeholder="点击跳转链接，如 /space/fin/trade" />
                </div>
                <!-- R8-C3 UA-09：操作横排放在行尾，序号信息并入拖动手柄下方 -->
                <div class="banner-row__ops ts-ops">
                  <el-button link type="primary" :disabled="i === 0" @click="moveBanner(i, -1)">上移</el-button>
                  <el-button link type="primary" :disabled="i === banners.length - 1" @click="moveBanner(i, 1)">下移</el-button>
                  <el-button link type="danger" @click="banners.splice(i, 1)">删除</el-button>
                </div>
              </div>
            </el-tab-pane>

            <el-tab-pane name="columns">
              <template #label>门户栏目<span class="ts-tabs__count ts-tabs__count--ratio">{{ columns.filter((c) => c.enabled).length }}/{{ columns.length }}</span></template>
              <div class="pc-tab-head"><span class="pc-tab-desc">开关控制栏目是否在门户导航显示（首页恒显示），上下调整顺序；保存后门户头部同步变化。</span></div>
              <div v-for="(c, i) in columns" :key="c.code" class="col-row">
                <el-switch v-model="c.enabled" :disabled="c.code === 'home'" />
                <span class="col-row__name" :class="{ 'text-gray-400': !c.enabled }">{{ c.name }}<span class="ts-cell-sub inline ml-1">/{{ c.code }}</span></span>
                <span class="flex-1" />
                <div class="ts-ops">
                  <el-button link type="primary" :disabled="i === 0" @click="moveColumn(i, -1)">上移</el-button>
                  <el-button link type="primary" :disabled="i === columns.length - 1" @click="moveColumn(i, 1)">下移</el-button>
                  <el-button v-hasPermi="['ts:portalConfig:preview']" link type="primary" :disabled="!cfg" @click="previewColumn(c.code)">预览</el-button>
                </div>
              </div>
            </el-tab-pane>

            <el-tab-pane name="recommend">
              <template #label>推荐数商<span class="ts-tabs__count ts-tabs__count--ratio">{{ recommendIds.length }}/6</span></template>
              <div class="pc-tab-head"><span class="pc-tab-desc">推荐数商 ≤6，候选 = 本空间已入驻（合作中）主体；门户首页「数商专区」按此展示。</span></div>
              <el-transfer v-model="recommendIds" :data="partnerOptions" :props="{ key: 'partnerId', label: 'label' }" :titles="['候选数商', '门户推荐']" filterable filter-placeholder="搜索数商" :button-texts="['移除', '推荐']" @change="onRecommendChange">
                <template #default="{ option }">
                  <span class="flex items-center gap-1"><span class="ts-tag" :class="levelClass(option.partnerLevel)">{{ dictLabel(ts_partner_level, option.partnerLevel) }}</span>{{ option.label }}</span>
                </template>
              </el-transfer>
            </el-tab-pane>

            <!-- E-10 / U-06（2026-12-14）：推荐产品 / 推荐方案 —— 候选 = 本空间在架产品 / 已发布场景方案，各 ≤6；门户首页区块按此顺序展示 -->
            <el-tab-pane name="recProduct">
              <template #label>推荐产品<span class="ts-tabs__count ts-tabs__count--ratio">{{ recProductIds.length }}/6</span></template>
              <div class="pc-tab-head"><span class="pc-tab-desc">推荐产品 ≤6，候选 = 本空间<b>在架</b>数据产品；门户首页「推荐产品」区块按此顺序展示，未配置时回落为热门产品（按成交量）。</span></div>
              <el-transfer v-model="recProductIds" :data="productOptions" :props="{ key: 'objId', label: 'label' }" :titles="['在架产品', '门户推荐']" filterable filter-placeholder="搜索产品" :button-texts="['移除', '推荐']" @change="(v) => onRecObjChange(v, (x) => (recProductIds = x), '推荐产品')">
                <template #default="{ option }">
                  <span class="flex items-center gap-1">{{ option.label }}<span v-if="option.sub" class="ts-cell-sub ml-1">{{ option.sub }}</span><span v-if="option.invalid" class="ts-tag ts-tag--grey ml-1">已下架</span></span>
                </template>
              </el-transfer>
            </el-tab-pane>
            <el-tab-pane name="recSolution">
              <template #label>推荐方案<span class="ts-tabs__count ts-tabs__count--ratio">{{ recSolutionIds.length }}/6</span></template>
              <div class="pc-tab-head"><span class="pc-tab-desc">推荐方案 ≤6，候选 = 已发布的场景解决方案（全平台）；门户首页「场景解决方案」区块按此顺序展示，未配置时回落为本行业最新发布 4 条。</span></div>
              <el-transfer v-model="recSolutionIds" :data="solutionOptions" :props="{ key: 'objId', label: 'label' }" :titles="['已发布方案', '门户推荐']" filterable filter-placeholder="搜索方案" :button-texts="['移除', '推荐']" @change="(v) => onRecObjChange(v, (x) => (recSolutionIds = x), '推荐方案')">
                <template #default="{ option }">
                  <span class="flex items-center gap-1">{{ option.label }}<span v-if="option.sub" class="ts-cell-sub ml-1">{{ option.sub }}</span><span v-if="option.invalid" class="ts-tag ts-tag--grey ml-1">已下架</span></span>
                </template>
              </el-transfer>
            </el-tab-pane>

            <!-- R7 W1 F-3：空间资讯（只读：本空间最新 5 条 + 置顶标记；管理在「子空间新闻」页） -->
            <el-tab-pane name="news">
              <template #label>空间资讯<span class="ts-tabs__count ts-tabs__count--ratio">{{ newsTotal }}</span></template>
              <div class="pc-tab-head">
                <span class="pc-tab-desc">门户「新闻中心」展示已发布新闻；此处只读预览本空间最新 5 条。</span>
                <el-button v-hasPermi="['ts:portalConfig:preview']" link type="primary" :disabled="!cfg" class="pc-news-preview" @click="previewColumn('news')">预览新闻中心</el-button>
                <el-link type="primary" :underline="false" class="pc-news-manage" @click="goNews">管理新闻 →</el-link>
              </div>
              <div v-if="newsRows.length" class="news-list">
                <div v-for="n in newsRows" :key="n.newsId" class="news-row">
                 <span v-if="n.topFlag === '1'" class="ts-tag ts-tag--warning">置顶</span>
                  <span :class="pillClass(n.publishStatus)">{{ newsStatusLabel(n.publishStatus) }}</span>
                  <span class="news-row__title ts-cell-title">{{ n.title }}</span>
                  <span class="news-row__meta">{{ n.source || '—' }} · {{ fmtTime(n.publishTime || n.updateTime) }} · 阅读 {{ n.readCount ?? 0 }}</span>
                </div>
              </div>
              <div v-else class="ts-empty empty-tip">暂无新闻，点击「管理新闻 →」发布第一条</div>
            </el-tab-pane>
          </el-tabs>
        </div>
      </div>
    </el-form>

    <div class="ts-tip-bar ts-tip-bar--dev">
      <b>设计说明：</b>门户配置存储于 <b>ts_space_portal_config</b>（JSON：栏目 / Banner / 推荐位），C 端门户按空间 slug 动态渲染（URL <b>/space/{slug}</b>）；保存即时生效，「发布」记录发布时间并推进空间建设进度。
    </div>
  </div>
</template>

<script setup lang="ts" name="SpacePortalConfig">
import { listPartner } from '@/api/trustspace/partner';
import { getPortalConfig, publishPortalConfig, savePortalConfig } from '@/api/trustspace/portalConfig';
import { listShelfItem } from '@/api/trustspace/shelf';
import type { TsShelfItemVo } from '@/api/trustspace/shelf/types';
import { listPublishedSolutions } from '@/api/trustspace/reslib';
import type { TsSolutionVo } from '@/api/trustspace/reslib/types';
import { listSpaceNews } from '@/api/trustspace/space/news';
import type { TsSpaceNewsVo } from '@/api/trustspace/space/news';
import type { PortalColumn, TsPortalConfigVo } from '@/api/trustspace/portalConfig/types';
import { INDUSTRIES, SpaceStatus, pillClass } from '@/enums/trustspace';
import { useSpaceStore } from '@/store/modules/space';
import { fmtTime } from '@/utils/trustspace/format';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import SpaceBadge from '@/components/trustspace/SpaceBadge.vue';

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
// ---------------------------------------------------------------- F-3：空间资讯页签（只读）
const router = useRouter();
const newsRows = ref<TsSpaceNewsVo[]>([]);
const newsTotal = ref(0);
const newsStatusLabel = (s?: string) => (({ DRAFT: '草稿', PUBLISHED: '已发布', OFFLINE: '已下线' }) as Record<string, string>)[s || ''] ?? s ?? '—';
const loadNews = async () => {
  try {
    const r = await listSpaceNews({ pageNum: 1, pageSize: 5, orderByColumn: 'publishTime', isAsc: 'desc' } as any);
    newsRows.value = r.rows || [];
    newsTotal.value = r.total || 0;
  } catch {
    newsRows.value = [];
    newsTotal.value = 0;
  }
};
const goNews = () => router.push('/space-admin/space/space-news');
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
/** E-10：推荐产品 / 方案（穿梭框候选 + 已选） */
interface RecObjOption { objId: number | string; label: string; sub?: string; invalid?: boolean; disabled?: boolean }
const recProductIds = ref<(number | string)[]>([]);
const recSolutionIds = ref<(number | string)[]>([]);
const productOptions = ref<RecObjOption[]>([]);
const solutionOptions = ref<RecObjOption[]>([]);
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
  { code: 'merchant', name: '数商大厅', sort: 4 }, { code: 'news', name: '新闻中心', sort: 5 }, { code: 'about', name: '空间介绍', sort: 6 }, { code: 'join', name: '入驻申请', sort: 7 }
];
const parseColumns = (json?: string): PortalColumn[] => {
  let arr: PortalColumn[] = [];
  try { arr = JSON.parse(json || '[]'); } catch { arr = []; }
  if (!Array.isArray(arr) || !arr.length) arr = DEFAULT_COLUMNS.map((c) => ({ ...c }));
  // F-3 / Q-F3：历史配置（6 栏）缺 news 时补入「新闻中心」于 merchant 之后（与后端 parseColumns 兜底一致），P04 可见可关
  if (!arr.some((c: any) => c.code === 'news')) {
    const m = arr.find((c: any) => c.code === 'merchant');
    arr = [...arr, { code: 'news', name: '新闻中心', sort: (m?.sort ?? 4) + 0.5 }];
  }
  return arr.map((c, i) => ({ code: c.code, name: c.name || c.code, sort: c.sort ?? i + 1, enabled: c.enabled !== false })).sort((a, b) => a.sort - b.sort);
};

// ---------------------------------------------------------------- 加载
const load = async () => {
  const sid = spaceStore.currentSpaceId;
  if (!sid) return;
  loading.value = true;
  try {
    const [c, p, prod, sol] = await Promise.all([
      getPortalConfig(sid),
      listPartner({ pageNum: 1, pageSize: 100, spaceId: sid, coopStatusList: ['ACTIVE'] }).catch(() => ({ rows: [] as any[] })),
      listShelfItem({ pageNum: 1, pageSize: 200, spaceId: sid, objType: 'PRODUCT', shelfStatusList: ['ON'] }).catch(() => ({ rows: [] as any[] })),
      listPublishedSolutions({ limit: 200 }).catch(() => ({ data: [] as any[] }))
    ]);
    // E-10：候选 + 已推荐（已失效的补入并标记）
    productOptions.value = (((prod as any).rows || []) as TsShelfItemVo[]).map((r) => ({ objId: r.objId, label: r.objName, sub: r.subjectName }));
    recProductIds.value = (c.data.recommendProducts || []).map((r) => r.objId);
    (c.data.recommendProducts || []).forEach((r) => {
      if (!productOptions.value.some((o) => String(o.objId) === String(r.objId))) productOptions.value.push({ objId: r.objId, label: r.objName || `产品 ${r.objId}`, sub: r.subName, invalid: r.valid === false });
    });
    solutionOptions.value = (((sol as any).data || []) as TsSolutionVo[]).map((r) => ({ objId: r.solutionId, label: r.solutionName, sub: r.spaceName || r.industryName }));
    recSolutionIds.value = (c.data.recommendSolutions || []).map((r) => r.objId);
    (c.data.recommendSolutions || []).forEach((r) => {
      if (!solutionOptions.value.some((o) => String(o.objId) === String(r.objId))) solutionOptions.value.push({ objId: r.objId, label: r.objName || `方案 ${r.objId}`, sub: r.subName, invalid: r.valid === false });
    });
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
/** E-10：推荐对象 ≤6 */
const onRecObjChange = (val: (number | string)[], set: (v: (number | string)[]) => void, label: string) => {
  if (val.length > 6) { ElMessage.warning(`${label}最多 6 个`); set(val.slice(0, 6)); }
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
  recommendPartnerIds: recommendIds.value,
  recommendProductIds: recProductIds.value,
  recommendSolutionIds: recSolutionIds.value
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
/** U-07 / D-5：按栏目独立预览（栏目 code 与门户子路由同名：home / trade / demand / merchant / news / about / join） */
const previewColumn = (column: string) => {
  const code = (cfg.value?.spaceCode || spaceStore.currentSpace?.spaceCode || '').toLowerCase();
  if (code) window.open(`/space/${code}/${column || 'home'}?preview=1`, '_blank');
};
const preview = () => previewColumn('home');
const switchSpace = (id: string) => spaceStore.setCurrentSpace(id);

watch(() => spaceStore.currentSpaceId, () => Promise.all([load(), loadNews()]));
onMounted(() => Promise.all([load(), loadNews()]));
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
  // 分组标题改用 ts-block-title 积木（阶段 E 回收 W1 R7 遗留）；仅保留间距覆盖
  &__title { margin: 0 0 14px; }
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
.col-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px dashed var(--el-border-color-lighter); &:last-child { border-bottom: 0; } &__name { font-size: 14px; } }
// F-3 空间资讯只读列表（复用 col-row 节奏）
.news-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px dashed var(--el-border-color-lighter); &:last-child { border-bottom: 0; } &__title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } &__meta { font-size: 12px; color: var(--el-text-color-secondary); white-space: nowrap; } }
.ts-cell-sub.inline { display: inline; }
.banner-row {
  display: flex; align-items: flex-start; gap: 12px; padding: 12px; margin-bottom: 10px;
  border: 1px solid var(--el-border-color-lighter); border-radius: var(--app-radius-md, 4px); background: var(--el-fill-color-light);
  &--over { border-color: var(--el-color-primary); background: var(--el-color-primary-light-9); }
  // R8-C3 UA-09：手柄列承载「序号 / 总数」，操作横排居中对齐输入区，不再竖排挤在窄列
  &__handle { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; width: 44px; align-self: stretch; color: var(--el-text-color-secondary); cursor: grab; font-size: 13px;
    b { font-weight: 600; color: var(--el-text-color-regular); } }
  &__img { width: 160px; flex-shrink: 0; }
  &__fields { flex: 1; min-width: 0; }
  &__ops { display: flex; flex-direction: row; align-items: center; align-self: center; gap: 4px; flex-shrink: 0; white-space: nowrap; }
  &__idx { font-size: 12px; font-style: normal; color: var(--el-text-color-placeholder); }
}
// R8-C3 UA-08：Logo 独占行 + 简介字数提示落在编辑器右下
.pc-logo { :deep(.el-form-item__content) { align-items: flex-end; gap: 12px; } &__tip { font-size: 12px; color: var(--el-text-color-placeholder); line-height: 20px; padding-bottom: 4px; } }
.pc-intro { width: 100%; &__count { text-align: right; font-size: 12px; color: var(--el-text-color-placeholder); line-height: 18px; margin-top: 4px; &.is-over { color: var(--el-color-danger); } } }
:deep(.el-transfer) { display: flex; align-items: center; justify-content: space-between; }
:deep(.el-transfer-panel) { width: 42%; }
:deep(.el-transfer__buttons) { padding: 0 6px; display: flex; flex-direction: column; gap: 6px; }
:deep(.el-transfer__buttons .el-button + .el-button) { margin-left: 0; }
</style>
