/**
 * 标题：         postcss.config.cjs
 * 功能：         PostCSS 配置：autoprefixer + px→vw 等比适配（1920 设计稿）
 * 说明：         与 vite.config.ts 的 css.postcss 保持一致；Element Plus 全量样式由 index.scss @use 内联，需参与转换；证书预览组件排除
 * 当前版本：     1.0
 * 创建人：       原作者未标注
 * 创建信息：     Created on 未知
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-17：移除 Element Plus 选择器黑名单 /^\.el-/，使组件随 vw 等比缩放、修复大屏下渲染异常；保留证书预览组件排除
 */
const autoprefixer = require('autoprefixer');
const pxToViewport = require('postcss-px-to-viewport-8-plugin');

/** 设计稿宽度，可通过环境变量 VITE_POSTCSS_VIEWPORT_WIDTH 覆盖 */
const viewportWidth = Number(process.env.VITE_POSTCSS_VIEWPORT_WIDTH || 1920);

module.exports = {
  plugins: [
    autoprefixer(),
    pxToViewport({
      unitToConvert: 'px',
      viewportWidth,
      viewportUnit: 'vw',
      fontViewportUnit: 'vw',
      unitPrecision: 5,
      propList: ['*'],
      /** 小于等于 1px 不转换，保留 1px 边框 */
      minPixelValue: 1,
      mediaQuery: false,
      replace: true,
      // B 类门户沿用二期原始 px/vw 适配规则，不参与一期门户的 px→vw 转换
      exclude: [/node_modules/, /[\\/]src[\\/]sx2b[\\/]/],
      // 仅排除无需适配的证书预览组件；.el- 不再拉黑，Element Plus 组件随 vw 等比缩放
      selectorBlackList: ['ignore', 'no-vw', '.certificate-preview'],
      landscape: false
    }),
    {
      postcssPlugin: 'internal:charset-removal',
      AtRule: {
        charset: (atRule) => {
          atRule.remove();
        }
      }
    }
  ]
};
