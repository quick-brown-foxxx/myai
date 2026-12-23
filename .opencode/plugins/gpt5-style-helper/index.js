/**
 * GPT-5 style helper implementation.
 *
 * This module is not a plugin entrypoint on its own. The root plugin
 * (`.opencode/plugins/index.js`) registers the V2 session hook.
 * Testable logic lives in `core.js`.
 */

import { createGpt5StyleContextHook } from './core.js';

export const setupGpt5StyleHelperV2 = async (ctx, options = {}) => {
  await ctx.session.hook('context', createGpt5StyleContextHook(options));
};
