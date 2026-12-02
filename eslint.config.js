import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['dist', 'node_modules'] },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      // JSX identifiers count as usage; plain ESLint cannot see that without the React plugin.
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', args: 'after-used', argsIgnorePattern: '^[A-Z_]' }],
      'no-control-regex': 'off',
    },
  },
  { files: ['api/**', 'tests/**', 'vite.config.js', 'serve.mjs', 'eslint.config.js'], languageOptions: { globals: { ...globals.node } } },
];
