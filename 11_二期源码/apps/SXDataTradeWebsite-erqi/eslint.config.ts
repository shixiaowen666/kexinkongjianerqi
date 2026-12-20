/**
 * @file ESLint 配置
 * @description 复用 monorepo 共享配置 @trustspace/eslint-config，并保留本项目原有差异化规则
 * @version 1.0.0
 */
import { createEslintConfig } from '@trustspace/eslint-config';

export default createEslintConfig(import.meta.dirname, {
  name: 'website/rules-override',
  rules: {
    // 存量代码未清理的未使用变量较多，暂不阻断
    '@typescript-eslint/no-unused-vars': 'off'
  }
});
