/**
 * 标题：         vite.config.ts
 * 功能：         数据交易门户 Vite 构建 / 开发服务器配置，集成 px→vw 等比适配
 * 说明：         px→vw 基于 1920 设计稿；Element Plus 全量样式由 index.scss @use 内联，需参与转换以避免组件尺寸不随视口缩放；证书预览组件保留不转换
 * 当前版本：     1.0
 * 创建人：       原作者未标注
 * 创建信息：     Created on 未知
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-17：移除 Element Plus 选择器黑名单 .el-，使组件随 vw 等比缩放、修复大屏下渲染异常；保留 .certificate-preview 排除
 */
import { defineConfig, loadEnv } from 'vite';
import createPlugins from './vite/plugins';
import autoprefixer from 'autoprefixer';
import pxToViewport from 'postcss-px-to-viewport-8-plugin';
import path from 'path';

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd());
  return {
    // 部署生产环境和开发环境下的URL。
    // 默认情况下，vite 会假设你的应用是被部署在一个域名的根路径上
    // 例如 https://www.ruoyi.vip/。如果应用被部署在一个子路径上，你就需要用这个选项指定这个子路径。例如，如果你的应用被部署在 https://www.ruoyi.vip/admin/，则设置 baseUrl 为 /admin/。
    base: env.VITE_APP_CONTEXT_PATH,
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@trustspace/components': path.resolve(__dirname, '../../packages/components'),
        // 二期 B 类（子空间门户）独立代码目录
        '@sx2b': path.resolve(__dirname, './src/sx2b'),
        // 公共包 peer 依赖解析到本应用 node_modules（CI 干净安装必需）
        'element-plus': path.resolve(__dirname, './node_modules/element-plus'),
        '@element-plus/icons-vue': path.resolve(__dirname, './node_modules/@element-plus/icons-vue'),
        'docx-preview': path.resolve(__dirname, './node_modules/docx-preview')
      },
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue']
    },
    // https://cn.vitejs.dev/config/#resolve-extensions
    plugins: createPlugins(env, command === 'build'),
    server: {
      host: '0.0.0.0',
      port: Number(env.VITE_APP_PORT),
      open: true,
      proxy: {
        [env.VITE_APP_BASE_API]: {
          target: 'http://172.16.21.2:13003',
          changeOrigin: true,
          ws: true,
          rewrite: (path) => path.replace(new RegExp('^' + env.VITE_APP_BASE_API), '')
        },
        // 二期 B 类接口：代理到独立后端 backend/kexinshujukongjian，与一期接口互不干扰
        [env.VITE_APP_SX2_BASE_API]: {
          target: env.VITE_APP_SX2_PROXY_TARGET || 'http://127.0.0.1:8080',
          changeOrigin: true,
          ws: true,
          rewrite: (path) => path.replace(new RegExp('^' + env.VITE_APP_SX2_BASE_API), '')
        }
      }
    },
    css: {
      preprocessorOptions: {
        scss: {
          // additionalData: '@use "@/assets/styles/variables.module.scss as *";'
          // javascriptEnabled: true
        }
      },
      postcss: {
        plugins: [
          autoprefixer(),
          pxToViewport({
            viewportWidth: 1920,
            unitPrecision: 5,
            viewportUnit: 'vw',
            // 仅排除无需适配的证书预览组件；.el- 不再拉黑，Element Plus 组件随 vw 等比缩放
            selectorBlackList: ['.certificate-preview'],
            minPixelValue: 1,
            mediaQuery: false,
            // B 类门户沿用二期原始 px/vw 适配规则，不参与一期门户的 px→vw 转换
            exclude: [/node_modules/, /[\\/]src[\\/]sx2b[\\/]/]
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
      }
    },
    // 预编译
    optimizeDeps: {
      include: [
        'vue',
        'vue-router',
        'pinia',
        'axios',
        '@vueuse/core',
        'echarts',
        'vue-i18n',
        '@vueup/vue-quill',
        'image-conversion',
        'element-plus/es/components/**/css'
      ]
    },
    build: {
      outDir: 'DataTradePortal',
      emptyOutDir: true
    }
  };
});
