/**
 * myai bootstrap implementation.
 *
 * This module is not a plugin entrypoint on its own. The root plugin
 * (`.opencode/plugins/index.js`) chooses the V1 factory or the V2 setup based on
 * the host runtime. Testable logic lives in `core.js`.
 */

import { agentTagPattern, bootstrapOpenTag, getBootstrapContent, hasMachineReadableAgentTag } from './core.js';

const systemText = (part) => (typeof part === 'string' ? part : part?.text);

export const createUsingMySkillsV1 = (input = {}) => {
  let mergedConfig = {};
  let bootstrapCache = undefined;

  const resolverOptions = () => ({
    cwd: input.directory,
    worktree: input.worktree,
    config: mergedConfig,
    env: process.env,
  });

  return {
    config: async (config) => {
      mergedConfig = config ?? {};
      bootstrapCache = undefined;
    },
    'experimental.chat.system.transform': async (_input, output) => {
      if (!Array.isArray(output.system) || !hasMachineReadableAgentTag(output.system)) return;

      // Match the injected wrapper's opening tag, not the bare `marker`: the
      // literal marker also appears in AGENTS.md prose, which would trip a
      // false "already injected" and suppress the bootstrap in those projects.
      const alreadyInjected = output.system.some(
        (text) => typeof text === 'string' && text.includes(bootstrapOpenTag),
      );
      if (alreadyInjected) return;

      if (bootstrapCache === undefined) bootstrapCache = getBootstrapContent(resolverOptions());
      const bootstrap = bootstrapCache;
      if (!bootstrap) return;

      output.system.push(bootstrap);
    },
  };
};

export const setupUsingMySkillsV2 = async (ctx) => {
  let bootstrapCache = undefined;

  // V2 has no global config hook, so `config.skills.paths` is not available
  // here; the resolver's multi-root scan covers the standard skill locations.
  const resolverOptions = () => ({
    cwd: ctx.location?.directory,
    worktree: ctx.location?.project?.canonical,
    config: {},
    env: process.env,
  });

  await ctx.session.hook('context', (event) => {
    const system = event.system;
    if (!Array.isArray(system)) return;

    const hasTag = system.some((part) => agentTagPattern.test(systemText(part) ?? ''));
    if (!hasTag) return;

    const alreadyInjected = system.some((part) => (systemText(part) ?? '').includes(bootstrapOpenTag));
    if (alreadyInjected) return;

    if (bootstrapCache === undefined) bootstrapCache = getBootstrapContent(resolverOptions());
    const bootstrap = bootstrapCache;
    if (!bootstrap) return;

    system.push({ type: 'text', text: bootstrap });
  });
};
