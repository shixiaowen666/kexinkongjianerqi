/**
 * 标题：         env.d.ts
 * 功能：         全局类型声明：vue 模块与环境变量的 TypeScript 类型定义
 * 说明：         接口加密功能已关闭（用户体系对接第三方 4A），不再声明加密相关环境变量
 * 当前版本：     1.1
 * 创建信息：     Created on 2026-12-16（补齐文件信息块，原文件创建时间未记录）
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-16：移除接口加密功能相关的环境变量声明
 */
declare module '*.vue' {
  import { DefineComponent } from 'vue';
  const Component: DefineComponent<{}, {}, any>;
  export default Component;
}

// 环境变量
interface ImportMetaEnv {
  VITE_APP_TITLE: string;
  VITE_APP_PORT: number;
  VITE_APP_BASE_API: string;
  VITE_APP_BASE_URL: string;
  VITE_APP_CONTEXT_PATH: string;
  VITE_APP_MONITOR_ADMIN: string;
  VITE_APP_SNAILJOB_ADMIN: string;
  VITE_APP_ENV: string;
  VITE_APP_CLIENT_ID: string;
  VITE_APP_WEBSOCKET: string;
  VITE_APP_SSE: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
  // readonly glob: any;
}
