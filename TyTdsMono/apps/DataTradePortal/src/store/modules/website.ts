/**
 * 标题：    website.ts
 * 功能：    门户站点状态管理：缓存 4 类场景（首页 / 特色专区 / 新闻中心 / 公示大厅）的 Banner 图，以及门户底部信息、协议文件
 * 说明：    通过 listWebsiteBanners(/data-trade/dataTradeWebsite/banners) 按 bannerType 拉取并按场景缓存，
 *          避免重复请求；切场景时直接读 store，组件层无需关心拉取时机。
 *          门户底部信息通过 /data-trade/dataTradeWebsite/portal-info 拉取（全站共用，一次缓存）。
 *          协议文件通过 /data-trade/dataTradeWebsite/agreements 拉取（全站共用，一次缓存）。
 * 当前版本：1.4
 * 创建信息：Created by CodeBuddy on 2026-09-21
 * 修改记录：
 *   - 2026-09-21：首版，封装 4 类场景 Banner 的加载与切换
 *   - 2026-09-21：新增门户底部信息（联系电话 / 工作时间 / 邮箱 / 地址 / 二维码）加载与缓存
 *   - 2026-09-22：新增协议文件（用户服务协议 / 数据产品交易协议）加载与按类型取值
 *   - 2026-09-22：新增 queryAgreementFile，支持按 status / configFileType 查询单个协议文件（下单页交易协议）
 *   - 2026-09-23：协议文件地址统一改写为同源地址（ossIdFileUrl 为绝对地址，直连会被跨域拦截导致预览失败）
 */

import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import request from '@/utils/request';

/** Banner 场景枚举：1-首页 2-特色专区 3-新闻中心 4-公示大厅 */
export type BannerScene = 1 | 2 | 3 | 4;

/** 场景可选项（供菜单/导航/页签使用） */
export const BANNER_SCENES: Array<{ value: BannerScene; label: string }> = [
  { value: 1, label: '首页' },
  { value: 2, label: '特色专区' },
  { value: 3, label: '新闻中心' },
  { value: 4, label: '公示大厅' }
];

/** Banner 图信息（与后端 /data-trade/dataTradeWebsite/banners 返回结构对齐） */
export interface BannerVO {
  bannerId: string;
  /** 场景：1-首页 2-特色专区 3-新闻中心 4-公示大厅 */
  bannerType: BannerScene;
  /** OSS 文件 ID */
  ossId?: string;
  /** 文件名 */
  ossIdFileName?: string;
  /** 图片访问地址 */
  ossIdFileUrl?: string;
  /** Banner 名称 */
  bannerName: string;
  /** 展示排序，数字越小越靠前 */
  sortNum: number;
  /** 启用状态：1-启用 0-停用 */
  status: 0 | 1;
  /** 更新时间 */
  updateTime?: string;
}

/** 门户底部信息（与后端 GET /dataTradeWebsite/portal-info 返回结构对齐） */
export interface WebsiteContactInfoVO {
  /** 联系邮箱 */
  contactEmail?: string;
  /** 联系电话 */
  contactPhone?: string;
  /** 工作时间 */
  workTime?: string;
  /** 联系地址 */
  contactAddress?: string;
  /** 微信公众号二维码 OSS 文件 ID */
  officialAccountOssId?: string | number;
  /** 小程序码 OSS 文件 ID */
  miniProgramOssId?: string | number;
  /** 微信公众号二维码访问地址（回显用） */
  officialAccountOssIdFileUrl?: string;
  /** 小程序码访问地址（回显用） */
  miniProgramOssIdFileUrl?: string;
}

/** 协议类型：1-用户服务协议 2-数据产品交易协议 */
export type AgreementConfigType = 1 | 2;

/** 协议文件配置（与后端 GET /data-trade/dataTradeWebsite/agreements 返回结构对齐） */
export interface WebsiteAgreementVO {
  /** 配置主键 */
  fileConfigId?: string | number;
  /** 配置大类：1-协议 */
  configType?: number;
  /** 协议类型：1-用户服务协议 2-数据产品交易协议 */
  configFileType?: number;
  /** OSS 文件 ID */
  ossId?: string | number;
  /** 上传后的文件名 */
  ossIdFileName?: string;
  /** 文件访问地址（预览地址） */
  ossIdFileUrl?: string;
  /** 文件名（兼容字段） */
  fileName?: string;
  /** 协议名称 */
  fileConfigName?: string;
  /** 协议名称（兼容字段） */
  agreementName?: string;
  /** 启用状态：1-启用 0-停用 */
  status: 0 | 1;
  /** 更新人 */
  updateName?: string;
  /** OSS 文件详情 */
  file?: {
    ossId?: string | number;
    url?: string;
    originalName?: string;
    fileSuffix?: string;
  };
}

/** 协议文件预览信息（登录 / 注册页预览用） */
export interface AgreementFileInfo {
  /** OSS 文件 ID（优先同源鉴权下载，避免跨域） */
  ossId: string | number;
  /** 文件名（含后缀，用于识别预览方式） */
  fileName: string;
  /** 文件访问地址 */
  fileUrl: string;
}

/** 协议类型兜底名称：接口未返回 configFileType 时按名称匹配 */
const AGREEMENT_NAMES: Record<AgreementConfigType, string> = {
  1: '用户服务协议',
  2: '数据产品交易协议'
};

/** 当前应用的接口前缀（开发为 vite 代理前缀，生产为同源前缀） */
const BASE_API = (import.meta.env.VITE_APP_BASE_API as string) || '';

/**
 * 把接口返回的文件地址改写为同源地址
 * 接口返回的 ossIdFileUrl 常为绝对地址（如 http://ip:port/prod-api/resource/oss/preview/{ossId}），
 * 与当前站点不同源时直连会被浏览器按跨域拦截（预览空白 / 加载失败），
 * 这里统一替换为当前应用的接口前缀：开发走 vite 代理，生产与前端同源
 */
const toSameOriginFileUrl = (url?: string): string => {
  if (!url) return '';
  const path = url.replace(/^https?:\/\/[^/]+/i, '');
  const resourceIndex = path.indexOf('/resource/');
  // 非 OSS 资源地址（public 静态资源 / 第三方存储）保持原样
  if (resourceIndex === -1) return url;
  return `${BASE_API}${path.slice(resourceIndex)}`;
};

/** 接口协议行 → 可预览文件信息（兼容 fileName / ossIdFileName / file.originalName 三种文件名来源） */
const toAgreementFileInfo = (row: WebsiteAgreementVO, fallbackName = ''): AgreementFileInfo => ({
  ossId: row.ossId as string | number,
  fileName: row.fileName || row.ossIdFileName || row.file?.originalName || fallbackName,
  fileUrl: toSameOriginFileUrl(row.ossIdFileUrl || row.file?.url)
});

/** 后端 listWebsiteBanners 的原始返回（兼容数组与 { data } 两种形式） */
type BannerListResponse = BannerVO[] | { data?: BannerVO[]; rows?: BannerVO[] };

/**
 * 从 listWebsiteBanners 结果中安全提取 BannerVO[]
 * 兼容：直接数组 / { data: [...] } / { rows: [...] } 三种返回形式
 */
const extractBannerList = (res: unknown): BannerVO[] => {
  if (Array.isArray(res)) return res as BannerVO[];
  if (res && typeof res === 'object') {
    const obj = res as { data?: unknown; rows?: unknown };
    if (Array.isArray(obj.data)) return obj.data as BannerVO[];
    if (Array.isArray(obj.rows)) return obj.rows as BannerVO[];
  }
  return [];
};

/** 从 getWebsiteAgreement 结果中安全提取协议列表（兼容 数组 / { data } / { rows } 三种返回形式） */
const extractAgreementList = (res: unknown): WebsiteAgreementVO[] => {
  if (Array.isArray(res)) return res as WebsiteAgreementVO[];
  if (res && typeof res === 'object') {
    const obj = res as { data?: unknown; rows?: unknown };
    if (Array.isArray(obj.data)) return obj.data as WebsiteAgreementVO[];
    if (Array.isArray(obj.rows)) return obj.rows as WebsiteAgreementVO[];
  }
  return [];
};

/** 过滤停用 + 按 sortNum 升序，返回最终可展示的 Banner 列表 */
const sortAndFilter = (list: BannerVO[]): BannerVO[] =>
  list
    .filter((item) => item.status === 1)
    .slice()
    .sort((a, b) => a.sortNum - b.sortNum);

/** 全部 4 类 Banner 类型键（用于初始化 map） */
const SCENE_KEYS: BannerScene[] = [1, 2, 3, 4];

/** 空 map 工厂：避免共享引用 */
const buildEmptyBannerMap = (): Record<BannerScene, BannerVO[]> => ({
  1: [],
  2: [],
  3: [],
  4: []
});
const buildEmptyLoadingMap = (): Record<BannerScene, boolean> => ({
  1: false,
  2: false,
  3: false,
  4: false
});

export const useWebsiteStore = defineStore('website', () => {
  /** 当前激活的场景（默认首页） */
  const activeScene = ref<BannerScene>(1);

  /** 每个场景的 Banner 缓存（按 bannerType 分桶） */
  const bannerMap = ref<Record<BannerScene, BannerVO[]>>(buildEmptyBannerMap());

  /** 每个场景的加载状态（防止并发重复请求） */
  const loadingMap = ref<Record<BannerScene, boolean>>(buildEmptyLoadingMap());

  /** 门户底部信息（全站共用，一次缓存） */
  const contactInfo = ref<WebsiteContactInfoVO | null>(null);

  /** 门户底部信息加载状态 */
  const contactLoading = ref(false);

  /** 协议文件列表（全站共用，一次缓存） */
  const agreements = ref<WebsiteAgreementVO[]>([]);

  /** 协议文件加载状态 */
  const agreementLoading = ref(false);

  /** 当前激活场景下的可展示 Banner（已过滤停用 + 按 sortNum 升序） */
  const activeBanners = computed<BannerVO[]>(() => sortAndFilter(bannerMap.value[activeScene.value]));

  /** 当前激活场景的加载状态 */
  const activeLoading = computed<boolean>(() => loadingMap.value[activeScene.value]);

  /** 获取指定场景的 Banner 列表（只读，未加载则为 []） */
  const getSceneBanners = (scene: BannerScene): BannerVO[] => sortAndFilter(bannerMap.value[scene] ?? []);

  /** 切换激活场景（仅修改激活态，不主动拉数据；由调用方决定何时 loadBanners） */
  const setActiveScene = (scene: BannerScene) => {
    activeScene.value = scene;
  };

  /**
   * 加载指定场景的 Banner 列表
   * - 已在加载中：直接返回当前值（不做并发）
   * - 已缓存且未传 force：直接返回缓存
   * - 拉取成功后按 bannerType 写入 bannerMap，并自动过滤停用
   */
  const loadBanners = async (scene: BannerScene, force = false): Promise<BannerVO[]> => {
    if (loadingMap.value[scene]) return sortAndFilter(bannerMap.value[scene] ?? []);
    if (!force && bannerMap.value[scene].length > 0) return sortAndFilter(bannerMap.value[scene]);

    loadingMap.value[scene] = true;
    try {
      const res = await request<BannerListResponse>({
        url: 'data-trade/dataTradeWebsite/banners',
        method: 'get',
        params: { bannerType: scene }
      });
      bannerMap.value[scene] = extractBannerList(res);
      return sortAndFilter(bannerMap.value[scene]);
    } catch (error) {
      console.error(`[websiteStore] 加载 ${BANNER_SCENES.find((s) => s.value === scene)?.label ?? scene} Banner 失败:`, error);
      bannerMap.value[scene] = [];
      return [];
    } finally {
      loadingMap.value[scene] = false;
    }
  };

  /** 一次性加载全部 4 类场景的 Banner（用于门户初始化） */
  const loadAllBanners = async (): Promise<void> => {
    await Promise.all(SCENE_KEYS.map((scene) => loadBanners(scene)));
  };

  /**
   * 加载门户底部信息（联系电话 / 工作时间 / 邮箱 / 地址 / 二维码）
   * - 已在加载中：直接返回缓存
   * - 已缓存且未传 force：直接返回缓存
   * - 兼容后端返回 { code, data } 与直接返回 VO 两种形式
   */
  const loadContactInfo = async (force = false): Promise<WebsiteContactInfoVO | null> => {
    if (contactLoading.value) return contactInfo.value;
    if (!force && contactInfo.value) return contactInfo.value;

    contactLoading.value = true;
    try {
      const res = await request<{ data?: WebsiteContactInfoVO } | WebsiteContactInfoVO>({
        url: 'data-trade/dataTradeWebsite/portal-info',
        method: 'get'
      });
      const body = res as { data?: WebsiteContactInfoVO };
      contactInfo.value = body && body.data ? body.data : (res as WebsiteContactInfoVO);
      return contactInfo.value;
    } catch (error) {
      console.error('[websiteStore] 加载门户底部信息失败:', error);
      return contactInfo.value;
    } finally {
      contactLoading.value = false;
    }
  };

  /**
   * 加载协议文件列表（用户服务协议 / 数据产品交易协议）
   * - 已在加载中：直接返回缓存
   * - 已缓存且未传 force：直接返回缓存
   * - 兼容后端返回数组 / { data } / { rows } 三种形式
   */
  const loadAgreements = async (force = false): Promise<WebsiteAgreementVO[]> => {
    if (agreementLoading.value) return agreements.value;
    if (!force && agreements.value.length > 0) return agreements.value;

    agreementLoading.value = true;
    try {
      const res = await request<{ data?: WebsiteAgreementVO[]; rows?: WebsiteAgreementVO[] } | WebsiteAgreementVO[]>({
        url: 'data-trade/dataTradeWebsite/agreements',
        method: 'get'
      });
      agreements.value = extractAgreementList(res);
      return agreements.value;
    } catch (error) {
      console.error('[websiteStore] 加载协议文件失败:', error);
      return agreements.value;
    } finally {
      agreementLoading.value = false;
    }
  };

  /**
   * 取指定协议类型的可预览文件（默认 1-用户服务协议）
   * 仅返回「已启用 + 已上传」的记录，未上传 / 未启用返回 null
   */
  const getAgreementFile = (configFileType: AgreementConfigType = 1): AgreementFileInfo | null => {
    const expectName = AGREEMENT_NAMES[configFileType];
    const matched = agreements.value.find((item) => {
      // 接口返回 configFileType 时按其精确匹配，否则退化为按协议名称匹配
      const typeMatched =
        item.configFileType != null
          ? Number(item.configFileType) === configFileType
          : `${item.fileConfigName || item.agreementName || ''}`.includes(expectName);
      const uploaded = item.ossId != null && item.ossId !== '';
      return typeMatched && uploaded && Number(item.status) === 1;
    });
    if (!matched) return null;

    return toAgreementFileInfo(matched, expectName);
  };

  /**
   * 按条件查询单个协议文件（供下单等场景点击时按需查询，不走全量缓存）
   * @param configFileType 协议类型：1-用户服务协议 2-数据产品交易协议
   * @param status 启用状态：默认 1-启用
   */
  const queryAgreementFile = async (configFileType: AgreementConfigType, status: 0 | 1 = 1): Promise<AgreementFileInfo | null> => {
    try {
      const res = await request<{ data?: WebsiteAgreementVO[]; rows?: WebsiteAgreementVO[] } | WebsiteAgreementVO[]>({
        url: 'data-trade/dataTradeWebsite/agreements',
        method: 'get',
        // status=1 只取已启用；configFileType 指定协议类型
        params: { status, configFileType }
      });
      const rows = extractAgreementList(res);
      // 后端若忽略查询条件返回全量数据，此处再兜底过滤一次
      const matched = rows.find(
        (row) =>
          (row.configFileType == null || Number(row.configFileType) === configFileType) &&
          (row.status == null || Number(row.status) === status) &&
          row.ossId != null &&
          row.ossId !== ''
      );
      if (!matched) return null;

      return toAgreementFileInfo(matched, AGREEMENT_NAMES[configFileType]);
    } catch (error) {
      console.error('[websiteStore] 查询协议文件失败:', error);
      return null;
    }
  };

  /** 清除全部缓存（用于切换租户/退出登录） */
  const reset = () => {
    activeScene.value = 1;
    bannerMap.value = buildEmptyBannerMap();
    loadingMap.value = buildEmptyLoadingMap();
    contactInfo.value = null;
    contactLoading.value = false;
    agreements.value = [];
    agreementLoading.value = false;
  };

  return {
    activeScene,
    activeBanners,
    activeLoading,
    bannerMap,
    loadingMap,
    contactInfo,
    contactLoading,
    agreements,
    agreementLoading,
    setActiveScene,
    getSceneBanners,
    loadBanners,
    loadAllBanners,
    loadContactInfo,
    loadAgreements,
    getAgreementFile,
    queryAgreementFile,
    reset
  };
});
