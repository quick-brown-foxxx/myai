import test from 'node:test';
import assert from 'node:assert/strict';

import { createGpt5StyleHelperPlugin, createGpt5StyleContextHook } from '../.opencode/plugins/gpt5-style-helper/core.js';
import { createUsingMySkillsV1 } from '../.opencode/plugins/using-my-skills/index.js';

// Hook behavior verified against OpenCode 1.15.0.

const textPart = (text, extra = {}) => ({
  id: `part-${Math.random()}`,
  messageID: 'message',
  sessionID: 'session',
  type: 'text',
  text,
  ...extra,
});

const userMessage = (id, modelID, parts) => ({
  info: {
    id,
    role: 'user',
    sessionID: 'session',
    model: { providerID: 'openai', modelID },
  },
  parts,
});

test('injects full style helper into GPT-5 system prompts only once', async () => {
  /*
  Scenario: GPT-5 requests receive the full style helper as system context
    Given a GPT-5 model request
    When OpenCode builds the system prompt
    Then the full style helper is appended once
    And non-GPT-5 models are left untouched
  */
  const plugin = await createGpt5StyleHelperPlugin({ baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url) });
  const hook = plugin['experimental.chat.system.transform'];
  const output = { system: [] };

  await hook({ model: { providerID: 'openai', modelID: 'gpt-5.5' } }, output);
  await hook({ model: { providerID: 'openai', modelID: 'gpt-5.5' } }, output);

  assert.equal(output.system.length, 1);
  assert.match(output.system[0], /MYAI_GPT5_STYLE_HELPER/);

  const otherOutput = { system: [] };
  await hook({ model: { providerID: 'anthropic', modelID: 'claude-sonnet-4-6' } }, otherOutput);
  assert.deepEqual(otherOutput.system, []);
});

test('matches provider-qualified GPT-5 model IDs from OpenCode hooks', async () => {
  /*
  Scenario: OpenCode passes provider-qualified model IDs
    Given a system transform model ID shaped like openai/gpt-5.5
    When OpenCode builds the system prompt
    Then the GPT-5 style helper still applies
  */
  const plugin = await createGpt5StyleHelperPlugin({ baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url) });
  const output = { system: [] };

  await plugin['experimental.chat.system.transform']({ model: { id: 'openai/gpt-5.5' } }, output);

  assert.equal(output.system.length, 1);
  assert.match(output.system[0], /MYAI_GPT5_STYLE_HELPER/);
});

test('adds reminder prefix and full helper near the latest GPT-5 user turn after token threshold', async () => {
  /*
  Scenario: Long GPT-5 chats receive a recent style helper refresh
    Given a GPT-5 conversation with enough new context since the last reminder
    When OpenCode transforms model messages
    Then an automatic reminder prefix and full style helper are appended to the latest user turn
  */
  const plugin = await createGpt5StyleHelperPlugin({
    baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url),
    tokenInterval: 10,
    turnInterval: 99,
  });
  const hook = plugin['experimental.chat.messages.transform'];
  const latest = userMessage('u2', 'gpt-5.5', [textPart('latest')]);
  const output = {
    messages: [
      userMessage('u1', 'gpt-5.5', [textPart('x'.repeat(80))]),
      latest,
    ],
  };

  await hook({}, output);

  assert.match(output.messages[0].parts[0].text, /MYAI_GPT5_STYLE_HELPER/);
  assert.equal(latest.parts.length, 2);
  assert.match(latest.parts[1].text, /MYAI_GPT5_STYLE_REMINDER/);
  assert.match(latest.parts[1].text, /This is automatic reminder/);
  assert.match(latest.parts[1].text, /MYAI_GPT5_STYLE_HELPER/);
  assert.ok(latest.parts[1].text.indexOf('This is automatic reminder') < latest.parts[1].text.indexOf('MYAI_GPT5_STYLE_HELPER'));
});

test('adds full helper to first GPT-5 user turn as message-transform fallback', async () => {
  /*
  Scenario: Current OpenCode runtimes rely on message transforms for prompt injection
    Given a GPT-5 conversation below reminder thresholds
    When OpenCode transforms model messages
    Then the full style helper is injected near the beginning of message history
    And the short reminder is not injected yet
  */
  const plugin = await createGpt5StyleHelperPlugin({
    baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url),
    tokenInterval: 1_000_000,
    turnInterval: 1_000_000,
  });
  const hook = plugin['experimental.chat.messages.transform'];
  const first = userMessage('u1', 'gpt-5.5', [textPart('first')]);
  const latest = userMessage('u2', 'gpt-5.5', [textPart('latest')]);
  const output = { messages: [first, latest] };

  await hook({}, output);

  assert.equal(first.parts.length, 2);
  assert.match(first.parts[0].text, /MYAI_GPT5_STYLE_HELPER/);
  assert.equal(latest.parts.length, 1);
});

test('skips message fallback when system transform already injected for the session', async () => {
  /*
  Scenario: OpenCode runtimes that support system transforms avoid duplicate full helpers
    Given the system transform already injected the full helper for a GPT-5 session
    When message transforms run for the same session
    Then the full helper is not also injected into message history
  */
  const plugin = await createGpt5StyleHelperPlugin({
    baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url),
    tokenInterval: 1_000_000,
    turnInterval: 1_000_000,
  });
  const systemOutput = { system: [] };
  const messageOutput = { messages: [userMessage('u1', 'gpt-5.5', [textPart('hello')])] };

  await plugin['experimental.chat.system.transform'](
    { sessionID: 'session', model: { providerID: 'openai', modelID: 'gpt-5.5' } },
    systemOutput,
  );
  await plugin['experimental.chat.messages.transform']({}, messageOutput);

  assert.match(systemOutput.system[0], /MYAI_GPT5_STYLE_HELPER/);
  assert.equal(messageOutput.messages[0].parts.length, 1);
});

test('does not add duplicate reminders to the same latest user turn', async () => {
  /*
  Scenario: Reminder injection is idempotent per prompt build
    Given the latest GPT-5 user turn already contains the reminder marker
    When OpenCode transforms messages again
    Then no second reminder is added
  */
  const plugin = await createGpt5StyleHelperPlugin({
    baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url),
    tokenInterval: 10,
    turnInterval: 99,
  });
  const hook = plugin['experimental.chat.messages.transform'];
  const latest = userMessage('u2', 'gpt-5.5', [textPart('latest')]);
  const output = {
    messages: [
      userMessage('u1', 'gpt-5.5', [textPart('x'.repeat(80))]),
      latest,
    ],
  };

  await hook({}, output);
  await hook({}, output);

  assert.equal(latest.parts.length, 2);
});

test('adds reminder after compaction auto-continue regardless of token threshold', async () => {
  /*
  Scenario: Compacted GPT-5 sessions are reminded immediately after auto-continue
    Given OpenCode added a synthetic compaction continue user message
    When messages are transformed for GPT-5
    Then the short style reminder is injected even below normal thresholds
  */
  const plugin = await createGpt5StyleHelperPlugin({
    baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url),
    tokenInterval: 1_000_000,
    turnInterval: 1_000_000,
  });
  const hook = plugin['experimental.chat.messages.transform'];
  const latest = userMessage('u1', 'gpt-5.5', [
    textPart('Continue.', { synthetic: true, metadata: { compaction_continue: true } }),
  ]);
  const output = { messages: [latest] };

  await hook({}, output);

  assert.equal(latest.parts.length, 3);
  assert.match(latest.parts[0].text, /MYAI_GPT5_STYLE_HELPER/);
  assert.match(latest.parts[2].text, /MYAI_GPT5_STYLE_REMINDER/);
});

test('leaves non-GPT-5 message history untouched', async () => {
  /*
  Scenario: Other models do not receive GPT-5-specific reminders
    Given a long non-GPT-5 conversation
    When OpenCode transforms model messages
    Then no GPT-5 reminder is added
  */
  const plugin = await createGpt5StyleHelperPlugin({
    baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url),
    tokenInterval: 10,
    turnInterval: 1,
  });
  const hook = plugin['experimental.chat.messages.transform'];
  const latest = userMessage('u2', 'claude-sonnet-4-6', [textPart('latest')]);
  const output = {
    messages: [
      userMessage('u1', 'claude-sonnet-4-6', [textPart('x'.repeat(80))]),
      latest,
    ],
  };

  await hook({}, output);

  assert.equal(latest.parts.length, 1);
});

test('keeps GPT-5 style content separate from the skills bootstrap plugin', async () => {
  /*
  Scenario: The installed myai package keeps bootstrap and GPT-5 style behavior separate
    Given OpenCode loads the default package entrypoint plugin
    When the plugin registers hooks
    Then GPT-5 style helper content is not composed into the skills bootstrap
  */
  const plugin = createUsingMySkillsV1();
  const output = { system: ['> machine-readable-agent-tag: orchestrator'] };

  await plugin['experimental.chat.system.transform']({}, output);

  assert.equal(typeof plugin['experimental.chat.system.transform'], 'function');
  assert.equal(plugin['experimental.chat.messages.transform'], undefined);
  assert.match(output.system[1], /You have the myai skill set\./);
  assert.doesNotMatch(output.system[1], /MYAI_GPT5_STYLE_HELPER/);
});

// V2 context hook behavior. V2 `SystemPart` is `{ type: "text", text }` and V2
// messages carry `role` plus a `content` part array.

const v2Text = (text) => ({ type: 'text', text });
const v2User = (id, content) => ({ id, role: 'user', content });

test('V2 context hook injects the full helper into GPT-5 system parts', async () => {
  const hook = createGpt5StyleContextHook({ baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url) });
  const event = {
    model: { providerID: 'openai', id: 'gpt-5.5' },
    sessionID: 'session',
    system: [],
    messages: [],
  };

  hook(event);
  hook(event);

  assert.equal(event.system.length, 1);
  assert.match(event.system[0].text, /MYAI_GPT5_STYLE_HELPER/);

  const other = { model: { providerID: 'anthropic', id: 'claude-sonnet-4-6' }, system: [], messages: [] };
  hook(other);
  assert.deepEqual(other.system, []);
});

test('V2 context hook appends a reminder after the token threshold', async () => {
  const hook = createGpt5StyleContextHook({
    baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url),
    tokenInterval: 10,
    turnInterval: 99,
  });
  const latest = v2User('u2', [v2Text('latest')]);
  const event = {
    model: { providerID: 'openai', id: 'gpt-5.5' },
    system: [],
    messages: [v2User('u1', [v2Text('x'.repeat(80))]), latest],
  };

  hook(event);

  assert.equal(event.system.length, 1);
  assert.match(event.system[0].text, /MYAI_GPT5_STYLE_HELPER/);
  assert.match(event.messages[0].content[0].text, /MYAI_GPT5_STYLE_HELPER/);
  assert.equal(latest.content.length, 2);
  assert.match(latest.content[1].text, /MYAI_GPT5_STYLE_REMINDER/);
});

test('V2 context hook reminds after compaction auto-continue regardless of threshold', async () => {
  /*
  Scenario: Compacted V2 GPT-5 sessions are reminded immediately after auto-continue
    Given a synthetic compaction continue user message in the V2 message shape
    When the context hook runs for GPT-5 below normal thresholds
    Then the short style reminder is injected anyway
  */
  const hook = createGpt5StyleContextHook({
    baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url),
    tokenInterval: 1_000_000,
    turnInterval: 1_000_000,
  });
  const latest = v2User('u1', [
    { type: 'text', text: 'Continue.', synthetic: true, metadata: { compaction_continue: true } },
  ]);
  const event = {
    model: { providerID: 'openai', id: 'gpt-5.5' },
    system: [],
    messages: [latest],
  };

  hook(event);

  assert.equal(latest.content.length, 3);
  assert.match(latest.content[0].text, /MYAI_GPT5_STYLE_HELPER/);
  assert.match(latest.content[2].text, /MYAI_GPT5_STYLE_REMINDER/);
});

test('V2 context hook leaves non-GPT-5 history untouched', async () => {
  const hook = createGpt5StyleContextHook({
    baseDir: new URL('../.opencode/plugins/gpt5-style-helper/', import.meta.url),
    tokenInterval: 10,
    turnInterval: 1,
  });
  const latest = v2User('u2', [v2Text('latest')]);
  const event = {
    model: { providerID: 'anthropic', id: 'claude-sonnet-4-6' },
    sessionID: 'session',
    system: [],
    messages: [v2User('u1', [v2Text('x'.repeat(80))]), latest],
  };

  hook(event);

  assert.equal(latest.content.length, 1);
  assert.deepEqual(event.system, []);
});
