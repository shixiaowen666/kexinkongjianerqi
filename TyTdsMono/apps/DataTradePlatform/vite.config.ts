import { defineConfig, loadEnv } from 'vite';
import createPlugins from './vite/plugins';
import autoprefixer from 'autoprefixer'; // css自动添加兼容性前缀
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
        '@trustspace/styles': path.resolve(__dirname, '../../packages/styles'),
        // 二期 A 类（行业空间 / 生态管理）独立代码目录
        '@sx2a': path.resolve(__dirname, './src/sx2a'),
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
          // 公司测试环境
          target: 'http://172.16.21.2:13003',
          changeOrigin: true,
          ws: true,
          rewrite: (path) => path.replace(new RegExp('^' + env.VITE_APP_BASE_API), '')
          // rewrite: (path) => path.replace(new RegExp('^' + env.VITE_APP_BASE_API), '/prod-api')
        },
        // 二期 A 类接口：代理到独立后端 backend/kexinshujukongjian，与一期接口互不干扰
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
        scss: {}
      },
      postcss: {
        plugins: [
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
      outDir: 'DataTradePlatform',
      emptyOutDir: true
    }
  };
});
