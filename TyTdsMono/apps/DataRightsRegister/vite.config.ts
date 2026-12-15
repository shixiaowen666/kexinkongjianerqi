import { defineConfig, loadEnv } from 'vite';
import createPlugins from './vite/plugins';
import autoprefixer from 'autoprefixer'; // css自动添加兼容性前缀
import postcssPxToViewport from 'postcss-px-to-viewport-8-plugin';
import path from 'path';

/** px → vw，仅作用于门户页与统计分析页，后台其他页面不受影响 */
const PX_TO_VIEWPORT_STYLE_PATHS = [
  /src\/views\/portal/,
  /src\/layout\/PortalLayout\.vue/,
  /src\/layout\/components\/PortalHeader/,
  /src\/layout\/components\/PortalFooter/,
  /src\/views\/dataProperty\/statisticalAnalysis/
];

const isPxToViewportStyleFile = (file: string) => PX_TO_VIEWPORT_STYLE_PATHS.some((pattern) => pattern.test(file));

const responsivePxToViewport = postcssPxToViewport({
  unitToConvert: 'px',
  // 插件未实现 include，用 viewportWidth 函数返回 undefined 跳过未匹配文件
  viewportWidth: (file) => (isPxToViewportStyleFile(file) ? 1920 : undefined),
  unitPrecision: 5,
  propList: ['*'],
  viewportUnit: 'vw',
  fontViewportUnit: 'vw',
  minPixelValue: 1,
  mediaQuery: false,
  replace: true,
  exclude: [/node_modules/]
});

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
        '@trustspace/styles': path.resolve(__dirname, '../../packages/styles'),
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
          // rewrite: (path) => path.replace(new RegExp('^' + env.VITE_APP_BASE_API), '/prod-api')
        }
      }
    },
    css: {
      preprocessorOptions: {
        scss: {}
      },
      postcss: {
        plugins: [
          responsivePxToViewport,
          // 浏览器兼容性
          autoprefixer(),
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
      outDir: 'DataRightsRegister',
      emptyOutDir: true
    }
  };
});
