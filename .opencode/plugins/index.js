/**
 * Root myai plugin entrypoint (hybrid OpenCode V1 + V2).
 *
 * One default export serves both runtimes:
 *   - OpenCode / KiloCode V1 call `server(input, options)` and use the returned
 *     hook bag.
 *   - OpenCode V2 calls `setup(ctx)` and registers hooks on the session domain.
 *
 * The feature implementations live in the subdirectories. Those modules export
 * plain factory functions only (no `default`), so V2's local discovery does not
 * load them as extra plugins.
 */

import { createUsingMySkillsV1, setupUsingMySkillsV2 } from './using-my-skills/index.js';
import { createGpt5StyleHelperV1, setupGpt5StyleHelperV2 } from './gpt5-style-helper/index.js';

const isEnabled = (value, defaultValue) => value?.enabled ?? defaultValue;

const readOptions = (options = {}) => ({
  usingMySkills: options.usingMySkills ?? {},
  gpt5StyleHelper: options.gpt5StyleHelper ?? {},
});

const usingMySkillsEnabled = (options) => isEnabled(options.usingMySkills, true);
const gpt5StyleHelperEnabled = (options) => isEnabled(options.gpt5StyleHelper, false);

const debug = (message) => {
  const flag = String(process.env.MYAI_PLUGIN_DEBUG ?? '').toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(flag)) console.warn(`[myai] ${message}`);
};

const buildV1Hooks = async (input, options = {}) => {
  const resolved = readOptions(options);
  const hooks = {};

  const using = usingMySkillsEnabled(resolved) ? createUsingMySkillsV1(input) : null;
  const gpt = gpt5StyleHelperEnabled(resolved)
    ? await createGpt5StyleHelperV1(input, resolved.gpt5StyleHelper)
    : null;

  if (using?.config) hooks.config = using.config;

  const systemTransforms = [
    using?.['experimental.chat.system.transform'],
    gpt?.['experimental.chat.system.transform'],
  ].filter(Boolean);
  if (systemTransforms.length > 0) {
    hooks['experimental.chat.system.transform'] = async (hookInput, output) => {
      for (const transform of systemTransforms) await transform(hookInput, output);
    };
  }

  if (gpt?.['experimental.chat.messages.transform']) {
    hooks['experimental.chat.messages.transform'] = gpt['experimental.chat.messages.transform'];
  }

  return hooks;
};

export default {
  id: 'myai',

  async setup(ctx) {
    // Some V1 hosts also call `setup`, but with the V1 input object that has no
    // session domain. Only run the V2 path when the V2 context is present.
    if (!ctx || typeof ctx?.session?.hook !== 'function') return;

    debug('setup (v2)');
    const resolved = readOptions(ctx.options ?? {});

    if (usingMySkillsEnabled(resolved)) await setupUsingMySkillsV2(ctx);
    if (gpt5StyleHelperEnabled(resolved)) await setupGpt5StyleHelperV2(ctx, resolved.gpt5StyleHelper);
  },

  async server(input, options = {}) {
    debug('server (v1)');
    return buildV1Hooks(input, options);
  },
};
