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

test('server returns V1 hooks and enables using-my-skills by default', async () => {
  /*
  Scenario: A V1 host calls the hybrid plugin's server hook
    Given the default plugin options
    When server builds the V1 hook bag
    Then the config and system transforms are present
    And the GPT-5 message transform is absent because it is opt-in
  */
  const hooks = await plugin.server({ directory: process.cwd() });

  assert.equal(typeof hooks.config, 'function');
  assert.equal(typeof hooks['experimental.chat.system.transform'], 'function');
  assert.equal(hooks['experimental.chat.messages.transform'], undefined);
});

test('server routes feature options for V1', async () => {
  /*
  Scenario: A V1 host disables one feature and enables the other
    Given using-my-skills disabled and GPT-5 helper enabled
    When server builds the V1 hook bag
    Then only the GPT-5 transforms are present
  */
  const hooks = await plugin.server(
    { directory: process.cwd() },
    { usingMySkills: { enabled: false }, gpt5StyleHelper: { enabled: true } },
  );

  assert.equal(hooks.config, undefined);
  assert.equal(typeof hooks['experimental.chat.system.transform'], 'function');
  assert.equal(typeof hooks['experimental.chat.messages.transform'], 'function');

  const bothDisabled = await plugin.server(
    {},
    { usingMySkills: { enabled: false }, gpt5StyleHelper: { enabled: false } },
  );
  assert.deepEqual(bothDisabled, {});
});

test('V1 system transform composes both features instead of overwriting', async () => {
  /*
  Scenario: Both features need the V1 system transform
    Given using-my-skills and GPT-5 helper are both enabled
    When the system transform runs
    Then both the bootstrap and the GPT-5 helper reach the system prompt
  */
  const hooks = await plugin.server(
    {},
    { gpt5StyleHelper: { enabled: true } },
  );
  const output = { system: ['> machine-readable-agent-tag: orchestrator'] };

  await hooks['experimental.chat.system.transform'](
    { model: { providerID: 'openai', modelID: 'gpt-5.5' } },
    output,
  );

  assert.equal(output.system.length, 3);
  assert.match(output.system[1], /You have the myai skill set\./);
  assert.match(output.system[2], /MYAI_GPT5_STYLE_HELPER/);
});

test('V1 system transform still injects when AGENTS.md prose mentions the marker', async () => {
  /*
  Scenario: Project instructions mention the bootstrap marker literally
    Given a tagged system prompt that also contains `MYAI_SKILLS_BOOTSTRAP` in prose
    When the V1 system transform runs
    Then the bootstrap is still injected once
    And the guard matches the injected wrapper's opening tag, not the bare marker
  */
  const hooks = await plugin.server({ directory: process.cwd() });
  const output = {
    system: [
      '> machine-readable-agent-tag: orchestrator\n\nAGENTS.md notes: keep the `MYAI_SKILLS_BOOTSTRAP` marker stable.',
    ],
  };

  await hooks['experimental.chat.system.transform']({}, output);

  assert.equal(output.system.length, 2);
  assert.match(output.system[1], /You have the myai skill set\./);
});

test('V1 system transform is idempotent across repeated calls', async () => {
  /*
  Scenario: The V1 transform runs more than once for the same prompt build
    Given a tagged system prompt without the bootstrap
    When the V1 system transform runs twice
    Then the bootstrap is injected exactly once
  */
  const hooks = await plugin.server({ directory: process.cwd() });
  const output = { system: ['> machine-readable-agent-tag: orchestrator'] };

  await hooks['experimental.chat.system.transform']({}, output);
  await hooks['experimental.chat.system.transform']({}, output);

  assert.equal(output.system.length, 2);
  assert.match(output.system[1], /You have the myai skill set\./);
});

test('setup ignores a V1 input object that has no session domain', async () => {
  /*
  Scenario: A V1 host also invokes setup with the V1 input shape
    Given a context that has no V2 session hook
    When setup runs
    Then it returns without throwing and registers nothing
  */
  await assert.doesNotReject(plugin.setup({ directory: process.cwd(), client: {} }));
  await assert.doesNotReject(plugin.setup(undefined));
});

test('setup registers V2 context hooks on the session domain', async () => {
  /*
  Scenario: An OpenCode V2 host runs the hybrid setup
    Given the GPT-5 helper enabled and a tagged agent system prompt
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
    system: [{ type: 'text', text: '> machine-readable-agent-tag: orchestrator' }],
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
    Given a tagged system part that also contains `MYAI_SKILLS_BOOTSTRAP` in prose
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
      text: '> machine-readable-agent-tag: orchestrator\n\nAGENTS.md notes: keep the `MYAI_SKILLS_BOOTSTRAP` marker stable.',
    }],
    messages: [],
  };

  for (const hook of contextHooks) hook(event);

  assert.equal(event.system.length, 2);
  assert.match(event.system[1].text, /You have the myai skill set\./);
});

test('package exports point root to the hybrid entrypoint only', async () => {
  const packageJson = await import('../package.json', { with: { type: 'json' } });

  assert.equal(packageJson.default.main, '.opencode/plugins/index.js');
  assert.deepEqual(packageJson.default.exports, { '.': './.opencode/plugins/index.js' });
});
