/**
 * 文件名：     env.ts
 * 功能：       环境变量工具函数
 * 说明：       统一管理环境变量的读取
 * 当前版本：   1.0
 * 创建信息：   Created by 李杰 on 2026-07-03
 * 修改记录：
 * 修改人：      李杰
 *   - 2026-07-03：创建环境变量工具函数
 */

/**
 * 获取后端服务器地址
 * @returns 后端服务器完整地址
 */
export const getBackendHost = (): string => {
  return import.meta.env.VITE_APP_BACKEND_HOST || '';
};

/**
 * 获取API基础路径
 * @returns API基础路径
 */
export const getBaseAPI = (): string => {
  return import.meta.env.VITE_APP_BASE_API || '';
};

/**
 * 构建完整的资源URL
 * @param relativePath 相对路径，支持格式:
 *   - /resource/oss/preview/local/2026/07/03/xxx.png (标准格式)
 *   - /oss/preview/local/2026/07/03/xxx.png
 * @returns 完整的资源URL
 */
export const buildResourceUrl = (relativePath: string): string => {
  if (!relativePath) return '';

  // 如果已经是完整URL，直接返回
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    return relativePath;
  }

  // 处理路径前缀
  let normalizedPath = relativePath;
  
  // 确保路径以 / 开头
  if (!normalizedPath.startsWith('/')) {
    normalizedPath = '/' + normalizedPath;
  }

  const baseAPI = getBaseAPI();
  const backendHost = getBackendHost();

  // 开发环境：使用Vite代理，需要添加 /dev-api 前缀
  if (import.meta.env.DEV && baseAPI) {
    normalizedPath = baseAPI + normalizedPath;
  }
  // 生产环境：如果配置了 /prod-api 等API前缀，也需要添加
  else if (import.meta.env.PROD && baseAPI && baseAPI !== '/') {
    normalizedPath = baseAPI + normalizedPath;
  }

  // 如果没有配置后端地址（生产环境前后端同域名），返回相对路径
  if (!backendHost) {
    return normalizedPath;
  }

  // 拼接后端地址
  return backendHost + normalizedPath;
};
