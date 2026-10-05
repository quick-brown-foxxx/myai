import eslintConfigPrettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

import { sharedConfig } from './eslint.shared.ts';

/**
 * Default ESLint config — UNTYPED (no type-aware rules, no TS program).
 *
 * Use for the editor and fast local runs (`eslint .`). For type-aware linting
 * (pre-commit, CI, `lint:typed`) use `eslint.config.typed.ts` via `--config`.
 *
 * `disableTypeChecked` turns off every rule that `strictTypeChecked` enables and
 * that requires type information, so no tsconfig program is built.
 */
export default defineConfig(
  ...sharedConfig,
  tseslint.configs.disableTypeChecked,
  eslintConfigPrettier,
);
