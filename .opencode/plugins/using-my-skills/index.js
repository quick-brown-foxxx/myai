/**
 * myai bootstrap implementation.
 *
 * This module is not a plugin entrypoint on its own. The root plugin
 * (`.opencode/plugins/index.js`) registers the V2 session hook. Testable logic lives in `core.js`.
 */

import { bootstrapOpenTag, getBootstrapContent } from './core.js';

const systemText = (part) => (typeof part === 'string' ? part : part?.text);

export const setupUsingMySkillsV2 = async (ctx) => {
  let bootstrapCache = undefined;

  const resolverOptions = () => ({
    cwd: ctx.location?.directory,
    worktree: ctx.location?.project?.canonical,
    env: process.env,
  });

  await ctx.session.hook('context', (event) => {
    const system = event.system;
    if (!Array.isArray(system)) return;

    // Match the opening tag because AGENTS.md can mention the bare marker.
    const alreadyInjected = system.some((part) => (systemText(part) ?? '').includes(bootstrapOpenTag));
    if (alreadyInjected) return;

    if (bootstrapCache === undefined) bootstrapCache = getBootstrapContent(resolverOptions());
    const bootstrap = bootstrapCache;
    if (!bootstrap) return;

    system.push({ type: 'text', text: bootstrap });
  });
};
