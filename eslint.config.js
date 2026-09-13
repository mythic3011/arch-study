import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';

const sharedRules = {
  'no-console': 'warn',
  'no-unused-vars': 'off',
  '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
};

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...svelte.configs.recommended,
  {
    ignores: ['dist/**', 'node_modules/**', '*.html'],
  },
  {
    files: ['src/**/*.ts', 'src/**/*.js', '*.js'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: { ...sharedRules },
  },
  {
    files: ['src/**/*.svelte'],
    languageOptions: {
      parser: svelteParser,
      parserOptions: {
        parser: tseslint.parser,
      },
      globals: { ...globals.browser },
    },
    rules: { ...sharedRules },
  },
);
