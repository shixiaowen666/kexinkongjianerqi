/**
 * 标题：         settings.ts
 * 功能：         门户默认布局与主题配置（Element Plus 主色等）
 * 说明：         theme 为 Element Plus 主色来源，由 App.vue 经 handleThemeStyle 写成 --el-color-primary 系列内联变量；门户统一使用品牌紫 #7c32ae
 * 当前版本：     1.1
 * 创建人：       原作者未标注
 * 创建信息：     Created on 未知
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-15：Element Plus 默认主色由 #409EFF 蓝改为门户品牌紫 #7c32ae；硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）
 */
import { LanguageEnum } from '@/enums/LanguageEnum';
import { NavTypeEnum } from '@/enums/NavTypeEnum';

const setting: DefaultSettings = {
  /**
   * 网页标题
   */
  title: import.meta.env.VITE_APP_TITLE,

  /** Element Plus 主色：门户品牌紫（handleThemeStyle 会据此派生 light/dark 色阶） */
  theme: '#7c32ae',

  /**
   * 侧边栏主题 深色主题theme-dark，浅色主题theme-light
   */
  sideTheme: 'theme-dark',
  /**
   * 是否系统布局配置
   */
  showSettings: true,

  /**
   * 默认布局
   */
  navType: NavTypeEnum.LEFT,

  /**
   * 是否显示 tagsView
   */
  tagsView: true,

  /**
   * 显示页签图标
   */
  tagsIcon: false,

  /**
   * 是否固定头部
   */
  fixedHeader: true,

  /**
   * 是否显示logo
   */
  sidebarLogo: true,

  /**
   * 是否显示动态标题
   */
  dynamicTitle: false,

  /**
   * 是否开启动画 开启随机 关闭渐进渐出
   */
  animationEnable: false,

  /**
   * 是否暗黑模式
   */
  dark: false,

  /**
   * 默认语言
   */
  language: LanguageEnum.zh_CN,

  /**
   * 默认大小
   */
  size: 'default',

  /**
   * 默认布局
   */
  layout: '',

  /**
   * 页面圆角大小
   */
  radiusBase: 8
};
export default setting;
