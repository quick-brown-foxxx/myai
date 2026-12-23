import test from 'node:test';
import assert from 'node:assert/strict';

import { createGpt5StyleContextHook } from '../.opencode/myai-plugin/gpt5-style-helper/core.js';

const v2Text = (text) => ({ type: 'text', text });
const v2User = (id, content) => ({ id, role: 'user', content });

test('V2 context hook injects the full helper into GPT-5 system parts', async () => {
  const hook = createGpt5StyleContextHook({ baseDir: new URL('../.opencode/myai-plugin/gpt5-style-helper/', import.meta.url) });
  const event = {
    model: { providerID: 'openai', id: 'openai/gpt-5.5' },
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
    baseDir: new URL('../.opencode/myai-plugin/gpt5-style-helper/', import.meta.url),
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

  hook(event);
  assert.equal(latest.content.length, 2);
});

test('V2 context hook reminds after compaction auto-continue regardless of threshold', async () => {
  /*
  Scenario: Compacted V2 GPT-5 sessions are reminded immediately after auto-continue
    Given a synthetic compaction continue user message in the V2 message shape
    When the context hook runs for GPT-5 below normal thresholds
    Then the short style reminder is injected anyway
  */
  const hook = createGpt5StyleContextHook({
    baseDir: new URL('../.opencode/myai-plugin/gpt5-style-helper/', import.meta.url),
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
    baseDir: new URL('../.opencode/myai-plugin/gpt5-style-helper/', import.meta.url),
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
