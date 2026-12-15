import { defineConfig, loadEnv } from 'vite';
import createPlugins from './vite/plugins';
import autoprefixer from 'autoprefixer'; // css自动添加兼容性前缀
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
        '@trustspace/components': path.resolve(__dirname, './packages/components'),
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
      // 允许沙盒 / 内网穿透等任意 Host 访问开发服务器（Vite 6+ 默认仅放行 localhost）
      allowedHosts: true,
      open: false,
      proxy: {
        [env.VITE_APP_BASE_API]: {
          target: 'http://localhost:8080',
          changeOrigin: true,
          ws: true,
          rewrite: (path) => path.replace(new RegExp('^' + env.VITE_APP_BASE_API), '')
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
          // 浏览器兼容性
          autoprefixer(),
          pxToViewport({
            viewportWidth: 1920,
            unitPrecision: 5,
            viewportUnit: 'vw',
            selectorBlackList: [],
            minPixelValue: 1,
            mediaQuery: false,
            // 二期：子空间门户（views/spacePortal、layout/space）自带 ≤768px 响应式样式，
            // 不走 1920 基准 vw 缩放——否则 375 宽下整站缩到 0.195 倍不可读（W2 R3 发现）。总门户 views/portal 不受影响。
            exclude: [/[\\/]views[\\/]spacePortal[\\/]/, /[\\/]layout[\\/]space[\\/]/]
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
      outDir: 'SXDataTradeWebsite',
      emptyOutDir: true
    }
  };
});
