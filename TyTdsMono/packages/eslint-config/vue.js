/**
 * @file 共享 ESLint 扁平配置（Vue3 + TS + Prettier）
 * @description monorepo 下所有 app 的 eslint 基准配置，通过工厂函数注入各 app 根目录
 * @version 1.0.0
 */
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import prettier from 'eslint-plugin-prettier';
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript';
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting';

/**
 * 生成单个 app 的 eslint 配置
 *
 * @param {string} tsconfigRootDir app 根目录（tsconfig.json 所在目录），必传。
 *   @vue/eslint-config-typescript 默认开启 `projectService`，若不显式指定，
 *   typescript-eslint 会从调用栈里的 eslint.config.* 推断根目录；
 *   monorepo 下 IDE 会在同一进程加载多个 app 的配置，推断结果会冲突或串到别的 app。
 * @param {...import('eslint').Linter.Config} extraConfigs app 侧差异化覆盖块，追加在基准配置之后
 * @returns {import('eslint').Linter.Config[]} 扁平配置数组
 */
export function createEslintConfig(tsconfigRootDir, ...extraConfigs) {
  if (!tsconfigRootDir) {
    throw new Error('[@trustspace/eslint-config] 必须传入 tsconfigRootDir，例如 createEslintConfig(import.meta.dirname)');
  }

  return defineConfigWithVueTs(
    {
      name: 'app/files-to-lint',
      files: ['**/*.{js,cjs,ts,mts,tsx,vue}']
    },
    {
      name: 'app/files-to-ignore',
      // public 下多为第三方打包产物（luckysheet / luckyexcel 等），不参与校验
      ignores: ['**/dist/**', '**/dist-ssr/**', '**/coverage/**', '**/node_modules/**', '**/public/**', '**/*.min.js']
    },
    {
      name: 'app/language-options',
      languageOptions: {
        globals: globals.browser
      }
    },
    pluginVue.configs['flat/essential'],
    vueTsConfigs.recommended,
    skipFormatting,
    {
      name: 'app/tsconfig-root-dir',
      files: ['**/*.{js,cjs,ts,mts,tsx,vue}'],
      languageOptions: {
        parserOptions: { tsconfigRootDir }
      }
    },
    {
      name: 'app/rules',
      plugins: { prettier },
      rules: {
        // TypeScript
        '@typescript-eslint/no-empty-function': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/no-unused-vars': 'error',
        '@typescript-eslint/no-this-alias': 'off',
        // 允许使用空 Object 类型 {}
        '@typescript-eslint/no-empty-object-type': 'off',
        '@typescript-eslint/no-unused-expressions': 'off',
        // Vue
        'vue/multi-word-component-names': 'off',
        'vue/valid-define-props': 'off',
        'vue/no-v-model-argument': 'off',
        // JS
        'prefer-rest-params': 'off',
        // Prettier
        'prettier/prettier': 'error'
      }
    },
    ...extraConfigs
  );
}

export default createEslintConfig;
