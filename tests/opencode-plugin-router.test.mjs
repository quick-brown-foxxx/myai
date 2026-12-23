import test from 'node:test';
import assert from 'node:assert/strict';

import plugin from '../.opencode/plugins/index.js';

const makeV2Context = (options = {}) => {
  const hooks = new Map();
  return {
    options,
    location: {
      directory: process.cwd(),
      project: { canonical: process.cwd() },
    },
    session: {
      hook: async (name, callback) => {
        const callbacks = hooks.get(name) ?? [];
        callbacks.push(callback);
        hooks.set(name, callbacks);
      },
    },
    hooks,
  };
};

test('setup enables only the bootstrap by default and respects feature options', async () => {
  const defaults = makeV2Context();
  await plugin.setup(defaults);
  const event = { system: [], model: { id: 'gpt-5.5' } };
  for (const hook of defaults.hooks.get('context')) hook(event);
  assert.equal(event.system.length, 1);
  assert.match(event.system[0].text, /MYAI_SKILLS_BOOTSTRAP/);

  const onlyStyle = makeV2Context({
    usingMySkills: { enabled: false },
    gpt5StyleHelper: { enabled: true },
  });
  await plugin.setup(onlyStyle);
  const styleEvent = { system: [], model: { id: 'gpt-5.5' } };
  for (const hook of onlyStyle.hooks.get('context')) hook(styleEvent);
  assert.equal(styleEvent.system.length, 1);
  assert.match(styleEvent.system[0].text, /MYAI_GPT5_STYLE_HELPER/);

  const disabled = makeV2Context({ usingMySkills: { enabled: false } });
  await plugin.setup(disabled);
  assert.equal(disabled.hooks.size, 0);
});

test('setup registers V2 context hooks on the session domain', async () => {
  /*
  Scenario: An OpenCode V2 host runs setup
    Given the GPT-5 helper enabled and a default agent system prompt
    When the registered context hook runs
    Then the bootstrap and the GPT-5 helper are appended as text parts
  */
  const ctx = makeV2Context({ gpt5StyleHelper: { enabled: true } });
  await plugin.setup(ctx);

  const contextHooks = ctx.hooks.get('context');
  assert.equal(contextHooks.length, 2);

  const event = {
    model: { providerID: 'openai', id: 'gpt-5.5' },
    sessionID: 'session',
    system: [{ type: 'text', text: 'Host system prompt.' }],
    messages: [],
  };

  for (const hook of contextHooks) hook(event);

  assert.equal(event.system.length, 3);
  assert.match(event.system[1].text, /You have the myai skill set\./);
  assert.match(event.system[2].text, /MYAI_GPT5_STYLE_HELPER/);
});

test('V2 context hook still injects when AGENTS.md prose mentions the marker', async () => {
  /*
  Scenario: V2 project instructions mention the bootstrap marker literally
    Given a system part that also contains `MYAI_SKILLS_BOOTSTRAP` in prose
    When the V2 context hook runs
    Then the bootstrap is still injected
  */
  const ctx = makeV2Context();
  await plugin.setup(ctx);
  const contextHooks = ctx.hooks.get('context');
  const event = {
    sessionID: 'session',
    system: [{
      type: 'text',
      text: 'Host system prompt.\n\nAGENTS.md notes: keep the `MYAI_SKILLS_BOOTSTRAP` marker stable.',
    }],
    messages: [],
  };

  for (const hook of contextHooks) {
    hook(event);
    hook(event);
  }

  assert.equal(event.system.length, 2);
  assert.match(event.system[1].text, /You have the myai skill set\./);
});

test('package exports point root to the V2 entrypoint only', async () => {
  const packageJson = await import('../package.json', { with: { type: 'json' } });

  assert.equal(packageJson.default.main, '.opencode/plugins/index.js');
  assert.deepEqual(packageJson.default.exports, { '.': './.opencode/plugins/index.js' });
});
