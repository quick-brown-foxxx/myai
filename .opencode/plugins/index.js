/**
 * Shared OpenCode and Kilo V2 plugin. Feature modules have no default export
 * so local discovery loads only this entrypoint.
 */

import { setupUsingMySkillsV2 } from '../myai-plugin/using-my-skills/index.js';
import { setupGpt5StyleHelperV2 } from '../myai-plugin/gpt5-style-helper/index.js';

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

export default {
  id: 'myai',

  async setup(ctx) {
    debug('setup (v2)');
    const resolved = readOptions(ctx.options ?? {});

    if (usingMySkillsEnabled(resolved)) await setupUsingMySkillsV2(ctx);
    if (gpt5StyleHelperEnabled(resolved)) await setupGpt5StyleHelperV2(ctx, resolved.gpt5StyleHelper);
  },
};
