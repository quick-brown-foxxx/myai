import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const repoRoot = fileURLToPath(new URL('../', import.meta.url));

test('root plugin exposes one V2 default export', async () => {
  /*
  Scenario: The packaged root entrypoint serves the V2 runtimes
    Given the root plugin module
    When a host imports it
    Then it exposes exactly one default export
    And that export carries an id and a setup function
  */
  const module = await import('../.opencode/plugins/index.js');

  assert.deepEqual(Object.keys(module), ['default']);
  assert.equal(typeof module.default.id, 'string');
  assert.equal(typeof module.default.setup, 'function');
  assert.equal('server' in module.default, false);
});

test('feature modules live outside V2 local plugin discovery', async () => {
  /*
  Scenario: V2 local discovery scans .opencode/plugins/
    Given the plugin directory and feature implementation directory
    When OpenCode V2 evaluates local plugin candidates
    Then .opencode/plugins contains only the root plugin entrypoint
    And the feature modules under .opencode/myai-plugin expose no default export
    And the feature entrypoints export only plain functions
  */
  const pluginEntries = fs.readdirSync(path.join(repoRoot, '.opencode/plugins'), { withFileTypes: true });
  assert.deepEqual(
    pluginEntries.map((entry) => ({ name: entry.name, directory: entry.isDirectory() })),
    [{ name: 'index.js', directory: false }],
  );

  const entryModules = [
    await import('../.opencode/myai-plugin/using-my-skills/index.js'),
    await import('../.opencode/myai-plugin/gpt5-style-helper/index.js'),
  ];
  const coreModules = [
    await import('../.opencode/myai-plugin/using-my-skills/core.js'),
    await import('../.opencode/myai-plugin/gpt5-style-helper/core.js'),
  ];

  for (const module of [...entryModules, ...coreModules]) {
    assert.equal('default' in module, false);
  }

  for (const module of entryModules) {
    const nonFunctions = Object.entries(module)
      .filter(([, value]) => typeof value !== 'function')
      .map(([name]) => name);
    assert.deepEqual(nonFunctions, []);
  }
});
