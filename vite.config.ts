import { defineConfig } from 'vite-plus';

export default defineConfig({
  staged: {
    // In order: the formatter can break a docs example's tags, the check catches it.
    '*': ['vp check --fix', 'node packages/docs/scripts/check-docs-examples.mjs'],
  },
  test: {
    include: ['**/tests/**/*.test.ts'],
    exclude: ['**/browser/**', '**/node_modules/**', '**/dist/**', '**/cdn/**'],
  },
  lint: {
    options: {
      typeAware: true,
      typeCheck: true,
    },
    categories: {
      correctness: 'warn',
      suspicious: 'warn',
      perf: 'warn',
    },
    rules: {
      'typescript/no-unsafe-type-assertion': 'off',
      'typescript/no-unnecessary-type-parameters': 'off',
      'typescript/consistent-return': 'off',
      'unicorn/consistent-function-scoping': 'off',
      // Private TS fields prefixed with `_` are idiomatic in Lit components
      // (mirrors the @state / @internalProperty convention). Don't flag them.
      'no-underscore-dangle': 'off',
    },
    overrides: [
      {
        files: ['packages/ui/scripts/**/*.mjs'],
        rules: {
          'typescript/no-implied-eval': 'off',
        },
      },
    ],
  },
  fmt: {
    // https://oxc.rs/docs/guide/usage/formatter/config-file-reference.html
    singleQuote: true,
    singleAttributePerLine: true,
    ignorePatterns: ['.agents', '**/dist', '**/cdn', '**/CHANGELOG.md', '**/*.d.ts'],
  },
});
