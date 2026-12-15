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
      selectorBlackList: ['ignore', 'no-vw', /^\.el-/],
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
