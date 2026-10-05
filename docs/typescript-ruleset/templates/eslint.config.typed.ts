import eslintConfigPrettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';

import { sharedConfig } from './eslint.shared.ts';

/**
 * Type-aware ESLint config — full `strictTypeChecked` analysis plus the typed
 * opinionated deltas. Run explicitly:
 *
 *   eslint --config eslint.config.typed.ts .
 *
 * Used by pre-commit (`lint-staged`) and CI (`lint:typed`). Slower because it
 * builds the TS program (~7s/edit on a 40k-LOC repo), so do not run it on every
 * save; that is what the default untyped config is for.
 *
 * The typed deltas are placed BEFORE `...sharedConfig` on purpose: the shared
 * test-zone block must be able to turn `strict-boolean-expressions` off for
 * tests, and later configs win.
 */
export default defineConfig(
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Type-aware deltas omitted from the untyped config.
      '@typescript-eslint/strict-boolean-expressions': [
        'error',
        {
          allowString: false,
          allowNumber: false,
          allowNullableObject: true,
          allowNullableBoolean: true,
          allowNullableString: false,
          allowNullableNumber: false,
          allowAny: false,
        },
      ],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },
  ...sharedConfig,
  eslintConfigPrettier,
);
