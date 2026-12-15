/**
 * @file ESLint 配置
 * @description 复用 monorepo 共享配置 @trustspace/eslint-config，显式注入本 app 根目录
 * @version 1.0.0
 */
import { createEslintConfig } from '@trustspace/eslint-config';

export default createEslintConfig(import.meta.dirname);
