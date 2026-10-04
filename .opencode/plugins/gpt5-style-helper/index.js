/**
 * GPT-5 style helper implementation.
 *
 * This module is not a plugin entrypoint on its own. The root plugin
 * (`.opencode/plugins/index.js`) chooses the V1 factory or the V2 setup based on
 * the host runtime, so the same feature works on OpenCode V1, OpenCode V2, and
 * KiloCode. Testable logic lives in `core.js`.
 */

import { createGpt5StyleHelperPlugin, createGpt5StyleContextHook } from './core.js';

export const createGpt5StyleHelperV1 = (_input, options = {}) =>
  createGpt5StyleHelperPlugin(options);

export const setupGpt5StyleHelperV2 = async (ctx, options = {}) => {
  await ctx.session.hook('context', createGpt5StyleContextHook(options));
};
