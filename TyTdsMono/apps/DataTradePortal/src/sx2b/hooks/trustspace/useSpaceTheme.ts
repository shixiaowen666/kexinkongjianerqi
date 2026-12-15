/**
 * 标题：      useSpaceTheme.ts
 * 功能：      按行业主题色派生门户 CSS 变量（主色 / 深色 / 浅底 / 渐变）
 * 说明：      7 套主题不单独写 scss，全部由主色计算：--sp-primary、--sp-primary-dark、--sp-primary-light、--sp-gradient。
 *             SpacePortalLayout 将变量挂在根节点，页面内直接使用 var(--sp-*)。
 *             阶段 2（2026-12-13，《门户UI.zip》）：新增固定「门户品牌」与中性 token（PORTAL_BRAND_VARS）——
 *               --sp-brand 系列（zip 紫 #7225a6）用于外壳：顶栏激活块 / 登录按钮 / 搜索按钮 / 标签 / 页脚电话块；
 *               --sp-primary（行业色）仅用于空间身份点缀（横幅渐变 / 空间色点 / Logo 占位），保证 7 个空间可区分。
 * 当前版本：   3.0
 * 创建信息：   AI研发 2026-12-11
 * 修改记录：
 *   - 2026-12-13：阶段 2 UI 改版，新增 PORTAL_BRAND_VARS（架构师）
 */
import { useSx2bSpaceStore as useSpaceStore } from '@sx2b/store/space';

const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
const hexToRgb = (hex: string) => {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
};
const rgbToHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((x) => clamp(x).toString(16).padStart(2, '0')).join('');
export const shade = (hex: string, ratio: number) => {
  const [r, g, b] = hexToRgb(hex);
  return ratio >= 0 ? rgbToHex(r + (255 - r) * ratio, g + (255 - g) * ratio, b + (255 - b) * ratio) : rgbToHex(r * (1 + ratio), g * (1 + ratio), b * (1 + ratio));
};
const alpha = (hex: string, a: number) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

/** 门户品牌紫（量自《门户UI.zip》） */
export const PORTAL_BRAND = '#7225a6';

/** 与空间无关的门户固定 token（zip 视觉语言） */
export const PORTAL_BRAND_VARS: Record<string, string> = {
  '--sp-brand': PORTAL_BRAND,
  '--sp-brand-dark': '#5b1d86',
  '--sp-brand-light': '#f1ebff',
  '--sp-brand-lighter': '#f0e9fb',
  '--sp-brand-alpha': 'rgba(114, 37, 166, 0.12)',
  '--sp-brand-gradient': 'linear-gradient(135deg, #7225a6 0%, #9b4dd6 100%)',
  '--sp-page-bg': '#f7f9fd',
  '--sp-card-bg': '#ffffff',
  '--sp-border': '#e0e0e0',
  '--sp-border-light': '#f0f0f0',
  '--sp-text': '#262626',
  '--sp-text-regular': '#666666',
  '--sp-text-secondary': '#999999',
  '--sp-tag-grey-bg': '#f3f3f3',
  '--sp-recommend-border': '#ffe8bb',
  '--sp-recommend-badge': '#ef6913',
  '--sp-footer-bg': '#2a2151',
  '--sp-footer-bg-dark': '#211a3f',
  '--sp-header-height': '70px',
  '--sp-container': '1500px'
};

export const themeVars = (primary: string): Record<string, string> => ({
  ...PORTAL_BRAND_VARS,
  '--sp-primary': primary,
  '--sp-primary-dark': shade(primary, -0.25),
  '--sp-primary-darker': shade(primary, -0.45),
  '--sp-primary-light': shade(primary, 0.85),
  '--sp-primary-lighter': shade(primary, 0.93),
  '--sp-primary-alpha': alpha(primary, 0.12),
  '--sp-gradient': `linear-gradient(90deg, ${primary} 0%, ${shade(primary, -0.35)} 100%)`,
  '--sp-hero-gradient': `linear-gradient(135deg, ${shade(primary, -0.55)} 0%, ${primary} 60%, ${shade(primary, 0.2)} 100%)`,
  '--el-color-primary': primary,
  '--el-color-primary-light-3': shade(primary, 0.3),
  '--el-color-primary-light-5': shade(primary, 0.5),
  '--el-color-primary-light-7': shade(primary, 0.7),
  '--el-color-primary-light-8': shade(primary, 0.8),
  '--el-color-primary-light-9': shade(primary, 0.9),
  '--el-color-primary-dark-2': shade(primary, -0.2)
});

export const useSpaceTheme = () => {
  const store = useSpaceStore();
  const primary = computed(() => store.portalThemeColor);
  const vars = computed(() => themeVars(primary.value));
  return { primary, vars, industry: computed(() => store.portalIndustry), space: computed(() => store.portalSpace) };
};
